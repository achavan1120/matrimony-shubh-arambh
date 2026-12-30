package com.matrimonial.app.service.strategy;

import com.matrimonial.app.entity.PartnerPreference;
import com.matrimonial.app.entity.UserProfile;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Weighted compatibility scoring between a user's PartnerPreference and a candidate UserProfile.
 */
@Component
public class DefaultMatchScoringService implements MatchScoringStrategy {

    @Override
    public MatchScoreResult score(PartnerPreference prefs, UserProfile candidate) {
        if (candidate == null) {
            return new MatchScoreResult(50, List.of());
        }
        List<BreakdownItem> items = new ArrayList<>();
        int earned = 0;
        int total = 0;

        // Age (weight 20)
        boolean ageOk = true;
        String ageExpected = "Any";
        if (prefs != null && (prefs.getMinAge() != null || prefs.getMaxAge() != null)) {
            int min = prefs.getMinAge() != null ? prefs.getMinAge() : 18;
            int max = prefs.getMaxAge() != null ? prefs.getMaxAge() : 100;
            ageExpected = min + "–" + max + " yrs";
            ageOk = candidate.getAge() != null && candidate.getAge() >= min && candidate.getAge() <= max;
        }
        items.add(new BreakdownItem("Age", ageExpected, candidate.getAge() != null ? candidate.getAge() + " yrs" : "N/A", ageOk, 20));
        total += 20;
        if (ageOk) earned += 20;

        // Height (weight 10)
        boolean heightOk = true;
        String heightExpected = "Any";
        if (prefs != null && (prefs.getMinHeightCm() != null || prefs.getMaxHeightCm() != null)) {
            int min = prefs.getMinHeightCm() != null ? prefs.getMinHeightCm() : 120;
            int max = prefs.getMaxHeightCm() != null ? prefs.getMaxHeightCm() : 220;
            heightExpected = min + "–" + max + " cm";
            heightOk = candidate.getHeightCm() != null && candidate.getHeightCm() >= min && candidate.getHeightCm() <= max;
        }
        items.add(new BreakdownItem("Height", heightExpected, candidate.getHeightCm() != null ? candidate.getHeightCm() + " cm" : "Not set", heightOk, 10));
        total += 10;
        if (heightOk) earned += 10;

        // Religion (weight 20)
        boolean relOk = matchesCsv(prefs != null ? prefs.getReligions() : null, candidate.getReligion());
        items.add(new BreakdownItem("Religion", orAny(prefs != null ? prefs.getReligions() : null), orNA(candidate.getReligion()), relOk, 20));
        total += 20;
        if (relOk) earned += 20;

        // Community (weight 10)
        boolean commOk = candidate.isCasteNoBar() || matchesCsv(prefs != null ? prefs.getCommunities() : null, candidate.getCaste());
        items.add(new BreakdownItem("Community", orAny(prefs != null ? prefs.getCommunities() : null), candidate.isCasteNoBar() ? "Caste No Bar" : orNA(candidate.getCaste()), commOk, 10));
        total += 10;
        if (commOk) earned += 10;

        // Marital Status (weight 10)
        boolean msOk = matchesCsv(prefs != null ? prefs.getMaritalStatuses() : null, candidate.getMaritalStatus());
        items.add(new BreakdownItem("Marital Status", orAny(prefs != null ? prefs.getMaritalStatuses() : null), orNA(candidate.getMaritalStatus()), msOk, 10));
        total += 10;
        if (msOk) earned += 10;

        // Location (weight 15)
        boolean locOk = matchesCsv(prefs != null ? prefs.getLocations() : null, candidate.getCity())
                || matchesCsv(prefs != null ? prefs.getLocations() : null, candidate.getState());
        items.add(new BreakdownItem("Location", orAny(prefs != null ? prefs.getLocations() : null), orNA(candidate.getCity()), locOk, 15));
        total += 15;
        if (locOk) earned += 15;

        // Income / Education (weight 15)
        boolean incOk = true;
        String incExpected = "Any";
        if (prefs != null && prefs.getMinIncomeInr() != null && prefs.getMinIncomeInr() > 0) {
            incExpected = "≥ ₹" + prefs.getMinIncomeInr();
            incOk = candidate.getAnnualIncomeInr() != null && candidate.getAnnualIncomeInr() >= prefs.getMinIncomeInr();
        }
        items.add(new BreakdownItem("Income", incExpected, candidate.getAnnualIncomeLabel() != null ? candidate.getAnnualIncomeLabel() : "Not specified", incOk, 15));
        total += 15;
        if (incOk) earned += 15;

        int pct = total == 0 ? 50 : Math.round((earned * 100.0f) / total);
        return new MatchScoreResult(pct, items);
    }

    private static boolean matchesCsv(String csv, String actual) {
        if (csv == null || csv.isBlank()) {
            return true;
        }
        if (actual == null || actual.isBlank()) {
            return false;
        }
        String norm = actual.trim().toLowerCase();
        return Arrays.stream(csv.split(","))
                .map(s -> s.trim().toLowerCase())
                .anyMatch(s -> s.equals(norm) || norm.contains(s));
    }

    private static String orAny(String s) {
        return (s == null || s.isBlank()) ? "Any" : s;
    }

    private static String orNA(String s) {
        return (s == null || s.isBlank()) ? "Not specified" : s;
    }
}
