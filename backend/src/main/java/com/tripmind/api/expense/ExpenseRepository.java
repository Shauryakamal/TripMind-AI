package com.tripmind.api.expense;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    List<Expense> findByTripId(Long tripId);

    Optional<Expense> findByIdAndTripId(Long id, Long tripId);

    void deleteByTripId(Long tripId);
}
