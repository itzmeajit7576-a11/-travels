import { GoogleGenAI } from '@google/genai';
import { fetchLiveNearbyPlaces } from './places.ts';
import type { LiveNearbyBundle, NearbyPlaceSectionKey } from './places.ts';

export interface ItineraryRequestParams {
  destination: string;
  startingLocation: string;
  startDate: string;
  endDate: string;
  daysCount: number;
  travellers: number;
  budgetInr: number;
  travelStyle: string;
  interests: string[];
  transportPref: string;
  accommodationPref: string;
  language: 'en' | 'hi' | 'kn';
}

export interface ChatTurnInput {
  role: 'user' | 'assistant';
  text: string;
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

export interface NearbyBudgetSummary {
  currency: string;
  minimumTotalInr: number;
  averageTotalInr: number;
  estimatedTotalInr: number;
  perPersonInr: number;
  travellersAssumed: number;
  daysAssumed: number;
  items: Array<{
    category: string;
    minimumInr: number;
    averageInr: number;
    notes: string;
    status: 'verified' | 'estimate';
  }>;
}

export interface NearbyGuidePayload {
  destinationName: string;
  destinationDisplayName: string;
  startingLocation: string;
  mapCenter: { lat: number; lng: number };
  destinationImageUrl?: string;
  bestTimeToVisit: string;
  sections: Record<NearbyPlaceSectionKey, LiveNearbyBundle['sections']['attractions']>;
  route?: LiveNearbyBundle['route'];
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
  nearbyGuide?: NearbyGuidePayload;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets to enable AI features.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function languageInstruction(lang: 'en' | 'hi' | 'kn'): string {
  if (lang === 'hi') {
    return 'Respond naturally in Hindi (हिन्दी) for all descriptions, activity titles, tips, food recommendations, and summaries. Keep proper place names clear (can include English in parentheses if helpful for navigation/map pins). JSON keys MUST remain in English.';
  }
  if (lang === 'kn') {
    return 'Respond naturally in Kannada (ಕನ್ನಡ) for all descriptions, activity titles, tips, food recommendations, and summaries. Keep proper place names clear (can include English in parentheses if helpful for navigation/map pins). JSON keys MUST remain in English.';
  }
  return 'Respond in formal, grammatically correct, concise professional English without unnecessary emojis.';
}

const ITINERARY_SCHEMA = {
  type: 'object',
  properties: {
    tripTitle: { type: 'string' },
    summary: { type: 'string' },
    destinationOverview: { type: 'string' },
    bestTimeToVisit: { type: 'string' },
    recommendedRoute: { type: 'string' },
    currency: { type: 'string' },
    totalEstimatedCostInr: { type: 'number' },
    budgetNote: { type: 'string' },
    budgetBreakdown: {
      type: 'object',
      properties: {
        transportation: { type: 'number' },
        accommodation: { type: 'number' },
        food: { type: 'number' },
        activities: { type: 'number' },
        shopping: { type: 'number' },
        other: { type: 'number' },
      },
      required: ['transportation', 'accommodation', 'food', 'activities', 'shopping', 'other'],
    },
    transportationSuggestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          mode: { type: 'string' },
          details: { type: 'string' },
          estimatedCostInr: { type: 'number' },
        },
        required: ['mode', 'details', 'estimatedCostInr'],
      },
    },
    accommodationSuggestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          tier: { type: 'string' },
          area: { type: 'string' },
          estimatedPerNightInr: { type: 'number' },
          whyRecommended: { type: 'string' },
        },
        required: ['name', 'tier', 'area', 'estimatedPerNightInr', 'whyRecommended'],
      },
    },
    days: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          day: { type: 'integer' },
          date: { type: 'string' },
          title: { type: 'string' },
          theme: { type: 'string' },
          estimatedDayCostInr: { type: 'number' },
          morning: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              description: { type: 'string' },
              location: { type: 'string' },
              duration: { type: 'string' },
              estimatedCostInr: { type: 'number' },
              lat: { type: 'number' },
              lng: { type: 'number' },
            },
            required: ['title', 'description', 'location', 'duration', 'estimatedCostInr', 'lat', 'lng'],
          },
          afternoon: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              description: { type: 'string' },
              location: { type: 'string' },
              duration: { type: 'string' },
              estimatedCostInr: { type: 'number' },
              lat: { type: 'number' },
              lng: { type: 'number' },
            },
            required: ['title', 'description', 'location', 'duration', 'estimatedCostInr', 'lat', 'lng'],
          },
          evening: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              description: { type: 'string' },
              location: { type: 'string' },
              duration: { type: 'string' },
              estimatedCostInr: { type: 'number' },
              lat: { type: 'number' },
              lng: { type: 'number' },
            },
            required: ['title', 'description', 'location', 'duration', 'estimatedCostInr', 'lat', 'lng'],
          },
          foodRecommendations: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                dish: { type: 'string' },
                place: { type: 'string' },
                mealType: { type: 'string' },
                estimatedCostInr: { type: 'number' },
              },
              required: ['dish', 'place', 'mealType', 'estimatedCostInr'],
            },
          },
          attractions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                description: { type: 'string' },
                bestTime: { type: 'string' },
                entryFeeInr: { type: 'number' },
                lat: { type: 'number' },
                lng: { type: 'number' },
              },
              required: ['name', 'description', 'bestTime', 'entryFeeInr', 'lat', 'lng'],
            },
          },
          transportTip: { type: 'string' },
        },
        required: [
          'day',
          'date',
          'title',
          'theme',
          'estimatedDayCostInr',
          'morning',
          'afternoon',
          'evening',
          'foodRecommendations',
          'attractions',
          'transportTip',
        ],
      },
    },
    travelTips: {
      type: 'array',
      items: { type: 'string' },
    },
    packingChecklist: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: [
    'tripTitle',
    'summary',
    'destinationOverview',
    'bestTimeToVisit',
    'recommendedRoute',
    'currency',
    'totalEstimatedCostInr',
    'budgetNote',
    'budgetBreakdown',
    'transportationSuggestions',
    'accommodationSuggestions',
    'days',
    'travelTips',
    'packingChecklist',
  ],
};

