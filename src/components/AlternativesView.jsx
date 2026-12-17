import { useState } from 'react';
import { formatIstDate, formatMinutesLabel } from '../utils/ist-time.mjs';

export function AlternativesView({
  assessment,
  form,
  alternatives,
  destinationName,
  onAddCustomAlternative,
  onBackToPlanner,
}) {
  const [customTrain, setCustomTrain] = useState('');
  const [customTime, setCustomTime] = useState('13:15');
  const [customNextDay, setCustomNextDay] = useState(false);
  const [customError, setCustomError] = useState('');

  const currentConnectionRow = {
    id: 'current-selection',
    train: form.onwardTrain || 'Your selected onward train',
    departureTimeLabel: assessment.estimatedDepartureTimeLabel,
    destinationArrivalTimeLabel: null,
    usableBufferMinutes: assessment.remainingBufferMinutes,
    tone: assessment.tone,
    badgeLabel: assessment.badgeLabel,
    isCurrent: true,
    isSample: false,
  };

  const rows = [currentConnectionRow, ...alternatives];

  function handleAdd(event) {
    event.preventDefault();
    if (!customTime) {
      setCustomError('Enter a scheduled departure time in IST.');
      return;
    }
    try {
      onAddCustomAlternative({
        train: customTrain.trim() || 'Custom later train',
        departureTime: customTime,
        nextDay: customNextDay,
      });
      setCustomTrain('');
      setCustomError('');
    } catch (err) {
      setCustomError(err.message || 'Could not add alternative.');
    }
  }

  return (
    <div className="view-stack">
      <div className="page-head">
        <span className="eyebrow-sm">CONNECTION OPTIONS</span>
        <h1>Safer alternatives</h1>
        <p className="muted-sm">
          Compare later departures from {assessment.changeStation}
          {destinationName ? ` toward ${destinationName}` : ''} on {formatIstDate(assessment.scheduledArrivalIso)} (IST).
        </p>
      </div>

      <div className={`alert-banner tone-${assessment.tone}`}>
        <div className="alert-icon" aria-hidden="true">!</div>
        <div>
          <strong>
            {assessment.hasDisruption
              ? 'Your current connection has a reported service disruption'
              : `Your current connection has ${formatMinutesLabel(assessment.remainingBufferMinutes)} of usable buffer`}
          </strong>
          <p>
            {form.onwardTrain || 'Onward train'} · {assessment.estimatedDepartureTimeLabel} IST · {assessment.badgeLabel}
          </p>
        </div>
      </div>

      <section className="card">
        <div className="card-top-row">
          <div>
            <h2>Compare onward trains</h2>
            <p className="muted-sm">
              Pre-filled options below are illustrative sample trains (no live seat availability or platform numbers).
            </p>
          </div>
          <span className="pill pill-cyan">SORTED BY DEPARTURE</span>
        </div>

        <div className="alt-table-wrap">
          <table className="alt-table">
            <thead>
              <tr>
                <th>Onward service</th>
                <th>Departs (IST)</th>
                <th>Dest. arrival (est.)</th>
                <th>Usable buffer</th>
                <th>Assessment</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className={row.isCurrent ? 'is-current-row' : ''}>
                  <td>
                    <div className="alt-service-cell">
                      <strong>{row.train}</strong>
                      <span className="row-tag">
                        {row.isCurrent ? 'CURRENT PLAN' : row.isSample ? 'SAMPLE OPTION' : 'YOUR ENTRY'}
                      </span>
                    </div>
                  </td>
                  <td className="tabular">{row.departureTimeLabel}</td>
                  <td className="tabular">{row.destinationArrivalTimeLabel || '—'}</td>
                  <td className={`tabular text-${row.tone}`}>
                    <strong>{row.isDisrupted ? 'Disrupted' : formatMinutesLabel(row.usableBufferMinutes)}</strong>
                  </td>
                  <td>
                    <span className={`status-badge tone-${row.tone}`}>{row.badgeLabel}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="alt-mobile-list">
          {rows.map((row) => (
            <div key={row.id} className="alt-mobile-card">
              <div className="alt-mobile-top">
                <strong>{row.train}</strong>
                <span className="row-tag">
                  {row.isCurrent ? 'CURRENT' : row.isSample ? 'SAMPLE' : 'CUSTOM'}
                </span>
              </div>
              <div className="alt-mobile-meta">
                <span>Departs {row.departureTimeLabel} IST</span>
                {row.destinationArrivalTimeLabel ? <span>Arrives {row.destinationArrivalTimeLabel} IST</span> : null}
              </div>
              <div className="alt-mobile-bottom">
                <strong className={`text-${row.tone}`}>
                  {row.isDisrupted ? 'Disrupted' : `${formatMinutesLabel(row.usableBufferMinutes)} usable buffer`}
                </strong>
                <span className={`status-badge tone-${row.tone}`}>{row.badgeLabel}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h3>Test another onward train time</h3>
            <p className="muted-sm">Add a candidate departure in IST to see how much buffer it gives you.</p>
          </div>
        </div>
        <form className="custom-alt-form" onSubmit={handleAdd}>
          <label className="field">
            <span className="field-label">Train number or name</span>
            <input
              type="text"
              value={customTrain}
              onChange={(e) => setCustomTrain(e.target.value)}
              placeholder="e.g. 12309 · Rajdhani Express"
            />
          </label>
          <label className="field">
            <span className="field-label">Scheduled departure (IST)</span>
            <input
              type="time"
              value={customTime}
              onChange={(e) => setCustomTime(e.target.value)}
            />
          </label>
          <label className="checkbox-pill custom-alt-check">
            <input
              type="checkbox"
              checked={customNextDay}
              onChange={(e) => setCustomNextDay(e.target.checked)}
            />
            <span>Next day</span>
          </label>
          <button type="submit" className="btn-primary btn-inline">
            Add option
          </button>
        </form>
        {customError ? <p className="form-error" role="alert">{customError}</p> : null}
      </section>

      <section className="card math-info-card">
        <strong>How usable buffer is calculated</strong>
        <p className="muted-sm">
          Onward departure − estimated arrival at {assessment.changeStation} ({assessment.estimatedArrivalTimeLabel} IST) − {formatMinutesLabel(assessment.transferEstimate.totalMinutes)} estimated transfer allowance.
        </p>
        <p className="muted-sm">
          Transfer allowance is an estimate, not a verified railway fact. Always verify departures and reservations on official Indian Railways channels.
        </p>
      </section>

      <div>
        <button type="button" className="btn-secondary" onClick={onBackToPlanner}>
          ← Back to connection planner
        </button>
      </div>
    </div>
  );
}
