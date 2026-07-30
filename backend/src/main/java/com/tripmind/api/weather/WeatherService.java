package com.tripmind.api.weather;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.tripmind.api.trip.Trip;
import com.tripmind.api.trip.TripService;
import com.tripmind.api.weather.dto.WeatherResponse;
import java.util.List;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

@Service
public class WeatherService {

    private static final Logger log = LoggerFactory.getLogger(WeatherService.class);

    private final TripService tripService;
    private final WebClient geocodingClient;
    private final WebClient forecastClient;

    public WeatherService(TripService tripService, WebClient.Builder builder) {
        this.tripService = tripService;
        this.geocodingClient = builder.baseUrl("https://geocoding-api.open-meteo.com/v1").build();
        this.forecastClient = builder.baseUrl("https://api.open-meteo.com/v1").build();
    }

    public WeatherResponse getTripWeather(Long tripId) {
        Trip trip = tripService.getOwnedTrip(tripId);
        String query = extractSearchName(trip.getDestination());

        try {
            GeocodingResponse geocoding = geocodingClient.get()
                    .uri(uriBuilder -> uriBuilder.path("/search")
                            .queryParam("name", query)
                            .queryParam("count", 1)
                            .queryParam("language", "en")
                            .build())
                    .retrieve()
                    .bodyToMono(GeocodingResponse.class)
                    .block();

            if (geocoding == null || geocoding.results() == null || geocoding.results().isEmpty()) {
                return fallbackWeather(trip, "Live weather lookup could not resolve this destination.");
            }

            GeocodingResult result = geocoding.results().getFirst();

            ForecastResponse forecast = forecastClient.get()
                    .uri(uriBuilder -> uriBuilder.path("/forecast")
                            .queryParam("latitude", result.latitude())
                            .queryParam("longitude", result.longitude())
                            .queryParam("timezone", "auto")
                            .queryParam("current", "temperature_2m,apparent_temperature,weather_code")
                            .queryParam("daily", "temperature_2m_max,temperature_2m_min,precipitation_probability_max")
                            .queryParam("forecast_days", 1)
                            .build())
                    .retrieve()
                    .bodyToMono(ForecastResponse.class)
                    .block();

            if (forecast == null || forecast.current() == null || forecast.daily() == null) {
                return fallbackWeather(trip, "Live forecast is unavailable right now.");
            }

            return new WeatherResponse(
                    result.name(),
                    forecast.current().temperature2m(),
                    forecast.current().apparentTemperature(),
                    firstOrNull(forecast.daily().temperatureMax()),
                    firstOrNull(forecast.daily().temperatureMin()),
                    firstOrNull(forecast.daily().precipitationProbabilityMax()),
                    weatherLabel(forecast.current().weatherCode()),
                    weatherNote(forecast.current().weatherCode(), firstOrNull(forecast.daily().precipitationProbabilityMax()))
            );
        } catch (Exception ex) {
            log.warn("Falling back to seasonal weather guidance for trip {} destination '{}': {}",
                    tripId, trip.getDestination(), ex.getMessage());
            return fallbackWeather(trip, "Live weather service is temporarily unavailable.");
        }
    }

    private String extractSearchName(String destination) {
        return destination.split(",")[0].trim();
    }

    private <T> T firstOrNull(List<T> values) {
        return values == null || values.isEmpty() ? null : values.getFirst();
    }

    private WeatherResponse fallbackWeather(Trip trip, String reason) {
        String month = trip.getTravelMonth() == null ? "" : trip.getTravelMonth().trim().toLowerCase(Locale.ENGLISH);
        SeasonalWeather seasonal = seasonalWeather(month);
        return new WeatherResponse(
                extractSearchName(trip.getDestination()),
                seasonal.temperatureC(),
                seasonal.apparentTemperatureC(),
                seasonal.maxTemperatureC(),
                seasonal.minTemperatureC(),
                seasonal.precipitationProbabilityMax(),
                seasonal.condition(),
                reason + " Showing seasonal guidance for " + readableMonth(trip.getTravelMonth()) + ": " + seasonal.note()
        );
    }