const CONSULTANT_SCHEMA = {
  type: 'object',
  properties: {
    category: {
      type: 'string',
      enum: [
        'hotel',
        'pg',
        'hostel',
        'homestay',
        'restaurant',
        'destination',
        'transportation',
        'flights_trains',
        'package',
        'budget',
        'adventure',
        'shopping',
        'local_service',
        'general',
      ],
    },
    title: { type: 'string' },
    location: { type: 'string' },
    summary: { type: 'string' },
    needsClarification: { type: 'boolean' },
    followUpQuestions: {
      type: 'array',
      items: { type: 'string' },
    },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          address: { type: 'string' },
          categoryLabel: { type: 'string' },
          accommodationType: { type: 'string' },
          origin: { type: 'string' },
          destination: { type: 'string' },
          transportType: { type: 'string' },
          duration: { type: 'string' },
          cuisine: { type: 'string' },
          description: { type: 'string' },
          price: { type: 'string' },
          securityDeposit: { type: 'string' },
          foodAvailability: { type: 'string' },
          checkInOut: { type: 'string' },
          openingHours: { type: 'string' },
          bestTime: { type: 'string' },
          distanceInfo: { type: 'string' },
          contact: { type: 'string' },
          bookingUrl: { type: 'string' },
          facilities: { type: 'array', items: { type: 'string' } },
          roomTypes: { type: 'array', items: { type: 'string' } },
          highlights: { type: 'array', items: { type: 'string' } },
          activities: { type: 'array', items: { type: 'string' } },
          options: { type: 'array', items: { type: 'string' } },
          tips: { type: 'array', items: { type: 'string' } },
          availability: { type: 'string' },
          verificationStatus: { type: 'string' },
        },
        required: ['name'],
      },
    },
    budgetRows: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          estimate: { type: 'string' },
          notes: { type: 'string' },
        },
        required: ['label', 'estimate', 'notes'],
      },
    },
    notes: {
      type: 'array',
      items: { type: 'string' },
    },
    verificationNotice: { type: 'string' },
    liveDataAvailable: { type: 'boolean' },
    responseMode: {
      type: 'string',
      enum: ['itinerary', 'places', 'hotels', 'pg', 'advisory'],
    },
    bestTimeToVisit: { type: 'string' },
    shortSummary: {
      type: 'object',
      properties: {
        destination: { type: 'string' },
        daysCount: { type: 'integer' },
        travellers: { type: 'integer' },
        totalBudgetInr: { type: 'number' },
        perPersonBudgetInr: { type: 'number' },
        bestSeason: { type: 'string' },
      },
      required: [
        'destination',
        'daysCount',
        'travellers',
        'totalBudgetInr',
        'perPersonBudgetInr',
        'bestSeason',
      ],
    },
    dayPlan: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          day: { type: 'integer' },
          area: { type: 'string' },
          timeWindow: { type: 'string' },
          places: { type: 'array', items: { type: 'string' } },
          viewpoints: { type: 'array', items: { type: 'string' } },
          shops: { type: 'array', items: { type: 'string' } },
          food: { type: 'array', items: { type: 'string' } },
          dailyBudgetInr: { type: 'number' },
        },
        required: ['day', 'area', 'timeWindow', 'places', 'viewpoints', 'shops', 'food', 'dailyBudgetInr'],
      },
    },
    routeTransportOptions: { type: 'array', items: { type: 'string' } },
    alongTheRoute: { type: 'array', items: { type: 'string' } },
    budgetSummary: {
      type: 'object',
      properties: {
        minimumTotalInr: { type: 'number' },
        averageTotalInr: { type: 'number' },
        estimatedTotalInr: { type: 'number' },
        perPersonInr: { type: 'number' },
        travellersAssumed: { type: 'integer' },
        daysAssumed: { type: 'integer' },
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              category: { type: 'string' },
              minimumInr: { type: 'number' },
              averageInr: { type: 'number' },
              notes: { type: 'string' },
              status: { type: 'string', enum: ['verified', 'estimate'] },
            },
            required: ['category', 'minimumInr', 'averageInr', 'notes', 'status'],
          },
        },
      },
      required: [
        'minimumTotalInr',
        'averageTotalInr',
        'estimatedTotalInr',
        'perPersonInr',
        'travellersAssumed',
        'daysAssumed',
        'items',
      ],
    },
  },
  required: [
    'category',
    'title',
    'location',
    'summary',
    'needsClarification',
    'followUpQuestions',
    'items',
    'budgetRows',
    'notes',
    'verificationNotice',
    'liveDataAvailable',
  ],
};

