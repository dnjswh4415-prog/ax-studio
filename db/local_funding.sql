-- MySQL dump 10.13  Distrib 8.0.44, for Win64 (x86_64)
--
-- Host: localhost    Database: local_funding
-- ------------------------------------------------------
-- Server version	8.0.44

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `local_funding`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `local_funding` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `local_funding`;

--
-- Table structure for table `ax_analysis_results`
--

DROP TABLE IF EXISTS `ax_analysis_results`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ax_analysis_results` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `ax_project_id` bigint NOT NULL,
  `status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `readiness_level` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `readiness_score` int DEFAULT NULL,
  `strengths` json DEFAULT NULL,
  `missing_items` json DEFAULT NULL,
  `recommendations` json DEFAULT NULL,
  `analysis_summary` text COLLATE utf8mb4_unicode_ci,
  `model_name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `input_hash` char(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `completed_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ax_analysis_project` (`ax_project_id`,`created_at`),
  CONSTRAINT `fk_ax_analysis_project` FOREIGN KEY (`ax_project_id`) REFERENCES `ax_projects` (`id`),
  CONSTRAINT `chk_ax_readiness_score` CHECK (((`readiness_score` is null) or (`readiness_score` between 0 and 100)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ax_analysis_results`
--

LOCK TABLES `ax_analysis_results` WRITE;
/*!40000 ALTER TABLE `ax_analysis_results` DISABLE KEYS */;
/*!40000 ALTER TABLE `ax_analysis_results` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ax_artifacts`
--

DROP TABLE IF EXISTS `ax_artifacts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ax_artifacts` (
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
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ax_artifacts`
--

LOCK TABLES `ax_artifacts` WRITE;
/*!40000 ALTER TABLE `ax_artifacts` DISABLE KEYS */;
INSERT INTO `ax_artifacts` VALUES (1,10,4,'DRAFT_SNAPSHOT','AX 임시저장','{\"values\":{\"targetCustomer\":\"Text / 자신의 공간을 차분하게 꾸미고 싶은 사람\",\"useCase\":\"Text / 하루를 마친 뒤 침대 곁에 두고 나만의 분위기를 만드는 순간\",\"differentiation\":\"Text / 패브릭의 질감과 향으로 작은 공간에 취향을 더하는 소품\",\"productName\":\"123124\",\"material\":\"123123\",\"productContents\":\"123123\",\"dimensions\":\"51351\",\"usageInstructions\":\"사용방법\",\"creativeIntent\":\"작품의 담은 의도\",\"projectName\":\"123\",\"projectDescription\":\"123123\",\"salesExperience\":\"온라인 판매 경험\",\"preparedMaterials\":\"제품 사진|제품 샘플|소개 글(상세 설명)\",\"otherMaterial\":\"\",\"startMonth\":\"2027-01\",\"setupConstraints\":\"Text / 11월 공개 희망 · 혼자 제작하며 하루 최대 5개 제작 가능\",\"target\":\"자신의 공간을 차분하게 꾸미고 싶은 사람\",\"scene\":\"하루를 마친 뒤 침대 곁에 두고 나만의 분위기를 만드는 순간\",\"difference\":\"패브릭의 질감과 향으로 작은 공간에 취향을 더하는 소품\",\"brandingExists\":\"NO\",\"status\":\"상품기획 완료 · 브랜딩 준비 중\",\"next\":\"브랜드 콘셉트와 이름을 정해요\",\"p1\":\"완료\",\"p2\":\"진행 중\",\"snsChannel\":\"인스타그램\"},\"screen\":\"brand\"}',NULL,'SAVED','2026-11-08 14:16:53.664817','2026-11-08 14:17:56.071031'),(2,11,2,'DRAFT_SNAPSHOT','AX 임시저장','{\"values\":{\"targetCustomer\":\"Text / 자신의 공간을 차분하게 꾸미고 싶은 사람\",\"useCase\":\"Text / 하루를 마친 뒤 침대 곁에 두고 나만의 분위기를 만드는 순간\",\"differentiation\":\"Text / 패브릭의 질감과 향으로 작은 공간에 취향을 더하는 소품\",\"productName\":\"ui,yf\",\"material\":\",fiuy\",\"productContents\":\",fiuy\",\"dimensions\":\",ifuy\",\"usageInstructions\":\"abrte\",\"creativeIntent\":\"baert\",\"projectName\":\"yiullg,\",\"projectDescription\":\"fyui,fyui\",\"salesPreparation\":\"온라인 판매 경험 · 제품 사진, 가격표, 소개 글(상세 설명)\",\"scheduleConstraints\":\"시작 희망: 2027-06 · yfui,fyui,\",\"projectNameEdited\":true,\"goal\":\"온라인 판매\",\"salesChannel\":\"펀딩 판매\",\"salesExperience\":\"온라인 판매 경험\",\"preparedMaterials\":\"제품 사진|가격표|소개 글(상세 설명)\",\"startMonth\":\"2027-06\",\"setupConstraints\":\"yfui,fyui,\",\"status\":\"상품기획 완료 · 브랜딩 준비 중\",\"next\":\"브랜드 콘셉트와 이름을 정해요\",\"target\":\"자신의 공간을 차분하게 꾸미고 싶은 사람\",\"scene\":\"하루를 마친 뒤 침대 곁에 두고 나만의 분위기를 만드는 순간\",\"difference\":\"패브릭의 질감과 향으로 작은 공간에 취향을 더하는 소품\",\"brandingExists\":\"NO\",\"p1\":\"완료\",\"p2\":\"진행 중\",\"brand\":\"일상의 작은 쉼\",\"slogan\":\"나의 공간에 머무는 작은 쉼\",\"title\":\"나의 공간에 머무는 작은 쉼\",\"tone\":\"차분하고 담백하게\",\"brandName\":\"결온\"},\"screen\":\"sns_channel\"}',NULL,'SAVED','2026-11-08 14:22:00.383422','2026-11-08 14:22:30.445727'),(3,12,4,'DRAFT_SNAPSHOT','AX 임시저장','{\"values\":{\"targetCustomer\":\"Text / 자신의 공간을 차분하게 꾸미고 싶은 사람\",\"useCase\":\"Text / 하루를 마친 뒤 침대 곁에 두고 나만의 분위기를 만드는 순간\",\"differentiation\":\"Text / 패브릭의 질감과 향으로 작은 공간에 취향을 더하는 소품\",\"productName\":\"Text / 아로마 패브릭 사쉐\",\"material\":\"Text / 면 패브릭\",\"productContents\":\"Text / 패브릭 커버 · 내부 주머니\",\"dimensions\":\"Text / 10 × 12cm\",\"usageInstructions\":\"Text / 옷장이나 침대 곁에 두고 사용해요.\",\"creativeIntent\":\"Text / 일상 속 작은 공간에서 향과 패브릭의 촉감을 함께 경험하도록 만들었어요.\",\"projectName\":\"안녕\",\"projectDescription\":\"Text / 향을 담아 일상 공간에 사용하는 패브릭 소품\",\"salesPreparation\":\"온라인 판매 경험 · 제품 사진, 패키지/포장, 소개 글(상세 설명), 제품 샘플\",\"scheduleConstraints\":\"Text / 11월 공개 희망 · 혼자 제작하며 하루 최대 5개 제작 가능\",\"projectNameEdited\":true,\"goal\":\"온라인 판매\",\"salesChannel\":\"펀딩 판매\",\"salesExperience\":\"온라인 판매 경험\",\"preparedMaterials\":\"제품 사진|패키지/포장|소개 글(상세 설명)|제품 샘플\",\"status\":\"상품기획 완료 · 기존 브랜딩 보유\",\"next\":\"홍보 채널과 SNS 콘텐츠를 준비해요\",\"otherMaterial\":\"\",\"startMonth\":\"\",\"setupConstraints\":\"Text / 11월 공개 희망 · 혼자 제작하며 하루 최대 5개 제작 가능\",\"target\":\"자신의 공간을 차분하게 꾸미고 싶은 사람\",\"scene\":\"하루를 마친 뒤 침대 곁에 두고 나만의 분위기를 만드는 순간\",\"difference\":\"패브릭의 질감과 향으로 작은 공간에 취향을 더하는 소품\",\"brandingExists\":\"YES\",\"p1\":\"완료\",\"p2\":\"보유 · 생략\"},\"screen\":\"sns_channel\"}',NULL,'SAVED','2026-11-09 20:38:47.167736','2026-11-09 20:38:47.167736'),(4,5,3,'DRAFT_SNAPSHOT','AX 임시저장','{\"screen\":\"pricing\",\"values\":{\"productionMethod\":\"Text / 펀딩 종료 후 수량에 맞춰 제작\",\"productionCapacity\":\"Text / 하루 최대 5개\",\"productionSchedule\":\"Text / 50개 / 종료 후 1~14일\",\"fulfillmentSchedule\":\"Text / 15~21일 / 순차 출고\",\"initialInventory\":\"Text / 촬영용 샘플 3개\",\"shippingPolicy\":\"Text / 3,000원 / 국내\",\"projectName\":\"새 AX Studio 프로젝트\",\"snsChannel\":\"인스타그램\",\"pricingDirty\":true,\"unitCost\":\"12000\",\"productionQuantity\":\"100\",\"expectedSales\":\"80\",\"unitPrice\":\"24000\",\"shippingCost\":\"3000\",\"shippingCharged\":\"3000\",\"fixedCost\":\"200000\",\"salesFeePercent\":\"5\"}}',NULL,'SAVED','2026-11-11 09:59:29.723524','2026-11-11 09:59:29.723524');
/*!40000 ALTER TABLE `ax_artifacts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ax_brand_profiles`
--

DROP TABLE IF EXISTS `ax_brand_profiles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ax_brand_profiles` (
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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ax_brand_profiles`
--

LOCK TABLES `ax_brand_profiles` WRITE;
/*!40000 ALTER TABLE `ax_brand_profiles` DISABLE KEYS */;
INSERT INTO `ax_brand_profiles` VALUES (1,10,'A','일상의 작은 쉼','결온','나의 공간에 머무는 작은 쉼','차분하고 담백하게','CONFIRMED','2026-11-08 15:01:03.506069','2026-11-08 15:01:07.730040');
/*!40000 ALTER TABLE `ax_brand_profiles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ax_conversations`
--

DROP TABLE IF EXISTS `ax_conversations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ax_conversations` (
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
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ax_conversations`
--

LOCK TABLES `ax_conversations` WRITE;
/*!40000 ALTER TABLE `ax_conversations` DISABLE KEYS */;
/*!40000 ALTER TABLE `ax_conversations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ax_generation_jobs`
--

DROP TABLE IF EXISTS `ax_generation_jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ax_generation_jobs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `ax_project_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `generation_type` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `provider` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `external_job_id` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `prompt` longtext COLLATE utf8mb4_unicode_ci,
  `status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'QUEUED',
  `result_url` varchar(2048) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `error_message` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `completed_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ax_generation_project` (`ax_project_id`),
  KEY `idx_ax_generation_external` (`provider`,`external_job_id`),
  KEY `fk_ax_generation_user` (`user_id`),
  CONSTRAINT `fk_ax_generation_project` FOREIGN KEY (`ax_project_id`) REFERENCES `ax_projects` (`id`),
  CONSTRAINT `fk_ax_generation_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ax_generation_jobs`
--

LOCK TABLES `ax_generation_jobs` WRITE;
/*!40000 ALTER TABLE `ax_generation_jobs` DISABLE KEYS */;
/*!40000 ALTER TABLE `ax_generation_jobs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ax_messages`
--

DROP TABLE IF EXISTS `ax_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ax_messages` (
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
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ax_messages`
--

LOCK TABLES `ax_messages` WRITE;
/*!40000 ALTER TABLE `ax_messages` DISABLE KEYS */;
/*!40000 ALTER TABLE `ax_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ax_password_reset_tokens`
--

DROP TABLE IF EXISTS `ax_password_reset_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ax_password_reset_tokens` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `token_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `expires_at` datetime(6) NOT NULL,
  `used_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_ax_password_reset_token_hash` (`token_hash`),
  KEY `idx_ax_password_reset_user` (`user_id`,`created_at`),
  KEY `idx_ax_password_reset_expiration` (`expires_at`),
  CONSTRAINT `fk_ax_password_reset_tokens_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ax_password_reset_tokens`
--

LOCK TABLES `ax_password_reset_tokens` WRITE;
/*!40000 ALTER TABLE `ax_password_reset_tokens` DISABLE KEYS */;
INSERT INTO `ax_password_reset_tokens` VALUES (1,4,'dce848a865a5083cd63e7153c77903c3f73576c941a410af11587c76173ff747','2026-11-11 23:36:55.894697','2026-11-12 00:09:59.870748','2026-11-11 23:06:55.894697'),(2,4,'3303b6b5e716fe77777e6dec61ebbc23fd2c23126ee902f15a17b65f64604767','2026-11-11 23:54:51.943603','2026-11-12 00:09:59.870748','2026-11-11 23:24:51.943603'),(3,4,'1611975035fb005a5e5b8842c7065baa92f3f19edfd01e73d55111d7a38af9a3','2026-11-12 00:39:42.817588','2026-11-12 00:09:59.870748','2026-11-12 00:09:42.817588'),(4,4,'de450e9856be33a3ce4e686ef0412181a9c06ca6be6ef5bb8946998b6f446d60','2026-11-12 00:40:51.499105','2026-11-12 00:11:07.879287','2026-11-12 00:10:51.499105'),(5,4,'18364f8eb8fbeca65fd0bec587d10ff0570d5974a98eabd8286b690ca3dee69d','2026-11-12 01:02:21.383739','2026-11-12 00:32:40.928328','2026-11-12 00:32:21.383739');
/*!40000 ALTER TABLE `ax_password_reset_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ax_product_details`
--

DROP TABLE IF EXISTS `ax_product_details`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ax_product_details` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `ax_project_id` bigint NOT NULL,
  `product_name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `material` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `product_contents` text COLLATE utf8mb4_unicode_ci,
  `dimensions` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `usage_instructions` text COLLATE utf8mb4_unicode_ci,
  `creative_intent` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_ax_product_details_project` (`ax_project_id`),
  CONSTRAINT `fk_ax_product_details_project` FOREIGN KEY (`ax_project_id`) REFERENCES `ax_projects` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ax_product_details`
--

LOCK TABLES `ax_product_details` WRITE;
/*!40000 ALTER TABLE `ax_product_details` DISABLE KEYS */;
INSERT INTO `ax_product_details` VALUES (1,4,'Text / 아로마 패브릭 사쉐','Text / 면 패브릭','Text / 패브릭 커버 · 내부 주머니','Text / 10 × 12cm','Text / 옷장이나 침대 곁에 두고 사용해요.','Text / 일상 속 작은 공간에서 향과 패브릭의 촉감을 함께 경험하도록 만들었어요.','2026-11-08 10:19:48.823120','2026-11-08 10:19:48.823120'),(2,9,'상품명:쨔쟌','모르겠음','앍앍','30cm','그냥 쓰세연','예?','2026-11-08 13:41:15.432336','2026-11-08 13:41:15.432336'),(3,10,'123124','123123','123123','51351','사용방법','작품의 담은 의도','2026-11-08 14:06:25.149110','2026-11-08 14:06:25.149110'),(4,11,'ui,yf',',fiuy',',fiuy',',ifuy','abrte','baert','2026-11-08 14:21:48.369180','2026-11-08 14:21:48.369180'),(5,12,'Text / 아로마 패브릭 사쉐','Text / 면 패브릭','Text / 패브릭 커버 · 내부 주머니','Text / 10 × 12cm','Text / 옷장이나 침대 곁에 두고 사용해요.','Text / 일상 속 작은 공간에서 향과 패브릭의 촉감을 함께 경험하도록 만들었어요.','2026-11-09 20:38:22.345329','2026-11-09 20:38:22.345329');
/*!40000 ALTER TABLE `ax_product_details` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ax_product_targets`
--

DROP TABLE IF EXISTS `ax_product_targets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ax_product_targets` (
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
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ax_product_targets`
--

LOCK TABLES `ax_product_targets` WRITE;
/*!40000 ALTER TABLE `ax_product_targets` DISABLE KEYS */;
INSERT INTO `ax_product_targets` VALUES (1,10,'Text / 자신의 공간을 차분하게 꾸미고 싶은 사람','Text / 하루를 마친 뒤 침대 곁에 두고 나만의 분위기를 만드는 순간','Text / 패브릭의 질감과 향으로 작은 공간에 취향을 더하는 소품','2026-11-08 14:06:33.766472','2026-11-08 14:17:54.816331'),(6,11,'Text / 자신의 공간을 차분하게 꾸미고 싶은 사람','Text / 하루를 마친 뒤 침대 곁에 두고 나만의 분위기를 만드는 순간','Text / 패브릭의 질감과 향으로 작은 공간에 취향을 더하는 소품','2026-11-08 14:21:52.552586','2026-11-08 14:21:56.818346'),(8,12,'Text / 자신의 공간을 차분하게 꾸미고 싶은 사람','Text / 하루를 마친 뒤 침대 곁에 두고 나만의 분위기를 만드는 순간','Text / 패브릭의 질감과 향으로 작은 공간에 취향을 더하는 소품','2026-11-09 20:38:25.970974','2026-11-09 20:38:26.836514');
/*!40000 ALTER TABLE `ax_product_targets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ax_project_goals`
--

DROP TABLE IF EXISTS `ax_project_goals`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ax_project_goals` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `ax_project_id` bigint NOT NULL,
  `goal_type` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sales_channel` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `preparation_level` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `product_category` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `target_customer` text COLLATE utf8mb4_unicode_ci,
  `goal_description` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `ax_project_id` (`ax_project_id`),
  CONSTRAINT `fk_ax_goals_project` FOREIGN KEY (`ax_project_id`) REFERENCES `ax_projects` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ax_project_goals`
--

LOCK TABLES `ax_project_goals` WRITE;
/*!40000 ALTER TABLE `ax_project_goals` DISABLE KEYS */;
INSERT INTO `ax_project_goals` VALUES (1,1,'ONLINE_FUNDING',NULL,NULL,NULL,NULL,'온라인 판매와 펀딩 준비','2026-11-08 08:48:23.582464','2026-11-08 08:48:23.582464'),(2,2,'ONLINE_FUNDING',NULL,NULL,NULL,NULL,'온라인 판매와 펀딩 준비','2026-11-08 08:57:31.538318','2026-11-08 08:57:31.538318'),(3,3,'ONLINE_FUNDING',NULL,NULL,NULL,NULL,'온라인 판매와 펀딩 준비','2026-11-08 09:30:35.939697','2026-11-08 09:30:35.939697'),(4,4,'ONLINE_FUNDING',NULL,NULL,NULL,NULL,'온라인 판매와 펀딩 준비','2026-11-08 10:18:18.713923','2026-11-08 10:18:18.713923'),(5,5,'ONLINE_FUNDING',NULL,NULL,NULL,NULL,'온라인 판매와 펀딩 준비','2026-11-08 10:37:09.192606','2026-11-08 10:37:09.192606'),(6,6,'ONLINE_FUNDING',NULL,NULL,NULL,NULL,'온라인 판매와 펀딩 준비','2026-11-08 10:43:51.501908','2026-11-08 10:43:51.501908'),(7,7,'ONLINE_FUNDING',NULL,NULL,NULL,NULL,'온라인 판매와 펀딩 준비','2026-11-08 13:21:56.459430','2026-11-08 13:21:56.459430'),(8,8,'ONLINE_FUNDING',NULL,NULL,NULL,NULL,'온라인 판매와 펀딩 준비','2026-11-08 13:35:05.900605','2026-11-08 13:35:05.900605'),(9,9,'ONLINE_FUNDING',NULL,NULL,NULL,NULL,'온라인 판매와 펀딩 준비','2026-11-08 13:38:41.052145','2026-11-08 13:38:41.052145'),(10,10,'ONLINE_FUNDING',NULL,NULL,NULL,NULL,'온라인 판매와 펀딩 준비','2026-11-08 14:05:32.674981','2026-11-08 14:05:32.674981'),(11,11,'ONLINE_FUNDING',NULL,NULL,NULL,NULL,'온라인 판매와 펀딩 준비','2026-11-08 14:21:15.397363','2026-11-08 14:21:15.397363'),(12,12,'ONLINE_FUNDING',NULL,NULL,NULL,NULL,'온라인 판매와 펀딩 준비','2026-11-09 20:35:30.235564','2026-11-09 20:35:30.235564'),(13,13,'BRANDING',NULL,NULL,NULL,NULL,'브랜드 방향 및 메시지 정리','2026-11-09 21:14:48.235966','2026-11-09 21:14:48.235966'),(14,14,'ONLINE_FUNDING',NULL,NULL,NULL,NULL,'온라인 판매와 펀딩 준비','2026-11-09 21:15:09.846439','2026-11-09 21:15:09.846439');
/*!40000 ALTER TABLE `ax_project_goals` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ax_project_preparations`
--

DROP TABLE IF EXISTS `ax_project_preparations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ax_project_preparations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `ax_project_id` bigint NOT NULL,
  `sales_experience` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `prepared_materials` json DEFAULT NULL,
  `other_materials` text COLLATE utf8mb4_unicode_ci,
  `desired_start_month` char(7) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `constraints` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_ax_preparations_project` (`ax_project_id`),
  CONSTRAINT `fk_ax_preparations_project` FOREIGN KEY (`ax_project_id`) REFERENCES `ax_projects` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ax_project_preparations`
--

LOCK TABLES `ax_project_preparations` WRITE;
/*!40000 ALTER TABLE `ax_project_preparations` DISABLE KEYS */;
INSERT INTO `ax_project_preparations` VALUES (1,8,'없음','[\"기타\"]','크게없음','2026-12','왉','2026-11-08 13:35:56.052194','2026-11-08 13:35:56.052194'),(2,9,'없음','[\"제품 샘플\", \"소개 글(상세 설명)\", \"패키지/포장\"]','','2027-01','왉','2026-11-08 13:39:18.915580','2026-11-08 13:39:18.915580'),(3,10,'온라인 판매 경험','[\"제품 사진\", \"제품 샘플\", \"소개 글(상세 설명)\"]','','2027-01','Text / 11월 공개 희망 · 혼자 제작하며 하루 최대 5개 제작 가능','2026-11-08 14:05:57.449460','2026-11-08 14:05:57.449460'),(4,11,'온라인 판매 경험','[\"제품 사진\", \"가격표\", \"소개 글(상세 설명)\"]','','2027-06','yfui,fyui,','2026-11-08 14:21:33.015739','2026-11-08 14:21:33.015739'),(5,12,'온라인 판매 경험','[\"제품 사진\", \"패키지/포장\", \"소개 글(상세 설명)\", \"제품 샘플\"]','','','Text / 11월 공개 희망 · 혼자 제작하며 하루 최대 5개 제작 가능','2026-11-09 20:37:02.475688','2026-11-09 20:37:02.475688');
/*!40000 ALTER TABLE `ax_project_preparations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ax_projects`
--

DROP TABLE IF EXISTS `ax_projects`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ax_projects` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `funding_project_id` bigint DEFAULT NULL,
  `title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `category` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'DRAFT',
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `summary` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `short_title` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sub_category` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `main_image_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `thumbnail_image_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `motivation` text COLLATE utf8mb4_unicode_ci,
  `project_value` text COLLATE utf8mb4_unicode_ci,
  `expected_effect` text COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`id`),
  KEY `idx_ax_projects_user` (`user_id`),
  KEY `idx_ax_projects_funding` (`funding_project_id`),
  CONSTRAINT `fk_ax_projects_funding` FOREIGN KEY (`funding_project_id`) REFERENCES `projects` (`id`),
  CONSTRAINT `fk_ax_projects_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ax_projects`
--

LOCK TABLES `ax_projects` WRITE;
/*!40000 ALTER TABLE `ax_projects` DISABLE KEYS */;
INSERT INTO `ax_projects` VALUES (1,4,NULL,'새 AX Studio 프로젝트',NULL,NULL,'DRAFT','2026-11-08 08:48:23.548323','2026-11-08 08:48:23.548323',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(2,4,NULL,'새 AX Studio 프로젝트',NULL,NULL,'DRAFT','2026-11-08 08:57:31.534310','2026-11-08 08:57:31.534310',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(3,4,NULL,'새 AX Studio 프로젝트',NULL,NULL,'DRAFT','2026-11-08 09:30:35.912406','2026-11-08 09:30:35.912406',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(4,3,NULL,'새 AX Studio 프로젝트',NULL,NULL,'DRAFT','2026-11-08 10:18:18.690904','2026-11-08 10:18:18.690904',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(5,3,NULL,'새 AX Studio 프로젝트',NULL,NULL,'DRAFT','2026-11-08 10:37:09.170672','2026-11-08 10:37:09.170672',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(6,4,NULL,'새 AX Studio 프로젝트',NULL,NULL,'DRAFT','2026-11-08 10:43:51.473665','2026-11-08 10:43:51.473665',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(7,4,NULL,'새 AX Studio 프로젝트',NULL,NULL,'DRAFT','2026-11-08 13:21:56.420196','2026-11-08 13:21:56.420196',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(8,4,NULL,'예?','아니 예?',NULL,'DRAFT','2026-11-08 13:35:05.898605','2026-11-08 13:35:56.062214',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(9,2,NULL,'예 이게 된다고요?','아니 예?',NULL,'DRAFT','2026-11-08 13:38:41.050144','2026-11-08 13:39:18.916584',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(10,4,NULL,'123','123123',NULL,'DRAFT','2026-11-08 14:05:32.650386','2026-11-08 14:05:57.452460',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(11,2,NULL,'yiullg,','fyui,fyui',NULL,'DRAFT','2026-11-08 14:21:15.395858','2026-11-08 14:21:33.017243',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(12,4,NULL,'안녕','Text / 향을 담아 일상 공간에 사용하는 패브릭 소품',NULL,'DRAFT','2026-11-09 20:35:30.205519','2026-11-09 20:38:18.350571',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(13,4,NULL,'새 AX Studio 프로젝트',NULL,NULL,'DRAFT','2026-11-09 21:14:48.214444','2026-11-09 21:14:48.214444',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(14,4,NULL,'새 AX Studio 프로젝트',NULL,NULL,'DRAFT','2026-11-09 21:15:09.845436','2026-11-09 21:15:09.845436',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `ax_projects` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ax_sns_accounts`
--

DROP TABLE IF EXISTS `ax_sns_accounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ax_sns_accounts` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `ax_project_id` bigint NOT NULL,
  `platform` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `account_name` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `platform_account_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `profile_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `connection_type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'MANUAL',
  `connection_status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'REGISTERED',
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_ax_sns_project_platform` (`ax_project_id`,`platform`),
  CONSTRAINT `fk_ax_sns_accounts_project` FOREIGN KEY (`ax_project_id`) REFERENCES `ax_projects` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_ax_sns_connection_status` CHECK ((`connection_status` in (_utf8mb4'REGISTERED',_utf8mb4'CONNECTED',_utf8mb4'EXPIRED'))),
  CONSTRAINT `chk_ax_sns_connection_type` CHECK ((`connection_type` in (_utf8mb4'MANUAL',_utf8mb4'OAUTH'))),
  CONSTRAINT `chk_ax_sns_platform` CHECK ((`platform` in (_utf8mb4'INSTAGRAM',_utf8mb4'YOUTUBE',_utf8mb4'NAVER_BLOG')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ax_sns_accounts`
--

LOCK TABLES `ax_sns_accounts` WRITE;
/*!40000 ALTER TABLE `ax_sns_accounts` DISABLE KEYS */;
/*!40000 ALTER TABLE `ax_sns_accounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ax_stages`
--

DROP TABLE IF EXISTS `ax_stages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ax_stages` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `ax_project_id` bigint NOT NULL,
  `stage_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `stage_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` int NOT NULL,
  `status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'TODO',
  `completed_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_ax_stage` (`ax_project_id`,`stage_code`),
  CONSTRAINT `fk_ax_stage_project` FOREIGN KEY (`ax_project_id`) REFERENCES `ax_projects` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ax_stages`
--

LOCK TABLES `ax_stages` WRITE;
/*!40000 ALTER TABLE `ax_stages` DISABLE KEYS */;
/*!40000 ALTER TABLE `ax_stages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ax_tasks`
--

DROP TABLE IF EXISTS `ax_tasks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ax_tasks` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `ax_project_id` bigint NOT NULL,
  `stage_id` bigint NOT NULL,
  `title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'TODO',
  `sort_order` int NOT NULL DEFAULT '0',
  `completed_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_ax_tasks_project` (`ax_project_id`),
  KEY `fk_ax_tasks_stage` (`stage_id`),
  CONSTRAINT `fk_ax_tasks_project` FOREIGN KEY (`ax_project_id`) REFERENCES `ax_projects` (`id`),
  CONSTRAINT `fk_ax_tasks_stage` FOREIGN KEY (`stage_id`) REFERENCES `ax_stages` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ax_tasks`
--

LOCK TABLES `ax_tasks` WRITE;
/*!40000 ALTER TABLE `ax_tasks` DISABLE KEYS */;
/*!40000 ALTER TABLE `ax_tasks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ax_usage_logs`
--

DROP TABLE IF EXISTS `ax_usage_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ax_usage_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `ax_project_id` bigint DEFAULT NULL,
  `feature_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `provider` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `model_name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `input_tokens` bigint NOT NULL DEFAULT '0',
  `output_tokens` bigint NOT NULL DEFAULT '0',
  `estimated_cost_usd` decimal(18,8) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_ax_usage_user_date` (`user_id`,`created_at`),
  KEY `fk_ax_usage_project` (`ax_project_id`),
  CONSTRAINT `fk_ax_usage_project` FOREIGN KEY (`ax_project_id`) REFERENCES `ax_projects` (`id`),
  CONSTRAINT `fk_ax_usage_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ax_usage_logs`
--

LOCK TABLES `ax_usage_logs` WRITE;
/*!40000 ALTER TABLE `ax_usage_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `ax_usage_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `creator_follows`
--

DROP TABLE IF EXISTS `creator_follows`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `creator_follows` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) NOT NULL,
  `creator_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_creator_follow_user_creator` (`user_id`,`creator_id`),
  KEY `FKa2i0o1j3twu7083jx3asdxebr` (`creator_id`),
  CONSTRAINT `FKa2i0o1j3twu7083jx3asdxebr` FOREIGN KEY (`creator_id`) REFERENCES `creators` (`id`),
  CONSTRAINT `FKo229muaxervxf7wugdw4pcm8v` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `creator_follows`
--

LOCK TABLES `creator_follows` WRITE;
/*!40000 ALTER TABLE `creator_follows` DISABLE KEYS */;
INSERT INTO `creator_follows` VALUES (1,'2026-10-08 01:04:40.208732',1,2);
/*!40000 ALTER TABLE `creator_follows` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `creator_settlement_accounts`
--

DROP TABLE IF EXISTS `creator_settlement_accounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `creator_settlement_accounts` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `account_holder` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `account_number` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `bank_name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `creator_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK7dyufpug1c15yg490741a2bu2` (`creator_id`),
  CONSTRAINT `FKjyt08752wijyadg50qmuoh2ui` FOREIGN KEY (`creator_id`) REFERENCES `creators` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `creator_settlement_accounts`
--

LOCK TABLES `creator_settlement_accounts` WRITE;
/*!40000 ALTER TABLE `creator_settlement_accounts` DISABLE KEYS */;
INSERT INTO `creator_settlement_accounts` VALUES (1,'홍길동','123-456-789012','국민은행','2026-09-16 11:20:36.951515',NULL,1);
/*!40000 ALTER TABLE `creator_settlement_accounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `creators`
--

DROP TABLE IF EXISTS `creators`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `creators` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `craft_field` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `creator_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `introduction` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `region` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `user_id` bigint NOT NULL,
  `creator_type` enum('BUSINESS','INDIVIDUAL') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `profile_image_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sns_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `website` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKronbxm94ekj2n4uldbx07n44i` (`user_id`),
  CONSTRAINT `FKhre21tikgmu7lxr8rcl2uppra` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `creators`
--

LOCK TABLES `creators` WRITE;
/*!40000 ALTER TABLE `creators` DISABLE KEYS */;
INSERT INTO `creators` VALUES (1,'도예','2026-09-11 17:18:39.337836','길동공방','지역 공예 작품을 제작하는 창작자입니다.','안성',NULL,1,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `creators` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `amount` bigint NOT NULL,
  `confirm_idempotency_key` varchar(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `order_id` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payment_key` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('CANCELED','CONFIRMING','DONE','FAILED','READY','WAITING_FOR_DEPOSIT') COLLATE utf8mb4_unicode_ci NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `pledge_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKw9py6ucn3fuw2uaw2cv731gw` (`confirm_idempotency_key`),
  UNIQUE KEY `UK8vo36cen604as7etdfwmyjsxt` (`order_id`),
  UNIQUE KEY `UK2vri5oxq9g1a75qvi2qibkgx3` (`pledge_id`),
  UNIQUE KEY `UK35yqdahtiysne6iij9ske72bj` (`payment_key`),
  CONSTRAINT `FK354mxaah6ojc2fiut45elfgk9` FOREIGN KEY (`pledge_id`) REFERENCES `pledges` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payments`
--

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
INSERT INTO `payments` VALUES (1,33000,'4f4d56a3-35ea-4423-ace8-5fe7986d6114','2026-09-25 14:55:55.388878','LF_5ea58d276ae14ac09bf7e030301c7a6e','tviva20260925150525NUct7','CANCELED','2026-10-07 19:35:00.443325',2);
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pledges`
--

DROP TABLE IF EXISTS `pledges`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pledges` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `project_id` bigint NOT NULL,
  `reward_id` bigint NOT NULL,
  `quantity` int NOT NULL,
  `reward_amount` bigint NOT NULL,
  `shipping_fee` bigint NOT NULL,
  `total_amount` bigint NOT NULL,
  `status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_pledge_user` (`user_id`),
  KEY `fk_pledge_project` (`project_id`),
  KEY `fk_pledge_reward` (`reward_id`),
  CONSTRAINT `fk_pledge_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`),
  CONSTRAINT `fk_pledge_reward` FOREIGN KEY (`reward_id`) REFERENCES `rewards` (`id`),
  CONSTRAINT `fk_pledge_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pledges`
--

LOCK TABLES `pledges` WRITE;
/*!40000 ALTER TABLE `pledges` DISABLE KEYS */;
INSERT INTO `pledges` VALUES (1,1,1,3,2,60000,3000,63000,'PENDING_PAYMENT','2026-09-25 10:05:13.531465','2026-09-25 10:05:13.531465'),(2,2,1,3,1,30000,3000,33000,'REFUNDED','2026-09-25 11:32:41.062740','2026-10-07 19:35:00.441821'),(3,2,1,1,1,20000,0,20000,'PENDING_PAYMENT','2026-09-25 12:36:57.093256','2026-09-25 12:36:57.093256');
/*!40000 ALTER TABLE `pledges` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `project_favorites`
--

DROP TABLE IF EXISTS `project_favorites`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `project_favorites` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) NOT NULL,
  `project_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_project_favorite_user_project` (`user_id`,`project_id`),
  KEY `FKou33ap52w7r0gpvltur3ypta6` (`project_id`),
  CONSTRAINT `FK1gflm0uj3mvjd0oyxamq6cr39` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `FKou33ap52w7r0gpvltur3ypta6` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `project_favorites`
--

LOCK TABLES `project_favorites` WRITE;
/*!40000 ALTER TABLE `project_favorites` DISABLE KEYS */;
INSERT INTO `project_favorites` VALUES (1,'2026-10-08 00:52:19.206781',1,1);
/*!40000 ALTER TABLE `project_favorites` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `project_tags`
--

DROP TABLE IF EXISTS `project_tags`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `project_tags` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `project_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_project_tag` (`project_id`,`name`),
  CONSTRAINT `FKra1vi3p19o2pqtm3c1geaose9` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `project_tags`
--

LOCK TABLES `project_tags` WRITE;
/*!40000 ALTER TABLE `project_tags` DISABLE KEYS */;
/*!40000 ALTER TABLE `project_tags` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `projects`
--

DROP TABLE IF EXISTS `projects`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `projects` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `budget_plan` text COLLATE utf8mb4_unicode_ci,
  `category` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `end_date` date DEFAULT NULL,
  `execution_plan` text COLLATE utf8mb4_unicode_ci,
  `funding_method` enum('AON') COLLATE utf8mb4_unicode_ci NOT NULL,
  `goal_amount` bigint DEFAULT NULL,
  `pre_open_date` date DEFAULT NULL,
  `risk_notice` text COLLATE utf8mb4_unicode_ci,
  `start_date` date DEFAULT NULL,
  `status` enum('APPROVED','DRAFT','FAILED','FUNDING','PRE_OPEN','REJECTED','REVIEW','SUCCESS') COLLATE utf8mb4_unicode_ci NOT NULL,
  `summary` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `title` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `creator_id` bigint NOT NULL,
  `rejection_reason` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `main_image_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `short_title` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sub_category` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `thumbnail_image_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `video_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reward_production_end_date` date DEFAULT NULL,
  `reward_production_start_date` date DEFAULT NULL,
  `shipping_end_date` date DEFAULT NULL,
  `shipping_start_date` date DEFAULT NULL,
  `expected_effect` text COLLATE utf8mb4_unicode_ci,
  `motivation` text COLLATE utf8mb4_unicode_ci,
  `plan_image_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `project_value` text COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`id`),
  KEY `FK92ot6pwaunfktr1xoxpro4n6` (`creator_id`),
  CONSTRAINT `FK92ot6pwaunfktr1xoxpro4n6` FOREIGN KEY (`creator_id`) REFERENCES `creators` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `projects`
--

LOCK TABLES `projects` WRITE;
/*!40000 ALTER TABLE `projects` DISABLE KEYS */;
INSERT INTO `projects` VALUES (1,'후원금은 재료비 50%, 제작비 30%, 포장 및 배송비 20%로 사용할 예정입니다.','도예','2026-09-11 18:17:31.760862','지역에서 활동하는 도예 창작자가 직접 제작한 찻잔을 후원자에게 선보이는 프로젝트입니다.','2026-11-06','10월 펀딩을 시작하고 종료 후 재료 구매, 제작, 검수, 포장 순서로 진행합니다.','AON',100000,'2026-09-27','수작업 제작 특성상 제품별 형태와 색상에 미세한 차이가 있을 수 있으며 제작 일정이 지연될 수 있습니다.','2026-10-06','FAILED','안성 지역의 전통 도예 기법을 활용한 수제 찻잔 프로젝트입니다.','안성 도예가의 전통 찻잔 프로젝트','2026-11-12 00:05:00.030193',1,NULL,'/uploads/projects/1/main/015bde7d-a58f-4c03-8284-ddeb5162528e.png',NULL,NULL,'/uploads/projects/1/thumbnail/b86cdbef-6bd5-4418-8b5c-b15bc2f80149.png',NULL,NULL,NULL,NULL,NULL,NULL,NULL,'/uploads/projects/1/plan/9544f6af-95c1-419b-9ec6-44a7e4ca8449.png',NULL),(2,NULL,NULL,'2026-09-16 09:09:51.974220',NULL,NULL,NULL,'AON',NULL,NULL,'모든 제품은 수작업으로 제작되어 색상과 형태에 미세한 차이가 발생할 수 있습니다. 주문량이나 제작 상황에 따라 제작 및 배송 일정이 지연될 수 있으며, 일정 변경이 발생하는 경우 프로젝트 공지를 통해 안내하겠습니다.',NULL,'FAILED',NULL,NULL,'2026-09-16 15:48:32.316137',1,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `projects` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rewards`
--

DROP TABLE IF EXISTS `rewards`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rewards` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `description` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL,
  `estimated_delivery_date` date NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `pledge_amount` bigint NOT NULL,
  `quantity_limit` int DEFAULT NULL,
  `project_id` bigint NOT NULL,
  `components` text COLLATE utf8mb4_unicode_ci,
  `digital_reward` bit(1) NOT NULL,
  `recommended` bit(1) NOT NULL,
  `shipping_fee` bigint NOT NULL,
  `shipping_included` bit(1) NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FKrrrtept7abtiqxlnx2ntq23he` (`project_id`),
  CONSTRAINT `FKrrrtept7abtiqxlnx2ntq23he` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rewards`
--

LOCK TABLES `rewards` WRITE;
/*!40000 ALTER TABLE `rewards` DISABLE KEYS */;
INSERT INTO `rewards` VALUES (1,'수작업으로 제작한 전통 찻잔 1개를 제공합니다.','2026-12-10','수제 찻잔 1개',20000,100,1,NULL,_binary '\0',_binary '\0',0,_binary '\0',NULL,'2026-09-16 08:58:09.970893'),(2,'수작업 찻잔 2개를 한 세트로 제공합니다.','2026-12-10','수제 찻잔 2개 세트',35000,50,1,NULL,_binary '\0',_binary '\0',0,_binary '\0',NULL,'2026-09-16 08:58:09.970893'),(3,'updatedAt 테스트용 리워드입니다.','2026-11-20','테스트 리워드',30000,100,1,'수제 찻잔 1개',_binary '\0',_binary '\0',3000,_binary '\0',NULL,'2026-09-16 08:58:34.175898');
/*!40000 ALTER TABLE `rewards` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `role` enum('ADMIN','CREATOR','USER') COLLATE utf8mb4_unicode_ci NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `provider` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `provider_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK6dotkott2kjsp8vw4d0m25fb7` (`email`),
  UNIQUE KEY `uk_users_provider_provider_id` (`provider`,`provider_id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'2026-09-06 10:21:03.367425','test@test.com','홍길동','$2a$10$mGXrxciBEhpC0wQQEybVaOo.1q3Ue4LKHKO7CrUKCKQTHt5j4FVEW','01012345678','CREATOR','2026-09-11 17:18:39.353342','LOCAL',NULL),(2,'2026-09-13 22:10:06.126358',NULL,'안세원',NULL,NULL,'USER',NULL,'KAKAO','5087442679'),(3,'2026-09-14 19:35:07.926725','wp567@naver.com','안세원',NULL,NULL,'ADMIN',NULL,'NAVER','vDIh5K_E3UCAtxhJQPiFsJBW_QHbaEbLMPXrBDNkUAc'),(4,'2026-11-04 19:49:16.592945','wp4415@naver.com','안세원','$2a$10$EC9jHEGAGS4XKomtul6Z6eJHTTNlDLGdJHWfK9tYN83D1As5.Id6u','01056864026','USER','2026-11-12 00:32:40.927560','LOCAL',NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
-- AX Studio runtime tables consolidated from resource SQL.
-- Complete restore dump; existing table data is replaced when imported.

-- Table structure for table `ax_sales_plans`
-- Source: src/main/resources/db/ax-schema.sql

DROP TABLE IF EXISTS `ax_sales_plans`;
CREATE TABLE ax_sales_plans (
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

-- Table structure for table `ax_youtube_oauth_states`
-- Source: src/main/resources/db/ax-schema.sql

DROP TABLE IF EXISTS `ax_youtube_oauth_states`;
CREATE TABLE ax_youtube_oauth_states (
  state_hash CHAR(64) NOT NULL PRIMARY KEY,
  ax_project_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  expires_at DATETIME(6) NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  INDEX idx_ax_youtube_oauth_expires (expires_at),
  CONSTRAINT fk_ax_youtube_oauth_project FOREIGN KEY (ax_project_id) REFERENCES ax_projects(id),
  CONSTRAINT fk_ax_youtube_oauth_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for table `ax_youtube_connections`
-- Source: src/main/resources/db/ax-schema.sql

DROP TABLE IF EXISTS `ax_youtube_connections`;
CREATE TABLE ax_youtube_connections (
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

-- Table structure for table `ax_youtube_uploads`
-- Source: src/main/resources/db/ax-schema.sql

DROP TABLE IF EXISTS `ax_youtube_uploads`;
CREATE TABLE ax_youtube_uploads (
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

-- Table structure for table `ax_ai_video_references`
-- Source: src/main/resources/db/ax-schema.sql

DROP TABLE IF EXISTS `ax_ai_video_references`;
CREATE TABLE ax_ai_video_references (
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

-- Table structure for table `ax_ai_video_jobs`
-- Source: src/main/resources/db/ax-schema.sql

DROP TABLE IF EXISTS `ax_ai_video_jobs`;
CREATE TABLE ax_ai_video_jobs (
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

-- Table structure for table `ax_ai_video_job_results`
-- Source: src/main/resources/db/ax-schema.sql

DROP TABLE IF EXISTS `ax_ai_video_job_results`;
CREATE TABLE ax_ai_video_job_results (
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

-- Table structure for table `ax_shipping_plans`
-- Source: src/main/resources/db/shipping-plan.sql

DROP TABLE IF EXISTS `ax_shipping_plans`;
CREATE TABLE ax_shipping_plans (
  ax_project_id BIGINT NOT NULL PRIMARY KEY,
  production_method VARCHAR(30) NOT NULL,
  production_start_date DATE NOT NULL,
  daily_capacity INT NOT NULL,
  buffer_days INT NOT NULL,
  packing_days INT NOT NULL,
  sample_quantity INT NOT NULL,
  defect_quantity INT NOT NULL,
  sales_quantity_snapshot INT NOT NULL,
  sales_expected_snapshot INT NOT NULL,
  sales_shipping_cost_snapshot BIGINT NOT NULL,
  sales_updated_at_snapshot DATETIME(6) NOT NULL,
  status VARCHAR(30) NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  confirmed_at DATETIME(6) NULL,
  CONSTRAINT fk_ax_shipping_plans_project FOREIGN KEY (ax_project_id) REFERENCES ax_projects(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table structure for table `ax_instagram_oauth_states`
-- Source: src/main/resources/db/instagram-unified.sql

DROP TABLE IF EXISTS `ax_instagram_oauth_states`;
CREATE TABLE ax_instagram_oauth_states (
  state_hash CHAR(64) PRIMARY KEY,
  user_id BIGINT NOT NULL,
  ax_project_id BIGINT NOT NULL,
  config_id VARCHAR(40) NOT NULL,
  expires_at DATETIME(6) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (ax_project_id) REFERENCES ax_projects(id),
  INDEX (expires_at)
);

-- Table structure for table `ax_instagram_connections`
-- Source: src/main/resources/db/instagram-unified.sql

DROP TABLE IF EXISTS `ax_instagram_connections`;
CREATE TABLE ax_instagram_connections (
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

/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-12  1:48:14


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
