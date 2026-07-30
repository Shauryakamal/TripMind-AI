package com.tripmind.api.recommendation;

import com.tripmind.api.recommendation.dto.TripPlanResponse.DayPlan;
import com.tripmind.api.recommendation.dto.TripPlanResponse.HotelSuggestion;
import java.util.List;

public record TripPlanDocument(
        List<DayPlan> itinerary,
        List<HotelSuggestion> hotels,
        List<String> foodRecommendations,
        List<String> packingChecklist,
        List<String> travelTips
) {
}
