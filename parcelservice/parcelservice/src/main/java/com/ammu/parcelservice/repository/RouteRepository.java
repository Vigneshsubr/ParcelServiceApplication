package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.Route;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Repository for {@link Route}.
 */
public interface RouteRepository extends JpaRepository<Route, Long> {

    List<Route> findAllByOrderByIdAsc();
}
