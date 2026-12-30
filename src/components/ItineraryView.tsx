import {
  Bookmark,
  Check,
  CheckSquare,
  CloudSun,
  Download,
  Hotel,
  Loader2,
  MapPin,
  PieChart,
  Share2,
  TrainFront,
  Utensils,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { TRANSLATIONS } from '../i18n';
import { apiRequest, formatInr } from '../lib/api';
import { downloadItineraryPdf } from '../lib/pdf';
import type { GeneratedItinerary, Language, TripMeta, WeatherData } from '../types';
import { RouteMap } from './RouteMap';

interface ItineraryViewProps {
  itinerary: GeneratedItinerary;
  meta: TripMeta;
  language: Language;
  isSaved?: boolean;
  saving?: boolean;
  shareUrl?: string | null;
  onSave?: () => void;
  onShare?: () => void;
  onOpenBudget: () => void;
  readOnly?: boolean;
}

export function ItineraryView({
  itinerary,
  meta,
  language,
  isSaved = false,
  saving = false,
  shareUrl,
  onSave,
  onShare,
  onOpenBudget,
  readOnly = false,
}: ItineraryViewProps) {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [checkedPacking, setCheckedPacking] = useState<Record<string, boolean>>({});
  const t = TRANSLATIONS[language];

  useEffect(() => {
    const city = meta.destination.split('&')[0].split(',')[0].trim();
    if (!city) return;
    let cancelled = false;
    setWeatherLoading(true);
    apiRequest<WeatherData>(`/api/weather?city=${encodeURIComponent(city)}`)
      .then((data) => {
        if (!cancelled) setWeather(data);
      })
      .catch(() => {
        if (!cancelled) setWeather(null);
      })
      .finally(() => {
        if (!cancelled) setWeatherLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [meta.destination]);

  const togglePack = (item: string) => {
    setCheckedPacking((prev) => ({ ...prev, [item]: !prev[item] }));
  };

  return (
    <div className="space-y-8">
      {/* Header Summary Card */}
      <div className="rounded-2xl bg-[#102A43] text-white p-6 md:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs text-[#38BDF8] font-medium">
              {meta.startingLocation} → {meta.destination} · {meta.startDate} to {meta.endDate} · {meta.travellers} traveller{meta.travellers > 1 ? 's' : ''}
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
              {itinerary.tripTitle}
            </h2>
            <p className="text-sm md:text-base text-slate-200 leading-relaxed">{itinerary.summary}</p>
          </div>

          <div className="lg:text-right shrink-0">
            <div className="text-xs text-slate-300">Indicative Total Cost</div>
            <div className="font-display text-3xl font-extrabold text-[#FF9F43] tabular-nums mt-0.5">
              {formatInr(itinerary.totalEstimatedCostInr)}
            </div>
            <div className="text-xs text-slate-300 mt-1 tabular-nums">
              Target budget: {formatInr(meta.budgetInr)} · {meta.travelStyle}
            </div>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center gap-3">
          {!readOnly && onSave && (
            <button
              type="button"
              onClick={onSave}
              disabled={saving || isSaved}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer disabled:cursor-default ${
                isSaved
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#FF9F43] text-[#102A43] hover:bg-[#ffb062]'
              }`}
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isSaved ? (
                <Check className="w-4 h-4" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
              <span>{isSaved ? t.planner.savedLabel : t.planner.saveTrip}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => downloadItineraryPdf(itinerary, meta)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-white/12 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t.planner.downloadPdf}</span>
          </button>

          <button
            type="button"
            onClick={onOpenBudget}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-white/12 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <PieChart className="w-4 h-4" />
            <span>{t.planner.viewBudget}</span>
          </button>

          {!readOnly && onShare && (
            <button
              type="button"
              onClick={onShare}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-white/12 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>{shareUrl ? 'Copy Share Link' : t.planner.shareTrip}</span>
            </button>
          )}
        </div>
      </div>

      {/* Route overview + Live Weather */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <h3 className="font-display text-base font-bold text-[#102A43]">
            Destination Overview & Recommended Route
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">{itinerary.destinationOverview}</p>
          <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1">
            <div>
              <span className="font-semibold text-[#102A43]">Route order: </span>
              {itinerary.recommendedRoute}
            </div>
            <div>
              <span className="font-semibold text-[#102A43]">Best season: </span>
              {itinerary.bestTimeToVisit}
            </div>
            <div>
              <span className="font-semibold text-[#102A43]">Budget note: </span>
              {itinerary.budgetNote}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <CloudSun className="w-4 h-4 text-[#0284C7]" />
              <h3 className="font-display text-base font-bold text-[#102A43]">
                {t.planner.liveWeather}
              </h3>
            </div>
            {weather && <span className="text-[11px] text-slate-500">Open-Meteo</span>}
          </div>
          {weatherLoading ? (
            <div className="flex items-center gap-2 text-sm text-slate-500 py-6">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading live forecast...</span>
            </div>
          ) : weather ? (
            <div className="space-y-4">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="font-display text-3xl font-bold text-[#102A43] tabular-nums">
                    {weather.current.tempC}°C
                  </span>
                  <span className="text-sm text-slate-600 ml-2">{weather.current.condition}</span>
                </div>
                <div className="text-xs text-slate-500 tabular-nums text-right">
                  <div>Humidity {weather.current.humidity}%</div>
                  <div>Wind {weather.current.windKmh} km/h</div>
                </div>
              </div>
              <div className="grid grid-cols-5 gap-2 pt-3 border-t border-slate-100">
                {weather.forecast.map((day) => (
                  <div key={day.date} className="text-center text-xs">
                    <div className="text-slate-500">{day.date.slice(5)}</div>
                    <div className="font-semibold text-[#102A43] tabular-nums mt-0.5">
                      {day.tempMax}°
                    </div>
                    <div className="text-[11px] text-slate-400 tabular-nums">{day.tempMin}°</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-4">
              Live forecast unavailable for &ldquo;{meta.destination}&rdquo;. Check closer to departure.
            </p>
          )}
        </div>
      </div>

      {/* Interactive Leaflet Route Map */}
      <RouteMap days={itinerary.days} destination={meta.destination} />

      {/* Day-wise Timeline */}
      <div className="space-y-5">
        <h3 className="font-display text-xl md:text-2xl font-bold text-[#102A43] tracking-tight">
          Day-by-Day Schedule
        </h3>
        {itinerary.days.map((day) => (
          <div key={day.day} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-xs font-mono text-[#0284C7]">
                  Day {String(day.day).padStart(2, '0')} {day.date ? `· ${day.date}` : ''} · {day.theme}
                </div>
                <h4 className="font-display text-lg font-bold text-[#102A43] mt-0.5">{day.title}</h4>
              </div>
              <div className="text-sm font-mono font-semibold text-[#102A43] tabular-nums">
                Est. {formatInr(day.estimatedDayCostInr)}
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {([
                  [t.planner.morning, day.morning],
                  [t.planner.afternoon, day.afternoon],
                  [t.planner.evening, day.evening],
                ] as const).map(([slotLabel, slot]) => (
                  <div key={slotLabel} className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#0284C7]">
                      <span>{slotLabel}</span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {slot.duration} · {formatInr(slot.estimatedCostInr)}
                      </span>
                    </div>
                    <h5 className="font-display text-sm font-bold text-[#102A43]">{slot.title}</h5>
                    <p className="text-xs text-slate-600 leading-relaxed">{slot.description}</p>
                    <div className="flex items-center gap-1 text-xs text-slate-500 pt-1">
                      <MapPin className="w-3 h-3 text-[#FF9F43] shrink-0" />
                      <span className="truncate">{slot.location}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-slate-100">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#102A43] mb-2">
                    <Utensils className="w-3.5 h-3.5 text-[#FF9F43]" />
                    <span>{t.planner.localFood}</span>
                  </div>
                  <ul className="space-y-1.5">
                    {day.foodRecommendations.map((food, idx) => (
                      <li key={idx} className="text-xs text-slate-600 flex items-baseline justify-between gap-2">
                        <span>
                          <span className="font-medium text-[#102A43]">{food.dish}</span> · {food.place} ({food.mealType})
                        </span>
                        <span className="font-mono text-slate-500 tabular-nums shrink-0">
                          {formatInr(food.estimatedCostInr)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#102A43] mb-2">
                    <MapPin className="w-3.5 h-3.5 text-[#0284C7]" />
                    <span>{t.planner.attractions}</span>
                  </div>
                  <ul className="space-y-1.5">
                    {day.attractions.map((attr, idx) => (
                      <li key={idx} className="text-xs text-slate-600 flex items-baseline justify-between gap-2">
                        <span>
                          <span className="font-medium text-[#102A43]">{attr.name}</span> · {attr.bestTime}
                        </span>
                        <span className="font-mono text-slate-500 tabular-nums shrink-0">
                          {attr.entryFeeInr > 0 ? formatInr(attr.entryFeeInr) : 'Free'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-600">
                <TrainFront className="w-4 h-4 text-[#102A43] shrink-0 mt-0.5" />
                <span>
                  <span className="font-semibold text-[#102A43]">Local transport tip: </span>
                  {day.transportTip}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Transport & Stay Suggestions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <TrainFront className="w-4 h-4 text-[#0284C7]" />
            <h3 className="font-display text-base font-bold text-[#102A43]">
              Transportation Suggestions
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {itinerary.transportationSuggestions.map((item, idx) => (
              <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-[#102A43]">{item.mode}</div>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{item.details}</p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#102A43] tabular-nums shrink-0">
                  {formatInr(item.estimatedCostInr)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Hotel className="w-4 h-4 text-[#FF9F43]" />
            <h3 className="font-display text-base font-bold text-[#102A43]">
              Accommodation Suggestions
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {itinerary.accommodationSuggestions.map((stay, idx) => (
              <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-[#102A43]">
                    {stay.name} <span className="font-normal text-slate-500">· {stay.tier}</span>
                  </div>
                  <div className="text-xs text-slate-500">{stay.area}</div>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{stay.whyRecommended}</p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#102A43] tabular-nums shrink-0 text-right">
                  {formatInr(stay.estimatedPerNightInr)}/night
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tips & Packing Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <h3 className="font-display text-base font-bold text-[#102A43]">
            {t.planner.travelTips}
          </h3>
          <ul className="space-y-2 text-sm text-slate-600 list-disc pl-5">
            {itinerary.travelTips.map((tip, idx) => (
              <li key={idx} className="leading-relaxed">{tip}</li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-[#0284C7]" />
            <h3 className="font-display text-base font-bold text-[#102A43]">
              {t.planner.packingList}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {itinerary.packingChecklist.map((item) => {
              const checked = Boolean(checkedPacking[item]);
              return (
                <label
                  key={item}
                  className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePack(item)}
                    className="rounded border-slate-300 text-[#102A43] focus:ring-[#38BDF8]"
                  />
                  <span className={checked ? 'line-through text-slate-400' : ''}>{item}</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
