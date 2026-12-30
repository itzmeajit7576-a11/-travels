export type NearbyPlaceSectionKey =
  | 'attractions'
  | 'viewpoints'
  | 'shopping'
  | 'restaurants'
  | 'hotels';

export interface GeoLocationResult {
  name: string;
  displayName: string;
  lat: number;
  lng: number;
}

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
  verificationStatus: 'Verified OSM data' | 'Partially verified (OSM + estimate)';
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

export interface LiveNearbyBundle {
  destination: GeoLocationResult;
  origin?: GeoLocationResult;
  route?: SmartRouteInfo;
  destinationImageUrl?: string;
  sections: Record<NearbyPlaceSectionKey, NearbyPlaceItem[]>;
  fetchedAt: string;
  dataSource: string;
  totalFound: number;
}

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const bundleCache = new Map<string, CacheEntry<LiveNearbyBundle>>();

const USER_AGENT = 'TravelMateAI/1.0 (https://github.com/travelmate-ai)';

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function estimateLocalTravelTime(distanceKm: number): string {
  if (distanceKm <= 0.3) return '~4 min walk';
  if (distanceKm <= 1.2) {
    const mins = Math.max(5, Math.round((distanceKm / 4.5) * 60));
    return `~${mins} min walk / 5 min drive`;
  }
  const avgSpeedKmh = distanceKm > 25 ? 42 : distanceKm > 8 ? 30 : 22;
  const totalMins = Math.max(5, Math.round((distanceKm / avgSpeedKmh) * 60));
  if (totalMins < 60) return `~${totalMins} min drive (est.)`;
  const hrs = Math.floor(totalMins / 60);
  const rem = totalMins % 60;
  return rem > 0 ? `~${hrs} hr ${rem} min drive (est.)` : `~${hrs} hr drive (est.)`;
}

function formatDurationMinutes(seconds: number): string {
  const totalMins = Math.max(1, Math.round(seconds / 60));
  if (totalMins < 60) return `${totalMins} mins`;
  const hrs = Math.floor(totalMins / 60);
  const rem = totalMins % 60;
  if (hrs >= 24) {
    const days = Math.floor(hrs / 24);
    const leftHrs = hrs % 24;
    return leftHrs > 0 ? `${days}d ${leftHrs}h` : `${days}d`;
  }
  return rem > 0 ? `${hrs} hr ${rem} min` : `${hrs} hr`;
}

export function buildGoogleMapsSearchUrl(name: string, lat?: number, lng?: number): string {
  if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}`;
}

export function buildGoogleMapsDirectionsUrl(origin: string, destination: string): string {
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    origin
  )}&destination=${encodeURIComponent(destination)}`;
}

export function isSafeWebUrl(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const candidate = trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? trimmed
      : `https://${trimmed}`;
    const u = new URL(candidate);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
    return '';
  } catch {
    return '';
  }
}

export async function geocodeLocation(query: string): Promise<GeoLocationResult | null> {
  const clean = query.trim();
  if (clean.length < 2) return null;
  const cleanLower = clean.toLowerCase();

  // Primary: OpenStreetMap Nominatim (accurately resolves states like "Goa", regions, cities & landmarks)
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      clean
    )}&format=json&limit=5&accept-language=en`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(7000),
    });
    if (res.ok) {
      const rows = (await res.json()) as Array<{
        display_name: string;
        name?: string;
        lat: string;
        lon: string;
        importance?: number;
        type?: string;
        class?: string;
      }>;
      if (rows.length > 0) {
        const ranked = [...rows].sort((a, b) => {
          const aExact = (a.name || '').toLowerCase() === cleanLower ? 1 : 0;
          const bExact = (b.name || '').toLowerCase() === cleanLower ? 1 : 0;
          if (aExact !== bExact) return bExact - aExact;
          const aIn = a.display_name.toLowerCase().includes('india') ? 0.15 : 0;
          const bIn = b.display_name.toLowerCase().includes('india') ? 0.15 : 0;
          return (b.importance || 0) + bIn - ((a.importance || 0) + aIn);
        });
        const first = ranked[0];
        const lat = Number(first.lat);
        const lng = Number(first.lon);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          return {
            name: first.name || clean,
            displayName: first.display_name,
            lat,
            lng,
          };
        }
      }
    }
  } catch {
    // Fall through to Open-Meteo
  }

  // Fallback: Open-Meteo geocoding with exact-match preference (never blindly pick fuzzy result #1)
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      clean
    )}&count=8&language=en&format=json`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6500) });
    if (res.ok) {
      const data = (await res.json()) as {
        results?: Array<{
          name: string;
          admin1?: string;
          country?: string;
          country_code?: string;
          population?: number;
          latitude: number;
          longitude: number;
        }>;
      };
      const results = data.results || [];
      const exactMatches = results.filter((r) => r.name.toLowerCase() === cleanLower);
      const pool = exactMatches.length > 0 ? exactMatches : results;
      const best = [...pool].sort((a, b) => {
        const aIn = a.country_code === 'IN' ? 1 : 0;
        const bIn = b.country_code === 'IN' ? 1 : 0;
        if (aIn !== bIn) return bIn - aIn;
        return (b.population || 0) - (a.population || 0);
      })[0];
      if (best) {
        return {
          name: best.name,
          displayName: [best.name, best.admin1, best.country].filter(Boolean).join(', '),
          lat: best.latitude,
          lng: best.longitude,
        };
      }
    }
  } catch {
    // Return null cleanly
  }

  return null;
}

