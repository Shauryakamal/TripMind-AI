package com.tripmind.api.expense;

import com.tripmind.api.expense.dto.ActualExpenseUpdateRequest;
import com.tripmind.api.trip.dto.TripResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/trips/{tripId}/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;

    public ExpenseController(ExpenseService expenseService) {
        this.expenseService = expenseService;
    }

    @PutMapping("/{expenseId}/actual")
    public TripResponse updateActual(
            @PathVariable Long tripId,
            @PathVariable Long expenseId,
            @Valid @RequestBody ActualExpenseUpdateRequest request
    ) {
        return expenseService.updateActual(tripId, expenseId, request);
    }
}
