import { useEffect, useState } from 'react'
import { fetchAlerts, type ServiceAlert } from './lib/ServiceAlerts'

const refreshInterval = 2 * 60 * 1000

// Caltrain's current train alerts, fetched at most every 2 minutes and only while the app is on screen.
export function useServiceAlerts (): ServiceAlert[] {
  const [alerts, setAlerts] = useState<ServiceAlert[]>([])

  useEffect(() => {
    let lastFetch = -Infinity
    const refreshIfDue = () => {
      if (document.hidden || Date.now() - lastFetch < refreshInterval) return
      lastFetch = Date.now()
      fetchAlerts().then(setAlerts, () => setAlerts([]))
    }
    refreshIfDue()
    const timer = setInterval(refreshIfDue, 1000)
    return () => clearInterval(timer)
  }, [])

  return alerts
}
