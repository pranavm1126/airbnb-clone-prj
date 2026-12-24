import { useEffect, useRef, useState } from 'react'
import type { Map as MapboxMap } from 'mapbox-gl'
import type { Listing } from '../types'
import { formatINR } from '../utils/formatCurrency'
import 'mapbox-gl/dist/mapbox-gl.css'

export default function MapPanel({ listings }: { listings: Listing[] }) {
  const mapElement = useRef<HTMLDivElement>(null)
  const token = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined
  const [mapError, setMapError] = useState(false)

  useEffect(() => {
    if (!mapElement.current || !token || !listings.length) return
    let active = true
    let map: MapboxMap | undefined
    setMapError(false)
    void import('mapbox-gl').then(({ default: mapboxgl }) => {
        if (!active || !mapElement.current) return
        mapboxgl.accessToken = token
        const activeMap = new mapboxgl.Map({
          container: mapElement.current,
          style: 'mapbox://styles/mapbox/streets-v12',
          center: listings[0].location.coordinates,
          zoom: 4,
        })
        map = activeMap
        activeMap.addControl(new mapboxgl.NavigationControl(), 'top-right')
        listings.forEach((listing) => {
          const popup = new mapboxgl.Popup({ offset: 16 }).setHTML(
            `<strong>${escapeHtml(listing.title)}</strong><br>${formatINR(listing.pricePerNight)} / night`,
          )
          new mapboxgl.Marker({ color: '#e65b65' })
            .setLngLat(listing.location.coordinates)
            .setPopup(popup)
            .addTo(activeMap)
        })
      })
      .catch(() => {
        if (active) setMapError(true)
      })
    return () => {
      active = false
      map?.remove()
    }
  }, [listings, token])

  if (!token) {
    return <div className="map-unavailable"><strong>Map preview</strong><p>Add a Mapbox public token in <code>VITE_MAPBOX_TOKEN</code> to enable the interactive map.</p></div>
  }
  if (mapError) return <div className="map-unavailable" role="alert">Map could not be loaded. Check your Mapbox token and connection.</div>
  return <div className="map-panel" ref={mapElement} aria-label="Map showing available stays" />
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character] ?? character)
}
