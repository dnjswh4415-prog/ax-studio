package com.localfunding.project.repository;

import com.localfunding.project.entity.ProjectTag;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProjectTagRepository
        extends JpaRepository<ProjectTag, Long> {

    /*
     * 특정 프로젝트의 모든 태그 조회
     */
    List<ProjectTag> findAllByProjectId(
            Long projectId
    );
}