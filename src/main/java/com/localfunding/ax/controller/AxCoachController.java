package com.localfunding.ax.controller;

import com.localfunding.ax.service.AxCoachContext;
import com.localfunding.ax.service.AxCoachHistory;
import com.localfunding.ax.service.AxCoachOpenAi;
import com.localfunding.ax.service.AxCoachSuggestionService;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.io.PrintWriter;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/ax/projects/{projectId}/coach")
public class AxCoachController {
    private static final Logger log = LoggerFactory.getLogger(AxCoachController.class);
    private final Set<Long> generating = ConcurrentHashMap.newKeySet();
    private final AxCoachHistory history;
    private final AxCoachContext context;
    private final AxCoachOpenAi openAi;
    private final JsonMapper mapper;
    private final AxCoachSuggestionService suggestions;

    public AxCoachController(AxCoachHistory history, AxCoachContext context, AxCoachOpenAi openAi,
                             JsonMapper mapper, AxCoachSuggestionService suggestions) {
        this.history = history;
        this.context = context;
        this.openAi = openAi;
        this.mapper = mapper;
        this.suggestions = suggestions;
    }

    /** Review one saved assistant turn and propose allowlisted changes to the current step. */
    @PostMapping(value = "/suggestions", consumes = "application/json")
    public org.springframework.http.ResponseEntity<?> applySuggestion(@PathVariable long projectId,
            @AuthenticationPrincipal Long userId,
            @RequestBody AxCoachSuggestionService.ApplyRequest request) {
        try {
            return org.springframework.http.ResponseEntity.ok()
                    .header("Cache-Control", "no-store").body(suggestions.suggest(projectId, userId, request));
        } catch (ResponseStatusException ex) {
            return org.springframework.http.ResponseEntity.status(ex.getStatusCode())
                    .header("Cache-Control", "no-store")
                    .body(Map.of("status", ex.getStatusCode().value(), "message",
                            ex.getReason() == null ? "추천안을 적용하지 못했어요. 다시 시도해주세요." : ex.getReason()));
        }
    }

    @GetMapping
    public AxCoachHistory.Page history(@PathVariable long projectId, @AuthenticationPrincipal Long userId,
                                       @RequestParam(required = false) Long before, HttpServletResponse response) {
        history.requireOwner(projectId, userId);
        response.setHeader("Cache-Control", "no-store");
        return history.page(projectId, userId, before, 50);
    }

    @PostMapping(consumes = "application/json")
    public void send(@PathVariable long projectId, @AuthenticationPrincipal Long userId,
                     @RequestBody JsonNode request, HttpServletResponse response) throws IOException {
        history.requireOwner(projectId, userId);
        JsonNode message = request.path("message");
        JsonNode page = request.path("page");
        JsonNode after = request.path("after");
        String screen = request.path("screen").asText("");
        if (!message.isString() || message.asText().isBlank() || message.asText().length() > 4000
                || !request.path("screen").isString() || !screen.matches("[a-z0-9_]{1,70}")
                || !page.isString() || page.asText().isBlank() || page.asText().length() > 150
                || !after.isIntegralNumber() || !after.canConvertToLong() || after.longValue() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "질문 또는 페이지 정보가 올바르지 않습니다.");
        }
        openAi.requireConfigured();
        if (!generating.add(projectId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "이 프로젝트의 답변을 생성하고 있어요.");
        }
        try {
            var previous = history.page(projectId, userId, null, 12).messages();
            history.requireCurrent(previous, after.longValue());
            String project = context.describe(projectId, userId, screen, page.asText(), request.path("writing"));
            stream(response, projectId, userId, after.longValue(), message.asText().strip(), project, previous);
        } finally {
            generating.remove(projectId);
        }
    }

    private void stream(HttpServletResponse response, long projectId, long userId, long after, String question,
                        String project, java.util.List<AxCoachHistory.Message> previous) throws IOException {
        response.setContentType("application/x-ndjson;charset=UTF-8");
        response.setHeader("Cache-Control", "no-store");
        response.setHeader("X-Accel-Buffering", "no");
        PrintWriter writer = response.getWriter();
        try {
            var reply = openAi.generate(project, previous, question, text -> write(writer, Map.of("type", "delta", "text", text)));
            var saved = history.append(projectId, userId, after, question, reply);
            write(writer, Map.of("type", "done", "messages", saved));
        } catch (ResponseStatusException ex) {
            write(writer, Map.of("type", "error", "status", ex.getStatusCode().value(), "message", ex.getReason()));
        } catch (DataAccessException ex) {
            log.error("AX coach history save failed for project {}", projectId, ex);
            write(writer, Map.of("type", "error", "status", 500, "message", "대화를 저장하지 못했어요. 다시 시도해주세요."));
        } catch (IOException ex) {
            log.debug("AX coach client disconnected for project {}", projectId);
        }
    }

    private void write(PrintWriter writer, Map<String, ?> event) throws IOException {
        writer.println(mapper.writeValueAsString(event));
        if (writer.checkError()) throw new IOException("AX coach client disconnected");
    }
}
