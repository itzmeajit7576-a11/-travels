export type Language = 'en' | 'hi' | 'kn';

export type PageView = 'home' | 'planner' | 'explorer' | 'budget' | 'saved' | 'profile';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  homeCity: string;
  preferredStyle: string;
  preferredLanguage: Language;
  createdAt: string;
}

export interface ActivitySlot {
  title: string;
  description: string;
  location: string;
  duration: string;
  estimatedCostInr: number;
  lat: number;
  lng: number;
}

export interface FoodRecommendation {
  dish: string;
  place: string;
  mealType: string;
  estimatedCostInr: number;
}

export interface AttractionItem {
  name: string;
  description: string;
  bestTime: string;
  entryFeeInr: number;
  lat: number;
  lng: number;
}

export interface ItineraryDay {
  day: number;
  date: string;
  title: string;
  theme: string;
  estimatedDayCostInr: number;
  morning: ActivitySlot;
  afternoon: ActivitySlot;
  evening: ActivitySlot;
  foodRecommendations: FoodRecommendation[];
  attractions: AttractionItem[];
  transportTip: string;
}

export interface BudgetBreakdown {
  transportation: number;
  accommodation: number;
  food: number;
  activities: number;
  shopping: number;
  other: number;
}

export interface GeneratedItinerary {
  tripTitle: string;
  summary: string;
  destinationOverview: string;
  bestTimeToVisit: string;
  recommendedRoute: string;
  currency: string;
  totalEstimatedCostInr: number;
  budgetNote: string;
  budgetBreakdown: BudgetBreakdown;
  transportationSuggestions: Array<{
    mode: string;
    details: string;
    estimatedCostInr: number;
  }>;
  accommodationSuggestions: Array<{
    name: string;
    tier: string;
    area: string;
    estimatedPerNightInr: number;
    whyRecommended: string;
  }>;
  days: ItineraryDay[];
  travelTips: string[];
  packingChecklist: string[];
}

export interface TripMeta {
  destination: string;
  startingLocation: string;
  startDate: string;
  endDate: string;
  daysCount?: number;
  travellers: number;
  budgetInr: number;
  travelStyle: string;
  interests: string[];
  transportPref: string;
  accommodationPref: string;
  language: Language;
}

