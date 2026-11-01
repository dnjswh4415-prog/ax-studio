package com.localfunding.creator.repository;

import com.localfunding.creator.entity.Creator;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CreatorRepository
        extends JpaRepository<Creator, Long> {

    /*
     * 해당 User가 이미 Creator 프로필을 가지고 있는지 확인
     *
     * true  → 이미 창작자로 등록됨
     * false → 아직 창작자 등록 안 됨
     */
    boolean existsByUserId(Long userId);

    /*
     * User의 id를 이용해서 Creator를 조회한다.
     *
     * 예:
     * userId = 1
     *          ↓
     * Creator의 user.id가 1인 데이터를 찾음
     *
     * 회원이 Creator가 아닐 수도 있기 때문에
     * Optional<Creator>로 반환한다.
     */
    Optional<Creator> findByUserId(Long userId);
}