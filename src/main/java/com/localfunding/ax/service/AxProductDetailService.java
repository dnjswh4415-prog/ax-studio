package com.localfunding.ax.service;

import com.localfunding.ax.dto.AxProductDetailRequest;
import com.localfunding.ax.dto.AxProductDetailResponse;
import com.localfunding.ax.entity.AxProductDetail;
import com.localfunding.ax.entity.AxProject;
import com.localfunding.ax.repository.AxProductDetailRepository;
import com.localfunding.ax.repository.AxProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class AxProductDetailService {
    private final AxProjectRepository projects;
    private final AxProductDetailRepository details;

    @Transactional
    public AxProductDetailResponse save(Long userId, Long projectId, AxProductDetailRequest req) {
        AxProject project = ownedProject(userId, projectId);
        if (!"DRAFT".equals(project.getStatus()) && !"IN_PROGRESS".equals(project.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "현재 상태에서 수정할 수 없는 프로젝트입니다.");
        }
        AxProductDetail detail = details.findByProject_Id(projectId)
                .orElseGet(() -> new AxProductDetail(project));
        detail.update(req.productName().trim(), req.material().trim(), req.productContents().trim(),
                req.dimensions().trim(), req.usageInstructions().trim(), req.creativeIntent().trim());
        details.save(detail);
        return response(detail);
    }

    @Transactional(readOnly = true)
    public AxProductDetailResponse get(Long userId, Long projectId) {
        ownedProject(userId, projectId);
        // No saved detail yet is a normal form state, not an HTTP error.
        // The controller returns 204; missing / foreign projects still return 404 / 403.
        return details.findByProject_Id(projectId).map(this::response).orElse(null);
    }

    private AxProject ownedProject(Long userId, Long projectId) {
        AxProject project = projects.findById(projectId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "프로젝트를 찾을 수 없습니다."));
        if (!project.getUser().getId().equals(userId))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "다른 사용자의 프로젝트입니다.");
        return project;
    }

    private AxProductDetailResponse response(AxProductDetail d) {
        return new AxProductDetailResponse(d.getProject().getId(), d.getProductName(), d.getMaterial(),
                d.getProductContents(), d.getDimensions(), d.getUsageInstructions(), d.getCreativeIntent());
    }
}
