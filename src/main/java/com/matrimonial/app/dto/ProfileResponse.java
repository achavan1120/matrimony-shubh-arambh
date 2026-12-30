package com.matrimonial.app.dto;

import lombok.Data;

@Data
public class ProfileResponse {
    private Long id;
    private Long userId;
    private String email;
    private String fullName;
    private Integer age;
    private String gender;
    private String religion;
    private String caste;
    private String education;
    private String occupation;
    private String city;
    private String state;
    private String phone;
    private String bio;
    private String photoUrl;
    private String role;

    public ProfileResponse(Long id, Long userId, String email, String fullName, Integer age,
                           String gender, String religion, String caste, String education,
                           String occupation, String city, String state, String phone,
                           String bio, String photoUrl, String role) {
        this.id = id;
        this.userId = userId;
        this.email = email;
        this.fullName = fullName;
        this.age = age;
        this.gender = gender;
        this.religion = religion;
        this.caste = caste;
        this.education = education;
        this.occupation = occupation;
        this.city = city;
        this.state = state;
        this.phone = phone;
        this.bio = bio;
        this.photoUrl = photoUrl;
        this.role = role;
    }
}
