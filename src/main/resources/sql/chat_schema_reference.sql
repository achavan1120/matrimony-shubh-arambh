-- =====================================================================
-- Production Reference Schema for 1-to-1 Matrimony Chat
-- Compatible with MySQL 8+ (replace BIGINT AUTO_INCREMENT with BIGSERIAL
-- and BOOLEAN defaults as needed for PostgreSQL 14+)
-- =====================================================================

-- Existing tables extended with moderation flags and read receipts:

CREATE TABLE IF NOT EXISTS chat_rooms (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    name                VARCHAR(255) NOT NULL,
    participant1id      BIGINT NOT NULL,
    participant2id      BIGINT NOT NULL,
    is_blocked          BOOLEAN NOT NULL DEFAULT FALSE,
    blocked_by_user_id  BIGINT NULL,
    is_reported         BOOLEAN NOT NULL DEFAULT FALSE,
    reported_by_user_id BIGINT NULL,
    report_reason       VARCHAR(500) NULL,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_chat_rooms_p1 (participant1id),
    INDEX idx_chat_rooms_p2 (participant2id)
);

CREATE TABLE IF NOT EXISTS messages (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    chat_room_id BIGINT NOT NULL,
    sender_id    BIGINT NOT NULL,
    content      VARCHAR(4000) NOT NULL,
    sent_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status       VARCHAR(16) NOT NULL DEFAULT 'SENT', -- SENT | DELIVERED | READ
    delivered_at TIMESTAMP NULL,
    read_at      TIMESTAMP NULL,
    sender_label VARCHAR(60) NULL,
    is_read      BOOLEAN NOT NULL DEFAULT FALSE,
    INDEX idx_messages_room_sent_at (chat_room_id, sent_at),
    INDEX idx_messages_room_sender_status (chat_room_id, sender_id, status),
    CONSTRAINT fk_messages_room FOREIGN KEY (chat_room_id) REFERENCES chat_rooms(id)
);

CREATE TABLE IF NOT EXISTS connection_requests (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    sender_id   BIGINT NOT NULL,
    receiver_id BIGINT NOT NULL,
    pair_key    VARCHAR(64) NOT NULL UNIQUE,
    status      VARCHAR(16) NOT NULL DEFAULT 'PENDING', -- PENDING | ACCEPTED | REJECTED
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_conn_sender (sender_id),
    INDEX idx_conn_receiver (receiver_id),
    INDEX idx_conn_status (status)
);

CREATE TABLE IF NOT EXISTS blocked_users (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    blocker_id BIGINT NOT NULL,
    blocked_id BIGINT NOT NULL,
    pair_key   VARCHAR(255) NOT NULL UNIQUE
);

-- PostgreSQL notes:
--   1. Replace `BIGINT AUTO_INCREMENT PRIMARY KEY` with `BIGSERIAL PRIMARY KEY`.
--   2. Move `INDEX ...` definitions to separate `CREATE INDEX ... ON table(cols);` statements.
