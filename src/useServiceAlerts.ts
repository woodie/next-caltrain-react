import { useEffect, useState } from 'react'
import { fetchAlerts, type ServiceAlert } from './lib/ServiceAlerts'

const refreshInterval = 2 * 60 * 1000

// Caltrain's current train alerts, refreshed while the app is on screen; none if the feed can't be read.
export function useServiceAlerts (): ServiceAlert[] {
  const [alerts, setAlerts] = useState<ServiceAlert[]>([])

  useEffect(() => {
    const refresh = () => {
      if (document.hidden) return
      fetchAlerts().then(setAlerts, () => setAlerts([]))
    }
    refresh()
    const timer = setInterval(refresh, refreshInterval)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  return alerts
}
