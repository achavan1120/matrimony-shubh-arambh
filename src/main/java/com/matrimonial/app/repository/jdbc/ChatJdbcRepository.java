package com.matrimonial.app.repository.jdbc;

import com.matrimonial.app.domain.port.out.ChatPersistencePort;
import com.matrimonial.app.dto.ChatRoomResponse;
import com.matrimonial.app.dto.ContactResponse;
import com.matrimonial.app.dto.MessageResponse;
import com.matrimonial.app.entity.MessageStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Repository
public class ChatJdbcRepository implements ChatPersistencePort {

    private final JdbcTemplate jdbcTemplate;
    private final NamedParameterJdbcTemplate namedJdbc;

    private static final RowMapper<ChatRoomResponse> CHAT_ROOM_MAPPER = (rs, rowNum) -> {
        ChatRoomResponse res = new ChatRoomResponse();
        res.setId(rs.getLong("id"));
        res.setName(rs.getString("name"));
        res.setParticipant1Id(rs.getLong("participant1id"));
        res.setParticipant2Id(rs.getLong("participant2id"));
        res.setBlocked(rs.getBoolean("is_blocked"));
        res.setBlockedByUserId(rs.getObject("blocked_by_user_id", Long.class));
        res.setReported(rs.getBoolean("is_reported"));
        res.setReportedByUserId(rs.getObject("reported_by_user_id", Long.class));
        res.setReportReason(rs.getString("report_reason"));
        return res;
    };

    private static final RowMapper<MessageResponse> MESSAGE_MAPPER = (rs, rowNum) -> {
        MessageResponse res = new MessageResponse();
        res.setId(rs.getLong("id"));
        res.setChatRoomId(rs.getLong("chat_room_id"));
        res.setSenderId(rs.getLong("sender_id"));
        res.setContent(rs.getString("content"));
        res.setSentAt(toLocalDateTime(rs.getTimestamp("sent_at")));
        String rawStatus = rs.getString("status");
        res.setStatus(rawStatus != null ? MessageStatus.valueOf(rawStatus) : MessageStatus.SENT);
        res.setDeliveredAt(toLocalDateTime(rs.getTimestamp("delivered_at")));
        res.setReadAt(toLocalDateTime(rs.getTimestamp("read_at")));
        res.setSenderLabel(rs.getString("sender_label"));
        res.setRead(rs.getBoolean("is_read"));
        return res;
    };

    private static final RowMapper<ContactResponse> CONTACT_MAPPER = (rs, rowNum) -> {
        String rawStatus = rs.getString("last_message_status");
        boolean roomBlocked = rs.getBoolean("is_blocked");
        boolean pairBlocked = rs.getLong("block_id") > 0;
        return ContactResponse.builder()
                .userId(rs.getLong("user_id"))
                .fullName(rs.getString("full_name"))
                .email(rs.getString("email"))
                .photoUrl(rs.getString("photo_url"))
                .online(false) // Enriched in service layer from PresenceService
                .chatRoomId(rs.getObject("chat_room_id", Long.class))
                .lastMessage(rs.getString("last_message"))
                .lastMessageSenderId(rs.getObject("last_message_sender_id", Long.class))
                .lastMessageAt(toLocalDateTime(rs.getTimestamp("last_message_at")))
                .lastMessageStatus(rawStatus != null ? MessageStatus.valueOf(rawStatus) : null)
                .unreadCount(rs.getLong("unread_count"))
                .blocked(roomBlocked || pairBlocked)
                .reported(rs.getBoolean("is_reported"))
                .connectionStatus(rs.getString("connection_status"))
                .build();
    };

    public ChatJdbcRepository(JdbcTemplate jdbcTemplate, NamedParameterJdbcTemplate namedJdbc) {
        this.jdbcTemplate = jdbcTemplate;
        this.namedJdbc = namedJdbc;
    }

