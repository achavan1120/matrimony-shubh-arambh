package com.matrimonial.app.cucumber;

import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class TestContext {

    private final Map<String, Long> userIds = new LinkedHashMap<>();
    private final Map<String, String> passwords = new LinkedHashMap<>();
    private String authToken;
    private Long currentUserId;
    private String currentEmail;
    private Long roomId;
    private Long previousRoomId;
    private String lastResponse;
    private int lastStatus;

    public void reset() {
        userIds.clear();
        passwords.clear();
        authToken = null;
        currentUserId = null;
        currentEmail = null;
        roomId = null;
        previousRoomId = null;
        lastResponse = null;
        lastStatus = 0;
    }

    public void storeUser(String email, String password, Long userId, String token, boolean setCurrent) {
        passwords.put(email, password);
        userIds.put(email, userId);
        if (setCurrent) {
            authToken = token;
            currentUserId = userId;
            currentEmail = email;
        }
    }

    public Long userIdFor(String email) {
        Long userId = userIds.get(email);
        if (userId == null) {
            throw new IllegalStateException("User is not registered in this scenario: " + email);
        }
        return userId;
    }

    public String passwordFor(String email) {
        String password = passwords.get(email);
        if (password == null) {
            throw new IllegalStateException("User is not registered in this scenario: " + email);
        }
        return password;
    }

    public String getAuthToken() {
        return authToken;
    }

    public void setAuthToken(String authToken) {
        this.authToken = authToken;
    }

    public Long getCurrentUserId() {
        return currentUserId;
    }

    public void setCurrentUserId(Long currentUserId) {
        this.currentUserId = currentUserId;
    }

    public String getCurrentEmail() {
        return currentEmail;
    }

    public void setCurrentEmail(String currentEmail) {
        this.currentEmail = currentEmail;
    }

    public Long getRoomId() {
        return roomId;
    }

    public void setRoomId(Long roomId) {
        this.roomId = roomId;
    }

    public Long getPreviousRoomId() {
        return previousRoomId;
    }

    public void setPreviousRoomId(Long previousRoomId) {
        this.previousRoomId = previousRoomId;
    }

    public String getLastResponse() {
        return lastResponse;
    }

    public void setLastResponse(String lastResponse) {
        this.lastResponse = lastResponse;
    }

    public int getLastStatus() {
        return lastStatus;
    }

    public void setLastStatus(int lastStatus) {
        this.lastStatus = lastStatus;
    }
}