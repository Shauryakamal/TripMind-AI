package com.tripmind.api.weather.dto;

public record WeatherResponse(
        String locationName,
        Double temperatureC,
        Double apparentTemperatureC,
        Double maxTemperatureC,
        Double minTemperatureC,
        Integer precipitationProbabilityMax,
        String condition,
        String note
) {
}
