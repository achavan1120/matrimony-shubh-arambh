package com.matrimonial.app.repository.jdbc;

import com.matrimonial.app.entity.UserProfile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Repository
public class DiscoveryJdbcRepository {

    private final JdbcTemplate jdbcTemplate;
    private final NamedParameterJdbcTemplate namedJdbc;

    public DiscoveryJdbcRepository(JdbcTemplate jdbcTemplate, NamedParameterJdbcTemplate namedJdbc) {
        this.jdbcTemplate = jdbcTemplate;
        this.namedJdbc = namedJdbc;
    }

    public record CandidateRow(
            Long userId,
            String email,
            String fullName,
            boolean displayInitialsOnly,
            Integer age,
            String gender,
            Integer heightCm,
            String maritalStatus,
            String motherTongue,
            String religion,
            String caste,
            boolean casteNoBar,
            String education,
            String occupation,
            Long annualIncomeInr,
            String annualIncomeLabel,
            String city,
            String state,
            String country,
            String diet,
            String smoking,
            String drinking,
            String photoUrl,
            String photoPrivacy,
            String profileCreatedFor,
            String subscriptionTier,
            boolean idVerified,
            boolean selfieVerified,
            boolean careerVerified,
            LocalDateTime createdAt,
            LocalDateTime lastActiveAt,
            boolean shortlisted,
            String connectionStatus,
            Long connectionRequestId,
            boolean photoApproved,
            boolean blocked
    ) {}

