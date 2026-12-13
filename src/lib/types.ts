export type Branch = {
  id: string;
  branchName: string;
  address: string;
  lat: number;
  lng: number;
};

export type Restaurant = {
  id: string;
  name: string;
  verified: boolean;
  tiers: number[];
  minPrice: number;
  maxPrice: number;
  priceNote: string;
  sourceUrl: string;
  sourceLabel: string;
  branches: Branch[];
};

export type BranchCard = {
  restaurant: Restaurant;
  branch: Branch;
  distanceKm: number | null;
};