export async function fetchDestinationThumbnail(destinationName: string): Promise<string | undefined> {
  const clean = destinationName.split(',')[0].trim();
  if (!clean) return undefined;
  try {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(clean)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return undefined;
    const json = (await res.json()) as { thumbnail?: { source?: string } };
    const src = json.thumbnail?.source;
    if (src && src.startsWith('https://')) {
      return src;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export async function fetchSmartRoute(
  origin: GeoLocationResult,
  destination: GeoLocationResult
): Promise<SmartRouteInfo> {
  const fallbackKm = haversineKm(origin.lat, origin.lng, destination.lat, destination.lng);
  const dirsUrl = buildGoogleMapsDirectionsUrl(origin.displayName, destination.displayName);

  const defaultTransportOptions =
    fallbackKm > 600
      ? ['Flight (fastest option)', 'Express / Superfast Train', 'Long-distance Bus / Self-drive']
      : fallbackKm > 150
      ? ['Train', 'AC Bus / State Transport', 'Self-drive / Cab']
      : fallbackKm > 20
      ? ['Cab / Rental Car', 'Local Bus / Train', 'Rental Bike / Scooter']
      : ['Auto-rickshaw / Taxi', 'Rental Scooter', 'Walking (for short hops)'];

  try {
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=false`;
    const res = await fetch(osrmUrl, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(7000),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        code?: string;
        routes?: Array<{ distance: number; duration: number }>;
      };
      const route = json.routes?.[0];
      if (json.code === 'Ok' && route && Number.isFinite(route.distance)) {
        const km = Math.round((route.distance / 1000) * 10) / 10;
        return {
          origin: origin.displayName,
          destination: destination.displayName,
          originLat: origin.lat,
          originLng: origin.lng,
          destLat: destination.lat,
          destLng: destination.lng,
          distanceKm: km,
          distanceText: `${km.toLocaleString('en-IN')} km by road`,
          durationText: formatDurationMinutes(route.duration),
          isRoadRoute: true,
          transportOptions: defaultTransportOptions,
          alongTheRoute: [],
          googleMapsDirectionsUrl: dirsUrl,
          source: 'OSRM live road routing',
        };
      }
    }
  } catch {
    // Fallback to straight-line estimate below
  }

  const approxHours = fallbackKm / 50;
  return {
    origin: origin.displayName,
    destination: destination.displayName,
    originLat: origin.lat,
    originLng: origin.lng,
    destLat: destination.lat,
    destLng: destination.lng,
    distanceKm: fallbackKm,
    distanceText: `~${fallbackKm.toLocaleString('en-IN')} km (straight-line approx.)`,
    durationText: formatDurationMinutes(approxHours * 3600) + ' (est.)',
    isRoadRoute: false,
    transportOptions: defaultTransportOptions,
    alongTheRoute: [],
    googleMapsDirectionsUrl: dirsUrl,
    source: 'Approximate geodesic distance (road route service unavailable)',
  };
}

interface OverpassElement {
  id: number;
  type: 'node' | 'way' | 'relation';
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

function classifyElement(tags: Record<string, string>): { section: NearbyPlaceSectionKey; label: string } | null {
  const tourism = tags.tourism || '';
  const amenity = tags.amenity || '';
  const historic = tags.historic || '';
  const leisure = tags.leisure || '';
  const natural = tags.natural || '';
  const shop = tags.shop || '';
  const water = tags.water || '';
  const waterway = tags.waterway || '';

  if (tourism === 'viewpoint' || natural === 'peak' || natural === 'cliff') {
    return {
      section: 'viewpoints',
      label: tourism === 'viewpoint' ? 'Viewpoint' : natural === 'peak' ? 'Mountain Viewpoint' : 'Scenic Cliff',
    };
  }

  if (natural === 'waterfall' || waterway === 'waterfall') {
    return { section: 'viewpoints', label: 'Waterfall & Scenic Spot' };
  }

  if (tourism === 'hotel' || tourism === 'resort' || tourism === 'guest_house' || tourism === 'hostel' || tourism === 'motel') {
    const labelMap: Record<string, string> = {
      hotel: 'Hotel',
      resort: 'Resort',
      guest_house: 'Guest House / Homestay',
      hostel: 'Hostel',
      motel: 'Motel',
    };
    return { section: 'hotels', label: labelMap[tourism] || 'Accommodation' };
  }

  if (amenity === 'restaurant' || amenity === 'cafe' || amenity === 'fast_food' || amenity === 'ice_cream') {
    const labelMap: Record<string, string> = {
      restaurant: 'Restaurant',
      cafe: 'Cafe',
      fast_food: 'Quick Bites / Street Food',
      ice_cream: 'Dessert / Cafe',
    };
    return { section: 'restaurants', label: labelMap[amenity] || 'Dining' };
  }

  if (
    amenity === 'marketplace' ||
    shop === 'mall' ||
    shop === 'department_store' ||
    shop === 'clothes' ||
    shop === 'craft' ||
    shop === 'gift' ||
    shop === 'souvenir' ||
    shop === 'supermarket' ||
    shop === 'electronics' ||
    shop === 'jewelry'
  ) {
    const labelMap: Record<string, string> = {
      mall: 'Shopping Mall',
      department_store: 'Shopping Centre',
      clothes: 'Clothing Shop',
      craft: 'Handicraft Shop',
      gift: 'Souvenir / Gift Shop',
      souvenir: 'Souvenir Shop',
      supermarket: 'Grocery / Supermarket',
      electronics: 'Electronics Shop',
      jewelry: 'Jewellery Shop',
    };
    return {
      section: 'shopping',
      label: amenity === 'marketplace' ? 'Local Market' : labelMap[shop] || 'Shop',
    };
  }

  if (
    tourism === 'attraction' ||
    tourism === 'museum' ||
    tourism === 'theme_park' ||
    historic ||
    amenity === 'place_of_worship' ||
    leisure === 'park' ||
    leisure === 'garden' ||
    natural === 'beach' ||
    water === 'lake'
  ) {
    let label = 'Tourist Attraction';
    if (tourism === 'museum') label = 'Museum';
    else if (natural === 'beach') label = 'Beach';
    else if (water === 'lake') label = 'Lake';
    else if (leisure === 'park' || leisure === 'garden') label = leisure === 'garden' ? 'Garden' : 'Park';
    else if (amenity === 'place_of_worship') {
      label = tags.religion === 'hindu' ? 'Temple' : tags.religion === 'christian' ? 'Church' : tags.religion === 'muslim' ? 'Mosque' : 'Place of Worship';
    } else if (historic) {
      label = historic === 'fort' ? 'Historical Fort' : historic === 'monument' ? 'Monument' : 'Historical Place';
    }
    return { section: 'attractions', label };
  }

  return null;
}

function buildAddressFromTags(tags: Record<string, string>, fallbackCity: string): string {
  const parts = [
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:suburb'] || tags['addr:neighbourhood'],
    tags['addr:city'] || tags['addr:town'] || tags['addr:village'],
    tags['addr:state'],
    tags['addr:postcode'],
  ].filter(Boolean);
  if (parts.length > 0) return parts.join(', ');
  if (tags['addr:full']) return tags['addr:full'];
  return `Near ${fallbackCity} (exact street address not mapped)`;
}

function buildEntryFeeFromTags(tags: Record<string, string>): { fee: string; verified: boolean } {
  const feeTag = (tags.fee || '').toLowerCase();
  const chargeTag = tags.charge || tags['fee:amount'] || '';
  if (chargeTag.trim()) return { fee: `${chargeTag.trim()} (OSM mapped)`, verified: true };
  if (feeTag === 'no') return { fee: 'Free entry (OSM mapped)', verified: true };
  if (feeTag === 'yes') return { fee: 'Paid entry (exact fee not verified)', verified: false };
  return { fee: 'Not verified', verified: false };
}

function buildDescriptionFromTags(tags: Record<string, string>, label: string, city: string): string {
  if (tags.description && tags.description.trim().length > 8) {
    return tags.description.trim().slice(0, 180);
  }
  const bits: string[] = [];
  if (tags.cuisine) bits.push(`${tags.cuisine.replace(/;/g, ', ')} cuisine`);
  if (tags.stars) bits.push(`${tags.stars}-star listed`);
  if (tags.heritage) bits.push('heritage site');
  if (tags.denomination) bits.push(tags.denomination);
  if (bits.length > 0) return `${label} in ${city} — ${bits.join(' · ')}.`;
  return `Mapped ${label.toLowerCase()} in the ${city} area.`;
}

async function runOverpassQuery(query: string): Promise<OverpassElement[]> {
  const endpoints = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
  ];

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          'User-Agent': USER_AGENT,
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as { elements?: OverpassElement[] };
      if (Array.isArray(json.elements)) {
        return json.elements;
      }
    } catch {
      // Try next mirror
    }
  }
  return [];
}

export async function fetchLiveNearbyPlaces(
  destinationName: string,
  originName?: string
): Promise<LiveNearbyBundle | null> {
  const cacheKey = `${destinationName.toLowerCase().trim()}__${(originName || '').toLowerCase().trim()}`;
  const cached = bundleCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const destGeo = await geocodeLocation(destinationName);
  if (!destGeo) return null;

  const [originGeo, thumbnail] = await Promise.all([
    originName && originName.trim().length >= 2 ? geocodeLocation(originName.trim()) : Promise.resolve(null),
    fetchDestinationThumbnail(destGeo.name),
  ]);

  const isBroadState = ['goa', 'kerala', 'karnataka', 'rajasthan', 'sikkim', 'himachal pradesh', 'uttarakhand', 'tamil nadu'].includes(
    destGeo.name.toLowerCase()
  );
  const radiusMeters = isBroadState ? 24000 : 12000;
  const overpassQuery = `
[out:json][timeout:12];
(
  nwr(around:${radiusMeters},${destGeo.lat},${destGeo.lng})["tourism"~"^(attraction|museum|viewpoint|theme_park|hotel|resort|guest_house|hostel)$"]["name"];
  nwr(around:${radiusMeters},${destGeo.lat},${destGeo.lng})["historic"~"^(fort|monument|castle|ruins|memorial|archaeological_site)$"]["name"];
  nwr(around:${radiusMeters},${destGeo.lat},${destGeo.lng})["natural"~"^(beach|waterfall|peak)$"]["name"];
  nwr(around:${radiusMeters},${destGeo.lat},${destGeo.lng})["leisure"~"^(park|garden)$"]["name"];
  nwr(around:${radiusMeters},${destGeo.lat},${destGeo.lng})["amenity"~"^(place_of_worship|marketplace|restaurant|cafe|fast_food)$"]["name"];
  nwr(around:${radiusMeters},${destGeo.lat},${destGeo.lng})["shop"~"^(mall|department_store|clothes|craft|gift|souvenir|supermarket|electronics)$"]["name"];
);
out center 250;
`.trim();

  const [elements, route] = await Promise.all([
    runOverpassQuery(overpassQuery),
    originGeo ? fetchSmartRoute(originGeo, destGeo) : Promise.resolve(undefined),
  ]);

  const sections: Record<NearbyPlaceSectionKey, NearbyPlaceItem[]> = {
    attractions: [],
    viewpoints: [],
    shopping: [],
    restaurants: [],
    hotels: [],
  };

  const seenNames = new Set<string>();
  const refLat = destGeo.lat;
  const refLng = destGeo.lng;

  for (const el of elements) {
    const tags = el.tags || {};
    const rawName = (tags.name || tags['name:en'] || '').trim();
    if (!rawName || rawName.length < 2) continue;

    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      continue;
    }

    const classified = classifyElement(tags);
    if (!classified) continue;

    const dedupeKey = `${classified.section}::${rawName.toLowerCase()}`;
    if (seenNames.has(dedupeKey)) continue;
    seenNames.add(dedupeKey);

    const distKm = haversineKm(refLat, refLng, lat, lng);
    const feeInfo = buildEntryFeeFromTags(tags);
    const hasHours = Boolean(tags.opening_hours && tags.opening_hours.trim());
    const phone = tags.phone || tags['contact:phone'] || '';
    const website = isSafeWebUrl(tags.website || tags['contact:website']);

    const item: NearbyPlaceItem = {
      id: `${el.type}-${el.id}`,
      section: classified.section,
      name: tags['name:en']?.trim() || rawName,
      category: classified.label,
      address: buildAddressFromTags(tags, destGeo.name),
      lat,
      lng,
      distanceKm: distKm,
      distanceLabel: `${distKm.toFixed(1)} km from ${destGeo.name}`,
      travelTimeText: estimateLocalTravelTime(distKm),
      description: buildDescriptionFromTags(tags, classified.label, destGeo.name),
      openingHours: hasHours ? tags.opening_hours!.trim() : 'Not verified',
      openingHoursVerified: hasHours,
      weeklyHoliday: hasHours ? 'Check hours schedule' : 'Not verified',
      liveOpenStatus: 'Live status unavailable',
      entryFee: classified.section === 'restaurants' || classified.section === 'shopping' || classified.section === 'hotels'
        ? 'N/A'
        : feeInfo.fee,
      entryFeeVerified: feeInfo.verified,
      bestVisitingTime:
        classified.section === 'viewpoints'
          ? 'Sunrise or sunset (est.)'
          : classified.label === 'Beach'
          ? 'Early morning or late afternoon (est.)'
          : 'Morning or late afternoon (est.)',
      visitingDuration:
        classified.section === 'viewpoints'
          ? '45–90 mins (est.)'
          : classified.section === 'attractions'
          ? '1–2 hrs (est.)'
          : classified.section === 'shopping'
          ? '1–2 hrs (est.)'
          : '',
      cuisine: tags.cuisine ? tags.cuisine.replace(/;/g, ', ') : '',
      priceRange: tags['price:range'] || (classified.section === 'hotels' || classified.section === 'restaurants' ? 'Not verified' : ''),
      priceVerified: Boolean(tags['price:range']),
      contact: phone ? phone : 'Not verified',
      website,
      travelTips:
        classified.section === 'viewpoints'
          ? 'Carry drinking water and check local daylight timings.'
          : '',
      googleMapsUrl: buildGoogleMapsSearchUrl(`${rawName} ${destGeo.name}`, lat, lng),
      verificationStatus: 'Verified OSM data',
    };

    sections[classified.section].push(item);
  }

  // Prefer entries with richer metadata (opening hours / address / website), then sort by distance
  const score = (p: NearbyPlaceItem) =>
    (p.openingHoursVerified ? 3 : 0) +
    (p.entryFeeVerified ? 2 : 0) +
    (p.website ? 2 : 0) +
    (p.address.includes('not mapped') ? 0 : 2) +
    (p.cuisine ? 1 : 0);

  const limits: Record<NearbyPlaceSectionKey, number> = {
    attractions: 10,
    viewpoints: 6,
    shopping: 8,
    restaurants: 8,
    hotels: 6,
  };

  (Object.keys(sections) as NearbyPlaceSectionKey[]).forEach((key) => {
    sections[key].sort((a, b) => {
      const diff = score(b) - score(a);
      if (diff !== 0) return diff;
      return a.distanceKm - b.distanceKm;
    });
    sections[key] = sections[key].slice(0, limits[key]);
  });

  const totalFound = Object.values(sections).reduce((sum, list) => sum + list.length, 0);

  const bundle: LiveNearbyBundle = {
    destination: destGeo,
    origin: originGeo ?? undefined,
    route,
    destinationImageUrl: thumbnail,
    sections,
    fetchedAt: new Date().toISOString(),
    dataSource: 'OpenStreetMap (Overpass API) live mapped places + OSRM routing',
    totalFound,
  };

  bundleCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    value: bundle,
  });

  return bundle;
}
