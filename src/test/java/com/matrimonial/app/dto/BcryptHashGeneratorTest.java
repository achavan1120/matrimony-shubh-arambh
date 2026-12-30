package com.matrimonial.app.dto;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

class BcryptHashGeneratorTest {

    @Test
    void generateHashes() {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        String[] passwords = { "password", "Password@123", "Password@@123", "StrongPass1" };
        for (String pw : passwords) {
            System.out.println("BCRYPT_HASH_" + pw.hashCode() + "=" + encoder.encode(pw));
        }
    }
}
