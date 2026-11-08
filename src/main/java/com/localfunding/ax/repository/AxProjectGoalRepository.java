package com.localfunding.ax.repository;

import com.localfunding.ax.entity.AxProjectGoal;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AxProjectGoalRepository extends JpaRepository<AxProjectGoal, Long> {
    Optional<AxProjectGoal> findByAxProjectId(Long axProjectId);
}
