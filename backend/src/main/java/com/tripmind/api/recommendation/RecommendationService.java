package com.tripmind.api.recommendation;

import com.tripmind.api.exception.ResourceNotFoundException;
import com.tripmind.api.recommendation.dto.TripPlanResponse;
import com.tripmind.api.trip.Trip;
import com.tripmind.api.trip.TripService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RecommendationService {

    private final TripService tripService;
    private final TripPlanRepository tripPlanRepository;
    private final GeminiClient geminiClient;
    private final RecommendationMapper mapper;

    public RecommendationService(
            TripService tripService,
            TripPlanRepository tripPlanRepository,
            GeminiClient geminiClient,
            RecommendationMapper mapper
    ) {
        this.tripService = tripService;
        this.tripPlanRepository = tripPlanRepository;
        this.geminiClient = geminiClient;
        this.mapper = mapper;
    }

    @Transactional
    public TripPlanResponse generate(Long tripId) {
        Trip trip = tripService.getOwnedTrip(tripId);
        TripPlanDocument document = geminiClient.generatePlan(trip);
        TripPlan plan = tripPlanRepository.findByTripId(tripId)
                .orElseGet(() -> mapper.toEntity(trip, document));
        if (plan.getId() != null) {
            TripPlan updated = mapper.toEntity(trip, document);
            plan.setItineraryJson(updated.getItineraryJson());
            plan.setHotelsJson(updated.getHotelsJson());
            plan.setFoodJson(updated.getFoodJson());
            plan.setPackingJson(updated.getPackingJson());
            plan.setTipsJson(updated.getTipsJson());
            plan.setRawAiResponse(updated.getRawAiResponse());
        }
        TripPlan saved = tripPlanRepository.save(plan);
        trip.setPlan(saved);
        return mapper.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public TripPlanResponse get(Long tripId) {
        tripService.getOwnedTrip(tripId);
        TripPlan plan = tripPlanRepository.findByTripId(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Trip plan has not been generated yet"));
        return mapper.toResponse(plan);
    }
}
