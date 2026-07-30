# TripMind AI

TripMind AI is an authenticated travel-planning platform that turns a destination, budget, travel dates, preferences, and group type into a practical, export-ready trip plan.

## Features

- JWT-based registration and sign-in
- Trip creation, editing, deletion, and history
- AI-generated itineraries, hotel suggestions, food recommendations, packing lists, and travel tips
- Automatic budget allocation and actual-expense tracking
- Live weather guidance with seasonal fallback
- PDF trip reports and Excel workbooks

## Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Java 21, Spring Boot 3, Spring Security, JPA/Hibernate
- **Database:** PostgreSQL
- **AI:** Google Gemini API (with a local sample-plan fallback)

## Run locally

### 1. Start PostgreSQL

```bash
cd backend
docker compose up -d
```

### 2. Configure the backend

Copy `backend/.env.example` into your preferred local environment configuration and set a secure `JWT_SECRET`. Add `GEMINI_API_KEY` to use live AI generation; otherwise the app returns a sample plan.

### 3. Start the backend

```bash
cd backend
mvn spring-boot:run
```

The API and Swagger UI are available at `http://localhost:8080/api/swagger-ui/index.html`.

### 4. Start the frontend

```bash
cd frontend
pnpm install
pnpm dev
```

Set `VITE_API_BASE_URL=/api` in `frontend/.env` when needed.

## Security

Never commit real API keys, JWT secrets, database credentials, `.env` files, or generated build folders. Use environment variables for all secrets.
