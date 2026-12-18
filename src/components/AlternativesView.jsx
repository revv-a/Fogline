import { useState } from 'react';
import { SERVICE_STATUS_OPTIONS } from '../domain/connection-adapter.mjs';
import { formatIstDate, formatMinutesLabel } from '../utils/ist-time.mjs';

export function AlternativesView({
  assessment,
  form,
  alternatives,
  destinationName,
  selectedAlternativeId,
  onSelectAlternative,
  onRestoreOriginalOnward,
  onAddCustomAlternative,
  onOpenMonitor,
  onBackToPlanner,
}) {
  const [customTrain, setCustomTrain] = useState('');
  const [customTime, setCustomTime] = useState('13:15');
  const [customDelay, setCustomDelay] = useState('0');
  const [customStatus, setCustomStatus] = useState('SCHEDULED');
  const [customNextDay, setCustomNextDay] = useState(false);
  const [customError, setCustomError] = useState('');

  const currentMatchesAlternative = alternatives.some((alt) => alt.id === selectedAlternativeId);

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

  const rows = currentMatchesAlternative ? alternatives : [currentConnectionRow, ...alternatives];

  function handleAdd(event) {
    event.preventDefault();
    if (!customTime) {
      setCustomError('Enter a scheduled departure time in IST.');
      return;
    }
    const parsedDelay = Number(customDelay || 0);
    if (!Number.isFinite(parsedDelay) || Math.abs(parsedDelay) > 720) {
      setCustomError('Delay must be between -720 and 720 minutes.');
      return;
    }
    try {
      onAddCustomAlternative({
        train: customTrain.trim() || 'Custom later train',
        departureTime: customTime,
        delayMinutes: parsedDelay,
        status: customStatus,
        nextDay: customNextDay,
      });
      setCustomTrain('');
      setCustomDelay('0');
      setCustomStatus('SCHEDULED');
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
          Compare and select later departures from {assessment.changeStation}
          {destinationName ? ` toward ${destinationName}` : ''} on {formatIstDate(assessment.scheduledArrivalIso)} (IST).
        </p>
      </div>

      <div className={`alert-banner tone-${assessment.tone}`}>
        <div className="alert-icon" aria-hidden="true">!</div>
        <div className="banner-with-action">
          <div>
            <strong>
              {assessment.hasDisruption
                ? 'Active onward plan has a reported service disruption'
                : `Active onward plan has ${formatMinutesLabel(assessment.remainingBufferMinutes)} of usable buffer`}
            </strong>
            <p>
              {form.onwardTrain || 'Onward train'} · {assessment.estimatedDepartureTimeLabel} IST · {assessment.badgeLabel}
            </p>
          </div>
          {currentMatchesAlternative ? (
            <button type="button" className="btn-secondary" onClick={onRestoreOriginalOnward}>
              Restore scenario train
            </button>
          ) : null}
        </div>
      </div>

      <section className="card">
        <div className="card-top-row">
          <div>
            <h2>Compare &amp; select onward trains</h2>
            <p className="muted-sm">
              Pre-filled options below are illustrative sample trains (no live seat availability or platform numbers). Select any option to update your planned onward train.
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
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const isSelected = row.isCurrent || row.id === selectedAlternativeId;
                return (
                  <tr key={row.id} className={isSelected ? 'is-current-row' : ''}>
                    <td>
                      <div className="alt-service-cell">
                        <strong>{row.train}</strong>
                        <span className="row-tag">
                          {isSelected ? 'SELECTED' : row.isSample ? 'SAMPLE OPTION' : 'YOUR ENTRY'}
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
                    <td>
                      {isSelected ? (
                        <span className="selected-chip">Active plan</span>
                      ) : (
                        <button
                          type="button"
                          className="btn-ghost-sm"
                          onClick={() => onSelectAlternative(row)}
                        >
                          Select train
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="alt-mobile-list">
          {rows.map((row) => {
            const isSelected = row.isCurrent || row.id === selectedAlternativeId;
            return (
              <div key={row.id} className={`alt-mobile-card${isSelected ? ' is-current-row' : ''}`}>
                <div className="alt-mobile-top">
                  <strong>{row.train}</strong>
                  <span className="row-tag">
                    {isSelected ? 'SELECTED' : row.isSample ? 'SAMPLE' : 'CUSTOM'}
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
                {!isSelected ? (
                  <div className="alt-mobile-actions">
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => onSelectAlternative(row)}
                    >
                      Select as onward train
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h3>Add your own onward train option</h3>
            <p className="muted-sm">Enter a train from your timetable in IST to compare and select it.</p>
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
          <label className="field">
            <span className="field-label">Delay (min)</span>
            <input
              type="number"
              min="-720"
              max="720"
              value={customDelay}
              onChange={(e) => setCustomDelay(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Status</span>
            <select value={customStatus} onChange={(e) => setCustomStatus(e.target.value)}>
              {SERVICE_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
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

      <div className="action-row">
        <button type="button" className="btn-primary btn-inline" onClick={onOpenMonitor}>
          Open journey monitor
        </button>
        <button type="button" className="btn-secondary" onClick={onBackToPlanner}>
          ← Back to connection planner
        </button>
      </div>
    </div>
  );
}
