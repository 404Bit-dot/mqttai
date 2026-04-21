-- data_records 表
CREATE TABLE IF NOT EXISTS data_records (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    source_id VARCHAR(255) NOT NULL,
    data_type VARCHAR(255) NOT NULL,
    value DOUBLE NOT NULL,
    unit VARCHAR(50),
    tags VARCHAR(255),
    raw_data TEXT,
    `timestamp` DATETIME NOT NULL,
    created_at DATETIME,
    INDEX idx_data_type (`data_type`),
    INDEX idx_source_id (`source_id`),
    INDEX idx_timestamp (`timestamp`),
    INDEX idx_type_time (`data_type`, `timestamp`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
