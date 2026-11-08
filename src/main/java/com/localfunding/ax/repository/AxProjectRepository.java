package com.localfunding.ax.repository;

import com.localfunding.ax.entity.AxProject;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AxProjectRepository extends JpaRepository<AxProject, Long> {
}
