package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.Customer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, Long> {
    Optional<Customer> findByUserId(Long userId);
    Optional<Customer> findByPhone(String phone);
    Optional<Customer> findByEmailIgnoreCase(String email);

    @Query("""
            SELECT c FROM Customer c
            WHERE (:includeInactive = true OR c.active = true)
              AND (:q IS NULL OR LOWER(c.name) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(c.phone, '')) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(c.email, '')) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(c.area, '')) LIKE LOWER(CONCAT('%', :q, '%')))
            ORDER BY c.name ASC
            """)
    List<Customer> searchCustomers(@Param("q") String q, @Param("includeInactive") boolean includeInactive);
}
