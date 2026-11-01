package com.localfunding.payment.repository;

import com.localfunding.payment.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByPledgeId(Long pledgeId);
    Optional<Payment> findByOrderId(String orderId);
}
