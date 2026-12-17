package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.Shop;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Spring Data JPA repository for {@link Shop}.
 */
public interface ShopRepository extends JpaRepository<Shop, Long> {

    List<Shop> findAllByOrderByNameAsc();

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
