CREATE TABLE attendance (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    deleted_at DATETIME(6) NULL,
    updated_at DATETIME(6) NULL,
    member_id BIGINT NOT NULL,
    attended_date DATE NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_attendance_member_id_attended_date (member_id, attended_date)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
