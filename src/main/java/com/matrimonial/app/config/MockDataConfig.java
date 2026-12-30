package com.matrimonial.app.config;

import com.matrimonial.app.entity.User;
import com.matrimonial.app.entity.UserProfile;
import com.matrimonial.app.repository.UserProfileRepository;
import com.matrimonial.app.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

@Configuration
public class MockDataConfig {

    @Bean
    CommandLineRunner mockDataLoader(UserRepository userRepository, UserProfileRepository profileRepository,
                                     PasswordEncoder passwordEncoder, Environment env) {
        return args -> {
            String enabled = env.getProperty("matrimonial.mock-data.enabled");
            if (!"true".equalsIgnoreCase(enabled)) {
                return;
            }
            seed(userRepository, profileRepository, passwordEncoder);
        };
    }

    @Transactional
    void seed(UserRepository userRepository, UserProfileRepository profileRepository,
              PasswordEncoder passwordEncoder) {
        seedUser(userRepository, profileRepository, passwordEncoder,
                "aarav.sharma@example.com", "Password@@123", "Aarav Sharma", 29, "MALE", 178,
                "Pune", "Maharashtra", "India", "Hindu", "Brahmin",
                "B.Tech - Computer Science", "Senior Software Engineer", 2400000L, "GOLD",
                true, true, true, "VEGETARIAN", "NO", "OCCASIONALLY");
        seedUser(userRepository, profileRepository, passwordEncoder,
                "ananya.deshmukh@example.com", "Password@@123", "Ananya Deshmukh", 27, "FEMALE", 163,
                "Mumbai", "Maharashtra", "India", "Hindu", "Maratha",
                "MBA - Finance", "Investment Banking Analyst", 1850000L, "VIP",
                true, true, true, "EGGETARIAN", "NO", "NO");
        seedUser(userRepository, profileRepository, passwordEncoder,
                "rohan.menon@example.com", "Password@@123", "Rohan Menon", 31, "MALE", 181,
                "Bengaluru", "Karnataka", "India", "Hindu", "Nair",
                "MS - Data Science", "Lead Data Scientist", 3200000L, "VIP",
                true, true, true, "NON_VEGETARIAN", "NO", "SOCIALLY");
        seedUser(userRepository, profileRepository, passwordEncoder,
                "testuser@example.com", "Password@@123", "Test User", 26, "FEMALE", 163,
                "Delhi", "Delhi", "India", "Hindu", "Brahmin",
                "B.Tech", "Engineer", 1000000L, "FREE",
                false, false, false, "VEGETARIAN", "NO", "NO");
    }

    private void seedUser(UserRepository userRepository, UserProfileRepository profileRepository,
                          PasswordEncoder passwordEncoder,
                          String email, String password, String fullName, int age, String gender, Integer heightCm,
                          String city, String state, String country, String religion, String caste,
                          String education, String occupation, Long income, String tier,
                          boolean idVerified, boolean selfieVerified, boolean careerVerified,
                          String diet, String smoking, String drinking) {
        User user = userRepository.findByEmail(email).orElseGet(() -> {
            User u = User.builder()
                    .email(email)
                    .password(passwordEncoder.encode(password))
                    .role(User.Role.MEMBER)
                    .enabled(true)
                    .preferredLanguage("en")
                    .profileCreatedFor(User.ProfileCreatedFor.SELF)
                    .consentAccepted(true)
                    .subscriptionTier(User.SubscriptionTier.valueOf(tier))
                    .accountStatus(User.AccountStatus.ACTIVE)
                    .idVerified(idVerified)
                    .selfieVerified(selfieVerified)
                    .careerVerified(careerVerified)
                    .build();
            return userRepository.save(u);
        });
        user.setPassword(passwordEncoder.encode(password));
        user.setEnabled(true);
        user.setPreferredLanguage("en");
        user.setProfileCreatedFor(User.ProfileCreatedFor.SELF);
        user.setConsentAccepted(true);
        user.setSubscriptionTier(User.SubscriptionTier.valueOf(tier));
        user.setAccountStatus(User.AccountStatus.ACTIVE);
        user.setIdVerified(idVerified);
        user.setSelfieVerified(selfieVerified);
        user.setCareerVerified(careerVerified);
        userRepository.save(user);

        UserProfile profile = profileRepository.findByUserId(user.getId()).orElseGet(() -> {
            UserProfile p = new UserProfile();
            p.setUser(user);
            return p;
        });
        profile.setFullName(fullName);
        profile.setDisplayInitialsOnly(false);
        profile.setAge(age);
        profile.setGender(gender);
        profile.setHeightCm(heightCm);
        profile.setMaritalStatus("NEVER_MARRIED");
        profile.setMotherTongue("Hindi");
        profile.setCity(city);
        profile.setState(state);
        profile.setCountry(country);
        profile.setReligion(religion);
        profile.setCaste(caste);
        profile.setCasteNoBar(false);
        profile.setEducation(education);
        profile.setOccupation(occupation);
        profile.setAnnualIncomeInr(income);
        profile.setAnnualIncomeLabel("10 - 15 Lakhs");
        profile.setDiet(diet);
        profile.setSmoking(smoking);
        profile.setDrinking(drinking);
        profile.setPhotoUrl("https://images.pexels.com/photos/41752314/pexels-photo-41752314.jpeg");
        profile.setPhotoPrivacy(UserProfile.PhotoPrivacy.PUBLIC);
        profileRepository.save(profile);
    }
}
