import type { AssistantSource, CompetitionTrip } from './site_assistant';

export type TripResult = { trip: CompetitionTrip; sources: AssistantSource[] };
export const TRIP_CACHE_MS = 60_000;

// Only the structured, public route result can be reused. Never cache a chat,
// a profile, an error or a response produced during a timetable outage.
export class CompetitionTripCache {
  private readonly entries = new Map<string, { result: TripResult; expires: number }>();
  constructor(private readonly capacity: number) {}

  get(key: string): TripResult | undefined {
    const entry = this.entries.get(key);
    if (entry && Date.now() < entry.expires) return entry.result;
    this.entries.delete(key);
  }

  delete(key: string) { this.entries.delete(key); }

  set(key: string, result: TripResult) {
    this.delete(key);
    const { trip } = result;
    if (!trip.schedule || trip.rail?.outboundStatus === 'unavailable' || trip.rail?.inboundUnavailable) return;
    // Expire at the original read time across all layers, at midnight in
    // China (the next sale day), or when a suggested train leaves.
    const now = Date.now();
    const offset = 8 * 3600_000;
    const midnight = Math.ceil((now + offset) / 86400_000) * 86400_000 - offset;
    const departures = [trip.rail?.outbound, trip.rail?.inbound].flatMap(train =>
      train ? [Date.parse(train.departure.replace(' ', 'T') + ':00+08:00')] : []);
    const expires = Math.min(now + TRIP_CACHE_MS, (trip.rail?.checkedAt ?? now) + TRIP_CACHE_MS, midnight, ...departures);
    if (!(expires > now)) return;
    if (this.entries.size >= this.capacity) this.entries.delete(this.entries.keys().next().value!);
    this.entries.set(key, { result, expires });
  }
}

export const flightLegs = ['previous', 'same', 'return'] as const;
export type FlightLeg = typeof flightLegs[number];
export interface TripFlight {
  code: string;
  airline: string;
  from: string;
  to: string;
  departure: string;
  arrival: string;
  durationMinutes: number;
}
export interface FlightTimetable {
  date: string;
  checkedAt: number;
  flights: TripFlight[];
  bookingUrl: string;
  transferMinutes?: number;
}
