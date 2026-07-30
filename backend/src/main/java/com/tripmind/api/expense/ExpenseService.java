package com.tripmind.api.expense;

import com.tripmind.api.exception.ResourceNotFoundException;
import com.tripmind.api.expense.dto.ActualExpenseUpdateRequest;
import com.tripmind.api.trip.Trip;
import com.tripmind.api.trip.TripMapper;
import com.tripmind.api.trip.TripService;
import com.tripmind.api.trip.dto.TripResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ExpenseService {

    private final TripService tripService;
    private final ExpenseRepository expenseRepository;
    private final TripMapper tripMapper;

    public ExpenseService(TripService tripService, ExpenseRepository expenseRepository, TripMapper tripMapper) {
        this.tripService = tripService;
        this.expenseRepository = expenseRepository;
        this.tripMapper = tripMapper;
    }

    @Transactional
    public TripResponse updateActual(Long tripId, Long expenseId, ActualExpenseUpdateRequest request) {
        Trip trip = tripService.getOwnedTrip(tripId);
        Expense expense = expenseRepository.findByIdAndTripId(expenseId, tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Expense not found"));
        expense.setActualAmount(request.actualAmount());
        expenseRepository.save(expense);
        return tripMapper.toResponse(trip);
    }
}
