package com.localfunding.payment.controller;

import com.localfunding.payment.dto.PaymentCancelRequest;
import com.localfunding.payment.dto.PaymentCancelResponse;
import com.localfunding.payment.dto.PaymentConfirmRequest;
import com.localfunding.payment.dto.PaymentConfirmResponse;
import com.localfunding.payment.dto.PaymentPrepareRequest;
import com.localfunding.payment.dto.PaymentPrepareResponse;
import com.localfunding.payment.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;


    /*
     * 결제 준비
     */
    @PostMapping("/prepare")
    public PaymentPrepareResponse prepare(
            Authentication authentication,
            @Valid
            @RequestBody
            PaymentPrepareRequest request
    ) {

        Long userId =
                (Long) authentication
                        .getPrincipal();


        return paymentService.prepare(
                userId,
                request
        );
    }


    /*
     * 결제 승인
     */
    @PostMapping("/confirm")
    public PaymentConfirmResponse confirm(
            Authentication authentication,
            @Valid
            @RequestBody
            PaymentConfirmRequest request
    ) {

        Long userId =
                (Long) authentication
                        .getPrincipal();


        return paymentService.confirm(
                userId,
                request
        );
    }


    /*
     * 결제 상태 복구 / 동기화
     */
    @PostMapping("/{orderId}/sync")
    public PaymentConfirmResponse sync(
            Authentication authentication,
            @PathVariable
            String orderId
    ) {

        Long userId =
                (Long) authentication
                        .getPrincipal();


        return paymentService.sync(
                userId,
                orderId
        );
    }


    /*
     * =========================================
     * 후원 결제 취소
     * =========================================
     */
    @PostMapping("/{pledgeId}/cancel")
    public PaymentCancelResponse cancel(
            Authentication authentication,

            @PathVariable
            Long pledgeId,

            @Valid
            @RequestBody
            PaymentCancelRequest request
    ) {

        Long userId =
                (Long) authentication
                        .getPrincipal();


        return paymentService.cancel(
                userId,
                pledgeId,
                request
        );
    }
}