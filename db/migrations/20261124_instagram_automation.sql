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
