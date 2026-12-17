import { useEffect, useState, type FormEvent } from 'react'
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
  type ChartOptions,
} from 'chart.js'
import { Bar, Doughnut } from 'react-chartjs-2'
import { DashboardMap, type DashboardMapFacility, type DashboardMapVillage } from '../components/DashboardMap'
import './DashboardPage.css'

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend)

type WorkspaceRole = 'admin' | 'analyst'
type FacilityType = 'Hospital' | 'PHC' | 'CHC' | 'SubCentre'

interface SessionUser {
  name: string
  email: string
  role: WorkspaceRole
}

interface DashboardData {
  settings: {
    highAccessMaxKm: number
    moderateAccessMaxKm: number
    underservedDistanceKm: number
    highDemandPopThreshold: number
    minFacilitySeparationKm: number
    recommendationRadiusKm: number
  }
  summary: {
    totalFacilities: number
    totalVillages: number
    totalPopulation: number
    underservedVillages: number
    underservedPopulation: number
    populationCoveredPercent: number | null
    averageDistanceKm: number | null
    highAccessVillages: number
    moderateAccessVillages: number
    lowAccessVillages: number
  }
  facilities: (DashboardMapFacility & { address: string; beds: number; doctors: number })[]
  villages: (DashboardMapVillage & {
    nearestFacilityName: string | null
    level: string
    facilitiesWithin5km: number
    facilitiesWithin10km: number
  })[]
  facilityDistribution: { type: FacilityType; count: number }[]
  accessibilityDistribution: { level: string; count: number }[]
  underservedRegions: DashboardData['villages']
  populationDemand: DashboardData['villages']
  recommendations: {
    label: string
    district: string
    block: string
    coordinates: [number, number]
    suggestedFacilityType: 'PHC' | 'CHC'
    nearbyVillages: number
    servedPopulation: number
    newlyCoveredPopulation: number
    nearestExistingFacilityKm: number | null
  }[]
  regionalComparison: {
    district: string
    block: string
    villages: number
    population: number
    underservedVillages: number
    underservedPopulation: number
    facilityCount: number
    averageDistanceKm: number | null
  }[]
}

interface DashboardPageProps {
  user: SessionUser
  role: WorkspaceRole
  onSignOut: () => Promise<void>
}

interface FacilityForm {
  name: string
  type: FacilityType
  district: string
  block: string
  address: string
  longitude: string
  latitude: string
  contact: string
  beds: string
  doctors: string
}

const emptyFacilityForm: FacilityForm = {
  name: '',
  type: 'PHC',
  district: '',
  block: '',
  address: '',
  longitude: '',
  latitude: '',
  contact: '',
  beds: '10',
  doctors: '2',
}

const facilityColors = ['#e97848', '#26745c', '#9caa60', '#667c8b']
const accessColors = ['#34785b', '#a8ac61', '#c95b49', '#cbd2c8']

const horizontalBarOptions: ChartOptions<'bar'> = {
  indexAxis: 'y',
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false }, tooltip: { displayColors: false } },
  scales: {
    x: { beginAtZero: true, grid: { color: '#edf0e9' }, ticks: { color: '#78857e', font: { size: 10 } } },
    y: { grid: { display: false }, ticks: { color: '#586a60', font: { size: 10 } } },
  },
}

const numberFormat = new Intl.NumberFormat('en-IN')

function formatNumber(value: number) {
  return numberFormat.format(value)
}

function formatDistance(value: number | null) {
  return value === null ? '—' : `${value.toFixed(1)} km`
}

function escapeCsv(value: string | number | boolean | null) {
  const text = value === null ? '' : String(value)
  return `"${text.replaceAll('"', '""')}"`
}

