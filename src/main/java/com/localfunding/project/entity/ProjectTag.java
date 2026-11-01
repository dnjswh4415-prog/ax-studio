package com.localfunding.project.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(
        name = "project_tags",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_project_tag",
                        columnNames = {
                                "project_id",
                                "name"
                        }
                )
        }
)
@Getter
@NoArgsConstructor
public class ProjectTag {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    /*
     * 하나의 Project에는
     * 여러 개의 Tag가 들어갈 수 있다.
     *
     * Project 1 : N ProjectTag
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "project_id",
            nullable = false
    )
    private Project project;


    /*
     * 검색 태그
     *
     * 예:
     * 도자기
     * 안성
     * 수공예
     */
    @Column(
            nullable = false,
            length = 30
    )
    private String name;


    public ProjectTag(
            Project project,
            String name
    ) {

        this.project = project;
        this.name = name;
    }
}