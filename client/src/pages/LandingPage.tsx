import { useState } from 'react'
import { MapPreview } from '../components/MapPreview'
import './LandingPage.css'

const workflow = [
  {
    number: '01',
    title: 'Map public facilities',
    description: 'Bring hospitals, PHCs, CHCs, villages, and boundaries into one regional view.',
  },
  {
    number: '02',
    title: 'Measure distance to care',
    description: 'Compare each population center with nearby facilities using clear thresholds.',
  },
  {
    number: '03',
    title: 'Surface access gaps',
    description: 'Combine distance and population demand to identify areas for closer review.',
  },
]

const analysisViews = [
  {
    index: 'A',
    title: 'Facility coverage',
    description: 'See the distribution of public facilities across the study area.',
  },
  {
    index: 'B',
    title: 'Community access',
    description: 'Review nearest-facility distance and configurable access levels.',
  },
  {
    index: 'C',
    title: 'Planning priorities',
    description: 'Compare demand and access gaps before exploring candidate locations.',
  },
]

const capabilities = [
  { number: '01', title: 'Facility inventory', description: 'Map hospitals, PHCs, and CHCs with searchable location details.' },
  { number: '02', title: 'Nearest-care distance', description: 'Compare villages and population centers with nearby public facilities.' },
  { number: '03', title: 'Access classification', description: 'Apply configurable distance bands to review high, moderate, and low access.' },
  { number: '04', title: 'Underserved screening', description: 'Bring distance and population demand together to surface potential gaps.' },
  { number: '05', title: 'Population demand', description: 'Compare community population with the reach of existing healthcare services.' },
  { number: '06', title: 'Regional comparison', description: 'Review how coverage and access differ between villages and blocks.' },
  { number: '07', title: 'Candidate locations', description: 'Explore potential facility sites against existing access patterns.' },
  { number: '08', title: 'Coverage simulation', description: 'Compare a proposed site with the current network before committing changes.' },
  { number: '09', title: 'Reports and data tools', description: 'Prepare summaries and manage the geographic data behind each analysis.' },
]

const insightViews = [
  {
    key: 'access',
    label: 'Access',
    eyebrow: 'NEAREST FACILITY REVIEW',
    title: 'Follow the distance between a village and care.',
    description: 'Explore how nearest-facility distance and access bands can be reviewed together on a regional map.',
  },
  {
    key: 'demand',
    label: 'Demand',
    eyebrow: 'POPULATION CONTEXT',
    title: 'Read population alongside service coverage.',
    description: 'Bring population distribution into the same view as facility availability to identify areas for closer review.',
  },
  {
    key: 'scenario',
    label: 'Scenario',
    eyebrow: 'COVERAGE SIMULATION',
    title: 'Explore a proposed location before adding it.',
    description: 'Compare current access with a hypothetical facility location without changing the saved facility inventory.',
  },
  {
    key: 'reports',
    label: 'Reports',
    eyebrow: 'DECISION SUPPORT',
    title: 'Bring the analysis into a planning report.',
    description: 'Collect facility distribution, access classifications, demand indicators, and candidate locations in one summary.',
  },
] as const

type InsightKey = (typeof insightViews)[number]['key']

