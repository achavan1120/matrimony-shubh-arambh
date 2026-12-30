package com.matrimonial.app;

import com.matrimonial.app.config.DevSslBootstrap;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class MatrimonialAppApplication {

    public static void main(String[] args) {
        DevSslBootstrap.ensureDevKeystore();
        SpringApplication.run(MatrimonialAppApplication.class, args);
    }
}
