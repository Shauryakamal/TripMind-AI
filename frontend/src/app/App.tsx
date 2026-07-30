import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Bell,
  Calendar,
  Check,
  CheckSquare,
  ChevronRight,
  Clock,
  CloudRain,
  Coffee,
  Compass,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  Globe,
  Home,
  Hotel,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Package,
  Plane,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  Sun,
  TrendingUp,
  User,
  Users,
  UtensilsCrossed,
  Wallet,
  Thermometer,
  X,
  Zap,
} from "lucide-react";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "./lib/api";
import type { AuthResponse, Page, Trip, TripPlan, TripRequest, TripType, WeatherSummary } from "./lib/types";
const GOLD = "#c8a86b";
const NAVY = "#07101f";
const CARD = "#0d1a2e";
const SURFACE = "#122035";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const destinationImages: Record<string, string> = {
  Goa: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&h=800&fit=crop&auto=format",
  Bali: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1200&h=800&fit=crop&auto=format",
  Paris: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200&h=800&fit=crop&auto=format",
  Dubai: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&h=800&fit=crop&auto=format",
  Manali: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1200&h=800&fit=crop&auto=format",
  Maldives: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=1200&h=800&fit=crop&auto=format",
};

type RouterCtx = {
  page: Page;
  navigate: (page: Page, options?: { tripId?: number }) => void;
  selectedTripId: number | null;
};

type Session = AuthResponse | null;

type AppCtx = {
  session: Session;
  token: string | null;
  trips: Trip[];
  plans: Record<number, TripPlan>;
  loadingTrips: boolean;
  authLoading: boolean;
  pageError: string | null;
  currentTrip: Trip | null;
  currentPlan: TripPlan | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => void;
  refreshTrips: () => Promise<void>;
  createTrip: (input: TripRequest) => Promise<Trip>;
  updateTrip: (tripId: number, input: TripRequest) => Promise<Trip>;
  updateActualExpense: (
    tripId: number,
    expenseId: number,
    actualAmount: number,
  ) => Promise<Trip>;
  deleteTrip: (tripId: number) => Promise<void>;
  generatePlan: (tripId: number) => Promise<TripPlan>;
  loadPlan: (tripId: number) => Promise<TripPlan | null>;
  downloadPdf: (tripId: number) => Promise<void>;
  downloadExcel: (tripId: number) => Promise<void>;
  setPageError: (value: string | null) => void;
};

const RouterContext = createContext<RouterCtx>({
  page: "landing",
  navigate: () => {},
  selectedTripId: null,
});
const AppContext = createContext<AppCtx | null>(null);

function useRouter() {
  return useContext(RouterContext);
}

function useAppState() {
  const value = useContext(AppContext);
  if (!value) {
    throw new Error("App state is unavailable");
  }
  return value;
}

function destinationLabel(destination: string) {
  return destination.split(",")[0].trim();
}

function tripTitle(trip: Trip) {
  return `${destinationLabel(trip.destination)} Escape`;
}

function tripTypeLabel(type: TripType) {
  switch (type) {
    case "SOLO":
      return "Solo";
    case "COUPLE":
      return "Couple";
    case "FAMILY":
      return "Family";
    case "FRIENDS":
      return "Friends";
    default:
      return type;
  }
}

function destinationImage(destination: string) {
  const key = destinationLabel(destination);
  return destinationImages[key] ?? "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200&h=800&fit=crop&auto=format";
}

function preferenceTags(preferences: string) {
  return preferences
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function tripWeatherSuggestions(weather: WeatherSummary | null) {
  if (!weather) {
    return [];
  }

  const suggestions: string[] = [];
  const rain = weather.precipitationProbabilityMax ?? 0;
  const maxTemp = weather.maxTemperatureC ?? weather.temperatureC ?? 0;
  const minTemp = weather.minTemperatureC ?? weather.temperatureC ?? 0;

  if (rain >= 50) {
    suggestions.push("Carry an umbrella or rain jacket and keep indoor backup plans ready.");
  }
  if (maxTemp >= 32) {
    suggestions.push("Plan outdoor sightseeing early or late and keep water handy during the day.");
  }
  if (minTemp <= 12) {
    suggestions.push("Pack a light jacket for cooler mornings and evenings.");
  }
  if (!suggestions.length) {
    suggestions.push("The forecast looks comfortable for regular sightseeing and flexible outdoor plans.");
  }

  return suggestions.slice(0, 2);
}

function weatherAccent(condition: string) {
  const value = condition.toLowerCase();
  if (value.includes("rain") || value.includes("storm")) {
    return {
      icon: CloudRain,
      color: "#60a5fa",
      bg: "bg-[#3b82f6]/10",
      border: "border-[#3b82f6]/20",
      text: "text-[#93c5fd]",
    };
  }

  return {
    icon: Sun,
    color: GOLD,
    bg: "bg-[#c8a86b]/10",
    border: "border-[#c8a86b]/20",
    text: "text-[#c8a86b]",
  };
}

function openGoogleSearch(query: string) {
  const url = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

function useReveal(threshold = 0.1) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
      }
    }, { threshold });
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, visible };
}

function reveal(visible: boolean, delay = 0): { className: string; style: CSSProperties } {
  return {
    className: `transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`,
    style: { transitionDelay: `${delay}ms` },
  };
}

function GoldBtn({
  children,
  onClick,
  full = false,
  size = "md",
  disabled = false,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  full?: boolean;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const px = size === "lg" ? "px-8 py-4 text-base" : size === "sm" ? "px-4 py-2 text-xs" : "px-6 py-3 text-sm";
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`${px} ${full ? "w-full" : ""} rounded-full bg-[#c8a86b] text-[#07101f] font-semibold transition-all shadow-[0_0_32px_rgba(200,168,107,0.3)] flex items-center justify-center gap-2 font-['DM_Sans'] ${disabled ? "opacity-60 cursor-not-allowed" : "hover:bg-[#d4b97a] hover:shadow-[0_0_48px_rgba(200,168,107,0.45)]"}`}
    >
      {children}
    </button>
  );
}

function GhostBtn({
  children,
  onClick,
  full = false,
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  full?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`${full ? "w-full" : ""} px-6 py-3 rounded-full border border-[#c8a86b]/25 text-[#c8a86b] text-sm font-semibold transition-colors font-['DM_Sans'] flex items-center justify-center gap-2 ${disabled ? "opacity-60 cursor-not-allowed" : "hover:bg-[#c8a86b]/8"}`}
    >
      {children}
    </button>
  );
}

function InputField({
  label,
  type = "text",
  placeholder,
  icon,
  value,
  onChange,
  hint,
}: {
  label: string;
  type?: string;
  placeholder?: string;
  icon?: ReactNode;
  value?: string;
  onChange?: (value: string) => void;
  hint?: string;
}) {
  const [show, setShow] = useState(false);
  const inputType = type === "password" ? (show ? "text" : "password") : type;

  return (
    <div>
      <label className="block text-xs font-semibold text-[#7a8da8] mb-2 font-['DM_Sans'] tracking-wide uppercase">{label}</label>
      <div className="relative flex items-center">
        {icon ? <span className="absolute left-4 text-[#c8a86b]/50">{icon}</span> : null}
        <input
          type={inputType}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          className={`w-full ${icon ? "pl-11" : "pl-4"} ${type === "password" ? "pr-11" : "pr-4"} py-3.5 rounded-xl border border-[#c8a86b]/15 bg-[#122035]/70 text-[#e8dfd0] placeholder-[#7a8da8]/50 text-sm font-['DM_Sans'] focus:outline-none focus:border-[#c8a86b]/40 focus:bg-[#122035] transition-all`}
        />
        {type === "password" ? (
          <button type="button" onClick={() => setShow((value) => !value)} className="absolute right-4 text-[#7a8da8] hover:text-[#c8a86b] transition-colors">
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        ) : null}
      </div>
      {hint ? <p className="text-xs text-[#7a8da8]/60 mt-1.5 font-['DM_Sans']">{hint}</p> : null}
    </div>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div className="w-5 h-px bg-[#c8a86b]" />
      <span className="text-xs tracking-widest uppercase text-[#c8a86b] font-semibold font-['DM_Sans']">{children}</span>
    </div>
  );
}

function StatusBadge({ generated }: { generated: boolean }) {
  return (
    <span
      className="text-[10px] px-2.5 py-1 rounded-full font-semibold font-['DM_Sans']"
      style={{
        color: generated ? "#10b981" : "#3b82f6",
        background: generated ? "#10b98115" : "#3b82f615",
        border: generated ? "1px solid #10b98130" : "1px solid #3b82f630",
      }}
    >
      {generated ? "Plan ready" : "Draft"}
    </span>
  );
}

