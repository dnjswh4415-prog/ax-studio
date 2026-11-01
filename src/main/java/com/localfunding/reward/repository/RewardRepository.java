package com.localfunding.reward.repository;

import com.localfunding.reward.entity.Reward;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RewardRepository
        extends JpaRepository<Reward, Long> {

    /*
     * 프로젝트에 등록된 선물 목록
     *
     * 가격이 낮은 순서대로 반환한다.
     */
    List<Reward> findAllByProjectIdOrderByPledgeAmountAsc(
            Long projectId
    );


    /*
     * 기존 ProjectService에서 사용하는 메서드도
     * 그대로 유지한다.
     */
    List<Reward> findAllByProjectId(
            Long projectId
    );
}