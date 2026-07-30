import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  Trip,
  TripPlan,
  TripRequest,
  WeatherSummary,
} from "./types";

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  "/api";

// ─── Core request helper ─────────────────────────────────────────────────────

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (
    !headers.has("Content-Type") &&
    options.body &&
    !(options.body instanceof FormData)
  ) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const text = await response.text();
    let message = `Request failed with status ${response.status}`;
    try {
      const parsed = JSON.parse(text);
      message = parsed.message ?? parsed.error ?? message;
    } catch {
      if (text) message = text;
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

// ─── File download helper ────────────────────────────────────────────────────

async function download(
  path: string,
  filename: string,
  token: string,
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error(`Download failed with status ${response.status}`);
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}

// ─── Coerce BigDecimal fields from Java to JS number ────────────────────────
// Spring Boot serializes BigDecimal as a JSON number (e.g. 120000.00).
// We normalize to plain JS number so currency.format() and arithmetic work.

function normalizeTrip(raw: unknown): Trip {
  const t = raw as Record<string, unknown>;
  return {
    ...(t as Trip),
    budget: Number(t.budget),
    totalPeople: Number(t.totalPeople),
    perPersonBudget: Number(t.perPersonBudget),
    expenses: ((t.expenses as unknown[]) ?? []).map((e) => {
      const ex = e as Record<string, unknown>;
      return {
        ...(ex as Trip["expenses"][0]),
        amount: Number(ex.amount),
        actualAmount:
          ex.actualAmount === null || ex.actualAmount === undefined
            ? null
            : Number(ex.actualAmount),
        variance:
          ex.variance === null || ex.variance === undefined
            ? null
            : Number(ex.variance),
      };
    }),
  };
}

function normalizeWeather(raw: unknown): WeatherSummary {
  const weather = raw as Record<string, unknown>;
  return {
    locationName: String(weather.locationName ?? ""),
    temperatureC:
      weather.temperatureC === null || weather.temperatureC === undefined
        ? null
        : Number(weather.temperatureC),
    apparentTemperatureC:
      weather.apparentTemperatureC === null ||
      weather.apparentTemperatureC === undefined
        ? null
        : Number(weather.apparentTemperatureC),
    maxTemperatureC:
      weather.maxTemperatureC === null || weather.maxTemperatureC === undefined
        ? null
        : Number(weather.maxTemperatureC),
    minTemperatureC:
      weather.minTemperatureC === null || weather.minTemperatureC === undefined
        ? null
        : Number(weather.minTemperatureC),
    precipitationProbabilityMax:
      weather.precipitationProbabilityMax === null ||
      weather.precipitationProbabilityMax === undefined
        ? null
        : Number(weather.precipitationProbabilityMax),
    condition: String(weather.condition ?? ""),
    note: String(weather.note ?? ""),
  };
}
// ─── Public API surface ───────────────────────────────────────────────────────

export const api = {
  baseUrl: API_BASE_URL,

  register(input: RegisterRequest) {
    return request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  login(input: LoginRequest) {
    return request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async getTrips(token: string): Promise<Trip[]> {
    const raw = await request<unknown[]>("/trips", {}, token);
    return raw.map(normalizeTrip);
  },

  async getTrip(tripId: number, token: string): Promise<Trip> {
    const raw = await request<unknown>(`/trips/${tripId}`, {}, token);
    return normalizeTrip(raw);
  },

  async createTrip(input: TripRequest, token: string): Promise<Trip> {
    const raw = await request<unknown>(
      "/trips",
      { method: "POST", body: JSON.stringify(input) },
      token,
    );
    return normalizeTrip(raw);
  },

  async updateTrip(
    tripId: number,
    input: TripRequest,
    token: string,
  ): Promise<Trip> {
    const raw = await request<unknown>(
      `/trips/${tripId}`,
      { method: "PUT", body: JSON.stringify(input) },
      token,
    );
    return normalizeTrip(raw);
  },

  async updateActualExpense(
    tripId: number,
    expenseId: number,
    actualAmount: number,
    token: string,
  ): Promise<Trip> {
    const raw = await request<unknown>(
      `/trips/${tripId}/expenses/${expenseId}/actual`,
      {
        method: "PUT",
        body: JSON.stringify({ actualAmount }),
      },
      token,
    );
    return normalizeTrip(raw);
  },

  deleteTrip(tripId: number, token: string) {
    return request<void>(`/trips/${tripId}`, { method: "DELETE" }, token);
  },

  generatePlan(tripId: number, token: string) {
    return request<TripPlan>(
      `/trips/${tripId}/plan/generate`,
      { method: "POST" },
      token,
    );
  },

  getPlan(tripId: number, token: string) {
    return request<TripPlan>(`/trips/${tripId}/plan`, {}, token);
  },

  async getWeather(tripId: number, token: string): Promise<WeatherSummary> {
    const raw = await request<unknown>(`/trips/${tripId}/weather`, {}, token);
    return normalizeWeather(raw);
  },

  downloadPdf(tripId: number, token: string) {
    return download(
      `/trips/${tripId}/export/pdf`,
      `tripmind-plan-${tripId}.pdf`,
      token,
    );
  },

  downloadExcel(tripId: number, token: string) {
    return download(
      `/trips/${tripId}/export/excel`,
      `tripmind-plan-${tripId}.xlsx`,
      token,
    );
  },
};
