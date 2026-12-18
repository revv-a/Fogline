import { formatMinutesLabel } from '../utils/ist-time.mjs';

function AlertSectionCard({ title, badge, badgeTone, emptyText, alerts }) {
  return (
    <section className="card">
      <div className="card-top-row">
        <h2>{title}</h2>
        <span className={`status-badge tone-${badgeTone}`}>{badge}</span>
      </div>

      {alerts.length === 0 ? (
        <div className="alert-banner tone-calm">
          <div className="alert-icon" aria-hidden="true">✓</div>
          <div>
            <strong>All clear in this category</strong>
            <p>{emptyText}</p>
          </div>
        </div>
      ) : (
        <div className="warnings-stack">
          {alerts.map((alert) => (
            <div key={alert.id} className={`alert-banner tone-${alert.severity}`} role="status">
              <div className="alert-icon" aria-hidden="true">!</div>
              <div>
                <strong>{alert.title}</strong>
                <p>{alert.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function RiskAlertsView({
  assessment,
  form,
  winterWatch,
  onOpenMonitor,
  onOpenAlternatives,
  onBackToPlanner,
}) {
  const { disruptions, delayWarnings, dataWarnings, totalCount } = assessment.categorizedAlerts;

  return (
    <div className="view-stack">
      <div className="page-head">
        <div className="page-head-row">
          <div>
            <span className="eyebrow-sm">CONNECTION ALERTS</span>
            <h1>Risk alerts</h1>
          </div>
          <span className={`pill ${totalCount > 0 ? 'pill-amber' : 'pill-cyan'}`}>
            {totalCount} {totalCount === 1 ? 'ACTIVE ALERT' : 'ACTIVE ALERTS'}
          </span>
        </div>
        <p className="muted-sm">
          Operational disruptions, ordinary delay warnings, and data freshness checks are kept separate so you can tell a cancelled train apart from a tight transfer.
        </p>
      </div>

      {winterWatch ? (
        <div className="alert-banner tone-caution">
          <div className="alert-icon" aria-hidden="true">~</div>
          <div>
            <strong>Seasonal corridor note: Winter fog watch (sample)</strong>
            <p>
              North Indian winter fog can cause sudden late-running on this corridor. Verify official railway updates before heading to the platform.
            </p>
          </div>
        </div>
      ) : null}

      <AlertSectionCard
        title="1. Operational disruptions"
        badge={disruptions.length > 0 ? `${disruptions.length} DISRUPTED` : 'NONE REPORTED'}
        badgeTone={disruptions.length > 0 ? 'danger' : 'calm'}
        emptyText="Neither train is marked cancelled, diverted, or short-terminated."
        alerts={disruptions}
      />

      <AlertSectionCard
        title="2. Ordinary delay & buffer warnings"
        badge={
          delayWarnings.length > 0
            ? assessment.hasDisruption
              ? 'SUSPENDED'
              : `${delayWarnings.length} WARNING`
            : 'BUFFER OK'
        }
        badgeTone={
          delayWarnings.length > 0
            ? delayWarnings[0].severity
            : 'calm'
        }
        emptyText={
          assessment.hasDisruption
            ? 'Delay buffer warnings are suspended while a service disruption is active.'
            : `Usable buffer is ${formatMinutesLabel(assessment.remainingBufferMinutes)} (transfer time ${formatMinutesLabel(assessment.transferEstimate.totalMinutes)} est.). Still confirm platforms on arrival.`
        }
        alerts={delayWarnings}
      />

      <AlertSectionCard
        title="3. Stale & unknown train information"
        badge={dataWarnings.length > 0 ? `${dataWarnings.length} DATA WARNING` : 'DATA FRESH'}
        badgeTone={dataWarnings.length > 0 ? 'caution' : 'calm'}
        emptyText={`Both train statuses are known and the update age is within the ${assessment.metadata.maxAgeMinutes}-minute freshness limit.`}
        alerts={dataWarnings}
      />

      <section className="card">
        <div className="card-top-row">
          <div>
            <span className="eyebrow-muted">SOURCE &amp; UPDATE FRESHNESS</span>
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
            <span>Historical records</span>
            <strong>0 observations · No probability percentage shown</strong>
          </div>
        </div>
      </section>

      <div className="action-row">
        <button type="button" className="btn-primary btn-inline" onClick={onOpenMonitor}>
          Open journey monitor
        </button>
        <button type="button" className="btn-secondary" onClick={onOpenAlternatives}>
          Compare safer alternatives
        </button>
        <button type="button" className="btn-secondary" onClick={onBackToPlanner}>
          Back to connection planner
        </button>
      </div>
    </div>
  );
}
