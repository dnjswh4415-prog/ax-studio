-- Additive migration: existing OAuth connections and AX chat tables are reused.
CREATE TABLE IF NOT EXISTS ax_instagram_generation_jobs (
 id CHAR(36) PRIMARY KEY, ax_project_id BIGINT NOT NULL, user_id BIGINT NOT NULL,
 idempotency_key VARCHAR(80) NOT NULL, request_json LONGTEXT NOT NULL, result_json LONGTEXT,
 status VARCHAR(20) NOT NULL DEFAULT 'QUEUED', error_message VARCHAR(500), locked_until DATETIME(6),
 input_tokens INT, output_tokens INT, model_name VARCHAR(100),
 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 UNIQUE(ax_project_id,idempotency_key), FOREIGN KEY(ax_project_id) REFERENCES ax_projects(id), FOREIGN KEY(user_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS ax_instagram_assets (
 id CHAR(36) PRIMARY KEY, ax_project_id BIGINT NOT NULL, user_id BIGINT NOT NULL,
 storage_name VARCHAR(80) NOT NULL, width INT NOT NULL, height INT NOT NULL,
 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 FOREIGN KEY (ax_project_id) REFERENCES ax_projects(id), FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS ax_instagram_publications (
 id CHAR(36) PRIMARY KEY, ax_project_id BIGINT NOT NULL, user_id BIGINT NOT NULL,
 connection_id BIGINT NOT NULL, idempotency_key VARCHAR(80) NOT NULL, request_hash CHAR(64) NOT NULL,
 snapshot LONGTEXT NOT NULL, caption TEXT NOT NULL, asset_ids TEXT NOT NULL,
 status VARCHAR(24) NOT NULL DEFAULT 'QUEUED', scheduled_at DATETIME(6),
 stage VARCHAR(80) NOT NULL DEFAULT 'QUEUED', completed_items INT NOT NULL DEFAULT 0,
 total_items INT NOT NULL, child_ids TEXT, container_id VARCHAR(80), media_id VARCHAR(80), permalink TEXT,
 error_code VARCHAR(80), error_message VARCHAR(500), locked_until DATETIME(6), attempts INT NOT NULL DEFAULT 0, started_at DATETIME(6),
 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 UNIQUE (ax_project_id,idempotency_key), INDEX (status,scheduled_at,locked_until),
 FOREIGN KEY (ax_project_id) REFERENCES ax_projects(id), FOREIGN KEY (user_id) REFERENCES users(id),
 FOREIGN KEY (connection_id) REFERENCES ax_instagram_connections(id)
);
CREATE TABLE IF NOT EXISTS ax_instagram_media_cache (
 connection_id BIGINT NOT NULL, media_id VARCHAR(80) NOT NULL, payload LONGTEXT NOT NULL,
 insights LONGTEXT, insights_error VARCHAR(500), synced_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 PRIMARY KEY (connection_id,media_id), FOREIGN KEY (connection_id) REFERENCES ax_instagram_connections(id)
);
CREATE TABLE IF NOT EXISTS ax_instagram_sync_state (
 connection_id BIGINT PRIMARY KEY, synced_at DATETIME(6), insights LONGTEXT,
 error_message VARCHAR(500), locked_until DATETIME(6),
 FOREIGN KEY (connection_id) REFERENCES ax_instagram_connections(id)
);
CREATE TABLE IF NOT EXISTS ax_instagram_automation_rules (
 connection_id BIGINT PRIMARY KEY, comment_enabled BOOLEAN NOT NULL DEFAULT FALSE,
 dm_enabled BOOLEAN NOT NULL DEFAULT FALSE, keyword VARCHAR(80) NOT NULL,
 reply_text VARCHAR(1000) NOT NULL, updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 FOREIGN KEY (connection_id) REFERENCES ax_instagram_connections(id)
);
CREATE TABLE IF NOT EXISTS ax_instagram_events (
 id CHAR(64) PRIMARY KEY, connection_id BIGINT NOT NULL, event_type VARCHAR(20) NOT NULL,
 external_id VARCHAR(200) NOT NULL, sender_id VARCHAR(80), event_text TEXT,
 occurred_at DATETIME(6) NOT NULL, status VARCHAR(24) NOT NULL DEFAULT 'QUEUED',
 response_text TEXT, response_id VARCHAR(200), error_message VARCHAR(500), locked_until DATETIME(6),
 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 INDEX (status,locked_until), FOREIGN KEY (connection_id) REFERENCES ax_instagram_connections(id)
);
CREATE TABLE IF NOT EXISTS ax_instagram_response_locks (
 instagram_id VARCHAR(80) PRIMARY KEY, lease_token CHAR(36), locked_until DATETIME(6)
);
