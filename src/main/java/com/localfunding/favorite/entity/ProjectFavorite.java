package com.localfunding.favorite.entity;

import com.localfunding.project.entity.Project;
import com.localfunding.user.entity.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "project_favorites",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_project_favorite_user_project",
                        columnNames = {
                                "user_id",
                                "project_id"
                        }
                )
        }
)
@Getter
@NoArgsConstructor
public class ProjectFavorite {

    @Id
    @GeneratedValue(
            strategy = GenerationType.IDENTITY
    )
    private Long id;


    /*
     * 찜한 사용자
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "user_id",
            nullable = false
    )
    private User user;


    /*
     * 찜한 프로젝트
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "project_id",
            nullable = false
    )
    private Project project;


    @Column(nullable = false)
    private LocalDateTime createdAt;


    public ProjectFavorite(
            User user,
            Project project
    ) {

        this.user = user;
        this.project = project;
    }


    @PrePersist
    public void prePersist() {

        this.createdAt =
                LocalDateTime.now();
    }
}