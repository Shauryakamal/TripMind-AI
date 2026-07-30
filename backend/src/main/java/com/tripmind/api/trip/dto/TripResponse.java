package com.tripmind.api.trip.dto;

import com.tripmind.api.trip.TripType;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record TripResponse(
        Long id,
        String destination,
        Integer days,
        BigDecimal budget,
        String preferences,
        String travelMonth,
        TripType tripType,
        Integer totalPeople,
        BigDecimal perPersonBudget,
        Instant createdAt,
        List<ExpenseResponse> expenses,
        boolean planGenerated
) {
}