package com.tripmind.api.recommendation;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tripmind.api.config.AppProperties;
import com.tripmind.api.trip.Trip;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.reactive.function.client.WebClient;

@Component
public class GeminiClient {

    private final AppProperties appProperties;
    private final ObjectMapper objectMapper;
    private final WebClient webClient;

    public GeminiClient(AppProperties appProperties, ObjectMapper objectMapper, WebClient.Builder builder) {
        this.appProperties = appProperties;
        this.objectMapper = objectMapper;
        this.webClient = builder.baseUrl(appProperties.gemini().baseUrl()).build();
    }

    public TripPlanDocument generatePlan(Trip trip) {
        if (!StringUtils.hasText(appProperties.gemini().apiKey())) {
            return samplePlan(trip);
        }

        GeminiResponse response = webClient.post()
                .uri("/models/{model}:generateContent?key={apiKey}", appProperties.gemini().model(), appProperties.gemini().apiKey())
                .bodyValue(Map.of("contents", List.of(Map.of(
                        "parts", List.of(Map.of("text", prompt(trip)))
                ))))
                .retrieve()
                .bodyToMono(GeminiResponse.class)
                .block();

        String text = response == null ? "" : response.text();
        return parseJsonPlan(text);
    }

    private TripPlanDocument parseJsonPlan(String text) {
        try {
            String json = extractJson(text);
            return objectMapper.readValue(json, TripPlanDocument.class);
        } catch (Exception ex) {
            throw new IllegalStateException("Gemini response could not be parsed as trip plan JSON", ex);
        }
    }

    private String extractJson(String text) {
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        if (start < 0 || end < start) {
            return text;
        }
        return text.substring(start, end + 1);
    }

    private String prompt(Trip trip) {
        int totalPeople = trip.getTotalPeople() == null || trip.getTotalPeople() < 1 ? 1 : trip.getTotalPeople();
        String tripType = trip.getTripType() == null
                ? (totalPeople == 1 ? "SOLO" : "FRIENDS")
                : trip.getTripType().name();

        return """
                Create a practical travel plan as strict JSON only. No markdown.
                Schema:
                {
                  "itinerary": [{"day": 1, "activities": ["activity"]}],
                  "hotels": [{"type": "Budget", "name": "hotel name", "note": "why it fits"}],
                  "foodRecommendations": ["local cuisine or restaurant"],
                  "packingChecklist": ["item"],
                  "travelTips": ["tip"]
                }
                Trip:
                Destination: %s
                Days: %d
                Budget: %s INR
                Travel month: %s
                Preferences: %s
                Trip type: %s
                Total travelers: %d
                Keep recommendations realistic for an Indian traveler.
                If trip type is FAMILY, make suggestions family-friendly.
                If trip type is FRIENDS, include group-friendly and contribution-friendly suggestions.
                """.formatted(
                trip.getDestination(),
                trip.getDays(),
                trip.getBudget(),
                trip.getTravelMonth(),
                trip.getPreferences(),
                tripType,
                totalPeople
        );
    }

    private TripPlanDocument samplePlan(Trip trip) {
        return new TripPlanDocument(
                java.util.stream.IntStream.rangeClosed(1, trip.getDays())
                        .mapToObj(day -> new com.tripmind.api.recommendation.dto.TripPlanResponse.DayPlan(
                                day,
                                List.of(
                                        "Explore a popular area in " + trip.getDestination(),
                                        "Try an experience matching: " + trip.getPreferences()
                                )
                        ))
                        .toList(),
                List.of(
                        new com.tripmind.api.recommendation.dto.TripPlanResponse.HotelSuggestion(
                                "Budget",
                                "Highly rated budget stay near city center",
                                "Keeps the trip inside the planned budget"
                        ),
                        new com.tripmind.api.recommendation.dto.TripPlanResponse.HotelSuggestion(
                                "Premium",
                                "Premium hotel near major attractions",
                                "Useful if comfort is a higher priority"
                        )
                ),
                List.of("Try local cuisine", "Visit one well-reviewed restaurant near your stay"),
                List.of("Sunglasses", "Sunscreen", "Power bank", "Comfortable clothes", "Government ID"),
                List.of("Book peak-season activities early", "Keep digital and physical copies of bookings")
        );
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record GeminiResponse(List<Candidate> candidates) {

        public String text() {
            if (candidates == null || candidates.isEmpty()) {
                return "";
            }
            Candidate candidate = candidates.getFirst();
            if (candidate.content() == null || candidate.content().parts() == null || candidate.content().parts().isEmpty()) {
                return "";
            }
            JsonNode text = candidate.content().parts().getFirst().get("text");
            return text == null ? "" : text.asText();
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Candidate(Content content) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Content(List<JsonNode> parts) {
    }
}