    /**
     * Single-query contact discovery list (avoids N+1 queries) compatible with H2, MySQL 8, and PostgreSQL.
     * Scopes message aggregations to the current user's rooms via CTE instead of scanning the entire messages table.
     */
    public List<ContactResponse> findContactsForUser(Long currentUserId, boolean onlyAcceptedConnections) {
        List<String> genders = jdbcTemplate.query(
                "SELECT gender FROM user_profiles WHERE user_id = ?",
                (rs, rowNum) -> rs.getString("gender"),
                currentUserId);
        if (genders.isEmpty() || genders.get(0) == null || genders.get(0).isBlank()) {
            return List.of();
        }
        String normalizedCurrentGender = genders.get(0).trim().toLowerCase();
        String targetGender = switch (normalizedCurrentGender) {
            case "male" -> "female";
            case "female" -> "male";
            default -> null;
        };
        String genderPredicate = targetGender != null
                ? " AND LOWER(TRIM(up.gender)) = :targetGender "
                : " AND LOWER(TRIM(up.gender)) <> :currentGender ";

        String sql = """
                SELECT
                    u.id AS user_id,
                    COALESCE(up.full_name, u.email) AS full_name,
                    u.email AS email,
                    up.photo_url AS photo_url,
                    cr.id AS chat_room_id,
                    COALESCE(cr.is_blocked, FALSE) AS is_blocked,
                    COALESCE(cr.is_reported, FALSE) AS is_reported,
                    COALESCE(bu.id, 0) AS block_id,
                    m.content AS last_message,
                    m.sender_id AS last_message_sender_id,
                    m.sent_at AS last_message_at,
                    m.status AS last_message_status,
                    COALESCE(uc.unread_cnt, 0) AS unread_count,
                    req.status AS connection_status
                FROM users u
                LEFT JOIN user_profiles up ON up.user_id = u.id
                LEFT JOIN chat_rooms cr
                    ON (cr.participant1id = :uid AND cr.participant2id = u.id)
                    OR (cr.participant2id = :uid AND cr.participant1id = u.id)
                LEFT JOIN (
                    SELECT chat_room_id, MAX(id) AS last_msg_id
                    FROM messages
                    WHERE chat_room_id IN (
                        SELECT id FROM chat_rooms
                        WHERE participant1id = :uid OR participant2id = :uid
                    )
                    GROUP BY chat_room_id
                ) lm ON lm.chat_room_id = cr.id
                LEFT JOIN messages m ON m.id = lm.last_msg_id
                LEFT JOIN (
                    SELECT chat_room_id, COUNT(*) AS unread_cnt
                    FROM messages
                    WHERE sender_id <> :uid AND status <> 'READ'
                      AND chat_room_id IN (
                          SELECT id FROM chat_rooms
                          WHERE participant1id = :uid OR participant2id = :uid
                      )
                    GROUP BY chat_room_id
                ) uc ON uc.chat_room_id = cr.id
                LEFT JOIN connection_requests req
                    ON (req.sender_id = :uid AND req.receiver_id = u.id)
                    OR (req.receiver_id = :uid AND req.sender_id = u.id)
                LEFT JOIN blocked_users bu
                    ON (bu.blocker_id = :uid AND bu.blocked_id = u.id)
                    OR (bu.blocked_id = :uid AND bu.blocker_id = u.id)
                WHERE u.id <> :uid
                  AND u.enabled = TRUE
                  AND up.gender IS NOT NULL
                """
                + genderPredicate
                + (onlyAcceptedConnections ? " AND req.status = 'ACCEPTED' " : "")
                + """
                ORDER BY
                    CASE WHEN m.sent_at IS NULL THEN 1 ELSE 0 END ASC,
                    m.sent_at DESC,
                    COALESCE(up.full_name, u.email) ASC
                """;

        MapSqlParameterSource params = new MapSqlParameterSource("uid", currentUserId);
        params.addValue("currentGender", normalizedCurrentGender);
        if (targetGender != null) {
            params.addValue("targetGender", targetGender);
        }
        return namedJdbc.query(sql, params, CONTACT_MAPPER);
    }

    public Optional<ChatRoomResponse> findChatRoomById(Long roomId) {
        List<ChatRoomResponse> results = jdbcTemplate.query(
                "SELECT id, name, participant1id, participant2id, is_blocked, blocked_by_user_id, " +
                        "is_reported, reported_by_user_id, report_reason " +
                        "FROM chat_rooms WHERE id = ?",
                CHAT_ROOM_MAPPER,
                roomId
        );
        return results.stream().findFirst();
    }

    public Optional<ChatRoomResponse> findChatRoomBetween(Long userA, Long userB) {
        List<ChatRoomResponse> results = jdbcTemplate.query(
                "SELECT id, name, participant1id, participant2id, is_blocked, blocked_by_user_id, " +
                        "is_reported, reported_by_user_id, report_reason " +
                        "FROM chat_rooms " +
                        "WHERE (participant1id = ? AND participant2id = ?) " +
                        "OR (participant1id = ? AND participant2id = ?)",
                CHAT_ROOM_MAPPER,
                userA, userB, userB, userA
        );
        return results.stream().findFirst();
    }

    public List<ChatRoomResponse> findChatRoomsByUser(Long userId) {
        return jdbcTemplate.query(
                "SELECT id, name, participant1id, participant2id, is_blocked, blocked_by_user_id, " +
                        "is_reported, reported_by_user_id, report_reason " +
                        "FROM chat_rooms " +
                        "WHERE participant1id = ? OR participant2id = ? " +
                        "ORDER BY COALESCE(updated_at, created_at) DESC, id DESC",
                CHAT_ROOM_MAPPER,
                userId, userId
        );
    }

