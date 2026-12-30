package com.matrimonial.app.repository.jdbc;

import com.matrimonial.app.domain.port.out.DiscoveryQueryPort;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Repository
public class ActivityJdbcRepository implements DiscoveryQueryPort {

    private final NamedParameterJdbcTemplate namedJdbc;

    public ActivityJdbcRepository(NamedParameterJdbcTemplate namedJdbc) {
        this.namedJdbc = namedJdbc;
    }

    public List<Map<String, Object>> findReceivedInterests(Long userId) {
        String sql = """
                SELECT cr.id AS request_id, cr.sender_id AS user_id, cr.status, cr.created_at, cr.updated_at,
                       COALESCE(up.full_name, u.email) AS full_name, up.age, up.city, up.occupation, up.photo_url,
                       COALESCE(u.profile_created_for, 'SELF') AS profile_created_for
                FROM connection_requests cr
                JOIN users u ON u.id = cr.sender_id
                LEFT JOIN user_profiles up ON up.user_id = u.id
                WHERE cr.receiver_id = :uid AND cr.status = 'PENDING'
                ORDER BY cr.created_at DESC
                """;
        return namedJdbc.queryForList(sql, new MapSqlParameterSource("uid", userId));
    }

    public List<Map<String, Object>> findAcceptedInterests(Long userId) {
        String sql = """
                SELECT cr.id AS request_id,
                       CASE WHEN cr.sender_id = :uid THEN cr.receiver_id ELSE cr.sender_id END AS user_id,
                       cr.status, cr.updated_at,
                       COALESCE(up.full_name, u.email) AS full_name, up.age, up.city, up.occupation, up.photo_url,
                       COALESCE(u.profile_created_for, 'SELF') AS profile_created_for,
                       room.id AS chat_room_id
                FROM connection_requests cr
                JOIN users u ON u.id = CASE WHEN cr.sender_id = :uid THEN cr.receiver_id ELSE cr.sender_id END
                LEFT JOIN user_profiles up ON up.user_id = u.id
                LEFT JOIN chat_rooms room
                    ON (room.participant1id = :uid AND room.participant2id = u.id)
                    OR (room.participant2id = :uid AND room.participant1id = u.id)
                WHERE (cr.sender_id = :uid OR cr.receiver_id = :uid) AND cr.status = 'ACCEPTED'
                ORDER BY cr.updated_at DESC
                """;
        return namedJdbc.queryForList(sql, new MapSqlParameterSource("uid", userId));
    }

    public List<Map<String, Object>> findSentInterests(Long userId) {
        String sql = """
                SELECT cr.id AS request_id, cr.receiver_id AS user_id, cr.status, cr.created_at, cr.updated_at,
                       COALESCE(up.full_name, u.email) AS full_name, up.age, up.city, up.occupation, up.photo_url,
                       CASE WHEN pv.id IS NOT NULL THEN TRUE ELSE FALSE END AS viewed
                FROM connection_requests cr
                JOIN users u ON u.id = cr.receiver_id
                LEFT JOIN user_profiles up ON up.user_id = u.id
                LEFT JOIN (
                    SELECT viewer_user_id, viewed_user_id, MAX(id) AS id
                    FROM profile_views
                    GROUP BY viewer_user_id, viewed_user_id
                ) pv ON pv.viewer_user_id = cr.receiver_id AND pv.viewed_user_id = :uid
                WHERE cr.sender_id = :uid
                ORDER BY cr.updated_at DESC
                """;
        return namedJdbc.queryForList(sql, new MapSqlParameterSource("uid", userId));
    }

    public List<Map<String, Object>> findShortlisted(Long userId) {
        String sql = """
                SELECT s.id AS shortlist_id, s.target_user_id AS user_id, s.private_note, s.created_at,
                       COALESCE(up.full_name, u.email) AS full_name, up.age, up.city, up.occupation, up.photo_url
                FROM shortlists s
                JOIN users u ON u.id = s.target_user_id
                LEFT JOIN user_profiles up ON up.user_id = u.id
                WHERE s.user_id = :uid
                ORDER BY s.created_at DESC
                """;
        return namedJdbc.queryForList(sql, new MapSqlParameterSource("uid", userId));
    }

    public List<Map<String, Object>> findVisitors(Long userId) {
        String sql = """
                SELECT pv.viewer_user_id AS user_id, MAX(pv.viewed_at) AS viewed_at,
                       COALESCE(up.full_name, u.email) AS full_name, up.age, up.city, up.occupation, up.photo_url
                FROM profile_views pv
                JOIN users u ON u.id = pv.viewer_user_id
                LEFT JOIN user_profiles up ON up.user_id = u.id
                WHERE pv.viewed_user_id = :uid
                GROUP BY pv.viewer_user_id, up.full_name, u.email, up.age, up.city, up.occupation, up.photo_url
                ORDER BY MAX(pv.viewed_at) DESC
                """;
        return namedJdbc.queryForList(sql, new MapSqlParameterSource("uid", userId));
    }

    public List<Map<String, Object>> findBlockedUsers(Long userId) {
        String sql = """
                SELECT b.blocked_id AS user_id, COALESCE(up.full_name, u.email) AS full_name, up.city, up.photo_url
                FROM blocked_users b
                JOIN users u ON u.id = b.blocked_id
                LEFT JOIN user_profiles up ON up.user_id = u.id
                WHERE b.blocker_id = :uid
                ORDER BY b.id DESC
                """;
        return namedJdbc.queryForList(sql, new MapSqlParameterSource("uid", userId));
    }

    public List<Map<String, Object>> findReportedRoomsByUser(Long userId) {
        String sql = """
                SELECT id AS chat_room_id, report_reason, is_reported, updated_at,
                       CASE WHEN participant1id = :uid THEN participant2id ELSE participant1id END AS reported_user_id
                FROM chat_rooms
                WHERE reported_by_user_id = :uid AND is_reported = TRUE
                ORDER BY updated_at DESC
                """;
        return namedJdbc.queryForList(sql, new MapSqlParameterSource("uid", userId));
    }

    public void recordView(Long viewerId, Long viewedId) {
        if (viewerId.equals(viewedId)) return;
        String sql = "INSERT INTO profile_views (viewer_user_id, viewed_user_id, viewed_at) VALUES (:viewer, :viewed, :at)";
        namedJdbc.update(sql, new MapSqlParameterSource()
                .addValue("viewer", viewerId)
                .addValue("viewed", viewedId)
                .addValue("at", Timestamp.valueOf(LocalDateTime.now())));
    }
}
