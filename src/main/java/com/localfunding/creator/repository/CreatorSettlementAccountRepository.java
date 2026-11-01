package com.localfunding.creator.repository;

import com.localfunding.creator.entity.CreatorSettlementAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CreatorSettlementAccountRepository
        extends JpaRepository<CreatorSettlementAccount, Long> {

    Optional<CreatorSettlementAccount> findByCreatorId(
            Long creatorId
    );
}