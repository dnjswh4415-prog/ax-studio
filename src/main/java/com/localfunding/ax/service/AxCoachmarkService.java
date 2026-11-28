package com.localfunding.ax.service;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;

@Service
public class AxCoachmarkService {
    private static final Set<String> GUIDES = Set.of(
            "coach_intro", "product", "brand", "pricing", "shipping", "sns_channel", "sns_youtube");
    private final JdbcTemplate jdbc;

    public AxCoachmarkService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<String> seen(Long userId) {
        requireUser(userId);
        return jdbc.queryForList("""
                SELECT guide_key FROM ax_coachmark_history
                WHERE user_id = ? ORDER BY guide_key
                """, String.class, userId).stream().filter(GUIDES::contains).toList();
    }

    public void remember(Long userId, String guide) {
        requireUser(userId);
        if (guide == null || !GUIDES.contains(guide)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "지원하지 않는 안내입니다.");
        }
        jdbc.update("""
                INSERT INTO ax_coachmark_history(user_id, guide_key) VALUES (?, ?)
                ON DUPLICATE KEY UPDATE seen_at = seen_at
                """, userId, guide);
    }

    private static void requireUser(Long userId) {
        if (userId == null || userId <= 0) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        }
    }
}
