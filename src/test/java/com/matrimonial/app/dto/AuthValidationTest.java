package com.matrimonial.app.dto;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class AuthValidationTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void registerAcceptsValidStrongCredentials() {
        RegisterRequest req = new RegisterRequest();
        req.setEmail("alice.sharma@example.com");
        req.setPassword("StrongPass1");
        req.setFullName("Alice Sharma");

        assertTrue(validator.validate(req).isEmpty());
    }

    @Test
    void registerRejectsInvalidEmails() {
        for (String badEmail : new String[]{"", "not-an-email", "a@b", "user@.com", "user @example.com"}) {
            RegisterRequest req = new RegisterRequest();
            req.setEmail(badEmail);
            req.setPassword("StrongPass1");
            req.setFullName("Alice Sharma");

            Set<ConstraintViolation<RegisterRequest>> violations = validator.validate(req);
            assertFalse(violations.isEmpty(), "Expected email validation failure for: " + badEmail);
        }
    }

    @Test
    void registerRejectsWeakPasswords() {
        for (String weak : new String[]{"short", "12345678", "lowercase1", "UPPERCASE1", "NoDigitsHere", "Has Space1"}) {
            RegisterRequest req = new RegisterRequest();
            req.setEmail("alice@example.com");
            req.setPassword(weak);
            req.setFullName("Alice Sharma");

            Set<ConstraintViolation<RegisterRequest>> violations = validator.validate(req);
            assertFalse(violations.isEmpty(), "Expected password validation failure for: " + weak);
        }
    }

    @Test
    void registerRejectsShortOrBlankName() {
        for (String badName : new String[]{"", "   ", "A"}) {
            RegisterRequest req = new RegisterRequest();
            req.setEmail("alice@example.com");
            req.setPassword("StrongPass1");
            req.setFullName(badName);

            assertFalse(validator.validate(req).isEmpty(), "Expected name validation failure for: " + badName);
        }
    }

    @Test
    void loginRejectsMalformedEmailAndBlankPassword() {
        AuthRequest req = new AuthRequest();
        req.setEmail("bad@domain");
        req.setPassword("");

        Set<ConstraintViolation<AuthRequest>> violations = validator.validate(req);
        assertTrue(violations.size() >= 2);
    }
}
