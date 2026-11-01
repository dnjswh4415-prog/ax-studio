package com.localfunding.project.controller;
import com.localfunding.project.dto.ProjectRejectRequest;
import com.localfunding.project.dto.ProjectResponse;
import com.localfunding.project.service.ProjectService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;



import java.util.List;

@RestController
@RequestMapping("/api/admin/projects")
@RequiredArgsConstructor
public class AdminProjectController {

    private final ProjectService projectService;


    /*
     * =========================================
     * 심사 대기 프로젝트 목록
     * =========================================
     *
     * GET /api/admin/projects/review
     */
    @GetMapping("/review")
    public List<ProjectResponse> getReviewProjects() {

        return projectService
                .getReviewProjects();
    }


    /*
     * =========================================
     * 프로젝트 승인
     * =========================================
     *
     * PATCH /api/admin/projects/{projectId}/approve
     *
     * REVIEW → APPROVED
     */
    @PatchMapping("/{projectId}/approve")
    public ProjectResponse approveProject(

            @PathVariable
            Long projectId

    ) {

        return projectService
                .approveProject(
                        projectId
                );
    }


    /*
     * =========================================
     * 프로젝트 반려
     * =========================================
     *
     * PATCH /api/admin/projects/{projectId}/reject
     *
     * REVIEW → REJECTED
     *
     * JSON Body로 반려 사유를 받는다.
     */
    /*
     * =========================================
     * 프로젝트 반려
     * =========================================
     *
     * PATCH /api/admin/projects/{projectId}/reject
     */
    @PatchMapping("/{projectId}/reject")
    public ProjectResponse rejectProject(

            @PathVariable
            Long projectId,

            /*
             * JSON으로 반려 사유를 받는다.
             */
            @Valid
            @RequestBody
            ProjectRejectRequest request

    ) {

        return projectService
                .rejectProject(
                        projectId,
                        request.reason()
                );
    }
}