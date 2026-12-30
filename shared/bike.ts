// The shape of a tool result, shared by the MCP server that writes it and the page that draws it.

/** How the battery is paid for. A rental price looks cheap next to a full price, so every price carries this label. */
export type Battery = 'included' | 'rental';

export interface Offer {
  battery: Battery;
  priceIdr: number;
  /** Monthly battery rent. Present for a rental only. */
  rentIdrPerMonth?: number;
}

export interface Bike {
  id: string;
  name: string;
  /** Expected range in daily use, below the maker's claim. An estimate, not a measurement. */
  rangeKm: number;
  claimedRangeKm: number;
  batteryKwh: number;
  topSpeedKmh: number;
  /** Where the on-the-road price applies. */
  priceArea: string;
  offers: Offer[];
  maker: string;
}

export interface BikeSearch {
  maxPriceIdr?: number;
  minRangeKm?: number;
  battery?: Battery;
  sort?: 'price' | 'range' | 'battery';
}

export interface SearchResult {
  search: BikeSearch;
  /** Every match, before the list is cut to the ones returned. */
  total: number;
  bikes: Bike[];
}