export async function generateTravelItinerary(params: ItineraryRequestParams) {
  const ai = getGeminiClient();

  const prompt = [
    `Create a realistic, well-paced ${params.daysCount}-day travel itinerary from ${params.startingLocation} to ${params.destination}.`,
    `Travel Dates: ${params.startDate} to ${params.endDate}.`,
    `Travellers: ${params.travellers}.`,
    `Target Total Budget (INR): ₹${params.budgetInr.toLocaleString('en-IN')} for all travellers combined.`,
    `Travel Style: ${params.travelStyle}.`,
    `Personal Interests: ${params.interests.length > 0 ? params.interests.join(', ') : 'General sightseeing and local culture'}.`,
    `Transportation Preference: ${params.transportPref}.`,
    `Accommodation Preference: ${params.accommodationPref}.`,
    '',
    'Requirements:',
    '- All monetary estimates must be realistic indicative amounts in INR (never claim live hotel availability or live ticket prices; note they are indicative estimates).',
    '- Ensure budgetBreakdown values sum accurately to totalEstimatedCostInr, staying close to or explaining clearly if the target budget is tight.',
    '- Generate exactly ' + params.daysCount + ' day entries in the days array with morning, afternoon, evening slots.',
    '- Provide accurate real-world approximate latitude (lat) and longitude (lng) coordinates for every morning/afternoon/evening location and attraction so they can be plotted cleanly on an OpenStreetMap route map.',
    '- Include practical local food recommendations, transit advice, recommended sightseeing route order, and actionable travel tips.',
    '- Set currency to "INR".',
  ].join('\n');

  const systemInstruction = `You are TRAVELMATE AI, an expert travel architect specializing in realistic, culturally rich, geographically accurate itineraries in Indian Rupees (INR). ${languageInstruction(params.language)}`;

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: prompt,
    system_instruction: systemInstruction,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: ITINERARY_SCHEMA,
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('The AI service returned an empty itinerary response. Please try again.');
  }

  return JSON.parse(rawText);
}

