package com.tripmind.api.recommendation.dto;

import java.time.Instant;
import java.util.List;

public record TripPlanResponse(
        Long tripId,
        List<DayPlan> itinerary,
        List<HotelSuggestion> hotels,
        List<String> foodRecommendations,
        List<String> packingChecklist,
        List<String> travelTips,
        Instant updatedAt
) {

    public record DayPlan(Integer day, List<String> activities) {
    }

    public record HotelSuggestion(String type, String name, String note) {
    }
}
