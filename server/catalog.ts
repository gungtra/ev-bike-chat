// A small sample of electric motorcycles sold in Indonesia, copied by hand from the author's own comparison site.
// Prices were collected between August and December 2026 and will go stale. They are sample data, not an offer.

import type { Bike } from '../shared/bike.ts';

export const CATALOG: readonly Bike[] = [
  { id: 'honda-icon-e', name: 'Honda ICON e:', rangeKm: 45, claimedRangeKm: 53, batteryKwh: 1.47, topSpeedKmh: 55, priceArea: 'Jakarta', offers: [{ battery: 'included', priceIdr: 28_000_000 }], maker: 'https://www.astra-honda.com' },
  { id: 'polytron-fox-350', name: 'Polytron Fox-350', rangeKm: 115, claimedRangeKm: 130, batteryKwh: 3.75, topSpeedKmh: 95, priceArea: 'Bali', offers: [{ battery: 'rental', priceIdr: 18_300_000, rentIdrPerMonth: 200_000 }, { battery: 'included', priceIdr: 30_300_000 }], maker: 'https://polytron.co.id' },
  { id: 'alva-n3', name: 'ALVA N3 Next Gen', rangeKm: 110, claimedRangeKm: 140, batteryKwh: 3.3, topSpeedKmh: 80, priceArea: 'Greater Jakarta', offers: [{ battery: 'rental', priceIdr: 18_500_000, rentIdrPerMonth: 200_000 }, { battery: 'included', priceIdr: 31_500_000 }], maker: 'https://www.alvaauto.com' },
  { id: 'alva-one-xp', name: 'ALVA One XP', rangeKm: 60, claimedRangeKm: 70, batteryKwh: 2.7, topSpeedKmh: 90, priceArea: 'Greater Jakarta', offers: [{ battery: 'included', priceIdr: 31_500_000 }], maker: 'https://www.alvaauto.com' },
  { id: 'maka-cavalry', name: 'MAKA Cavalry', rangeKm: 120, claimedRangeKm: 160, batteryKwh: 4, topSpeedKmh: 105, priceArea: 'Jakarta', offers: [{ battery: 'included', priceIdr: 36_350_000 }], maker: 'https://makamotors.co' },
  { id: 'united-tx3000', name: 'United TX3000', rangeKm: 90, claimedRangeKm: 120, batteryKwh: 3.36, topSpeedKmh: 90, priceArea: 'Jakarta', offers: [{ battery: 'included', priceIdr: 25_290_000 }], maker: 'https://www.unitedmotor.co.id' },
  { id: 'yadea-gt80', name: 'Yadea GT80', rangeKm: 100, claimedRangeKm: 120, batteryKwh: 5.76, topSpeedKmh: 90, priceArea: 'Jakarta', offers: [{ battery: 'included', priceIdr: 29_800_000 }], maker: 'https://www.yadea.co.id' },
  { id: 'gesits-raya', name: 'Gesits Raya', rangeKm: 45, claimedRangeKm: 60, batteryKwh: 1.44, topSpeedKmh: 70, priceArea: 'Jakarta', offers: [{ battery: 'included', priceIdr: 26_500_000 }], maker: 'https://gesitsmotors.com' },
  { id: 'zeeho-ae6', name: 'Zeeho AE6', rangeKm: 55, claimedRangeKm: 65, batteryKwh: 1.86, topSpeedKmh: 80, priceArea: 'Greater Jakarta', offers: [{ battery: 'included', priceIdr: 37_500_000 }], maker: 'https://www.mforce.co.id' },
  { id: 'indomobil-tyranno', name: 'Indomobil Tyranno', rangeKm: 83, claimedRangeKm: 110, batteryKwh: 2.45, topSpeedKmh: 80, priceArea: 'Greater Jakarta', offers: [{ battery: 'included', priceIdr: 26_750_000 }], maker: 'https://indomobilemotor.co.id' },
  { id: 'wedison-victory', name: 'Wedison Victory', rangeKm: 96, claimedRangeKm: 120, batteryKwh: 3.4, topSpeedKmh: 85, priceArea: 'Bali', offers: [{ battery: 'included', priceIdr: 45_900_000 }], maker: 'https://wedison.co' },
  { id: 'savart-s1p', name: 'Savart S-1P', rangeKm: 95, claimedRangeKm: 120, batteryKwh: 4.68, topSpeedKmh: 120, priceArea: 'Bali', offers: [{ battery: 'included', priceIdr: 63_500_000 }], maker: 'https://savart-ev.com' },
];
