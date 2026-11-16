package com.localfunding.ax.service;

import com.localfunding.ax.dto.AxGoalRequest;
import com.localfunding.ax.dto.AxGoalResponse;
import com.localfunding.ax.entity.AxProject;
import com.localfunding.ax.entity.AxProjectGoal;
import com.localfunding.ax.repository.AxProjectRepository;
import com.localfunding.ax.repository.AxProjectGoalRepository;
import com.localfunding.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class AxGoalService {
    private final UserRepository userRepository;
    private final AxProjectRepository projectRepository;
    private final AxProjectGoalRepository goalRepository;

    @Transactional
    public AxGoalResponse save(Long userId, AxGoalRequest request) {
        AxProject project;
        if (request.projectId() == null) {
            var user = userRepository.findById(userId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "사용자를 찾을 수 없습니다."));
            project = projectRepository.save(new AxProject(user));
        } else {
            project = projectRepository.findById(request.projectId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "프로젝트를 찾을 수 없습니다."));
            if (!project.getUser().getId().equals(userId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "본인 프로젝트만 수정할 수 있습니다.");
            }
            if (!"DRAFT".equals(project.getStatus())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "임시 프로젝트만 수정할 수 있습니다.");
            }
        }

        AxProjectGoal goal = goalRepository.findByAxProjectId(project.getId())
                .orElseGet(() -> new AxProjectGoal(project));
        goal.setGoal(request.goalType().name());
        if (request.salesChannel() != null) {
            goal.setSalesChannel(request.salesChannel());
        }
        goalRepository.save(goal);
        return new AxGoalResponse(project.getId(), goal.getGoalType(), project.getStatus());
    }
}
