package com.matrimonial.app.cucumber.support;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class TestDatabase {

    private final JdbcTemplate jdbcTemplate;

    public TestDatabase(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public void clean() {
        jdbcTemplate.execute("DELETE FROM consent_logs");
        jdbcTemplate.execute("DELETE FROM success_stories");
        jdbcTemplate.execute("DELETE FROM contact_view_logs");
        jdbcTemplate.execute("DELETE FROM co_manager_links");
        jdbcTemplate.execute("DELETE FROM subscription_orders");
        jdbcTemplate.execute("DELETE FROM help_tickets");
        jdbcTemplate.execute("DELETE FROM notification_preferences");
        jdbcTemplate.execute("DELETE FROM verification_submissions");
        jdbcTemplate.execute("DELETE FROM photo_access_requests");
        jdbcTemplate.execute("DELETE FROM saved_searches");
        jdbcTemplate.execute("DELETE FROM hidden_profiles");
        jdbcTemplate.execute("DELETE FROM profile_views");
        jdbcTemplate.execute("DELETE FROM shortlists");
        jdbcTemplate.execute("DELETE FROM profile_photos");
        jdbcTemplate.execute("DELETE FROM otp_codes");
        jdbcTemplate.execute("DELETE FROM partner_preferences");
        jdbcTemplate.execute("DELETE FROM connection_requests");
        jdbcTemplate.execute("DELETE FROM blocked_users");
        jdbcTemplate.execute("DELETE FROM messages");
        jdbcTemplate.execute("DELETE FROM chat_rooms");
        jdbcTemplate.execute("DELETE FROM user_profiles");
        jdbcTemplate.execute("DELETE FROM users");
    }

    public int countMessages(Long chatRoomId) {
        return jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM messages WHERE chat_room_id = ?",
                Integer.class, chatRoomId);
    }

    public int countMessagesWithContent(Long chatRoomId, String content) {
        return jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM messages WHERE chat_room_id = ? AND content = ?",
                Integer.class, chatRoomId, content);
    }

    public boolean existsChatRoomBetween(Long firstUserId, Long secondUserId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM chat_rooms " +
                        "WHERE (participant1id = ? AND participant2id = ?) " +
                        "OR (participant1id = ? AND participant2id = ?)",
                Integer.class, firstUserId, secondUserId, secondUserId, firstUserId);
        return count != null && count > 0;
    }

    public boolean existsBlocked(Long blockerId, Long blockedId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM blocked_users WHERE blocker_id = ? AND blocked_id = ?",
                Integer.class, blockerId, blockedId);
        return count != null && count > 0;
    }

    public boolean existsBlockedRelationship(Long firstUserId, Long secondUserId) {
        return existsBlocked(firstUserId, secondUserId) || existsBlocked(secondUserId, firstUserId);
    }

    public boolean profileExists(Long userId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM user_profiles WHERE user_id = ?",
                Integer.class, userId);
        return count != null && count > 0;
    }
}