import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useServiceAlerts } from '../src/useServiceAlerts'

const context = describe

describe('useServiceAlerts()', () => {
  const fakeFetch = vi.fn(async () => new Response('[]'))
  let hidden: boolean

  const wait = (seconds: number) => vi.advanceTimersByTimeAsync(seconds * 1000)

  beforeEach(async () => {
    hidden = false
    vi.useFakeTimers()
    vi.stubGlobal('fetch', fakeFetch)
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden)
    renderHook(() => useServiceAlerts())
    await wait(0)
  })

  afterEach(() => {
    cleanup()
    fakeFetch.mockClear()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  context('when the app opens', () => {
    it('fetches once', () => { expect(fakeFetch).toHaveBeenCalledTimes(1) })
  })

  context('just before 2 minutes', () => {
    beforeEach(() => wait(119))

    it('has not fetched again', () => { expect(fakeFetch).toHaveBeenCalledTimes(1) })
  })

  context('after 2 minutes', () => {
    beforeEach(() => wait(120))

    it('fetches again', () => { expect(fakeFetch).toHaveBeenCalledTimes(2) })
  })

  context('while the app is hidden', () => {
    beforeEach(async () => { hidden = true; await wait(600) })

    it('does not fetch', () => { expect(fakeFetch).toHaveBeenCalledTimes(1) })

    context('and then is back on screen', () => {
      beforeEach(async () => { hidden = false; await wait(1) })

      it('fetches once', () => { expect(fakeFetch).toHaveBeenCalledTimes(2) })
    })
  })

  context('when back on screen within 2 minutes', () => {
    beforeEach(async () => { hidden = true; await wait(5); hidden = false; await wait(5) })

    it('does not fetch', () => { expect(fakeFetch).toHaveBeenCalledTimes(1) })
  })
})
