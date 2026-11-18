package com.localfunding.payment.client;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;

@Component
public class TossPaymentClient {

    private final RestClient restClient;

    public TossPaymentClient(RestClient.Builder builder, @Value("${toss.secret-key}") String secretKey) {
        // Demo deployments without Toss can start; payment operations remain disabled.
        if (secretKey == null || secretKey.isBlank()) {
            this.restClient = null;
            return;
        }

        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(3));
        requestFactory.setReadTimeout(Duration.ofSeconds(8));

        String basicAuth = "Basic " + Base64.getEncoder().encodeToString(
                (secretKey + ":").getBytes(StandardCharsets.UTF_8)
        );
        this.restClient = builder
                .baseUrl("https://api.tosspayments.com")
                .requestFactory(requestFactory)
                .defaultHeader(HttpHeaders.AUTHORIZATION, basicAuth)
                .build();
    }

    public TossPaymentResult confirm(String paymentKey, String orderId, long amount,
                                     String idempotencyKey) {
        requireConfigured();
        try {
            Map<?, ?> body = restClient.post()
                    .uri("/v1/payments/confirm")
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("Idempotency-Key", idempotencyKey)
                    .body(Map.of("paymentKey", paymentKey, "orderId", orderId, "amount", amount))
                    .retrieve()
                    .body(Map.class);
            return readResult(body);
        } catch (RestClientResponseException | ResourceAccessException e) {
            // 실패한 요청의 원인을 확인하기 전에는 키를 바꾸거나 후원을 PAID로 만들지 않는다.
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "토스 승인 결과를 확인하지 못했습니다. 같은 주문으로 다시 시도해 주세요.");
        }
    }

    /*
     * =========================================
     * 토스 결제 전액 취소
     * =========================================
     */
    public TossPaymentResult cancel(
            String paymentKey,
            String cancelReason,
            String idempotencyKey
    ) {
        requireConfigured();

        try {

            Map<?, ?> body =
                    restClient.post()

                            .uri(
                                    "/v1/payments/{paymentKey}/cancel",
                                    paymentKey
                            )

                            .contentType(
                                    MediaType.APPLICATION_JSON
                            )

                            /*
                             * 같은 요청이 재시도되어도
                             * 중복 취소되지 않도록 한다.
                             */
                            .header(
                                    "Idempotency-Key",
                                    idempotencyKey
                            )

                            /*
                             * cancelAmount를 보내지 않으면
                             * 전액 취소
                             */
                            .body(
                                    Map.of(
                                            "cancelReason",
                                            cancelReason
                                    )
                            )

                            .retrieve()

                            .body(Map.class);


            return readResult(body);

        } catch (
                RestClientResponseException
                | ResourceAccessException e
        ) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "토스 결제 취소 결과를 확인하지 못했습니다. 같은 요청으로 다시 시도해 주세요."
            );
        }
    }


    public Optional<TossPaymentResult> findByOrderId(String orderId) {
        requireConfigured();
        try {
            Map<?, ?> body = restClient.get()
                    .uri("/v1/payments/orders/{orderId}", orderId)
                    .retrieve()
                    .body(Map.class);
            return Optional.of(readResult(body));
        } catch (HttpClientErrorException.NotFound e) {
            return Optional.empty();
        } catch (RestClientResponseException | ResourceAccessException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "토스 결제 조회에 실패했습니다. 잠시 후 다시 시도해 주세요.");
        }
    }

    private void requireConfigured() {
        if (restClient == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "이 시연 서버에서는 토스 결제가 비활성화되어 있습니다.");
        }
    }

    private TossPaymentResult readResult(Map<?, ?> body) {
        if (body == null
                || !(body.get("paymentKey") instanceof String paymentKey)
                || !(body.get("orderId") instanceof String orderId)
                || !(body.get("totalAmount") instanceof Number totalAmount)
                || !(body.get("status") instanceof String status)) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "토스 결제 응답 형식이 올바르지 않습니다.");
        }
        try {
            // 토스가 돌려준 금액은 정수여야 한다. 소수점이나 범위 초과는 거부한다.
            long amount = new java.math.BigDecimal(totalAmount.toString()).longValueExact();
            return new TossPaymentResult(paymentKey, orderId, amount, status);
        } catch (NumberFormatException | ArithmeticException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "토스 결제 금액 형식이 올바르지 않습니다.");
        }
    }

    public record TossPaymentResult(String paymentKey, String orderId, long totalAmount,
                                    String status) {
    }
}
