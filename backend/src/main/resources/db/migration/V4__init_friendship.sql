CREATE TABLE friendship (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    deleted_at DATETIME(6) NULL,
    updated_at DATETIME(6) NULL,
    member_id BIGINT NOT NULL,
    friend_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_friendship_member_id_friend_id (member_id, friend_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
