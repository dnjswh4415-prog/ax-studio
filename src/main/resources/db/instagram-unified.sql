CREATE TABLE IF NOT EXISTS ax_instagram_oauth_states (
  state_hash CHAR(64) PRIMARY KEY,
  user_id BIGINT NOT NULL,
  ax_project_id BIGINT NOT NULL,
  config_id VARCHAR(40) NOT NULL,
  expires_at DATETIME(6) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (ax_project_id) REFERENCES ax_projects(id),
  INDEX (expires_at)
);

CREATE TABLE IF NOT EXISTS ax_instagram_connections (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  ax_project_id BIGINT NOT NULL,
  instagram_id VARCHAR(40) NOT NULL,
  username VARCHAR(100) NOT NULL,
  client_business_id VARCHAR(40) NOT NULL,
  config_id VARCHAR(40) NOT NULL,
  access_token_encrypted TEXT,
  expires_at DATETIME(6),
  can_publish BOOLEAN NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'CONNECTED',
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  UNIQUE (ax_project_id,instagram_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (ax_project_id) REFERENCES ax_projects(id)
);
