package com.matrimonial.app.dto;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class EntityDtoValidationTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void messageRequestValidatesContent() {
        MessageRequest ok = new MessageRequest();
        ok.setChatRoomId(1L);
        ok.setContent("Hello!");
        assertTrue(validator.validate(ok).isEmpty());

        MessageRequest blank = new MessageRequest();
        blank.setContent("   ");
        assertFalse(validator.validate(blank).isEmpty());

        MessageRequest tooLong = new MessageRequest();
        tooLong.setContent("a".repeat(4001));
        assertFalse(validator.validate(tooLong).isEmpty());
    }

    @Test
    void partnerPreferenceRequestValidatesRanges() {
        PartnerPreferenceRequest ok = new PartnerPreferenceRequest();
        ok.setMinAge(24);
        ok.setMaxAge(32);
        ok.setMinHeightCm(155);
        ok.setMaxHeightCm(185);
        ok.setMinIncomeInr(500000L);
        assertTrue(validator.validate(ok).isEmpty());

        PartnerPreferenceRequest badAge = new PartnerPreferenceRequest();
        badAge.setMinAge(35);
        badAge.setMaxAge(25);
        assertFalse(validator.validate(badAge).isEmpty());

        PartnerPreferenceRequest underage = new PartnerPreferenceRequest();
        underage.setMinAge(16);
        assertFalse(validator.validate(underage).isEmpty());

        PartnerPreferenceRequest negIncome = new PartnerPreferenceRequest();
        negIncome.setMinIncomeInr(-100L);
        assertFalse(validator.validate(negIncome).isEmpty());
    }

    @Test
    void photoUrlRequestRejectsUnsafeUrls() {
        PhotoUrlRequest ok = new PhotoUrlRequest();
        ok.setPhotoUrl("https://example.com/photo.jpg");
        assertTrue(validator.validate(ok).isEmpty());

        PhotoUrlRequest xss = new PhotoUrlRequest();
        xss.setPhotoUrl("javascript:alert(1)");
        assertFalse(validator.validate(xss).isEmpty());
    }

    @Test
    void otpRequestsValidateIdentifierAndCode() {
        OtpSendRequest sendEmail = new OtpSendRequest();
        sendEmail.setIdentifier("alice@example.com");
        assertTrue(validator.validate(sendEmail).isEmpty());

        OtpSendRequest sendPhone = new OtpSendRequest();
        sendPhone.setIdentifier("9876543210");
        assertTrue(validator.validate(sendPhone).isEmpty());

        OtpSendRequest sendBad = new OtpSendRequest();
        sendBad.setIdentifier("abc123");
        assertFalse(validator.validate(sendBad).isEmpty());

        OtpVerifyRequest verifyOk = new OtpVerifyRequest();
        verifyOk.setIdentifier("9876543210");
        verifyOk.setCode("123456");
        assertTrue(validator.validate(verifyOk).isEmpty());

        OtpVerifyRequest verifyBadCode = new OtpVerifyRequest();
        verifyBadCode.setIdentifier("9876543210");
        verifyBadCode.setCode("12AB");
        assertFalse(validator.validate(verifyBadCode).isEmpty());
    }

    @Test
    void ticketRequestValidatesRequiredFields() {
        TicketRequest ok = new TicketRequest();
        ok.setSubject("Need help");
        ok.setDescription("Cannot view my profile photos.");
        assertTrue(validator.validate(ok).isEmpty());

        TicketRequest empty = new TicketRequest();
        empty.setSubject("");
        empty.setDescription("");
        assertFalse(validator.validate(empty).isEmpty());
    }
}
