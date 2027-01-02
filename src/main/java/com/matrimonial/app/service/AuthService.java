package com.matrimonial.app.service;

import com.matrimonial.app.dto.AuthRequest;
import com.matrimonial.app.dto.AuthResponse;
import com.matrimonial.app.dto.RegisterRequest;
import com.matrimonial.app.entity.User;
import com.matrimonial.app.entity.UserProfile;
import com.matrimonial.app.repository.UserProfileRepository;
import com.matrimonial.app.repository.UserRepository;
import com.matrimonial.app.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final JwtUtil jwtUtil;
    private final com.matrimonial.app.security.UserDetailsServiceImpl userDetailsService;
    private final org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;

    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already registered");
        }
        String normalizedGender = null;
        if (request.getGender() != null && !request.getGender().isBlank()) {
            String g = request.getGender().trim();
            normalizedGender = g.substring(0, 1).toUpperCase() + g.substring(1).toLowerCase();
        }
        String trimmedName = request.getFullName() != null ? request.getFullName().trim() : null;
        User user = User.builder()
                .email(request.getEmail())
                .fullName(trimmedName)
                .password(passwordEncoder.encode(request.getPassword()))
                .gender(normalizedGender)
                .role(User.Role.MEMBER)
                .enabled(true)
                .build();
        user = userRepository.save(user);
        UserProfile profile = UserProfile.builder()
                .user(user)
                .fullName(trimmedName != null && !trimmedName.isBlank() ? trimmedName : user.getEmail())
                .gender(normalizedGender != null ? normalizedGender : "Unspecified")
                .build();
        profileRepository.save(profile);
        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());
        String token = jwtUtil.generateToken(userDetails);
        return new AuthResponse(token, user.getEmail(), user.getRole().name(), user.getId());
    }

    public AuthResponse login(AuthRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
        );
        UserDetails userDetails = userDetailsService.loadUserByUsername(request.getEmail());
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));
        String token = jwtUtil.generateToken(userDetails);
        return new AuthResponse(token, user.getEmail(), user.getRole().name(), user.getId());
    }
}
