import {
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Home,
  Hotel,
  Info,
  Map as MapIcon,
  MapPin,
  Mountain,
  Navigation,
  Plane,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  TrainFront,
  Users,
  Utensils,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { formatInr } from '../lib/api';
import { CATEGORY_LABELS, formatConsultantAsText } from '../lib/formatConsultant';
import { downloadConsultantPdf } from '../lib/pdf';
import type {
  CompactDayCard,
  ConsultantCategory,
  ConsultantItem,
  ConsultantResponse,
  NearbyPlaceItem,
} from '../types';
import { NearbyGuidePanel } from './NearbyGuidePanel';
import { NearbyPlacesMap } from './NearbyPlacesMap';

interface ConsultantMessageCardProps {
  data: ConsultantResponse;
  isSaved?: boolean;
  saving?: boolean;
  onSave?: () => void;
  onDelete?: () => void;
  onCopySuccess?: (msg: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info', msg: string) => void;
}

function getCategoryIcon(category: ConsultantCategory) {
  switch (category) {
    case 'hotel':
      return Hotel;
    case 'pg':
      return Building2;
    case 'hostel':
    case 'homestay':
      return Home;
    case 'restaurant':
      return Utensils;
    case 'destination':
    case 'adventure':
      return Compass;
    case 'transportation':
      return TrainFront;
    case 'flights_trains':
      return Plane;
    case 'package':
      return Briefcase;
    case 'budget':
      return Wallet;
    case 'shopping':
      return ShoppingBag;
    case 'local_service':
      return MapPin;
    default:
      return Info;
  }
}

function DayItineraryCard({ day }: { day: CompactDayCard }) {
  return (
    <div className="rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] p-3.5 space-y-2 text-left">
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#E5E7EB]">
        <h4 className="font-display text-sm font-semibold text-[#1E3A5F] leading-tight">
          DAY {day.day} – {day.area}
        </h4>
        {day.dailyBudgetInr > 0 && (
          <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums whitespace-nowrap">
            {formatInr(day.dailyBudgetInr)}
          </span>
        )}
      </div>
      <ul className="space-y-1 text-xs text-[#333333] leading-snug">
        <li className="flex items-start gap-2">
          <Clock className="w-3.5 h-3.5 text-[#1E3A5F] shrink-0 mt-0.5" />
          <span>
            <strong className="text-[#1E3A5F]">Time:</strong> {day.timeWindow}
          </span>
        </li>
        {day.places.length > 0 && (
          <li className="flex items-start gap-2">
            <MapPin className="w-3.5 h-3.5 text-[#1E3A5F] shrink-0 mt-0.5" />
            <span>
              <strong className="text-[#1E3A5F]">Places:</strong> {day.places.join(', ')}
            </span>
          </li>
        )}
        {day.viewpoints.length > 0 && (
          <li className="flex items-start gap-2">
            <Mountain className="w-3.5 h-3.5 text-[#1E3A5F] shrink-0 mt-0.5" />
            <span>
              <strong className="text-[#1E3A5F]">Viewpoints:</strong> {day.viewpoints.join(', ')}
            </span>
          </li>
        )}
        {day.shops.length > 0 && (
          <li className="flex items-start gap-2">
            <ShoppingBag className="w-3.5 h-3.5 text-[#1E3A5F] shrink-0 mt-0.5" />
            <span>
              <strong className="text-[#1E3A5F]">Shops:</strong> {day.shops.join(', ')}
            </span>
          </li>
        )}
        {day.food.length > 0 && (
          <li className="flex items-start gap-2">
            <Utensils className="w-3.5 h-3.5 text-[#1E3A5F] shrink-0 mt-0.5" />
            <span>
              <strong className="text-[#1E3A5F]">Food:</strong> {day.food.join(', ')}
            </span>
          </li>
        )}
        {day.dailyBudgetInr > 0 && (
          <li className="flex items-start gap-2">
            <Wallet className="w-3.5 h-3.5 text-[#1E3A5F] shrink-0 mt-0.5" />
            <span>
              <strong className="text-[#1E3A5F]">Budget:</strong> Est. {formatInr(day.dailyBudgetInr)} / day
            </span>
          </li>
        )}
      </ul>
    </div>
  );
}

function NearestInfoTile({
  label,
  place,
  icon: Icon,
}: {
  label: string;
  place?: NearbyPlaceItem;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] p-3 text-left space-y-1">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
        <Icon className="w-3.5 h-3.5 text-[#1E3A5F] shrink-0" />
        <span className="truncate">{label}</span>
      </div>
      {place ? (
        <>
          <div className="text-xs font-semibold text-[#1E3A5F] leading-snug line-clamp-1">
            {place.name}
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#333333]">
            <span className="font-mono font-medium tabular-nums">{place.distanceKm.toFixed(1)} km</span>
            <span className={place.openingHoursVerified ? 'truncate' : 'text-slate-500 italic truncate'}>
              {place.openingHoursVerified ? place.openingHours : 'Hours N/A'}
            </span>
          </div>
        </>
      ) : (
        <div className="text-[11px] text-slate-500 italic">Not mapped in radius</div>
      )}
    </div>
  );
}

function CompactComparisonTable({
  category,
  items,
}: {
  category: ConsultantCategory;
  items: ConsultantItem[];
}) {
  if (items.length === 0) return null;

  if (category === 'pg') {
    return (
      <div className="overflow-x-auto border border-[#E5E7EB] rounded-lg">
        <table className="w-full text-xs text-left border-collapse min-w-[540px]">
          <thead className="bg-[#F3F4F6] text-[#1E3A5F] border-b border-[#E5E7EB]">
            <tr>
              <th className="py-2 px-3 font-semibold">PG Name</th>
              <th className="py-2 px-3 font-semibold">Type</th>
              <th className="py-2 px-3 font-semibold">Rent / Month</th>
              <th className="py-2 px-3 font-semibold">Deposit</th>
              <th className="py-2 px-3 font-semibold">Food</th>
              <th className="py-2 px-3 font-semibold">Sharing</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB] bg-white">
            {items.map((item, idx) => (
              <tr key={`${item.name}-${idx}`}>
                <td className="py-2 px-3 font-semibold text-[#1E3A5F]">{item.name}</td>
                <td className="py-2 px-3 text-[#333333]">{item.accommodationType || 'Not verified'}</td>
                <td className="py-2 px-3 font-mono font-semibold text-[#2563EB] tabular-nums">
                  {item.price || 'Not verified'}
                </td>
                <td className="py-2 px-3 text-[#333333]">{item.securityDeposit || 'Not verified'}</td>
                <td className="py-2 px-3 text-[#333333]">{item.foodAvailability || 'Not verified'}</td>
                <td className="py-2 px-3 text-[#333333]">{item.roomTypes?.join(', ') || 'Not verified'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (category === 'hotel' || category === 'hostel' || category === 'homestay') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {items.map((item, idx) => (
          <div
            key={`${item.name}-${idx}`}
            className="rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] p-3.5 space-y-1.5 text-left"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] text-[#2563EB] font-medium">
                  {item.categoryLabel || 'Hotel'}
                </div>
                <div className="font-display text-sm font-semibold text-[#1E3A5F] leading-snug">
                  {item.name}
                </div>
              </div>
              <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums shrink-0">
                {item.price || 'Not verified'}
              </span>
            </div>
            {item.address && (
              <div className="text-xs text-slate-600 truncate">{item.address}</div>
            )}
            {item.facilities && item.facilities.length > 0 && (
              <div className="text-[11px] text-[#333333]">
                {item.facilities.slice(0, 4).join(' · ')}
              </div>
            )}
            <div className="text-[11px] text-slate-500 italic">
              Availability: {item.availability || 'Not verified'}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {items.map((item, idx) => (
        <div
          key={`${item.name}-${idx}`}
          className="rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] p-3.5 space-y-1 text-left"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="font-display text-sm font-semibold text-[#1E3A5F]">{item.name}</div>
            {item.price && (
              <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums shrink-0">
                {item.price}
              </span>
            )}
          </div>
          {item.address && <div className="text-xs text-slate-600 truncate">{item.address}</div>}
          {(item.openingHours || item.duration) && (
            <div className="text-[11px] text-[#333333]">
              {item.openingHours ? `Hours: ${item.openingHours}` : item.duration}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function ConsultantMessageCard({
  data,
  isSaved = false,
  saving = false,
  onSave,
  onDelete,
  onCopySuccess,
  onNotify,
}: ConsultantMessageCardProps) {
  const [copied, setCopied] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const Icon = getCategoryIcon(data.category);
  const ng = data.nearbyGuide;
  const mode = data.responseMode || (data.dayPlan?.length ? 'itinerary' : ng ? 'places' : 'advisory');
  const budget = ng?.budgetSummary;
  const travellers = Math.max(
    1,
    data.shortSummary?.travellers || budget?.travellersAssumed || 2
  );

  const directionsUrl = ng?.route?.googleMapsDirectionsUrl
    ? ng.route.googleMapsDirectionsUrl
    : ng
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ng.destinationName)}`
    : data.location
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.location)}`
    : '';

  const compactPlacesList: NearbyPlaceItem[] = ng
    ? [...ng.sections.attractions.slice(0, 4), ...ng.sections.viewpoints.slice(0, 2)]
    : [];

  const handleCopy = async () => {
    const text = formatConsultantAsText(data);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onCopySuccess?.('Copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onCopySuccess?.('Could not access clipboard.');
    }
  };

  const handleDownloadPdf = () => {
    try {
      downloadConsultantPdf(data);
      onNotify?.('success', 'PDF downloaded.');
    } catch {
      onNotify?.('error', 'Could not generate PDF.');
    }
  };

  return (
    <article className="w-full rounded-lg bg-white border border-[#E5E7EB] shadow-sm overflow-hidden text-left">
      {/* Compact Navy Blue Header */}
      <div className="px-4 py-3 bg-[#1E3A5F] text-white flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {ng?.destinationImageUrl ? (
            <img
              src={ng.destinationImageUrl}
              alt={ng.destinationName}
              className="w-10 h-10 rounded-md object-cover border border-white/20 shrink-0 bg-white/10"
              loading="lazy"
            />
          ) : (
            <div className="w-8 h-8 rounded-md bg-white/10 flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4 text-white" />
            </div>
          )}
          <div className="min-w-0">
            <div className="text-[11px] text-white/80 truncate">
              {CATEGORY_LABELS[data.category] || 'Travel Plan'}
              {data.location ? ` · ${data.location.split(',')[0]}` : ''}
            </div>
            <h3 className="font-display text-sm sm:text-base font-semibold text-white leading-tight truncate">
              {data.title}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-white/90 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Copy"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
          </button>
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="px-2.5 py-1.5 rounded-md text-xs font-medium text-white/90 hover:text-white hover:bg-red-600/80 transition-colors cursor-pointer"
            >
              Remove
            </button>
          )}
        </div>
      </div>

      {/* Scannable Body */}
      <div className="p-4 sm:p-5 space-y-4">
        {/* Short One-Line Summary */}
        <p className="text-sm text-[#333333] leading-snug">{data.summary}</p>

        {/* Smart Follow-Up Questions */}
        {data.needsClarification && data.followUpQuestions.length > 0 && (
          <div className="rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] p-3.5 space-y-1.5">
            <div className="text-xs font-semibold text-[#1E3A5F]">
              Please share these details so I can give accurate results:
            </div>
            <ol className="list-decimal pl-5 space-y-1 text-xs sm:text-sm text-[#333333]">
              {data.followUpQuestions.map((q, idx) => (
                <li key={idx}>{q}</li>
              ))}
            </ol>
          </div>
        )}

        {/* 1. SHORT TRAVEL SUMMARY (always crisp & scannable) */}
        {!data.needsClarification && data.shortSummary && (mode === 'itinerary' || mode === 'places') && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            <div className="rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] p-2.5">
              <div className="flex items-center gap-1 text-[11px] text-slate-600">
                <MapPin className="w-3 h-3 text-[#1E3A5F]" />
                <span>Destination</span>
              </div>
              <div className="font-display text-xs sm:text-sm font-semibold text-[#1E3A5F] mt-0.5 truncate">
                {data.shortSummary.destination}
              </div>
            </div>
            <div className="rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] p-2.5">
              <div className="flex items-center gap-1 text-[11px] text-slate-600">
                <Calendar className="w-3 h-3 text-[#1E3A5F]" />
                <span>Duration</span>
              </div>
              <div className="font-display text-xs sm:text-sm font-semibold text-[#1E3A5F] mt-0.5 tabular-nums">
                {data.shortSummary.daysCount} Day{data.shortSummary.daysCount > 1 ? 's' : ''}
              </div>
            </div>
            <div className="rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] p-2.5">
              <div className="flex items-center gap-1 text-[11px] text-slate-600">
                <Users className="w-3 h-3 text-[#1E3A5F]" />
                <span>Travellers</span>
              </div>
              <div className="font-display text-xs sm:text-sm font-semibold text-[#1E3A5F] mt-0.5 tabular-nums">
                {data.shortSummary.travellers}
              </div>
            </div>
            <div className="rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] p-2.5">
              <div className="flex items-center gap-1 text-[11px] text-slate-600">
                <Wallet className="w-3 h-3 text-[#1E3A5F]" />
                <span>Est. Budget</span>
              </div>
              <div className="font-mono text-xs sm:text-sm font-semibold text-[#2563EB] mt-0.5 tabular-nums">
                {data.shortSummary.totalBudgetInr > 0
                  ? formatInr(data.shortSummary.totalBudgetInr)
                  : 'See table'}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] p-2.5">
              <div className="flex items-center gap-1 text-[11px] text-slate-600">
                <Clock className="w-3 h-3 text-[#1E3A5F]" />
                <span>Best Season</span>
              </div>
              <div className="font-display text-xs sm:text-sm font-semibold text-[#1E3A5F] mt-0.5 truncate">
                {data.shortSummary.bestSeason}
              </div>
            </div>
          </div>
        )}

        {/* 2. SMART MODE CONTENT */}
        {/* A) Day-wise compact cards ONLY when mode is itinerary */}
        {!data.needsClarification && mode === 'itinerary' && data.dayPlan && data.dayPlan.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#1E3A5F] uppercase tracking-wide">
              Day-Wise Itinerary
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {data.dayPlan.map((day) => (
                <DayItineraryCard key={day.day} day={day} />
              ))}
            </div>
          </div>
        )}

        {/* B) Compact destination list ONLY when mode is places */}
        {!data.needsClarification && mode === 'places' && compactPlacesList.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#1E3A5F] uppercase tracking-wide">
              Top Places Near {ng?.destinationName}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {compactPlacesList.map((place) => (
                <div
                  key={place.id}
                  className="rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] px-3 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#1E3A5F] truncate">{place.name}</div>
                    <div className="text-[11px] text-slate-600 truncate">
                      {place.category} ·{' '}
                      <span className={place.openingHoursVerified ? '' : 'italic'}>
                        {place.openingHoursVerified ? place.openingHours : 'Hours not verified'}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono text-[11px] font-semibold text-[#1E3A5F] tabular-nums">
                      {place.distanceKm.toFixed(1)} km
                    </div>
                    <a
                      href={place.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-[#2563EB] hover:text-[#1E3A5F] underline underline-offset-2"
                    >
                      Map
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* C) Short hotel / PG / advisory cards when no nearbyGuide override */}
        {!data.needsClarification && !ng && data.items.length > 0 && (
          <CompactComparisonTable category={data.category} items={data.items} />
        )}

        {/* 3. COMPACT BUDGET SUMMARY (Per-Person + Group Total) */}
        {!data.needsClarification && budget && budget.items.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#1E3A5F] uppercase tracking-wide">
              Budget Summary (Estimate · {travellers} Traveller{travellers > 1 ? 's' : ''})
            </div>
            <div className="overflow-x-auto border border-[#E5E7EB] rounded-lg">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-[#F3F4F6] text-[#1E3A5F] border-b border-[#E5E7EB]">
                  <tr>
                    <th className="py-2 px-3 font-semibold">Category</th>
                    <th className="py-2 px-3 font-semibold text-right">Per Person</th>
                    <th className="py-2 px-3 font-semibold text-right">Group Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] bg-white">
                  {budget.items.slice(0, 6).map((row, idx) => {
                    const groupVal = Math.round(row.averageInr);
                    const perPerson = Math.round(groupVal / travellers);
                    return (
                      <tr key={idx}>
                        <td className="py-1.5 px-3 text-[#333333] font-medium">{row.category}</td>
                        <td className="py-1.5 px-3 text-right font-mono text-[#333333] tabular-nums">
                          {formatInr(perPerson)}
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono font-medium text-[#1E3A5F] tabular-nums">
                          {formatInr(groupVal)}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-[#F3F4F6] font-semibold">
                    <td className="py-2 px-3 text-[#1E3A5F]">Total Estimated Budget</td>
                    <td className="py-2 px-3 text-right font-mono text-[#2563EB] tabular-nums">
                      {formatInr(budget.perPersonInr)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-[#1E3A5F] tabular-nums">
                      {formatInr(budget.estimatedTotalInr || budget.averageTotalInr)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Fallback simple budget rows for non-nearbyGuide responses */}
        {!data.needsClarification && !budget && data.budgetRows.length > 0 && (
          <div className="overflow-x-auto border border-[#E5E7EB] rounded-lg">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-[#F3F4F6] text-[#1E3A5F] border-b border-[#E5E7EB]">
                <tr>
                  <th className="py-2 px-3 font-semibold">Category</th>
                  <th className="py-2 px-3 font-semibold text-right">Estimate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] bg-white">
                {data.budgetRows.map((row, idx) => (
                  <tr key={idx}>
                    <td className="py-1.5 px-3 font-medium text-[#1E3A5F]">{row.label}</td>
                    <td className="py-1.5 px-3 text-right font-mono font-semibold text-[#2563EB] tabular-nums">
                      {row.estimate}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 4. NEAREST INFORMATION (4 quick tiles) */}
        {!data.needsClarification && ng && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#1E3A5F] uppercase tracking-wide">
                Nearest Places
              </div>
              {ng.route && (
                <div className="text-[11px] text-[#333333] tabular-nums">
                  From {ng.route.origin.split(',')[0]}: <strong className="text-[#1E3A5F]">{ng.route.distanceText}</strong> · {ng.route.durationText}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              <NearestInfoTile label="Nearest Tourist Place" place={ng.sections.attractions[0]} icon={Compass} />
              <NearestInfoTile label="Nearest Viewpoint" place={ng.sections.viewpoints[0]} icon={Mountain} />
              <NearestInfoTile label="Nearest Shopping" place={ng.sections.shopping[0]} icon={ShoppingBag} />
              <NearestInfoTile label="Nearest Restaurant" place={ng.sections.restaurants[0]} icon={Utensils} />
            </div>
          </div>
        )}

        {/* 5. ACTION BUTTONS */}
        {!data.needsClarification && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {ng && (
              <button
                type="button"
                onClick={() => setShowMap((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>{showMap ? 'Hide Map' : 'View on Map'}</span>
              </button>
            )}

            {directionsUrl && (
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium text-[#1E3A5F] bg-[#F3F4F6] hover:bg-[#E5E7EB] border border-[#E5E7EB] transition-colors whitespace-nowrap shrink-0"
              >
                <Navigation className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Get Directions</span>
              </a>
            )}

            {(ng || data.items.length > 0 || data.notes.length > 0 || data.sources.length > 0) && (
              <button
                type="button"
                onClick={() => setShowDetails((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium text-[#1E3A5F] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>{showDetails ? 'Hide Details' : 'View Details'}</span>
              </button>
            )}

            {onSave && (
              <button
                type="button"
                onClick={onSave}
                disabled={saving || isSaved}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default ${
                  isSaved
                    ? 'bg-[#1E3A5F] text-white'
                    : 'text-[#1E3A5F] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB]'
                }`}
              >
                {isSaved ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                <span>{isSaved ? 'Saved' : saving ? 'Saving...' : 'Save Trip'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium text-[#1E3A5F] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
          </div>
        )}

        {/* Inline Interactive Map (only opened when user clicks View on Map) */}
        {showMap && ng && (
          <div className="pt-2 border-t border-[#E5E7EB]">
            <NearbyPlacesMap
              center={ng.mapCenter}
              destinationName={ng.destinationName}
              sections={ng.sections}
              route={ng.route}
            />
          </div>
        )}

        {/* Expanded Additional Details (ONLY shown when user clicks View Details) */}
        {showDetails && (
          <div className="pt-3 border-t border-[#E5E7EB] space-y-4">
            {ng && <NearbyGuidePanel guide={ng} onNotify={onNotify} />}

            {!ng && data.items.length > 0 && (
              <div className="space-y-2.5">
                {data.items.map((item, idx) => (
                  <div
                    key={`det-${item.name}-${idx}`}
                    className="rounded-lg border border-[#E5E7EB] bg-white p-3.5 text-xs text-[#333333] space-y-1.5"
                  >
                    <div className="font-semibold text-[#1E3A5F]">
                      {idx + 1}. {item.name}
                    </div>
                    {item.description && <p>{item.description}</p>}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                      {item.checkInOut && <div><strong>Check-in/out:</strong> {item.checkInOut}</div>}
                      {item.distanceInfo && <div><strong>Distance:</strong> {item.distanceInfo}</div>}
                      {item.contact && <div><strong>Contact:</strong> {item.contact}</div>}
                      {item.openingHours && <div><strong>Hours:</strong> {item.openingHours}</div>}
                      {item.securityDeposit && <div><strong>Deposit:</strong> {item.securityDeposit}</div>}
                      {item.foodAvailability && <div><strong>Food:</strong> {item.foodAvailability}</div>}
                    </div>
                    {item.bookingUrl && (
                      <a
                        href={item.bookingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#2563EB] hover:text-[#1E3A5F] underline underline-offset-2"
                      >
                        <span>View Verified Link</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}

            {data.notes.length > 0 && (
              <div className="text-xs text-[#333333] space-y-1">
                <div className="font-semibold text-[#1E3A5F]">Key Notes</div>
                <ul className="list-disc pl-4 space-y-0.5">
                  {data.notes.map((n, idx) => (
                    <li key={idx}>{n}</li>
                  ))}
                </ul>
              </div>
            )}

            {data.sources.length > 0 && (
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-[#1E3A5F]">Web References</div>
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {data.sources.map((src, idx) => (
                    <a
                      key={`${src.url}-${idx}`}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#2563EB] hover:text-[#1E3A5F] underline underline-offset-2"
                    >
                      <span className="max-w-[200px] truncate">{src.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Compact Verification Footnote */}
        <div className="flex items-start gap-1.5 pt-2 border-t border-[#E5E7EB] text-[11px] text-slate-500">
          {data.liveDataAvailable ? (
            <ShieldCheck className="w-3.5 h-3.5 text-[#1E3A5F] shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="w-3.5 h-3.5 text-[#1E3A5F] shrink-0 mt-0.5" />
          )}
          <span>{data.verificationNotice}</span>
        </div>
      </div>
    </article>
  );
}