function extractGroundedSources(steps: unknown): ConsultantSource[] {
  const seen = new Set<string>();
  const sources: ConsultantSource[] = [];
  if (!Array.isArray(steps)) return sources;

  for (const step of steps) {
    const s = step as {
      type?: string;
      content?: Array<{
        type?: string;
        annotations?: Array<{ type?: string; url?: string; title?: string }>;
      }>;
    };
    if (s.type === 'model_output' && Array.isArray(s.content)) {
      for (const block of s.content) {
        if (block.type === 'text' && Array.isArray(block.annotations)) {
          for (const ann of block.annotations) {
            if (
              ann.type === 'url_citation' &&
              typeof ann.url === 'string' &&
              ann.url.startsWith('https://') &&
              !seen.has(ann.url)
            ) {
              seen.add(ann.url);
              sources.push({
                title: (ann.title || new URL(ann.url).hostname).trim(),
                url: ann.url,
              });
            }
          }
        }
      }
    }
  }
  return sources.slice(0, 8);
}

function isSafeHttpsUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function detectResponseMode(userText: string): ConsultantResponseMode {
  const lower = userText.toLowerCase();
  const hasDayCount = /\b(\d+)\s*[-\s]?\s*days?\b|\bweekend\b|\bweek\b/.test(lower);
  const asksTrip = /\b(plan a trip|plan trip|itinerary|vacation|holiday|tour plan|full trip|trip to|trip plan)\b/.test(
    lower
  );
  const asksPg = /\b(pg|paying guest|co-living)\b/.test(lower);
  const asksHotel = /\b(hotels?|resorts?|hostels?|homestays?|stay|rooms?)\b/.test(lower);
  const asksPlaces = /\b(places to visit|places near|attractions|viewpoints|explore|sightseeing|things to do|nearby)\b/.test(
    lower
  );

  if (asksPg && !asksTrip) return 'pg';
  if (asksHotel && !asksTrip && !hasDayCount && !asksPlaces) return 'hotels';
  if (asksTrip || hasDayCount) return 'itinerary';
  if (asksPlaces) return 'places';
  return 'advisory';
}

function parseTripMetrics(userText: string): { days: number; travellers: number } {
  const lower = userText.toLowerCase();
  let days = 3;
  const dayMatch = lower.match(/\b(\d{1,2})\s*[-\s]?\s*days?\b/);
  if (dayMatch) {
    days = Math.min(10, Math.max(1, Number(dayMatch[1])));
  } else if (/\bweekend\b/.test(lower)) {
    days = 2;
  } else if (/\bweek\b/.test(lower)) {
    days = 7;
  }

  let travellers = 2;
  const trvMatch = lower.match(/\b(\d{1,2})\s*(?:people|persons|travellers|travelers|adults|friends|members|guests)\b/);
  if (trvMatch) {
    travellers = Math.min(20, Math.max(1, Number(trvMatch[1])));
  } else if (/\bsolo\b|\b1 person\b|\balone\b/.test(lower)) {
    travellers = 1;
  } else if (/\bfamily\b/.test(lower)) {
    travellers = 4;
  } else if (/\bcouple\b/.test(lower)) {
    travellers = 2;
  }

  return { days, travellers };
}

