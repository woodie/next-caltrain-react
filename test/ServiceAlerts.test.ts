import { beforeEach, describe, expect, it } from 'vitest'
import { justBeforeEach } from 'penultimate'
import type { Trip } from '../src/lib/CaltrainService'
import { alertText, fetchAlerts, type ServiceAlert } from '../src/lib/ServiceAlerts'
import { stationIds } from '../src/lib/StationIds'

const context = describe

const start = 1798640000
const end = 1798644000

const translated = (en: string, es = '') => ({
  Translation: [{ Text: es, Language: 'es' }, { Text: en, Language: 'en' }],
})

const delay = {
  Alert: {
    ActivePeriod: [{ Start: start, End: end }],
    InformedEntity: [{ AgencyId: 'CT', Trip: { TripId: 'CT:805' } }],
    HeaderText: translated('Train 805 is running late.', 'El tren 805 lleva retraso.'),
    DescriptionText: translated('Capitol may be affected.'),
  },
}

const stationNotice = (text: string, stopIds: string[]) => ({
  Alert: {
    InformedEntity: [{ AgencyId: 'CT' }, ...stopIds.map((StopId) => ({ AgencyId: 'CT', StopId }))],
    HeaderText: translated(''),
    DescriptionText: translated(text),
  },
})

describe('fetchAlerts()', () => {
  let status: number
  let entries: unknown[]
  const fakeFetch = (async () => new Response(JSON.stringify(entries), { status })) as unknown as typeof fetch

  beforeEach(() => { status = 200 })

  context('with an alert for a train', () => {
    beforeEach(() => { entries = [delay] })

    it('has the train number, the English header and the active period', async () => {
      expect(await fetchAlerts(fakeFetch)).toEqual([{
        trainIds: [805],
        stopIds: [],
        text: 'Train 805 is running late.',
        periods: [{ start: start * 1000, end: end * 1000 }],
      }])
    })
  })

  context('with an alert that has no header', () => {
    beforeEach(() => {
      entries = [{ Alert: { ...delay.Alert, HeaderText: translated(''), DescriptionText: translated('Expect delays. ') } }]
    })

    it('uses the description', async () => {
      expect((await fetchAlerts(fakeFetch))[0].text).toBe('Expect delays.')
    })
  })

  context('with an alert for a station', () => {
    beforeEach(() => { entries = [stationNotice('Board on the southbound tracks.', ['palo_alto'])] })

    it('has the station id', async () => {
      expect((await fetchAlerts(fakeFetch))[0].stopIds).toEqual(['palo_alto'])
    })
  })

  context('with a station notice that names a train', () => {
    beforeEach(() => { entries = [stationNotice('Expect delays for train 805.', ['palo_alto'])] })

    it('leaves it out', async () => {
      expect(await fetchAlerts(fakeFetch)).toEqual([])
    })
  })

  context('with a notice for most stations', () => {
    beforeEach(() => {
      entries = [stationNotice('Arrive early.', Object.values(stationIds).map(([id]) => id))]
    })

    it('leaves it out', async () => {
      expect(await fetchAlerts(fakeFetch)).toEqual([])
    })
  })

  context('when the server responds with a non-2xx status', () => {
    beforeEach(() => { status = 500; entries = [] })

    it('throws with that status code', async () => {
      await expect(fetchAlerts(fakeFetch)).rejects.toThrow('status 500')
    })
  })
})

describe('alertText()', () => {
  const now = 1000
  const alert = (trainIds: number[], text: string, periods: ServiceAlert['periods'] = []): ServiceAlert =>
    ({ trainIds, stopIds: [], text, periods })
  const stationAlert = (stopIds: string[], text: string): ServiceAlert => ({ trainIds: [], stopIds, text, periods: [] })
  const tripOn = (...trainIds: number[]): Trip => ({
    id: trainIds[0],
    legs: trainIds.map((trainId) => ({ trainId, station: 'Palo Alto', depart: 480 })),
    arrive: 540,
    isFuture: false,
  })

  let alerts: ServiceAlert[]
  let trip: Trip | null
  let swapped: boolean
  let text: string

  beforeEach(() => {
    alerts = [alert([503, 105], '503 runs ahead of 105'), alert([805], '805 is late')]
    trip = tripOn(503)
    swapped = false
  })

  justBeforeEach(() => { text = alertText(alerts, trip, swapped, now) })

  context('for a train with an alert', () => {
    it('is that alert', () => { expect(text).toBe('503 runs ahead of 105') })
  })

  context('for a train with no alert', () => {
    beforeEach(() => { trip = tripOn(401) })

    it('is empty', () => { expect(text).toBe('') })
  })

  context('for a transfer with an alert for each train', () => {
    beforeEach(() => { trip = tripOn(805, 503) })

    it('is both alerts', () => { expect(text).toBe('503 runs ahead of 105 • 805 is late') })
  })

  context('with an alert for the origin', () => {
    beforeEach(() => { alerts = [stationAlert(['palo_alto'], 'Board southbound')] })

    it('is that alert', () => { expect(text).toBe('Board southbound') })
  })

  context("with an alert for one of the origin's platforms", () => {
    beforeEach(() => { alerts = [stationAlert(['70171'], 'Board southbound')] })

    it('is that alert', () => { expect(text).toBe('Board southbound') })
  })

  context('with an alert for another station', () => {
    beforeEach(() => { alerts = [stationAlert(['san_mateo'], 'No elevator')] })

    it('is empty', () => { expect(text).toBe('') })
  })

  context("for tomorrow's train with the same number", () => {
    beforeEach(() => { trip = { ...tripOn(503), isFuture: true } })

    it('is empty', () => { expect(text).toBe('') })
  })

  context('for a train on a swapped schedule', () => {
    beforeEach(() => { swapped = true })

    it('is empty', () => { expect(text).toBe('') })
  })

  context('with no train selected', () => {
    beforeEach(() => { trip = null })

    it('is empty', () => { expect(text).toBe('') })
  })

  context('during the active period', () => {
    beforeEach(() => { alerts = [alert([503], 'Late', [{ start: 1000, end: 2000 }])] })

    it('is that alert', () => { expect(text).toBe('Late') })
  })

  context('after the active period', () => {
    beforeEach(() => { alerts = [alert([503], 'Late', [{ start: 0, end: 1000 }])] })

    it('is empty', () => { expect(text).toBe('') })
  })

  context('before the active period', () => {
    beforeEach(() => { alerts = [alert([503], 'Late', [{ start: 1001, end: 2000 }])] })

    it('is empty', () => { expect(text).toBe('') })
  })
})