function PageAlert() {
  const { pageError, setPageError } = useAppState();

  if (!pageError) {
    return null;
  }

  return (
    <div className="mb-6 rounded-2xl border border-red-500/20 bg-red-500/8 px-4 py-3 flex items-start gap-3">
      <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
      <div className="flex-1">
        <div className="text-sm text-red-200 font-['DM_Sans']">{pageError}</div>
      </div>
      <button onClick={() => setPageError(null)} className="text-red-300 hover:text-white transition-colors">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

function AuthShell({ children, side }: { children: ReactNode; side?: ReactNode }) {
  const { navigate } = useRouter();

  return (
    <div className="min-h-screen bg-[#07101f] flex">
      <div className="hidden lg:flex flex-col flex-1 relative overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200&h=1600&fit=crop&auto=format"
          alt="Travel"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#07101f]/80 via-[#07101f]/40 to-[#07101f]/60" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07101f] via-transparent to-transparent" />
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#c8a86b]/8 rounded-full blur-[120px]" />
        <div className="relative z-10 p-10">
          <button onClick={() => navigate("landing")} className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#c8a86b]/10 border border-[#c8a86b]/30 flex items-center justify-center">
              <Plane className="w-4 h-4 text-[#c8a86b] -rotate-45" />
            </div>
            <span className="text-xl font-semibold text-white" style={{ fontFamily: "'Bodoni Moda', serif" }}>
              TripMind<span className="text-[#c8a86b]"> AI</span>
            </span>
          </button>
        </div>
        <div className="relative z-10 flex-1 flex items-center px-10">
          {side ?? (
            <div className="max-w-sm">
              <h2 className="text-4xl font-semibold text-white mb-4 leading-tight" style={{ fontFamily: "'Bodoni Moda', serif" }}>
                The future of
                <br />
                <span className="italic text-[#c8a86b]">travel planning.</span>
              </h2>
              <p className="text-[#7a8da8] font-['DM_Sans'] font-light leading-relaxed">
                AI-crafted itineraries, hotel picks, expense breakdowns and export-ready plans all in under 30 seconds.
              </p>
              <div className="mt-8 flex items-center gap-4">
                {[
                  { value: "50K+", label: "Trips planned" },
                  { value: "4.9", label: "Avg. rating" },
                  { value: "120+", label: "Destinations" },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="text-lg font-semibold text-[#c8a86b] font-['DM_Mono']">{item.value}</div>
                    <div className="text-[11px] text-[#7a8da8] font-['DM_Sans']">{item.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="w-full lg:w-[480px] flex flex-col items-center justify-center px-8 py-12 relative">
        <div className="lg:hidden mb-10">
          <button onClick={() => navigate("landing")} className="flex items-center gap-2.5">
            <Plane className="w-4 h-4 text-[#c8a86b] -rotate-45" />
            <span className="text-xl font-semibold text-white" style={{ fontFamily: "'Bodoni Moda', serif" }}>
              TripMind<span className="text-[#c8a86b]"> AI</span>
            </span>
          </button>
        </div>
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { page, navigate } = useRouter();
  const items: { id: Page; label: string; icon: typeof Home }[] = [
    { id: "dashboard", label: "Dashboard", icon: Home },
    { id: "my-trips", label: "My Trips", icon: MapPin },
    { id: "create-trip", label: "Create Trip", icon: Plus },
    { id: "export", label: "Exports", icon: Download },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const content = (
    <>
      <div className="px-6 py-5 border-b border-[#c8a86b]/8">
        <button onClick={() => navigate("landing")} className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#c8a86b]/10 border border-[#c8a86b]/25 flex items-center justify-center">
            <Plane className="w-3.5 h-3.5 text-[#c8a86b] -rotate-45" />
          </div>
          <span className="text-base font-semibold text-white" style={{ fontFamily: "'Bodoni Moda', serif" }}>
            TripMind<span className="text-[#c8a86b]"> AI</span>
          </span>
        </button>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {items.map(({ id, label, icon: Icon }) => {
          const active = page === id;
          return (
            <button
              key={id}
              onClick={() => {
                navigate(id);
                onClose();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all font-['DM_Sans'] ${
                active
                  ? "bg-[#c8a86b]/12 text-[#c8a86b] font-semibold border border-[#c8a86b]/20"
                  : "text-[#7a8da8] hover:text-[#e8dfd0] hover:bg-white/4"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </button>
          );
        })}
      </nav>
    </>
  );

  return (
    <>
      <aside className="hidden lg:flex flex-col fixed left-0 top-0 h-full w-[220px] bg-[#0d1a2e] border-r border-[#c8a86b]/8 z-40">
        {content}
      </aside>
      {open ? (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" onClick={onClose}>
          <aside className="h-full w-[280px] bg-[#0d1a2e] border-r border-[#c8a86b]/8" onClick={(event) => event.stopPropagation()}>
            {content}
          </aside>
        </div>
      ) : null}
    </>
  );
}

function AppShell({ title, children }: { title: string; children: ReactNode }) {
  const { session, signOut } = useAppState();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#07101f] text-white">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="lg:pl-[220px]">
        <header className="sticky top-0 z-30 border-b border-[#c8a86b]/8 bg-[#07101f]/85 backdrop-blur-xl">
          <div className="px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button onClick={() => setOpen(true)} className="lg:hidden text-[#e8dfd0] hover:text-white">
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <div className="text-xl font-semibold text-white" style={{ fontFamily: "'Bodoni Moda', serif" }}>{title}</div>
                <div className="text-xs text-[#7a8da8] font-['DM_Sans']">Trip planning workspace</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden md:flex items-center gap-2 px-3 py-2 rounded-full bg-[#122035]/60 border border-[#c8a86b]/10 text-[#7a8da8]">
                <Search className="w-4 h-4" />
                <span className="text-xs font-['DM_Sans']">Search trips</span>
              </div>
              <button className="w-10 h-10 rounded-full border border-[#c8a86b]/10 bg-[#122035]/60 flex items-center justify-center text-[#7a8da8] hover:text-white transition-colors">
                <Bell className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-3 rounded-full bg-[#122035]/60 border border-[#c8a86b]/10 pl-3 pr-2 py-1.5">
                <div>
                  <div className="text-xs text-white font-semibold font-['DM_Sans']">{session?.name ?? "Traveler"}</div>
                  <div className="text-[10px] text-[#7a8da8] font-['DM_Sans']">{session?.email ?? ""}</div>
                </div>
                <button onClick={signOut} className="w-8 h-8 rounded-full bg-gradient-to-br from-[#c8a86b] to-[#10b981] flex items-center justify-center text-[#07101f]">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}

function LandingNav() {
  const { navigate } = useRouter();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = ["Features", "How it works", "Destinations", "Pricing"];

  return (
    <header className={`fixed top-0 inset-x-0 z-40 transition-all ${scrolled ? "bg-[#07101f]/88 backdrop-blur-xl border-b border-[#c8a86b]/8" : "bg-transparent"}`}>
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#c8a86b]/10 border border-[#c8a86b]/25 flex items-center justify-center">
            <Plane className="w-3.5 h-3.5 text-[#c8a86b] -rotate-45" />
          </div>
          <span className="text-base font-semibold text-white" style={{ fontFamily: "'Bodoni Moda', serif" }}>
            TripMind<span className="text-[#c8a86b]"> AI</span>
          </span>
        </div>
        <nav className="hidden md:flex items-center gap-8">
          {links.map((link) => (
            <a key={link} href={`#${link.toLowerCase().replaceAll(" ", "-")}`} className="text-sm text-[#e8dfd0]/60 hover:text-[#c8a86b] transition-colors font-['DM_Sans']">
              {link}
            </a>
          ))}
        </nav>
        <div className="hidden md:flex items-center gap-3">
          <button onClick={() => navigate("signin")} className="text-sm text-[#e8dfd0]/60 hover:text-white transition-colors px-3 py-1.5 font-['DM_Sans']">
            Sign in
          </button>
          <GoldBtn onClick={() => navigate("signup")} size="sm">Start planning</GoldBtn>
        </div>
        <button onClick={() => setOpen((value) => !value)} className="md:hidden text-white p-1">
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>
      {open ? (
        <div className="md:hidden px-6 pb-5 bg-[#07101f]/95 backdrop-blur-xl border-b border-[#c8a86b]/8">
          <div className="flex flex-col gap-4">
            {links.map((link) => (
              <a key={link} href={`#${link.toLowerCase().replaceAll(" ", "-")}`} className="text-[#e8dfd0]/70 text-sm font-['DM_Sans']">
                {link}
              </a>
            ))}
            <GoldBtn onClick={() => navigate("signup")} full>Start planning free</GoldBtn>
          </div>
        </div>
      ) : null}
    </header>
  );
}

function HeroSection() {
  const { navigate } = useRouter();

  return (
    <section className="relative min-h-screen overflow-hidden bg-[#07101f]">
      <img
        src="https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1800&h=1400&fit=crop&auto=format"
        alt=""
        className="absolute inset-0 w-full h-full object-cover opacity-12 scale-105"
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(200,168,107,0.14),transparent_35%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,rgba(16,185,129,0.08),transparent_25%)]" />
      <LandingNav />
      <div className="relative max-w-7xl mx-auto px-6 pt-36 pb-20 min-h-screen flex items-center">
        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-16 items-center w-full">
          <div>
            <SectionLabel>AI-Powered Travel Planning</SectionLabel>
            <h1 className="text-5xl md:text-7xl font-semibold text-white leading-[0.92]" style={{ fontFamily: "'Bodoni Moda', serif" }}>
              Plan smarter
              <br />
              trips with
              <br />
              <span className="italic text-[#c8a86b]">AI.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-[#7a8da8] font-['DM_Sans'] font-light leading-relaxed">
              From destination to departure, TripMind AI crafts personalized itineraries, hotel picks, food trails, expense plans, and export-ready reports in seconds.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <GoldBtn onClick={() => navigate("signup")} size="lg">
                Plan your first trip
                <ArrowRight className="w-4 h-4" />
              </GoldBtn>
              <GhostBtn onClick={() => navigate("signin")}>See it in action</GhostBtn>
            </div>
            <div className="mt-12 flex flex-wrap gap-8">
              {[
                { value: "50K+", label: "Trips planned" },
                { value: "4.9", label: "Avg. rating" },
                { value: "120+", label: "Destinations" },
                { value: "<30s", label: "Delivery time" },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="text-xl font-semibold text-[#c8a86b] font-['DM_Mono']">{stat.value}</div>
                  <div className="text-xs text-[#7a8da8] font-['DM_Sans']">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative">
            <div className="absolute -top-12 -right-8 w-44 h-44 bg-[#c8a86b]/12 rounded-full blur-[100px]" />
            <div className="absolute -bottom-14 -left-8 w-40 h-40 bg-[#10b981]/10 rounded-full blur-[100px]" />
            <div className="relative rounded-[28px] border border-[#c8a86b]/12 bg-[#0d1a2e]/75 backdrop-blur-xl p-5 shadow-[0_40px_120px_rgba(0,0,0,0.45)]">
              <div className="rounded-3xl border border-[#c8a86b]/10 bg-[#122035]/80 p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-sm text-[#7a8da8] font-['DM_Sans']">AI trip preview</div>
                    <div className="text-lg font-semibold text-white font-['DM_Sans']">Goa, December</div>
                  </div>
                  <span className="text-[10px] px-2.5 py-1 rounded-full bg-[#10b981]/10 text-[#10b981] border border-[#10b981]/20 font-['DM_Sans'] font-semibold">
                    Live plan
                  </span>
                </div>
                <div className="space-y-3">
                  {[
                    "Water sports at Baga Beach",
                    "Vagator sunset and Chapora Fort",
                    "Old Goa heritage and Fontainhas",
                    "Budget-aware hotel and food picks",
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-3 p-3 rounded-2xl bg-[#0d1a2e]/70 border border-[#c8a86b]/8">
                      <div className="w-8 h-8 rounded-xl bg-[#c8a86b]/12 flex items-center justify-center text-[#c8a86b]">
                        <Check className="w-4 h-4" />
                      </div>
                      <span className="text-sm text-[#e8dfd0]/80 font-['DM_Sans']">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function TrustStrip() {
  const items = [
    { icon: Shield, label: "Privacy first" },
    { icon: Sparkles, label: "Powered by AI" },
    { icon: Globe, label: "120+ destinations" },
    { icon: Star, label: "4.9 rating" },
    { icon: FileDown, label: "PDF & Excel export" },
  ];

  return (
    <div className="border-y border-[#c8a86b]/8 bg-[#0d1a2e]/50">
      <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center gap-6 justify-between">
        {items.map(({ icon: Icon, label }) => (
          <div key={label} className="flex items-center gap-2 text-xs text-[#7a8da8] font-['DM_Sans']">
            <Icon className="w-3.5 h-3.5 text-[#c8a86b]" />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}

function FeaturesSection() {
  const { ref, visible } = useReveal();
  const cards = [
    { icon: Sparkles, title: "AI day-wise itineraries", desc: "Personalized plans tuned to your destination, travel style, and duration.", color: "#c8a86b" },
    { icon: Hotel, title: "Hotel recommendations", desc: "Budget-aware stay suggestions with useful notes, not random links.", color: "#10b981" },
    { icon: UtensilsCrossed, title: "Food discovery", desc: "Local dishes, smart picks, and practical meal ideas for every trip.", color: "#f97316" },
    { icon: CheckSquare, title: "Smart packing checklist", desc: "Contextual packing guidance based on climate and activities.", color: "#3b82f6" },
    { icon: BarChart3, title: "Expense planning", desc: "See where your budget is likely to go before the trip even starts.", color: "#8b5cf6" },
    { icon: FileText, title: "PDF & Excel export", desc: "Download the complete plan in formats you can actually use.", color: "#c8a86b" },
  ];

  return (
    <section id="features" ref={ref as React.RefObject<HTMLElement>} className="py-28 max-w-7xl mx-auto px-6">
      <div {...reveal(visible)} className={reveal(visible).className} style={reveal(visible).style}>
        <SectionLabel>Core features</SectionLabel>
        <h2 className="text-4xl lg:text-5xl font-semibold text-white mb-4 max-w-2xl leading-tight" style={{ fontFamily: "'Bodoni Moda', serif" }}>
          Everything a perfect trip needs
        </h2>
        <p className="text-[#7a8da8] max-w-xl text-lg font-['DM_Sans'] font-light">
          Six intelligent layers of planning that transform raw preferences into a travel-ready experience.
        </p>
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-12">
        {cards.map((card, index) => {
          const Icon = card.icon;
          const revealState = reveal(visible, index * 90);
          return (
            <div key={card.title} className={revealState.className} style={revealState.style}>
              <div className="rounded-2xl border border-[#c8a86b]/10 bg-[#0d1a2e]/60 p-6 hover:border-[#c8a86b]/20 transition-all h-full">
                <div className="w-12 h-12 rounded-2xl mb-5 flex items-center justify-center" style={{ background: `${card.color}15`, color: card.color }}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-white mb-2 font-['DM_Sans']">{card.title}</h3>
                <p className="text-sm text-[#7a8da8] leading-relaxed font-['DM_Sans']">{card.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ProductPreviewSection() {
  const { ref, visible } = useReveal();
  const { navigate } = useRouter();

  return (
    <section ref={ref as React.RefObject<HTMLElement>} className="py-28 bg-[#0d1a2e]/20">
      <div className="max-w-7xl mx-auto px-6">
        <div {...reveal(visible)} className={reveal(visible).className} style={reveal(visible).style}>
          <SectionLabel>Product</SectionLabel>
          <h2 className="text-4xl lg:text-5xl font-semibold text-white mb-4 leading-tight" style={{ fontFamily: "'Bodoni Moda', serif" }}>
            See TripMind in action
          </h2>
          <p className="text-[#7a8da8] text-lg font-['DM_Sans'] font-light max-w-xl">
            From trip preferences to export-ready plan, explore the full product flow.
          </p>
        </div>
        <div className="mt-12 rounded-3xl border border-[#c8a86b]/10 bg-[#0d1a2e]/70 p-6 lg:p-8">
          <div className="grid lg:grid-cols-2 gap-8 items-start">
            <div className="space-y-4">
              <InputField label="Destination" placeholder="Paris, France" icon={<MapPin className="w-4 h-4" />} value="Paris, France" />
              <InputField label="Travel month" placeholder="September 2025" icon={<Calendar className="w-4 h-4" />} value="September 2025" />
              <InputField label="Duration" placeholder="7 days" icon={<Clock className="w-4 h-4" />} value="7 days" />
              <InputField label="Budget" placeholder="INR 120000" icon={<Wallet className="w-4 h-4" />} value="INR 120000" />
              <div className="flex flex-wrap gap-2">
                {["Culture", "Food", "Museums", "Photography"].map((tag) => (
                  <span key={tag} className="px-3 py-1.5 rounded-full text-xs font-semibold border border-[#c8a86b]/25 bg-[#c8a86b]/10 text-[#c8a86b] font-['DM_Sans']">
                    {tag}
                  </span>
                ))}
              </div>
              <GoldBtn onClick={() => navigate("signup")} full>
                <Sparkles className="w-4 h-4" />
                Generate with AI
              </GoldBtn>
            </div>
            <div className="rounded-3xl border border-[#c8a86b]/10 bg-[#122035]/80 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-sm font-semibold text-white font-['DM_Sans']">Generated preview</div>
                  <div className="text-xs text-[#7a8da8] font-['DM_Sans']">AI-crafted itinerary summary</div>
                </div>
                <span className="text-[10px] px-2 py-1 rounded-full bg-[#10b981]/10 text-[#10b981] border border-[#10b981]/20 font-['DM_Sans'] font-semibold">
                  Ready
                </span>
              </div>
              <div className="space-y-3">
                {[
                  "Louvre and Palais Royal",
                  "Montmartre at sunset",
                  "Versailles day trip",
                  "Budget split for hotel, food, and transport",
                ].map((line) => (
                  <div key={line} className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#0d1a2e]/80 border border-[#c8a86b]/8">
                    <div className="w-8 h-8 rounded-xl bg-[#c8a86b]/12 flex items-center justify-center text-[#c8a86b]">
                      <Check className="w-4 h-4" />
                    </div>
                    <span className="text-sm text-[#e8dfd0]/80 font-['DM_Sans']">{line}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ProcessSection() {
  const { ref, visible } = useReveal();
  const steps = [
    { number: "01", title: "Enter your preferences", desc: "Set destination, budget, days, and travel style." },
    { number: "02", title: "AI generates your plan", desc: "Get a practical itinerary with hotels, food, and activities." },
    { number: "03", title: "Review and refine", desc: "Adjust the plan, re-run generation, and tune the trip." },
    { number: "04", title: "Export and travel", desc: "Download PDF or Excel and hit the road with confidence." },
  ];

  return (
    <section id="how-it-works" ref={ref as React.RefObject<HTMLElement>} className="py-28 max-w-7xl mx-auto px-6">
      <div {...reveal(visible)} className={reveal(visible).className} style={reveal(visible).style}>
        <SectionLabel>Process</SectionLabel>
        <h2 className="text-4xl lg:text-5xl font-semibold text-white leading-tight" style={{ fontFamily: "'Bodoni Moda', serif" }}>
          Four steps to your
          <br />
          <span className="italic text-[#c8a86b]">perfect journey</span>
        </h2>
      </div>
      <div className="grid lg:grid-cols-4 gap-4 mt-12">
        {steps.map((step, index) => {
          const revealState = reveal(visible, index * 80);
          return (
            <div key={step.number} className={revealState.className} style={revealState.style}>
              <div className="rounded-2xl border border-[#c8a86b]/10 bg-[#0d1a2e]/60 p-6 h-full">
                <div className="flex items-start justify-between mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-[#c8a86b]/10 border border-[#c8a86b]/20 flex items-center justify-center text-[#c8a86b]">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <span className="text-3xl font-semibold text-[#c8a86b]/12 font-['DM_Mono']">{step.number}</span>
                </div>
                <h3 className="text-base font-semibold text-white mb-2 font-['DM_Sans']">{step.title}</h3>
                <p className="text-sm text-[#7a8da8] leading-relaxed font-['DM_Sans']">{step.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function DestinationsSection() {
  const { ref, visible } = useReveal();
  const destinations = [
    { name: "Bali", country: "Indonesia", mood: "Tropical escape", tag: "Popular", color: "#10b981" },
    { name: "Paris", country: "France", mood: "Romantic and cultural", tag: "Trending", color: "#c8a86b" },
    { name: "Dubai", country: "UAE", mood: "Luxury and spectacle", tag: "Premium", color: "#f97316" },
    { name: "Manali", country: "India", mood: "Mountain adventure", tag: "Adventure", color: "#3b82f6" },
    { name: "Goa", country: "India", mood: "Beach and nightlife", tag: "Relaxing", color: "#c8a86b" },
    { name: "Maldives", country: "Indian Ocean", mood: "Overwater serenity", tag: "Luxury", color: "#10b981" },
  ];

  return (
    <section id="destinations" ref={ref as React.RefObject<HTMLElement>} className="py-28 bg-[#0d1a2e]/20">
      <div className="max-w-7xl mx-auto px-6">
        <div {...reveal(visible)} className={reveal(visible).className} style={reveal(visible).style}>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-14">
            <div>
              <SectionLabel>Destinations</SectionLabel>
              <h2 className="text-4xl lg:text-5xl font-semibold text-white leading-tight" style={{ fontFamily: "'Bodoni Moda', serif" }}>
                Where will you
                <br />
                <span className="italic text-[#c8a86b]">go next?</span>
              </h2>
            </div>
            <p className="text-[#7a8da8] max-w-xs text-base font-['DM_Sans'] font-light">
              Click any destination to open a live Google search in a new tab.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            onClick={() => openGoogleSearch(`${destinations[0].name} ${destinations[0].country} travel guide`)}
            className={`${reveal(visible).className} row-span-2 col-span-1 group text-left`}
            style={reveal(visible).style}
          >
            <div className="relative rounded-2xl overflow-hidden h-full min-h-[320px] bg-[#0d1a2e]">
              <img src={destinationImage(destinations[0].name)} alt={destinations[0].name} className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#07101f]/90 via-[#07101f]/20 to-transparent" />
              <div className="absolute bottom-0 left-0 p-6">
                <span className="text-[10px] px-2 py-1 rounded-full border font-['DM_Sans'] font-semibold mb-3 inline-block" style={{ borderColor: `${destinations[0].color}40`, color: destinations[0].color, background: `${destinations[0].color}15` }}>{destinations[0].tag}</span>
                <div className="text-2xl font-semibold text-white font-['Bodoni_Moda'] leading-tight">{destinations[0].name}</div>
                <div className="text-sm text-[#e8dfd0]/60 font-['DM_Sans']">{destinations[0].country}</div>
              </div>
            </div>
          </button>
          {destinations.slice(1).map((destination, index) => {
            const revealState = reveal(visible, (index + 1) * 80);
            return (
              <button
                key={destination.name}
                onClick={() => openGoogleSearch(`${destination.name} ${destination.country} travel guide`)}
                className={`${revealState.className} group text-left`}
                style={revealState.style}
              >
                <div className="relative rounded-2xl overflow-hidden bg-[#0d1a2e]" style={{ height: "200px" }}>
                  <img src={destinationImage(destination.name)} alt={destination.name} className="absolute inset-0 w-full h-full object-cover opacity-70 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07101f]/85 via-transparent to-transparent" />
                  <div className="absolute bottom-0 left-0 p-4">
                    <span className="text-[10px] px-2 py-0.5 rounded-full border font-['DM_Sans'] font-semibold mb-2 inline-block" style={{ borderColor: `${destination.color}40`, color: destination.color, background: `${destination.color}15` }}>{destination.tag}</span>
                    <div className="text-base font-semibold text-white font-['Bodoni_Moda']">{destination.name}</div>
                    <div className="text-xs text-[#e8dfd0]/50 font-['DM_Sans']">{destination.country}</div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ExpensePlanningSection() {
  const { ref, visible } = useReveal();
  const barData = [
    { city: "Goa", hotels: 18000, food: 12000, transport: 9000, activities: 6000 },
    { city: "Manali", hotels: 22000, food: 10000, transport: 12000, activities: 8000 },
    { city: "Bali", hotels: 38000, food: 20000, transport: 18000, activities: 19000 },
    { city: "Dubai", hotels: 78000, food: 42000, transport: 28000, activities: 37000 },
    { city: "Paris", hotels: 90000, food: 55000, transport: 40000, activities: 40000 },
  ];

  return (
    <section id="pricing" ref={ref as React.RefObject<HTMLElement>} className="py-28 max-w-7xl mx-auto px-6">
      <div className="grid lg:grid-cols-2 gap-16 items-center">
        <div {...reveal(visible)} className={reveal(visible).className} style={reveal(visible).style}>
          <SectionLabel>Budget intelligence</SectionLabel>
          <h2 className="text-4xl lg:text-5xl font-semibold text-white mb-5 leading-tight" style={{ fontFamily: "'Bodoni Moda', serif" }}>
            Know exactly what
            <br />
            <span className="italic text-[#c8a86b]">your trip will cost</span>
          </h2>
          <p className="text-[#7a8da8] text-lg font-['DM_Sans'] font-light mb-8 leading-relaxed">
            AI-driven expense breakdowns across hotels, food, transport, and activities, calibrated to your destination and travel style.
          </p>
        </div>
        <div {...reveal(visible, 180)} className={`${reveal(visible, 180).className} rounded-2xl border border-[#c8a86b]/15 bg-[#0d1a2e]/70 p-6 backdrop-blur-xl`}>
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="text-sm font-semibold text-white font-['DM_Sans']">Destination cost comparison</div>
              <div className="text-xs text-[#7a8da8] font-['DM_Sans'] mt-1">Avg. 7-day trip · 2 people · INR</div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={barData} barSize={10} barGap={3}>
              <XAxis dataKey="city" tick={{ fill: "#7a8da8", fontSize: 11, fontFamily: "DM Sans" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#7a8da8", fontSize: 10, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} tickFormatter={(value) => `${Math.round(value / 1000)}k`} />
              <Tooltip
                contentStyle={{ background: "#0d1a2e", border: "1px solid rgba(200,168,107,0.2)", borderRadius: 10, fontSize: 12 }}
                formatter={(value: number) => [currency.format(value), ""]}
                cursor={{ fill: "rgba(200,168,107,0.05)" }}
              />
              <Bar dataKey="hotels" stackId="a" fill="#c8a86b" />
              <Bar dataKey="food" stackId="a" fill="#10b981" />
              <Bar dataKey="transport" stackId="a" fill="#3b82f6" />
              <Bar dataKey="activities" stackId="a" fill="#f97316" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}

function FinalCTA() {
  const { navigate } = useRouter();

  return (
    <section className="py-24">
      <div className="max-w-7xl mx-auto px-6">
        <div className="rounded-[32px] border border-[#c8a86b]/12 bg-gradient-to-br from-[#0d1a2e] to-[#07101f] p-10 lg:p-14 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-72 h-72 bg-[#c8a86b]/10 rounded-full blur-[120px]" />
          <SectionLabel>Start for free</SectionLabel>
          <h2 className="text-4xl lg:text-5xl font-semibold text-white mb-4 leading-tight relative z-10" style={{ fontFamily: "'Bodoni Moda', serif" }}>
            Your next adventure
            <br />
            <span className="italic text-[#c8a86b]">starts here.</span>
          </h2>
          <p className="text-[#7a8da8] text-lg font-['DM_Sans'] font-light max-w-2xl relative z-10">
            Join modern travelers who plan with TripMind AI. No credit card required, full plan in under 30 seconds.
          </p>
          <div className="mt-8 flex flex-wrap gap-3 relative z-10">
            <GoldBtn onClick={() => navigate("signup")} size="lg">
              Plan your first trip free
              <ArrowRight className="w-4 h-4" />
            </GoldBtn>
            <GhostBtn onClick={() => navigate("signin")}>View sample plan</GhostBtn>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  const { navigate } = useRouter();

  return (
    <footer className="border-t border-[#c8a86b]/8 py-10">
      <div className="max-w-7xl mx-auto px-6 flex flex-col lg:flex-row justify-between gap-8">
        <div>
          <button onClick={() => navigate("landing")} className="flex items-center gap-2.5 mb-4">
            <div className="w-7 h-7 rounded-lg bg-[#c8a86b]/10 border border-[#c8a86b]/25 flex items-center justify-center">
              <Plane className="w-3.5 h-3.5 text-[#c8a86b] -rotate-45" />
            </div>
            <span className="text-base font-semibold text-white" style={{ fontFamily: "'Bodoni Moda', serif" }}>
              TripMind<span className="text-[#c8a86b]"> AI</span>
            </span>
          </button>
          <p className="text-sm text-[#7a8da8] font-['DM_Sans'] max-w-sm">
            The future of travel planning, AI-powered beautifully designed, and built for real-world trips.
          </p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
          {[
            { title: "Product", links: ["Features", "Pricing", "Roadmap"] },
            { title: "Company", links: ["About", "Blog", "Careers"] },
            { title: "Legal", links: ["Privacy", "Terms", "Contact"] },
          ].map((group) => (
            <div key={group.title}>
              <div className="text-xs tracking-wide uppercase text-[#c8a86b] font-semibold font-['DM_Sans'] mb-3">{group.title}</div>
              <div className="space-y-2">
                {group.links.map((link) => (
                  <div key={link} className="text-[#7a8da8] font-['DM_Sans']">{link}</div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}

function LandingPage() {
  return (
    <div className="bg-[#07101f] text-white">
      <HeroSection />
      <TrustStrip />
      <FeaturesSection />
      <ProductPreviewSection />
      <ProcessSection />
      <DestinationsSection />
      <ExpensePlanningSection />
      <FinalCTA />
      <Footer />
    </div>
  );
}

function SignInPage() {
  const { navigate } = useRouter();
  const { signIn, pageError, setPageError, authLoading } = useAppState();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = async () => {
    setPageError(null);
    await signIn(email, password);
  };

  return (
    <AuthShell>
      <SectionLabel>Welcome back</SectionLabel>
      <h1 className="text-4xl font-semibold text-white mb-3" style={{ fontFamily: "'Bodoni Moda', serif" }}>Sign in to continue</h1>
      <p className="text-sm text-[#7a8da8] mb-8 font-['DM_Sans']">Continue planning smarter trips with TripMind AI.</p>
      {pageError ? <PageAlert /> : null}
      <div className="space-y-4">
        <InputField label="Email" placeholder="you@example.com" icon={<Mail className="w-4 h-4" />} value={email} onChange={setEmail} />
        <InputField label="Password" type="password" placeholder="Enter password" icon={<Lock className="w-4 h-4" />} value={password} onChange={setPassword} />
        <div className="flex items-center justify-between text-xs font-['DM_Sans']">
          <button onClick={() => navigate("forgot-password")} className="text-[#c8a86b] hover:text-[#d4b97a] transition-colors">Forgot password?</button>
        </div>
        <GoldBtn full onClick={submit} disabled={authLoading}>{authLoading ? "Signing in..." : "Sign in"}</GoldBtn>
        <p className="text-sm text-[#7a8da8] font-['DM_Sans'] text-center">
          Don&apos;t have an account?{" "}
          <button onClick={() => navigate("signup")} className="text-[#c8a86b] hover:text-[#d4b97a] transition-colors">Create one</button>
        </p>
      </div>
    </AuthShell>
  );
}

function SignUpPage() {
  const { navigate } = useRouter();
  const { signUp, pageError, setPageError, authLoading } = useAppState();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = async () => {
    setPageError(null);
    await signUp(name, email, password);
  };

  return (
    <AuthShell>
      <SectionLabel>Create account</SectionLabel>
      <h1 className="text-4xl font-semibold text-white mb-3" style={{ fontFamily: "'Bodoni Moda', serif" }}>Start your next trip</h1>
      <p className="text-sm text-[#7a8da8] mb-8 font-['DM_Sans']">Plan smarter trips with AI. No credit card required.</p>
      {pageError ? <PageAlert /> : null}
      <div className="space-y-4">
        <InputField label="Full name" placeholder="Shaurya" icon={<User className="w-4 h-4" />} value={name} onChange={setName} />
        <InputField label="Email" placeholder="you@example.com" icon={<Mail className="w-4 h-4" />} value={email} onChange={setEmail} />
        <InputField label="Password" type="password" placeholder="Choose a password" icon={<Lock className="w-4 h-4" />} value={password} onChange={setPassword} hint="Use at least 8 characters." />
        <GoldBtn full onClick={submit} disabled={authLoading}>{authLoading ? "Creating account..." : "Create account"}</GoldBtn>
        <p className="text-sm text-[#7a8da8] font-['DM_Sans'] text-center">
          Already have an account?{" "}
          <button onClick={() => navigate("signin")} className="text-[#c8a86b] hover:text-[#d4b97a] transition-colors">Sign in</button>
        </p>
      </div>
    </AuthShell>
  );
}

function ForgotPasswordPage() {
  const { navigate } = useRouter();

  return (
    <AuthShell>
      <SectionLabel>Reset password</SectionLabel>
      <h1 className="text-4xl font-semibold text-white mb-3" style={{ fontFamily: "'Bodoni Moda', serif" }}>Forgot your password?</h1>
      <p className="text-sm text-[#7a8da8] mb-8 font-['DM_Sans']">This flow is currently a UI placeholder. Real reset can be added later.</p>
      <InputField label="Email" placeholder="you@example.com" icon={<Mail className="w-4 h-4" />} />
      <div className="mt-5 space-y-3">
        <GoldBtn full onClick={() => navigate("reset-password")}>Open reset page</GoldBtn>
        <button onClick={() => navigate("signin")} className="w-full text-sm text-[#7a8da8] hover:text-white transition-colors font-['DM_Sans']">Back to sign in</button>
      </div>
    </AuthShell>
  );
}

function ResetPasswordPage() {
  const { navigate } = useRouter();

  return (
    <AuthShell>
      <SectionLabel>New password</SectionLabel>
      <h1 className="text-4xl font-semibold text-white mb-3" style={{ fontFamily: "'Bodoni Moda', serif" }}>Create a new password</h1>
      <p className="text-sm text-[#7a8da8] mb-8 font-['DM_Sans']">This is a prototype screen so you can complete the flow visually.</p>
      <div className="space-y-4">
        <InputField label="New password" type="password" placeholder="Enter new password" icon={<Lock className="w-4 h-4" />} />
        <InputField label="Confirm password" type="password" placeholder="Confirm new password" icon={<Lock className="w-4 h-4" />} />
        <GoldBtn full onClick={() => navigate("signin")}>Reset password</GoldBtn>
      </div>
    </AuthShell>
  );
}

function DashboardPage() {
  const { navigate } = useRouter();
  const { trips, loadingTrips } = useAppState();

  const stats = [
    { label: "Total trips", value: String(trips.length), icon: MapPin, color: "#c8a86b" },
    { label: "AI plans generated", value: String(trips.filter((trip) => trip.planGenerated).length), icon: Sparkles, color: "#10b981" },
    { label: "Budget tracked", value: currency.format(trips.reduce((sum, trip) => sum + trip.budget, 0)), icon: Wallet, color: "#3b82f6" },
    { label: "Avg. duration", value: trips.length ? `${Math.round(trips.reduce((sum, trip) => sum + trip.days, 0) / trips.length)}d` : "0d", icon: Clock, color: "#f97316" },
  ];

  return (
    <AppShell title="Dashboard">
      <div className="p-6 lg:p-8 max-w-6xl mx-auto">
        <SectionLabel>Workspace</SectionLabel>
        <h2 className="text-3xl font-semibold text-white mb-2" style={{ fontFamily: "'Bodoni Moda', serif" }}>Welcome back to TripMind AI</h2>
        <p className="text-sm text-[#7a8da8] mb-8 font-['DM_Sans']">Your backend is live, AI responses are flowing, and this dashboard is now reading real trip data.</p>
        <PageAlert />
        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
          {stats.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="rounded-2xl border border-[#c8a86b]/10 bg-[#0d1a2e]/60 p-5">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4" style={{ background: `${color}15`, color }}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="text-sm text-[#7a8da8] font-['DM_Sans']">{label}</div>
              <div className="mt-2 text-2xl font-semibold text-white font-['DM_Sans']">{value}</div>
            </div>
          ))}
        </div>
        <div className="grid lg:grid-cols-[1.3fr_0.7fr] gap-6">
          <div className="rounded-2xl border border-[#c8a86b]/10 bg-[#0d1a2e]/60 p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold text-white font-['DM_Sans']">Recent trips</h3>
              <button onClick={() => navigate("my-trips")} className="text-xs text-[#c8a86b] hover:text-[#d4b97a] transition-colors font-['DM_Sans'] flex items-center gap-1">
                View all
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
            <div className="space-y-4">
              {loadingTrips ? (
                <div className="text-sm text-[#7a8da8] font-['DM_Sans']">Loading trips...</div>
              ) : trips.length ? (
                trips.slice(0, 3).map((trip) => (
                  <button key={trip.id} onClick={() => navigate("trip-detail", { tripId: trip.id })} className="w-full flex items-center gap-4 p-4 rounded-2xl border border-[#c8a86b]/10 bg-[#0d1a2e]/60 hover:border-[#c8a86b]/25 hover:bg-[#0d1a2e] transition-all text-left group">
                    <div className="w-20 h-16 rounded-xl overflow-hidden shrink-0">
                      <img src={destinationImage(trip.destination)} alt={tripTitle(trip)} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white font-['DM_Sans'] truncate">{tripTitle(trip)}</span>
                        <StatusBadge generated={trip.planGenerated} />
                      </div>
                      <div className="text-xs text-[#7a8da8] font-['DM_Sans'] mt-1">{trip.destination} · {trip.days} days · {trip.travelMonth}</div>
                      <div className="text-xs text-[#7a8da8] font-['DM_Sans'] mt-1">
                        {tripTypeLabel(trip.tripType)} · {trip.totalPeople} people · {currency.format(trip.perPersonBudget)} / person
                      </div>
                      <div className="text-xs text-[#c8a86b] font-['DM_Mono'] mt-1">{currency.format(trip.budget)}</div>
                    </div>
                  </button>
                ))
              ) : (
                <div className="text-sm text-[#7a8da8] font-['DM_Sans']">No trips yet. Create your first one.</div>
              )}
            </div>
          </div>
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#c8a86b]/10 bg-[#0d1a2e]/60 p-6">
              <h3 className="text-base font-semibold text-white mb-2 font-['DM_Sans']">Plan a new trip</h3>
              <p className="text-sm text-[#7a8da8] font-['DM_Sans'] mb-4">Create a destination, set your budget, and let Gemini do the heavy lifting.</p>
              <GoldBtn full onClick={() => navigate("create-trip")} size="sm">
                <Plus className="w-3.5 h-3.5" />
                Create trip
              </GoldBtn>
            </div>
            <div className="rounded-2xl overflow-hidden border border-[#c8a86b]/10 bg-[#0d1a2e]/60">
              <div className="relative h-32 bg-[#122035]">
                <img src={destinationImage("Maldives")} alt="Maldives" className="w-full h-full object-cover opacity-70" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0d1a2e] via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3">
                  <div className="text-sm font-semibold text-white font-['Bodoni_Moda']">Explore destinations</div>
                  <div className="text-[11px] text-[#e8dfd0]/50 font-['DM_Sans']">Google search in one click</div>
                </div>
              </div>
              <div className="px-4 py-3 flex items-center justify-between">
                <span className="text-xs text-[#7a8da8] font-['DM_Sans']">Destination shortcut</span>
                <button onClick={() => openGoogleSearch("Maldives travel guide")} className="text-xs text-[#c8a86b] font-['DM_Sans'] flex items-center gap-1">
                  Search now
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function CreateTripPage() {
  const { navigate } = useRouter();
  const { createTrip, setPageError } = useAppState();
  const [destination, setDestination] = useState("");
  const [days, setDays] = useState("");
  const [budget, setBudget] = useState("");
  const [month, setMonth] = useState("");
  const [tripType, setTripType] = useState<TripType>("FRIENDS");
  const [totalPeople, setTotalPeople] = useState("2");
  const [selected, setSelected] = useState<string[]>(["Culture", "Food"]);
  const [submitting, setSubmitting] = useState(false);
  const prefs = ["Beaches", "Nightlife", "Culture", "Mountains", "Food", "Adventure", "Shopping", "Luxury", "Family"];

  const toggle = (pref: string) => {
    setSelected((value) => value.includes(pref) ? value.filter((item) => item !== pref) : [...value, pref]);
  };

  const submit = async () => {
    setPageError(null);
    if (Number(totalPeople) < 1) {
      setPageError("Total people must be at least 1.");
      return;
    }
    setSubmitting(true);
    try {
      const trip = await createTrip({
        destination,
        days: Number(days),
        budget: Number(budget),
        preferences: selected.join(", "),
        travelMonth: month,
        tripType,
        totalPeople: Number(totalPeople),
      });
      navigate("ai-loading", { tripId: trip.id });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell title="Create Trip">
      <div className="p-6 lg:p-8 max-w-5xl mx-auto">
        <div className="mb-8">
          <SectionLabel>New trip</SectionLabel>
          <h2 className="text-3xl font-semibold text-white" style={{ fontFamily: "'Bodoni Moda', serif" }}>Where are you headed?</h2>
          <p className="text-sm text-[#7a8da8] mt-1 font-['DM_Sans']">Fill in the details and let AI craft your perfect plan.</p>
        </div>
        <PageAlert />
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <div className="rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/70 p-6 space-y-5">
              <h3 className="text-sm font-semibold text-white font-['DM_Sans']">Trip details</h3>
              <InputField label="Destination" placeholder="e.g. Goa" icon={<MapPin className="w-4 h-4" />} value={destination} onChange={setDestination} />
              <div className="grid grid-cols-2 gap-4">
                <InputField label="Number of days" placeholder="5" icon={<Clock className="w-4 h-4" />} value={days} onChange={setDays} />
                <InputField label="Travel month" placeholder="December" icon={<Calendar className="w-4 h-4" />} value={month} onChange={setMonth} />
              </div>
              <InputField label="Budget (INR)" placeholder="20000" icon={<Wallet className="w-4 h-4" />} value={budget} onChange={setBudget} />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#7a8da8] mb-2 font-['DM_Sans'] tracking-wide uppercase">
                    Trip Type
                  </label>
                  <select
                    value={tripType}
                    onChange={(event) => setTripType(event.target.value as TripType)}
                    className="w-full px-4 py-3.5 rounded-xl border border-[#c8a86b]/15 bg-[#122035]/70 text-[#e8dfd0] text-sm font-['DM_Sans'] focus:outline-none focus:border-[#c8a86b]/40"
                  >
                    <option value="SOLO">Solo</option>
                    <option value="COUPLE">Couple</option>
                    <option value="FAMILY">Family</option>
                    <option value="FRIENDS">Friends</option>
                  </select>
                </div>
                <InputField label="Total People" placeholder="2" icon={<Users className="w-4 h-4" />} value={totalPeople} onChange={setTotalPeople} />
              </div>
            </div>
            <div className="rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/70 p-6">
              <h3 className="text-sm font-semibold text-white mb-4 font-['DM_Sans']">Travel preferences</h3>
              <div className="flex flex-wrap gap-2.5">
                {prefs.map((pref) => (
                  <button key={pref} onClick={() => toggle(pref)} className={`px-4 py-2 rounded-full text-xs font-semibold border transition-all font-['DM_Sans'] ${selected.includes(pref) ? "border-[#c8a86b]/50 bg-[#c8a86b]/12 text-[#c8a86b]" : "border-[#c8a86b]/15 text-[#7a8da8] hover:border-[#c8a86b]/30 hover:text-[#e8dfd0]"}`}>
                    {pref}
                  </button>
                ))}
              </div>
            </div>
            <GoldBtn full onClick={submit} size="lg" disabled={submitting || !destination || !days || !budget || !month}>
              <Sparkles className="w-5 h-5" />
              {submitting ? "Creating trip..." : "Generate with AI"}
            </GoldBtn>
          </div>
          <div className="lg:col-span-1">
            <div className="rounded-2xl border border-[#c8a86b]/15 bg-gradient-to-br from-[#0d1a2e] to-[#122035]/80 p-6 sticky top-6">
              <h3 className="text-sm font-semibold text-white mb-5 font-['DM_Sans']">Trip summary</h3>
              <div className="space-y-4">
                {[
                  { label: "Destination", value: destination || "-", icon: <MapPin className="w-3.5 h-3.5" /> },
                  { label: "Duration", value: days ? `${days} days` : "-", icon: <Clock className="w-3.5 h-3.5" /> },
                  { label: "Month", value: month || "-", icon: <Calendar className="w-3.5 h-3.5" /> },
                  { label: "Budget", value: budget ? currency.format(Number(budget)) : "-", icon: <Wallet className="w-3.5 h-3.5" /> },
                  { label: "Trip Type", value: tripTypeLabel(tripType), icon: <Compass className="w-3.5 h-3.5" /> },
                  { label: "Travelers", value: totalPeople || "-", icon: <Users className="w-3.5 h-3.5" /> },
                ].map((item) => (
                  <div key={item.label} className="flex items-start gap-3">
                    <div className="text-[#c8a86b]/50 mt-0.5">{item.icon}</div>
                    <div>
                      <div className="text-[11px] text-[#7a8da8] font-['DM_Sans']">{item.label}</div>
                      <div className="text-sm text-white font-['DM_Sans'] font-medium">{item.value}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 pt-5 border-t border-[#c8a86b]/10">
                <div className="text-[11px] text-[#7a8da8] mb-2 font-['DM_Sans']">Preferences</div>
                <div className="flex flex-wrap gap-1.5">
                  {selected.map((pref) => (
                    <span key={pref} className="text-[10px] px-2 py-1 rounded-full bg-[#c8a86b]/10 text-[#c8a86b] border border-[#c8a86b]/20 font-['DM_Sans']">
                      {pref}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-5 pt-5 border-t border-[#c8a86b]/10">
                <div className="flex items-center gap-2 text-xs text-[#10b981] font-['DM_Sans']">
                  <Zap className="w-3 h-3" />
                  AI ready in under 30s
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function AILoadingPage() {
  const { navigate, selectedTripId } = useRouter();
  const { generatePlan, setPageError } = useAppState();
  const steps = [
    "Analysing your destination...",
    "Researching local attractions...",
    "Balancing budget and experiences...",
    "Generating day-wise itinerary...",
    "Curating hotel and food suggestions...",
    "Preparing export-ready plan...",
  ];
  const [current, setCurrent] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((value) => {
        if (value >= steps.length - 1) {
          return value;
        }
        return value + 1;
      });
    }, 900);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!selectedTripId) {
      setPageError("Select or create a trip before generating a plan.");
      navigate("create-trip");
      return;
    }

    let active = true;
    setPageError(null);

    (async () => {
      try {
        await generatePlan(selectedTripId);
        if (!active) {
          return;
        }
        setCurrent(steps.length - 1);
        setDone(true);
      } catch (error) {
        if (!active) {
          return;
        }
        setPageError(error instanceof Error ? error.message : "Unable to generate plan.");
        navigate("trip-detail", { tripId: selectedTripId });
      }
    })();

    return () => {
      active = false;
    };
  }, [generatePlan, navigate, selectedTripId, setPageError, steps.length]);

  useEffect(() => {
    if (!done || !selectedTripId) {
      return;
    }
    const timeout = setTimeout(() => navigate("trip-detail", { tripId: selectedTripId }), 900);
    return () => clearTimeout(timeout);
  }, [done, navigate, selectedTripId]);

  return (
    <div className="min-h-screen bg-[#07101f] flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0">
        <img src="https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1920&h=1080&fit=crop&auto=format" alt="" className="w-full h-full object-cover opacity-10" />
        <div className="absolute inset-0 bg-[#07101f]/80" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#c8a86b]/6 rounded-full blur-[150px]" />
      </div>
      <div className="relative text-center max-w-lg px-6">
        <div className="relative w-24 h-24 mx-auto mb-10">
          <div className="absolute inset-0 rounded-full border border-[#c8a86b]/20 animate-ping" />
          <div className="absolute inset-2 rounded-full border border-[#c8a86b]/30 animate-pulse" />
          <div className="absolute inset-4 rounded-full bg-[#c8a86b]/10 flex items-center justify-center">
            <Sparkles className="w-7 h-7 text-[#c8a86b] animate-spin" />
          </div>
        </div>
        <h1 className="text-4xl font-semibold text-white mb-3" style={{ fontFamily: "'Bodoni Moda', serif" }}>
          Crafting your <span className="italic text-[#c8a86b]">perfect trip</span>
        </h1>
        <p className="text-[#7a8da8] mb-10 font-['DM_Sans']">Our AI is generating a destination-aware plan from your real backend data.</p>
        <div className="space-y-3 text-left">
          {steps.map((step, index) => (
            <div key={step} className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-500 ${index < current ? "border-[#10b981]/20 bg-[#10b981]/5" : index === current ? "border-[#c8a86b]/25 bg-[#c8a86b]/8" : "border-transparent opacity-30"}`}>
              <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ${index < current ? "bg-[#10b981] text-white" : index === current ? "border-2 border-[#c8a86b]" : "border border-white/20"}`}>
                {index < current ? <Check className="w-3 h-3" /> : index === current ? <div className="w-1.5 h-1.5 rounded-full bg-[#c8a86b] animate-pulse" /> : null}
              </div>
              <span className={`text-sm font-['DM_Sans'] ${index < current ? "text-[#10b981]" : index === current ? "text-[#c8a86b] font-medium" : "text-[#7a8da8]"}`}>{step}</span>
            </div>
          ))}
        </div>
        <div className="mt-8">
          <div className="h-1 bg-[#c8a86b]/10 rounded-full overflow-hidden">
            <div className="h-full bg-[#c8a86b] rounded-full transition-all duration-700" style={{ width: `${((current + 1) / steps.length) * 100}%` }} />
          </div>
          <div className="flex justify-between mt-2 text-[11px] font-['DM_Mono'] text-[#7a8da8]">
            <span>Generating...</span>
            <span>{Math.round(((current + 1) / steps.length) * 100)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function TripDetailPage() {
  const { navigate, selectedTripId } = useRouter();
  const {
    currentTrip,
    currentPlan,
    loadPlan,
    setPageError,
    token,
    updateActualExpense,
  } = useAppState();
  const [tab, setTab] = useState("Itinerary");
  const [weather, setWeather] = useState<WeatherSummary | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [actualInputs, setActualInputs] = useState<Record<number, string>>({});
  const [savingExpenseId, setSavingExpenseId] = useState<number | null>(null);

  useEffect(() => {
    if (selectedTripId && currentTrip?.planGenerated && !currentPlan) {
      loadPlan(selectedTripId).catch(() => {});
    }
  }, [currentPlan, currentTrip?.planGenerated, loadPlan, selectedTripId]);

  useEffect(() => {
    if (!currentTrip) {
      setActualInputs({});
      return;
    }
    setActualInputs(
      Object.fromEntries(
        currentTrip.expenses.map((expense) => [
          expense.id,
          expense.actualAmount === null || expense.actualAmount === undefined
            ? ""
            : String(expense.actualAmount),
        ]),
      ),
    );
  }, [currentTrip]);

  useEffect(() => {
    let ignore = false;

    async function fetchWeather() {
      if (!selectedTripId || !token) {
        setWeather(null);
        setWeatherError(null);
        return;
      }

      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const response = await api.getWeather(selectedTripId, token);
        if (!ignore) {
          setWeather(response);
        }
      } catch (error) {
        if (!ignore) {
          setWeather(null);
          setWeatherError(
            error instanceof Error
              ? error.message
              : "Unable to load weather guidance.",
          );
        }
      } finally {
        if (!ignore) {
          setWeatherLoading(false);
        }
      }
    }

    fetchWeather().catch(() => {});

    return () => {
      ignore = true;
    };
  }, [selectedTripId, token]);

  if (!currentTrip) {
    return (
      <AppShell title="Trip Detail">
        <div className="p-8 max-w-4xl mx-auto">
          <PageAlert />
          <div className="rounded-2xl border border-[#c8a86b]/10 bg-[#0d1a2e]/60 p-8 text-center">
            <div className="text-white text-lg font-semibold font-['DM_Sans'] mb-3">No trip selected</div>
            <p className="text-[#7a8da8] font-['DM_Sans'] mb-6">Choose a trip from your dashboard or create a new one.</p>
            <GoldBtn onClick={() => navigate("my-trips")}>View trips</GoldBtn>
          </div>
        </div>
      </AppShell>
    );
  }

  const tags = preferenceTags(currentTrip.preferences);
  const expenseData = currentTrip.expenses.map((expense, index) => ({
    name: expense.category,
    value: expense.amount,
    color: ["#c8a86b", "#10b981", "#3b82f6", "#f97316", "#8b5cf6"][index % 5],
  }));
  const plannedTotal = currentTrip.expenses.reduce(
    (sum, expense) => sum + expense.amount,
    0,
  );
  const actualTotal = currentTrip.expenses.reduce(
    (sum, expense) => sum + (expense.actualAmount ?? 0),
    0,
  );
  const trackedActualCount = currentTrip.expenses.filter(
    (expense) => expense.actualAmount !== null && expense.actualAmount !== undefined,
  ).length;
  const budgetVariance = actualTotal - plannedTotal;
  const tabs = ["Itinerary", "Hotels", "Food", "Packing", "Tips", "Budget"];
  const accent = weatherAccent(weather?.condition ?? "");
  const WeatherIcon = accent.icon;

  const saveActualExpense = async (expenseId: number) => {
    const rawValue = actualInputs[expenseId];
    const numericValue = Number(rawValue);

    setPageError(null);
    if (rawValue === "" || Number.isNaN(numericValue) || numericValue < 0) {
      setPageError("Enter a valid actual expense amount before saving.");
      return;
    }

    setSavingExpenseId(expenseId);
    try {
      await updateActualExpense(currentTrip.id, expenseId, numericValue);
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Unable to save actual expense right now.",
      );
    } finally {
      setSavingExpenseId(null);
    }
  };

  return (
    <AppShell title="Trip Detail">
      <div className="max-w-5xl mx-auto px-6 lg:px-8 py-6 lg:py-8">
        <PageAlert />
        <div className="relative rounded-3xl overflow-hidden h-52 mb-6 bg-[#0d1a2e]">
          <img src={destinationImage(currentTrip.destination)} alt={tripTitle(currentTrip)} className="w-full h-full object-cover opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07101f]/80 via-[#07101f]/30 to-transparent" />
          <div className="absolute bottom-6 left-6">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              {tags.map((tag) => (
                <span key={tag} className="text-[10px] px-2.5 py-1 rounded-full bg-[#c8a86b]/15 text-[#c8a86b] border border-[#c8a86b]/25 font-['DM_Sans'] font-semibold">{tag}</span>
              ))}
            </div>
            <h2 className="text-3xl font-semibold text-white" style={{ fontFamily: "'Bodoni Moda', serif" }}>{tripTitle(currentTrip)}</h2>
            <div className="flex items-center gap-4 mt-1 text-sm text-[#e8dfd0]/60 font-['DM_Sans'] flex-wrap">
              <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{currentTrip.destination}</span>
              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{currentTrip.days} days</span>
              <span className="flex items-center gap-1"><Wallet className="w-3.5 h-3.5" />{currency.format(currentTrip.budget)}</span>
            </div>
            <div className="grid sm:grid-cols-3 gap-3 mt-4 max-w-3xl">
              <div className="rounded-xl border border-[#c8a86b]/10 bg-[#122035]/60 p-4">
                <div className="text-[11px] text-[#7a8da8] uppercase tracking-wide font-['DM_Sans']">Trip Type</div>
                <div className="text-white text-sm font-semibold font-['DM_Sans'] mt-1">{tripTypeLabel(currentTrip.tripType)}</div>
              </div>
              <div className="rounded-xl border border-[#c8a86b]/10 bg-[#122035]/60 p-4">
                <div className="text-[11px] text-[#7a8da8] uppercase tracking-wide font-['DM_Sans']">Travelers</div>
                <div className="text-white text-sm font-semibold font-['DM_Sans'] mt-1">{currentTrip.totalPeople} people</div>
              </div>
              <div className="rounded-xl border border-[#c8a86b]/10 bg-[#122035]/60 p-4">
                <div className="text-[11px] text-[#7a8da8] uppercase tracking-wide font-['DM_Sans']">Per Person</div>
                <div className="text-white text-sm font-semibold font-['DM_Mono'] mt-1">{currency.format(currentTrip.perPersonBudget)}</div>
              </div>
            </div>
          </div>
          <div className="absolute top-4 right-4 flex items-center gap-2 flex-wrap justify-end">
            <button onClick={() => navigate("edit-trip", { tripId: currentTrip.id })} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/20 bg-[#07101f]/60 backdrop-blur-sm text-xs text-white hover:border-[#c8a86b]/40 transition-colors font-['DM_Sans']">
              <Edit3 className="w-3 h-3" />
              Edit
            </button>
            <button onClick={() => navigate("export", { tripId: currentTrip.id })} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/20 bg-[#07101f]/60 backdrop-blur-sm text-xs text-white hover:border-[#c8a86b]/40 transition-colors font-['DM_Sans']">
              <Download className="w-3 h-3" />
              Export
            </button>
            <button onClick={() => navigate("ai-loading", { tripId: currentTrip.id })} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#c8a86b]/30 bg-[#c8a86b]/10 backdrop-blur-sm text-xs text-[#c8a86b] hover:bg-[#c8a86b]/20 transition-colors font-['DM_Sans']">
              <RefreshCw className="w-3 h-3" />
              Regenerate
            </button>
          </div>
        </div>
        <div className="grid lg:grid-cols-[1.3fr_0.7fr] gap-4 mb-6">
          <div className="rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/60 p-5">
            <div className="flex items-start gap-4">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${accent.bg} ${accent.border} border`}
              >
                <WeatherIcon className={`w-5 h-5 ${accent.text}`} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="text-sm font-semibold text-white font-['DM_Sans']">
                    Weather-aware recommendation
                  </div>
                  {weather?.condition ? (
                    <span className="text-[11px] px-2.5 py-1 rounded-full border border-[#c8a86b]/20 bg-[#c8a86b]/8 text-[#c8a86b] font-semibold font-['DM_Sans']">
                      {weather.condition}
                    </span>
                  ) : null}
                </div>
                <div className="mt-1 text-sm text-[#7a8da8] font-['DM_Sans']">
                  {weatherLoading
                    ? "Loading destination forecast..."
                    : weatherError
                      ? weatherError
                      : weather?.note || "Forecast guidance will appear here."}
                </div>
                {weather ? (
                  <div className="grid sm:grid-cols-4 gap-3 mt-4">
                    <div className="rounded-xl border border-[#c8a86b]/10 bg-[#122035]/60 p-3">
                      <div className="text-[11px] uppercase tracking-wide text-[#7a8da8] font-['DM_Sans']">
                        Current
                      </div>
                      <div className="mt-1 text-white font-semibold font-['DM_Mono']">
                        {weather.temperatureC !== null ? `${Math.round(weather.temperatureC)}°C` : "--"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#c8a86b]/10 bg-[#122035]/60 p-3">
                      <div className="text-[11px] uppercase tracking-wide text-[#7a8da8] font-['DM_Sans']">
                        Feels like
                      </div>
                      <div className="mt-1 text-white font-semibold font-['DM_Mono']">
                        {weather.apparentTemperatureC !== null
                          ? `${Math.round(weather.apparentTemperatureC)}°C`
                          : "--"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#c8a86b]/10 bg-[#122035]/60 p-3">
                      <div className="text-[11px] uppercase tracking-wide text-[#7a8da8] font-['DM_Sans']">
                        High / Low
                      </div>
                      <div className="mt-1 text-white font-semibold font-['DM_Mono']">
                        {weather.maxTemperatureC !== null && weather.minTemperatureC !== null
                          ? `${Math.round(weather.maxTemperatureC)}° / ${Math.round(weather.minTemperatureC)}°`
                          : "--"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#c8a86b]/10 bg-[#122035]/60 p-3">
                      <div className="text-[11px] uppercase tracking-wide text-[#7a8da8] font-['DM_Sans']">
                        Rain chance
                      </div>
                      <div className="mt-1 text-white font-semibold font-['DM_Mono']">
                        {weather.precipitationProbabilityMax !== null
                          ? `${weather.precipitationProbabilityMax}%`
                          : "--"}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/60 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-white font-['DM_Sans'] mb-3">
              <Thermometer className="w-4 h-4 text-[#c8a86b]" />
              Smart adjustments
            </div>
            <div className="space-y-3">
              {tripWeatherSuggestions(weather).map((tip) => (
                <div
                  key={tip}
                  className="rounded-xl border border-[#c8a86b]/10 bg-[#122035]/60 px-4 py-3 text-sm text-[#e8dfd0]/80 font-['DM_Sans']"
                >
                  {tip}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex gap-1 mb-6 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
          {tabs.map((item) => (
            <button key={item} onClick={() => setTab(item)} className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all font-['DM_Sans'] ${tab === item ? "bg-[#c8a86b]/12 text-[#c8a86b] border border-[#c8a86b]/25" : "text-[#7a8da8] border border-transparent hover:text-[#e8dfd0]"}`}>
              {item}
            </button>
          ))}
        </div>
        {!currentTrip.planGenerated || !currentPlan ? (
          <div className="rounded-2xl border border-[#c8a86b]/10 bg-[#0d1a2e]/60 p-8 text-center">
            <div className="text-white text-lg font-semibold font-['DM_Sans'] mb-2">No AI plan generated yet</div>
            <p className="text-[#7a8da8] font-['DM_Sans'] mb-5">This trip is saved. Generate the AI plan to view itinerary, hotels, food, packing, and tips.</p>
            <GoldBtn onClick={() => navigate("ai-loading", { tripId: currentTrip.id })}>Generate with AI</GoldBtn>
          </div>
        ) : null}
        {currentPlan && tab === "Itinerary" ? (
          <div className="space-y-4">
            {currentPlan.itinerary.map((day) => (
              <div key={day.day} className="rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/60 overflow-hidden">
                <div className="flex items-center gap-4 px-6 py-4 border-b border-[#c8a86b]/8">
                  <span className="w-8 h-8 rounded-lg bg-[#c8a86b]/15 text-[#c8a86b] text-xs font-semibold flex items-center justify-center font-['DM_Mono']">D{day.day}</span>
                  <div>
                    <div className="text-base font-semibold text-white font-['DM_Sans']">Day {day.day}</div>
                    <div className="text-xs text-[#7a8da8] font-['DM_Sans']">Generated itinerary</div>
                  </div>
                </div>
                <div className="px-6 py-4 space-y-3">
                  {day.activities.map((activity, index) => (
                    <div key={`${day.day}-${index}`} className="flex items-start gap-3">
                      <span className="text-[10px] font-['DM_Mono'] text-[#c8a86b]/70 w-8 shrink-0 pt-0.5">{String(index + 1).padStart(2, "0")}</span>
                      <span className="text-sm text-[#e8dfd0]/80 font-['DM_Sans']">{activity}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}
        {currentPlan && tab === "Hotels" ? (
          <div className="grid md:grid-cols-2 gap-4">
            {currentPlan.hotels.map((hotel) => (
              <div key={`${hotel.type}-${hotel.name}`} className="rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/60 overflow-hidden hover:border-[#c8a86b]/25 transition-all">
                <div className="relative h-36 bg-[#122035]">
                  <img src={destinationImage(currentTrip.destination)} alt={hotel.name} className="w-full h-full object-cover opacity-55" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07101f]/75 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#c8a86b]/15 text-[#c8a86b] border border-[#c8a86b]/25 font-['DM_Sans'] font-semibold">{hotel.type}</span>
                  </div>
                </div>
                <div className="p-4">
                  <div className="text-sm font-semibold text-white font-['DM_Sans'] mb-1">{hotel.name}</div>
                  <div className="text-xs text-[#7a8da8] font-['DM_Sans'] leading-relaxed">{hotel.note}</div>
                </div>
              </div>
            ))}
          </div>
        ) : null}
        {currentPlan && tab === "Food" ? (
          <div className="space-y-3">
            {currentPlan.foodRecommendations.map((item) => (
              <div key={item} className="flex items-center gap-4 p-4 rounded-xl border border-[#c8a86b]/10 bg-[#0d1a2e]/50 hover:border-[#c8a86b]/20 transition-all">
                <div className="w-10 h-10 rounded-xl bg-[#c8a86b]/10 flex items-center justify-center shrink-0">
                  <UtensilsCrossed className="w-5 h-5 text-[#c8a86b]" />
                </div>
                <div className="text-sm text-[#e8dfd0]/80 font-['DM_Sans']">{item}</div>
              </div>
            ))}
          </div>
        ) : null}
        {currentPlan && tab === "Packing" ? (
          <div className="grid md:grid-cols-2 gap-4">
            {currentPlan.packingChecklist.map((item) => (
              <div key={item} className="rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/60 p-5 flex items-center gap-3">
                <div className="w-4 h-4 rounded border border-[#c8a86b]/25 bg-[#c8a86b]/8 flex items-center justify-center">
                  <Check className="w-2.5 h-2.5 text-[#c8a86b]" />
                </div>
                <span className="text-sm text-[#e8dfd0]/80 font-['DM_Sans']">{item}</span>
              </div>
            ))}
          </div>
        ) : null}
        {currentPlan && tab === "Tips" ? (
          <div className="space-y-4">
            {currentPlan.travelTips.map((tip) => (
              <div key={tip} className="flex gap-4 p-5 rounded-2xl border border-[#c8a86b]/10 bg-[#0d1a2e]/50">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-[#c8a86b]/15 text-[#c8a86b]">
                  <Compass className="w-5 h-5" />
                </div>
                <div className="text-sm text-[#7a8da8] leading-relaxed font-['DM_Sans']">{tip}</div>
              </div>
            ))}
          </div>
        ) : null}
        {tab === "Budget" ? (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="space-y-6">
              <div className="flex items-center gap-6">
                <div className="w-44 h-44 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={expenseData} cx="50%" cy="50%" innerRadius={48} outerRadius={72} paddingAngle={3} dataKey="value">
                        {expenseData.map((item) => <Cell key={item.name} fill={item.color} stroke="transparent" />)}
                      </Pie>
                      <Tooltip contentStyle={{ background: "#0d1a2e", border: "1px solid rgba(200,168,107,0.2)", borderRadius: 8, fontSize: 11 }} formatter={(value: number) => [currency.format(value), ""]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-3 flex-1">
                  {currentTrip.expenses.map((expense, index) => (
                    <div key={expense.id} className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: expenseData[index]?.color ?? GOLD }} />
                      <span className="text-sm text-[#7a8da8] flex-1 font-['DM_Sans']">{expense.category}</span>
                      <span className="text-sm font-semibold text-white font-['DM_Mono']">{currency.format(expense.amount)}</span>
                    </div>
                  ))}
                  <div className="pt-3 border-t border-[#c8a86b]/10 flex justify-between">
                    <span className="text-sm text-[#7a8da8] font-['DM_Sans']">Planned total</span>
                    <span className="text-lg font-semibold text-[#c8a86b] font-['DM_Mono']">{currency.format(plannedTotal)}</span>
                  </div>
                  <div className="pt-2 flex justify-between">
                    <span className="text-sm text-[#7a8da8] font-['DM_Sans']">Per person</span>
                    <span className="text-sm font-semibold text-white font-['DM_Mono']">{currency.format(currentTrip.perPersonBudget)}</span>
                  </div>
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/60 p-4">
                  <div className="text-xs uppercase tracking-wide text-[#7a8da8] font-['DM_Sans']">Actual tracked</div>
                  <div className="mt-2 text-2xl font-semibold text-white font-['DM_Mono']">
                    {currency.format(actualTotal)}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/60 p-4">
                  <div className="text-xs uppercase tracking-wide text-[#7a8da8] font-['DM_Sans']">Variance</div>
                  <div className={`mt-2 text-2xl font-semibold font-['DM_Mono'] ${budgetVariance > 0 ? "text-red-300" : budgetVariance < 0 ? "text-[#10b981]" : "text-white"}`}>
                    {currency.format(Math.abs(budgetVariance))}
                  </div>
                  <div className="mt-1 text-xs text-[#7a8da8] font-['DM_Sans']">
                    {budgetVariance > 0
                      ? "Over planned budget"
                      : budgetVariance < 0
                        ? "Under planned budget"
                        : "Exactly on plan"}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/60 p-4">
                  <div className="text-xs uppercase tracking-wide text-[#7a8da8] font-['DM_Sans']">Entries logged</div>
                  <div className="mt-2 text-2xl font-semibold text-white font-['DM_Mono']">
                    {trackedActualCount}/{currentTrip.expenses.length}
                  </div>
                  <div className="mt-1 text-xs text-[#7a8da8] font-['DM_Sans']">
                    Actual expenses saved so far
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-5">
              <div className="rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/60 p-5">
                <h4 className="text-sm font-semibold text-white mb-4 font-['DM_Sans']">Trip budget summary</h4>
                <div className="space-y-3">
                  {currentTrip.expenses.map((expense) => {
                    const width = Math.max(12, Math.round((expense.amount / currentTrip.budget) * 100));
                    return (
                      <div key={expense.id} className="flex items-center gap-3">
                        <span className="text-xs font-['DM_Mono'] text-[#c8a86b]/70 w-20 shrink-0">{expense.category}</span>
                        <div className="flex-1 h-1.5 rounded-full bg-[#122035] overflow-hidden">
                          <div className="h-full bg-[#c8a86b] rounded-full" style={{ width: `${width}%` }} />
                        </div>
                        <span className="text-xs font-['DM_Mono'] text-white w-20 text-right">{currency.format(expense.amount)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/60 p-5">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div>
                    <h4 className="text-sm font-semibold text-white font-['DM_Sans']">Planned vs actual</h4>
                    <p className="text-xs text-[#7a8da8] font-['DM_Sans'] mt-1">
                      Save real spend category by category.
                    </p>
                  </div>
                  <div className="text-xs text-[#7a8da8] font-['DM_Sans']">
                    Actual per person:{" "}
                    <span className="text-white font-['DM_Mono']">
                      {currency.format(actualTotal / Math.max(currentTrip.totalPeople, 1))}
                    </span>
                  </div>
                </div>
                <div className="space-y-4">
                  {currentTrip.expenses.map((expense) => {
                    const variance = expense.variance ?? null;
                    return (
                      <div key={expense.id} className="rounded-xl border border-[#c8a86b]/10 bg-[#122035]/50 p-4">
                        <div className="flex items-center justify-between gap-3 mb-3">
                          <div>
                            <div className="text-sm font-semibold text-white font-['DM_Sans']">{expense.category}</div>
                            <div className="text-xs text-[#7a8da8] font-['DM_Sans'] mt-1">
                              Planned: <span className="text-white font-['DM_Mono']">{currency.format(expense.amount)}</span>
                            </div>
                          </div>
                          {variance !== null ? (
                            <div className={`text-xs font-semibold font-['DM_Sans'] ${variance > 0 ? "text-red-300" : variance < 0 ? "text-[#10b981]" : "text-[#e8dfd0]"}`}>
                              {variance > 0 ? "+" : ""}
                              {currency.format(variance)}
                            </div>
                          ) : (
                            <div className="text-xs text-[#7a8da8] font-['DM_Sans']">Not tracked yet</div>
                          )}
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={actualInputs[expense.id] ?? ""}
                            onChange={(event) =>
                              setActualInputs((value) => ({
                                ...value,
                                [expense.id]: event.target.value,
                              }))
                            }
                            placeholder="Enter actual amount"
                            className="flex-1 px-4 py-3 rounded-xl border border-[#c8a86b]/15 bg-[#0d1a2e]/70 text-[#e8dfd0] text-sm font-['DM_Sans'] focus:outline-none focus:border-[#c8a86b]/40"
                          />
                          <GoldBtn
                            size="sm"
                            onClick={() => saveActualExpense(expense.id)}
                            disabled={savingExpenseId === expense.id}
                          >
                            {savingExpenseId === expense.id ? "Saving..." : "Save actual"}
                          </GoldBtn>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}

function MyTripsPage() {
  const { navigate } = useRouter();
  const { trips, loadingTrips } = useAppState();
  const filters = ["All", "Plan Ready", "Draft"];
  const [active, setActive] = useState("All");
  const [search, setSearch] = useState("");
  const [tripTypeFilter, setTripTypeFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("NEWEST");

  const filtered = trips.filter((trip) => {
    if (active === "All") {
      // keep checking the remaining filters
    } else if (active === "Plan Ready" && !trip.planGenerated) {
      return false;
    } else if (active === "Draft" && trip.planGenerated) {
      return false;
    }

    if (tripTypeFilter !== "ALL" && trip.tripType !== tripTypeFilter) {
      return false;
    }

    const haystack = [
      trip.destination,
      trip.travelMonth,
      trip.preferences,
      tripTypeLabel(trip.tripType),
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(search.trim().toLowerCase());
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "BUDGET_HIGH":
        return b.budget - a.budget;
      case "BUDGET_LOW":
        return a.budget - b.budget;
      case "DURATION_LONG":
        return b.days - a.days;
      case "PER_PERSON_LOW":
        return a.perPersonBudget - b.perPersonBudget;
      case "NAME":
        return a.destination.localeCompare(b.destination);
      case "NEWEST":
      default:
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    }
  });

  return (
    <AppShell title="My Trips">
      <div className="p-6 lg:p-8 max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <SectionLabel>Your journeys</SectionLabel>
            <h2 className="text-2xl font-semibold text-white" style={{ fontFamily: "'Bodoni Moda', serif" }}>My Trips</h2>
          </div>
          <GoldBtn onClick={() => navigate("create-trip")} size="sm">
            <Plus className="w-4 h-4" />
            New trip
          </GoldBtn>
        </div>
        <PageAlert />
        <div className="grid lg:grid-cols-[1.2fr_0.45fr_0.45fr] gap-3 mb-5">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#7a8da8]" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by destination, month, preference, or trip type"
              className="w-full pl-11 pr-4 py-3 rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/70 text-[#e8dfd0] text-sm font-['DM_Sans'] focus:outline-none focus:border-[#c8a86b]/35"
            />
          </div>
          <select
            value={tripTypeFilter}
            onChange={(event) => setTripTypeFilter(event.target.value)}
            className="w-full px-4 py-3 rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/70 text-[#e8dfd0] text-sm font-['DM_Sans'] focus:outline-none focus:border-[#c8a86b]/35"
          >
            <option value="ALL">All trip types</option>
            <option value="SOLO">Solo</option>
            <option value="COUPLE">Couple</option>
            <option value="FAMILY">Family</option>
            <option value="FRIENDS">Friends</option>
          </select>
          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className="w-full px-4 py-3 rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/70 text-[#e8dfd0] text-sm font-['DM_Sans'] focus:outline-none focus:border-[#c8a86b]/35"
          >
            <option value="NEWEST">Sort: Newest</option>
            <option value="NAME">Sort: Destination A-Z</option>
            <option value="BUDGET_HIGH">Sort: Budget high to low</option>
            <option value="BUDGET_LOW">Sort: Budget low to high</option>
            <option value="DURATION_LONG">Sort: Duration long to short</option>
            <option value="PER_PERSON_LOW">Sort: Per-person low to high</option>
          </select>
        </div>
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
          {filters.map((filter) => (
            <button key={filter} onClick={() => setActive(filter)} className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap border transition-all font-['DM_Sans'] ${active === filter ? "border-[#c8a86b]/50 bg-[#c8a86b]/12 text-[#c8a86b]" : "border-[#c8a86b]/15 text-[#7a8da8] hover:border-[#c8a86b]/30"}`}>
              {filter}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3 mb-4 text-xs text-[#7a8da8] font-['DM_Sans']">
          <span>{sorted.length} trip{sorted.length === 1 ? "" : "s"} found</span>
          <span>
            Filter: {tripTypeFilter === "ALL" ? "Any type" : tripTypeLabel(tripTypeFilter as TripType)}
          </span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loadingTrips ? (
            <div className="text-sm text-[#7a8da8] font-['DM_Sans']">Loading trips...</div>
          ) : sorted.length ? (
            sorted.map((trip) => (
              <div key={trip.id} className="group rounded-2xl border border-[#c8a86b]/10 bg-[#0d1a2e]/70 overflow-hidden hover:border-[#c8a86b]/25 transition-all cursor-pointer" onClick={() => navigate("trip-detail", { tripId: trip.id })}>
                <div className="relative h-40 bg-[#122035]">
                  <img src={destinationImage(trip.destination)} alt={tripTitle(trip)} className="w-full h-full object-cover opacity-70 group-hover:opacity-90 group-hover:scale-105 transition-all duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07101f]/70 via-transparent to-transparent" />
                  <div className="absolute top-3 right-3"><StatusBadge generated={trip.planGenerated} /></div>
                </div>
                <div className="p-4">
                  <div className="text-base font-semibold text-white mb-1 font-['DM_Sans']">{tripTitle(trip)}</div>
                  <div className="flex items-center gap-1.5 text-xs text-[#7a8da8] mb-2 font-['DM_Sans']">{trip.destination} · {trip.days}d · {trip.travelMonth}</div>
                  <div className="flex items-center gap-2 text-xs text-[#7a8da8] mb-3 font-['DM_Sans']">
                    <span>{tripTypeLabel(trip.tripType)}</span>
                    <span>·</span>
                    <span>{trip.totalPeople} people</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold text-[#c8a86b] font-['DM_Mono']">{currency.format(trip.budget)}</div>
                      <div className="text-[11px] text-[#7a8da8] font-['DM_Sans']">{currency.format(trip.perPersonBudget)} / person</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={(event) => { event.stopPropagation(); navigate("trip-detail", { tripId: trip.id }); }} className="p-1.5 rounded-lg hover:bg-[#c8a86b]/10 text-[#7a8da8] hover:text-[#c8a86b] transition-colors">
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={(event) => { event.stopPropagation(); navigate("export", { tripId: trip.id }); }} className="p-1.5 rounded-lg hover:bg-[#c8a86b]/10 text-[#7a8da8] hover:text-[#c8a86b] transition-colors">
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-sm text-[#7a8da8] font-['DM_Sans']">No trips match the current search, filter, or sort combination.</div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

function EditTripPage() {
  const { navigate } = useRouter();
  const { currentTrip, updateTrip, setPageError } = useAppState();
  const [destination, setDestination] = useState(currentTrip?.destination ?? "");
  const [days, setDays] = useState(currentTrip ? String(currentTrip.days) : "");
  const [budget, setBudget] = useState(currentTrip ? String(currentTrip.budget) : "");
  const [month, setMonth] = useState(currentTrip?.travelMonth ?? "");
  const [tripType, setTripType] = useState<TripType>(currentTrip?.tripType ?? "FRIENDS");
  const [totalPeople, setTotalPeople] = useState(currentTrip ? String(currentTrip.totalPeople) : "2");
  const [selected, setSelected] = useState<string[]>(currentTrip ? preferenceTags(currentTrip.preferences) : ["Culture", "Food"]);
  const [saving, setSaving] = useState(false);
  const prefs = ["Beaches", "Nightlife", "Culture", "Mountains", "Food", "Adventure", "Shopping", "Luxury", "Family"];

  const toggle = (pref: string) => {
    setSelected((value) => value.includes(pref) ? value.filter((item) => item !== pref) : [...value, pref]);
  };

  if (!currentTrip) {
    return (
      <AppShell title="Edit Trip">
        <div className="p-8 max-w-4xl mx-auto">
          <div className="rounded-2xl border border-[#c8a86b]/10 bg-[#0d1a2e]/60 p-8 text-center">
            <div className="text-white text-lg font-semibold font-['DM_Sans'] mb-3">No trip selected</div>
            <GoldBtn onClick={() => navigate("my-trips")}>Back to trips</GoldBtn>
          </div>
        </div>
      </AppShell>
    );
  }

  const save = async () => {
    setPageError(null);
    if (Number(totalPeople) < 1) {
      setPageError("Total people must be at least 1.");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateTrip(currentTrip.id, {
        destination,
        days: Number(days),
        budget: Number(budget),
        preferences: selected.join(", "),
        travelMonth: month,
        tripType,
        totalPeople: Number(totalPeople),
      });
      navigate("trip-detail", { tripId: updated.id });
    } finally {
      setSaving(false);
    }
  };

  const saveAndRegenerate = async () => {
    setPageError(null);
    if (Number(totalPeople) < 1) {
      setPageError("Total people must be at least 1.");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateTrip(currentTrip.id, {
        destination,
        days: Number(days),
        budget: Number(budget),
        preferences: selected.join(", "),
        travelMonth: month,
        tripType,
        totalPeople: Number(totalPeople),
      });
      navigate("ai-loading", { tripId: updated.id });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell title="Edit Trip">
      <div className="p-6 lg:p-8 max-w-5xl mx-auto">
        <div className="mb-8">
          <SectionLabel>Edit trip</SectionLabel>
          <h2 className="text-3xl font-semibold text-white" style={{ fontFamily: "'Bodoni Moda', serif" }}>Refine this journey</h2>
          <p className="text-sm text-[#7a8da8] mt-1 font-['DM_Sans']">Update the inputs, then save changes or regenerate the AI plan.</p>
        </div>
        <PageAlert />
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <div className="rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/70 p-6 space-y-5">
              <InputField label="Destination" placeholder="e.g. Goa" icon={<MapPin className="w-4 h-4" />} value={destination} onChange={setDestination} />
              <div className="grid grid-cols-2 gap-4">
                <InputField label="Number of days" placeholder="5" icon={<Clock className="w-4 h-4" />} value={days} onChange={setDays} />
                <InputField label="Travel month" placeholder="December" icon={<Calendar className="w-4 h-4" />} value={month} onChange={setMonth} />
              </div>
              <InputField label="Budget (INR)" placeholder="20000" icon={<Wallet className="w-4 h-4" />} value={budget} onChange={setBudget} />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#7a8da8] mb-2 font-['DM_Sans'] tracking-wide uppercase">
                    Trip Type
                  </label>
                  <select
                    value={tripType}
                    onChange={(event) => setTripType(event.target.value as TripType)}
                    className="w-full px-4 py-3.5 rounded-xl border border-[#c8a86b]/15 bg-[#122035]/70 text-[#e8dfd0] text-sm font-['DM_Sans'] focus:outline-none focus:border-[#c8a86b]/40"
                  >
                    <option value="SOLO">Solo</option>
                    <option value="COUPLE">Couple</option>
                    <option value="FAMILY">Family</option>
                    <option value="FRIENDS">Friends</option>
                  </select>
                </div>
                <InputField label="Total People" placeholder="2" icon={<Users className="w-4 h-4" />} value={totalPeople} onChange={setTotalPeople} />
              </div>
            </div>
            <div className="rounded-2xl border border-[#c8a86b]/12 bg-[#0d1a2e]/70 p-6">
              <div className="flex flex-wrap gap-2.5">
                {prefs.map((pref) => (
                  <button key={pref} onClick={() => toggle(pref)} className={`px-4 py-2 rounded-full text-xs font-semibold border transition-all font-['DM_Sans'] ${selected.includes(pref) ? "border-[#c8a86b]/50 bg-[#c8a86b]/12 text-[#c8a86b]" : "border-[#c8a86b]/15 text-[#7a8da8] hover:border-[#c8a86b]/30"}`}>
                    {pref}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <GhostBtn onClick={save} full disabled={saving}>Save changes</GhostBtn>
              <GoldBtn onClick={saveAndRegenerate} full disabled={saving}>
                <RefreshCw className="w-4 h-4" />
                {saving ? "Saving..." : "Regenerate plan"}
              </GoldBtn>
            </div>
            <button onClick={() => navigate("trip-detail", { tripId: currentTrip.id })} className="w-full text-center text-sm text-[#7a8da8] hover:text-white transition-colors font-['DM_Sans']">
              Cancel and return to trip
            </button>
          </div>
          <div className="rounded-2xl border border-[#c8a86b]/15 bg-[#122035]/80 p-6 h-fit">
            <div className="text-sm font-semibold text-white font-['DM_Sans'] mb-3">Current status</div>
            <div className="space-y-3 text-sm text-[#7a8da8] font-['DM_Sans']">
              <div>Trip ID: <span className="text-white">{currentTrip.id}</span></div>
              <div>Plan generated: <span className="text-white">{currentTrip.planGenerated ? "Yes" : "No"}</span></div>
              <div>Trip type: <span className="text-white">{tripTypeLabel(currentTrip.tripType)}</span></div>
              <div>Travelers: <span className="text-white">{currentTrip.totalPeople}</span></div>
              <div>Last saved: <span className="text-white">{new Date(currentTrip.createdAt).toLocaleDateString()}</span></div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function ExportPage() {
  const { currentTrip, currentPlan, downloadPdf, downloadExcel } = useAppState();
  const { navigate } = useRouter();
  const [downloading, setDownloading] = useState<"pdf" | "excel" | null>(null);

  if (!currentTrip) {
    return (
      <AppShell title="Exports">
        <div className="p-8 max-w-4xl mx-auto">
          <div className="rounded-2xl border border-[#c8a86b]/10 bg-[#0d1a2e]/60 p-8 text-center">
            <div className="text-white text-lg font-semibold font-['DM_Sans'] mb-3">No trip selected</div>
            <GoldBtn onClick={() => navigate("my-trips")}>Choose a trip</GoldBtn>
          </div>
        </div>
      </AppShell>
    );
  }

  const doPdf = async () => {
    setDownloading("pdf");
    try {
      await downloadPdf(currentTrip.id);
    } finally {
      setDownloading(null);
    }
  };

  const doExcel = async () => {
    setDownloading("excel");
    try {
      await downloadExcel(currentTrip.id);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <AppShell title="Exports">
      <div className="p-6 lg:p-8 max-w-6xl mx-auto">
        <SectionLabel>Export</SectionLabel>
        <h2 className="text-3xl font-semibold text-white mb-2" style={{ fontFamily: "'Bodoni Moda', serif" }}>Take your plan everywhere</h2>
        <p className="text-sm text-[#7a8da8] mb-8 font-['DM_Sans']">Download the current trip as a styled PDF or a practical Excel workbook.</p>
        <PageAlert />
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-[#c8a86b]/10 bg-[#0d1a2e]/60 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#f97316]/15 text-[#f97316] flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white font-['DM_Sans']">PDF Trip Report</div>
                <div className="text-xs text-[#7a8da8] font-['DM_Sans']">Readable itinerary with expenses and tips</div>
              </div>
            </div>
            <div className="rounded-2xl border border-[#c8a86b]/8 bg-[#122035]/70 p-4 text-sm text-[#7a8da8] font-['DM_Sans'] space-y-2 mb-5">
              <div className="text-white font-semibold">{tripTitle(currentTrip)}</div>
              <div>{currentTrip.destination}</div>
              <div>{currentTrip.days} days · {currentTrip.travelMonth}</div>
              <div>{currentPlan ? `${currentPlan.itinerary.length} itinerary days included` : "Trip summary and expense breakdown included"}</div>
            </div>
            <GoldBtn full onClick={doPdf} disabled={downloading !== null}>{downloading === "pdf" ? "Downloading PDF..." : "Download PDF"}</GoldBtn>
          </div>
          <div className="rounded-2xl border border-[#c8a86b]/10 bg-[#0d1a2e]/60 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#10b981]/15 text-[#10b981] flex items-center justify-center">
                <FileDown className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white font-['DM_Sans']">Excel Budget Sheet</div>
                <div className="text-xs text-[#7a8da8] font-['DM_Sans']">Itinerary, budget, and packing workbook</div>
              </div>
            </div>
            <div className="rounded-2xl border border-[#c8a86b]/8 bg-[#122035]/70 p-4 text-sm text-[#7a8da8] font-['DM_Sans'] space-y-2 mb-5">
              <div className="text-white font-semibold">Workbook sheets</div>
              <div>Itinerary</div>
              <div>Expense Breakdown</div>
              <div>Packing Checklist</div>
            </div>
            <GoldBtn full onClick={doExcel} disabled={downloading !== null}>{downloading === "excel" ? "Downloading Excel..." : "Download Excel"}</GoldBtn>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function SettingsPage() {
  const { session, signOut } = useAppState();

  return (
    <AppShell title="Settings">
      <div className="p-6 lg:p-8 max-w-5xl mx-auto">
        <SectionLabel>Preferences</SectionLabel>
        <h2 className="text-3xl font-semibold text-white mb-2" style={{ fontFamily: "'Bodoni Moda', serif" }}>Profile and settings</h2>
        <p className="text-sm text-[#7a8da8] mb-8 font-['DM_Sans']">A simple connected settings page with account details and a working sign-out action.</p>
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-[#c8a86b]/10 bg-[#0d1a2e]/60 p-6">
            <div className="text-sm font-semibold text-white mb-4 font-['DM_Sans']">Account</div>
            <div className="space-y-4 text-sm font-['DM_Sans']">
              <div>
                <div className="text-[#7a8da8]">Name</div>
                <div className="text-white">{session?.name ?? "-"}</div>
              </div>
              <div>
                <div className="text-[#7a8da8]">Email</div>
                <div className="text-white">{session?.email ?? "-"}</div>
              </div>
              <div>
                <div className="text-[#7a8da8]">Role</div>
                <div className="text-white">{session?.role ?? "-"}</div>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-[#c8a86b]/10 bg-[#0d1a2e]/60 p-6">
            <div className="text-sm font-semibold text-white mb-4 font-['DM_Sans']">Preferences</div>
            <div className="space-y-4 text-sm text-[#7a8da8] font-['DM_Sans']">
              <div className="flex items-center justify-between"><span>Email notifications</span><span className="text-[#10b981]">Enabled</span></div>
              <div className="flex items-center justify-between"><span>Trip reminders</span><span className="text-[#10b981]">Enabled</span></div>
              <div className="flex items-center justify-between"><span>Auto PDF export</span><span className="text-white">Optional</span></div>
            </div>
            <button onClick={signOut} className="mt-8 w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-red-500/20 text-red-400 text-sm hover:bg-red-500/8 transition-colors font-['DM_Sans']">
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

const protectedPages: Page[] = ["dashboard", "create-trip", "ai-loading", "trip-detail", "my-trips", "edit-trip", "export", "settings"];

export default function App() {
  const [page, setPage] = useState<Page>("landing");
  const [selectedTripId, setSelectedTripId] = useState<number | null>(null);
  const [session, setSession] = useState<Session>(null);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [plans, setPlans] = useState<Record<number, TripPlan>>({});
  const [loadingTrips, setLoadingTrips] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);

  const token = session?.token ?? null;
  const currentTrip = useMemo(() => trips.find((trip) => trip.id === selectedTripId) ?? null, [selectedTripId, trips]);
  const currentPlan = selectedTripId ? plans[selectedTripId] ?? null : null;

  useEffect(() => {
    const saved = window.localStorage.getItem("tripmind-session");
    const savedTripId = window.localStorage.getItem("tripmind-selected-trip");
    if (saved) {
      const parsed = JSON.parse(saved) as Session;
      setSession(parsed);
      setPage("dashboard");
    }
    if (savedTripId) {
      setSelectedTripId(Number(savedTripId));
    }
  }, []);

  useEffect(() => {
    if (session) {
      window.localStorage.setItem("tripmind-session", JSON.stringify(session));
    } else {
      window.localStorage.removeItem("tripmind-session");
    }
  }, [session]);

  useEffect(() => {
    if (selectedTripId) {
      window.localStorage.setItem("tripmind-selected-trip", String(selectedTripId));
    } else {
      window.localStorage.removeItem("tripmind-selected-trip");
    }
  }, [selectedTripId]);

  const refreshTrips = async () => {
    if (!token) {
      setTrips([]);
      return;
    }
    setLoadingTrips(true);
    try {
      const data = await api.getTrips(token);
      setTrips(data);
      if (data.length && !selectedTripId) {
        setSelectedTripId(data[0].id);
      }
      if (selectedTripId && !data.some((trip) => trip.id === selectedTripId)) {
        setSelectedTripId(data[0]?.id ?? null);
      }
    } catch (error) {
      setPageError(error instanceof Error ? error.message : "Unable to load trips.");
    } finally {
      setLoadingTrips(false);
    }
  };

  useEffect(() => {
    if (token) {
      refreshTrips().catch(() => {});
    }
  }, [token]);

  const signIn = async (email: string, password: string) => {
    setAuthLoading(true);
    try {
      const response = await api.login({ email, password });
      setSession(response);
      setPage("dashboard");
      setPageError(null);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : "Unable to sign in.");
      throw error;
    } finally {
      setAuthLoading(false);
    }
  };

  const signUp = async (name: string, email: string, password: string) => {
    setAuthLoading(true);
    try {
      const response = await api.register({ name, email, password });
      setSession(response);
      setPage("dashboard");
      setPageError(null);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : "Unable to create account.");
      throw error;
    } finally {
      setAuthLoading(false);
    }
  };

  const signOut = () => {
    setSession(null);
    setTrips([]);
    setPlans({});
    setSelectedTripId(null);
    setPage("landing");
    setPageError(null);
  };

  const createTrip = async (input: TripRequest) => {
    if (!token) {
      throw new Error("Sign in first.");
    }
    const created = await api.createTrip(input, token);
    setTrips((value) => [created, ...value]);
    setSelectedTripId(created.id);
    return created;
  };

  const updateTrip = async (tripId: number, input: TripRequest) => {
    if (!token) {
      throw new Error("Sign in first.");
    }
    const updated = await api.updateTrip(tripId, input, token);
    setTrips((value) => value.map((trip) => trip.id === tripId ? updated : trip));
    setPlans((value) => {
      const clone = { ...value };
      delete clone[tripId];
      return clone;
    });
    setSelectedTripId(tripId);
    return updated;
  };

  const updateActualExpense = async (
    tripId: number,
    expenseId: number,
    actualAmount: number,
  ) => {
    if (!token) {
      throw new Error("Sign in first.");
    }
    const updated = await api.updateActualExpense(
      tripId,
      expenseId,
      actualAmount,
      token,
    );
    setTrips((value) =>
      value.map((trip) => (trip.id === tripId ? updated : trip)),
    );
    setSelectedTripId(tripId);
    return updated;
  };

  const deleteTrip = async (tripId: number) => {
    if (!token) {
      throw new Error("Sign in first.");
    }
    await api.deleteTrip(tripId, token);
    setTrips((value) => value.filter((trip) => trip.id !== tripId));
    setPlans((value) => {
      const clone = { ...value };
      delete clone[tripId];
      return clone;
    });
    if (selectedTripId === tripId) {
      setSelectedTripId(null);
      setPage("my-trips");
    }
  };

  const loadPlan = async (tripId: number) => {
    if (!token) {
      throw new Error("Sign in first.");
    }
    try {
      const plan = await api.getPlan(tripId, token);
      setPlans((value) => ({ ...value, [tripId]: plan }));
      return plan;
    } catch (error) {
      return null;
    }
  };

  const generatePlan = async (tripId: number) => {
    if (!token) {
      throw new Error("Sign in first.");
    }
    const plan = await api.generatePlan(tripId, token);
    const trip = await api.getTrip(tripId, token);
    setPlans((value) => ({ ...value, [tripId]: plan }));
    setTrips((value) => value.map((item) => item.id === tripId ? trip : item));
    setSelectedTripId(tripId);
    return plan;
  };

  const downloadPdf = async (tripId: number) => {
    if (!token) {
      throw new Error("Sign in first.");
    }
    await api.downloadPdf(tripId, token);
  };

  const downloadExcel = async (tripId: number) => {
    if (!token) {
      throw new Error("Sign in first.");
    }
    await api.downloadExcel(tripId, token);
  };

  const navigate = (nextPage: Page, options?: { tripId?: number }) => {
    if (options?.tripId) {
      setSelectedTripId(options.tripId);
    }
    if (protectedPages.includes(nextPage) && !session) {
      setPage("signin");
      return;
    }
    setPage(nextPage);
  };

  const appValue: AppCtx = {
    session,
    token,
    trips,
    plans,
    loadingTrips,
    authLoading,
    pageError,
    currentTrip,
    currentPlan,
    signIn,
    signUp,
    signOut,
    refreshTrips,
    createTrip,
    updateTrip,
    updateActualExpense,
    deleteTrip,
    generatePlan,
    loadPlan,
    downloadPdf,
    downloadExcel,
    setPageError,
  };

  const pages: Record<Page, ReactNode> = {
    landing: <LandingPage />,
    signin: <SignInPage />,
    signup: <SignUpPage />,
    "forgot-password": <ForgotPasswordPage />,
    "reset-password": <ResetPasswordPage />,
    dashboard: <DashboardPage />,
    "create-trip": <CreateTripPage />,
    "ai-loading": <AILoadingPage />,
    "trip-detail": <TripDetailPage />,
    "my-trips": <MyTripsPage />,
    "edit-trip": <EditTripPage />,
    export: <ExportPage />,
    settings: <SettingsPage />,
  };

  return (
    <AppContext.Provider value={appValue}>
      <RouterContext.Provider value={{ page, navigate, selectedTripId }}>
        {pages[page]}
      </RouterContext.Provider>
    </AppContext.Provider>
  );
}
