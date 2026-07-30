# TripMind AI Backend

Spring Boot 3 monolith for an AI-powered smart travel planner.

## Run Locally

Prerequisites:

- Java 21
- Maven 3.9+
- Docker Desktop, or PostgreSQL database named `tripmind`

```bash
cd backend
docker compose up -d
mvn spring-boot:run
```

Useful environment variables:

```bash
DB_URL=jdbc:postgresql://localhost:5432/tripmind
DB_USERNAME=postgres
DB_PASSWORD=postgres
JWT_SECRET=replace-with-a-long-random-secret
GEMINI_API_KEY=your-key
```

If `GEMINI_API_KEY` is empty, the app returns a sample generated plan so the backend can be tested without an AI key.

## First API Slice

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/trips`
- `POST /api/trips`
- `GET /api/trips/{id}/plan`
- `POST /api/trips/{id}/plan/generate`
- `GET /api/trips/{id}/export/excel`
- `GET /api/trips/{id}/export/pdf`

Swagger UI:

```text
http://localhost:8080/api/swagger-ui/index.html
```

## Suggested Test Flow

1. Register or login and copy the JWT token.
2. Create a trip with destination, days, budget, month, and preferences.
3. Generate the AI plan for that trip.
4. Download Excel or PDF exports.

Example trip payload:

```json
{
  "destination": "Goa",
  "days": 5,
  "budget": 20000,
  "preferences": "Beaches, nightlife",
  "travelMonth": "December"
}
```
