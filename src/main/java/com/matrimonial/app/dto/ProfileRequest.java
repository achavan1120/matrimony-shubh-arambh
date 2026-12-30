package com.matrimonial.app.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class ProfileRequest {

    @NotBlank
    private String fullName;

    @NotNull
    @Min(18)
    @Max(100)
    private Integer age;

    @NotBlank
    private String gender;

    @NotBlank
    private String religion;

    private String caste;

    private String education;

    private String occupation;

    private String city;

    private String state;

    @Pattern(regexp = "^[0-9]{10}$")
    private String phone;

    @Size(max = 1000)
    private String bio;

    private String photoUrl;
}