function extractLocationIntent(text: string): { destination?: string; origin?: string } {
  const cleaned = text.trim().replace(/[?!.]+$/g, '');
  const lower = cleaned.toLowerCase();

  // Skip vague queries with no real destination
  if (
    /^(i need a pg|suggest a hotel|budget-friendly destinations|plan a family vacation|show me nearby places|hi|hello|help)$/i.test(
      cleaned
    ) ||
    lower === 'pg' ||
    lower === 'hotel'
  ) {
    return {};
  }

  let origin: string | undefined;
  let working = cleaned;

  const fromToMatch = working.match(/\bfrom\s+([a-zA-Z][a-zA-Z\s&-]{1,35}?)\s+(?:to|towards)\s+([a-zA-Z][a-zA-Z\s&-]{1,40})/i);
  if (fromToMatch) {
    const destClean = fromToMatch[2]
      .replace(/\b(under|with|for|budget|family|solo|days?|night|rs|inr|tomorrow|next|weekend)\b.*$/i, '')
      .trim();
    return {
      origin: fromToMatch[1].trim(),
      destination: destClean,
    };
  }

  const trailingFromMatch = working.match(/\bfrom\s+([a-zA-Z][a-zA-Z\s&-]{1,35})$/i);
  if (trailingFromMatch) {
    origin = trailingFromMatch[1].trim();
    working = working.slice(0, trailingFromMatch.index).trim();
  }

  const destinationPatterns = [
    /(?:places to visit near|places near|attractions near|things to do near|visit near|around|near)\s+([a-zA-Z][a-zA-Z\s&-]{1,40})/i,
    /(?:plan a trip to|plan trip to|trip to|travel to|guide to|guide for|explore|visit|tour of|itinerary for|about)\s+([a-zA-Z][a-zA-Z\s&-]{1,40})/i,
    /(?:viewpoints|restaurants|cafes|hotels|markets|shopping|shops|temples|beaches|parks|museums|waterfalls|route|distance)\s+(?:in|at|near|around|to)\s+([a-zA-Z][a-zA-Z\s&-]{1,40})/i,
  ];

  for (const pat of destinationPatterns) {
    const m = working.match(pat);
    if (m?.[1]) {
      const candidate = m[1]
        .replace(/\b(under|with|for|budget|family|solo|days?|night|rs|inr|tomorrow|next|weekend)\b.*$/i, '')
        .trim();
      if (candidate.length >= 2 && !/^(me|here|this|that|my|there)$/i.test(candidate)) {
        return { destination: candidate, origin };
      }
    }
  }

  // Handle short direct city/region names (1-3 words, e.g. "Goa", "Jaipur", "South Goa")
  if (
    /^[a-zA-Z][a-zA-Z\s]{1,28}$/.test(working) &&
    working.split(/\s+/).length <= 3 &&
    !/\b(hotel|pg|hostel|trip|budget|vacation|family|recommend|suggest|help|plan)\b/i.test(working)
  ) {
    return { destination: working, origin };
  }

  return { origin };
}

function shouldAttachNearbyGuide(mode: ConsultantResponseMode, userText: string): boolean {
  if (mode === 'pg' || mode === 'hotels') return false;
  if (mode === 'itinerary' || mode === 'places') return true;
  const lower = userText.toLowerCase();
  return /\b(places|nearby|near|attractions|viewpoints|markets?|shopping|restaurants?|cafes?|timings?|route|distance|guide|explore|visit)\b/.test(
    lower
  );
}

