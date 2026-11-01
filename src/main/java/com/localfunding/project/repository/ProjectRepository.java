package com.localfunding.project.repository;

import com.localfunding.project.entity.Project;
import com.localfunding.project.entity.ProjectStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public interface ProjectRepository
        extends JpaRepository<Project, Long> {

    /*
     * 특정 상태 프로젝트 조회
     */
    List<Project> findAllByStatusOrderByStartDateAsc(
            ProjectStatus status
    );


    /*
     * 특정 창작자의 프로젝트
     */
    List<Project> findAllByCreatorIdOrderByCreatedAtDesc(
            Long creatorId
    );


    /*
     * 특정 상태 프로젝트 개수
     */
    long countByCreatorIdAndStatus(
            Long creatorId,
            ProjectStatus status
    );


    /*
     * 오래된 DRAFT 조회
     */
    List<Project> findAllByStatusAndUpdatedAtBefore(
            ProjectStatus status,
            LocalDateTime dateTime
    );


    /*
     * =========================================
     * 13단계
     * 종료일이 지난 FUNDING 프로젝트
     * =========================================
     */
    List<Project> findAllByStatusAndEndDateBefore(
            ProjectStatus status,
            LocalDate date
    );


    /*
     * =========================================
     * 상태 자동 전환
     *
     * APPROVED → PRE_OPEN
     * =========================================
     */
    List<Project> findAllByStatusAndPreOpenDateLessThanEqual(
            ProjectStatus status,
            LocalDate date
    );


    /*
     * =========================================
     * 상태 자동 전환
     *
     * PRE_OPEN / APPROVED → FUNDING
     * =========================================
     */
    List<Project> findAllByStatusAndStartDateLessThanEqual(
            ProjectStatus status,
            LocalDate date
    );
}