export function LandingPage() {
  const [activeInsight, setActiveInsight] = useState<InsightKey>('access')
  const selectedInsight = insightViews.find((view) => view.key === activeInsight)!

  return (
    <main className="landing-page">
      <section className="landing-hero" aria-labelledby="hero-title">
        <MapPreview />
        <div className="hero-shade" aria-hidden="true" />

        <header className="landing-header">
          <a className="landing-brand" href="/" aria-label="Care Atlas home">
            <span className="brand-mark" aria-hidden="true"><span /></span>
            <span>CARE / ATLAS</span>
          </a>

          <nav className="landing-nav" aria-label="Main navigation">
            <a href="#method">Method</a>
            <a href="#features">Features</a>
            <a href="#analysis">Analysis</a>
          </nav>

          <a className="header-signin" href="/login">
            Sign in <span aria-hidden="true">↗</span>
          </a>
        </header>

        <div className="hero-copy">
          <p className="hero-kicker">PUBLIC HEALTH · SPATIAL INTELLIGENCE</p>
          <h1 id="hero-title">Healthcare access,<br /><em>mapped for action.</em></h1>
          <p className="hero-description">
            Map public facilities, measure distance to care, and identify communities that may be underserved.
          </p>
          <div className="hero-actions">
            <a className="hero-primary" href="#method">
              Explore the approach <span aria-hidden="true">↓</span>
            </a>
            <a className="hero-secondary" href="/login">Open workspace <span aria-hidden="true">↗</span></a>
          </div>
          <p className="hero-disclaimer">
            <span aria-hidden="true" /> Demonstration map · Sample markers only
          </p>
        </div>

        <div className="map-location" aria-label="Illustrative map centered on Pune, India">
          <span className="map-location-kicker">ILLUSTRATIVE STUDY AREA</span>
          <strong>Pune, India</strong>
          <span>18°31′ N&nbsp; / &nbsp;73°51′ E</span>
        </div>
      </section>

      <section className="workflow-section" id="method" aria-labelledby="workflow-title">
        <div className="workflow-intro">
          <p className="section-kicker">A PRACTICAL WORKFLOW <span>01 — 03</span></p>
          <h2 id="workflow-title">From facility locations<br />to access gaps.</h2>
          <p>
            A spatial view of where services are, who they reach, and which communities may need more attention.
          </p>
        </div>

        <div className="workflow-list">
          {workflow.map((step) => (
            <article className="workflow-step" key={step.number}>
              <span className="workflow-number">{step.number}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
              <span className="step-mark" aria-hidden="true">↗</span>
            </article>
          ))}
        </div>
      </section>

      <section className="capabilities-section" id="features" aria-labelledby="capabilities-title">
        <div className="capabilities-heading">
          <div>
            <p className="section-kicker">THE PLATFORM TOOLKIT</p>
            <h2 id="capabilities-title">One regional picture.<br />More useful questions.</h2>
          </div>
          <p>Designed to connect facility locations, community demand, and planning options in one spatial workflow.</p>
        </div>

        <div className="capability-grid">
          {capabilities.map((capability) => (
            <article className="capability-item" key={capability.number}>
              <span className="capability-number">{capability.number}</span>
              <h3>{capability.title}</h3>
              <p>{capability.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="analysis-section" id="analysis" aria-labelledby="analysis-title">
        <div className="analysis-heading">
          <p className="section-kicker">A CLEARER REGIONAL PICTURE</p>
          <h2 id="analysis-title">Look beyond the pin on the map.</h2>
          <p>Bring geography, population, and public healthcare coverage into the same planning conversation.</p>
        </div>

        <div className="analysis-views">
          {analysisViews.map((view) => (
            <article className="analysis-view" key={view.index}>
              <span className="analysis-index">{view.index}</span>
              <h3>{view.title}</h3>
              <p>{view.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="insight-section" aria-labelledby="insight-title">
        <div className="insight-heading">
          <p className="section-kicker">EXPLORE THE ANALYSIS</p>
          <h2 id="insight-title">Different lenses.<br />One shared map.</h2>
          <p>Switch between the questions a regional healthcare access review can help answer.</p>
        </div>

        <div className="insight-explorer">
          <div className="insight-tabs" role="group" aria-label="Analysis preview">
            {insightViews.map((view) => (
              <button
                aria-pressed={activeInsight === view.key}
                className={activeInsight === view.key ? 'insight-tab is-active' : 'insight-tab'}
                key={view.key}
                onClick={() => setActiveInsight(view.key)}
                type="button"
              >
                {view.label}
              </button>
            ))}
          </div>

          <div className="insight-panel" aria-live="polite">
            <div className="insight-copy">
              <p className="insight-eyebrow">{selectedInsight.eyebrow}</p>
              <h3>{selectedInsight.title}</h3>
              <p>{selectedInsight.description}</p>
              <span className="concept-note">Illustrative interface concept · Not study data</span>
            </div>

            <div className={`insight-visual visual-${activeInsight}`} aria-hidden="true">
              {activeInsight === 'access' && (
                <div className="access-visual">
                  <div className="visual-caption"><span>COMMUNITY</span><span>PUBLIC FACILITY</span></div>
                  <div className="route-visual">
                    <span className="route-node village-node"><i /></span>
                    <span className="route-dash" />
                    <span className="route-node clinic-node"><i>+</i></span>
                  </div>
                  <div className="route-summary"><span>Nearest facility</span><strong>Distance review</strong></div>
                  <div className="access-band"><span /><span /><span /><span /></div>
                  <div className="band-labels"><span>Closer</span><span>Further</span></div>
                </div>
              )}
              {activeInsight === 'demand' && (
                <div className="demand-visual">
                  <div className="visual-caption"><span>POPULATION CONTEXT</span><span>FACILITY PRESENCE</span></div>
                  <div className="demand-chart">
                    <div className="chart-row"><span>Village A</span><i className="demand-bar bar-one" /><b /></div>
                    <div className="chart-row"><span>Village B</span><i className="demand-bar bar-two" /><b /></div>
                    <div className="chart-row"><span>Village C</span><i className="demand-bar bar-three" /><b /></div>
                    <div className="chart-row"><span>Village D</span><i className="demand-bar bar-four" /><b /></div>
                  </div>
                  <div className="chart-legend"><span><i /> Population</span><span><i /> Facility access</span></div>
                </div>
              )}
              {activeInsight === 'scenario' && (
                <div className="scenario-visual">
                  <div className="scenario-state"><span>EXISTING NETWORK</span><div className="scenario-dots"><i /><i /><i /><i /><i /></div><strong>Current facility coverage</strong></div>
                  <span className="scenario-arrow">→</span>
                  <div className="scenario-state proposed-state"><span>PROPOSED SITE</span><div className="scenario-dots"><i /><i /><i /><i /><i /><b>+</b></div><strong>Compare access change</strong></div>
                </div>
              )}
              {activeInsight === 'reports' && (
                <div className="report-visual">
                  <div className="report-topline"><span>REGIONAL ACCESS SUMMARY</span><span>PREVIEW</span></div>
                  <div className="report-row"><span>Facility distribution</span><b>Map layer</b></div>
                  <div className="report-row"><span>Village accessibility</span><b>Classification</b></div>
                  <div className="report-row"><span>Population demand</span><b>Comparison</b></div>
                  <div className="report-row"><span>Candidate locations</span><b>Scenario</b></div>
                  <div className="report-formats"><span>CSV</span><span>PDF</span><i>Export-ready summary</i></div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="closing-section" aria-labelledby="closing-title">
        <p className="section-kicker">CARE / ATLAS</p>
        <h2 id="closing-title">Make the next planning decision<br />with a clearer map.</h2>
        <a className="closing-link" href="/login">
          Enter the workspace <span aria-hidden="true">↗</span>
        </a>
      </section>

      <footer className="landing-footer">
        <a className="footer-brand" href="/">CARE / ATLAS</a>
        <p>Decision support for preliminary planning. Results depend on the quality of source data and configured assumptions.</p>
        <a href="#hero-title">Back to top ↑</a>
      </footer>
    </main>
  )
}