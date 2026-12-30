// The search behind the MCP tool, free of any protocol so it can be tested on its own.

import type { Bike, BikeSearch, SearchResult } from '../shared/bike.ts';

export const MAX_RESULTS = 5;

const lowestPrice = (bike: Bike): number => Math.min(...bike.offers.map((offer) => offer.priceIdr));

/** Keeps only the offers that fit, so a bike never shows a price the visitor ruled out. */
export function searchBikes(catalog: readonly Bike[], search: BikeSearch): SearchResult {
  const { maxPriceIdr = Infinity, minRangeKm = 0, battery, sort = 'price' } = search;
  const matches = catalog
    .filter((bike) => bike.rangeKm >= minRangeKm)
    .map((bike) => ({
      ...bike,
      offers: bike.offers.filter((offer) => offer.priceIdr <= maxPriceIdr && (!battery || offer.battery === battery)),
    }))
    .filter((bike) => bike.offers.length > 0)
    .sort((a, b) =>
      (sort === 'range' && b.rangeKm - a.rangeKm) || (sort === 'battery' && b.batteryKwh - a.batteryKwh) || lowestPrice(a) - lowestPrice(b));
  return { search, total: matches.length, bikes: matches.slice(0, MAX_RESULTS) };
}
