package com.matrimonial.app.repository.jdbc;

import com.matrimonial.app.domain.port.out.ConnectionPersistencePort;
import com.matrimonial.app.dto.ConnectionRequestResponse;
import com.matrimonial.app.entity.ConnectionRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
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
public class ConnectionJdbcRepository implements ConnectionPersistencePort {

    private final JdbcTemplate jdbcTemplate;

    private static final RowMapper<ConnectionRequestResponse> ROW_MAPPER = (rs, rowNum) ->
            ConnectionRequestResponse.builder()
                    .id(rs.getLong("id"))
                    .senderId(rs.getLong("sender_id"))
                    .receiverId(rs.getLong("receiver_id"))
                    .status(ConnectionRequest.Status.valueOf(rs.getString("status")))
                    .createdAt(toLocalDateTime(rs.getTimestamp("created_at")))
                    .updatedAt(toLocalDateTime(rs.getTimestamp("updated_at")))
                    .build();

    public ConnectionJdbcRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public static String pairKey(Long userA, Long userB) {
        return userA < userB ? userA + "-" + userB : userB + "-" + userA;
    }

    public boolean isConnected(Long userA, Long userB) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM connection_requests WHERE pair_key = ? AND status = 'ACCEPTED'",
                Integer.class,
                pairKey(userA, userB)
        );
        return count != null && count > 0;
    }

    public Optional<ConnectionRequestResponse> findById(Long requestId) {
        List<ConnectionRequestResponse> list = jdbcTemplate.query(
                "SELECT id, sender_id, receiver_id, status, created_at, updated_at " +
                        "FROM connection_requests WHERE id = ?",
                ROW_MAPPER,
                requestId
        );
        return list.stream().findFirst();
    }

    public Optional<ConnectionRequestResponse> findBetween(Long userA, Long userB) {
        List<ConnectionRequestResponse> list = jdbcTemplate.query(
                "SELECT id, sender_id, receiver_id, status, created_at, updated_at " +
                        "FROM connection_requests WHERE pair_key = ?",
                ROW_MAPPER,
                pairKey(userA, userB)
        );
        return list.stream().findFirst();
    }

    public List<ConnectionRequestResponse> findForUser(Long userId) {
        return jdbcTemplate.query(
                "SELECT id, sender_id, receiver_id, status, created_at, updated_at " +
                        "FROM connection_requests WHERE sender_id = ? OR receiver_id = ? " +
                        "ORDER BY updated_at DESC, id DESC",
                ROW_MAPPER,
                userId, userId
        );
    }

    public ConnectionRequestResponse create(Long senderId, Long receiverId) {
        LocalDateTime now = LocalDateTime.now();
        String key = pairKey(senderId, receiverId);
        String sql = "INSERT INTO connection_requests " +
                "(sender_id, receiver_id, pair_key, status, created_at, updated_at) " +
                "VALUES (?, ?, ?, 'PENDING', ?, ?)";
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, senderId);
            ps.setLong(2, receiverId);
            ps.setString(3, key);
            ps.setTimestamp(4, Timestamp.valueOf(now));
            ps.setTimestamp(5, Timestamp.valueOf(now));
            return ps;
        }, keyHolder);

        return ConnectionRequestResponse.builder()
                .id(extractId(keyHolder))
                .senderId(senderId)
                .receiverId(receiverId)
                .status(ConnectionRequest.Status.PENDING)
                .createdAt(now)
                .updatedAt(now)
                .build();
    }

    public void updateStatus(Long requestId, ConnectionRequest.Status status) {
        jdbcTemplate.update(
                "UPDATE connection_requests SET status = ?, updated_at = ? WHERE id = ?",
                status.name(),
                Timestamp.valueOf(LocalDateTime.now()),
                requestId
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
