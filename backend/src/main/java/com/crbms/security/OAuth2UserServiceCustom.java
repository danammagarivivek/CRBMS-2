package com.crbms.security;

import com.crbms.common.exception.BadRequestException;
import com.crbms.modules.user.domain.Role;
import com.crbms.modules.user.domain.User;
import com.crbms.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class OAuth2UserServiceCustom extends DefaultOAuth2UserService {

    private final UserRepository userRepository;

    @Value("${app.oauth2.allowed-domain:company.com}")
    private String allowedDomain;

    @Override
    public OAuth2User loadUser(OAuth2UserRequest userRequest) throws OAuth2AuthenticationException {
        OAuth2User oAuth2User = super.loadUser(userRequest);
        return processOAuth2User(userRequest, oAuth2User);
    }

    private OAuth2User processOAuth2User(OAuth2UserRequest userRequest, OAuth2User oAuth2User) {
        String email = oAuth2User.getAttribute("email");
        String name = oAuth2User.getAttribute("name");
        String googleId = oAuth2User.getAttribute("sub");

        if (!StringUtils.hasText(email)) {
            throw new BadRequestException("Email not found from OAuth2 provider");
        }

        // Validate Corporate Domain per SRS FR-01 requirement
        if (allowedDomain != null && !allowedDomain.isBlank() && !email.toLowerCase().endsWith("@" + allowedDomain.toLowerCase())) {
            log.warn("Rejected OAuth login attempt for non-corporate domain email: {}", email);
            throw new BadRequestException("Access denied: Only @" + allowedDomain + " corporate accounts are allowed");
        }

        Optional<User> userOptional = userRepository.findByEmail(email);
        User user;
        if (userOptional.isPresent()) {
            user = userOptional.get();
            if (user.getGoogleId() == null) {
                user.setGoogleId(googleId);
                user = userRepository.save(user);
            }
        } else {
            user = User.builder()
                    .email(email)
                    .fullName(name != null ? name : email.split("@")[0])
                    .googleId(googleId)
                    .role(Role.EMPLOYEE)
                    .isActive(true)
                    .build();
            user = userRepository.save(user);
        }

        return UserPrincipal.create(user, oAuth2User.getAttributes());
    }
}
