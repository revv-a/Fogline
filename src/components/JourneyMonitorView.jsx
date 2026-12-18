import { formatIstDate, formatMinutesLabel } from '../utils/ist-time.mjs';

function BufferChart({ points }) {
  if (!points || points.length < 2) {
    return (
      <p className="muted-sm">
        Trigger a simulated monitoring event above to see how your usable buffer changes across updates.
      </p>
    );
  }

  const width = 460;
  const height = 148;
  const padX = 18;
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
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="buffer-chart"
        role="img"
        aria-label="Simulated usable transfer buffer over time"
      >
        <defs>
          <linearGradient id="foglineMonitorArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(108, 229, 243, 0.25)" />
            <stop offset="100%" stopColor="rgba(108, 229, 243, 0.0)" />
          </linearGradient>
        </defs>
        <line x1={padX} y1={padY} x2={width - padX} y2={padY} stroke="rgba(148,180,210,0.08)" />
        <line x1={padX} y1={height / 2} x2={width - padX} y2={height / 2} stroke="rgba(148,180,210,0.08)" />
        <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="rgba(148,180,210,0.12)" />
        <path d={areaPath} fill="url(#foglineMonitorArea)" />
        <path d={linePath} fill="none" stroke="#6ce5f3" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        {coords.map((c, idx) => (
          <circle
            key={`${c.timeLabel}-${idx}`}
            cx={c.x}
            cy={c.y}
            r={idx === coords.length - 1 ? 5 : 3}
            fill={
              c.tone === 'danger'
                ? '#eb7a7a'
                : c.tone === 'caution'
                  ? '#e0a854'
                  : '#55c995'
            }
            stroke="#0d1621"
            strokeWidth="1.8"
          />
        ))}
        <circle cx={lastPoint.x} cy={lastPoint.y} r="8" fill="none" stroke="rgba(108, 229, 243, 0.28)" />
      </svg>
      <div className="chart-axis">
        <span>{coords[0].timeLabel}</span>
        <span>{lastPoint.timeLabel}</span>
      </div>
    </div>
  );
}

