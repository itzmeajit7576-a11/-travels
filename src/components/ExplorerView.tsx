import { ArrowRight, CloudSun, Loader2, MapPin, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DESTINATIONS } from '../data/destinations';
import { TRANSLATIONS } from '../i18n';
import type { DestinationInfo, Language, WeatherData } from '../types';
import { apiRequest } from '../lib/api';
import { DestinationCard } from './DestinationCard';
import { VoiceSearchButton } from './VoiceSearchButton';

interface ExplorerViewProps {
  language: Language;
  selectedDestination: DestinationInfo | null;
  onSelectDestination: (dest: DestinationInfo | null) => void;
  onPlanDestination: (dest: DestinationInfo) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function ExplorerView({
  language,
  selectedDestination,
  onSelectDestination,
  onPlanDestination,
  onNotify,
}: ExplorerViewProps) {
  const [filter, setFilter] = useState<'All' | 'India' | 'International'>('All');
  const [query, setQuery] = useState('');
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const t = TRANSLATIONS[language];

  const filtered = DESTINATIONS.filter((d) => {
    const matchesCategory = filter === 'All' || d.category === filter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      d.name.toLowerCase().includes(q) ||
      d.region.toLowerCase().includes(q) ||
      d.country.toLowerCase().includes(q) ||
      d.attractions.some((a) => a.toLowerCase().includes(q));
    return matchesCategory && matchesQuery;
  });

  useEffect(() => {
    if (!selectedDestination) {
      setWeather(null);
      setWeatherError(null);
      return;
    }

    let cancelled = false;
    const lookupName = selectedDestination.name.split('&')[0].trim();
    setWeatherLoading(true);
    setWeatherError(null);

    apiRequest<WeatherData>(`/api/weather?city=${encodeURIComponent(lookupName)}`)
      .then((data) => {
        if (!cancelled) setWeather(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setWeather(null);
          setWeatherError((err as Error).message || 'Live weather unavailable right now.');
        }
      })
      .finally(() => {
        if (!cancelled) setWeatherLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedDestination]);

  return (
    <div className="max-w-[1200px] mx-auto px-5 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-[#102A43] tracking-tight">
            {t.explorer.title}
          </h1>
          <p className="mt-2 text-slate-600 text-sm md:text-base max-w-2xl">
            {t.explorer.subtitle}
          </p>
        </div>

        {/* Segmented Filter Tabs */}
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 self-start md:self-auto">
          {([
            ['All', t.explorer.all],
            ['India', t.explorer.india],
            ['International', t.explorer.international],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === key
                  ? 'bg-white text-[#102A43] shadow-sm'
                  : 'text-slate-600 hover:text-[#102A43]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Search bar with voice */}
      <div className="mb-8 max-w-xl flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 shadow-sm focus-within:border-[#38BDF8] transition-colors">
        <Search className="w-4 h-4 text-slate-400 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.explorer.searchPlaceholder}
          className="w-full bg-transparent text-sm text-[#102A43] placeholder:text-slate-400 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <VoiceSearchButton
          language={language}
          onResult={(text) => {
            setQuery(text);
            onNotify('success', `Filtered by: "${text}"`);
          }}
          onUnsupported={(msg) => onNotify('info', msg)}
          className="w-8 h-8"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-slate-200">
          <p className="font-display text-lg font-semibold text-[#102A43]">No matching destinations</p>
          <p className="text-sm text-slate-500 mt-1">
            You can still generate a custom itinerary for &ldquo;{query}&rdquo; directly in the AI Planner.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((dest) => (
            <DestinationCard
              key={dest.id}
              destination={dest}
              onSelect={onSelectDestination}
            />
          ))}
        </div>
      )}

      {/* Destination Detail Modal */}
      {selectedDestination && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1B2C]/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={selectedDestination.name}
          onClick={() => onSelectDestination(null)}
        >
          <div
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-56 sm:h-64 overflow-hidden">
              {selectedDestination.image ? (
                <img
                  src={selectedDestination.image}
                  alt={selectedDestination.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className="w-full h-full"
                  style={{
                    background: `linear-gradient(135deg, ${selectedDestination.artPalette.from}, ${selectedDestination.artPalette.via}, ${selectedDestination.artPalette.to})`,
                  }}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A1B2C]/85 via-[#0A1B2C]/25 to-transparent" />
              <button
                type="button"
                onClick={() => onSelectDestination(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 text-[#102A43] flex items-center justify-center hover:bg-white transition-colors cursor-pointer"
                aria-label="Close destination details"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-5 left-6 right-6 text-white">
                <div className="text-xs text-slate-200 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>{selectedDestination.region} · {selectedDestination.country} · {selectedDestination.coords}</span>
                </div>
                <h2 className="font-display text-3xl font-bold mt-1">{selectedDestination.name}</h2>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <p className="text-sm md:text-base text-slate-600 leading-relaxed">
                {selectedDestination.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-slate-100">
                <div>
                  <div className="text-xs text-slate-500">{t.explorer.bestTime}</div>
                  <div className="font-display font-semibold text-[#102A43] mt-0.5">
                    {selectedDestination.bestTime}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Suggested Duration</div>
                  <div className="font-display font-semibold text-[#102A43] mt-0.5">
                    {selectedDestination.idealDays}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">{t.explorer.estBudget}</div>
                  <div className="font-display font-semibold text-[#102A43] mt-0.5 tabular-nums">
                    {selectedDestination.estimatedBudgetInr}
                  </div>
                </div>
              </div>

              {/* Live Open-Meteo Weather */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#102A43]">
                    <CloudSun className="w-4 h-4 text-[#0284C7]" />
                    <span>Live Weather Forecast</span>
                  </div>
                  {weather && <span className="text-xs text-slate-500">{weather.source}</span>}
                </div>
                {weatherLoading ? (
                  <div className="flex items-center gap-2 text-sm text-slate-500 py-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Fetching current conditions...</span>
                  </div>
                ) : weatherError ? (
                  <p className="text-xs text-slate-500">{weatherError}</p>
                ) : weather ? (
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between flex-wrap gap-2">
                      <div className="text-2xl font-display font-bold text-[#102A43] tabular-nums">
                        {weather.current.tempC}°C
                        <span className="text-sm font-sans font-normal text-slate-600 ml-2">
                          {weather.current.condition}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        Humidity {weather.current.humidity}% · Wind {weather.current.windKmh} km/h
                      </div>
                    </div>
                    <div className="grid grid-cols-5 gap-2 pt-2 border-t border-slate-200/70">
                      {weather.forecast.map((day) => (
                        <div key={day.date} className="text-center text-xs">
                          <div className="text-slate-500">{day.date.slice(5)}</div>
                          <div className="font-semibold text-[#102A43] tabular-nums mt-0.5">
                            {day.tempMax}° / {day.tempMin}°
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">{day.condition}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-[#102A43] mb-2">
                  Top Attractions
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {selectedDestination.attractions.join('  ·  ')}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onSelectDestination(null)}
                  className="px-5 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => onPlanDestination(selectedDestination)}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-[#FF9F43] to-[#E58122] hover:brightness-105 transition-all cursor-pointer"
                >
                  <span>Plan {selectedDestination.name} with AI</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
