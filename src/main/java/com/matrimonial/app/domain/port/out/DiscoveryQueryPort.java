package com.matrimonial.app.domain.port.out;

import java.util.List;
import java.util.Map;

/**
 * Outbound Port (Driven Port) for read-side discovery and activity queries.
 */
public interface DiscoveryQueryPort {
    List<Map<String, Object>> findReceivedInterests(Long userId);
    List<Map<String, Object>> findAcceptedInterests(Long userId);
    List<Map<String, Object>> findSentInterests(Long userId);
    List<Map<String, Object>> findShortlisted(Long userId);
    List<Map<String, Object>> findVisitors(Long userId);
    List<Map<String, Object>> findBlockedUsers(Long userId);
    List<Map<String, Object>> findReportedRoomsByUser(Long userId);
    void recordView(Long viewerId, Long viewedId);
}