    private SeasonalWeather seasonalWeather(String month) {
        return switch (month) {
            case "december", "january", "february" -> new SeasonalWeather(
                    22.0, 23.0, 27.0, 17.0, 15,
                    "Pleasant season",
                    "Great for sightseeing and outdoor plans. Keep a light layer for mornings or evenings."
            );
            case "march", "april", "may" -> new SeasonalWeather(
                    31.0, 34.0, 36.0, 26.0, 20,
                    "Warm to hot",
                    "Prioritize outdoor activities early, stay hydrated, and keep sun protection handy."
            );
            case "june", "july", "august", "september" -> new SeasonalWeather(
                    26.0, 28.0, 30.0, 24.0, 75,
                    "Monsoon risk",
                    "Carry rain protection, keep indoor backups ready, and allow buffer time for transport."
            );
            case "october", "november" -> new SeasonalWeather(
                    27.0, 29.0, 31.0, 22.0, 30,
                    "Mostly comfortable",
                    "Good mix of outdoor and city plans. Keep flexible layers and check day-of forecast."
            );
            default -> new SeasonalWeather(
                    null, null, null, null, null,
                    "Forecast unavailable",
                    "Check the local forecast closer to departure and keep plans flexible."
            );
        };
    }

    private String readableMonth(String travelMonth) {
        if (travelMonth == null || travelMonth.isBlank()) {
            return "your travel period";
        }
        return travelMonth.trim();
    }

    private String weatherLabel(Integer code) {
        if (code == null) return "Conditions unavailable";
        return switch (code) {
            case 0 -> "Clear sky";
            case 1, 2, 3 -> "Partly cloudy";
            case 45, 48 -> "Foggy";
            case 51, 53, 55, 56, 57 -> "Drizzle";
            case 61, 63, 65, 66, 67 -> "Rain";
            case 71, 73, 75, 77 -> "Snow";
            case 80, 81, 82 -> "Rain showers";
            case 85, 86 -> "Snow showers";
            case 95, 96, 99 -> "Thunderstorm";
            default -> "Mixed conditions";
        };
    }

    private String weatherNote(Integer code, Integer precipitationProbability) {
        if (code != null && List.of(61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99).contains(code)) {
            return "Keep an umbrella or waterproof layer handy and leave buffer time for road travel.";
        }
        if (precipitationProbability != null && precipitationProbability >= 55) {
            return "There is a decent chance of rain, so keep flexible indoor options and weather-proof packing.";
        }
        if (code != null && List.of(0, 1).contains(code)) {
            return "Conditions look friendly for sightseeing. Prioritize outdoor activities earlier in the day.";
        }
        return "Check conditions before you head out and keep transport and activity plans flexible.";
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record GeocodingResponse(List<GeocodingResult> results) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record GeocodingResult(String name, Double latitude, Double longitude) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record ForecastResponse(Current current, Daily daily) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record Current(
            @com.fasterxml.jackson.annotation.JsonProperty("temperature_2m") Double temperature2m,
            @com.fasterxml.jackson.annotation.JsonProperty("apparent_temperature") Double apparentTemperature,
            @com.fasterxml.jackson.annotation.JsonProperty("weather_code") Integer weatherCode
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record Daily(
            @com.fasterxml.jackson.annotation.JsonProperty("temperature_2m_max") List<Double> temperatureMax,
            @com.fasterxml.jackson.annotation.JsonProperty("temperature_2m_min") List<Double> temperatureMin,
            @com.fasterxml.jackson.annotation.JsonProperty("precipitation_probability_max") List<Integer> precipitationProbabilityMax
    ) {
    }

    private record SeasonalWeather(
            Double temperatureC,
            Double apparentTemperatureC,
            Double maxTemperatureC,
            Double minTemperatureC,
            Integer precipitationProbabilityMax,
            String condition,
            String note
    ) {
    }
}