export async function generateConsultantResponse(
  messages: ChatTurnInput[],
  language: 'en' | 'hi' | 'kn',
  tripContext?: string,
  explicitStartingLocation?: string
): Promise<ConsultantResponse> {
  const ai = getGeminiClient();
  const latestUserText = [...messages].reverse().find((m) => m.role === 'user')?.text || '';
  const detectedMode = detectResponseMode(latestUserText);
  const { days: requestedDays, travellers: requestedTravellers } = parseTripMetrics(latestUserText);
  const intent = extractLocationIntent(latestUserText);
  const resolvedOrigin = explicitStartingLocation?.trim() || intent.origin || '';

  // Pre-fetch real live OpenStreetMap nearby places & OSRM route when a destination is clearly mentioned
  let liveBundle: LiveNearbyBundle | null = null;
  if (intent.destination && shouldAttachNearbyGuide(detectedMode, latestUserText)) {
    try {
      liveBundle = await fetchLiveNearbyPlaces(intent.destination, resolvedOrigin || undefined);
    } catch {
      liveBundle = null;
    }
  }

  const liveSummaryBlock = liveBundle
    ? [
        '',
        'VERIFIED LIVE OPENSTREETMAP & OSRM CONTEXT (use real names below when available; never invent fake addresses/hours/contacts):',
        `Destination: ${liveBundle.destination.displayName}`,
        liveBundle.route
          ? `Route from ${liveBundle.route.origin}: ${liveBundle.route.distanceText}, ${liveBundle.route.durationText}`
          : 'Starting Location: Not provided',
        `Mapped Attractions: ${liveBundle.sections.attractions.slice(0, 8).map((p) => p.name).join(', ') || 'None'}`,
        `Mapped Viewpoints: ${liveBundle.sections.viewpoints.slice(0, 5).map((p) => p.name).join(', ') || 'None'}`,
        `Mapped Shops/Markets: ${liveBundle.sections.shopping.slice(0, 5).map((p) => p.name).join(', ') || 'None'}`,
        `Mapped Restaurants/Cafes: ${liveBundle.sections.restaurants.slice(0, 5).map((p) => p.name).join(', ') || 'None'}`,
      ].join('\n')
    : '';

  const systemInstruction = [
    'You are TravelMate AI, a concise, professional travel consultant.',
    'STRICT BREVITY RULE: Users must understand the complete plan in 10–15 seconds. NO long paragraphs, NO emojis, NO repetitive prose.',
    'Set `summary` to ONE short sentence max (under 18 words).',
    '',
    `DETECTED RESPONSE MODE: "${detectedMode}" (preserve exact mode in responseMode):`,
    '- If mode is "itinerary" (complete trip request):',
    `  * Generate EXACTLY ${requestedDays} day cards in \`dayPlan\` (Day 1 to Day ${requestedDays}).`,
    '  * Each day card MUST be crisp (short place names only, NO paragraphs):',
    '    - area: short area/neighbourhood name (e.g. "North Goa")',
    '    - timeWindow: e.g. "9 AM – 6 PM"',
    '    - places: 2–3 short key locations',
    '    - viewpoints: 1–2 short scenic spots',
    '    - shops: 1–2 short market/shopping names',
    '    - food: 1–2 short restaurant/dish names',
    '    - dailyBudgetInr: realistic indicative total daily cost in INR for the whole group',
    `  * Populate \`shortSummary\` for ${requestedDays} day(s) and ${requestedTravellers} traveller(s) with totalBudgetInr, perPersonBudgetInr, and crisp bestSeason (e.g. "Nov – Feb").`,
    '  * Populate `budgetSummary` in INR with EXACT categories: Transportation, Accommodation, Food, Shopping, Activities (all status: "estimate" unless verified). Ensure perPersonInr = round(total / travellers).',
    '- If mode is "places" (tourist places / nearby query):',
    '  * Leave `dayPlan` EMPTY ([]). Do NOT force an itinerary.',
    '  * Still populate `shortSummary` (concise destination, bestSeason, estimated budget), `budgetSummary`, and `bestTimeToVisit`.',
    '- If mode is "hotels" (hotels only):',
    '  * Leave `dayPlan` EMPTY ([]). Provide 2–4 concise hotel cards in `items[]` only (never invent fake phone numbers or URLs).',
    '- If mode is "pg" (PG only):',
    '  * Leave `dayPlan` EMPTY ([]). If location/budget/sharing type missing, set needsClarification = true with short followUpQuestions. Otherwise return 2–4 compact PG cards in `items[]`.',
    '',
    'ACCURACY & HONESTY:',
    '- NEVER invent fake addresses, phone numbers, URLs, opening hours, or live room availability.',
    '- Mark unverified prices/timings clearly as "Not verified" or indicative estimates.',
    '',
    languageInstruction(language),
    liveSummaryBlock,
    tripContext ? `Active trip context:\n${tripContext}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const inputBlocks = messages.map((m) =>
    m.role === 'user'
      ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: m.text }] }
      : { type: 'model_output' as const, content: [{ type: 'text' as const, text: m.text }] }
  );

  let interaction;
  let usedSearch = !liveBundle && (detectedMode === 'hotels' || detectedMode === 'pg' || detectedMode === 'advisory');
  try {
    interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputBlocks,
      system_instruction: systemInstruction,
      ...(usedSearch ? { tools: [{ type: 'google_search' }] } : {}),
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: CONSULTANT_SCHEMA,
      },
    });
  } catch (err) {
    usedSearch = false;
    const msg = (err as Error)?.message || '';
    if (msg.includes('GEMINI_API_KEY') || msg.includes('PERMISSION_DENIED') || msg.includes('RESOURCE_EXHAUSTED')) {
      throw err;
    }
    interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputBlocks,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: CONSULTANT_SCHEMA,
      },
    });
  }

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('The AI consultant returned an empty response. Please try again.');
  }

  const parsed = JSON.parse(rawText) as Partial<ConsultantResponse> & {
    bestTimeToVisit?: string;
    routeTransportOptions?: string[];
    alongTheRoute?: string[];
    budgetSummary?: NearbyBudgetSummary;
  };
  const sources = usedSearch ? extractGroundedSources(interaction.steps) : [];
  const sourceUrls = new Set(sources.map((s) => s.url));

  const sanitizedItems: ConsultantItem[] = Array.isArray(parsed.items)
    ? parsed.items
        .filter((it) => it && typeof it.name === 'string' && it.name.trim().length > 0)
        .map((it) => {
          const candidateUrl = typeof it.bookingUrl === 'string' ? it.bookingUrl.trim() : '';
          const verifiedUrl =
            isSafeHttpsUrl(candidateUrl) && (sources.length === 0 ? false : sourceUrls.has(candidateUrl))
              ? candidateUrl
              : '';
          return {
            ...it,
            bookingUrl: verifiedUrl,
            availability: it.availability || 'Not verified',
            verificationStatus:
              it.verificationStatus ||
              (verifiedUrl || sources.length > 0 ? 'Partially verified' : 'Estimate — verify directly'),
          };
        })
    : [];

  const category = (parsed.category as ConsultantCategory) || 'general';
  const finalMode: ConsultantResponseMode = parsed.needsClarification
    ? detectedMode
    : (parsed.responseMode as ConsultantResponseMode) || detectedMode;

  let nearbyGuide: NearbyGuidePayload | undefined;

  if (liveBundle && !parsed.needsClarification && shouldAttachNearbyGuide(finalMode, latestUserText)) {
    const mergedRoute = liveBundle.route
      ? {
          ...liveBundle.route,
          transportOptions:
            Array.isArray(parsed.routeTransportOptions) && parsed.routeTransportOptions.length > 0
              ? parsed.routeTransportOptions
              : liveBundle.route.transportOptions,
          alongTheRoute: Array.isArray(parsed.alongTheRoute) ? parsed.alongTheRoute.slice(0, 6) : [],
        }
      : undefined;

    const rawBudget = parsed.budgetSummary;
    const travellersSafe = Math.max(1, Math.round(Number(rawBudget?.travellersAssumed) || requestedTravellers));
    const daysSafe = Math.max(1, Math.round(Number(rawBudget?.daysAssumed) || requestedDays));

    const cleanBudget: NearbyBudgetSummary | undefined = rawBudget
      ? {
          currency: 'INR',
          minimumTotalInr: Math.max(0, Math.round(Number(rawBudget.minimumTotalInr) || 0)),
          averageTotalInr: Math.max(0, Math.round(Number(rawBudget.averageTotalInr) || 0)),
          estimatedTotalInr: Math.max(0, Math.round(Number(rawBudget.estimatedTotalInr) || 0)),
          perPersonInr: Math.max(
            0,
            Math.round(
              Number(rawBudget.perPersonInr) ||
                (Number(rawBudget.estimatedTotalInr) || Number(rawBudget.averageTotalInr) || 0) / travellersSafe
            )
          ),
          travellersAssumed: travellersSafe,
          daysAssumed: daysSafe,
          items: Array.isArray(rawBudget.items)
            ? rawBudget.items.map((item) => ({
                category: String(item.category || 'Expense'),
                minimumInr: Math.max(0, Math.round(Number(item.minimumInr) || 0)),
                averageInr: Math.max(0, Math.round(Number(item.averageInr) || 0)),
                notes: String(item.notes || ''),
                status: item.status === 'verified' ? 'verified' : 'estimate',
              }))
            : [],
        }
      : undefined;

    nearbyGuide = {
      destinationName: liveBundle.destination.name,
      destinationDisplayName: liveBundle.destination.displayName,
      startingLocation: liveBundle.origin?.displayName || resolvedOrigin,
      mapCenter: { lat: liveBundle.destination.lat, lng: liveBundle.destination.lng },
      destinationImageUrl: liveBundle.destinationImageUrl,
      bestTimeToVisit: parsed.bestTimeToVisit || 'Oct – Mar (pleasant season)',
      sections: liveBundle.sections,
      route: mergedRoute,
      budgetSummary: cleanBudget,
      dataSource: liveBundle.dataSource,
      totalPlacesFound: liveBundle.totalFound,
    };
  }

  const cleanDayPlan: CompactDayCard[] | undefined =
    finalMode === 'itinerary' && Array.isArray(parsed.dayPlan) && parsed.dayPlan.length > 0
      ? parsed.dayPlan.slice(0, 10).map((d, idx) => ({
          day: Number(d.day) || idx + 1,
          area: String(d.area || nearbyGuide?.destinationName || 'Local Sightseeing'),
          timeWindow: String(d.timeWindow || '9 AM – 6 PM'),
          places: Array.isArray(d.places) ? d.places.filter(Boolean).slice(0, 3) : [],
          viewpoints: Array.isArray(d.viewpoints) ? d.viewpoints.filter(Boolean).slice(0, 2) : [],
          shops: Array.isArray(d.shops) ? d.shops.filter(Boolean).slice(0, 2) : [],
          food: Array.isArray(d.food) ? d.food.filter(Boolean).slice(0, 2) : [],
          dailyBudgetInr: Math.max(0, Math.round(Number(d.dailyBudgetInr) || 0)),
        }))
      : undefined;

  const cleanShortSummary: ShortTravelSummary | undefined =
    parsed.shortSummary || nearbyGuide
      ? {
          destination:
            parsed.shortSummary?.destination ||
            nearbyGuide?.destinationName ||
            parsed.location ||
            'Destination',
          daysCount: Math.max(
            1,
            Math.round(Number(parsed.shortSummary?.daysCount) || cleanDayPlan?.length || requestedDays)
          ),
          travellers: Math.max(
            1,
            Math.round(
              Number(parsed.shortSummary?.travellers) ||
                nearbyGuide?.budgetSummary?.travellersAssumed ||
                requestedTravellers
            )
          ),
          totalBudgetInr: Math.max(
            0,
            Math.round(
              Number(parsed.shortSummary?.totalBudgetInr) ||
                nearbyGuide?.budgetSummary?.estimatedTotalInr ||
                nearbyGuide?.budgetSummary?.averageTotalInr ||
                0
            )
          ),
          perPersonBudgetInr: Math.max(
            0,
            Math.round(
              Number(parsed.shortSummary?.perPersonBudgetInr) ||
                nearbyGuide?.budgetSummary?.perPersonInr ||
                0
            )
          ),
          bestSeason:
            parsed.shortSummary?.bestSeason || nearbyGuide?.bestTimeToVisit || 'Oct – Mar',
        }
      : undefined;

  return {
    category,
    responseMode: finalMode,
    title:
      parsed.title ||
      (nearbyGuide ? `${nearbyGuide.destinationName} Travel Plan` : 'Travel Advisory'),
    location: parsed.location || nearbyGuide?.destinationDisplayName || '',
    summary: parsed.summary || 'Compact summary below.',
    shortSummary: cleanShortSummary,
    dayPlan: cleanDayPlan,
    needsClarification: Boolean(parsed.needsClarification),
    followUpQuestions: Array.isArray(parsed.followUpQuestions)
      ? parsed.followUpQuestions.filter((q) => typeof q === 'string' && q.trim().length > 0)
      : [],
    items: nearbyGuide && (finalMode === 'itinerary' || finalMode === 'places') ? [] : sanitizedItems,
    budgetRows: Array.isArray(parsed.budgetRows)
      ? parsed.budgetRows.filter((r) => r && typeof r.label === 'string' && typeof r.estimate === 'string')
      : [],
    notes: Array.isArray(parsed.notes)
      ? parsed.notes.filter((n) => typeof n === 'string' && n.trim().length > 0).slice(0, 4)
      : [],
    verificationNotice: nearbyGuide
      ? 'Locations and distances are live from OpenStreetMap / OSRM. Unmapped hours, contacts, and live prices are marked "Not verified". Budgets are estimates.'
      : parsed.verificationNotice || 'Live prices and availability are not verified. Figures shown are estimates.',
    liveDataAvailable: Boolean(nearbyGuide && nearbyGuide.totalPlacesFound > 0) || sources.length > 0,
    sources,
    nearbyGuide,
  };
}
