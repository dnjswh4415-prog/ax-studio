package com.localfunding.ax.service;

import com.localfunding.ax.dto.AxPreparationRequest;
import com.localfunding.ax.dto.AxPreparationResponse;
import com.localfunding.ax.entity.AxProject;
import com.localfunding.ax.entity.AxProjectPreparation;
import com.localfunding.ax.repository.AxProjectPreparationRepository;
import com.localfunding.ax.repository.AxProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AxPreparationService {
    private final AxProjectRepository projects;
    private final AxProjectPreparationRepository preparations;

    @Transactional
    public AxPreparationResponse save(Long userId, Long projectId, AxPreparationRequest request) {
        AxProject project = ownedProject(userId, projectId);
        if (!"DRAFT".equals(project.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "임시 프로젝트만 수정할 수 있습니다.");
        }
        project.updatePreparationDetails(request.projectName().trim(), request.projectDescription().trim());
        AxProjectPreparation prep = preparations.findByProject_Id(projectId)
                .orElseGet(() -> new AxProjectPreparation(project));
        List<String> materials = request.preparedMaterials().stream().map(String::trim).distinct().toList();
        prep.update(request.salesExperience().trim(), materials,
                request.otherMaterials(), request.desiredStartMonth(), request.constraints());
        preparations.save(prep);
        return toResponse(project, prep);
    }

    @Transactional(readOnly = true)
    public AxPreparationResponse get(Long userId, Long projectId) {
        AxProject project = ownedProject(userId, projectId);
        AxProjectPreparation prep = preparations.findByProject_Id(projectId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "준비 상태가 저장되지 않았습니다."));
        return toResponse(project, prep);
    }

    private AxProject ownedProject(Long userId, Long projectId) {
        AxProject project = projects.findById(projectId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "프로젝트를 찾을 수 없습니다."));
        if (!project.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "다른 사용자의 프로젝트입니다.");
        }
        return project;
    }

    private AxPreparationResponse toResponse(AxProject project, AxProjectPreparation prep) {
        return new AxPreparationResponse(project.getId(), project.getTitle(), project.getDescription(),
                prep.getSalesExperience(), Optional.ofNullable(prep.getPreparedMaterials()).orElseGet(List::of),
                prep.getOtherMaterials(), prep.getDesiredStartMonth(), prep.getConstraints());
    }
}
