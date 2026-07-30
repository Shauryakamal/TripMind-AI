package com.tripmind.api.expense.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record ActualExpenseUpdateRequest(
        @NotNull @DecimalMin("0.00") BigDecimal actualAmount
) {
}
