import {
  Calendar,
  Clock,
  Compass,
  ExternalLink,
  Hotel,
  Loader2,
  MapPin,
  Mountain,
  Navigation,
  Route as RouteIcon,
  ShoppingBag,
  Ticket,
  Utensils,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { apiRequest, formatInr } from '../lib/api';
import type { NearbyGuideData, NearbyPlaceItem, SmartRouteInfo } from '../types';
import { NearbyPlacesMap } from './NearbyPlacesMap';

interface NearbyGuidePanelProps {
  guide: NearbyGuideData;
  onNotify?: (type: 'success' | 'error' | 'info', msg: string) => void;
}

type GuideTab =
  | 'all'
  | 'map'
  | 'attractions'
  | 'viewpoints'
  | 'shopping'
  | 'food'
  | 'hotels'
  | 'timings'
  | 'budget';

const TABS: Array<{ id: GuideTab; label: string }> = [
  { id: 'all', label: 'All Sections' },
  { id: 'map', label: 'Map' },
  { id: 'attractions', label: 'Attractions' },
  { id: 'viewpoints', label: 'Viewpoints' },
  { id: 'shopping', label: 'Shopping' },
  { id: 'food', label: 'Food' },
  { id: 'hotels', label: 'Hotels' },
  { id: 'timings', label: 'Timings & Fees' },
  { id: 'budget', label: 'Budget & Route' },
];

function PlaceCard({ place, showViewpointFields = false }: { place: NearbyPlaceItem; showViewpointFields?: boolean }) {
  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white p-3.5 space-y-2 flex flex-col justify-between">
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#2563EB]">{place.category}</div>
            <h5 className="font-display text-sm font-semibold text-[#1E3A5F] leading-snug">
              {place.name}
            </h5>
          </div>
          <span className="shrink-0 font-mono text-[11px] font-medium text-[#1E3A5F] bg-[#F3F4F6] border border-[#E5E7EB] rounded px-2 py-0.5 tabular-nums">
            {place.distanceKm.toFixed(1)} km
          </span>
        </div>

        <div className="text-xs text-slate-600 flex items-start gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#1E3A5F]/70 shrink-0 mt-0.5" />
          <span className="leading-snug">{place.address}</span>
        </div>

        {place.description && (
          <p className="text-xs text-[#333333] leading-relaxed">{place.description}</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1 pt-1 text-[11px] text-[#333333]">
          <div>
            <span className="font-semibold text-[#1E3A5F]">Travel Time: </span>
            {place.travelTimeText}
          </div>
          <div>
            <span className="font-semibold text-[#1E3A5F]">Hours: </span>
            <span className={place.openingHoursVerified ? 'text-[#333333]' : 'text-slate-500 italic'}>
              {place.openingHours}
            </span>
          </div>
          {showViewpointFields ? (
            <>
              <div>
                <span className="font-semibold text-[#1E3A5F]">Best Time: </span>
                {place.bestVisitingTime}
              </div>
              <div>
                <span className="font-semibold text-[#1E3A5F]">Duration: </span>
                {place.visitingDuration || '45–90 mins (est.)'}
              </div>
            </>
          ) : null}
          {place.entryFee && place.entryFee !== 'N/A' && (
            <div>
              <span className="font-semibold text-[#1E3A5F]">Entry Fee: </span>
              <span className={place.entryFeeVerified ? 'text-[#1E3A5F] font-medium' : 'text-slate-500 italic'}>
                {place.entryFee}
              </span>
            </div>
          )}
          {showViewpointFields && place.travelTips && (
            <div className="sm:col-span-2 text-slate-600">
              <span className="font-semibold text-[#1E3A5F]">Note: </span>
              {place.travelTips}
            </div>
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-[#E5E7EB] flex items-center justify-between gap-2 text-[11px]">
        <span className="text-slate-500">{place.verificationStatus}</span>
        <a
          href={place.googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:text-[#1E3A5F] underline underline-offset-2 shrink-0"
        >
          <span>Google Maps</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}

function SectionHeading({
  icon: Icon,
  letter,
  title,
  count,
}: {
  icon: React.ComponentType<{ className?: string }>;
  letter: string;
  title: string;
  count?: number;
}) {
  return (
    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5E7EB]">
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-[#1E3A5F] shrink-0" />
        <h4 className="font-display text-sm font-semibold text-[#1E3A5F]">
          {letter}. {title}
        </h4>
      </div>
      {typeof count === 'number' && (
        <span className="text-[11px] text-slate-500 tabular-nums">{count} mapped</span>
      )}
    </div>
  );
}

export function NearbyGuidePanel({ guide, onNotify }: NearbyGuidePanelProps) {
  const [activeTab, setActiveTab] = useState<GuideTab>('all');
  const [routeState, setRouteState] = useState<SmartRouteInfo | undefined>(guide.route);
  const [originInput, setOriginInput] = useState(guide.startingLocation || '');
  const [routeLoading, setRouteLoading] = useState(false);

  const { attractions, viewpoints, shopping, restaurants, hotels } = guide.sections;

  const timingsRows = [...attractions, ...viewpoints, ...shopping, ...restaurants].slice(0, 18);
  const feeRows = [...attractions, ...viewpoints].slice(0, 14);

  const showSection = (tab: GuideTab) => activeTab === 'all' || activeTab === tab;

  const handleCalculateRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = originInput.trim();
    if (cleaned.length < 2 || routeLoading) return;
    setRouteLoading(true);
    try {
      const res = await apiRequest<{ route: SmartRouteInfo }>(
        `/api/places/route?origin=${encodeURIComponent(cleaned)}&destination=${encodeURIComponent(
          guide.destinationName
        )}`
      );
      setRouteState(res.route);
      onNotify?.('success', `Calculated route from ${cleaned} to ${guide.destinationName}.`);
    } catch (err) {
      onNotify?.('error', (err as Error).message || 'Could not calculate route.');
    } finally {
      setRouteLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Compact Destination Header with Optional Thumbnail */}
      <div className="rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] p-3.5 flex flex-col sm:flex-row sm:items-center gap-3.5">
        {guide.destinationImageUrl && (
          <img
            src={guide.destinationImageUrl}
            alt={guide.destinationName}
            className="w-full sm:w-24 h-28 sm:h-20 object-cover rounded-md border border-[#E5E7EB] shrink-0 bg-white"
            loading="lazy"
          />
        )}
        <div className="flex-1 min-w-0 space-y-1">
          <div className="text-[11px] font-medium text-[#2563EB]">
            Smart Local Travel Guide · {guide.totalPlacesFound} live mapped locations
          </div>
          <div className="font-display text-base font-semibold text-[#1E3A5F] truncate">
            {guide.destinationDisplayName}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#333333]">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#1E3A5F]" />
              <span>Best time: {guide.bestTimeToVisit}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Section Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === t.id
                ? 'bg-[#1E3A5F] text-white'
                : 'bg-[#F3F4F6] text-[#333333] hover:bg-[#E5E7EB] border border-[#E5E7EB]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Interactive Map */}
      {showSection('map') && (
        <NearbyPlacesMap
          center={guide.mapCenter}
          destinationName={guide.destinationName}
          sections={guide.sections}
          route={routeState}
        />
      )}

      {/* A. Nearby Tourist Attractions */}
      {showSection('attractions') && (
        <section className="space-y-2.5">
          <SectionHeading
            icon={Compass}
            letter="A"
            title="Nearby Tourist Attractions"
            count={attractions.length}
          />
          {attractions.length === 0 ? (
            <p className="text-xs text-slate-500 italic">
              No attractions were mapped in this OpenStreetMap radius. Try opening the location in Google Maps above.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {attractions.map((place) => (
                <PlaceCard key={place.id} place={place} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* B. Best Viewpoints & Scenic Places */}
      {showSection('viewpoints') && (
        <section className="space-y-2.5">
          <SectionHeading
            icon={Mountain}
            letter="B"
            title="Best Viewpoints & Scenic Places"
            count={viewpoints.length}
          />
          {viewpoints.length === 0 ? (
            <p className="text-xs text-slate-500 italic">
              No dedicated viewpoints or waterfalls were mapped within the 12 km OpenStreetMap radius for this destination.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {viewpoints.map((place) => (
                <PlaceCard key={place.id} place={place} showViewpointFields />
              ))}
            </div>
          )}
        </section>
      )}

      {/* C. Shopping Places and Markets */}
      {showSection('shopping') && (
        <section className="space-y-2.5">
          <SectionHeading
            icon={ShoppingBag}
            letter="C"
            title="Shopping Places and Markets"
            count={shopping.length}
          />
          {shopping.length === 0 ? (
            <p className="text-xs text-slate-500 italic">
              No shopping centres or markets were mapped in this radius.
            </p>
          ) : (
            <div className="overflow-x-auto border border-[#E5E7EB] rounded-lg">
              <table className="w-full text-xs text-left border-collapse min-w-[600px]">
                <thead className="bg-[#F3F4F6] text-[#1E3A5F] border-b border-[#E5E7EB]">
                  <tr>
                    <th className="py-2 px-3 font-semibold">Name</th>
                    <th className="py-2 px-3 font-semibold">Type</th>
                    <th className="py-2 px-3 font-semibold">Distance</th>
                    <th className="py-2 px-3 font-semibold">Business Hours</th>
                    <th className="py-2 px-3 font-semibold">Map</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] bg-white">
                  {shopping.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F3F4F6]/60">
                      <td className="py-2 px-3 font-semibold text-[#1E3A5F]">
                        <div>{p.name}</div>
                        <div className="text-[11px] font-normal text-slate-500 truncate max-w-[200px]">
                          {p.address}
                        </div>
                      </td>
                      <td className="py-2 px-3 text-[#333333]">{p.category}</td>
                      <td className="py-2 px-3 font-mono text-[#1E3A5F] tabular-nums whitespace-nowrap">
                        {p.distanceKm.toFixed(1)} km
                      </td>
                      <td className={`py-2 px-3 ${p.openingHoursVerified ? 'text-[#333333]' : 'text-slate-500 italic'}`}>
                        {p.openingHours}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <a
                          href={p.googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#2563EB] hover:text-[#1E3A5F] underline underline-offset-2"
                        >
                          Open
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* D. Restaurants and Cafes */}
      {showSection('food') && (
        <section className="space-y-2.5">
          <SectionHeading
            icon={Utensils}
            letter="D"
            title="Restaurants and Cafes"
            count={restaurants.length}
          />
          {restaurants.length === 0 ? (
            <p className="text-xs text-slate-500 italic">
              No restaurants or cafes were mapped in this radius.
            </p>
          ) : (
            <div className="overflow-x-auto border border-[#E5E7EB] rounded-lg">
              <table className="w-full text-xs text-left border-collapse min-w-[620px]">
                <thead className="bg-[#F3F4F6] text-[#1E3A5F] border-b border-[#E5E7EB]">
                  <tr>
                    <th className="py-2 px-3 font-semibold">Restaurant / Cafe</th>
                    <th className="py-2 px-3 font-semibold">Cuisine</th>
                    <th className="py-2 px-3 font-semibold">Price Range</th>
                    <th className="py-2 px-3 font-semibold">Distance</th>
                    <th className="py-2 px-3 font-semibold">Hours</th>
                    <th className="py-2 px-3 font-semibold">Map</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] bg-white">
                  {restaurants.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F3F4F6]/60">
                      <td className="py-2 px-3 font-semibold text-[#1E3A5F]">
                        <div>{p.name}</div>
                        <div className="text-[11px] font-normal text-slate-500">{p.category}</div>
                      </td>
                      <td className="py-2 px-3 text-[#333333]">{p.cuisine || 'Not specified'}</td>
                      <td className="py-2 px-3 text-slate-500 italic whitespace-nowrap">
                        {p.priceRange || 'Not verified'}
                      </td>
                      <td className="py-2 px-3 font-mono text-[#1E3A5F] tabular-nums whitespace-nowrap">
                        {p.distanceKm.toFixed(1)} km
                      </td>
                      <td className={`py-2 px-3 ${p.openingHoursVerified ? 'text-[#333333]' : 'text-slate-500 italic'}`}>
                        {p.openingHours}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <a
                          href={p.googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#2563EB] hover:text-[#1E3A5F] underline underline-offset-2"
                        >
                          Open
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* E. Nearby Hotels */}
      {showSection('hotels') && (
        <section className="space-y-2.5">
          <SectionHeading
            icon={Hotel}
            letter="E"
            title="Nearby Hotels & Accommodation"
            count={hotels.length}
          />
          {hotels.length === 0 ? (
            <p className="text-xs text-slate-500 italic">
              No hotels or guesthouses were mapped in this radius.
            </p>
          ) : (
            <div className="overflow-x-auto border border-[#E5E7EB] rounded-lg">
              <table className="w-full text-xs text-left border-collapse min-w-[580px]">
                <thead className="bg-[#F3F4F6] text-[#1E3A5F] border-b border-[#E5E7EB]">
                  <tr>
                    <th className="py-2 px-3 font-semibold">Property</th>
                    <th className="py-2 px-3 font-semibold">Type</th>
                    <th className="py-2 px-3 font-semibold">Distance</th>
                    <th className="py-2 px-3 font-semibold">Rate / Contact</th>
                    <th className="py-2 px-3 font-semibold">Map</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] bg-white">
                  {hotels.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F3F4F6]/60">
                      <td className="py-2 px-3 font-semibold text-[#1E3A5F]">
                        <div>{p.name}</div>
                        <div className="text-[11px] font-normal text-slate-500 truncate max-w-[200px]">
                          {p.address}
                        </div>
                      </td>
                      <td className="py-2 px-3 text-[#333333]">{p.category}</td>
                      <td className="py-2 px-3 font-mono text-[#1E3A5F] tabular-nums whitespace-nowrap">
                        {p.distanceKm.toFixed(1)} km
                      </td>
                      <td className="py-2 px-3 text-slate-500 italic">
                        {p.contact !== 'Not verified' ? p.contact : 'Rates & availability not verified'}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <a
                          href={p.googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#2563EB] hover:text-[#1E3A5F] underline underline-offset-2"
                        >
                          Open
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* F. Opening and Closing Timings & G. Entry Fees */}
      {showSection('timings') && (
        <div className="space-y-4">
          <section className="space-y-2.5">
            <SectionHeading
              icon={Clock}
              letter="F"
              title="Opening and Closing Timings"
              count={timingsRows.length}
            />
            <div className="overflow-x-auto border border-[#E5E7EB] rounded-lg">
              <table className="w-full text-xs text-left border-collapse min-w-[600px]">
                <thead className="bg-[#F3F4F6] text-[#1E3A5F] border-b border-[#E5E7EB]">
                  <tr>
                    <th className="py-2 px-3 font-semibold">Place</th>
                    <th className="py-2 px-3 font-semibold">Opening Hours</th>
                    <th className="py-2 px-3 font-semibold">Weekly Holiday</th>
                    <th className="py-2 px-3 font-semibold">Best Time</th>
                    <th className="py-2 px-3 font-semibold">Live Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] bg-white">
                  {timingsRows.map((p) => (
                    <tr key={`tm-${p.id}`}>
                      <td className="py-2 px-3 font-medium text-[#1E3A5F]">{p.name}</td>
                      <td className={`py-2 px-3 ${p.openingHoursVerified ? 'text-[#333333]' : 'text-slate-500 italic'}`}>
                        {p.openingHours}
                      </td>
                      <td className="py-2 px-3 text-slate-500 italic">{p.weeklyHoliday}</td>
                      <td className="py-2 px-3 text-[#333333]">{p.bestVisitingTime}</td>
                      <td className="py-2 px-3 text-slate-500 italic">{p.liveOpenStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-2.5">
            <SectionHeading
              icon={Ticket}
              letter="G"
              title="Entry Fees"
              count={feeRows.length}
            />
            <div className="overflow-x-auto border border-[#E5E7EB] rounded-lg">
              <table className="w-full text-xs text-left border-collapse min-w-[500px]">
                <thead className="bg-[#F3F4F6] text-[#1E3A5F] border-b border-[#E5E7EB]">
                  <tr>
                    <th className="py-2 px-3 font-semibold">Attraction / Viewpoint</th>
                    <th className="py-2 px-3 font-semibold">Category</th>
                    <th className="py-2 px-3 font-semibold">Entry Fee</th>
                    <th className="py-2 px-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] bg-white">
                  {feeRows.map((p) => (
                    <tr key={`fee-${p.id}`}>
                      <td className="py-2 px-3 font-medium text-[#1E3A5F]">{p.name}</td>
                      <td className="py-2 px-3 text-[#333333]">{p.category}</td>
                      <td className={`py-2 px-3 ${p.entryFeeVerified ? 'text-[#1E3A5F] font-medium' : 'text-slate-500 italic'}`}>
                        {p.entryFee}
                      </td>
                      <td className="py-2 px-3 text-[11px] text-slate-600">
                        {p.entryFeeVerified ? 'Verified' : 'Unverified'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* H. Estimated Travel Budget, I. Travel Route & Distance, J. Best Time */}
      {showSection('budget') && (
        <div className="space-y-4">
          {guide.budgetSummary && (
            <section className="space-y-2.5">
              <SectionHeading icon={Wallet} letter="H" title="Estimated Travel Budget (INR)" />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                {[
                  { label: 'Minimum Budget', value: guide.budgetSummary.minimumTotalInr },
                  { label: 'Average Budget', value: guide.budgetSummary.averageTotalInr },
                  { label: 'Estimated Total', value: guide.budgetSummary.estimatedTotalInr },
                  { label: 'Per Person', value: guide.budgetSummary.perPersonInr },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] p-3 text-left"
                  >
                    <div className="text-[11px] text-slate-600">{stat.label}</div>
                    <div className="font-mono text-sm font-bold text-[#1E3A5F] mt-0.5 tabular-nums">
                      {formatInr(stat.value)}
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-[11px] text-slate-500">
                Indicative estimates for {guide.budgetSummary.travellersAssumed} traveller
                {guide.budgetSummary.travellersAssumed > 1 ? 's' : ''},{' '}
                {guide.budgetSummary.daysAssumed} day
                {guide.budgetSummary.daysAssumed > 1 ? 's' : ''}. Actual prices vary by season and booking timing.
              </div>
              {guide.budgetSummary.items.length > 0 && (
                <div className="overflow-x-auto border border-[#E5E7EB] rounded-lg">
                  <table className="w-full text-xs text-left border-collapse min-w-[540px]">
                    <thead className="bg-[#F3F4F6] text-[#1E3A5F] border-b border-[#E5E7EB]">
                      <tr>
                        <th className="py-2 px-3 font-semibold">Expense Category</th>
                        <th className="py-2 px-3 font-semibold">Minimum</th>
                        <th className="py-2 px-3 font-semibold">Average</th>
                        <th className="py-2 px-3 font-semibold">Type</th>
                        <th className="py-2 px-3 font-semibold">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB] bg-white">
                      {guide.budgetSummary.items.map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 font-medium text-[#1E3A5F]">{row.category}</td>
                          <td className="py-2 px-3 font-mono text-[#333333] tabular-nums whitespace-nowrap">
                            {formatInr(row.minimumInr)}
                          </td>
                          <td className="py-2 px-3 font-mono font-semibold text-[#2563EB] tabular-nums whitespace-nowrap">
                            {formatInr(row.averageInr)}
                          </td>
                          <td className="py-2 px-3 text-[11px] uppercase tracking-wide text-slate-600">
                            {row.status === 'verified' ? 'Verified' : 'Estimate'}
                          </td>
                          <td className="py-2 px-3 text-[#333333]">{row.notes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* I. Smart Travel Route and Distance */}
          <section className="space-y-2.5">
            <SectionHeading icon={RouteIcon} letter="I" title="Travel Route and Distance" />

            <form
              onSubmit={handleCalculateRoute}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2.5 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB]"
            >
              <div className="flex items-center gap-2 flex-1 bg-white border border-[#E5E7EB] rounded-md px-2.5 py-1.5">
                <Navigation className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                <input
                  type="text"
                  value={originInput}
                  onChange={(e) => setOriginInput(e.target.value)}
                  placeholder="Enter starting city (e.g. Bengaluru, Mumbai, Delhi)..."
                  className="w-full text-xs text-[#333333] placeholder:text-slate-400 bg-transparent focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={routeLoading || originInput.trim().length < 2}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-55 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {routeLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Calculate Route</span>
              </button>
            </form>

            {routeState ? (
              <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 space-y-2.5 text-xs text-[#333333]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <span className="font-semibold text-[#1E3A5F]">Starting Location: </span>
                    {routeState.origin}
                  </div>
                  <div>
                    <span className="font-semibold text-[#1E3A5F]">Destination: </span>
                    {routeState.destination}
                  </div>
                  <div>
                    <span className="font-semibold text-[#1E3A5F]">Distance: </span>
                    <span className="font-mono font-semibold text-[#2563EB] tabular-nums">
                      {routeState.distanceText}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#1E3A5F]">Estimated Journey: </span>
                    <span className="font-semibold text-[#1E3A5F] tabular-nums">
                      {routeState.durationText}
                    </span>
                  </div>
                </div>

                {routeState.transportOptions.length > 0 && (
                  <div>
                    <span className="font-semibold text-[#1E3A5F]">Transportation Options: </span>
                    {routeState.transportOptions.join(' · ')}
                  </div>
                )}

                {routeState.alongTheRoute.length > 0 && (
                  <div>
                    <span className="font-semibold text-[#1E3A5F]">Places Along the Route: </span>
                    {routeState.alongTheRoute.join(' · ')}
                  </div>
                )}

                <div className="pt-2 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">Source: {routeState.source}</span>
                  <a
                    href={routeState.googleMapsDirectionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors"
                  >
                    <span>Open Directions in Google Maps</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">
                Enter your starting city above to calculate live road distance, journey duration, and Google Maps directions to {guide.destinationName}.
              </p>
            )}
          </section>

          {/* J. Best Time to Visit */}
          <section className="rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] p-3.5 space-y-1">
            <div className="text-xs font-semibold text-[#1E3A5F]">J. Best Time to Visit</div>
            <p className="text-xs text-[#333333] leading-relaxed">{guide.bestTimeToVisit}</p>
          </section>
        </div>
      )}
    </div>
  );
}
