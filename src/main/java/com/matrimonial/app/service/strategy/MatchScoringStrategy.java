package com.matrimonial.app.service.strategy;

import com.matrimonial.app.entity.PartnerPreference;
import com.matrimonial.app.entity.UserProfile;

import java.util.List;

/**
 * Strategy interface for calculating weighted matchmaking compatibility scores.
 */
public interface MatchScoringStrategy {

    MatchScoreResult score(PartnerPreference prefs, UserProfile candidate);

    record BreakdownItem(String criterion, String expected, String actual, boolean matched, int weight) {}

    record MatchScoreResult(int scorePercent, List<BreakdownItem> breakdown) {}
}
