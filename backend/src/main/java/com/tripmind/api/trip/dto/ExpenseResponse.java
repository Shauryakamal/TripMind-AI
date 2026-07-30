package com.tripmind.api.trip.dto;

import java.math.BigDecimal;

public record ExpenseResponse(
        Long id,
        String category,
        BigDecimal amount,
        BigDecimal actualAmount,
        BigDecimal variance
) {
}
