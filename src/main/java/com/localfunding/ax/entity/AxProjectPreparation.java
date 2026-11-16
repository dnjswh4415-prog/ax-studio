package com.localfunding.ax.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "ax_project_preparations")
@Getter
@NoArgsConstructor
public class AxProjectPreparation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ax_project_id", nullable = false, unique = true)
    private AxProject project;

    @Column(name = "sales_experience", length = 50)
    private String salesExperience;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "prepared_materials", columnDefinition = "json")
    private List<String> preparedMaterials = new ArrayList<>();

    @Column(name = "other_materials", columnDefinition = "TEXT")
    private String otherMaterials;

    @Column(name = "desired_start_month", length = 10)
    private String desiredStartMonth;

    @Column(name = "constraints", columnDefinition = "TEXT")
    private String constraints;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public AxProjectPreparation(AxProject project) {
        this.project = project;
    }

    public void update(String salesExperience, List<String> preparedMaterials,
                       String otherMaterials, String desiredStartMonth, String constraints) {
        this.salesExperience = salesExperience;
        this.preparedMaterials = new ArrayList<>(preparedMaterials);
        this.otherMaterials = otherMaterials;
        this.desiredStartMonth = desiredStartMonth;
        this.constraints = constraints;
    }

    @PrePersist
    void prePersist() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
