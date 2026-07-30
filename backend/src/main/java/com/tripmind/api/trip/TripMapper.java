package com.tripmind.api.trip;

import com.tripmind.api.expense.Expense;
import com.tripmind.api.trip.dto.ExpenseResponse;
import com.tripmind.api.trip.dto.TripResponse;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import org.springframework.stereotype.Component;

@Component
public class TripMapper {

    public TripResponse toResponse(Trip trip) {
        int totalPeople = resolveTotalPeople(trip);
        TripType tripType = resolveTripType(trip, totalPeople);
        BigDecimal perPersonBudget = trip.getBudget()
                .divide(BigDecimal.valueOf(totalPeople), 2, RoundingMode.HALF_UP);

        return new TripResponse(
                trip.getId(),
                trip.getDestination(),
                trip.getDays(),
                trip.getBudget(),
                trip.getPreferences(),
                trip.getTravelMonth(),
                tripType,
                totalPeople,
                perPersonBudget,
                trip.getCreatedAt(),
                trip.getExpenses().stream()
                        .sorted(Comparator.comparing(expense -> expense.getCategory().name()))
                        .map(this::toExpenseResponse)
                        .toList(),
                trip.getPlan() != null
        );
    }

    private ExpenseResponse toExpenseResponse(Expense expense) {
        BigDecimal actualAmount = expense.getActualAmount();
        BigDecimal variance = actualAmount == null ? null : actualAmount.subtract(expense.getAmount());
        return new ExpenseResponse(
                expense.getId(),
                expense.getCategory().name(),
                expense.getAmount(),
                actualAmount,
                variance
        );
    }

    private int resolveTotalPeople(Trip trip) {
        if (trip.getTotalPeople() == null || trip.getTotalPeople() < 1) {
            return 1;
        }
        return trip.getTotalPeople();
    }

    private TripType resolveTripType(Trip trip, int totalPeople) {
        if (trip.getTripType() != null) {
            return trip.getTripType();
        }
        if (totalPeople == 1) {
            return TripType.SOLO;
        }
        if (totalPeople == 2) {
            return TripType.COUPLE;
        }
        return TripType.FRIENDS;
    }
}
