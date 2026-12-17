package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.RouteStop;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Repository for {@link RouteStop}.
 */
public interface RouteStopRepository extends JpaRepository<RouteStop, Long> {

    List<RouteStop> findByRouteIdOrderByStopOrderAsc(Long routeId);

    void deleteByRouteId(Long routeId);
}
