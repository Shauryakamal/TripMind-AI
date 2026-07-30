package com.tripmind.api.trip.dto;

import com.tripmind.api.trip.TripType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record TripRequest(
        @NotBlank String destination,
        @NotNull @Min(1) @Max(30) Integer days,
        @NotNull @DecimalMin("1.00") BigDecimal budget,
        @NotBlank @Size(max = 1000) String preferences,
        @NotBlank String travelMonth,
        @NotNull TripType tripType,
        @NotNull @Min(1) @Max(20) Integer totalPeople
) {
}