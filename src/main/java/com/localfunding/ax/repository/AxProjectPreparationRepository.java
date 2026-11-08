package com.localfunding.ax.repository;

import com.localfunding.ax.entity.AxProjectPreparation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AxProjectPreparationRepository extends JpaRepository<AxProjectPreparation, Long> {
    Optional<AxProjectPreparation> findByProject_Id(Long projectId);
}
