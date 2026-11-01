package com.localfunding.follow.entity;

import com.localfunding.creator.entity.Creator;
import com.localfunding.user.entity.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "creator_follows",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_creator_follow_user_creator",
                        columnNames = {
                                "user_id",
                                "creator_id"
                        }
                )
        }
)
@Getter
@NoArgsConstructor
public class CreatorFollow {

    @Id
    @GeneratedValue(
            strategy = GenerationType.IDENTITY
    )
    private Long id;


    /*
     * 팔로우한 사용자
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "user_id",
            nullable = false
    )
    private User user;


    /*
     * 팔로우 대상 창작자
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "creator_id",
            nullable = false
    )
    private Creator creator;


    @Column(nullable = false)
    private LocalDateTime createdAt;


    public CreatorFollow(
            User user,
            Creator creator
    ) {

        this.user = user;
        this.creator = creator;
    }


    @PrePersist
    public void prePersist() {

        this.createdAt =
                LocalDateTime.now();
    }
}