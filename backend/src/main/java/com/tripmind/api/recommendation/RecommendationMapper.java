package com.tripmind.api.recommendation;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tripmind.api.recommendation.dto.TripPlanResponse;
import com.tripmind.api.recommendation.dto.TripPlanResponse.DayPlan;
import com.tripmind.api.recommendation.dto.TripPlanResponse.HotelSuggestion;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class RecommendationMapper {

    private final ObjectMapper objectMapper;

    public RecommendationMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public TripPlan toEntity(com.tripmind.api.trip.Trip trip, TripPlanDocument document) {
        try {
            return TripPlan.builder()
                    .trip(trip)
                    .itineraryJson(objectMapper.writeValueAsString(document.itinerary()))
                    .hotelsJson(objectMapper.writeValueAsString(document.hotels()))
                    .foodJson(objectMapper.writeValueAsString(document.foodRecommendations()))
                    .packingJson(objectMapper.writeValueAsString(document.packingChecklist()))
                    .tipsJson(objectMapper.writeValueAsString(document.travelTips()))
                    .rawAiResponse(objectMapper.writeValueAsString(document))
                    .build();
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Could not serialize trip plan", ex);
        }
    }

    public TripPlanResponse toResponse(TripPlan plan) {
        try {
            return new TripPlanResponse(
                    plan.getTrip().getId(),
                    objectMapper.readValue(plan.getItineraryJson(), new TypeReference<List<DayPlan>>() {}),
                    objectMapper.readValue(plan.getHotelsJson(), new TypeReference<List<HotelSuggestion>>() {}),
                    objectMapper.readValue(plan.getFoodJson(), new TypeReference<List<String>>() {}),
                    objectMapper.readValue(plan.getPackingJson(), new TypeReference<List<String>>() {}),
                    objectMapper.readValue(plan.getTipsJson(), new TypeReference<List<String>>() {}),
                    plan.getUpdatedAt()
            );
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Could not read stored trip plan", ex);
        }
    }
}
