CREATE TABLE IF NOT EXISTS `ax_artifacts` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `ax_project_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `artifact_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `content` longtext COLLATE utf8mb4_unicode_ci,
  `file_url` varchar(2048) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'SAVED',
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_ax_artifacts_project` (`ax_project_id`),
  KEY `fk_ax_artifacts_user` (`user_id`),
  CONSTRAINT `fk_ax_artifacts_project` FOREIGN KEY (`ax_project_id`) REFERENCES `ax_projects` (`id`),
  CONSTRAINT `fk_ax_artifacts_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ax_brand_profiles` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `ax_project_id` bigint NOT NULL,
  `concept_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `concept_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `brand_name` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `slogan` varchar(300) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tone` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'CONCEPT_SELECTED',
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_ax_brand_profiles_project` (`ax_project_id`),
  CONSTRAINT `fk_ax_brand_profiles_project` FOREIGN KEY (`ax_project_id`) REFERENCES `ax_projects` (`id`),
  CONSTRAINT `chk_ax_brand_profiles_status` CHECK ((`status` in (_utf8mb4'CONCEPT_SELECTED',_utf8mb4'CONFIRMED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ax_product_targets` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `ax_project_id` bigint NOT NULL,
  `target_customer` text NOT NULL,
  `use_case` text NOT NULL,
  `differentiation` text NOT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `ax_project_id` (`ax_project_id`),
  CONSTRAINT `fk_ax_product_targets_project` FOREIGN KEY (`ax_project_id`) REFERENCES `ax_projects` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `ax_conversations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `ax_project_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `title` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `summary` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `fk_ax_conv_project` (`ax_project_id`),
  KEY `fk_ax_conv_user` (`user_id`),
  CONSTRAINT `fk_ax_conv_project` FOREIGN KEY (`ax_project_id`) REFERENCES `ax_projects` (`id`),
  CONSTRAINT `fk_ax_conv_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ax_messages` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `conversation_id` bigint NOT NULL,
  `role` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `content` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `model_name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `input_tokens` int DEFAULT NULL,
  `output_tokens` int DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_ax_messages_conversation` (`conversation_id`,`id`),
  CONSTRAINT `fk_ax_messages_conversation` FOREIGN KEY (`conversation_id`) REFERENCES `ax_conversations` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ax_sales_plans (
  ax_project_id BIGINT NOT NULL,
  unit_cost BIGINT NOT NULL,
  production_quantity INT NOT NULL,
  expected_sales INT NOT NULL,
  unit_price BIGINT NOT NULL,
  shipping_cost BIGINT NOT NULL,
  shipping_charged BIGINT NOT NULL,
  fixed_cost BIGINT NOT NULL,
  sales_fee_percent DECIMAL(5,2) NOT NULL,
  status VARCHAR(30) NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  confirmed_at DATETIME(6),
  PRIMARY KEY (ax_project_id),
  CONSTRAINT fk_ax_sales_plans_project FOREIGN KEY (ax_project_id) REFERENCES ax_projects (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- AX Studio 5단계 유튜브 OAuth 연결 및 게시 기록
-- Google refresh token은 AES-GCM 암호문만 저장합니다.
CREATE TABLE IF NOT EXISTS ax_youtube_oauth_states (
  state_hash CHAR(64) NOT NULL PRIMARY KEY,
  ax_project_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  expires_at DATETIME(6) NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  INDEX idx_ax_youtube_oauth_expires (expires_at),
  CONSTRAINT fk_ax_youtube_oauth_project FOREIGN KEY (ax_project_id) REFERENCES ax_projects(id),
  CONSTRAINT fk_ax_youtube_oauth_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ax_youtube_connections (
  ax_project_id BIGINT NOT NULL PRIMARY KEY,
  user_id BIGINT NOT NULL,
  channel_id VARCHAR(100) NOT NULL,
  channel_title VARCHAR(200) NOT NULL,
  channel_handle VARCHAR(200) NULL,
  refresh_token_encrypted TEXT NOT NULL,
  connected_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_ax_youtube_connection_project FOREIGN KEY (ax_project_id) REFERENCES ax_projects(id),
  CONSTRAINT fk_ax_youtube_connection_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ax_youtube_uploads (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  ax_project_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  youtube_video_id VARCHAR(100) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  privacy_status VARCHAR(20) NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  INDEX idx_ax_youtube_uploads_project (ax_project_id),
  CONSTRAINT fk_ax_youtube_upload_project FOREIGN KEY (ax_project_id) REFERENCES ax_projects(id),
  CONSTRAINT fk_ax_youtube_upload_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Gemini Omni 1.2 Flash: private reference images and asynchronous video generation jobs
CREATE TABLE IF NOT EXISTS ax_ai_video_references (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  ax_project_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  storage_name VARCHAR(128) NOT NULL,
  mime_type VARCHAR(40) NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME(6) NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  INDEX idx_ax_ai_reference_expiry (expires_at),
  INDEX idx_ax_ai_reference_project (ax_project_id, user_id),
  CONSTRAINT fk_ax_ai_reference_project FOREIGN KEY (ax_project_id) REFERENCES ax_projects(id),
  CONSTRAINT fk_ax_ai_reference_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ax_ai_video_jobs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  ax_project_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  operation_id VARCHAR(512) NOT NULL,
  model VARCHAR(150) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'processing',
  prompt TEXT NOT NULL,
  aspect_ratio VARCHAR(10) NOT NULL,
  resolution VARCHAR(20) NOT NULL DEFAULT '720p',
  duration_seconds INT NOT NULL DEFAULT 15,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  INDEX idx_ax_ai_video_jobs_project (ax_project_id, user_id, id),
  CONSTRAINT fk_ax_ai_video_job_project FOREIGN KEY (ax_project_id) REFERENCES ax_projects(id),
  CONSTRAINT fk_ax_ai_video_job_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Gemini Omni 생성 결과/실패 원인. 기존 ax_ai_video_jobs를 ALTER 하지 않아도 적용됩니다.
-- 완료 MP4는 DB가 아닌 서버 비공개 폴더에 보관하고 파일명만 기록합니다.
CREATE TABLE IF NOT EXISTS ax_detail_video_jobs (
  job_id BIGINT PRIMARY KEY,
  approval_id CHAR(36) NOT NULL,
  INDEX idx_ax_detail_video_approval(approval_id),
  CONSTRAINT fk_ax_detail_video_job FOREIGN KEY(job_id) REFERENCES ax_ai_video_jobs(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ax_video_productions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  ax_project_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  target_duration INT NOT NULL,
  aspect_ratio VARCHAR(10) NOT NULL,
  storage_prefix CHAR(36) NOT NULL UNIQUE,
  status VARCHAR(30) NOT NULL DEFAULT 'queued',
  error_message VARCHAR(1200) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  INDEX idx_ax_production_project(ax_project_id,user_id,id),
  CONSTRAINT fk_ax_production_project FOREIGN KEY(ax_project_id) REFERENCES ax_projects(id),
  CONSTRAINT fk_ax_production_user FOREIGN KEY(user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ax_video_production_clips (
  production_id BIGINT NOT NULL,
  sequence_number INT NOT NULL,
  video_job_id BIGINT NULL,
  prompt TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'queued',
  PRIMARY KEY(production_id,sequence_number),
  CONSTRAINT fk_ax_clip_production FOREIGN KEY(production_id) REFERENCES ax_video_productions(id),
  CONSTRAINT fk_ax_clip_video FOREIGN KEY(video_job_id) REFERENCES ax_ai_video_jobs(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Per-clip original reference and variable duration. Older productions have no rows here.
CREATE TABLE IF NOT EXISTS ax_video_clip_references (
  production_id BIGINT NOT NULL,
  sequence_number INT NOT NULL,
  photo_index INT NOT NULL,
  duration_seconds INT NOT NULL,
  PRIMARY KEY(production_id,sequence_number),
  CONSTRAINT fk_ax_video_clip_ref_production FOREIGN KEY(production_id) REFERENCES ax_video_productions(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ax_video_visual_modes (
  production_id BIGINT PRIMARY KEY,
  visual_mode VARCHAR(24) NOT NULL,
  CONSTRAINT fk_ax_video_visual_mode_production FOREIGN KEY(production_id) REFERENCES ax_video_productions(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ax_ai_video_job_results (
  job_id BIGINT NOT NULL PRIMARY KEY,
  provider_status VARCHAR(50) NULL,
  error_message VARCHAR(1200) NULL,
  storage_name VARCHAR(128) NULL,
  content_bytes BIGINT NULL,
  checked_at DATETIME(6) NULL,
  saved_at DATETIME(6) NULL,
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_ax_ai_video_job_result FOREIGN KEY (job_id) REFERENCES ax_ai_video_jobs(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
