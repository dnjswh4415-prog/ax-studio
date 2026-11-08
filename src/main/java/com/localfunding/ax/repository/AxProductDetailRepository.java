package com.localfunding.ax.repository;

import com.localfunding.ax.entity.AxProductDetail;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AxProductDetailRepository extends JpaRepository<AxProductDetail, Long> {
    Optional<AxProductDetail> findByProject_Id(Long projectId);
}
