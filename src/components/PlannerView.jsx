import { SERVICE_STATUS_OPTIONS } from '../domain/connection-adapter.mjs';
import {
  STATION_TIERS,
  TRANSFER_ADJUSTMENT_OPTIONS,
} from '../domain/transfer-estimator.mjs';
import { formatIstDate, formatMinutesLabel } from '../utils/ist-time.mjs';

function StatusBadge({ tone, label }) {
  return <span className={`status-badge tone-${tone}`}>{label}</span>;
}

function WarningBanner({ warning }) {
  return (
    <div className={`alert-banner tone-${warning.severity}`} role="status">
      <div className="alert-icon" aria-hidden="true">!</div>
      <div>
        <strong>{warning.title}</strong>
        <p>{warning.detail}</p>
      </div>
    </div>
  );
}

function HeroBanner({ stationName, stationCode }) {
  const callout = stationCode
    ? `${stationCode} / ${stationName.toUpperCase()}`
    : stationName.toUpperCase();

  return (
    <section className="hero-card" aria-label="Overview">
      <div className="hero-copy">
        <div className="eyebrow">
          <span className="eyebrow-pulse" aria-hidden="true" />
          PASSENGER CONNECTION ASSISTANT · IST
        </div>
        <h1>Stay ahead of every connection.</h1>
        <p>
          See how much real transfer time you have between trains, adjust for your walk at the station, and check safer later options.
        </p>
      </div>

      <div className="hero-art" aria-hidden="true">
        <svg viewBox="0 0 420 175" fill="none">
          <path d="M-20 35C75 20 140 65 230 48C310 33 360 15 435 28" stroke="rgba(116,226,240,0.09)" />
          <path d="M-20 62C80 48 150 90 240 72C320 56 370 38 435 52" stroke="rgba(116,226,240,0.08)" />
          <path d="M-20 90C90 74 160 116 250 96C330 78 380 62 435 76" stroke="rgba(116,226,240,0.08)" />
          <path d="M-20 118C95 102 170 140 260 118C335 100 385 88 435 102" stroke="rgba(116,226,240,0.07)" />
          <path
            d="M25 152C115 148 155 112 205 74C240 48 272 60 315 86C355 110 390 88 418 46"
            stroke="#59d4e6"
            strokeWidth="2.2"
            strokeDasharray="4 4"
          />
          <circle cx="145" cy="118" r="4" fill="#0d1621" stroke="#74e2f0" strokeWidth="2" />
          <circle cx="242" cy="56" r="24" stroke="rgba(116,226,240,0.22)" />
          <circle cx="242" cy="56" r="13" stroke="rgba(116,226,240,0.38)" />
          <circle cx="242" cy="56" r="4.5" fill="#74e2f0" />
          <circle cx="332" cy="92" r="4" fill="#0d1621" stroke="#74e2f0" strokeWidth="2" />
        </svg>
        <span className="hero-station-pill">{callout}</span>
      </div>
    </section>
  );
}

