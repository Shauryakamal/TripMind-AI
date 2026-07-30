package com.tripmind.api.trip;

import com.tripmind.api.exception.ResourceNotFoundException;
import com.tripmind.api.expense.Expense;
import com.tripmind.api.expense.ExpensePlanner;
import com.tripmind.api.recommendation.TripPlanRepository;
import com.tripmind.api.trip.dto.TripRequest;
import com.tripmind.api.trip.dto.TripResponse;
import com.tripmind.api.user.CurrentUserService;
import com.tripmind.api.user.User;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TripService {

    private final TripRepository tripRepository;
    private final CurrentUserService currentUserService;
    private final ExpensePlanner expensePlanner;
    private final TripMapper tripMapper;
    private final TripPlanRepository tripPlanRepository;

    public TripService(
            TripRepository tripRepository,
            CurrentUserService currentUserService,
            ExpensePlanner expensePlanner,
            TripMapper tripMapper,
            TripPlanRepository tripPlanRepository
    ) {
        this.tripRepository = tripRepository;
        this.currentUserService = currentUserService;
        this.expensePlanner = expensePlanner;
        this.tripMapper = tripMapper;
        this.tripPlanRepository = tripPlanRepository;
    }

    @Transactional
    public TripResponse create(TripRequest request) {
        User user = currentUserService.currentUser();
        Trip trip = Trip.builder()
                .destination(request.destination())
                .days(request.days())
                .budget(request.budget())
                .preferences(request.preferences())
                .travelMonth(request.travelMonth())
                .tripType(request.tripType())
                .totalPeople(request.totalPeople())
                .user(user)
                .build();
        List<Expense> expenses = expensePlanner.estimateFor(trip);
        trip.getExpenses().addAll(expenses);
        return tripMapper.toResponse(tripRepository.save(trip));
    }

    @Transactional(readOnly = true)
    public List<TripResponse> history() {
        User user = currentUserService.currentUser();
        return tripRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(tripMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public Trip getOwnedTrip(Long tripId) {
        User user = currentUserService.currentUser();
        return tripRepository.findByIdAndUserId(tripId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Trip not found"));
    }

    @Transactional(readOnly = true)
    public TripResponse get(Long tripId) {
        return tripMapper.toResponse(getOwnedTrip(tripId));
    }

    @Transactional
    public TripResponse update(Long tripId, TripRequest request) {
        Trip trip = getOwnedTrip(tripId);
        trip.setDestination(request.destination());
        trip.setDays(request.days());
        trip.setBudget(request.budget());
        trip.setPreferences(request.preferences());
        trip.setTravelMonth(request.travelMonth());
        trip.setTripType(request.tripType());
        trip.setTotalPeople(request.totalPeople());
        trip.getExpenses().clear();
        trip.getExpenses().addAll(expensePlanner.estimateFor(trip));
        tripPlanRepository.deleteByTripId(tripId);
        trip.setPlan(null);
        return tripMapper.toResponse(tripRepository.save(trip));
    }

    @Transactional
    public void delete(Long tripId) {
        Trip trip = getOwnedTrip(tripId);
        tripRepository.delete(trip);
    }
}
