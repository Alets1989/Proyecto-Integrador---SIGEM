package com.sigem.repository;

import com.sigem.domain.Role;
import com.sigem.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    List<User> findAllByOrderByFirstNameAscLastNameAsc();

    List<User> findByRoleOrderByFirstNameAscLastNameAsc(Role role);

    long countByRole(Role role);

    long countByActiveTrue();
}
