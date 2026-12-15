import { useEffect, useState } from 'react'
import { vehicles as initialVehicles } from './data/vehicles'

let pendingVehicleRequest
let cachedVehicleCatalog
let vehicleCatalogExpiresAt = 0
const vehicleCatalogCacheDurationMs = 30_000

function requestVehicles() {
  if (pendingVehicleRequest) return pendingVehicleRequest

  const request = fetch('/api/vehicles')
    .then(async (response) => {
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Could not load vehicles.')
      if (!Array.isArray(result.vehicles)) throw new Error('The vehicle response was invalid.')
      cachedVehicleCatalog = result.vehicles
      vehicleCatalogExpiresAt = Date.now() + vehicleCatalogCacheDurationMs
      return result.vehicles
    })
  pendingVehicleRequest = request
  void request.then(
    () => {
      if (pendingVehicleRequest === request) pendingVehicleRequest = undefined
    },
    () => {
      if (pendingVehicleRequest === request) pendingVehicleRequest = undefined
    },
  )
  return request
}

export function invalidateVehicleCatalog() {
  vehicleCatalogExpiresAt = 0
}

export function useVehicleCatalog(enabled = true) {
  const [catalog, setCatalog] = useState(() => ({
    vehicles: cachedVehicleCatalog ?? initialVehicles,
    error: '',
    loading: !cachedVehicleCatalog || vehicleCatalogExpiresAt <= Date.now(),
  }))

  useEffect(() => {
    if (!enabled) return undefined

    if (cachedVehicleCatalog && vehicleCatalogExpiresAt > Date.now()) {
      setCatalog({ vehicles: cachedVehicleCatalog, error: '', loading: false })
      return undefined
    }

    let active = true
    setCatalog((current) => ({ ...current, loading: true, error: '' }))

    async function loadVehicles() {
      try {
        const catalog = await requestVehicles()
        if (active) {
          setCatalog({ vehicles: catalog, error: '', loading: false })
        }
      } catch (loadError) {
        if (active) {
          setCatalog((current) => ({
            ...current,
            error: loadError instanceof Error ? loadError.message : 'Could not load vehicles.',
            loading: false,
          }))
        }
      }
    }

    loadVehicles()
    return () => {
      active = false
    }
  }, [enabled])

  return {
    vehicles: enabled ? catalog.vehicles : [],
    error: enabled ? catalog.error : '',
    loading: enabled ? catalog.loading : false,
  }
}
