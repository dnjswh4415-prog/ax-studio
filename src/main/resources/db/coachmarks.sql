-- Account-level onboarding history; independent of projects.
CREATE TABLE IF NOT EXISTS ax_coachmark_history (
    user_id BIGINT NOT NULL,
    guide_key VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    seen_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (user_id, guide_key),
    CONSTRAINT fk_ax_coachmark_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
