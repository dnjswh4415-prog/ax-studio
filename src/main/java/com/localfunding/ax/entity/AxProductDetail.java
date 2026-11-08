package com.localfunding.ax.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "ax_product_details")
@Getter
@NoArgsConstructor
public class AxProductDetail {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ax_project_id", nullable = false, unique = true)
    private AxProject project;
    @Column(name = "product_name", nullable = false, length = 200)
    private String productName;
    @Column(length = 500)
    private String material;
    @Column(name = "product_contents", columnDefinition = "TEXT")
    private String productContents;
    @Column(length = 200)
    private String dimensions;
    @Column(name = "usage_instructions", columnDefinition = "TEXT")
    private String usageInstructions;
    @Column(name = "creative_intent", columnDefinition = "TEXT")
    private String creativeIntent;
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public AxProductDetail(AxProject project) { this.project = project; }
    public void update(String productName, String material, String productContents,
                       String dimensions, String usageInstructions, String creativeIntent) {
        this.productName = productName;
        this.material = material;
        this.productContents = productContents;
        this.dimensions = dimensions;
        this.usageInstructions = usageInstructions;
        this.creativeIntent = creativeIntent;
    }
    @PrePersist
    public void onCreate() { createdAt = LocalDateTime.now(); updatedAt = createdAt; }
    @PreUpdate
    public void onUpdate() { updatedAt = LocalDateTime.now(); }
}
