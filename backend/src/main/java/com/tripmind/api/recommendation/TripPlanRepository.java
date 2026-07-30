package com.tripmind.api.recommendation;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TripPlanRepository extends JpaRepository<TripPlan, Long> {

    Optional<TripPlan> findByTripId(Long tripId);

    void deleteByTripId(Long tripId);
}