export function JourneyMonitorView({
  assessment,
  form,
  monitorHistory,
  simulatedEvents,
  hasSimulatedEdits,
  onTriggerSimulatedEvent,
  onResetSimulation,
  onOpenAlternatives,
  onOpenAlerts,
  onBackToPlanner,
}) {
  const reversedHistory = [...monitorHistory].reverse();
  const remaining = assessment.remainingBufferMinutes;

  const isLost = !assessment.hasDisruption && remaining < 0;
  const isTight = !assessment.hasDisruption && remaining >= 0 && remaining < 15;

  return (
    <div className="view-stack">
      <div className="page-head">
        <div className="page-head-row">
          <div>
            <span className="eyebrow-sm">JOURNEY MONITORING · SIMULATED</span>
            <h1>Journey monitor</h1>
          </div>
          <span className="pill pill-demo">SIMULATED EVENTS · NOT LIVE</span>
        </div>
        <p className="muted-sm">
          Follow your selected transfer in IST and manually trigger simulated delay or status updates to see how your buffer changes.
        </p>
      </div>

      <section className="card monitor-summary-card" aria-labelledby="tracked-journey-heading">
        <div className="card-top-row">
          <div>
            <span className="eyebrow-muted">SELECTED JOURNEY</span>
            <h2 id="tracked-journey-heading">
              {form.incomingTrain || 'Incoming train'} → {assessment.changeStation} → {form.onwardTrain || 'Onward train'}
            </h2>
          </div>
          <span className={`status-badge tone-${assessment.tone}`}>{assessment.badgeLabel}</span>
        </div>

        <div className="monitor-kpi-grid">
          <div className="monitor-kpi-cell">
            <span>Incoming arrival (IST)</span>
            <strong className="tabular">{assessment.estimatedArrivalTimeLabel}</strong>
            <small>
              Scheduled {assessment.scheduledArrivalTimeLabel} IST ·{' '}
              {assessment.incomingDelayMinutes === 0
                ? 'On schedule'
                : assessment.incomingDelayMinutes > 0
                  ? `+${Math.round(assessment.incomingDelayMinutes)} min late`
                  : `${Math.abs(Math.round(assessment.incomingDelayMinutes))} min early`}
            </small>
            <span className="mini-status-line">Status: {form.incomingStatus.replaceAll('_', ' ')}</span>
          </div>

          <div className="monitor-kpi-cell">
            <span>Onward departure (IST)</span>
            <strong className="tabular">{assessment.estimatedDepartureTimeLabel}</strong>
            <small>
              Scheduled {assessment.scheduledDepartureTimeLabel} IST ·{' '}
              {assessment.connectingDelayMinutes === 0
                ? 'On schedule'
                : assessment.connectingDelayMinutes > 0
                  ? `+${Math.round(assessment.connectingDelayMinutes)} min late`
                  : `${Math.abs(Math.round(assessment.connectingDelayMinutes))} min early`}
            </small>
            <span className="mini-status-line">Status: {form.connectingStatus.replaceAll('_', ' ')}</span>
          </div>

          <div className="monitor-kpi-cell">
            <span>Transfer allowance (est.)</span>
            <strong className="tabular">{formatMinutesLabel(assessment.transferEstimate.totalMinutes)}</strong>
            <small>{assessment.transferEstimate.tierLabel}</small>
            <span className="mini-status-line">Planning estimate · No platform assumed</span>
          </div>

          <div className="monitor-kpi-cell">
            <span>Remaining usable buffer</span>
            <strong className={`tabular text-${assessment.tone}`}>
              {assessment.hasDisruption ? 'Disrupted' : formatMinutesLabel(remaining)}
            </strong>
            <small>
              {assessment.hasDisruption
                ? 'Ordinary delay buffer does not apply'
                : `${formatMinutesLabel(assessment.estimatedTransferWindowMinutes)} between trains − ${formatMinutesLabel(assessment.transferEstimate.totalMinutes)}`}
            </small>
            <span className="mini-status-line">Updated: {assessment.freshness.lastUpdatedIstLabel}</span>
          </div>
        </div>
      </section>

      {assessment.hasDisruption ? (
        <div className="alert-banner tone-danger" role="alert">
          <div className="alert-icon" aria-hidden="true">!</div>
          <div className="banner-with-action">
            <div>
              <strong>Service disruption reported — do not rely on this connection</strong>
              <p>{assessment.summary} {assessment.actionAdvice}</p>
            </div>
            <button type="button" className="btn-secondary" onClick={onOpenAlerts}>
              Inspect Risk Alerts
            </button>
          </div>
        </div>
      ) : null}

      {isLost ? (
        <div className="alert-banner tone-danger" role="alert">
          <div className="alert-icon" aria-hidden="true">!</div>
          <div className="banner-with-action">
            <div>
              <strong>Connection effectively lost on current estimates</strong>
              <p>
                You are {formatMinutesLabel(Math.abs(remaining))} short after allowing {formatMinutesLabel(assessment.transferEstimate.totalMinutes)} (est.) to change trains. Do not assume the onward train will hold.
              </p>
            </div>
            <button type="button" className="btn-secondary" onClick={onOpenAlternatives}>
              Compare alternatives
            </button>
          </div>
        </div>
      ) : null}

      {isTight ? (
        <div className="alert-banner tone-caution" role="status">
          <div className="alert-icon" aria-hidden="true">!</div>
          <div className="banner-with-action">
            <div>
              <strong>Connection is tight ({formatMinutesLabel(remaining)} buffer)</strong>
              <p>
                A small additional delay or distant platform change could consume your remaining margin. Keep a later onward option ready.
              </p>
            </div>
            <button type="button" className="btn-secondary" onClick={onOpenAlternatives}>
              Compare alternatives
            </button>
          </div>
        </div>
      ) : null}

      {(assessment.hasUnknownStatus || assessment.freshness.isStale || assessment.freshness.isFutureDated) ? (
        <div className="alert-banner tone-caution" role="status">
          <div className="alert-icon" aria-hidden="true">!</div>
          <div className="banner-with-action">
            <div>
              <strong>Data freshness or status warning active</strong>
              <p>
                Check the Risk Alerts screen for unknown train statuses or stale update details before deciding at the station.
              </p>
            </div>
            <button type="button" className="btn-secondary" onClick={onOpenAlerts}>
              View Risk Alerts
            </button>
          </div>
        </div>
      ) : null}

      <section className="card" aria-labelledby="sim-controls-heading">
        <div className="card-top-row">
          <div>
            <span className="eyebrow-sm">SIMULATED MONITORING CONTROLS</span>
            <h2 id="sim-controls-heading">Trigger a simulated event</h2>
            <p className="muted-sm">
              Manual, deterministic test events only — these never connect to live Indian Railways feeds.
            </p>
          </div>
          <span className="status-badge tone-caution">SIMULATED · NOT LIVE</span>
        </div>

        <div className="sim-buttons-grid">
          {simulatedEvents.map((event) => (
            <button
              key={event.id}
              type="button"
              className="sim-event-btn"
              onClick={() => onTriggerSimulatedEvent(event)}
            >
              <strong>{event.label}</strong>
              <span>{event.description}</span>
            </button>
          ))}
        </div>

        {hasSimulatedEdits ? (
          <div className="sim-reset-row">
            <button type="button" className="btn-ghost-sm" onClick={onResetSimulation}>
              Reset to scenario baseline
            </button>
          </div>
        ) : null}
      </section>

      <div className="analysis-grid">
        <section className="card">
          <div className="card-top-row">
            <div>
              <h3>Usable buffer over time</h3>
              <p className="muted-sm">
                Simulated snapshots showing how delay changes altered your transfer margin.
              </p>
            </div>
            <span className="pill pill-cyan">
              {formatIstDate(assessment.scheduledArrivalIso)} · SIMULATED
            </span>
          </div>
          <BufferChart points={monitorHistory} />
        </section>

        <section className="card">
          <div className="card-top-row">
            <h3>Delay &amp; status history</h3>
            <span className="status-badge tone-caution">SIMULATED LOG</span>
          </div>
          <div className="sample-log-list">
            {reversedHistory.map((entry, index) => (
              <div key={entry.id || `${entry.timeLabel}-${index}`} className="sample-log-row">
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

      <div className="action-row">
        <button type="button" className="btn-primary btn-inline" onClick={onOpenAlternatives}>
          Compare safer alternatives
        </button>
        <button type="button" className="btn-secondary" onClick={onOpenAlerts}>
          Open risk alerts
        </button>
        <button type="button" className="btn-secondary" onClick={onBackToPlanner}>
          Back to connection planner
        </button>
      </div>
    </div>
  );
}
