import { AlertCircle, Calendar, Compass, Loader2, Sparkles, Users, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ACCOMMODATION_OPTIONS,
  INTEREST_OPTIONS,
  TRANSPORT_OPTIONS,
  TRAVEL_STYLES,
} from '../data/destinations';
import { TRANSLATIONS } from '../i18n';
import { apiRequest } from '../lib/api';
import type { GeneratedItinerary, Language, TripMeta } from '../types';
import { ItineraryView } from './ItineraryView';
import { VoiceSearchButton } from './VoiceSearchButton';

interface PlannerViewProps {
  language: Language;
  token: string | null;
  initialDraft?: Partial<TripMeta> | null;
  defaultHomeCity?: string;
  activeItinerary: GeneratedItinerary | null;
  activeMeta: TripMeta | null;
  isCurrentSaved: boolean;
  shareUrl: string | null;
  onGenerated: (itinerary: GeneratedItinerary, meta: TripMeta) => void;
  onSaveTrip: () => void;
  savingTrip: boolean;
  onShareTrip: () => void;
  onOpenBudget: () => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

function getDefaultDates() {
  const start = new Date();
  start.setDate(start.getDate() + 14);
  const end = new Date(start);
  end.setDate(start.getDate() + 3);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

export function PlannerView({
  language,
  token,
  initialDraft,
  defaultHomeCity = 'Bengaluru',
  activeItinerary,
  activeMeta,
  isCurrentSaved,
  shareUrl,
  onGenerated,
  onSaveTrip,
  savingTrip,
  onShareTrip,
  onOpenBudget,
  onNotify,
}: PlannerViewProps) {
  const defaults = getDefaultDates();
  const [destination, setDestination] = useState(initialDraft?.destination || 'Jaipur');
  const [startingLocation, setStartingLocation] = useState(initialDraft?.startingLocation || defaultHomeCity);
  const [startDate, setStartDate] = useState(initialDraft?.startDate || defaults.startDate);
  const [endDate, setEndDate] = useState(initialDraft?.endDate || defaults.endDate);
  const [travellers, setTravellers] = useState(initialDraft?.travellers || 2);
  const [budgetInr, setBudgetInr] = useState(initialDraft?.budgetInr || 30000);
  const [travelStyle, setTravelStyle] = useState(initialDraft?.travelStyle || 'Cultural');
  const [interests, setInterests] = useState<string[]>(initialDraft?.interests || ['History', 'Food']);
  const [transportPref, setTransportPref] = useState(initialDraft?.transportPref || TRANSPORT_OPTIONS[0]);
  const [accommodationPref, setAccommodationPref] = useState(
    initialDraft?.accommodationPref || ACCOMMODATION_OPTIONS[0]
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = TRANSLATIONS[language];

  useEffect(() => {
    if (!initialDraft) return;
    if (initialDraft.destination) setDestination(initialDraft.destination);
    if (initialDraft.startingLocation) setStartingLocation(initialDraft.startingLocation);
    if (initialDraft.travelStyle) setTravelStyle(initialDraft.travelStyle);
    if (initialDraft.budgetInr) setBudgetInr(initialDraft.budgetInr);
    if (initialDraft.interests) setInterests(initialDraft.interests);
  }, [initialDraft]);

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const destClean = destination.trim();
    const startClean = startingLocation.trim();
    if (destClean.length < 2) {
      setError('Please enter a valid destination city or region.');
      return;
    }
    if (startClean.length < 2) {
      setError('Please enter your starting location.');
      return;
    }
    const s = new Date(startDate + 'T00:00:00Z');
    const en = new Date(endDate + 'T00:00:00Z');
    const days = Math.floor((en.getTime() - s.getTime()) / (24 * 60 * 60 * 1000)) + 1;
    if (Number.isNaN(days) || days < 1) {
      setError('Return date must be on or after the departure date.');
      return;
    }
    if (days > 14) {
      setError('Please choose a trip length of 14 days or fewer.');
      return;
    }
    if (!Number.isFinite(budgetInr) || budgetInr < 2000) {
      setError('Please enter a total budget of at least ₹2,000.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        destination: destClean,
        startingLocation: startClean,
        startDate,
        endDate,
        travellers,
        budgetInr,
        travelStyle,
        interests,
        transportPref,
        accommodationPref,
        language,
      };
      const result = await apiRequest<{ itinerary: GeneratedItinerary; meta: TripMeta }>(
        '/api/ai/itinerary',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
        token
      );
      onGenerated(result.itinerary, result.meta);
      onNotify('success', `Generated your ${days}-day itinerary for ${destClean}.`);
    } catch (err) {
      const msg = (err as Error).message || 'Could not generate itinerary. Please try again.';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 py-12 space-y-10">
      <div>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-[#102A43] tracking-tight">
          {t.planner.title}
        </h1>
        <p className="mt-2 text-slate-600 text-sm md:text-base max-w-2xl">
          {t.planner.subtitle}
        </p>
      </div>

      {/* Planner Input Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <label htmlFor="dest" className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t.planner.destination}
            </label>
            <div className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 focus-within:border-[#38BDF8] focus-within:ring-2 focus-within:ring-[#38BDF8]/20">
              <Compass className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                id="dest"
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g., Jaipur, Kerala, Kyoto"
                required
                className="w-full text-sm text-[#102A43] focus:outline-none bg-transparent"
              />
              <VoiceSearchButton
                language={language}
                onResult={(txt) => setDestination(txt)}
                onUnsupported={(msg) => onNotify('info', msg)}
                className="w-7 h-7"
              />
            </div>
          </div>

          <div>
            <label htmlFor="origin" className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t.planner.startingLocation}
            </label>
            <input
              id="origin"
              type="text"
              value={startingLocation}
              onChange={(e) => setStartingLocation(e.target.value)}
              placeholder="e.g., Bengaluru, Mumbai, Delhi"
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#102A43] focus:outline-none focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/20"
            />
          </div>

          <div>
            <label htmlFor="travellers" className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t.planner.travellers}
            </label>
            <div className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 focus-within:border-[#38BDF8] focus-within:ring-2 focus-within:ring-[#38BDF8]/20">
              <Users className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                id="travellers"
                type="number"
                min={1}
                max={20}
                value={travellers}
                onChange={(e) => setTravellers(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                className="w-full text-sm text-[#102A43] tabular-nums focus:outline-none bg-transparent"
              />
            </div>
          </div>

          <div>
            <label htmlFor="startDate" className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t.planner.departureDate}
            </label>
            <div className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 focus-within:border-[#38BDF8] focus-within:ring-2 focus-within:ring-[#38BDF8]/20">
              <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="w-full text-sm text-[#102A43] tabular-nums focus:outline-none bg-transparent"
              />
            </div>
          </div>

          <div>
            <label htmlFor="endDate" className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t.planner.returnDate}
            </label>
            <div className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 focus-within:border-[#38BDF8] focus-within:ring-2 focus-within:ring-[#38BDF8]/20">
              <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
                className="w-full text-sm text-[#102A43] tabular-nums focus:outline-none bg-transparent"
              />
            </div>
          </div>

          <div>
            <label htmlFor="budget" className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t.planner.budgetInr}
            </label>
            <div className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 focus-within:border-[#38BDF8] focus-within:ring-2 focus-within:ring-[#38BDF8]/20">
              <Wallet className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="text-sm text-slate-500 font-mono">₹</span>
              <input
                id="budget"
                type="number"
                min={2000}
                max={5000000}
                step={500}
                value={budgetInr}
                onChange={(e) => setBudgetInr(Number(e.target.value) || 0)}
                required
                className="w-full text-sm font-mono text-[#102A43] tabular-nums focus:outline-none bg-transparent"
              />
            </div>
          </div>
        </div>

        {/* Travel Style Segmented Selector */}
        <div>
          <span className="block text-xs font-semibold text-[#102A43] mb-2">
            {t.planner.travelStyle}
          </span>
          <div className="flex flex-wrap gap-2">
            {TRAVEL_STYLES.map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setTravelStyle(style)}
                className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  travelStyle === style
                    ? 'bg-[#102A43] text-white border-[#102A43]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#38BDF8]'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        </div>

        {/* Interests Multi-Select */}
        <div>
          <span className="block text-xs font-semibold text-[#102A43] mb-2">
            {t.planner.interests}
          </span>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((interest) => {
              const selected = interests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  onClick={() => toggleInterest(interest)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-[#38BDF8]/15 text-[#0284C7] border-[#38BDF8]'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {interest}
                </button>
              );
            })}
          </div>
        </div>

        {/* Transport & Accommodation */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label htmlFor="transport" className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t.planner.transportPref}
            </label>
            <select
              id="transport"
              value={transportPref}
              onChange={(e) => setTransportPref(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#102A43] bg-white focus:outline-none focus:border-[#38BDF8]"
            >
              {TRANSPORT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="stay" className="block text-xs font-semibold text-[#102A43] mb-1.5">
              {t.planner.accommodationPref}
            </label>
            <select
              id="stay"
              value={accommodationPref}
              onChange={(e) => setAccommodationPref(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#102A43] bg-white focus:outline-none focus:border-[#38BDF8]"
            >
              {ACCOMMODATION_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Itineraries are generated in {language === 'hi' ? 'Hindi' : language === 'kn' ? 'Kannada' : 'English'} with indicative INR estimates.
          </p>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#FF9F43] to-[#E58122] hover:brightness-105 disabled:opacity-70 transition-all shadow-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating Itinerary...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{t.planner.generateBtn}</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Attractive Loading Skeleton */}
      {loading && (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-[#38BDF8]/15 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-[#0284C7] animate-spin" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-[#102A43]">
              {t.planner.generatingTitle}
            </h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              {t.planner.generatingSub}
            </p>
          </div>
          <div className="max-w-xl mx-auto space-y-2.5 pt-2">
            <div className="h-3 rounded-full bg-slate-100 animate-pulse" />
            <div className="h-3 rounded-full bg-slate-100 animate-pulse w-5/6 mx-auto" />
            <div className="h-3 rounded-full bg-slate-100 animate-pulse w-2/3 mx-auto" />
          </div>
        </div>
      )}

      {/* Generated Itinerary Display */}
      {!loading && activeItinerary && activeMeta && (
        <ItineraryView
          itinerary={activeItinerary}
          meta={activeMeta}
          language={language}
          isSaved={isCurrentSaved}
          saving={savingTrip}
          shareUrl={shareUrl}
          onSave={onSaveTrip}
          onShare={onShareTrip}
          onOpenBudget={onOpenBudget}
        />
      )}
    </div>
  );
}
