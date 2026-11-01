package com.localfunding.payment.service;

import com.localfunding.payment.client.TossPaymentClient.TossPaymentResult;
import com.localfunding.payment.dto.PaymentConfirmRequest;
import com.localfunding.payment.dto.PaymentConfirmResponse;
import com.localfunding.payment.entity.Payment;
import com.localfunding.payment.entity.PaymentStatus;
import com.localfunding.payment.repository.PaymentRepository;
import com.localfunding.pledge.entity.Pledge;
import com.localfunding.pledge.entity.PledgeStatus;
import com.localfunding.project.entity.ProjectStatus;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class PaymentApprovalService {

    private static final ZoneId KOREA = ZoneId.of("Asia/Seoul");

    private final EntityManager entityManager;
    private final PaymentRepository paymentRepository;

    @Transactional
    public ApprovalStart begin(Long userId, PaymentConfirmRequest request) {
        Payment payment = lockByOrderId(request.orderId());
        Pledge pledge = payment.getPledge();
        checkOwner(pledge, userId);

        if (payment.getAmount() != request.amount()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "결제 요청 금액이 저장된 주문 금액과 다릅니다.");
        }
        checkStoredAmount(payment, pledge);

        if (payment.getPaymentKey() != null
                && !payment.getPaymentKey().equals(request.paymentKey())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "다른 결제 키로 이미 진행 중인 주문입니다.");
        }

        if (payment.getStatus() == PaymentStatus.DONE) {
            if (pledge.getStatus() != PledgeStatus.PAID) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "결제 상태를 확인해 주세요.");
            }
            return new ApprovalStart(null, response(payment, pledge));
        }
        if (payment.getStatus() == PaymentStatus.WAITING_FOR_DEPOSIT) {
            if (pledge.getStatus() != PledgeStatus.PENDING_PAYMENT) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "결제 상태를 확인해 주세요.");
            }
            return new ApprovalStart(null, response(payment, pledge));
        }
        if (pledge.getStatus() != PledgeStatus.PENDING_PAYMENT) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "결제 대기 중인 후원이 아닙니다.");
        }
        if (payment.getStatus() == PaymentStatus.CONFIRMING) {
            return new ApprovalStart(new ApprovalInfo(payment.getOrderId(), payment.getPaymentKey(),
                    payment.getAmount(), payment.getConfirmIdempotencyKey(), true), null);
        }
        if (payment.getStatus() != PaymentStatus.READY) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "결제 승인 가능한 주문이 아닙니다.");
        }
        if (pledge.getProject().getStatus() != ProjectStatus.FUNDING
                || pledge.getProject().getEndDate() == null
                || LocalDate.now(KOREA).isAfter(pledge.getProject().getEndDate())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "현재 후원할 수 없는 프로젝트입니다.");
        }

        // 여기서 트랜잭션이 먼저 커밋된다. PG 요청 도중 서버가 종료되어도 키가 남는다.
        payment.beginConfirmation(request.paymentKey());
        return new ApprovalStart(new ApprovalInfo(payment.getOrderId(), payment.getPaymentKey(),
                payment.getAmount(), payment.getConfirmIdempotencyKey(), false), null);
    }

    @Transactional(readOnly = true)
    public PaymentConfirmResponse checkForSync(Long userId, String orderId) {
        Payment payment = paymentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "주문을 찾을 수 없습니다."));
        checkOwner(payment.getPledge(), userId);
        if (payment.getPaymentKey() == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "아직 승인 요청을 시작하지 않은 주문입니다.");
        }
        if (payment.getStatus() == PaymentStatus.DONE && payment.getPledge().getStatus() != PledgeStatus.PAID) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "결제 상태를 확인해 주세요.");
        }
        return response(payment, payment.getPledge());
    }

    @Transactional
    public PaymentConfirmResponse finish(Long userId, String orderId, TossPaymentResult result) {
        Payment payment = lockByOrderId(orderId);
        Pledge pledge = payment.getPledge();
        checkOwner(pledge, userId);
        checkStoredAmount(payment, pledge);

        if (!Objects.equals(payment.getPaymentKey(), result.paymentKey())
                || !payment.getOrderId().equals(result.orderId())
                || payment.getAmount() != result.totalAmount()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "토스 결제 정보가 저장된 주문과 다릅니다. 결제 상태를 확인해 주세요.");
        }
        if (payment.getStatus() == PaymentStatus.DONE) {
            if (pledge.getStatus() != PledgeStatus.PAID) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "결제 상태를 확인해 주세요.");
            }
            return response(payment, pledge);
        }
        if ("DONE".equals(result.status())) {
            if (pledge.getStatus() != PledgeStatus.PENDING_PAYMENT) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "후원 상태를 확인해 주세요.");
            }
            payment.markDone(result.paymentKey());
            pledge.markPaid();
        } else if ("WAITING_FOR_DEPOSIT".equals(result.status())) {
            if (pledge.getStatus() != PledgeStatus.PENDING_PAYMENT) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "후원 상태를 확인해 주세요.");
            }
            if (payment.getStatus() != PaymentStatus.WAITING_FOR_DEPOSIT) {
                payment.markWaitingForDeposit(result.paymentKey());
            }
            // 가상계좌 입금 대기는 결제 완료가 아니다.
        } else {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "토스에서 결제가 완료되지 않았습니다. 결제 상태를 다시 확인해 주세요.");
        }
        return response(payment, pledge);
    }

    private Payment lockByOrderId(String orderId) {
        // 준비 단계와 동일하게 Pledge를 먼저 잠근 후 Payment를 잠근다.
        Payment found = paymentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "주문을 찾을 수 없습니다."));
        Pledge lockedPledge = entityManager.find(
                Pledge.class, found.getPledge().getId(), LockModeType.PESSIMISTIC_WRITE);
        if (lockedPledge == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "후원을 찾을 수 없습니다.");
        }
        // 대기 중 다른 요청이 Payment를 바꿨을 수 있으므로 DB 값을 다시 읽는다.
        entityManager.refresh(found, LockModeType.PESSIMISTIC_WRITE);
        return found;
    }

    private void checkOwner(Pledge pledge, Long userId) {
        if (!Objects.equals(pledge.getUser().getId(), userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "본인의 후원만 결제할 수 있습니다.");
        }
    }

    private void checkStoredAmount(Payment payment, Pledge pledge) {
        if (payment.getAmount() <= 0 || payment.getAmount() != pledge.getTotalAmount()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "저장된 후원과 주문 금액이 다릅니다.");
        }
    }

    private PaymentConfirmResponse response(Payment payment, Pledge pledge) {
        return new PaymentConfirmResponse(pledge.getId(), payment.getOrderId(), payment.getAmount(),
                payment.getStatus().name(), pledge.getStatus().name());
    }

    public record ApprovalInfo(String orderId, String paymentKey, long amount,
                               String idempotencyKey, boolean retry) {
    }

    public record ApprovalStart(ApprovalInfo info, PaymentConfirmResponse alreadyProcessed) {
    }
}
