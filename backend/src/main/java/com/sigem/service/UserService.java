package com.sigem.service;

import com.sigem.common.ApiException;
import com.sigem.domain.CatalogItem;
import com.sigem.domain.CatalogType;
import com.sigem.domain.Role;
import com.sigem.domain.User;
import com.sigem.dto.DtoMapper;
import com.sigem.dto.UserDtos;
import com.sigem.repository.CatalogItemRepository;
import com.sigem.repository.UserRepository;
import com.sigem.security.CurrentUserService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final CatalogItemRepository catalogItemRepository;
    private final PasswordEncoder passwordEncoder;
    private final CurrentUserService currentUserService;
    private final AuditService auditService;

    public UserService(UserRepository userRepository,
                       CatalogItemRepository catalogItemRepository,
                       PasswordEncoder passwordEncoder,
                       CurrentUserService currentUserService,
                       AuditService auditService) {
        this.userRepository = userRepository;
        this.catalogItemRepository = catalogItemRepository;
        this.passwordEncoder = passwordEncoder;
        this.currentUserService = currentUserService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<UserDtos.UserResponse> list(Role role) {
        List<User> users = role == null
                ? userRepository.findAllByOrderByFirstNameAscLastNameAsc()
                : userRepository.findByRoleOrderByFirstNameAscLastNameAsc(role);
        return users.stream().map(DtoMapper::toUser).toList();
    }

    @Transactional(readOnly = true)
    public List<UserDtos.UserResponse> technicians() {
        return userRepository.findByRoleOrderByFirstNameAscLastNameAsc(Role.TECHNICIAN).stream()
                .filter(User::isActive)
                .map(DtoMapper::toUser)
                .toList();
    }

    @Transactional
    public UserDtos.UserResponse create(UserDtos.CreateUserRequest request) {
        if (userRepository.existsByEmailIgnoreCase(request.email())) {
            throw ApiException.conflict("Ya existe un usuario con ese correo");
        }

        User user = User.builder()
                .firstName(request.firstName().trim())
                .lastName(request.lastName().trim())
                .email(request.email().trim().toLowerCase())
                .passwordHash(passwordEncoder.encode(request.password()))
                .role(request.role())
                .phone(request.phone())
                .department(resolveDepartment(request.departmentId()))
                .active(request.active() == null || request.active())
                .build();

        User saved = userRepository.save(user);
        auditService.log("USER_CREATED", "User", saved.getId(), "Usuario creado: " + saved.getEmail());
        return DtoMapper.toUser(saved);
    }

    @Transactional
    public UserDtos.UserResponse update(Long id, UserDtos.UpdateUserRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Usuario no encontrado"));

        if (!user.getEmail().equalsIgnoreCase(request.email()) && userRepository.existsByEmailIgnoreCase(request.email())) {
            throw ApiException.conflict("Ya existe un usuario con ese correo");
        }

        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        user.setEmail(request.email().trim().toLowerCase());
        user.setRole(request.role());
        user.setPhone(request.phone());
        user.setDepartment(resolveDepartment(request.departmentId()));
        if (request.active() != null) {
            user.setActive(request.active());
        }
        if (request.password() != null && !request.password().isBlank()) {
            user.setPasswordHash(passwordEncoder.encode(request.password()));
        }

        User saved = userRepository.save(user);
        auditService.log("USER_UPDATED", "User", saved.getId(), "Usuario actualizado: " + saved.getEmail());
        return DtoMapper.toUser(saved);
    }

    @Transactional
    public UserDtos.UserResponse setActive(Long id, boolean active) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Usuario no encontrado"));

        User current = currentUserService.requireCurrentUser();
        if (current.getId().equals(id) && !active) {
            throw ApiException.badRequest("No puedes desactivar tu propio usuario");
        }

        user.setActive(active);
        User saved = userRepository.save(user);
        auditService.log(active ? "USER_ACTIVATED" : "USER_DEACTIVATED", "User", saved.getId(),
                "Estado de usuario cambiado a " + (active ? "activo" : "inactivo"));
        return DtoMapper.toUser(saved);
    }

    @Transactional
    public void deactivate(Long id) {
        setActive(id, false);
    }

    private CatalogItem resolveDepartment(Long departmentId) {
        if (departmentId == null) {
            return null;
        }
        return catalogItemRepository.findByIdAndType(departmentId, CatalogType.DEPARTMENT)
                .orElseThrow(() -> ApiException.badRequest("El departamento seleccionado no existe"));
    }
}
