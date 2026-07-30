package com.tripmind.api.recommendation;

import com.tripmind.api.trip.Trip;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TripPlan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "trip_id", unique = true)
    private Trip trip;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String itineraryJson;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String hotelsJson;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String foodJson;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String packingJson;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String tipsJson;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String rawAiResponse;

    @Column(nullable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