export function PlannerView({
  scenarios,
  activeScenarioId,
  isCustomEdited,
  onSelectScenario,
  form,
  onFieldChange,
  onAdjustTransferMinutes,
  onSubmit,
  formError,
  assessment,
  alternatives,
  onOpenAlternatives,
  onOpenMonitor,
  onOpenAlerts,
  activeScenario,
}) {
  const isCustomTier = form.stationTier === 'CUSTOM';
  const transferMinutes = assessment.transferEstimate.totalMinutes;
  const remaining = assessment.remainingBufferMinutes;

  const gaugeSegments = [
    {
      key: 'tight',
      label: 'Tight (<15m)',
      active: assessment.hasDisruption || remaining < 15,
      tone: 'danger',
    },
    {
      key: 'moderate',
      label: 'Watch (15–29m)',
      active: !assessment.hasDisruption && remaining >= 15 && remaining < 30,
      tone: 'caution',
    },
    {
      key: 'comfortable',
      label: 'Comfortable (30m+)',
      active: !assessment.hasDisruption && remaining >= 30,
      tone: 'calm',
    },
  ];

  const firstLaterAlternative = alternatives.find((alt) => !alt.isDisrupted && alt.usableBufferMinutes >= 30)
    || alternatives[0]
    || null;

  return (
    <div className="view-stack">
      <HeroBanner
        stationName={form.changeStation || 'Transfer Station'}
        stationCode={activeScenario?.stationCode || 'IST'}
      />

      <section className="card scenario-strip" aria-label="Demo scenarios">
        <div className="scenario-strip-header">
          <div>
            <span className="eyebrow-sm">TRY A SAMPLE SCENARIO · NOT LIVE DATA</span>
            <p className="muted-sm">
              Load an illustrative journey or edit any field below for your own two trains.
            </p>
          </div>
          {isCustomEdited ? (
            <span className="pill pill-cyan">CUSTOM EDITS ACTIVE</span>
          ) : (
            <span className="pill pill-demo">DEMO SCENARIO ACTIVE</span>
          )}
        </div>
        <div className="scenario-pills">
          {scenarios.map((scenario) => {
            const selected = !isCustomEdited && scenario.id === activeScenarioId;
            return (
              <button
                key={scenario.id}
                type="button"
                className={`scenario-pill${selected ? ' is-selected' : ''}`}
                onClick={() => onSelectScenario(scenario.id)}
              >
                <span className="scenario-pill-title">{scenario.label}</span>
                <span className="scenario-pill-sub">{scenario.summary}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="card planner-card" aria-labelledby="planner-title">
        <div className="card-header">
          <div>
            <h2 id="planner-title">Plan your connection</h2>
            <p className="muted-sm">
              All times are evaluated in Indian Standard Time (IST, +05:30).
            </p>
          </div>
          <span className="tag-badge">TWO-TRAIN JOURNEY</span>
        </div>

        <form onSubmit={onSubmit} noValidate>
          <div className="form-grid two-col">
            <label className="field">
              <span className="field-label">Incoming train (sample or yours)</span>
              <input
                type="text"
                value={form.incomingTrain}
                onChange={(e) => onFieldChange('incomingTrain', e.target.value)}
                placeholder="e.g. 12301 · Howrah Rajdhani"
              />
            </label>
            <label className="field">
              <span className="field-label">Onward train (sample or yours)</span>
              <input
                type="text"
                value={form.onwardTrain}
                onChange={(e) => onFieldChange('onwardTrain', e.target.value)}
                placeholder="e.g. 12003 · Lucknow Shatabdi"
              />
            </label>
          </div>

          <div className="form-grid four-col">
            <label className="field">
              <span className="field-label">Changing station</span>
              <input
                type="text"
                value={form.changeStation}
                onChange={(e) => onFieldChange('changeStation', e.target.value)}
                placeholder="e.g. Kanpur Central"
              />
            </label>
            <label className="field">
              <span className="field-label">Arrival date (IST)</span>
              <input
                type="date"
                value={form.travelDate}
                onChange={(e) => onFieldChange('travelDate', e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field-label">Scheduled arrival (IST)</span>
              <input
                type="time"
                value={form.scheduledArrivalTime}
                onChange={(e) => onFieldChange('scheduledArrivalTime', e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field-label">Scheduled departure (IST)</span>
              <input
                type="time"
                value={form.scheduledDepartureTime}
                onChange={(e) => onFieldChange('scheduledDepartureTime', e.target.value)}
              />
            </label>
          </div>

          <div className="inline-toggle-row">
            <label className="checkbox-pill">
              <input
                type="checkbox"
                checked={form.overnightDeparture}
                onChange={(e) => onFieldChange('overnightDeparture', e.target.checked)}
              />
              <span>Onward train departs the next day (overnight transfer)</span>
            </label>
          </div>

          <div className="subpanel">
            <div className="subpanel-head">
              <div>
                <span className="eyebrow-sm">STATION TRANSFER ESTIMATE</span>
                <h3>Adjust how long you need to change trains</h3>
              </div>
              <div className="transfer-total-chip">
                <strong>{formatMinutesLabel(transferMinutes)}</strong>
                <span>Estimate only</span>
              </div>
            </div>

            <div className="form-grid two-col">
              <label className="field">
                <span className="field-label">Station size tier (estimate)</span>
                <select
                  value={form.stationTier}
                  onChange={(e) => onFieldChange('stationTier', e.target.value)}
                >
                  {Object.values(STATION_TIERS).map((tier) => (
                    <option key={tier.id} value={tier.id}>
                      {tier.shortLabel}
                    </option>
                  ))}
                </select>
                <span className="field-hint">
                  {STATION_TIERS[form.stationTier]?.description}
                </span>
              </label>

              {isCustomTier ? (
                <label className="field">
                  <span className="field-label">Your transfer time estimate (min)</span>
                  <div className="stepper-row">
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => onAdjustTransferMinutes(-5)}
                      aria-label="Decrease transfer time by 5 minutes"
                    >
                      −5
                    </button>
                    <input
                      type="number"
                      min="0"
                      max="240"
                      value={form.customMinutes}
                      onChange={(e) => onFieldChange('customMinutes', e.target.value)}
                    />
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => onAdjustTransferMinutes(5)}
                      aria-label="Increase transfer time by 5 minutes"
                    >
                      +5
                    </button>
                  </div>
                </label>
              ) : (
                <label className="field">
                  <span className="field-label">Extra personal adjustment (min)</span>
                  <div className="stepper-row">
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => onAdjustTransferMinutes(-5)}
                      aria-label="Subtract 5 minutes from transfer estimate"
                    >
                      −5
                    </button>
                    <input
                      type="number"
                      min="-10"
                      max="180"
                      value={form.extraMinutes}
                      onChange={(e) => onFieldChange('extraMinutes', e.target.value)}
                    />
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => onAdjustTransferMinutes(5)}
                      aria-label="Add 5 minutes to transfer estimate"
                    >
                      +5
                    </button>
                  </div>
                  <span className="field-hint">Fine-tune your estimated walk &amp; buffer time.</span>
                </label>
              )}
            </div>

            {!isCustomTier ? (
              <div className="adjustment-grid">
                {TRANSFER_ADJUSTMENT_OPTIONS.map((option) => (
                  <label key={option.key} className="checkbox-card">
                    <input
                      type="checkbox"
                      checked={Boolean(form[option.key])}
                      onChange={(e) => onFieldChange(option.key, e.target.checked)}
                    />
                    <span>
                      <strong>{option.label}</strong>
                      <small>{option.hint}</small>
                    </span>
                  </label>
                ))}
              </div>
            ) : null}

            <p className="estimate-disclaimer">
              <strong>Estimate notice:</strong> {assessment.transferEstimate.disclaimer}
            </p>
          </div>

          <div className="subpanel">
            <div className="subpanel-head">
              <div>
                <span className="eyebrow-sm">CURRENT TRAIN UPDATES · SAMPLE / EDITABLE</span>
                <h3>Delays, running status &amp; update freshness</h3>
              </div>
            </div>

            <div className="form-grid four-col">
              <label className="field">
                <span className="field-label">Incoming delay (min)</span>
                <input
                  type="number"
                  min="-720"
                  max="720"
                  value={form.incomingDelay}
                  onChange={(e) => onFieldChange('incomingDelay', e.target.value)}
                />
                <span className="field-hint">Positive = late, negative = early</span>
              </label>

              <label className="field">
                <span className="field-label">Onward delay (min)</span>
                <input
                  type="number"
                  min="-720"
                  max="720"
                  value={form.connectingDelay}
                  onChange={(e) => onFieldChange('connectingDelay', e.target.value)}
                />
                <span className="field-hint">Never assume train will wait</span>
              </label>

              <label className="field">
                <span className="field-label">Incoming train status</span>
                <select
                  value={form.incomingStatus}
                  onChange={(e) => onFieldChange('incomingStatus', e.target.value)}
                >
                  {SERVICE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span className="field-label">Onward train status</span>
                <select
                  value={form.connectingStatus}
                  onChange={(e) => onFieldChange('connectingStatus', e.target.value)}
                >
                  {SERVICE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="freshness-control-row">
              <label className="field freshness-age-field">
                <span className="field-label">Last update age (min ago)</span>
                <input
                  type="number"
                  min="-60"
                  max="1440"
                  value={form.updateAgeMinutes}
                  onChange={(e) => onFieldChange('updateAgeMinutes', e.target.value)}
                />
              </label>
              <div className="freshness-presets" role="group" aria-label="Test update freshness">
                <button
                  type="button"
                  className="btn-ghost-sm"
                  onClick={() => onFieldChange('updateAgeMinutes', '3')}
                >
                  3 min ago (Fresh)
                </button>
                <button
                  type="button"
                  className="btn-ghost-sm"
                  onClick={() => onFieldChange('updateAgeMinutes', '25')}
                >
                  25 min ago (Stale)
                </button>
                <button
                  type="button"
                  className="btn-ghost-sm"
                  onClick={() => onFieldChange('updateAgeMinutes', '')}
                >
                  Missing timestamp
                </button>
              </div>
            </div>
          </div>

          {formError ? (
            <p className="form-error" role="alert">
              {formError}
            </p>
          ) : null}

          <div className="submit-row">
            <button type="submit" className="btn-primary">
              Check connection <span aria-hidden="true">→</span>
            </button>
          </div>
        </form>
      </section>

      <section className="analysis-section" aria-live="polite" aria-labelledby="analysis-heading">
        <div className="analysis-header">
          <div>
            <span className="eyebrow-sm">CONNECTION ANALYSIS</span>
            <h2 id="analysis-heading">
              Your transfer at {assessment.changeStation}
            </h2>
          </div>
          <span className="timestamp-meta">
            {formatIstDate(assessment.scheduledArrivalIso)} · Updated {assessment.freshness.lastUpdatedIstLabel}
          </span>
        </div>

        {assessment.warnings.length > 0 ? (
          <div className="warnings-stack">
            {assessment.warnings.map((warning) => (
              <WarningBanner key={warning.id} warning={warning} />
            ))}
          </div>
        ) : null}

        <div className="analysis-grid">
          <article className={`card kpi-card tone-${assessment.tone}`}>
            <div className="card-top-row">
              <span className="eyebrow-muted">USABLE CONNECTION TIME</span>
              <StatusBadge tone={assessment.tone} label={assessment.badgeLabel} />
            </div>

            <div className="kpi-value-row">
              {assessment.hasDisruption ? (
                <span className="kpi-disrupted">Disrupted</span>
              ) : (
                <>
                  <span className="kpi-number">{Math.round(remaining)}</span>
                  <span className="kpi-unit">min</span>
                </>
              )}
            </div>

            <p className="kpi-headline">{assessment.headline}</p>
            <p className="kpi-copy">{assessment.summary}</p>

            <div className="risk-gauge" aria-label="Buffer comfort indicator">
              {gaugeSegments.map((seg) => (
                <div
                  key={seg.key}
                  className={`gauge-segment tone-${seg.tone}${seg.active ? ' is-active' : ''}`}
                >
                  <span className="gauge-bar" />
                  <span className="gauge-label">{seg.label}</span>
                </div>
              ))}
            </div>

            <div className="advice-box">
              <strong>What should I do?</strong>
              <p>{assessment.actionAdvice}</p>
            </div>
          </article>

          <article className="card timeline-card">
            <div className="card-top-row">
              <h3>Transfer timeline</h3>
              <span className="pill pill-cyan">
                {activeScenario?.stationCode || 'IST'} · NO PLATFORM ASSUMED
              </span>
            </div>

            <div className="timeline-rows">
              <div className="timeline-row">
                <div className={`timeline-tile tone-${assessment.incomingService.outcome === 'DISRUPTED' ? 'danger' : assessment.incomingDelayMinutes > 0 ? 'danger' : 'calm'}`}>
                  <span aria-hidden="true">IN</span>
                </div>
                <div className="timeline-main">
                  <strong>Estimated arrival</strong>
                  <small>{form.incomingTrain || 'Incoming train'} · Sched. {assessment.scheduledArrivalTimeLabel} IST</small>
                </div>
                <div className="timeline-right">
                  <strong>{assessment.estimatedArrivalTimeLabel}</strong>
                  <span className={assessment.incomingDelayMinutes > 0 ? 'text-danger' : 'text-calm'}>
                    {assessment.incomingDelayMinutes === 0
                      ? 'On schedule'
                      : assessment.incomingDelayMinutes > 0
                        ? `${Math.round(assessment.incomingDelayMinutes)} min late`
                        : `${Math.abs(Math.round(assessment.incomingDelayMinutes))} min early`}
                  </span>
                </div>
              </div>

              <div className="timeline-row">
                <div className="timeline-tile tone-caution">
                  <span aria-hidden="true">TR</span>
                </div>
                <div className="timeline-main">
                  <strong>Transfer allowance (estimate)</strong>
                  <small>{assessment.transferEstimate.tierLabel} · Not a verified platform walk time</small>
                </div>
                <div className="timeline-right">
                  <strong>{formatMinutesLabel(transferMinutes)}</strong>
                  <span className="text-caution">Estimated</span>
                </div>
              </div>

              <div className="timeline-row">
                <div className={`timeline-tile tone-${assessment.connectingService.outcome === 'DISRUPTED' ? 'danger' : 'calm'}`}>
                  <span aria-hidden="true">ON</span>
                </div>
                <div className="timeline-main">
                  <strong>Estimated onward departure</strong>
                  <small>{form.onwardTrain || 'Onward train'} · Sched. {assessment.scheduledDepartureTimeLabel} IST</small>
                </div>
                <div className="timeline-right">
                  <strong>{assessment.estimatedDepartureTimeLabel}</strong>
                  <span className={assessment.connectingDelayMinutes > 0 ? 'text-caution' : 'text-calm'}>
                    {assessment.connectingService.outcome === 'DISRUPTED'
                      ? assessment.connectingStatus.replaceAll('_', ' ')
                      : assessment.connectingDelayMinutes === 0
                        ? 'Scheduled'
                        : `${Math.round(assessment.connectingDelayMinutes)} min late`}
                  </span>
                </div>
              </div>
            </div>

            <div className="math-box">
              <strong>How this buffer is worked out</strong>
              <div className="math-equation">
                <span>{formatMinutesLabel(assessment.estimatedTransferWindowMinutes)} between trains</span>
                <b>−</b>
                <span>{formatMinutesLabel(transferMinutes)} transfer (est.)</span>
                <b>=</b>
                <span className={`text-${assessment.tone}`}>
                  {formatMinutesLabel(remaining)} usable buffer
                </span>
              </div>
              <p className="math-honesty">
                {assessment.probabilitySummary.explanation}
              </p>
            </div>
          </article>
        </div>

        <div className="bottom-cards-grid">
          <article className="card preview-card">
            <div className="card-top-row">
              <div>
                <h3>Safer alternatives</h3>
                <p className="muted-sm">
                  Illustrative later departures from {assessment.changeStation}
                </p>
              </div>
              <span className="status-badge tone-calm">SAMPLE OPTIONS</span>
            </div>

            {firstLaterAlternative ? (
              <div className="alt-preview-row">
                <div>
                  <strong>
                    {firstLaterAlternative.departureTimeLabel} · {firstLaterAlternative.train}
                  </strong>
                  <small>
                    {assessment.changeStation} → {activeScenario?.destinationName || 'Onward destination'}
                  </small>
                </div>
                <span className={`status-badge tone-${firstLaterAlternative.tone}`}>
                  {formatMinutesLabel(firstLaterAlternative.usableBufferMinutes)} buffer
                </span>
              </div>
            ) : (
              <p className="muted-sm">Compare or add custom later departures.</p>
            )}

            <button type="button" className="btn-secondary" onClick={onOpenAlternatives}>
              Compare alternatives <span aria-hidden="true">→</span>
            </button>
          </article>

          <article className="card preview-card">
            <div className="card-top-row">
              <div>
                <h3>Monitor &amp; risk alerts</h3>
                <p className="muted-sm">
                  {assessment.metadata.dataSource}
                </p>
              </div>
              <span className={`status-badge tone-${assessment.categorizedAlerts.totalCount > 0 ? 'caution' : 'calm'}`}>
                {assessment.categorizedAlerts.totalCount} {assessment.categorizedAlerts.totalCount === 1 ? 'ALERT' : 'ALERTS'}
              </span>
            </div>

            <div className="meta-mini-grid">
              <div>
                <span>Last update</span>
                <strong>{assessment.freshness.lastUpdatedIstLabel}</strong>
              </div>
              <div>
                <span>Historical records</span>
                <strong>0 (Not validated)</strong>
              </div>
            </div>

            <div className="preview-actions-row">
              <button type="button" className="btn-secondary" onClick={onOpenMonitor}>
                Open journey monitor <span aria-hidden="true">→</span>
              </button>
              <button type="button" className="btn-ghost-sm" onClick={onOpenAlerts}>
                View risk alerts
              </button>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
