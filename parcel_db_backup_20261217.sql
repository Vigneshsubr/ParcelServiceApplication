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
  `payment_mode` enum('CASH','UPI') DEFAULT NULL,
  `payment_type` enum('ACCOUNT','PAID','TOPAY') NOT NULL,
  `photo_url` varchar(255) DEFAULT NULL,
  `receiver_addr` varchar(200) NOT NULL,
  `sender_mobile` varchar(20) DEFAULT NULL,
  `shop_name` varchar(100) NOT NULL,
  `status` enum('BOOKED','DELIVERED','OUT','RETURNED') NOT NULL,
  `delivery_shop` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`parcel_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `parcel`
--

LOCK TABLES `parcel` WRITE;
/*!40000 ALTER TABLE `parcel` DISABLE KEYS */;
INSERT INTO `parcel` VALUES ('P001',150.00,'Ammapet','2026-12-14 00:00:00',1,'Shop','2026-12-14','Ravi','CASH','TOPAY',NULL,'12, Gandhi Street','9876543210','Sri Murugan Textiles','DELIVERED',NULL),('P002',100.00,'Shevapet','2026-12-14 00:00:00',2,'Mani','2026-12-14','Suresh','UPI','PAID',NULL,'45, Car Street','9876543211','Kumar Stores','DELIVERED',NULL),('P003',200.00,'Hasthampatti','2026-12-14 00:00:00',1,'Shop','2026-12-15','Ravi',NULL,'ACCOUNT',NULL,'7, Nehru Nagar','9876543212','Lakshmi Traders','DELIVERED',NULL),('P004',180.00,'Suramangalam','2026-12-15 00:00:00',3,'Selvam','2026-12-15','Suresh','UPI','TOPAY',NULL,'3/21, Main Road','9876543213','Anbu Electricals','DELIVERED',NULL),('P005',120.00,'Gugai','2026-12-15 00:00:00',1,'Shop','2026-12-15','Ravi','CASH','PAID',NULL,'88, Bazaar Street','9876543210','Sri Murugan Textiles','DELIVERED',NULL),('P006',250.00,'Fairlands','2026-12-15 00:00:00',2,'Shop',NULL,'Suresh',NULL,'TOPAY',NULL,'19, Anna Nagar','9876543211','Kumar Stores','RETURNED',NULL),('P007',300.00,'Ammapet','2026-12-16 00:00:00',1,'Mani','2026-12-16','Karthik',NULL,'ACCOUNT',NULL,'5, Temple Street','9876543214','Velan Hardware','DELIVERED',NULL),('P008',140.00,'Hasthampatti','2026-12-16 00:00:00',2,'Shop','2026-12-16','Suresh','CASH','TOPAY',NULL,'62, Lake View Road','9876543212','Lakshmi Traders','DELIVERED',NULL),('P009',90.00,'Shevapet','2026-12-16 00:00:00',1,'Selvam','2026-12-16','Karthik','CASH','PAID',NULL,'27, School Street','9876543213','Anbu Electricals','DELIVERED',NULL),('P010',220.00,'Gugai','2026-12-16 00:00:00',4,'Shop',NULL,'Karthik',NULL,'TOPAY',NULL,'14, Market Road','9876543214','Velan Hardware','BOOKED',NULL),('P011',175.00,'Ammapet','2026-12-16 00:00:00',2,'Kumar',NULL,'Ravi',NULL,'TOPAY','/uploads/P011_1797402708351.png','1, Main St','9876500000','Test Shop','RETURNED',NULL),('P012',50.00,'Mannarpalayam','2026-12-16 00:00:00',4,'Shop',NULL,'Suresh',NULL,'TOPAY','/uploads/P012_51d878e7.jpeg','Kadyampatti','9944114978','Velan Stores','BOOKED',NULL),('P013',123.00,'Hasthampatti','2026-12-16 00:00:00',1,'Shop',NULL,'Suresh','CASH','PAID',NULL,'7, Nehru Nagar, Hasthampatti','9876543213','Anbu Electricals','BOOKED','Lakshmi Traders'),('P014',275.50,'Ammapet','2026-12-16 12:33:54',2,'Shop',NULL,NULL,NULL,'TOPAY',NULL,'12, Main Road','9876543210','ஸ்ரீ முருகன் Textiles','BOOKED','லட்சுமி Store'),('P015',275.50,'Ammapet','2026-12-16 16:35:35',2,'Shop',NULL,NULL,NULL,'TOPAY',NULL,'12, Main Road','9876543210','ஸ்ரீ முருகன் Textiles','BOOKED','லட்சுமி Store'),('P016',40.00,'Ammapet','2026-12-16 16:42:51',1,'Shop',NULL,NULL,NULL,'TOPAY',NULL,'12, Bazaar Main Road, Ammapet','9876543212','Lakshmi Traders','BOOKED','Sri Murugan Textiles'),('P017',100.00,'Omalur','2026-12-16 18:37:47',4,'Shop',NULL,'Suresh',NULL,'TOPAY',NULL,'12, Main Road','9876543213','Anbu Electricals','BOOKED','ஸ்ரீ முருகன் Textiles');
/*!40000 ALTER TABLE `parcel` ENABLE KEYS */;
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
) ENGINE=InnoDB AUTO_INCREMENT=30 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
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
) ENGINE=InnoDB AUTO_INCREMENT=34 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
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
) ENGINE=InnoDB AUTO_INCREMENT=155 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shop`
--

LOCK TABLES `shop` WRITE;
/*!40000 ALTER TABLE `shop` DISABLE KEYS */;
INSERT INTO `shop` VALUES (1,'12, Bazaar Main Road, Ammapet','Ammapet','Sri Murugan Textiles','9876543210',1,'BOTH'),(2,'45, Car Street, Shevapet','Shevapet','Kumar Stores','9876543211',1,'BOTH'),(3,'7, Nehru Nagar, Hasthampatti','Hasthampatti','Lakshmi Traders','9876543212',1,'BOTH'),(4,'3/21, Main Road, Suramangalam','Suramangalam','Anbu Electricals','9876543213',1,'BOTH'),(5,'14, Market Road, Gugai','Gugai','Velan Hardware','9876543214',1,'BOTH'),(6,'1, Main St','Ammapet','Test Shop','9876500000',1,'BOTH'),(7,'Kadyampatti','Mannarpalayam','Velan Stores','9944114978',1,'BOTH'),(136,'12, Main Road','Ammapet','ஸ்ரீ முருகன் Textiles','9876543210',1,'BOTH');
/*!40000 ALTER TABLE `shop` ENABLE KEYS */;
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
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKcastjbvpeeus0r8lbpehiu0e4` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_account`
--

LOCK TABLES `user_account` WRITE;
/*!40000 ALTER TABLE `user_account` DISABLE KEYS */;
INSERT INTO `user_account` VALUES (1,1,'Ammu Admin','YkjOce5qq+AejP0fGrqYqA==:JhRnMvOJ09Z0tn/A1B7jaQe8ciO9w7AH1RdIaC4t4Mg=','ADMIN','admin'),(2,1,'Delivery Staff','GAPgB4ZhemtxSlhAMWvU3A==:ic8EDJSYStr8LKx/HFyXpg1ZiVV6LGfcsOfQ4Sab1dM=','STAFF','staff');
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

-- Dump completed on 2026-12-17 12:43:36
