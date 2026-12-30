package com.matrimonial.app.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class AuthRequest {

    @NotBlank(message = "Email address is required")
    @Email(message = "Please enter a valid email address")
    @Pattern(regexp = RegisterRequest.EMAIL_REGEX, message = "Please enter a valid email address")
    @Size(max = 160, message = "Email address must be 160 characters or fewer")
    private String email;

    @NotBlank(message = "Password is required")
    private String password;

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}
