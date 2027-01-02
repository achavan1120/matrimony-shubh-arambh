package com.matrimonial.app.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class RegisterRequest {

    public static final String EMAIL_REGEX = "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$";
    // 8-72 chars, no whitespace, at least 1 lowercase, 1 uppercase, and 1 digit
    public static final String STRONG_PASSWORD_REGEX = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)\\S{8,72}$";

    @NotBlank(message = "Email address is required")
    @Email(message = "Please enter a valid email address")
    @Pattern(regexp = EMAIL_REGEX, message = "Please enter a valid email address")
    @Size(max = 160, message = "Email address must be 160 characters or fewer")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters")
    @Pattern(
            regexp = STRONG_PASSWORD_REGEX,
            message = "Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and no spaces"
    )
    private String password;

    @NotBlank(message = "Full name is required")
    @Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters")
    private String fullName;

    @Pattern(regexp = "^(?i)(MALE|FEMALE)$", message = "Gender must be Male or Female")
    private String gender;

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }
}
