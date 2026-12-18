-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: parcel_db
-- ------------------------------------------------------
-- Server version	8.0.46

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
-- Table structure for table `area_rates`
--

DROP TABLE IF EXISTS `area_rates`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `area_rates` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `area_id` bigint NOT NULL,
  `area_name` varchar(80) NOT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `effective_from` datetime(6) NOT NULL,
  `price_per_box` decimal(10,2) NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `area_rates`
--

LOCK TABLES `area_rates` WRITE;
/*!40000 ALTER TABLE `area_rates` DISABLE KEYS */;
INSERT INTO `area_rates` VALUES (1,1,1,'Ammapet','2026-12-17 12:48:49.211722','2026-12-17 12:48:49.211722',60.00,'2026-12-17 12:48:49.211722'),(2,1,2,'Shevapet','2026-12-17 12:48:49.211722','2026-12-17 12:48:49.211722',60.00,'2026-12-17 12:48:49.211722'),(3,1,3,'Hasthampatti','2026-12-17 12:48:49.211722','2026-12-17 12:48:49.211722',70.00,'2026-12-17 12:48:49.211722'),(4,1,4,'Suramangalam','2026-12-17 12:48:49.211722','2026-12-17 12:48:49.211722',65.00,'2026-12-17 12:48:49.211722'),(5,1,5,'Gugai','2026-12-17 12:48:49.211722','2026-12-17 12:48:49.211722',60.00,'2026-12-17 12:48:49.211722'),(6,1,6,'Fairlands','2026-12-17 12:48:49.211722','2026-12-17 12:48:49.211722',75.00,'2026-12-17 12:48:49.211722'),(7,1,7,'Omalur','2026-12-17 12:48:49.211722','2026-12-17 12:48:49.211722',80.00,'2026-12-17 12:48:49.211722'),(8,1,8,'Kadayampatti','2026-12-17 12:48:49.211722','2026-12-17 12:48:49.211722',90.00,'2026-12-17 12:48:49.211722'),(9,1,9,'Pannapatti','2026-12-17 12:48:49.211722','2026-12-17 12:48:49.211722',85.00,'2026-12-17 12:48:49.211722'),(10,1,10,'Chinna Tirupathi','2026-12-17 12:48:49.211722','2026-12-17 12:48:49.211722',70.00,'2026-12-17 12:48:49.211722'),(11,1,11,'Tharamangalam','2026-12-17 12:48:49.211722','2026-12-17 12:48:49.211722',85.00,'2026-12-17 12:48:49.211722'),(12,1,12,'Salem','2026-12-17 12:48:49.211722','2026-12-17 12:48:49.211722',60.00,'2026-12-17 12:48:49.211722'),(13,1,13,'Madurai','2026-12-17 12:48:49.211722','2026-12-17 12:48:49.211722',90.00,'2026-12-17 12:48:49.211722'),(14,1,14,'Coimbatore','2026-12-17 12:48:49.211722','2026-12-17 12:48:49.211722',90.00,'2026-12-17 12:48:49.211722'),(15,1,15,'Bangalore','2026-12-17 12:48:49.211722','2026-12-17 12:48:49.211722',100.00,'2026-12-17 12:48:49.211722'),(16,1,16,'Mannarpalayam','2026-12-17 12:48:49.211722','2026-12-17 12:48:49.211722',70.00,'2026-12-17 12:48:49.211722');
/*!40000 ALTER TABLE `area_rates` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `audit_logs`
--

DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `action` varchar(80) NOT NULL,
  `actor_name` varchar(100) DEFAULT NULL,
  `actor_role` varchar(24) DEFAULT NULL,
  `actor_user_id` bigint DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `details` varchar(400) DEFAULT NULL,
  `entity_id` varchar(60) DEFAULT NULL,
  `entity_type` varchar(60) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=41 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_logs`
--

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
INSERT INTO `audit_logs` VALUES (1,'PARCEL_BOOKED','Ravi','STAFF',2,'2026-12-17 13:01:44.363578','Booked P018 (AMP20261217018) to Omalur Rs.240.00','P018','PARCEL'),(2,'PARCEL_ASSIGNED','Ravi','STAFF',2,'2026-12-17 13:01:44.460172','Assigned P018 to Ravi','P018','PARCEL'),(3,'PARCEL_STATUS_UPDATED','Ravi','STAFF',2,'2026-12-17 13:01:44.555287','P018 status changed BOOKED -> PICKED_UP','P018','PARCEL'),(4,'PARCEL_STATUS_UPDATED','Ravi','STAFF',2,'2026-12-17 13:01:44.595069','P018 status changed PICKED_UP -> IN_TRANSIT','P018','PARCEL'),(5,'PARCEL_STATUS_UPDATED','Ravi','STAFF',2,'2026-12-17 13:01:44.636163','P018 status changed IN_TRANSIT -> OUT','P018','PARCEL'),(6,'PAYMENT_COLLECTED','Ravi','STAFF',2,'2026-12-17 13:01:44.670326','Collected 100 via CASH for P018','PAY-P018-C9A2CC','PAYMENT'),(7,'PARCEL_STATUS_UPDATED','Ravi','STAFF',2,'2026-12-17 13:01:44.749547','P018 status changed OUT -> DELIVERED','P018','PARCEL'),(8,'PAYMENT_COLLECTED','Ammu Admin','ADMIN',1,'2026-12-17 13:06:14.376143','Collected 100 via CASH for P017','PAY-P017-1BF45A','PAYMENT'),(9,'CUSTOMER_UPDATED','Ammu Admin','ADMIN',1,'2026-12-17 13:25:09.564683','Updated customer Anbu Electricals','4','CUSTOMER'),(10,'PARCEL_STATUS_UPDATED','Ammu Admin','ADMIN',1,'2026-12-17 14:33:30.373084','P017 status changed BOOKED -> PICKED_UP','P017','PARCEL'),(11,'PARCEL_STATUS_UPDATED','Ammu Admin','ADMIN',1,'2026-12-17 14:33:33.682984','P017 status changed PICKED_UP -> IN_TRANSIT','P017','PARCEL'),(12,'PARCEL_ASSIGNED','Ammu Admin','ADMIN',1,'2026-12-17 14:34:36.129100','Assigned P017 to Ravi','P017','PARCEL'),(13,'PARCEL_BOOKED','Ravi','STAFF',2,'2026-12-17 14:59:03.012774','Booked P019 (AMP20261217019) to Hasthampatti Rs.50','P019','PARCEL'),(14,'PARCEL_STATUS_UPDATED','Ravi','STAFF',2,'2026-12-17 15:00:04.575666','P017 status changed IN_TRANSIT -> OUT','P017','PARCEL'),(15,'PARCEL_STATUS_UPDATED','Ravi','STAFF',2,'2026-12-17 15:00:10.084954','P017 status changed OUT -> DELIVERED','P017','PARCEL'),(16,'PARCEL_STATUS_UPDATED','Ammu Admin','ADMIN',1,'2026-12-17 15:04:47.983572','P019 status changed BOOKED -> PICKED_UP','P019','PARCEL'),(17,'PARCEL_STATUS_UPDATED','Ammu Admin','ADMIN',1,'2026-12-17 15:04:50.589314','P019 status changed PICKED_UP -> IN_TRANSIT','P019','PARCEL'),(18,'PARCEL_ASSIGNED','Ammu Admin','ADMIN',1,'2026-12-17 15:04:56.722788','Assigned P019 to Suresh','P019','PARCEL'),(19,'PARCEL_STATUS_UPDATED','Ammu Admin','ADMIN',1,'2026-12-17 15:04:57.548659','P019 status changed IN_TRANSIT -> OUT','P019','PARCEL'),(20,'PARCEL_STATUS_UPDATED','Ammu Admin','ADMIN',1,'2026-12-17 15:05:06.863537','P019 status changed OUT -> DELIVERED','P019','PARCEL'),(21,'LOGO_UPDATED','Ammu Admin','ADMIN',1,'2026-12-17 15:46:50.208748','Uploaded new company logo','1','COMPANY_SETTINGS'),(22,'SETTINGS_UPDATED','Ammu Admin','ADMIN',1,'2026-12-17 15:46:55.390977','Updated company & receipt settings','1','COMPANY_SETTINGS'),(23,'PAYMENT_COLLECTED','Ammu Admin','ADMIN',1,'2026-12-18 08:50:54.743191','Collected 250 via CASH for P006','PAY-P006-6BD84A','PAYMENT'),(24,'PARCEL_BOOKED','Ravi','STAFF',2,'2026-12-18 10:01:37.253664','Booked P020 (AMP20261218020) to Ammapet Rs.350','P020','PARCEL'),(25,'PARCEL_BOOKED','Ravi','STAFF',2,'2026-12-18 10:01:37.317052','Booked P021 (AMP20261218021) to Shevapet Rs.350','P021','PARCEL'),(26,'PARCEL_BOOKED','Ravi','STAFF',2,'2026-12-18 10:01:37.366254','Booked P022 (AMP20261218022) to Gugai Rs.200','P022','PARCEL'),(27,'DELIVERY_CONFIRMED','Ravi','STAFF',2,'2026-12-18 10:01:37.897520','Delivered P020 by Ravi, collected ₹350 (FULLY_COLLECTED)','P020','PARCEL'),(28,'DELIVERY_CONFIRMED','Ravi','STAFF',2,'2026-12-18 10:01:38.052198','Delivered P022 by Ravi, collected ₹0 (NOT_COLLECTED)','P022','PARCEL'),(29,'DRIVER_HANDOVER','Ravi','STAFF',2,'2026-12-18 10:01:38.254360','Recorded ₹200 handed over by Ravi for 2026-12-18','HND-20261218-65889','HANDOVER'),(30,'PARCEL_BOOKED','Ravi','STAFF',2,'2026-12-18 10:03:25.219552','Booked P023 (AMP20261218023) to Ammapet Rs.350','P023','PARCEL'),(31,'PARCEL_BOOKED','Ravi','STAFF',2,'2026-12-18 10:03:25.281508','Booked P024 (AMP20261218024) to Shevapet Rs.350','P024','PARCEL'),(32,'PARCEL_BOOKED','Ravi','STAFF',2,'2026-12-18 10:03:25.324027','Booked P025 (AMP20261218025) to Gugai Rs.200','P025','PARCEL'),(33,'PARCEL_BOOKED','Ravi','STAFF',2,'2026-12-18 10:03:25.373361','Booked P026 (AMP20261218026) to Fairlands Rs.400','P026','PARCEL'),(34,'DELIVERY_FAILED','Ravi','STAFF',2,'2026-12-18 10:03:25.546019','Attempt failed for P023: Customer Unavailable','P023','PARCEL'),(35,'DELIVERY_CONFIRMED','Ravi','STAFF',2,'2026-12-18 10:03:25.652795','Delivered P023 by Ravi, collected ₹350 (FULLY_COLLECTED)','P023','PARCEL'),(36,'DELIVERY_CONFIRMED','Ravi','STAFF',2,'2026-12-18 10:03:25.734104','Delivered P024 by Ravi, collected ₹200 (PARTIALLY_COLLECTED)','P024','PARCEL'),(37,'DELIVERY_CONFIRMED','Ravi','STAFF',2,'2026-12-18 10:03:25.832540','Delivered P025 by Ravi, collected ₹0 (NOT_COLLECTED)','P025','PARCEL'),(38,'DELIVERY_FAILED','Ravi','STAFF',2,'2026-12-18 10:03:25.891191','Attempt failed for P026: Wrong Address','P026','PARCEL'),(39,'DRIVER_HANDOVER','Ravi','STAFF',2,'2026-12-18 10:03:26.121684','Recorded ₹150 handed over by Ravi for 2026-12-18','HND-20261218-3F35C','HANDOVER'),(40,'DELIVERY_CONFIRMED','Ravi','STAFF',2,'2026-12-18 10:13:46.065005','Delivered P012 by Suresh, collected ₹50 (FULLY_COLLECTED)','P012','PARCEL');
/*!40000 ALTER TABLE `audit_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `company_settings`
--

DROP TABLE IF EXISTS `company_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `company_settings` (
  `id` bigint NOT NULL,
  `address` varchar(255) DEFAULT NULL,
  `company_name` varchar(120) NOT NULL,
  `email` varchar(120) DEFAULT NULL,
  `gst_no` varchar(40) DEFAULT NULL,
  `logo_url` varchar(255) DEFAULT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `receipt_footer` varchar(255) DEFAULT NULL,
  `receipt_header` varchar(200) DEFAULT NULL,
  `tagline` varchar(160) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `company_settings`
--

LOCK TABLES `company_settings` WRITE;
/*!40000 ALTER TABLE `company_settings` DISABLE KEYS */;
INSERT INTO `company_settings` VALUES (1,'Salem Central Hub, Tamil Nadu','AMMU PARCEL SERVICE','support@ammuparcel.in',NULL,'/uploads/company_logo_a9016900.png','+91 98765 43210','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','EXPRESS PARCEL RECEIPT','Fast & Reliable Parcel Delivery','2026-12-17 15:46:55.390977');
/*!40000 ALTER TABLE `company_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customers`
--

DROP TABLE IF EXISTS `customers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `customers` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `address` varchar(255) DEFAULT NULL,
  `area` varchar(80) DEFAULT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `email` varchar(120) DEFAULT NULL,
  `name` varchar(100) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `user_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKm3iom37efaxd5eucmxjqqcbe9` (`phone`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customers`
--

LOCK TABLES `customers` WRITE;
/*!40000 ALTER TABLE `customers` DISABLE KEYS */;
INSERT INTO `customers` VALUES (1,1,'12, Gandhi Street, Ammapet, Salem','Ammapet','2026-12-17 12:47:36.482116','arun@ammuparcel.in','Arun Kumar','9876543210','2026-12-17 12:47:36.482116',4),(2,1,'45, Car Street','Shevapet','2026-12-17 12:48:49.211722',NULL,'Kumar Stores','9876543211','2026-12-17 12:48:49.211722',NULL),(3,1,'7, Nehru Nagar','Hasthampatti','2026-12-17 12:48:49.211722',NULL,'Lakshmi Traders','9876543212','2026-12-17 12:48:49.211722',NULL),(4,1,'3/21, Main Road','Suramangalam','2026-12-17 12:48:49.211722',NULL,'Anbu Electricals','9876543213','2026-12-17 13:25:09.557687',NULL),(5,1,'5, Temple Street','Ammapet','2026-12-17 12:48:49.211722',NULL,'Velan Hardware','9876543214','2026-12-17 12:48:49.211722',NULL),(6,1,'1, Main St','Ammapet','2026-12-17 12:48:49.211722',NULL,'Test Shop','9876500000','2026-12-17 12:48:49.211722',NULL),(7,1,'Kadyampatti','Mannarpalayam','2026-12-17 12:48:49.211722',NULL,'Velan Stores','9944114978','2026-12-17 12:48:49.211722',NULL);
/*!40000 ALTER TABLE `customers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `delivery_areas`
--

DROP TABLE IF EXISTS `delivery_areas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `delivery_areas` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `code` varchar(16) NOT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `name` varchar(80) NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK4s1ee3f9mecu270vmsh4tay1k` (`code`),
  UNIQUE KEY `UK752tif09kupakbaikjxcmo7mc` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `delivery_areas`
--

LOCK TABLES `delivery_areas` WRITE;
/*!40000 ALTER TABLE `delivery_areas` DISABLE KEYS */;
INSERT INTO `delivery_areas` VALUES (1,1,'AMP','2026-12-17 12:48:49.211722','Ammapet','2026-12-17 12:48:49.211722'),(2,1,'SHV','2026-12-17 12:48:49.211722','Shevapet','2026-12-17 12:48:49.211722'),(3,1,'HST','2026-12-17 12:48:49.211722','Hasthampatti','2026-12-17 12:48:49.211722'),(4,1,'SRM','2026-12-17 12:48:49.211722','Suramangalam','2026-12-17 12:48:49.211722'),(5,1,'GUG','2026-12-17 12:48:49.211722','Gugai','2026-12-17 12:48:49.211722'),(6,1,'FRL','2026-12-17 12:48:49.211722','Fairlands','2026-12-17 12:48:49.211722'),(7,1,'OML','2026-12-17 12:48:49.211722','Omalur','2026-12-17 12:48:49.211722'),(8,1,'KDP','2026-12-17 12:48:49.211722','Kadayampatti','2026-12-17 12:48:49.211722'),(9,1,'PNP','2026-12-17 12:48:49.211722','Pannapatti','2026-12-17 12:48:49.211722'),(10,1,'CTP','2026-12-17 12:48:49.211722','Chinna Tirupathi','2026-12-17 12:48:49.211722'),(11,1,'TRM','2026-12-17 12:48:49.211722','Tharamangalam','2026-12-17 12:48:49.211722'),(12,1,'SLM','2026-12-17 12:48:49.211722','Salem','2026-12-17 12:48:49.211722'),(13,1,'MDU','2026-12-17 12:48:49.211722','Madurai','2026-12-17 12:48:49.211722'),(14,1,'CBE','2026-12-17 12:48:49.211722','Coimbatore','2026-12-17 12:48:49.211722'),(15,1,'BLR','2026-12-17 12:48:49.211722','Bangalore','2026-12-17 12:48:49.211722'),(16,1,'MAN','2026-12-17 12:48:49.211722','Mannarpalayam','2026-12-17 12:48:49.211722');
/*!40000 ALTER TABLE `delivery_areas` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `delivery_attempts`
--

DROP TABLE IF EXISTS `delivery_attempts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `delivery_attempts` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `collected_amount` decimal(10,2) NOT NULL,
  `collection_status` varchar(30) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `delivery_date` date NOT NULL,
  `delivery_status` varchar(30) NOT NULL,
  `delivery_timestamp` datetime(6) NOT NULL,
  `driver_id` bigint DEFAULT NULL,
  `driver_name` varchar(100) NOT NULL,
  `expected_amount` decimal(10,2) NOT NULL,
  `failure_reason` varchar(160) DEFAULT NULL,
  `notes` varchar(300) DEFAULT NULL,
  `outstanding_amount` decimal(10,2) NOT NULL,
  `parcel_no` varchar(20) NOT NULL,
  `payment_method` varchar(30) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_da_parcel_no` (`parcel_no`,`delivery_timestamp`),
  KEY `idx_da_delivery_date` (`delivery_date`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `delivery_attempts`
--

LOCK TABLES `delivery_attempts` WRITE;
/*!40000 ALTER TABLE `delivery_attempts` DISABLE KEYS */;
INSERT INTO `delivery_attempts` VALUES (2,350.00,'FULLY_COLLECTED','2026-12-18 10:01:37.000000','2026-12-18','DELIVERED','2026-12-18 10:01:37.000000',1,'Ravi',350.00,NULL,'Delivered successfully',0.00,'P020','CASH'),(3,0.00,'NOT_COLLECTED','2026-12-18 10:01:38.000000','2026-12-18','DELIVERED','2026-12-18 10:01:38.000000',1,'Ravi',200.00,NULL,'Delivered successfully',200.00,'P022',NULL),(4,0.00,'NOT_COLLECTED','2026-12-18 10:03:25.000000','2026-12-18','FAILED','2026-12-18 10:03:25.000000',1,'Ravi',350.00,'Customer Unavailable',NULL,350.00,'P023',NULL),(5,350.00,'FULLY_COLLECTED','2026-12-18 10:03:25.000000','2026-12-18','DELIVERED','2026-12-18 10:03:25.000000',1,'Ravi',350.00,NULL,'Delivered successfully',0.00,'P023','CASH'),(6,200.00,'PARTIALLY_COLLECTED','2026-12-18 10:03:25.000000','2026-12-18','DELIVERED','2026-12-18 10:03:25.000000',1,'Ravi',350.00,NULL,'Delivered successfully',150.00,'P024','CARD'),(7,0.00,'NOT_COLLECTED','2026-12-18 10:03:25.000000','2026-12-18','DELIVERED','2026-12-18 10:03:25.000000',1,'Ravi',200.00,NULL,'Delivered successfully',200.00,'P025',NULL),(8,0.00,'NOT_COLLECTED','2026-12-18 10:03:25.000000','2026-12-18','FAILED','2026-12-18 10:03:25.000000',1,'Ravi',400.00,'Wrong Address',NULL,400.00,'P026',NULL),(9,50.00,'FULLY_COLLECTED','2026-12-18 10:13:46.000000','2026-12-18','DELIVERED','2026-12-18 10:13:46.000000',1,'Suresh',50.00,NULL,'Delivered successfully',0.00,'P012','CASH');
/*!40000 ALTER TABLE `delivery_attempts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `driver_handovers`
--

DROP TABLE IF EXISTS `driver_handovers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `driver_handovers` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `amount_handover` decimal(10,2) NOT NULL,
  `driver_id` bigint DEFAULT NULL,
  `driver_name` varchar(100) NOT NULL,
  `handover_date` date NOT NULL,
  `handover_ref` varchar(40) NOT NULL,
  `handover_timestamp` datetime(6) NOT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `recorded_by_name` varchar(100) DEFAULT NULL,
  `recorded_by_user_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK2c43hvfjr9f7p5oi4t5vggp3e` (`handover_ref`),
  KEY `idx_dh_date` (`handover_date`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `driver_handovers`
--

LOCK TABLES `driver_handovers` WRITE;
/*!40000 ALTER TABLE `driver_handovers` DISABLE KEYS */;
INSERT INTO `driver_handovers` VALUES (1,200.00,1,'Ravi','2026-12-18','HND-20261218-65889','2026-12-18 10:01:38.000000','Midday cash drop','Ravi',2),(2,150.00,1,'Ravi','2026-12-18','HND-20261218-3F35C','2026-12-18 10:03:26.000000','Desk handover','Ravi',2);
/*!40000 ALTER TABLE `driver_handovers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) NOT NULL,
  `message` varchar(300) NOT NULL,
  `parcel_no` varchar(20) DEFAULT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `recipient_role` varchar(24) DEFAULT NULL,
  `recipient_user_id` bigint DEFAULT NULL,
  `title` varchar(120) NOT NULL,
  `type` varchar(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_notif_recipient` (`recipient_user_id`,`recipient_role`,`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=30 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT INTO `notifications` VALUES (1,'2026-12-17 13:01:44.381897','P018 for Omalur (3 boxes, Rs.240.00)','P018',1,'ADMIN',NULL,'New Parcel Booked','BOOKING'),(2,'2026-12-17 13:01:44.389898','Your parcel P018 (AMP20261217018) has been booked.','P018',1,NULL,4,'Parcel Booked','PARCEL_UPDATE'),(3,'2026-12-17 13:01:44.457176','Parcel P018 (Omalur) assigned to you.','P018',1,NULL,2,'New Delivery Assigned','ASSIGNMENT'),(4,'2026-12-17 13:01:44.559289','Parcel P018 is now PICKED UP.','P018',1,NULL,4,'Parcel PICKED UP','PARCEL_UPDATE'),(5,'2026-12-17 13:01:44.600505','Parcel P018 is now IN TRANSIT.','P018',1,NULL,4,'Parcel IN TRANSIT','PARCEL_UPDATE'),(6,'2026-12-17 13:01:44.639169','Parcel P018 is now OUT.','P018',1,NULL,4,'Parcel OUT','PARCEL_UPDATE'),(7,'2026-12-17 13:01:44.672327','Rs.100 collected via CASH for P018','P018',1,'ADMIN',NULL,'Payment Collected','PAYMENT'),(8,'2026-12-17 13:01:44.753546','Parcel P018 is now DELIVERED.','P018',1,NULL,4,'Parcel DELIVERED','PARCEL_UPDATE'),(9,'2026-12-17 13:06:14.380142','Rs.100 collected via CASH for P017','P017',1,'ADMIN',NULL,'Payment Collected','PAYMENT'),(10,'2026-12-17 14:34:36.128054','Parcel P017 (Omalur) assigned to you.','P017',1,NULL,2,'New Delivery Assigned','ASSIGNMENT'),(11,'2026-12-17 14:59:03.014774','P019 for Hasthampatti (1 boxes, Rs.50)','P019',0,'ADMIN',NULL,'New Parcel Booked','BOOKING'),(12,'2026-12-17 15:04:56.721794','Parcel P019 (Hasthampatti) assigned to you.','P019',0,NULL,3,'New Delivery Assigned','ASSIGNMENT'),(13,'2026-12-18 08:50:54.749186','Rs.250 collected via CASH for P006','P006',0,'ADMIN',NULL,'Payment Collected','PAYMENT'),(14,'2026-12-18 10:01:37.257000','P020 for Ammapet (1 boxes, Rs.350)','P020',0,'ADMIN',NULL,'New Parcel Booked','BOOKING'),(15,'2026-12-18 10:01:37.262956','Your parcel P020 (AMP20261218020) has been booked.','P020',0,NULL,4,'Parcel Booked','PARCEL_UPDATE'),(16,'2026-12-18 10:01:37.318052','P021 for Shevapet (1 boxes, Rs.350)','P021',0,'ADMIN',NULL,'New Parcel Booked','BOOKING'),(17,'2026-12-18 10:01:37.368247','P022 for Gugai (1 boxes, Rs.200)','P022',0,'ADMIN',NULL,'New Parcel Booked','BOOKING'),(18,'2026-12-18 10:01:37.903520','Parcel P020 was delivered. Collected ₹350.','P020',0,NULL,4,'Parcel Delivered','PARCEL_UPDATE'),(19,'2026-12-18 10:01:38.255359','Ravi handed over ₹200 for 2026-12-18.',NULL,0,'ADMIN',NULL,'Driver Cash Handover','PAYMENT'),(20,'2026-12-18 10:03:25.225183','P023 for Ammapet (1 boxes, Rs.350)','P023',0,'ADMIN',NULL,'New Parcel Booked','BOOKING'),(21,'2026-12-18 10:03:25.232088','Your parcel P023 (AMP20261218023) has been booked.','P023',0,NULL,4,'Parcel Booked','PARCEL_UPDATE'),(22,'2026-12-18 10:03:25.282486','P024 for Shevapet (1 boxes, Rs.350)','P024',0,'ADMIN',NULL,'New Parcel Booked','BOOKING'),(23,'2026-12-18 10:03:25.327029','P025 for Gugai (1 boxes, Rs.200)','P025',0,'ADMIN',NULL,'New Parcel Booked','BOOKING'),(24,'2026-12-18 10:03:25.375362','P026 for Fairlands (1 boxes, Rs.400)','P026',0,'ADMIN',NULL,'New Parcel Booked','BOOKING'),(25,'2026-12-18 10:03:25.549020','P023 failed (Customer Unavailable) and stays in pending/rescheduled queue.','P023',0,'ADMIN',NULL,'Delivery Failed','WARNING'),(26,'2026-12-18 10:03:25.555027','Attempt for parcel P023 failed: Customer Unavailable. Will be rescheduled.','P023',0,NULL,4,'Delivery Attempt Failed','PARCEL_UPDATE'),(27,'2026-12-18 10:03:25.659154','Parcel P023 was delivered. Collected ₹350.','P023',0,NULL,4,'Parcel Delivered','PARCEL_UPDATE'),(28,'2026-12-18 10:03:25.893184','P026 failed (Wrong Address) and stays in pending/rescheduled queue.','P026',0,'ADMIN',NULL,'Delivery Failed','WARNING'),(29,'2026-12-18 10:03:26.123693','Ravi handed over ₹150 for 2026-12-18.',NULL,0,'ADMIN',NULL,'Driver Cash Handover','PAYMENT');
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `parcel`
--

DROP TABLE IF EXISTS `parcel`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `parcel` (
  `parcel_no` varchar(10) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `area` varchar(50) NOT NULL,
  `booked_date` datetime NOT NULL,
  `box_count` int NOT NULL,
  `brought_by` varchar(50) DEFAULT NULL,
  `delivered_date` date DEFAULT NULL,
  `delivery_boy` varchar(50) DEFAULT NULL,
  `payment_mode` varchar(30) DEFAULT NULL,
  `payment_type` varchar(30) NOT NULL,
  `photo_url` varchar(255) DEFAULT NULL,
  `receiver_addr` varchar(200) NOT NULL,
  `sender_mobile` varchar(20) DEFAULT NULL,
  `shop_name` varchar(100) NOT NULL,
  `status` varchar(30) NOT NULL,
  `delivery_shop` varchar(100) DEFAULT NULL,
  `area_id` bigint DEFAULT NULL,
  `cancelled_at` datetime(6) DEFAULT NULL,
  `cancelled_by` varchar(60) DEFAULT NULL,
  `cancelled_reason` varchar(255) DEFAULT NULL,
  `created_by_user_id` bigint DEFAULT NULL,
  `customer_id` bigint DEFAULT NULL,
  `paid_amount` decimal(10,2) DEFAULT NULL,
  `tracking_number` varchar(30) DEFAULT NULL,
  `unit_price_per_box` decimal(10,2) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `collection_status` varchar(30) DEFAULT NULL,
  `delivery_timestamp` datetime(6) DEFAULT NULL,
  `failure_reason` varchar(160) DEFAULT NULL,
  `scheduled_delivery_date` date DEFAULT NULL,
  PRIMARY KEY (`parcel_no`),
  UNIQUE KEY `UKcacyvaohje8hq87ce52gat391` (`tracking_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `parcel`
--

LOCK TABLES `parcel` WRITE;
/*!40000 ALTER TABLE `parcel` DISABLE KEYS */;
INSERT INTO `parcel` VALUES ('P001',150.00,'Ammapet','2026-12-14 00:00:00',1,'Shop','2026-12-14','Ravi','CASH','TOPAY',NULL,'12, Gandhi Street','9876543210','Sri Murugan Textiles','DELIVERED',NULL,1,NULL,NULL,NULL,NULL,1,150.00,'AMP20261214001',150.00,NULL,'FULLY_COLLECTED',NULL,NULL,'2026-12-14'),('P002',100.00,'Shevapet','2026-12-14 00:00:00',2,'Mani','2026-12-14','Suresh','UPI','PAID',NULL,'45, Car Street','9876543211','Kumar Stores','DELIVERED',NULL,2,NULL,NULL,NULL,NULL,2,100.00,'AMP20261214002',50.00,NULL,'FULLY_COLLECTED',NULL,NULL,'2026-12-14'),('P003',200.00,'Hasthampatti','2026-12-14 00:00:00',1,'Shop','2026-12-15','Ravi',NULL,'ACCOUNT',NULL,'7, Nehru Nagar','9876543212','Lakshmi Traders','DELIVERED',NULL,3,NULL,NULL,NULL,NULL,3,0.00,'AMP20261214003',200.00,NULL,'NOT_COLLECTED',NULL,NULL,'2026-12-15'),('P004',180.00,'Suramangalam','2026-12-15 00:00:00',3,'Selvam','2026-12-15','Suresh','UPI','TOPAY',NULL,'3/21, Main Road','9876543213','Anbu Electricals','DELIVERED',NULL,4,NULL,NULL,NULL,NULL,4,180.00,'AMP20261215004',60.00,NULL,'FULLY_COLLECTED',NULL,NULL,'2026-12-15'),('P005',120.00,'Gugai','2026-12-15 00:00:00',1,'Shop','2026-12-15','Ravi','CASH','PAID',NULL,'88, Bazaar Street','9876543210','Sri Murugan Textiles','DELIVERED',NULL,5,NULL,NULL,NULL,NULL,1,120.00,'AMP20261215005',120.00,NULL,'FULLY_COLLECTED',NULL,NULL,'2026-12-15'),('P006',250.00,'Fairlands','2026-12-15 00:00:00',2,'Shop',NULL,'Suresh','CASH','TOPAY',NULL,'19, Anna Nagar','9876543211','Kumar Stores','RETURNED',NULL,6,NULL,NULL,NULL,NULL,2,250.00,'AMP20261215006',125.00,'2026-12-18 08:50:54.641256','FULLY_COLLECTED',NULL,NULL,'2026-12-15'),('P007',300.00,'Ammapet','2026-12-16 00:00:00',1,'Mani','2026-12-16','Karthik',NULL,'ACCOUNT',NULL,'5, Temple Street','9876543214','Velan Hardware','DELIVERED',NULL,1,NULL,NULL,NULL,NULL,5,0.00,'AMP20261216007',300.00,NULL,'NOT_COLLECTED',NULL,NULL,'2026-12-16'),('P008',140.00,'Hasthampatti','2026-12-16 00:00:00',2,'Shop','2026-12-16','Suresh','CASH','TOPAY',NULL,'62, Lake View Road','9876543212','Lakshmi Traders','DELIVERED',NULL,3,NULL,NULL,NULL,NULL,3,140.00,'AMP20261216008',70.00,NULL,'FULLY_COLLECTED',NULL,NULL,'2026-12-16'),('P009',90.00,'Shevapet','2026-12-16 00:00:00',1,'Selvam','2026-12-16','Karthik','CASH','PAID',NULL,'27, School Street','9876543213','Anbu Electricals','DELIVERED',NULL,2,NULL,NULL,NULL,NULL,4,90.00,'AMP20261216009',90.00,NULL,'FULLY_COLLECTED',NULL,NULL,'2026-12-16'),('P010',220.00,'Gugai','2026-12-16 00:00:00',4,'Shop',NULL,'Karthik',NULL,'TOPAY',NULL,'14, Market Road','9876543214','Velan Hardware','BOOKED',NULL,5,NULL,NULL,NULL,NULL,5,0.00,'AMP20261216010',55.00,NULL,'NOT_COLLECTED',NULL,NULL,'2026-12-16'),('P011',175.00,'Ammapet','2026-12-16 00:00:00',2,'Kumar',NULL,'Ravi',NULL,'TOPAY','/uploads/P011_1797402708351.png','1, Main St','9876500000','Test Shop','RETURNED',NULL,1,NULL,NULL,NULL,NULL,6,0.00,'AMP20261216011',87.50,NULL,'NOT_COLLECTED',NULL,NULL,'2026-12-16'),('P012',50.00,'Mannarpalayam','2026-12-16 00:00:00',4,'Shop','2026-12-18','Suresh','CASH','TOPAY','/uploads/P012_51d878e7.jpeg','Kadyampatti','9944114978','Velan Stores','DELIVERED',NULL,16,NULL,NULL,NULL,NULL,7,50.00,'AMP20261216012',12.50,'2026-12-18 10:13:46.000000','FULLY_COLLECTED','2026-12-18 10:13:46.000000',NULL,'2026-12-18'),('P013',123.00,'Hasthampatti','2026-12-16 00:00:00',1,'Shop',NULL,'Suresh','CASH','PAID',NULL,'7, Nehru Nagar, Hasthampatti','9876543213','Anbu Electricals','BOOKED','Lakshmi Traders',3,NULL,NULL,NULL,NULL,4,123.00,'AMP20261216013',123.00,NULL,'FULLY_COLLECTED',NULL,NULL,'2026-12-16'),('P014',275.50,'Ammapet','2026-12-16 12:33:54',2,'Shop',NULL,NULL,NULL,'TOPAY',NULL,'12, Main Road','9876543210','ஸ்ரீ முருகன் Textiles','BOOKED','லட்சுமி Store',1,NULL,NULL,NULL,NULL,1,0.00,'AMP20261216014',137.75,NULL,'NOT_COLLECTED',NULL,NULL,'2026-12-16'),('P015',275.50,'Ammapet','2026-12-16 16:35:35',2,'Shop',NULL,NULL,NULL,'TOPAY',NULL,'12, Main Road','9876543210','ஸ்ரீ முருகன் Textiles','BOOKED','லட்சுமி Store',1,NULL,NULL,NULL,NULL,1,0.00,'AMP20261216015',137.75,NULL,'NOT_COLLECTED',NULL,NULL,'2026-12-16'),('P016',40.00,'Ammapet','2026-12-16 16:42:51',1,'Shop',NULL,NULL,NULL,'TOPAY',NULL,'12, Bazaar Main Road, Ammapet','9876543212','Lakshmi Traders','BOOKED','Sri Murugan Textiles',1,NULL,NULL,NULL,NULL,3,0.00,'AMP20261216016',40.00,NULL,'NOT_COLLECTED',NULL,NULL,'2026-12-16'),('P017',100.00,'Omalur','2026-12-16 18:37:47',4,'Shop','2026-12-17','Ravi','CASH','TOPAY',NULL,'12, Main Road','9876543213','Anbu Electricals','DELIVERED','ஸ்ரீ முருகன் Textiles',7,NULL,NULL,NULL,NULL,4,100.00,'AMP20261216017',25.00,'2026-12-17 15:00:10.083951','FULLY_COLLECTED',NULL,NULL,'2026-12-17'),('P018',240.00,'Omalur','2026-12-17 13:01:44',3,'Shop','2026-12-17','Ravi','UPI','PARTIALLY_PAID',NULL,'10 Test Road, Omalur','9876543210','Sri Murugan Textiles','DELIVERED','Kumar Stores',7,NULL,NULL,NULL,2,1,240.00,'AMP20261217018',80.00,'2026-12-17 13:01:44.743550','FULLY_COLLECTED',NULL,NULL,'2026-12-17'),('P019',50.00,'Hasthampatti','2026-12-17 14:59:03',1,'Shop','2026-12-17','Suresh','CASH','TOPAY',NULL,'7, Nehru Nagar, Hasthampatti','9876543213','Anbu Electricals','DELIVERED','Lakshmi Traders',3,NULL,NULL,NULL,2,4,50.00,'AMP20261217019',70.00,'2026-12-17 15:05:06.861538','FULLY_COLLECTED',NULL,NULL,'2026-12-17'),('P020',350.00,'Ammapet','2026-12-18 10:01:37',1,'Shop','2026-12-18','Ravi','CASH','TOPAY',NULL,'11 Main St','9876543210','Test Shop A','DELIVERED',NULL,1,NULL,NULL,NULL,2,1,350.00,'AMP20261218020',60.00,'2026-12-18 10:01:37.000000','FULLY_COLLECTED','2026-12-18 10:01:37.000000',NULL,'2026-12-18'),('P021',350.00,'Shevapet','2026-12-18 10:01:37',1,'Shop',NULL,NULL,NULL,'TOPAY',NULL,'22 North St','9876543211','Test Shop B','BOOKED',NULL,2,NULL,NULL,NULL,2,2,0.00,'AMP20261218021',60.00,'2026-12-18 10:01:37.000000','NOT_COLLECTED',NULL,NULL,'2026-12-18'),('P022',200.00,'Gugai','2026-12-18 10:01:37',1,'Shop','2026-12-18','Ravi',NULL,'TOPAY',NULL,'33 East St','9876543212','Test Shop C','DELIVERED',NULL,5,NULL,NULL,NULL,2,3,0.00,'AMP20261218022',60.00,'2026-12-18 10:01:38.000000','NOT_COLLECTED','2026-12-18 10:01:38.000000',NULL,'2026-12-18'),('P023',350.00,'Ammapet','2026-12-18 10:03:25',1,'Shop','2026-12-18','Ravi','CASH','TOPAY',NULL,'11 Main St','9876543210','Test Shop A','DELIVERED',NULL,1,NULL,NULL,NULL,2,1,350.00,'AMP20261218023',60.00,'2026-12-18 10:03:25.000000','FULLY_COLLECTED','2026-12-18 10:03:25.000000',NULL,'2026-12-18'),('P024',350.00,'Shevapet','2026-12-18 10:03:25',1,'Shop','2026-12-18','Ravi','CARD','PARTIALLY_PAID',NULL,'22 North St','9876543211','Test Shop B','DELIVERED',NULL,2,NULL,NULL,NULL,2,2,200.00,'AMP20261218024',60.00,'2026-12-18 10:03:25.000000','PARTIALLY_COLLECTED','2026-12-18 10:03:25.000000',NULL,'2026-12-18'),('P025',200.00,'Gugai','2026-12-18 10:03:25',1,'Shop','2026-12-18','Ravi',NULL,'TOPAY',NULL,'33 East St','9876543212','Test Shop C','DELIVERED',NULL,5,NULL,NULL,NULL,2,3,0.00,'AMP20261218025',60.00,'2026-12-18 10:03:25.000000','NOT_COLLECTED','2026-12-18 10:03:25.000000',NULL,'2026-12-18'),('P026',400.00,'Fairlands','2026-12-18 10:03:25',1,'Shop',NULL,'Ravi',NULL,'TOPAY',NULL,'44 West St','9876543213','Test Shop D','FAILED',NULL,6,NULL,NULL,NULL,2,4,0.00,'AMP20261218026',75.00,'2026-12-18 10:03:25.000000','NOT_COLLECTED','2026-12-18 10:03:25.000000','Wrong Address','2026-12-18');
/*!40000 ALTER TABLE `parcel` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `parcel_assignments`
--

DROP TABLE IF EXISTS `parcel_assignments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `parcel_assignments` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `assigned_at` datetime(6) NOT NULL,
  `assigned_by` varchar(100) DEFAULT NULL,
  `delivery_boy` varchar(80) NOT NULL,
  `parcel_no` varchar(20) NOT NULL,
  `staff_user_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `parcel_assignments`
--

LOCK TABLES `parcel_assignments` WRITE;
/*!40000 ALTER TABLE `parcel_assignments` DISABLE KEYS */;
INSERT INTO `parcel_assignments` VALUES (1,1,'2026-12-17 13:01:44.432917','Ravi','Ravi','P018',2),(2,1,'2026-12-17 14:34:36.117981','Ammu Admin','Ravi','P017',2),(3,1,'2026-12-17 15:04:56.719788','Ammu Admin','Suresh','P019',3);
/*!40000 ALTER TABLE `parcel_assignments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `parcel_status_history`
--

DROP TABLE IF EXISTS `parcel_status_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `parcel_status_history` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) NOT NULL,
  `location` varchar(120) DEFAULT NULL,
  `parcel_no` varchar(20) NOT NULL,
  `remarks` varchar(255) DEFAULT NULL,
  `status` varchar(30) NOT NULL,
  `updated_by_name` varchar(100) DEFAULT NULL,
  `updated_by_user_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_psh_parcel_no` (`parcel_no`,`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=67 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `parcel_status_history`
--

LOCK TABLES `parcel_status_history` WRITE;
/*!40000 ALTER TABLE `parcel_status_history` DISABLE KEYS */;
INSERT INTO `parcel_status_history` VALUES (1,'2026-12-14 00:00:00.000000','Ammapet','P001','Parcel booked at Sri Murugan Textiles','BOOKED','System',NULL),(2,'2026-12-14 02:00:00.000000','Ammapet','P001','Out for delivery with Ravi','OUT','Ravi',NULL),(3,'2026-12-14 17:00:00.000000','Ammapet','P001','Parcel delivered to recipient','BOOKED','Ravi',NULL),(4,'2026-12-14 00:00:00.000000','Shevapet','P002','Parcel booked at Kumar Stores','BOOKED','System',NULL),(5,'2026-12-14 02:00:00.000000','Shevapet','P002','Out for delivery with Suresh','OUT','Suresh',NULL),(6,'2026-12-14 17:00:00.000000','Shevapet','P002','Parcel delivered to recipient','DELIVERED','Suresh',NULL),(7,'2026-12-14 00:00:00.000000','Hasthampatti','P003','Parcel booked at Lakshmi Traders','BOOKED','System',NULL),(8,'2026-12-14 02:00:00.000000','Hasthampatti','P003','Out for delivery with Ravi','OUT','Ravi',NULL),(9,'2026-12-15 17:00:00.000000','Hasthampatti','P003','Parcel delivered to recipient','BOOKED','Ravi',NULL),(10,'2026-12-15 00:00:00.000000','Suramangalam','P004','Parcel booked at Anbu Electricals','BOOKED','System',NULL),(11,'2026-12-15 02:00:00.000000','Suramangalam','P004','Out for delivery with Suresh','OUT','Suresh',NULL),(12,'2026-12-15 17:00:00.000000','Suramangalam','P004','Parcel delivered to recipient','DELIVERED','Suresh',NULL),(13,'2026-12-15 00:00:00.000000','Gugai','P005','Parcel booked at Sri Murugan Textiles','BOOKED','System',NULL),(14,'2026-12-15 02:00:00.000000','Gugai','P005','Out for delivery with Ravi','OUT','Ravi',NULL),(15,'2026-12-15 17:00:00.000000','Gugai','P005','Parcel delivered to recipient','BOOKED','Ravi',NULL),(16,'2026-12-15 00:00:00.000000','Fairlands','P006','Parcel booked at Kumar Stores','BOOKED','System',NULL),(17,'2026-12-15 02:00:00.000000','Fairlands','P006','Out for delivery with Suresh','OUT','Suresh',NULL),(18,'2026-12-15 06:00:00.000000','Fairlands','P006','Parcel returned to hub','RETURNED','Suresh',NULL),(19,'2026-12-16 00:00:00.000000','Ammapet','P007','Parcel booked at Velan Hardware','BOOKED','System',NULL),(20,'2026-12-16 02:00:00.000000','Ammapet','P007','Out for delivery with Karthik','OUT','Karthik',NULL),(21,'2026-12-16 17:00:00.000000','Ammapet','P007','Parcel delivered to recipient','DELIVERED','Karthik',NULL),(22,'2026-12-16 00:00:00.000000','Hasthampatti','P008','Parcel booked at Lakshmi Traders','BOOKED','System',NULL),(23,'2026-12-16 02:00:00.000000','Hasthampatti','P008','Out for delivery with Suresh','OUT','Suresh',NULL),(24,'2026-12-16 17:00:00.000000','Hasthampatti','P008','Parcel delivered to recipient','DELIVERED','Suresh',NULL),(25,'2026-12-16 00:00:00.000000','Shevapet','P009','Parcel booked at Anbu Electricals','BOOKED','System',NULL),(26,'2026-12-16 02:00:00.000000','Shevapet','P009','Out for delivery with Karthik','OUT','Karthik',NULL),(27,'2026-12-16 17:00:00.000000','Shevapet','P009','Parcel delivered to recipient','DELIVERED','Karthik',NULL),(28,'2026-12-16 00:00:00.000000','Gugai','P010','Parcel booked at Velan Hardware','BOOKED','System',NULL),(29,'2026-12-16 00:00:00.000000','Ammapet','P011','Parcel booked at Test Shop','BOOKED','System',NULL),(30,'2026-12-16 02:00:00.000000','Ammapet','P011','Out for delivery with Ravi','OUT','Ravi',NULL),(31,'2026-12-16 06:00:00.000000','Ammapet','P011','Parcel returned to hub','RETURNED','Ravi',NULL),(32,'2026-12-16 00:00:00.000000','Mannarpalayam','P012','Parcel booked at Velan Stores','BOOKED','System',NULL),(33,'2026-12-16 00:00:00.000000','Hasthampatti','P013','Parcel booked at Anbu Electricals','BOOKED','System',NULL),(34,'2026-12-16 12:33:54.000000','Ammapet','P014','Parcel booked at ஸ்ரீ முருகன் Textiles','BOOKED','System',NULL),(35,'2026-12-16 16:35:35.000000','Ammapet','P015','Parcel booked at ஸ்ரீ முருகன் Textiles','BOOKED','System',NULL),(36,'2026-12-16 16:42:51.000000','Ammapet','P016','Parcel booked at Lakshmi Traders','BOOKED','System',NULL),(37,'2026-12-16 18:37:47.000000','Omalur','P017','Parcel booked at Anbu Electricals','BOOKED','System',NULL),(38,'2026-12-17 13:01:44.300146','Omalur','P018','Parcel booked (3 boxes)','BOOKED','Ravi',2),(39,'2026-12-17 13:01:44.552280','Omalur','P018','Collected at Sri Murugan','PICKED_UP','Ravi',2),(40,'2026-12-17 13:01:44.592061','Omalur','P018','Reached Salem Hub','IN_TRANSIT','Ravi',2),(41,'2026-12-17 13:01:44.634155','Omalur','P018','Out for delivery with Ravi','OUT','Ravi',2),(42,'2026-12-17 13:01:44.747546','Omalur','P018','Parcel delivered to recipient','BOOKED','Ravi',2),(43,'2026-12-17 14:33:30.362579','Omalur','P017','Parcel picked up from sender','PICKED_UP','Ammu Admin',1),(44,'2026-12-17 14:33:33.681984','Omalur','P017','Parcel in transit to destination hub','IN_TRANSIT','Ammu Admin',1),(45,'2026-12-17 14:59:03.005769','Hasthampatti','P019','Parcel booked (1 boxes)','BOOKED','Ravi',2),(46,'2026-12-17 15:00:04.574667','Omalur','P017','Out for delivery with Ravi','OUT','Ravi',2),(47,'2026-12-17 15:00:10.083951','Omalur','P017','Parcel delivered to recipient','DELIVERED','Ravi',2),(48,'2026-12-17 15:04:47.981570','Hasthampatti','P019','Parcel picked up from sender','PICKED_UP','Ammu Admin',1),(49,'2026-12-17 15:04:50.588315','Hasthampatti','P019','Parcel in transit to destination hub','IN_TRANSIT','Ammu Admin',1),(50,'2026-12-17 15:04:57.547659','Hasthampatti','P019','Out for delivery with Suresh','OUT','Ammu Admin',1),(51,'2026-12-17 15:05:06.862536','Hasthampatti','P019','Parcel delivered to recipient','DELIVERED','Ammu Admin',1),(52,'2026-12-18 10:01:37.212761','Ammapet','P020','Parcel booked (1 boxes)','BOOKED','Ravi',2),(53,'2026-12-18 10:01:37.308051','Shevapet','P021','Parcel booked (1 boxes)','BOOKED','Ravi',2),(54,'2026-12-18 10:01:37.352172','Gugai','P022','Parcel booked (1 boxes)','BOOKED','Ravi',2),(55,'2026-12-18 10:01:37.895521','Ammapet','P020','Delivered (FULLY COLLECTED, collected ₹350)','DELIVERED','Ravi',2),(56,'2026-12-18 10:01:38.051186','Gugai','P022','Delivered (NOT COLLECTED, collected ₹0)','DELIVERED','Ravi',2),(57,'2026-12-18 10:03:25.184623','Ammapet','P023','Parcel booked (1 boxes)','BOOKED','Ravi',2),(58,'2026-12-18 10:03:25.271482','Shevapet','P024','Parcel booked (1 boxes)','BOOKED','Ravi',2),(59,'2026-12-18 10:03:25.313501','Gugai','P025','Parcel booked (1 boxes)','BOOKED','Ravi',2),(60,'2026-12-18 10:03:25.365364','Fairlands','P026','Parcel booked (1 boxes)','BOOKED','Ravi',2),(61,'2026-12-18 10:03:25.543019','Ammapet','P023','Delivery failed: Customer Unavailable','FAILED','Ravi',2),(62,'2026-12-18 10:03:25.649790','Ammapet','P023','Delivered (FULLY COLLECTED, collected ₹350)','DELIVERED','Ravi',2),(63,'2026-12-18 10:03:25.732120','Shevapet','P024','Delivered (PARTIALLY COLLECTED, collected ₹200)','DELIVERED','Ravi',2),(64,'2026-12-18 10:03:25.829536','Gugai','P025','Delivered (NOT COLLECTED, collected ₹0)','DELIVERED','Ravi',2),(65,'2026-12-18 10:03:25.888177','Fairlands','P026','Delivery failed: Wrong Address','FAILED','Ravi',2),(66,'2026-12-18 10:13:46.061006','Mannarpalayam','P012','Delivered (FULLY COLLECTED, collected ₹50)','DELIVERED','Ravi',2);
/*!40000 ALTER TABLE `parcel_status_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `amount` decimal(10,2) NOT NULL,
  `collected_at` datetime(6) NOT NULL,
  `collected_by_name` varchar(100) DEFAULT NULL,
  `collected_by_user_id` bigint DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `parcel_no` varchar(20) NOT NULL,
  `payment_mode` varchar(30) NOT NULL,
  `payment_ref` varchar(40) NOT NULL,
  `payment_status` varchar(30) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKpxvmko9rbjpj9s6lv5jmxkfyj` (`payment_ref`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payments`
--

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
INSERT INTO `payments` VALUES (1,150.00,'2026-12-14 17:00:00.000000','Ravi',NULL,'Initial settlement','P001','CASH','PAY-P001-1','SUCCESS'),(2,100.00,'2026-12-14 17:00:00.000000','Suresh',NULL,'Initial settlement','P002','UPI','PAY-P002-1','SUCCESS'),(3,180.00,'2026-12-15 17:00:00.000000','Suresh',NULL,'Initial settlement','P004','UPI','PAY-P004-1','SUCCESS'),(4,120.00,'2026-12-15 17:00:00.000000','Ravi',NULL,'Initial settlement','P005','CASH','PAY-P005-1','SUCCESS'),(5,140.00,'2026-12-16 17:00:00.000000','Suresh',NULL,'Initial settlement','P008','CASH','PAY-P008-1','SUCCESS'),(6,90.00,'2026-12-16 17:00:00.000000','Karthik',NULL,'Initial settlement','P009','CASH','PAY-P009-1','SUCCESS'),(7,123.00,'2026-12-16 00:00:00.000000','Suresh',NULL,'Initial settlement','P013','CASH','PAY-P013-1','SUCCESS'),(8,100.00,'2026-12-17 13:01:44.667326','Ravi',2,'Advance partial','P018','CASH','PAY-P018-C9A2CC','SUCCESS'),(9,140.00,'2026-12-17 13:01:44.743550','Ravi',2,'Collected on delivery','P018','UPI','PAY-P018-D4F447','SUCCESS'),(10,100.00,'2026-12-17 13:06:14.365572','Ammu Admin',1,'Counter settlement','P017','CASH','PAY-P017-1BF45A','SUCCESS'),(11,50.00,'2026-12-17 15:05:06.861538','Ammu Admin',1,'Collected on delivery','P019','CASH','PAY-P019-A9F574','SUCCESS'),(12,250.00,'2026-12-18 08:50:54.641256','Ammu Admin',1,'Mobile collection','P006','CASH','PAY-P006-6BD84A','SUCCESS'),(13,350.00,'2026-12-18 10:01:37.000000','Ravi',2,'Confirmed on delivery','P020','CASH','PAY-P020-17F0EF','SUCCESS'),(14,350.00,'2026-12-18 10:03:25.000000','Ravi',2,'Confirmed on delivery','P023','CASH','PAY-P023-0656FE','SUCCESS'),(15,200.00,'2026-12-18 10:03:25.000000','Ravi',2,'Confirmed on delivery','P024','CARD','PAY-P024-169F2F','SUCCESS'),(16,50.00,'2026-12-18 10:13:46.000000','Ravi',2,'Confirmed on delivery','P012','CASH','PAY-P012-8D9180','SUCCESS');
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `receipts`
--

DROP TABLE IF EXISTS `receipts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `receipts` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `company_name_snapshot` varchar(120) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `footer_snapshot` varchar(255) DEFAULT NULL,
  `issued_by` varchar(100) DEFAULT NULL,
  `parcel_no` varchar(20) NOT NULL,
  `receipt_number` varchar(40) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKks3ju28n1xo6b2q0d4erx5ysr` (`parcel_no`),
  UNIQUE KEY `UKsehtr7fmqdjw4f4n3xys7x19l` (`receipt_number`)
) ENGINE=InnoDB AUTO_INCREMENT=27 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `receipts`
--

LOCK TABLES `receipts` WRITE;
/*!40000 ALTER TABLE `receipts` DISABLE KEYS */;
INSERT INTO `receipts` VALUES (1,'AMMU PARCEL SERVICE','2026-12-14 00:00:00.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P001','RCP-P001'),(2,'AMMU PARCEL SERVICE','2026-12-14 00:00:00.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P002','RCP-P002'),(3,'AMMU PARCEL SERVICE','2026-12-14 00:00:00.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P003','RCP-P003'),(4,'AMMU PARCEL SERVICE','2026-12-15 00:00:00.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P004','RCP-P004'),(5,'AMMU PARCEL SERVICE','2026-12-15 00:00:00.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P005','RCP-P005'),(6,'AMMU PARCEL SERVICE','2026-12-15 00:00:00.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P006','RCP-P006'),(7,'AMMU PARCEL SERVICE','2026-12-16 00:00:00.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P007','RCP-P007'),(8,'AMMU PARCEL SERVICE','2026-12-16 00:00:00.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P008','RCP-P008'),(9,'AMMU PARCEL SERVICE','2026-12-16 00:00:00.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P009','RCP-P009'),(10,'AMMU PARCEL SERVICE','2026-12-16 00:00:00.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P010','RCP-P010'),(11,'AMMU PARCEL SERVICE','2026-12-16 00:00:00.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P011','RCP-P011'),(12,'AMMU PARCEL SERVICE','2026-12-16 00:00:00.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P012','RCP-P012'),(13,'AMMU PARCEL SERVICE','2026-12-16 00:00:00.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P013','RCP-P013'),(14,'AMMU PARCEL SERVICE','2026-12-16 12:33:54.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P014','RCP-P014'),(15,'AMMU PARCEL SERVICE','2026-12-16 16:35:35.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P015','RCP-P015'),(16,'AMMU PARCEL SERVICE','2026-12-16 16:42:51.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P016','RCP-P016'),(17,'AMMU PARCEL SERVICE','2026-12-16 18:37:47.000000','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','System','P017','RCP-P017'),(18,'AMMU PARCEL SERVICE','2026-12-17 13:01:44.361579','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','Ravi','P018','RCP-P018'),(19,'AMMU PARCEL SERVICE','2026-12-17 14:59:03.011773','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','Ravi','P019','RCP-P019'),(20,'AMMU PARCEL SERVICE','2026-12-18 10:01:37.251566','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','Ravi','P020','RCP-P020'),(21,'AMMU PARCEL SERVICE','2026-12-18 10:01:37.315052','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','Ravi','P021','RCP-P021'),(22,'AMMU PARCEL SERVICE','2026-12-18 10:01:37.363226','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','Ravi','P022','RCP-P022'),(23,'AMMU PARCEL SERVICE','2026-12-18 10:03:25.218643','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','Ravi','P023','RCP-P023'),(24,'AMMU PARCEL SERVICE','2026-12-18 10:03:25.279483','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','Ravi','P024','RCP-P024'),(25,'AMMU PARCEL SERVICE','2026-12-18 10:03:25.322025','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','Ravi','P025','RCP-P025'),(26,'AMMU PARCEL SERVICE','2026-12-18 10:03:25.370367','Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.','Ravi','P026','RCP-P026');
/*!40000 ALTER TABLE `receipts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `code` varchar(30) NOT NULL,
  `description` varchar(200) DEFAULT NULL,
  `name` varchar(60) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKch1113horj4qr56f91omojv8` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'ADMIN','Full management access across operations, rates, staff, and reports','Administrator'),(2,'STAFF','Operations booking, assigned deliveries, status transitions, and collections','Delivery Staff'),(3,'CUSTOMER','Parcel tracking, self parcel history, receipts, and profile management','Customer');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `route`
--

DROP TABLE IF EXISTS `route`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `route` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `driver_name` varchar(60) DEFAULT NULL,
  `name` varchar(60) NOT NULL,
  `vehicle_no` varchar(30) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKsq00o0gotg7jcw7154uvugfq5` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=108 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `route`
--

LOCK TABLES `route` WRITE;
/*!40000 ALTER TABLE `route` DISABLE KEYS */;
INSERT INTO `route` VALUES (1,'Ravi','Route 1','TN-30-A-1021'),(2,'Suresh','Route 2','TN-30-B-4410');
/*!40000 ALTER TABLE `route` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `route_stop`
--

DROP TABLE IF EXISTS `route_stop`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `route_stop` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `area_name` varchar(80) NOT NULL,
  `route_id` bigint NOT NULL,
  `stop_order` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_route_stop_area` (`route_id`,`area_name`)
) ENGINE=InnoDB AUTO_INCREMENT=73 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `route_stop`
--

LOCK TABLES `route_stop` WRITE;
/*!40000 ALTER TABLE `route_stop` DISABLE KEYS */;
INSERT INTO `route_stop` VALUES (5,'Tharamangalam',2,1),(23,'Kadayampatti',1,1),(24,'Pannapatti',1,2),(25,'Omalur',1,3),(26,'Chinna Tirupathi',1,4);
/*!40000 ALTER TABLE `route_stop` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `shop`
--

DROP TABLE IF EXISTS `shop`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `shop` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `address` varchar(200) DEFAULT NULL,
  `area` varchar(50) DEFAULT NULL,
  `name` varchar(100) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `shop_type` varchar(20) NOT NULL DEFAULT 'BOTH',
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKksa05ndh95n2bfdwb5wt68541` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=391 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shop`
--

LOCK TABLES `shop` WRITE;
/*!40000 ALTER TABLE `shop` DISABLE KEYS */;
INSERT INTO `shop` VALUES (1,'12, Bazaar Main Road, Ammapet','Ammapet','Sri Murugan Textiles','9876543210',1,'BOTH'),(2,'45, Car Street, Shevapet','Shevapet','Kumar Stores','9876543211',1,'BOTH'),(3,'7, Nehru Nagar, Hasthampatti','Hasthampatti','Lakshmi Traders','9876543212',1,'BOTH'),(4,'3/21, Main Road, Suramangalam','Suramangalam','Anbu Electricals','9876543213',1,'BOTH'),(5,'14, Market Road, Gugai','Gugai','Velan Hardware','9876543214',1,'BOTH'),(6,'1, Main St','Ammapet','Test Shop','9876500000',1,'BOTH'),(7,'Kadyampatti','Mannarpalayam','Velan Stores','9944114978',1,'BOTH'),(136,'12, Main Road','Ammapet','ஸ்ரீ முருகன் Textiles','9876543210',1,'BOTH'),(382,'11 Main St','Ammapet','Test Shop A','9876543210',1,'BOTH'),(383,'22 North St','Shevapet','Test Shop B','9876543211',1,'BOTH'),(384,'33 East St','Gugai','Test Shop C','9876543212',1,'BOTH');
/*!40000 ALTER TABLE `shop` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `staff_cash_submissions`
--

DROP TABLE IF EXISTS `staff_cash_submissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `staff_cash_submissions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `cash_amount` decimal(10,2) NOT NULL,
  `delivered_count` bigint NOT NULL,
  `not_delivered_count` bigint NOT NULL,
  `pending_count` bigint NOT NULL,
  `staff_name` varchar(100) NOT NULL,
  `staff_user_id` bigint NOT NULL,
  `status` varchar(40) NOT NULL,
  `submission_date` date NOT NULL,
  `submitted_at` datetime(6) NOT NULL,
  `total_collected` decimal(10,2) NOT NULL,
  `upi_amount` decimal(10,2) NOT NULL,
  `verified_at` datetime(6) DEFAULT NULL,
  `verified_by` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `staff_cash_submissions`
--

LOCK TABLES `staff_cash_submissions` WRITE;
/*!40000 ALTER TABLE `staff_cash_submissions` DISABLE KEYS */;
/*!40000 ALTER TABLE `staff_cash_submissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `staff_profiles`
--

DROP TABLE IF EXISTS `staff_profiles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `staff_profiles` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `assigned_areas` varchar(255) DEFAULT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `name` varchar(100) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `staff_code` varchar(24) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `user_id` bigint DEFAULT NULL,
  `vehicle_no` varchar(30) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK7i5kbm0pshwb18r9axpx0qq65` (`staff_code`),
  UNIQUE KEY `UKiqbe2ysx5v1al3px8acr6l03a` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `staff_profiles`
--

LOCK TABLES `staff_profiles` WRITE;
/*!40000 ALTER TABLE `staff_profiles` DISABLE KEYS */;
INSERT INTO `staff_profiles` VALUES (1,1,'Ammapet, Hasthampatti, Omalur','2026-12-17 12:47:36.457273','Ravi','9000000002','STF-001','2026-12-17 12:47:36.457273',2,'TN-30-A-1021'),(2,1,'Shevapet, Suramangalam, Tharamangalam','2026-12-17 12:47:36.464169','Suresh','9000000003','STF-002','2026-12-17 12:47:36.464169',3,'TN-30-B-4410');
/*!40000 ALTER TABLE `staff_profiles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_account`
--

DROP TABLE IF EXISTS `user_account`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_account` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `full_name` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` varchar(30) NOT NULL,
  `username` varchar(50) NOT NULL,
  `address` varchar(255) DEFAULT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `email` varchar(120) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `reset_token` varchar(100) DEFAULT NULL,
  `reset_token_expiry` datetime(6) DEFAULT NULL,
  `role_id` bigint DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKcastjbvpeeus0r8lbpehiu0e4` (`username`),
  UNIQUE KEY `UKhl02wv5hym99ys465woijmfib` (`email`),
  UNIQUE KEY `UKd351ik85niu16dpd7mgfyd7q4` (`phone`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_account`
--

LOCK TABLES `user_account` WRITE;
/*!40000 ALTER TABLE `user_account` DISABLE KEYS */;
INSERT INTO `user_account` VALUES (1,1,'Ammu Admin','YkjOce5qq+AejP0fGrqYqA==:JhRnMvOJ09Z0tn/A1B7jaQe8ciO9w7AH1RdIaC4t4Mg=','ADMIN','admin','Salem Central Hub, Tamil Nadu','2026-12-17 12:47:36.073018','admin@ammuparcel.in','9000000001',NULL,NULL,1,'2026-12-17 12:47:36.073018'),(2,1,'Ravi','GAPgB4ZhemtxSlhAMWvU3A==:ic8EDJSYStr8LKx/HFyXpg1ZiVV6LGfcsOfQ4Sab1dM=','STAFF','staff','Ammapet Hub, Salem','2026-12-17 12:47:36.143538','staff.ravi@ammuparcel.in','9000000002',NULL,NULL,2,'2026-12-17 12:47:36.143538'),(3,1,'Suresh','tDDQpf9Ui79prJ91kpuO6w==:IbBUCWhg5LC3sd6GLAGa+H2VMA+87QpBw++GD2uuPA0=','STAFF','suresh','Shevapet Hub, Salem','2026-12-17 12:47:36.163109','staff.suresh@ammuparcel.in','9000000003',NULL,NULL,2,'2026-12-17 12:47:36.163109'),(4,1,'Arun Kumar','4g1TQlUaT8wv/TYvBhB6Fg==:xMO1UONuX+36pe9C7rYZTo0gI7APMR9+ZLsQXfViwqg=','CUSTOMER','customer','12, Gandhi Street, Ammapet, Salem','2026-12-17 12:47:36.306560','arun@ammuparcel.in','9876543210','719622','2026-12-17 13:18:10.201008',3,'2026-12-17 13:03:10.201008');
/*!40000 ALTER TABLE `user_account` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'parcel_db'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-18 10:52:53
