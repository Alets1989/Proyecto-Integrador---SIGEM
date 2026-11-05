package com.sigem.service;

import com.sigem.common.ApiException;
import com.sigem.domain.User;
import com.sigem.dto.AuthDtos;
import com.sigem.dto.DtoMapper;
import com.sigem.dto.UserDtos;
import com.sigem.repository.UserRepository;
import com.sigem.security.CurrentUserService;
import com.sigem.security.JwtService;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CurrentUserService currentUserService;
    private final AuditService auditService;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       CurrentUserService currentUserService,
                       AuditService auditService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.currentUserService = currentUserService;
        this.auditService = auditService;
    }

    @Transactional
    public AuthDtos.LoginResponse login(AuthDtos.LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email())
                .orElseThrow(() -> new BadCredentialsException("Credenciales invalidas"));

        if (!user.isActive()) {
            throw ApiException.forbidden("El usuario esta inactivo. Contacta al administrador.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Credenciales invalidas");
        }

        String token = jwtService.generateToken(user);
        auditService.log("LOGIN", "User", user.getId(), "Inicio de sesion exitoso");

        return new AuthDtos.LoginResponse(
                token,
                "Bearer",
                jwtService.getExpirationMs() / 1000,
                DtoMapper.toUser(user)
        );
    }

    @Transactional(readOnly = true)
    public UserDtos.UserResponse me() {
        return DtoMapper.toUser(currentUserService.requireCurrentUser());
    }
}