export function DashboardPage({ user, role, onSignOut }: DashboardPageProps) {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [facilityTypeFilter, setFacilityTypeFilter] = useState('All types')
  const [facilityView, setFacilityView] = useState<'map' | 'list'>('map')
  const [mapLayer, setMapLayer] = useState<'facilities' | 'underserved'>('facilities')
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(null)
  const [showFacilityForm, setShowFacilityForm] = useState(false)
  const [facilityForm, setFacilityForm] = useState(emptyFacilityForm)
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      setIsLoading(true)
      setLoadError('')
      try {
        const response = await fetch('/api/analytics/dashboard', { credentials: 'include' })
        const result = await response.json() as { data?: DashboardData; error?: string }
        if (!response.ok || !result.data) {
          throw new Error(result.error ?? 'Could not load dashboard data.')
        }
        if (active) {
          setDashboard(result.data)
          setSelectedFacilityId((current) => current ?? result.data?.facilities[0]?.id ?? null)
        }
      } catch (error) {
        if (active) {
          setLoadError(error instanceof Error ? error.message : 'Could not load dashboard data.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void loadDashboard()
    return () => { active = false }
  }, [refreshKey])

  const filteredFacilities = (dashboard?.facilities ?? []).filter((facility) => {
    const matchesType = facilityTypeFilter === 'All types' || facility.type === facilityTypeFilter
    const query = search.trim().toLowerCase()
    const matchesSearch = !query || [facility.name, facility.district, facility.block, facility.address]
      .some((value) => value.toLowerCase().includes(query))
    return matchesType && matchesSearch
  })

  const selectedFacility = dashboard?.facilities.find((facility) => facility.id === selectedFacilityId)
  const summary = dashboard?.summary
  const hasFacilities = (dashboard?.facilities.length ?? 0) > 0
  const hasVillages = (dashboard?.villages.length ?? 0) > 0

  async function handleAddFacility(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    setIsSaving(true)

    const coordinates = [Number(facilityForm.longitude), Number(facilityForm.latitude)]
    if (!coordinates.every(Number.isFinite) || coordinates[0] < -180 || coordinates[0] > 180 || coordinates[1] < -90 || coordinates[1] > 90) {
      setFormError('Enter valid longitude (-180 to 180) and latitude (-90 to 90).')
      setIsSaving(false)
      return
    }

    try {
      const response = await fetch('/api/facilities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: facilityForm.name,
          type: facilityForm.type,
          district: facilityForm.district,
          block: facilityForm.block,
          address: facilityForm.address,
          contact: facilityForm.contact || 'N/A',
          beds: Number(facilityForm.beds),
          doctors: Number(facilityForm.doctors),
          location: { type: 'Point', coordinates },
        }),
      })
      const result = await response.json().catch(() => ({})) as { error?: string }
      if (!response.ok) throw new Error(result.error ?? 'Could not save this facility.')

      setShowFacilityForm(false)
      setFacilityForm(emptyFacilityForm)
      setRefreshKey((key) => key + 1)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not save this facility.')
    } finally {
      setIsSaving(false)
    }
  }

  function downloadCsv() {
    if (!dashboard) return
    const rows: (string | number | boolean | null)[][] = [
      ['record_type', 'name', 'district', 'block', 'facility_type', 'population', 'nearest_facility', 'distance_km', 'access_level', 'underserved'],
      ...dashboard.facilities.map((facility) => [
        'facility', facility.name, facility.district, facility.block, facility.type, null, null, null, null, null,
      ]),
      ...dashboard.villages.map((village) => [
        'village', village.name, village.district, village.block, null, village.population,
        village.nearestFacilityName, village.nearestDistanceKm, village.level, village.isUnderserved,
      ]),
    ]
    const csv = rows.map((row) => row.map(escapeCsv).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'care-atlas-dashboard.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const facilityChartData = {
    labels: dashboard?.facilityDistribution.map((item) => item.type) ?? [],
    datasets: [{
      data: dashboard?.facilityDistribution.map((item) => item.count) ?? [],
      backgroundColor: facilityColors,
      borderWidth: 0,
      hoverOffset: 4,
    }],
  }
  const accessibilityChartData = {
    labels: dashboard?.accessibilityDistribution.map((item) => item.level) ?? [],
    datasets: [{
      label: 'Villages',
      data: dashboard?.accessibilityDistribution.map((item) => item.count) ?? [],
      backgroundColor: accessColors,
      borderRadius: 3,
      barThickness: 17,
    }],
  }
  const demandChartData = {
    labels: dashboard?.populationDemand.map((village) => village.name) ?? [],
    datasets: [{
      label: 'Population',
      data: dashboard?.populationDemand.map((village) => village.population) ?? [],
      backgroundColor: '#67846b',
      borderRadius: 3,
      barThickness: 14,
    }],
  }

  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <a className="dashboard-logo" href="/" aria-label="Care Atlas home">
          <span className="brand-mark" aria-hidden="true"><span /></span>
          <span>CARE / ATLAS</span>
        </a>
        <p className="sidebar-label">WORKSPACE</p>
        <nav className="dashboard-nav" aria-label="Dashboard navigation">
          <a className="is-current" href="#overview"><span>▦</span> Overview</a>
          <a href="#facilities"><span>⌖</span> Facilities</a>
          <a href="#accessibility"><span>◉</span> Accessibility</a>
          <a href="#regions"><span>⌗</span> Regions</a>
          <a href="#recommendations"><span>＋</span> Recommendations</a>
          <a href="#reports"><span>↧</span> Reports</a>
        </nav>
        <div className="sidebar-bottom">
          <span className="sidebar-status"><i /> Data workspace</span>
          <span className="sidebar-role">{role.toUpperCase()} ACCESS</span>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="breadcrumb"><span>Care Atlas</span><i>/</i><strong>Overview</strong></div>
          <div className="topbar-account">
            <span className="topbar-role">{role === 'admin' ? 'Administrator' : 'Analyst'}</span>
            <span className="topbar-user">{user.name}</span>
            <button type="button" onClick={onSignOut}>Sign out</button>
          </div>
        </header>

        <div className="dashboard-content" id="overview">
          <div className="dashboard-title-row">
            <div>
              <p className="dashboard-kicker">REGIONAL HEALTH ACCESS</p>
              <h1>Overview</h1>
              <p className="dashboard-subtitle">A current view of public facilities and community access.</p>
            </div>
            <div className="dashboard-actions">
              <button className="quiet-button" type="button" onClick={() => setRefreshKey((key) => key + 1)} disabled={isLoading}>
                <span aria-hidden="true">↻</span> Refresh
              </button>
              {role === 'admin' && (
                <button className="primary-button" type="button" onClick={() => setShowFacilityForm(true)}>
                  <span aria-hidden="true">＋</span> Add facility
                </button>
              )}
            </div>
          </div>

          {loadError && (
            <div className="dashboard-error" role="alert">
              <strong>Dashboard data is unavailable.</strong> {loadError}
              <button type="button" onClick={() => setRefreshKey((key) => key + 1)}>Try again</button>
            </div>
          )}

          <section className="metric-grid" aria-label="Summary statistics">
            <article className="metric-card metric-primary">
              <span className="metric-label">Public facilities</span>
              <strong>{isLoading ? '—' : formatNumber(summary?.totalFacilities ?? 0)}</strong>
              <span className="metric-foot">Active records</span>
            </article>
            <article className="metric-card">
              <span className="metric-label">Villages analyzed</span>
              <strong>{isLoading ? '—' : formatNumber(summary?.totalVillages ?? 0)}</strong>
              <span className="metric-foot">Geographic records</span>
            </article>
            <article className="metric-card">
              <span className="metric-label">Population in dataset</span>
              <strong>{isLoading ? '—' : formatNumber(summary?.totalPopulation ?? 0)}</strong>
              <span className="metric-foot">Across recorded villages</span>
            </article>
            <article className="metric-card metric-alert">
              <span className="metric-label">Potentially underserved</span>
              <strong>{isLoading ? '—' : formatNumber(summary?.underservedVillages ?? 0)}</strong>
              <span className="metric-foot">Village records flagged</span>
            </article>
            <article className="metric-card">
              <span className="metric-label">Average nearest distance</span>
              <strong>{isLoading ? '—' : formatDistance(summary?.averageDistanceKm ?? null)}</strong>
              <span className="metric-foot">Based on available coordinates</span>
            </article>
          </section>

          <section className="dashboard-section" id="facilities" aria-labelledby="facility-map-title">
            <div className="section-heading dashboard-section-heading">
              <div>
                <p className="dashboard-kicker">FACILITY NETWORK</p>
                <h2 id="facility-map-title">Healthcare facilities</h2>
              </div>
              <div className="segmented-control" role="group" aria-label="Facility display mode">
                <button className={facilityView === 'map' ? 'is-selected' : ''} type="button" onClick={() => setFacilityView('map')}>Map</button>
                <button className={facilityView === 'list' ? 'is-selected' : ''} type="button" onClick={() => setFacilityView('list')}>List</button>
              </div>
            </div>

            <div className="facility-toolbar">
              <label className="search-control">
                <span className="visually-hidden">Search facilities</span>
                <span aria-hidden="true">⌕</span>
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, block, district" />
              </label>
              <label className="filter-control">
                <span className="visually-hidden">Filter facility type</span>
                <select value={facilityTypeFilter} onChange={(event) => setFacilityTypeFilter(event.target.value)}>
                  <option>All types</option>
                  <option>Hospital</option>
                  <option>PHC</option>
                  <option>CHC</option>
                  <option>SubCentre</option>
                </select>
              </label>
              <span className="result-count">{filteredFacilities.length} facilities</span>
            </div>

            <div className="facility-workspace">
              {facilityView === 'map' ? (
                <div className="map-frame">
                  <div className="map-layer-control" role="group" aria-label="Map layer">
                    <button className={mapLayer === 'facilities' ? 'is-selected' : ''} type="button" onClick={() => setMapLayer('facilities')}>Facilities</button>
                    <button className={mapLayer === 'underserved' ? 'is-selected' : ''} type="button" onClick={() => setMapLayer('underserved')}>Access gaps</button>
                  </div>
                  <DashboardMap
                    facilities={filteredFacilities}
                    villages={dashboard?.villages ?? []}
                    activeLayer={mapLayer}
                    selectedFacilityId={selectedFacilityId}
                    onSelectFacility={setSelectedFacilityId}
                  />
                  {mapLayer === 'facilities' && !filteredFacilities.length && (
                    <div className="map-empty-state">No matching facility records yet.</div>
                  )}
                  {mapLayer === 'underserved' && !dashboard?.underservedRegions.length && (
                    <div className="map-empty-state">Village data is needed to map access gaps.</div>
                  )}
                  <div className="map-legend">
                    <span><i className="legend-hospital" /> Hospital</span>
                    <span><i className="legend-primary" /> PHC / CHC / Sub-centre</span>
                    {mapLayer === 'underserved' && <span><i className="legend-gap" /> Potentially underserved</span>}
                  </div>
                </div>
              ) : (
                <div className="facility-table-wrap">
                  <FacilityTable facilities={filteredFacilities} selectedFacilityId={selectedFacilityId} onSelect={setSelectedFacilityId} />
                </div>
              )}

              <aside className="facility-detail">
                {selectedFacility ? (
                  <>
                    <div className="detail-topline"><span>SELECTED FACILITY</span><span className="detail-type">{selectedFacility.type}</span></div>
                    <h3>{selectedFacility.name}</h3>
                    <p className="detail-location">{selectedFacility.block}, {selectedFacility.district}</p>
                    <p className="detail-address">{selectedFacility.address}</p>
                    <div className="detail-stats">
                      <span><strong>{selectedFacility.beds}</strong> beds</span>
                      <span><strong>{selectedFacility.doctors}</strong> doctors</span>
                    </div>
                    <span className="detail-coordinate">{selectedFacility.coordinates[1].toFixed(4)}° N, {selectedFacility.coordinates[0].toFixed(4)}° E</span>
                  </>
                ) : (
                  <div className="detail-empty">
                    <span className="detail-empty-mark" aria-hidden="true">⌖</span>
                    <h3>{hasFacilities ? 'Select a facility' : 'No facilities yet'}</h3>
                    <p>{hasFacilities ? 'Choose a map marker or list entry to inspect its record.' : 'Facility records appear here after they are added to the study area.'}</p>
                  </div>
                )}
              </aside>
            </div>
          </section>

          <section className="chart-grid" id="accessibility" aria-label="Facility distribution and accessibility analysis">
            <article className="chart-panel">
              <div className="section-heading">
                <div><p className="dashboard-kicker">BY FACILITY TYPE</p><h2>Facility distribution</h2></div>
                <span className="chart-total">{formatNumber(summary?.totalFacilities ?? 0)} total</span>
              </div>
              <div className="doughnut-layout">
                <div className="doughnut-canvas">
                  <Doughnut
                    data={facilityChartData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      cutout: '72%',
                      plugins: { legend: { display: false }, tooltip: { displayColors: false } },
                    }}
                  />
                  <div className="doughnut-center"><strong>{formatNumber(summary?.totalFacilities ?? 0)}</strong><span>facilities</span></div>
                  {!hasFacilities && <div className="chart-overlay-empty">No facility records</div>}
                </div>
                <div className="chart-legend-list">
                  {(dashboard?.facilityDistribution ?? []).map((item, index) => (
                    <div className="chart-legend-row" key={item.type}>
                      <i style={{ backgroundColor: facilityColors[index] }} />
                      <span>{item.type}</span>
                      <strong>{item.count}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </article>

            <article className="chart-panel">
              <div className="section-heading">
                <div><p className="dashboard-kicker">DISTANCE THRESHOLDS</p><h2>Accessibility analysis</h2></div>
                <span className="chart-total">High ≤ {dashboard?.settings.highAccessMaxKm ?? 5} km</span>
              </div>
              <div className="chart-canvas access-chart-canvas">
                <Bar data={accessibilityChartData} options={horizontalBarOptions} />
                {!hasVillages && <div className="chart-overlay-empty">Add village data to analyze access</div>}
              </div>
              <p className="chart-footnote">Moderate ≤ {dashboard?.settings.moderateAccessMaxKm ?? 10} km · Potential gap &gt; {dashboard?.settings.underservedDistanceKm ?? 8} km</p>
            </article>
          </section>

          <section className="dashboard-section split-section" id="regions" aria-labelledby="underserved-title">
            <article className="underserved-panel">
              <div className="section-heading">
                <div><p className="dashboard-kicker">REVIEW PRIORITY</p><h2 id="underserved-title">Potentially underserved</h2></div>
                <span className="priority-count">{summary?.underservedVillages ?? 0} villages</span>
              </div>
              <div className="underserved-map-frame">
                <DashboardMap
                  facilities={[]}
                  villages={dashboard?.villages ?? []}
                  activeLayer="underserved"
                  selectedFacilityId={null}
                  onSelectFacility={() => undefined}
                />
                {!dashboard?.underservedRegions.length && (
                  <div className="small-map-empty">Underserved regions appear after village and facility analysis.</div>
                )}
              </div>
              <div className="underserved-table-wrap">
                <table className="data-table">
                  <thead><tr><th>Village</th><th>Population</th><th>Nearest facility</th><th>Distance</th></tr></thead>
                  <tbody>
                    {(dashboard?.underservedRegions ?? []).slice(0, 6).map((village) => (
                      <tr key={village.id}>
                        <td><strong>{village.name}</strong><span>{village.block}, {village.district}</span></td>
                        <td>{formatNumber(village.population)}</td>
                        <td>{village.nearestFacilityName ?? '—'}</td>
                        <td>{formatDistance(village.nearestDistanceKm)}</td>
                      </tr>
                    ))}
                    {!dashboard?.underservedRegions.length && <EmptyTableRow colSpan={4} message="No underserved village results yet." />}
                  </tbody>
                </table>
              </div>
            </article>

            <article className="demand-panel">
              <div className="section-heading">
                <div><p className="dashboard-kicker">PEOPLE AND SERVICES</p><h2>Population demand</h2></div>
              </div>
              <p className="panel-description">Villages with the largest recorded populations in this dataset.</p>
              <div className="demand-chart-wrap">
                <Bar
                  data={demandChartData}
                  options={{
                    ...horizontalBarOptions,
                    scales: {
                      ...horizontalBarOptions.scales,
                      x: {
                        ...horizontalBarOptions.scales?.x,
                        ticks: {
                          ...horizontalBarOptions.scales?.x?.ticks,
                          callback: (value) => Number(value).toLocaleString('en-IN'),
                        },
                      },
                    },
                  }}
                />
                {!hasVillages && <div className="chart-overlay-empty">No population data loaded</div>}
              </div>
              <div className="demand-summary">
                <span>Population marked potentially underserved</span>
                <strong>{formatNumber(summary?.underservedPopulation ?? 0)}</strong>
              </div>
              <p className="chart-footnote">Demand threshold: {formatNumber(dashboard?.settings.highDemandPopThreshold ?? 15000)} people</p>
            </article>
          </section>

          <section className="dashboard-section recommendation-section" id="recommendations" aria-labelledby="recommendation-title">
            <div className="section-heading">
              <div><p className="dashboard-kicker">PRELIMINARY SITE SCREENING</p><h2 id="recommendation-title">New facility recommendations</h2></div>
              <span className="recommendation-label">Decision support · Verify in field</span>
            </div>
            <p className="recommendation-intro">Candidates are ranked from village coordinates, current nearest-facility distance, and configured thresholds. They are not validated construction sites.</p>
            <div className="recommendation-grid">
              {(dashboard?.recommendations ?? []).map((recommendation, index) => (
                <article className="recommendation-row" key={`${recommendation.label}-${recommendation.block}`}>
                  <span className="recommendation-rank">{String(index + 1).padStart(2, '0')}</span>
                  <div className="recommendation-place"><strong>{recommendation.label}</strong><span>{recommendation.block}, {recommendation.district}</span></div>
                  <div className="recommendation-stat"><span>Suggested type</span><strong>{recommendation.suggestedFacilityType}</strong></div>
                  <div className="recommendation-stat"><span>Nearby villages</span><strong>{recommendation.nearbyVillages}</strong></div>
                  <div className="recommendation-stat"><span>Population in radius</span><strong>{formatNumber(recommendation.servedPopulation)}</strong></div>
                  <div className="recommendation-stat"><span>Newly within threshold</span><strong>{formatNumber(recommendation.newlyCoveredPopulation)}</strong></div>
                </article>
              ))}
              {!dashboard?.recommendations.length && (
                <div className="empty-panel">
                  <strong>No candidate locations to rank yet.</strong>
                  <span>Load village coordinates and facility records, then review the configured access thresholds.</span>
                </div>
              )}
            </div>
          </section>

          <section className="dashboard-section regional-section" aria-labelledby="regional-title">
            <div className="section-heading">
              <div><p className="dashboard-kicker">COMPARE AREAS</p><h2 id="regional-title">Regional comparison</h2></div>
              <span className="chart-total">Ranked by underserved population</span>
            </div>
            <div className="regional-table-wrap">
              <table className="data-table regional-table">
                <thead><tr><th>Region</th><th>Facilities</th><th>Villages</th><th>Population</th><th>Potentially underserved</th><th>Avg. distance</th></tr></thead>
                <tbody>
                  {(dashboard?.regionalComparison ?? []).slice(0, 10).map((region) => (
                    <tr key={`${region.district}-${region.block}`}>
                      <td><strong>{region.block}</strong><span>{region.district}</span></td>
                      <td>{region.facilityCount}</td>
                      <td>{region.villages}</td>
                      <td>{formatNumber(region.population)}</td>
                      <td>{formatNumber(region.underservedPopulation)} <span className="inline-muted">({region.underservedVillages})</span></td>
                      <td>{formatDistance(region.averageDistanceKm)}</td>
                    </tr>
                  ))}
                  {!dashboard?.regionalComparison.length && <EmptyTableRow colSpan={6} message="Regional comparison will appear when village data is available." />}
                </tbody>
              </table>
            </div>
          </section>

          <section className="report-section" id="reports" aria-labelledby="reports-title">
            <div>
              <p className="dashboard-kicker">TAKE THE DATA WITH YOU</p>
              <h2 id="reports-title">Dashboard report</h2>
              <p>Export the current facility and village records, including calculated distance and access classifications.</p>
            </div>
            <div className="report-actions">
              <button className="quiet-button" type="button" onClick={() => window.print()} disabled={!dashboard}>Print / Save PDF</button>
              <button className="primary-button" type="button" onClick={downloadCsv} disabled={!dashboard}>Download CSV</button>
            </div>
          </section>

          <footer className="dashboard-footer">
            <span>CARE / ATLAS · {role.toUpperCase()} WORKSPACE</span>
            <span>Distance-based screening is preliminary and depends on source data quality.</span>
          </footer>
        </div>
      </div>

      {showFacilityForm && role === 'admin' && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setShowFacilityForm(false)
        }}>
          <section className="facility-modal" role="dialog" aria-modal="true" aria-labelledby="add-facility-title">
            <header className="modal-header">
              <div><p className="dashboard-kicker">FACILITY INVENTORY</p><h2 id="add-facility-title">Add public facility</h2></div>
              <button className="modal-close" type="button" aria-label="Close dialog" onClick={() => setShowFacilityForm(false)}>×</button>
            </header>
            <form className="facility-form" onSubmit={handleAddFacility}>
              <label className="form-wide">Facility name<input required value={facilityForm.name} onChange={(event) => setFacilityForm({ ...facilityForm, name: event.target.value })} /></label>
              <label>Facility type<select value={facilityForm.type} onChange={(event) => setFacilityForm({ ...facilityForm, type: event.target.value as FacilityType })}><option>Hospital</option><option>PHC</option><option>CHC</option><option>SubCentre</option></select></label>
              <label>District<input required value={facilityForm.district} onChange={(event) => setFacilityForm({ ...facilityForm, district: event.target.value })} /></label>
              <label>Block<input required value={facilityForm.block} onChange={(event) => setFacilityForm({ ...facilityForm, block: event.target.value })} /></label>
              <label className="form-wide">Address<input required value={facilityForm.address} onChange={(event) => setFacilityForm({ ...facilityForm, address: event.target.value })} /></label>
              <label>Longitude<input required type="number" step="any" min="-180" max="180" value={facilityForm.longitude} onChange={(event) => setFacilityForm({ ...facilityForm, longitude: event.target.value })} /></label>
              <label>Latitude<input required type="number" step="any" min="-90" max="90" value={facilityForm.latitude} onChange={(event) => setFacilityForm({ ...facilityForm, latitude: event.target.value })} /></label>
              <label>Contact<input value={facilityForm.contact} onChange={(event) => setFacilityForm({ ...facilityForm, contact: event.target.value })} /></label>
              <label>Beds<input type="number" min="0" value={facilityForm.beds} onChange={(event) => setFacilityForm({ ...facilityForm, beds: event.target.value })} /></label>
              <label>Doctors<input type="number" min="0" value={facilityForm.doctors} onChange={(event) => setFacilityForm({ ...facilityForm, doctors: event.target.value })} /></label>
              {formError && <p className="modal-error" role="alert">{formError}</p>}
              <div className="modal-actions form-wide">
                <button className="quiet-button" type="button" onClick={() => setShowFacilityForm(false)}>Cancel</button>
                <button className="primary-button" type="submit" disabled={isSaving}>{isSaving ? 'Saving…' : 'Save facility'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}

function FacilityTable({
  facilities,
  selectedFacilityId,
  onSelect,
}: {
  facilities: DashboardData['facilities']
  selectedFacilityId: string | null
  onSelect: (id: string) => void
}) {
  return (
    <table className="data-table inventory-table">
      <thead><tr><th>Facility</th><th>Type</th><th>Block / District</th><th>Beds</th></tr></thead>
      <tbody>
        {facilities.map((facility) => (
          <tr className={selectedFacilityId === facility.id ? 'row-selected' : ''} key={facility.id} onClick={() => onSelect(facility.id)}>
            <td><strong>{facility.name}</strong><span>{facility.address}</span></td>
            <td>{facility.type}</td>
            <td>{facility.block}, {facility.district}</td>
            <td>{facility.beds}</td>
          </tr>
        ))}
        {!facilities.length && <EmptyTableRow colSpan={4} message="No facilities match this search." />}
      </tbody>
    </table>
  )
}

function EmptyTableRow({ colSpan, message }: { colSpan: number; message: string }) {
  return <tr><td className="table-empty" colSpan={colSpan}>{message}</td></tr>
}