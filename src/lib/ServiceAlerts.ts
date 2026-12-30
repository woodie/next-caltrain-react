import type { Trip } from './CaltrainService'

// The feed behind the Real-Time Alerts tab on caltrain.com, open to any origin.
export const alertsUrl = 'https://www.caltrain.com/gtfs/api/v1/servicealerts/Caltrain'

export interface ServiceAlert {
  trainIds: number[]
  text: string
  periods: { start: number, end: number }[] // milliseconds
}

interface Translated {
  Translation?: { Text: string, Language: string }[]
}

interface FeedEntry {
  Alert: {
    ActivePeriod?: { Start?: number, End?: number }[]
    InformedEntity?: { Trip?: { TripId: string } }[]
    HeaderText?: Translated
    DescriptionText?: Translated
  }
}

/** Fetches the alerts that name a train; throws on network/decode failure. */
export async function fetchAlerts (fetcher: typeof fetch = fetch, url: string = alertsUrl): Promise<ServiceAlert[]> {
  const response = await fetcher(url)
  if (!response.ok) throw new Error(`The alerts feed responded with status ${response.status}.`)
  const entries: FeedEntry[] = await response.json()
  return entries.map(parse).filter((alert) => alert.trainIds.length > 0 && alert.text !== '')
}

/** What to show for the selected trip: every active alert for its trains, or '' if there are none. */
export function alertText (alerts: ServiceAlert[], trip: Trip | null, swapped: boolean, now: number = Date.now()): string {
  // Train numbers repeat every day, and alerts are only about today's trains.
  if (trip === null || trip.isFuture || swapped) return ''
  const texts = alerts
    .filter((alert) => trip.legs.some((leg) => alert.trainIds.includes(leg.trainId)))
    .filter((alert) => isActive(alert, now))
    .map((alert) => alert.text)
  return [...new Set(texts)].join(' • ')
}

function parse ({ Alert: alert }: FeedEntry): ServiceAlert {
  return {
    trainIds: (alert.InformedEntity ?? []).flatMap(({ Trip: trip }) => (trip ? [trainId(trip.TripId)] : [])),
    text: english(alert.HeaderText) || english(alert.DescriptionText),
    periods: (alert.ActivePeriod ?? []).map(({ Start: start, End: end }) => ({
      start: start ? start * 1000 : -Infinity,
      end: end ? end * 1000 : Infinity,
    })),
  }
}

// "CT:805" is train 805.
function trainId (tripId: string): number {
  return Number(tripId.split(':').pop())
}

function english (text?: Translated): string {
  return text?.Translation?.find(({ Language: language }) => language === 'en')?.Text.trim() ?? ''
}

function isActive ({ periods }: ServiceAlert, now: number): boolean {
  return periods.length === 0 || periods.some(({ start, end }) => start <= now && now < end)
}
