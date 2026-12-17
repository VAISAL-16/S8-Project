import { useEffect } from 'react'
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export interface DashboardMapFacility {
  id: string
  name: string
  type: string
  district: string
  block: string
  coordinates: [number, number]
}

export interface DashboardMapVillage {
  id: string
  name: string
  district: string
  block: string
  population: number
  coordinates: [number, number]
  nearestDistanceKm: number | null
  isUnderserved: boolean
}

interface DashboardMapProps {
  facilities: DashboardMapFacility[]
  villages: DashboardMapVillage[]
  activeLayer: 'facilities' | 'underserved'
  selectedFacilityId: string | null
  onSelectFacility: (facilityId: string) => void
}

function FitMapToData({
  facilities,
  villages,
}: Pick<DashboardMapProps, 'facilities' | 'villages'>) {
  const map = useMap()
  const coordinateKey = [...facilities, ...villages]
    .map((item) => item.coordinates.join(','))
    .join('|')

  useEffect(() => {
    const coordinates = [...facilities, ...villages]
      .map((item) => item.coordinates)
      .filter(([longitude, latitude]) => Number.isFinite(longitude) && Number.isFinite(latitude))
      .map(([longitude, latitude]) => [latitude, longitude] as [number, number])

    if (coordinates.length === 0) {
      map.setView([20.5937, 78.9629], 5)
      return
    }

    if (coordinates.length === 1) {
      map.setView(coordinates[0], 10)
      return
    }

    map.fitBounds(L.latLngBounds(coordinates), { padding: [38, 38], maxZoom: 12 })
  }, [coordinateKey, facilities, map, villages])

  return null
}

export function DashboardMap({
  facilities,
  villages,
  activeLayer,
  selectedFacilityId,
  onSelectFacility,
}: DashboardMapProps) {
  const visibleVillages = villages.filter((village) => village.isUnderserved)

  return (
    <MapContainer
      aria-label="Healthcare facility and underserved village map"
      className="dashboard-map"
      center={[20.5937, 78.9629]}
      zoom={5}
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        subdomains="abc"
        maxZoom={19}
      />
      <FitMapToData facilities={facilities} villages={activeLayer === 'underserved' ? visibleVillages : []} />

      {activeLayer === 'facilities' && facilities.map((facility) => (
        <CircleMarker
          key={facility.id}
          center={[facility.coordinates[1], facility.coordinates[0]]}
          radius={selectedFacilityId === facility.id ? 9 : 7}
          pathOptions={{
            color: '#ffffff',
            weight: 2,
            fillColor: facility.type === 'Hospital' ? '#e97848' : '#1f755d',
            fillOpacity: 0.95,
          }}
          eventHandlers={{ click: () => onSelectFacility(facility.id) }}
        >
          <Popup>
            <strong>{facility.name}</strong><br />
            {facility.type} · {facility.block}, {facility.district}
          </Popup>
        </CircleMarker>
      ))}

      {activeLayer === 'underserved' && visibleVillages.map((village) => (
        <CircleMarker
          key={village.id}
          center={[village.coordinates[1], village.coordinates[0]]}
          radius={7}
          pathOptions={{ color: '#ffffff', weight: 2, fillColor: '#c24f42', fillOpacity: 0.92 }}
        >
          <Popup>
            <strong>{village.name}</strong><br />
            {village.block}, {village.district}<br />
            Population: {village.population.toLocaleString()}<br />
            Nearest facility: {village.nearestDistanceKm === null
              ? 'Not analyzed'
              : `${village.nearestDistanceKm.toFixed(1)} km`}
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  )
}