    public ChatRoomResponse createChatRoom(String name, Long participant1Id, Long participant2Id) {
        LocalDateTime now = LocalDateTime.now();
        String sql = "INSERT INTO chat_rooms " +
                "(name, participant1id, participant2id, is_blocked, is_reported, created_at, updated_at) " +
                "VALUES (?, ?, ?, FALSE, FALSE, ?, ?)";
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, name);
            ps.setLong(2, participant1Id);
            ps.setLong(3, participant2Id);
            ps.setTimestamp(4, Timestamp.valueOf(now));
            ps.setTimestamp(5, Timestamp.valueOf(now));
            return ps;
        }, keyHolder);

        Long id = extractId(keyHolder);
        ChatRoomResponse res = new ChatRoomResponse();
        res.setId(id);
        res.setName(name);
        res.setParticipant1Id(participant1Id);
        res.setParticipant2Id(participant2Id);
        res.setBlocked(false);
        res.setReported(false);
        return res;
    }

    public void updateRoomUpdatedAt(Long roomId, LocalDateTime updatedAt) {
        jdbcTemplate.update("UPDATE chat_rooms SET updated_at = ? WHERE id = ?",
                Timestamp.valueOf(updatedAt), roomId);
    }

    public void syncRoomBlockedByPair(Long userA, Long userB, boolean blocked, Long blockedByUserId) {
        jdbcTemplate.update(
                "UPDATE chat_rooms SET is_blocked = ?, blocked_by_user_id = ?, updated_at = ? " +
                        "WHERE (participant1id = ? AND participant2id = ?) " +
                        "OR (participant1id = ? AND participant2id = ?)",
                blocked,
                blocked ? blockedByUserId : null,
                Timestamp.valueOf(LocalDateTime.now()),
                userA, userB, userB, userA
        );
    }

    public int markRoomReported(Long roomId, Long reportedByUserId, String reason) {
        return jdbcTemplate.update(
                "UPDATE chat_rooms SET is_reported = TRUE, reported_by_user_id = ?, " +
                        "report_reason = ?, updated_at = ? WHERE id = ?",
                reportedByUserId,
                reason,
                Timestamp.valueOf(LocalDateTime.now()),
                roomId
        );
    }

    public boolean existsUserById(Long userId) {
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM users WHERE id = ?", Integer.class, userId);
        return count != null && count > 0;
    }

    public Optional<Long> findUserIdByEmail(String email) {
        List<Long> ids = jdbcTemplate.query(
                "SELECT id FROM users WHERE email = ?",
                (rs, rowNum) -> rs.getLong("id"),
                email
        );
        return ids.stream().findFirst();
    }

    public Optional<String> findEmailByUserId(Long userId) {
        List<String> emails = jdbcTemplate.query(
                "SELECT email FROM users WHERE id = ?",
                (rs, rowNum) -> rs.getString("email"),
                userId
        );
        return emails.stream().findFirst();
    }

    public boolean existsBlockedBetween(Long userA, Long userB) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM blocked_users " +
                        "WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)",
                Integer.class,
                userA, userB, userB, userA
        );
        return count != null && count > 0;
    }

    public boolean existsBlockByPairKey(String pairKey) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM blocked_users WHERE pair_key = ?",
                Integer.class,
                pairKey
        );
        return count != null && count > 0;
    }

    public void insertBlock(Long blockerId, Long blockedId, String pairKey) {
        jdbcTemplate.update(
                "INSERT INTO blocked_users (blocker_id, blocked_id, pair_key) VALUES (?, ?, ?)",
                blockerId, blockedId, pairKey
        );
    }

    public int deleteBlock(Long blockerId, Long blockedId) {
        return jdbcTemplate.update(
                "DELETE FROM blocked_users WHERE blocker_id = ? AND blocked_id = ?",
                blockerId, blockedId
        );
    }

    public MessageResponse saveMessage(Long chatRoomId, Long senderId, String content, MessageStatus status) {
        return saveMessage(chatRoomId, senderId, content, status, null);
    }

    public MessageResponse saveMessage(Long chatRoomId, Long senderId, String content, MessageStatus status, String senderLabel) {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime deliveredAt = (status == MessageStatus.DELIVERED || status == MessageStatus.READ) ? now : null;
        LocalDateTime readAt = (status == MessageStatus.READ) ? now : null;
        boolean isRead = status == MessageStatus.READ;

        String sql = "INSERT INTO messages " +
                "(chat_room_id, sender_id, content, sent_at, status, delivered_at, read_at, sender_label, is_read) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, chatRoomId);
            ps.setLong(2, senderId);
            ps.setString(3, content);
            ps.setTimestamp(4, Timestamp.valueOf(now));
            ps.setString(5, status.name());
            ps.setTimestamp(6, deliveredAt != null ? Timestamp.valueOf(deliveredAt) : null);
            ps.setTimestamp(7, readAt != null ? Timestamp.valueOf(readAt) : null);
            ps.setString(8, senderLabel);
            ps.setBoolean(9, isRead);
            return ps;
        }, keyHolder);

        updateRoomUpdatedAt(chatRoomId, now);

        MessageResponse res = new MessageResponse();
        res.setId(extractId(keyHolder));
        res.setChatRoomId(chatRoomId);
        res.setSenderId(senderId);
        res.setContent(content);
        res.setSentAt(now);
        res.setStatus(status);
        res.setDeliveredAt(deliveredAt);
        res.setReadAt(readAt);
        res.setSenderLabel(senderLabel);
        res.setRead(isRead);
        return res;
    }

    /**
     * Fetches chronological message history. If limit > 0, returns the latest `limit` messages
     * (optionally strictly older than `beforeId`) in ascending order for smooth infinite scroll.
     */
    public List<MessageResponse> findMessages(Long chatRoomId, Integer limit, Long beforeId) {
        if (limit == null || limit <= 0) {
            return jdbcTemplate.query(
                    "SELECT id, chat_room_id, sender_id, content, sent_at, status, delivered_at, read_at, sender_label, is_read " +
                            "FROM messages WHERE chat_room_id = ? ORDER BY sent_at ASC, id ASC",
                    MESSAGE_MAPPER,
                    chatRoomId
            );
        }

        int cappedLimit = Math.min(limit, 200);
        String sql = beforeId != null
                ? "SELECT * FROM (" +
                    "SELECT id, chat_room_id, sender_id, content, sent_at, status, delivered_at, read_at, sender_label, is_read " +
                    "FROM messages WHERE chat_room_id = ? AND id < ? " +
                    "ORDER BY sent_at DESC, id DESC LIMIT ?" +
                  ") sub ORDER BY sent_at ASC, id ASC"
                : "SELECT * FROM (" +
                    "SELECT id, chat_room_id, sender_id, content, sent_at, status, delivered_at, read_at, sender_label, is_read " +
                    "FROM messages WHERE chat_room_id = ? " +
                    "ORDER BY sent_at DESC, id DESC LIMIT ?" +
                  ") sub ORDER BY sent_at ASC, id ASC";

        return beforeId != null
                ? jdbcTemplate.query(sql, MESSAGE_MAPPER, chatRoomId, beforeId, cappedLimit)
                : jdbcTemplate.query(sql, MESSAGE_MAPPER, chatRoomId, cappedLimit);
    }

    public int markAsDelivered(Long chatRoomId, Long recipientId, LocalDateTime deliveredAt) {
        return jdbcTemplate.update(
                "UPDATE messages SET status = 'DELIVERED', delivered_at = ? " +
                        "WHERE chat_room_id = ? AND sender_id <> ? AND status = 'SENT'",
                Timestamp.valueOf(deliveredAt),
                chatRoomId,
                recipientId
        );
    }

    public int markAsRead(Long chatRoomId, Long recipientId, LocalDateTime readAt) {
        return jdbcTemplate.update(
                "UPDATE messages " +
                        "SET status = 'READ', is_read = TRUE, " +
                        "delivered_at = COALESCE(delivered_at, ?), read_at = ? " +
                        "WHERE chat_room_id = ? AND sender_id <> ? AND status <> 'READ'",
                Timestamp.valueOf(readAt),
                Timestamp.valueOf(readAt),
                chatRoomId,
                recipientId
        );
    }

    public List<String> findParticipantEmails(Long chatRoomId) {
        return jdbcTemplate.query(
                "SELECT DISTINCT u.email FROM users u " +
                        "JOIN chat_rooms cr ON u.id = cr.participant1id OR u.id = cr.participant2id " +
                        "WHERE cr.id = ?",
                (rs, rowNum) -> rs.getString("email"),
                chatRoomId
        );
    }

    private static LocalDateTime toLocalDateTime(Timestamp ts) {
        return ts != null ? ts.toLocalDateTime() : null;
    }

    private static Long extractId(KeyHolder keyHolder) {
        Map<String, Object> keys = keyHolder.getKeys();
        if (keys != null) {
            for (String candidate : new String[]{"id", "ID"}) {
                Object val = keys.get(candidate);
                if (val instanceof Number n) {
                    return n.longValue();
                }
            }
        }
        Number key = keyHolder.getKey();
        if (key != null) {
            return key.longValue();
        }
        throw new IllegalStateException("Failed to retrieve generated key from database");
    }
}