export interface SavedTrip {
  id: string;
  shareId: string;
  title: string;
  destination: string;
  startingLocation: string;
  startDate: string;
  endDate: string;
  travellers: number;
  budgetInr: number;
  travelStyle: string;
  interests: string[];
  transportPref: string;
  accommodationPref: string;
  language: Language;
  itinerary: GeneratedItinerary;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface WeatherForecastDay {
  date: string;
  tempMax: number;
  tempMin: number;
  rainChance: number;
  condition: string;
  icon: string;
}

export interface WeatherData {
  location: string;
  latitude: number;
  longitude: number;
  current: {
    tempC: number;
    humidity: number;
    windKmh: number;
    condition: string;
    icon: string;
  };
  forecast: WeatherForecastDay[];
  source: string;
}

export interface TravelHistoryItem {
  id: string;
  destination: string;
  actionType: string;
  summary: string;
  createdAt: string;
}

export interface DestinationInfo {
  id: string;
  name: string;
  region: string;
  country: string;
  category: 'India' | 'International';
  tagline: string;
  description: string;
  bestTime: string;
  idealDays: string;
  estimatedBudgetInr: string;
  startingBudgetNumber: number;
  attractions: string[];
  defaultStyle: string;
  defaultInterests: string[];
  image?: string;
  artPalette: {
    from: string;
    via: string;
    to: string;
    accent: string;
  };
  coords: string;
  trending?: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export type ConsultantCategory =
  | 'hotel'
  | 'pg'
  | 'hostel'
  | 'homestay'
  | 'restaurant'
  | 'destination'
  | 'transportation'
  | 'flights_trains'
  | 'package'
  | 'budget'
  | 'adventure'
  | 'shopping'
  | 'local_service'
  | 'general';

export interface ConsultantItem {
  name: string;
  address?: string;
  categoryLabel?: string;
  accommodationType?: string;
  origin?: string;
  destination?: string;
  transportType?: string;
  duration?: string;
  cuisine?: string;
  description?: string;
  price?: string;
  securityDeposit?: string;
  foodAvailability?: string;
  checkInOut?: string;
  openingHours?: string;
  bestTime?: string;
  distanceInfo?: string;
  contact?: string;
  bookingUrl?: string;
  facilities?: string[];
  roomTypes?: string[];
  highlights?: string[];
  activities?: string[];
  options?: string[];
  tips?: string[];
  availability?: string;
  verificationStatus?: string;
}

export interface ConsultantSource {
  title: string;
  url: string;
}

export type NearbyPlaceSectionKey =
  | 'attractions'
  | 'viewpoints'
  | 'shopping'
  | 'restaurants'
  | 'hotels';

export interface NearbyPlaceItem {
  id: string;
  section: NearbyPlaceSectionKey;
  name: string;
  category: string;
  address: string;
  lat: number;
  lng: number;
  distanceKm: number;
  distanceLabel: string;
  travelTimeText: string;
  description: string;
  openingHours: string;
  openingHoursVerified: boolean;
  weeklyHoliday: string;
  liveOpenStatus: string;
  entryFee: string;
  entryFeeVerified: boolean;
  bestVisitingTime: string;
  visitingDuration: string;
  cuisine: string;
  priceRange: string;
  priceVerified: boolean;
  contact: string;
  website: string;
  travelTips: string;
  googleMapsUrl: string;
  verificationStatus: string;
}

export interface SmartRouteInfo {
  origin: string;
  destination: string;
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  distanceKm: number;
  distanceText: string;
  durationText: string;
  isRoadRoute: boolean;
  transportOptions: string[];
  alongTheRoute: string[];
  googleMapsDirectionsUrl: string;
  source: string;
}

export interface NearbyBudgetItem {
  category: string;
  minimumInr: number;
  averageInr: number;
  notes: string;
  status: 'verified' | 'estimate';
}

export interface NearbyBudgetSummary {
  currency: string;
  minimumTotalInr: number;
  averageTotalInr: number;
  estimatedTotalInr: number;
  perPersonInr: number;
  travellersAssumed: number;
  daysAssumed: number;
  items: NearbyBudgetItem[];
}

export interface NearbyGuideData {
  destinationName: string;
  destinationDisplayName: string;
  startingLocation: string;
  mapCenter: { lat: number; lng: number };
  destinationImageUrl?: string;
  bestTimeToVisit: string;
  sections: Record<NearbyPlaceSectionKey, NearbyPlaceItem[]>;
  route?: SmartRouteInfo;
  budgetSummary?: NearbyBudgetSummary;
  dataSource: string;
  totalPlacesFound: number;
}

export type ConsultantResponseMode = 'itinerary' | 'places' | 'hotels' | 'pg' | 'advisory';

export interface ShortTravelSummary {
  destination: string;
  daysCount: number;
  travellers: number;
  totalBudgetInr: number;
  perPersonBudgetInr: number;
  bestSeason: string;
}

export interface CompactDayCard {
  day: number;
  area: string;
  timeWindow: string;
  places: string[];
  viewpoints: string[];
  shops: string[];
  food: string[];
  dailyBudgetInr: number;
}

export interface ConsultantResponse {
  category: ConsultantCategory;
  responseMode?: ConsultantResponseMode;
  title: string;
  location: string;
  summary: string;
  shortSummary?: ShortTravelSummary;
  dayPlan?: CompactDayCard[];
  needsClarification: boolean;
  followUpQuestions: string[];
  items: ConsultantItem[];
  budgetRows: Array<{ label: string; estimate: string; notes: string }>;
  notes: string[];
  verificationNotice: string;
  liveDataAvailable: boolean;
  sources: ConsultantSource[];
  nearbyGuide?: NearbyGuideData;
}

export interface SavedConsultantResponse {
  id: string;
  category: ConsultantCategory;
  title: string;
  location: string;
  payload: ConsultantResponse;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  consultant?: ConsultantResponse;
  savedId?: string;
}
