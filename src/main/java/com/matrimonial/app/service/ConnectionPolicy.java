package com.matrimonial.app.service;

/**
 * Strategy interface controlling whether two matrimony users are permitted to message each other.
 */
public interface ConnectionPolicy {

    /**
     * Returns true when an ACCEPTED connection/interest request exists between the two users.
     */
    boolean isConnected(Long senderId, Long receiverId);

    /**
     * Throws when messaging is prohibited by connection gating rules.
     */
    void ensureCanMessage(Long senderId, Long receiverId);

    /**
     * Indicates whether strict ACCEPTED connection gating is enabled.
     */
    boolean isEnforcementEnabled();
}
