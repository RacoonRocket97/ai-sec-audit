-- Runs once, when the MySQL volume is created for the first time.
-- aisec_dev is created by MYSQL_DATABASE; here we add the test database.
-- NOTE: the user name must match MYSQL_USER in the root .env (default: aisec).
CREATE DATABASE IF NOT EXISTS aisec_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER DATABASE aisec_dev CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON aisec_test.* TO 'aisec'@'%';
FLUSH PRIVILEGES;