    public List<CandidateRow> searchCandidates(Long currentUserId, Map<String, Object> filters, int page, int size) {
        List<String> genders = jdbcTemplate.query(
                "SELECT COALESCE(up.gender, u.gender) AS gender FROM users u " +
                        "LEFT JOIN user_profiles up ON up.user_id = u.id WHERE u.id = ?",
                (rs, rowNum) -> rs.getString("gender"),
                currentUserId);
        String currentGender = genders.isEmpty() ? null : genders.get(0);
        String normalizedCurrentGender = (currentGender == null || currentGender.isBlank())
                ? null
                : currentGender.trim().toLowerCase();
        String targetGender = normalizedCurrentGender == null ? null : switch (normalizedCurrentGender) {
            case "male" -> "female";
            case "female" -> "male";
            default -> null;
        };
        int cappedSize = Math.min(Math.max(size, 1), 50);
        int offset = Math.max(page, 0) * cappedSize;

        MapSqlParameterSource params = new MapSqlParameterSource("uid", currentUserId);
        if (normalizedCurrentGender != null) {
            params.addValue("currentGender", normalizedCurrentGender);
        }
        if (targetGender != null) {
            params.addValue("targetGender", targetGender);
        }
        StringBuilder sql = new StringBuilder("""
                SELECT
                    u.id AS user_id,
                    u.email AS email,
                    up.full_name AS full_name,
                    COALESCE(up.display_initials_only, FALSE) AS display_initials_only,
                    up.age AS age,
                    up.gender AS gender,
                    up.height_cm AS height_cm,
                    up.marital_status AS marital_status,
                    up.mother_tongue AS mother_tongue,
                    up.religion AS religion,
                    up.caste AS caste,
                    COALESCE(up.caste_no_bar, FALSE) AS caste_no_bar,
                    up.education AS education,
                    up.occupation AS occupation,
                    up.annual_income_inr AS annual_income_inr,
                    up.annual_income_label AS annual_income_label,
                    up.city AS city,
                    up.state AS state,
                    up.country AS country,
                    up.diet AS diet,
                    up.smoking AS smoking,
                    up.drinking AS drinking,
                    up.photo_url AS photo_url,
                    COALESCE(up.photo_privacy, 'PUBLIC') AS photo_privacy,
                    COALESCE(u.profile_created_for, 'SELF') AS profile_created_for,
                    COALESCE(u.subscription_tier, 'FREE') AS subscription_tier,
                    COALESCE(u.id_verified, FALSE) AS id_verified,
                    COALESCE(u.selfie_verified, FALSE) AS selfie_verified,
                    COALESCE(u.career_verified, FALSE) AS career_verified,
                    u.created_at AS created_at,
                    u.last_active_at AS last_active_at,
                    CASE WHEN sl.id IS NOT NULL THEN TRUE ELSE FALSE END AS shortlisted,
                    cr.status AS connection_status,
                    cr.id AS connection_request_id,
                    CASE WHEN par.status = 'APPROVED' THEN TRUE ELSE FALSE END AS photo_approved,
                    CASE WHEN bu.id IS NOT NULL THEN TRUE ELSE FALSE END AS is_blocked
                FROM users u
                INNER JOIN user_profiles up ON up.user_id = u.id
                LEFT JOIN shortlists sl ON sl.user_id = :uid AND sl.target_user_id = u.id
                LEFT JOIN hidden_profiles hp ON hp.user_id = :uid AND hp.hidden_user_id = u.id
                LEFT JOIN connection_requests cr
                    ON (cr.sender_id = :uid AND cr.receiver_id = u.id)
                    OR (cr.receiver_id = :uid AND cr.sender_id = u.id)
                LEFT JOIN photo_access_requests par
                    ON par.requester_id = :uid AND par.owner_id = u.id
                LEFT JOIN blocked_users bu
                    ON (bu.blocker_id = :uid AND bu.blocked_id = u.id)
                    OR (bu.blocked_id = :uid AND bu.blocker_id = u.id)
                WHERE u.id <> :uid
                  AND u.enabled = TRUE
                  AND COALESCE(u.account_status, 'ACTIVE') = 'ACTIVE'
                  AND up.gender IS NOT NULL
                  AND hp.id IS NULL
                  AND bu.id IS NULL
                """);
        if (targetGender != null) {
            sql.append(" AND LOWER(TRIM(up.gender)) = :targetGender ");
        } else if (normalizedCurrentGender != null) {
            sql.append(" AND LOWER(TRIM(up.gender)) <> :currentGender ");
        }

        String kw = filters.get("keyword") != null ? String.valueOf(filters.get("keyword")).trim() : "";
        if (!kw.isBlank()) {
            try {
                long exactUserId = Long.parseLong(kw);
                sql.append(" AND (LOWER(up.full_name) LIKE :keyword OR LOWER(COALESCE(up.occupation,'')) LIKE :keyword OR LOWER(COALESCE(up.city,'')) LIKE :keyword OR u.id = :exactId) ");
                params.addValue("keyword", "%" + kw.toLowerCase() + "%");
                params.addValue("exactId", exactUserId);
            } catch (NumberFormatException ignored) {
                sql.append(" AND (LOWER(up.full_name) LIKE :keyword OR LOWER(COALESCE(up.occupation,'')) LIKE :keyword OR LOWER(COALESCE(up.city,'')) LIKE :keyword) ");
                params.addValue("keyword", "%" + kw.toLowerCase() + "%");
            }
        }
        appendEqIgnoreCase(sql, params, "gender", filters.get("gender"), "up.gender");
        appendRange(sql, params, "minAge", filters.get("minAge"), "up.age >= :minAge");
        appendRange(sql, params, "maxAge", filters.get("maxAge"), "up.age <= :maxAge");
        appendRange(sql, params, "minHeight", filters.get("minHeight"), "up.height_cm >= :minHeight");
        appendRange(sql, params, "maxHeight", filters.get("maxHeight"), "up.height_cm <= :maxHeight");
        appendEqIgnoreCase(sql, params, "religion", filters.get("religion"), "up.religion");
        appendEqIgnoreCase(sql, params, "caste", filters.get("caste"), "up.caste");
        appendEqIgnoreCase(sql, params, "maritalStatus", filters.get("maritalStatus"), "up.marital_status");
        appendLike(sql, params, "city", filters.get("city"), "LOWER(COALESCE(up.city,'')) LIKE :city");
        appendLike(sql, params, "state", filters.get("state"), "LOWER(COALESCE(up.state,'')) LIKE :state");
        appendLike(sql, params, "education", filters.get("education"), "LOWER(COALESCE(up.education,'')) LIKE :education");
        appendLike(sql, params, "occupation", filters.get("occupation"), "LOWER(COALESCE(up.occupation,'')) LIKE :occupation");
        appendEqIgnoreCase(sql, params, "diet", filters.get("diet"), "up.diet");
        appendRange(sql, params, "minIncome", filters.get("minIncome"), "up.annual_income_inr >= :minIncome");

        if (Boolean.TRUE.equals(filters.get("verifiedOnly"))) {
            sql.append(" AND (COALESCE(u.id_verified, FALSE) = TRUE OR COALESCE(u.selfie_verified, FALSE) = TRUE) ");
        }
        if (Boolean.TRUE.equals(filters.get("withPhotoOnly"))) {
            sql.append(" AND up.photo_url IS NOT NULL AND up.photo_url <> '' ");
        }

        String sort = String.valueOf(filters.getOrDefault("sort", "relevance")).toLowerCase();
        switch (sort) {
            case "recent" -> sql.append(" ORDER BY COALESCE(u.last_active_at, u.created_at) DESC, u.id DESC ");
            case "newest" -> sql.append(" ORDER BY u.created_at DESC, u.id DESC ");
            default -> sql.append(" ORDER BY CASE WHEN u.subscription_tier IN ('VIP','DIAMOND','GOLD') THEN 0 ELSE 1 END, COALESCE(u.id_verified, FALSE) DESC, u.id DESC ");
        }

        sql.append(" LIMIT :limit OFFSET :offset ");
        params.addValue("limit", cappedSize);
        params.addValue("offset", offset);

//        return namedJdbc.query(sql.toString(), params, (rs, rowNum) -> new CandidateRow(
//                rs.getLong("user_id"),
//                rs.getString("email"),
//                rs.getString("full_name"),
//                rs.getBoolean("display_initials_only"),
//                rs.getObject("age", Integer.class),
//                rs.getString("gender"),
//                rs.getObject("height_cm", Integer.class),
//                rs.getString("marital_status"),
//                rs.getString("mother_tongue"),
//                rs.getString("religion"),
//                rs.getString("caste"),
//                rs.getBoolean("caste_no_bar"),
//                rs.getString("education"),
//                rs.getString("occupation"),
//                rs.getObject("annual_income_inr", Long.class),
//                rs.getString("annual_income_label"),
//                rs.getString("city"),
//                rs.getString("state"),
//                rs.getString("country"),
//                rs.getString("diet"),
//                rs.getString("smoking"),
//                rs.getString("drinking"),
//                rs.getString("photo_url"),
//                rs.getString("photo_privacy"),
//                rs.getString("profile_created_for"),
//                rs.getString("subscription_tier"),
//                rs.getBoolean("id_verified"),
//                rs.getBoolean("selfie_verified"),
//                rs.getBoolean("career_verified"),
//                toLdt(rs.getTimestamp("created_at")),
//                toLdt(rs.getTimestamp("last_active_at")),
//                rs.getBoolean("shortlisted"),
//                rs.getString("connection_status"),
//                rs.getObject("connection_request_id", Long.class),
//                rs.getBoolean("photo_approved"),
//                rs.getBoolean("is_blocked")
//        ));
        return namedJdbc.query(sql.toString(), params, (rs, rowNum) -> new CandidateRow(
                rs.getLong("user_id"),
                rs.getString("email"),
                rs.getString("full_name"),
                rs.getBoolean("display_initials_only"),
                rs.getObject("age", Integer.class),
                rs.getString("gender"),
                rs.getObject("height_cm", Integer.class),
                rs.getString("marital_status"),
                rs.getString("mother_tongue"),
                rs.getString("religion"),
                rs.getString("caste"),
                rs.getBoolean("caste_no_bar"),
                rs.getString("education"),
                rs.getString("occupation"),
                rs.getObject("annual_income_inr", Long.class),
                rs.getString("annual_income_label"),
                rs.getString("city"),
                rs.getString("state"),
                rs.getString("country"),
                rs.getString("diet"),
                rs.getString("smoking"),
                rs.getString("drinking"),
                rs.getString("photo_url"),
                rs.getString("photo_privacy"),
                rs.getString("profile_created_for"),
                rs.getString("subscription_tier"),
                rs.getBoolean("id_verified"),
                rs.getBoolean("selfie_verified"),
                rs.getBoolean("career_verified"),
                toLdt(rs.getTimestamp("created_at")),
                toLdt(rs.getTimestamp("last_active_at")),
                rs.getBoolean("shortlisted"),
                rs.getString("connection_status"),
                rs.getObject("connection_request_id", Long.class),
                rs.getBoolean("photo_approved"),
                rs.getBoolean("is_blocked")
        ));

    }
    public UserProfile toScoringProfile(CandidateRow r) {
        return UserProfile.builder()
                .fullName(r.fullName())
                .age(r.age())
                .gender(r.gender())
                .heightCm(r.heightCm())
                .maritalStatus(r.maritalStatus())
                .religion(r.religion())
                .caste(r.caste())
                .casteNoBar(r.casteNoBar())
                .education(r.education())
                .occupation(r.occupation())
                .annualIncomeInr(r.annualIncomeInr())
                .annualIncomeLabel(r.annualIncomeLabel())
                .city(r.city())
                .state(r.state())
                .country(r.country())
                .build();
    }

    private void appendLike(StringBuilder sql, MapSqlParameterSource params, String name, Object val, String expr) {
        if (val != null && !String.valueOf(val).isBlank()) {
            sql.append(" AND ").append(expr).append(' ');
            params.addValue(name, "%" + String.valueOf(val).trim().toLowerCase() + "%");
        }
    }

    private void appendEqIgnoreCase(StringBuilder sql, MapSqlParameterSource params, String name, Object val, String col) {
        if (val != null && !String.valueOf(val).isBlank()) {
            sql.append(" AND LOWER(COALESCE(").append(col).append(",'')) = :").append(name).append(' ');
            params.addValue(name, String.valueOf(val).trim().toLowerCase());
        }
    }

    private void appendRange(StringBuilder sql, MapSqlParameterSource params, String name, Object val, String expr) {
        if (val != null) {
            sql.append(" AND ").append(expr).append(' ');
            params.addValue(name, val);
        }
    }

    private static LocalDateTime toLdt(Timestamp ts) {
        return ts != null ? ts.toLocalDateTime() : null;
    }
}


