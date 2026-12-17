import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

const samplePoints = [
  { position: [18.531, 73.845] as [number, number], label: 'Illustrative point A', color: '#d4dd84' },
  { position: [18.507, 73.878] as [number, number], label: 'Illustrative point B', color: '#e97848' },
  { position: [18.548, 73.891] as [number, number], label: 'Illustrative point C', color: '#d4dd84' },
  { position: [18.492, 73.832] as [number, number], label: 'Illustrative point D', color: '#e97848' },
]

export function MapPreview() {
  return (
    <MapContainer
      aria-label="Illustrative OpenStreetMap preview centered on Pune, India"
      className="landing-map"
      center={[18.5204, 73.8567]}
      zoom={12}
      scrollWheelZoom={false}
      zoomControl={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        subdomains="abc"
        maxZoom={19}
      />
      {samplePoints.map((point) => (
        <CircleMarker
          key={point.label}
          center={point.position}
          radius={7}
          pathOptions={{
            color: '#f4f3e7',
            weight: 2,
            fillColor: point.color,
            fillOpacity: 1,
          }}
        >
          <Popup>{point.label} · demonstration only</Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  )
}