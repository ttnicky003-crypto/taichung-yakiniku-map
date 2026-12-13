import type { BranchCard, Restaurant } from "./types";

export const TIERS = [300, 500, 800, 1000, 1500, 2000, 3000, 5000, 10000] as const;

export function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatTwd(n: number) {
  return `NT$${n.toLocaleString("zh-Hant-TW")}`;
}

export function priceLabel(r: Restaurant) {
  const min = r.minPrice.toLocaleString("zh-Hant-TW");
  const max = r.maxPrice.toLocaleString("zh-Hant-TW");
  if (r.minPrice === r.maxPrice) return `${min} 元／人`;
  return `${min}–${max} 元／人`;
}

export function mapsNavUrl(address: string, lat: number, lng: number) {
  const dest = `${lat},${lng}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=driving`;
}

export function mapsSearchUrl(name: string, address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`)}`;
}

export function matchesPrice(r: Restaurant, minTier: number, maxTier: number) {
  return r.tiers.some((t) => t >= minTier && t <= maxTier);
}

export function flattenBranches(
  restaurants: Restaurant[],
  origin: { lat: number; lng: number } | null,
): BranchCard[] {
  const cards: BranchCard[] = [];
  for (const restaurant of restaurants) {
    for (const branch of restaurant.branches) {
      cards.push({
        restaurant,
        branch,
        distanceKm: origin ? haversineKm(origin, branch) : null,
      });
    }
  }
  if (origin) {
    cards.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  }
  return cards;
}

export function formatKm(km: number) {
  if (km < 1) return `${Math.round(km * 1000)} 公尺`;
  return `${km.toFixed(km < 10 ? 1 : 0)} 公里`;
}
