import { Component, computed, input } from '@angular/core';
import type { Offer, SearchResult } from '../../../shared/bike';

const SCALE_KM = 130;
const million = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });

/** The bikes of one search. The bar compares ranges, and the line on it is the range the visitor asked for. */
@Component({
  selector: 'app-bike-list',
  template: `
    @let found = result();
    <p class="summary">{{ summary() }}</p>
    <ul>
      @for (bike of found.bikes; track bike.id) {
        <li>
          <h3><a [href]="bike.maker" target="_blank" rel="noreferrer">{{ bike.name }}</a></h3>
          <div class="range" [class.asked]="found.search.minRangeKm">
            <div class="track" aria-hidden="true">
              <div class="bar" [style.width.%]="percent(bike.rangeKm)"></div>
              @if (found.search.minRangeKm; as wanted) {
                <div class="wanted" [style.left.%]="percent(wanted)"></div>
                <span class="label" [style.left.%]="percent(wanted)" [style.translate.%]="-percent(wanted)">you asked for {{ wanted }} km</span>
              }
            </div>
            <span>about {{ bike.rangeKm }} km</span>
          </div>
          <ul class="offers">
            @for (offer of bike.offers; track offer.battery) { <li>{{ price(offer) }}</li> }
          </ul>
          <p class="quiet">Battery {{ bike.batteryKwh }} kWh. Up to {{ bike.topSpeedKmh }} km/h. Maker claims {{ bike.claimedRangeKm }} km. Price for {{ bike.priceArea }}.</p>
        </li>
      }
    </ul>
  `,
  styleUrl: './bike-list.css',
})
export class BikeList {
  readonly result = input.required<SearchResult>();

  protected readonly summary = computed(() => {
    const { search, total, bikes } = this.result();
    const wishes = [
      search.maxPriceIdr && `up to Rp ${million.format(search.maxPriceIdr / 1e6)} million`,
      search.minRangeKm && `at least ${search.minRangeKm} km`,
      search.battery && (search.battery === 'rental' ? 'battery rented' : 'battery included'),
    ].filter(Boolean);
    const count = total === 0 ? 'No bike fits' : total > bikes.length ? `${bikes.length} of ${total} bikes` : `${total} ${total === 1 ? 'bike' : 'bikes'}`;
    return wishes.length ? `${count}: ${wishes.join(', ')}` : count;
  });

  protected percent(km: number): number {
    return Math.min(100, (km / SCALE_KM) * 100);
  }

  protected price({ priceIdr, rentIdrPerMonth }: Offer): string {
    const price = `Rp ${million.format(priceIdr / 1e6)} million`;
    return rentIdrPerMonth ? `${price} + Rp ${rentIdrPerMonth.toLocaleString('en')} a month for the battery` : `${price}, battery included`;
  }
}
