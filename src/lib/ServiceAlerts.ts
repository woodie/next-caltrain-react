import type { Trip } from './CaltrainService'
import { stationIds } from './StationIds'

// The feed behind the Real-Time Alerts tab on caltrain.com, open to any origin.
export const alertsUrl = 'https://www.caltrain.com/gtfs/api/v1/servicealerts/Caltrain'

// Fare and weather reminders are tagged with nearly every station.
const mostStations = Object.keys(stationIds).length / 2

export interface ServiceAlert {
  trainIds: number[]
  stopIds: string[]
  text: string
  periods: { start: number, end: number }[] // milliseconds
}

interface Translated {
  Translation?: { Text: string, Language: string }[]
}

interface FeedEntry {
  Alert: {
    ActivePeriod?: { Start?: number, End?: number }[]
    InformedEntity?: { Trip?: { TripId: string }, StopId?: string }[]
    HeaderText?: Translated
    DescriptionText?: Translated
  }
}

/** Fetches the alerts for a train or a station; throws on network/decode failure. */
export async function fetchAlerts (fetcher: typeof fetch = fetch, url: string = alertsUrl): Promise<ServiceAlert[]> {
  const response = await fetcher(url)
  if (!response.ok) throw new Error(`The alerts feed responded with status ${response.status}.`)
  const entries: FeedEntry[] = await response.json()
  return entries.map(parse).filter(({ trainIds, stopIds, text }) => trainIds.length + stopIds.length > 0 && text !== '')
}

/** What to show for the selected trip: every active alert for its trains or origin, or '' if there are none. */
export function alertText (alerts: ServiceAlert[], trip: Trip | null, swapped: boolean, now: number = Date.now()): string {
  // Train numbers repeat every day, and alerts are only about today.
  if (trip === null || trip.isFuture || swapped) return ''
  const originIds = stationIds[trip.legs[0].station] ?? []
  const texts = alerts
    .filter((alert) => trip.legs.some((leg) => alert.trainIds.includes(leg.trainId)) ||
      originIds.some((id) => alert.stopIds.includes(id)))
    .filter((alert) => isActive(alert, now))
    .map((alert) => alert.text)
  return [...new Set(texts)].join(' • ')
}

function parse ({ Alert: alert }: FeedEntry): ServiceAlert {
  const entities = alert.InformedEntity ?? []
  const trainIds = entities.flatMap(({ Trip: trip }) => (trip ? [trainId(trip.TripId)] : []))
  const stopIds = entities.flatMap(({ StopId: stopId }) => (stopId ? [stopId] : []))
  const text = english(alert.HeaderText) || english(alert.DescriptionText)
  // A station notice that names a train repeats that train's own alert.
  const isForStation = trainIds.length === 0 && stopIds.length <= mostStations && !/\btrains? \d/i.test(text)
  return {
    trainIds,
    stopIds: isForStation ? stopIds : [],
    text,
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
