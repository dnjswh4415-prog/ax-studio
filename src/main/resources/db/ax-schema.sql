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
