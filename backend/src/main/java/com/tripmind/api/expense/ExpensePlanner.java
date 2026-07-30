package com.tripmind.api.expense;

import com.tripmind.api.trip.Trip;
import com.tripmind.api.trip.TripType;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class ExpensePlanner {

    public List<Expense> estimateFor(Trip trip) {
        BigDecimal budget = trip.getBudget();
        int people = trip.getTotalPeople() == null || trip.getTotalPeople() < 1 ? 1 : trip.getTotalPeople();
        TripType tripType = trip.getTripType() == null ? (people == 1 ? TripType.SOLO : TripType.FRIENDS) : trip.getTripType();

        BigDecimal hotelRatio = tripType == TripType.FAMILY ? new BigDecimal("0.45") : new BigDecimal("0.40");
        BigDecimal foodRatio = people >= 4 ? new BigDecimal("0.22") : new BigDecimal("0.20");
        BigDecimal transportRatio = people >= 4 ? new BigDecimal("0.18") : new BigDecimal("0.15");
        BigDecimal activitiesRatio = new BigDecimal("0.15");
        BigDecimal shoppingRatio = new BigDecimal("0.05");

        return List.of(
                expense(trip, ExpenseCategory.HOTEL, budget.multiply(hotelRatio)),
                expense(trip, ExpenseCategory.FOOD, budget.multiply(foodRatio)),
                expense(trip, ExpenseCategory.TRANSPORT, budget.multiply(transportRatio)),
                expense(trip, ExpenseCategory.ACTIVITIES, budget.multiply(activitiesRatio)),
                expense(trip, ExpenseCategory.SHOPPING, budget.multiply(shoppingRatio))
        );
    }

    private Expense expense(Trip trip, ExpenseCategory category, BigDecimal amount) {
        return Expense.builder()
                .trip(trip)
                .category(category)
                .amount(amount.setScale(2, RoundingMode.HALF_UP))
                .build();
    }
}
