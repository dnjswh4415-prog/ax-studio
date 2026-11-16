package com.localfunding.ax.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "ax_project_goals")
@Getter
@NoArgsConstructor
public class AxProjectGoal {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ax_project_id", nullable = false, unique = true)
    private AxProject axProject;

    @Column(name = "goal_type", length = 50)
    private String goalType;

    @Column(name = "sales_channel", length = 50)
    private String salesChannel;

    @Column(name = "preparation_level", length = 50)
    private String preparationLevel;

    @Column(name = "product_category", length = 100)
    private String productCategory;

    @Column(name = "target_customer", columnDefinition = "TEXT")
    private String targetCustomer;

    @Column(name = "goal_description", columnDefinition = "TEXT")
    private String goalDescription;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public AxProjectGoal(AxProject axProject) {
        this.axProject = axProject;
    }

    public void setGoal(String goalType) {
        this.goalType = goalType;
        this.goalDescription = switch (goalType) {
            case "ONLINE_FUNDING" -> "온라인 판매와 펀딩 준비";
            case "BRANDING" -> "브랜드 방향 및 메시지 정리";
            default -> throw new IllegalArgumentException("지원하지 않는 목표입니다.");
        };
    }

    public void setSalesChannel(String salesChannel) {
        this.salesChannel = salesChannel;
    }

    @PrePersist
    void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
