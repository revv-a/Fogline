import { formatIstDate, formatMinutesLabel } from '../utils/ist-time.mjs';

function BufferChart({ points }) {
  if (!points || points.length < 2) {
    return (
      <p className="muted-sm">
        Sample buffer history is shown when multiple sample snapshots exist for the selected demo scenario.
      </p>
    );
  }

  const width = 460;
  const height = 140;
  const padX = 16;
  const padY = 18;
  const values = points.map((p) => p.bufferMinutes);
  const maxVal = Math.max(60, ...values);
  const minVal = Math.min(0, ...values);
  const span = Math.max(1, maxVal - minVal);

  const coords = points.map((point, index) => {
    const x = padX + (index / (points.length - 1)) * (width - padX * 2);
    const y = padY + ((maxVal - point.bufferMinutes) / span) * (height - padY * 2);
    return { x, y, ...point };
  });

  const linePath = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`;
  const lastPoint = coords[coords.length - 1];

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} className="buffer-chart" role="img" aria-label="Sample buffer trend over time">
        <defs>
          <linearGradient id="foglineArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(116, 226, 240, 0.25)" />
            <stop offset="100%" stopColor="rgba(116, 226, 240, 0.0)" />
          </linearGradient>
        </defs>
        <line x1={padX} y1={padY} x2={width - padX} y2={padY} stroke="rgba(148,180,210,0.08)" />
        <line x1={padX} y1={height / 2} x2={width - padX} y2={height / 2} stroke="rgba(148,180,210,0.08)" />
        <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="rgba(148,180,210,0.12)" />
        <path d={areaPath} fill="url(#foglineArea)" />
        <path d={linePath} fill="none" stroke="#6ce5f3" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle
          cx={lastPoint.x}
          cy={lastPoint.y}
          r="4.5"
          fill={lastPoint.tone === 'danger' ? '#eb7a7a' : lastPoint.tone === 'caution' ? '#e0a854' : '#55c995'}
          stroke="#0d1621"
          strokeWidth="2"
        />
      </svg>
      <div className="chart-axis">
        {coords.map((c) => (
          <span key={c.timeLabel}>{c.timeLabel.replace(' IST', '')}</span>
        ))}
      </div>
    </div>
  );
}

export function UpdatesView({
  assessment,
  form,
  activeScenario,
  isCustomEdited,
  winterWatch,
  onOpenAlternatives,
  onBackToPlanner,
}) {
  const sampleLog = activeScenario?.sampleTimeline || [];

  return (
    <div className="view-stack">
      <div className="page-head">
        <span className="eyebrow-sm">DATA FRESHNESS &amp; WARNINGS</span>
        <h1>Trip updates</h1>
        <p className="muted-sm">
          Review active warnings, how fresh the current train info is, and sample delay snapshots.
        </p>
      </div>

      {winterWatch ? (
        <div className="alert-banner tone-caution">
          <div className="alert-icon" aria-hidden="true">~</div>
          <div>
            <strong>Seasonal caution (sample corridor note)</strong>
            <p>
              Winter fog can add sudden delays on North Indian routes. Confirm live running status on official railway channels before travel.
            </p>
          </div>
        </div>
      ) : null}

      {assessment.warnings.length > 0 ? (
        <div className="warnings-stack">
          {assessment.warnings.map((warning) => (
            <div key={warning.id} className={`alert-banner tone-${warning.severity}`}>
              <div className="alert-icon" aria-hidden="true">!</div>
              <div>
                <strong>{warning.title}</strong>
                <p>{warning.detail}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="alert-banner tone-calm">
          <div className="alert-icon" aria-hidden="true">✓</div>
          <div>
            <strong>No stale-data or unknown-status warnings right now</strong>
            <p>
              Both trains have an explicit running/scheduled status and the update age is within the {assessment.metadata.maxAgeMinutes}-minute window.
            </p>
          </div>
        </div>
      )}

      <section className="card">
        <div className="card-top-row">
          <div>
            <span className="eyebrow-muted">DATA HONESTY &amp; SOURCE</span>
            <h2>{form.incomingTrain || 'Incoming train'} → {form.onwardTrain || 'Onward train'}</h2>
          </div>
          <span className={`status-badge tone-${assessment.tone}`}>{assessment.badgeLabel}</span>
        </div>

        <div className="honesty-grid">
          <div className="honesty-cell">
            <span>Data source</span>
            <strong>{assessment.metadata.dataSource}</strong>
          </div>
          <div className="honesty-cell">
            <span>Last update (IST)</span>
            <strong>{assessment.freshness.lastUpdatedIstLabel}</strong>
          </div>
          <div className="honesty-cell">
            <span>Data age</span>
            <strong>
              {assessment.freshness.ageMinutes === null
                ? 'Missing / unknown'
                : `${Math.round(assessment.freshness.ageMinutes)} min (limit ${assessment.metadata.maxAgeMinutes} min)`}
            </strong>
          </div>
          <div className="honesty-cell">
            <span>Historical sample size</span>
            <strong>0 observations · Not validated</strong>
          </div>
        </div>
      </section>

      <div className="analysis-grid">
        <section className="card">
          <div className="card-top-row">
            <div>
              <h3>Sample buffer trend</h3>
              <p className="muted-sm">
                {isCustomEdited
                  ? 'Showing the sample baseline snapshots (you have custom edits in the planner).'
                  : 'Illustrative demo snapshots showing how delay eroded buffer.'}
              </p>
            </div>
            <span className="pill pill-cyan">
              {formatIstDate(assessment.scheduledArrivalIso)} · SAMPLE
            </span>
          </div>
          <BufferChart points={sampleLog} />
        </section>

        <section className="card">
          <div className="card-top-row">
            <h3>Sample update log</h3>
            <span className="status-badge tone-caution">SAMPLE LOG</span>
          </div>
          <div className="sample-log-list">
            {sampleLog.map((entry) => (
              <div key={`${entry.timeLabel}-${entry.title}`} className="sample-log-row">
                <div>
                  <strong>{entry.title}</strong>
                  <p>{entry.detail}</p>
                </div>
                <span className={`tabular text-${entry.tone}`}>{entry.timeLabel}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card">
        <h3>What to check at {assessment.changeStation}</h3>
        <ul className="checklist">
          <li>Check official station display boards or NTES on arrival — FogLine never guesses platform numbers.</li>
          <li>Do not assume {form.onwardTrain || 'your onward train'} will wait if {form.incomingTrain || 'your incoming train'} arrives late.</li>
          <li>Your {formatMinutesLabel(assessment.transferEstimate.totalMinutes)} transfer allowance is a planning estimate; give yourself extra margin with heavy luggage or crowds.</li>
        </ul>
      </section>

      <div className="action-row">
        <button type="button" className="btn-primary btn-inline" onClick={onOpenAlternatives}>
          Compare alternatives
        </button>
        <button type="button" className="btn-secondary" onClick={onBackToPlanner}>
          Back to connection planner
        </button>
      </div>
    </div>
  );
}
