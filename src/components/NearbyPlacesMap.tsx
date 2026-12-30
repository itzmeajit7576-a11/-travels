import L from 'leaflet';
import { ExternalLink, MapPin } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { NearbyPlaceItem, NearbyPlaceSectionKey, SmartRouteInfo } from '../types';

interface NearbyPlacesMapProps {
  center: { lat: number; lng: number };
  destinationName: string;
  sections: Record<NearbyPlaceSectionKey, NearbyPlaceItem[]>;
  route?: SmartRouteInfo;
}

const SECTION_META: Record<
  NearbyPlaceSectionKey,
  { label: string; color: string; short: string }
> = {
  attractions: { label: 'Attractions', color: '#1E3A5F', short: 'A' },
  viewpoints: { label: 'Viewpoints', color: '#0F766E', short: 'V' },
  shopping: { label: 'Shopping', color: '#B45309', short: 'S' },
  restaurants: { label: 'Food & Cafes', color: '#C2410C', short: 'F' },
  hotels: { label: 'Hotels', color: '#2563EB', short: 'H' },
};

function isValidCoord(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

function buildSafePopup(place: NearbyPlaceItem, color: string): HTMLDivElement {
  const wrap = document.createElement('div');
  wrap.style.minWidth = '185px';
  wrap.style.fontFamily = 'inherit';

  const cat = document.createElement('div');
  cat.style.fontSize = '10px';
  cat.style.fontWeight = '700';
  cat.style.textTransform = 'uppercase';
  cat.style.letterSpacing = '0.04em';
  cat.style.color = color;
  cat.textContent = place.category;

  const title = document.createElement('div');
  title.style.fontSize = '13px';
  title.style.fontWeight = '700';
  title.style.color = '#1E3A5F';
  title.style.marginTop = '2px';
  title.textContent = place.name;

  const dist = document.createElement('div');
  dist.style.fontSize = '11px';
  dist.style.color = '#4B5563';
  dist.style.marginTop = '3px';
  dist.textContent = `${place.distanceLabel} · ${place.travelTimeText}`;

  const hrs = document.createElement('div');
  hrs.style.fontSize = '11px';
  hrs.style.color = place.openingHoursVerified ? '#1E3A5F' : '#6B7280';
  hrs.style.marginTop = '2px';
  hrs.textContent = place.openingHoursVerified
    ? `Hours: ${place.openingHours}`
    : 'Hours: Not verified';

  wrap.appendChild(cat);
  wrap.appendChild(title);
  wrap.appendChild(dist);
  wrap.appendChild(hrs);

  if (place.googleMapsUrl.startsWith('https://')) {
    const link = document.createElement('a');
    link.href = place.googleMapsUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Open in Google Maps';
    link.style.display = 'inline-block';
    link.style.marginTop = '6px';
    link.style.fontSize = '11px';
    link.style.fontWeight = '600';
    link.style.color = '#2563EB';
    link.style.textDecoration = 'underline';
    wrap.appendChild(link);
  }

  return wrap;
}

export function NearbyPlacesMap({
  center,
  destinationName,
  sections,
  route,
}: NearbyPlacesMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [filter, setFilter] = useState<NearbyPlaceSectionKey | 'all'>('all');

  const visiblePlaces = useMemo(() => {
    const keys: NearbyPlaceSectionKey[] =
      filter === 'all'
        ? ['attractions', 'viewpoints', 'shopping', 'restaurants', 'hotels']
        : [filter];
    return keys.flatMap((key) =>
      (sections[key] || []).filter((p) => isValidCoord(p.lat, p.lng))
    );
  }, [sections, filter]);

  useEffect(() => {
    if (!containerRef.current || !isValidCoord(center.lat, center.lng)) return;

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

    const boundsCoords: Array<[number, number]> = [[center.lat, center.lng]];

    // Destination center pin
    const destIcon = L.divIcon({
      className: 'tm-dest-pin',
      html: `<div style="width:16px;height:16px;border-radius:9999px;background:#1E3A5F;border:3px solid #FFFFFF;box-shadow:0 1px 6px rgba(0,0,0,0.35);"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });
    const destPopup = document.createElement('div');
    destPopup.style.fontSize = '12px';
    destPopup.style.fontWeight = '700';
    destPopup.style.color = '#1E3A5F';
    destPopup.textContent = `${destinationName} (Center)`;
    L.marker([center.lat, center.lng], { icon: destIcon }).addTo(map).bindPopup(destPopup);

    // Nearby place markers
    visiblePlaces.forEach((place) => {
      const meta = SECTION_META[place.section];
      const icon = L.divIcon({
        className: 'tm-poi-pin',
        html: `<div style="width:24px;height:24px;border-radius:9999px;background:${meta.color};color:#FFFFFF;border:2px solid #FFFFFF;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,0.3);">${meta.short}</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });
      L.marker([place.lat, place.lng], { icon })
        .addTo(map)
        .bindPopup(buildSafePopup(place, meta.color));
      boundsCoords.push([place.lat, place.lng]);
    });

    // Optional origin marker & route line when user specifies a starting location
    if (route && isValidCoord(route.originLat, route.originLng) && filter === 'all') {
      const originIcon = L.divIcon({
        className: 'tm-origin-pin',
        html: `<div style="padding:2px 6px;border-radius:6px;background:#2563EB;color:#FFFFFF;border:2px solid #FFFFFF;font-size:10px;font-weight:700;white-space:nowrap;box-shadow:0 1px 5px rgba(0,0,0,0.3);">Start</div>`,
        iconSize: [42, 22],
        iconAnchor: [21, 11],
      });
      const originPopup = document.createElement('div');
      originPopup.style.fontSize = '12px';
      originPopup.style.color = '#1E3A5F';
      originPopup.textContent = `Starting point: ${route.origin}`;
      L.marker([route.originLat, route.originLng], { icon: originIcon })
        .addTo(map)
        .bindPopup(originPopup);

      L.polyline(
        [
          [route.originLat, route.originLng],
          [route.destLat, route.destLng],
        ],
        {
          color: '#2563EB',
          weight: 3,
          dashArray: '6, 8',
          opacity: 0.75,
        }
      ).addTo(map);
    }

    if (boundsCoords.length > 1) {
      map.fitBounds(L.latLngBounds(boundsCoords), { padding: [32, 32], maxZoom: 13 });
    } else {
      map.setView([center.lat, center.lng], 12);
    }

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [center.lat, center.lng, destinationName, visiblePlaces, route, filter]);

  const gmapsDestinationUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    destinationName
  )}`;

  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
      <div className="px-3.5 py-2.5 bg-[#F3F4F6] border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#1E3A5F]">
          <MapPin className="w-3.5 h-3.5 text-[#2563EB]" />
          <span>Interactive Nearby Places Map ({visiblePlaces.length} markers)</span>
        </div>

        <a
          href={gmapsDestinationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1E3A5F] underline underline-offset-2 whitespace-nowrap"
        >
          <span>Open in Google Maps</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Category Filter Buttons */}
      <div className="px-3.5 py-2 border-b border-[#E5E7EB] flex flex-wrap items-center gap-1.5 bg-white">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
            filter === 'all'
              ? 'bg-[#1E3A5F] text-white'
              : 'bg-[#F3F4F6] text-[#333333] hover:bg-[#E5E7EB]'
          }`}
        >
          All
        </button>
        {(Object.keys(SECTION_META) as NearbyPlaceSectionKey[]).map((key) => {
          const count = (sections[key] || []).length;
          if (count === 0) return null;
          const meta = SECTION_META[key];
          const active = filter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1E3A5F] text-white'
                  : 'bg-[#F3F4F6] text-[#333333] hover:bg-[#E5E7EB]'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: active ? '#FFFFFF' : meta.color }}
                aria-hidden="true"
              />
              <span>
                {meta.label} ({count})
              </span>
            </button>
          );
        })}
      </div>

      <div ref={containerRef} className="h-[300px] sm:h-[340px] w-full bg-[#F3F4F6]" />
    </div>
  );
}
