export type Page =
  | "landing"
  | "signin"
  | "signup"
  | "forgot-password"
  | "reset-password"
  | "dashboard"
  | "create-trip"
  | "ai-loading"
  | "trip-detail"
  | "my-trips"
  | "edit-trip"
  | "export"
  | "settings";

export type TripType = "SOLO" | "COUPLE" | "FAMILY" | "FRIENDS";

export type RegisterRequest = {
  name: string;
  email: string;
  password: string;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type AuthResponse = {
  token: string;
  name: string;
  email: string;
  role: string;
};

export type Expense = {
  id: number;
  category: string;
  amount: number;
  actualAmount?: number | null;
  variance?: number | null;
};

export type Trip = {
  id: number;
  destination: string;
  days: number;
  budget: number;
  preferences: string;
  travelMonth: string;
  tripType: TripType;
  totalPeople: number;
  perPersonBudget: number;
  createdAt: string;
  expenses: Expense[];
  planGenerated: boolean;
};

export type TripRequest = {
  destination: string;
  days: number;
  budget: number;
  preferences: string;
  travelMonth: string;
  tripType: TripType;
  totalPeople: number;
};

export type TripPlan = {
  tripId: number;
  itinerary: {
    day: number;
    activities: string[];
  }[];
  hotels: {
    type: string;
    name: string;
    note: string;
  }[];
  foodRecommendations: string[];
  packingChecklist: string[];
  travelTips: string[];
  updatedAt: string;
};

export type WeatherSummary = {
  locationName: string;
  temperatureC: number | null;
  apparentTemperatureC: number | null;
  maxTemperatureC: number | null;
  minTemperatureC: number | null;
  precipitationProbabilityMax: number | null;
  condition: string;
  note: string;
};
