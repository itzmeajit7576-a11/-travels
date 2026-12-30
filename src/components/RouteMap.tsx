import L from 'leaflet';
import { ExternalLink, MapPin } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ItineraryDay } from '../types';

interface RouteMapProps {
  days: ItineraryDay[];
  destination: string;
}

interface MapStop {
  order: number;
  day: number;
  slot: string;
  title: string;
  location: string;
  lat: number;
  lng: number;
}

function isValidCoord(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

export function RouteMap({ days, destination }: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all');

  const stops = useMemo<MapStop[]>(() => {
    const collected: MapStop[] = [];
    let order = 1;
    days.forEach((d) => {
      if (selectedDay !== 'all' && d.day !== selectedDay) return;
      const slots: Array<[string, ItineraryDay['morning']]> = [
        ['Morning', d.morning],
        ['Afternoon', d.afternoon],
        ['Evening', d.evening],
      ];
      slots.forEach(([slot, data]) => {
        if (data && isValidCoord(data.lat, data.lng)) {
          collected.push({
            order: order++,
            day: d.day,
            slot,
            title: data.title,
            location: data.location,
            lat: data.lat,
            lng: data.lng,
          });
        }
      });
    });
    return collected;
  }, [days, selectedDay]);

  useEffect(() => {
    if (!containerRef.current || stops.length === 0) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, {
      scrollWheelZoom: false,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const latLngs: Array<[number, number]> = stops.map((s) => [s.lat, s.lng]);

    if (latLngs.length > 1) {
      L.polyline(latLngs, {
        color: '#0284C7',
        weight: 3,
        dashArray: '6, 8',
        opacity: 0.85,
      }).addTo(map);
    }

    stops.forEach((stop) => {
      const markerIcon = L.divIcon({
        className: 'travelmate-pin',
        html: `<div style="width:28px;height:28px;border-radius:9999px;background:#102A43;color:#ffffff;border:2px solid #FF9F43;font-weight:700;font-size:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.28);">${stop.order}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const popupContent = document.createElement('div');
      popupContent.style.minWidth = '160px';

      const metaLine = document.createElement('div');
      metaLine.style.fontSize = '11px';
      metaLine.style.color = '#0284C7';
      metaLine.style.fontWeight = '600';
      metaLine.textContent = `Day ${stop.day} · ${stop.slot}`;

      const titleEl = document.createElement('div');
      titleEl.style.fontSize = '13px';
      titleEl.style.fontWeight = '700';
      titleEl.style.color = '#102A43';
      titleEl.style.marginTop = '2px';
      titleEl.textContent = stop.title;

      const locEl = document.createElement('div');
      locEl.style.fontSize = '12px';
      locEl.style.color = '#475569';
      locEl.textContent = stop.location;

      popupContent.appendChild(metaLine);
      popupContent.appendChild(titleEl);
      popupContent.appendChild(locEl);

      L.marker([stop.lat, stop.lng], { icon: markerIcon })
        .addTo(map)
        .bindPopup(popupContent);
    });

    const bounds = L.latLngBounds(latLngs);
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [stops]);

  const externalMapsUrl = `https://www.openstreetmap.org/search?query=${encodeURIComponent(destination)}`;

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#0284C7]" />
          <h3 className="font-display text-base font-bold text-[#102A43]">
            Interactive Route Map
          </h3>
        </div>
        <div className="flex items-center flex-wrap gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setSelectedDay('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedDay === 'all' ? 'bg-white text-[#102A43] shadow-sm' : 'text-slate-600'
              }`}
            >
              All Days
            </button>
            {days.map((d) => (
              <button
                key={d.day}
                type="button"
                onClick={() => setSelectedDay(d.day)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedDay === d.day ? 'bg-white text-[#102A43] shadow-sm' : 'text-slate-600'
                }`}
              >
                Day {d.day}
              </button>
            ))}
          </div>
          <a
            href={externalMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#0284C7] hover:text-[#102A43] whitespace-nowrap shrink-0"
          >
            <span>Open Map</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {stops.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500">
          No map coordinates were returned for the selected day.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div ref={containerRef} className="lg:col-span-8 h-[320px] sm:h-[360px] w-full bg-slate-100" />
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-100 max-h-[360px] overflow-y-auto divide-y divide-slate-100">
            {stops.map((stop) => (
              <div key={`${stop.order}-${stop.title}`} className="p-3.5 flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#102A43] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                  {stop.order}
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] text-[#0284C7] font-medium">
                    Day {stop.day} · {stop.slot}
                  </div>
                  <div className="text-sm font-semibold text-[#102A43] leading-snug">
                    {stop.title}
                  </div>
                  <div className="text-xs text-slate-500 truncate">{stop.location}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
