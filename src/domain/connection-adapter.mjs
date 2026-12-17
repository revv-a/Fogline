/**
 * Passenger-first adapter connecting UI journey inputs to `src/domain/risk-engine.mjs`.
 *
 * Keeps all core time-gap, slack, service-status, and data-freshness rules in
 * `risk-engine.mjs` untouched while translating results into plain language
 * and explicit uncertainty warnings for passengers.
 */

import {
  assessDataFreshness,
  calculateScheduledGapMinutes,
  calculateUsableSlackMinutes,
  classifyServiceStatus,
} from './risk-engine.mjs';
import { estimateTransferTime } from './transfer-estimator.mjs';
import {
  addMinutesIst,
  formatIstDateTime,
  formatIstTime24,
  formatMinutesLabel,
  normalizeToIstIso,
} from '../utils/ist-time.mjs';

export const DEFAULT_MAX_DATA_AGE_MINUTES = 15;

export const SERVICE_STATUS_OPTIONS = [
  { value: 'RUNNING', label: 'Running' },
  { value: 'SCHEDULED', label: 'Scheduled (not departed yet)' },
  { value: 'UNKNOWN', label: 'Status unavailable' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'DIVERTED', label: 'Diverted' },
  { value: 'SHORT_TERMINATED', label: 'Short-terminated' },
];

const STATUS_LABELS = {
  RUNNING: 'running',
  SCHEDULED: 'scheduled',
  UNKNOWN: 'unavailable',
  CANCELLED: 'cancelled',
  DIVERTED: 'diverted',
  SHORT_TERMINATED: 'short-terminated',
};

function evaluateFreshnessSafe({ lastUpdatedAt, now, maxAgeMinutes }) {
  if (!lastUpdatedAt) {
    return {
      status: 'MISSING',
      ageMinutes: null,
      isStale: true,
      isFutureDated: false,
      lastUpdatedIstLabel: 'No update time recorded',
      warning: 'Last update time is missing. Treat delays and train status as unverified.',
    };
  }

  try {
    const normalizedIso = normalizeToIstIso(lastUpdatedAt);
    const result = assessDataFreshness({
      lastUpdatedAt: normalizedIso,
      now,
      maxAgeMinutes,
    });
    const lastUpdatedIstLabel = formatIstDateTime(normalizedIso);

    if (result.isFutureDated) {
      return {
        status: 'FUTURE_DATED',
        ageMinutes: result.ageMinutes,
        isStale: false,
        isFutureDated: true,
        lastUpdatedIstLabel,
        warning: `The update timestamp (${lastUpdatedIstLabel}) is ahead of the current clock. Verify current train running status directly.`,
      };
    }

    if (result.isStale) {
      return {
        status: 'STALE',
        ageMinutes: result.ageMinutes,
        isStale: true,
        isFutureDated: false,
        lastUpdatedIstLabel,
        warning: `Train updates are ${Math.round(result.ageMinutes)} min old (older than the ${maxAgeMinutes} min freshness window). Check official railway updates before acting.`,
      };
    }

    return {
      status: 'FRESH',
      ageMinutes: result.ageMinutes,
      isStale: false,
      isFutureDated: false,
      lastUpdatedIstLabel,
      warning: null,
    };
  } catch {
    return {
      status: 'INVALID',
      ageMinutes: null,
      isStale: true,
      isFutureDated: false,
      lastUpdatedIstLabel: 'Unrecognized timestamp',
      warning: 'Update timestamp could not be read. Verify train times independently.',
    };
  }
}

export function classifyBufferTone(remainingBufferMinutes, hasDisruption) {
  if (hasDisruption || remainingBufferMinutes < 0) return 'danger';
  if (remainingBufferMinutes < 15) return 'danger';
  if (remainingBufferMinutes < 30) return 'caution';
  return 'calm';
}

export function getRiskBadgeLabel(remainingBufferMinutes, hasDisruption) {
  if (hasDisruption) return 'Disrupted';
  if (remainingBufferMinutes < 0) return 'Missed on estimate';
  if (remainingBufferMinutes < 15) return 'High risk';
  if (remainingBufferMinutes < 30) return 'Moderate buffer';
  return 'Lower risk';
}

/**
 * Assess a two-train connection using explicit IST timestamps and the core risk engine.
 */
export function assessConnection({
  incomingTrain = '',
  onwardTrain = '',
  changeStation = '',
  scheduledArrival,
  scheduledDeparture,
  incomingDelayMinutes = 0,
  connectingDelayMinutes = 0,
  incomingStatus = 'RUNNING',
  connectingStatus = 'RUNNING',
  transferOptions = {},
  lastUpdatedAt,
  now = new Date(),
  maxAgeMinutes = DEFAULT_MAX_DATA_AGE_MINUTES,
  isDemoData = true,
  dataSource = 'Sample demo scenario (not live railway data)',
  historicalSampleSize = 0,
}) {
  const arrivalIso = normalizeToIstIso(scheduledArrival);
  const departureIso = normalizeToIstIso(scheduledDeparture);
  const scheduledGapMinutes = calculateScheduledGapMinutes(arrivalIso, departureIso);

  const parsedIncomingDelay = Number(incomingDelayMinutes);
  const parsedConnectingDelay = Number(connectingDelayMinutes);
  if (!Number.isFinite(parsedIncomingDelay) || Math.abs(parsedIncomingDelay) > 720) {
    throw new RangeError('Incoming train delay must be between -720 and 720 minutes.');
  }
  if (!Number.isFinite(parsedConnectingDelay) || Math.abs(parsedConnectingDelay) > 720) {
    throw new RangeError('Onward train delay must be between -720 and 720 minutes.');
  }

  const transferEstimate = estimateTransferTime(transferOptions);
  const usableScheduledSlackMinutes = calculateUsableSlackMinutes(
    scheduledGapMinutes,
    transferEstimate.totalMinutes,
  );

  const incomingService = classifyServiceStatus(incomingStatus);
  const connectingService = classifyServiceStatus(connectingStatus);

  const estimatedArrivalIso = addMinutesIst(arrivalIso, parsedIncomingDelay);
  const estimatedDepartureIso = addMinutesIst(departureIso, parsedConnectingDelay);
  const estimatedTransferWindowMinutes =
    (Date.parse(estimatedDepartureIso) - Date.parse(estimatedArrivalIso)) / 60_000;
  const remainingBufferMinutes = estimatedTransferWindowMinutes - transferEstimate.totalMinutes;

  const incomingDisrupted = incomingService.outcome === 'DISRUPTED';
  const connectingDisrupted = connectingService.outcome === 'DISRUPTED';
  const hasDisruption = incomingDisrupted || connectingDisrupted;

  const disruptedTrains = [];
  if (incomingDisrupted) {
    disruptedTrains.push({
      role: 'incoming',
      name: incomingTrain || 'Incoming train',
      status: incomingStatus,
      label: STATUS_LABELS[incomingStatus],
    });
  }
  if (connectingDisrupted) {
    disruptedTrains.push({
      role: 'connecting',
      name: onwardTrain || 'Onward train',
      status: connectingStatus,
      label: STATUS_LABELS[connectingStatus],
    });
  }

  const incomingUnknown = incomingService.outcome === 'STATUS_UNKNOWN';
  const connectingUnknown = connectingService.outcome === 'STATUS_UNKNOWN';
  const hasUnknownStatus = incomingUnknown || connectingUnknown;

  const freshness = evaluateFreshnessSafe({ lastUpdatedAt, now, maxAgeMinutes });

  const warnings = [];
  if (hasDisruption) {
    const parts = disruptedTrains.map((item) => `${item.name} is ${item.label}`);
    warnings.push({
      id: 'disruption',
      severity: 'danger',
      title: 'Service disruption reported',
      detail: `${parts.join(' and ')}. Delay buffer calculations do not apply to cancelled, diverted, or short-terminated trains.`,
    });
  }
  if (hasUnknownStatus) {
    const unknownTargets = [
      incomingUnknown ? (incomingTrain || 'incoming train') : null,
      connectingUnknown ? (onwardTrain || 'onward train') : null,
    ].filter(Boolean);
    warnings.push({
      id: 'unknown-status',
      severity: 'caution',
      title: 'Train status unavailable',
      detail: `Current running status is unavailable for ${unknownTargets.join(' and ')}. Check official station boards or NTES before moving platforms.`,
    });
  }
  if (freshness.warning) {
    warnings.push({
      id: 'freshness',
      severity: freshness.isFutureDated ? 'caution' : 'caution',
      title: freshness.isFutureDated ? 'Update time is in the future' : 'Train information may be out of date',
      detail: freshness.warning,
    });
  }

  let verdictState;
  let headline;
  let summary;
  let actionAdvice;

  if (hasDisruption) {
    verdictState = 'DISRUPTED';
    headline = 'Do not rely on this connection';
    summary = disruptedTrains.map((t) => `${t.name} is marked ${t.label}.`).join(' ');
    actionAdvice =
      'Check official Indian Railways notices for re-routing, alternate trains, or ticket cancellation/TDR options.';
  } else if (remainingBufferMinutes < 0) {
    verdictState = 'NEGATIVE';
    headline = 'Not enough time on current estimates';
    summary = `Current estimates leave you ${formatMinutesLabel(Math.abs(remainingBufferMinutes))} short after allowing ${formatMinutesLabel(transferEstimate.totalMinutes)} (est.) to change trains.`;
    actionAdvice =
      'Look at a later onward train now. Do not assume the onward train will wait for a delayed arrival.';
  } else if (remainingBufferMinutes < 15) {
    verdictState = 'TIGHT';
    headline = 'Very tight transfer';
    summary = `After a ${formatMinutesLabel(parsedIncomingDelay)} incoming delay and ${formatMinutesLabel(transferEstimate.totalMinutes)} estimated transfer, only ${formatMinutesLabel(remainingBufferMinutes)} of spare buffer remains.`;
    actionAdvice =
      'Any further delay or a distant platform change could cause a miss. Keep a later departure option ready.';
  } else if (remainingBufferMinutes < 30) {
    verdictState = 'MODERATE';
    headline = 'Workable, but keep watching';
    summary = `You have ${formatMinutesLabel(remainingBufferMinutes)} of spare buffer after allowing ${formatMinutesLabel(transferEstimate.totalMinutes)} (est.) to change trains.`;
    actionAdvice =
      'Confirm both platforms on station boards on arrival and move directly if the incoming train loses more time.';
  } else {
    verdictState = 'COMFORTABLE';
    headline = 'Comfortable transfer window';
    summary = `You have ${formatMinutesLabel(remainingBufferMinutes)} of spare buffer after allowing ${formatMinutesLabel(transferEstimate.totalMinutes)} (est.) to change trains.`;
    actionAdvice =
      'Still check station displays near arrival for platform changes or late-running updates.';
  }

  return {
    verdictState,
    tone: classifyBufferTone(remainingBufferMinutes, hasDisruption),
    badgeLabel: getRiskBadgeLabel(remainingBufferMinutes, hasDisruption),
    headline,
    summary,
    actionAdvice,
    changeStation: changeStation || 'Transfer station',
    scheduledArrivalIso: arrivalIso,
    scheduledDepartureIso: departureIso,
    estimatedArrivalIso,
    estimatedDepartureIso,
    estimatedArrivalTimeLabel: formatIstTime24(estimatedArrivalIso),
    estimatedDepartureTimeLabel: formatIstTime24(estimatedDepartureIso),
    scheduledArrivalTimeLabel: formatIstTime24(arrivalIso),
    scheduledDepartureTimeLabel: formatIstTime24(departureIso),
    incomingDelayMinutes: parsedIncomingDelay,
    connectingDelayMinutes: parsedConnectingDelay,
    scheduledGapMinutes,
    usableScheduledSlackMinutes,
    estimatedTransferWindowMinutes,
    remainingBufferMinutes,
    transferEstimate,
    incomingService,
    connectingService,
    hasDisruption,
    disruptedTrains,
    hasUnknownStatus,
    freshness,
    warnings,
    probabilitySummary: {
      estimateAvailable: false,
      calibration: 'NOT_VALIDATED',
      historicalSampleSize,
      explanation:
        'No validated historical dataset is connected for this route yet. FogLine shows transparent time-buffer math rather than an invented success percentage.',
    },
    metadata: {
      isDemoData,
      dataSource,
      maxAgeMinutes,
      platformAssumed: false,
    },
  };
}

/**
 * Evaluate candidate onward departures against the passenger's incoming arrival
 * and estimated station transfer time.
 */
export function evaluateAlternatives({
  estimatedArrivalIso,
  transferTimeMinutes,
  alternatives = [],
}) {
  const arrivalMs = Date.parse(normalizeToIstIso(estimatedArrivalIso));
  if (!Number.isFinite(arrivalMs)) return [];

  return alternatives
    .map((option) => {
      const depIso = normalizeToIstIso(option.departureIso);
      const depDelay = Number(option.delayMinutes || 0);
      const estDepIso = addMinutesIst(depIso, depDelay);
      const arrDestIso = option.destinationArrivalIso ? normalizeToIstIso(option.destinationArrivalIso) : null;
      const service = classifyServiceStatus(option.status || 'SCHEDULED');
      const isDisrupted = service.outcome === 'DISRUPTED';
      const transferWindowMinutes = (Date.parse(estDepIso) - arrivalMs) / 60_000;
      const usableBufferMinutes = transferWindowMinutes - transferTimeMinutes;

      return {
        ...option,
        departureIso: depIso,
        estimatedDepartureIso: estDepIso,
        departureTimeLabel: formatIstTime24(estDepIso),
        destinationArrivalTimeLabel: arrDestIso ? formatIstTime24(arrDestIso) : null,
        usableBufferMinutes,
        isDisrupted,
        isUnknown: service.outcome === 'STATUS_UNKNOWN',
        tone: classifyBufferTone(usableBufferMinutes, isDisrupted),
        badgeLabel: getRiskBadgeLabel(usableBufferMinutes, isDisrupted),
      };
    })
    .sort((a, b) => Date.parse(a.estimatedDepartureIso) - Date.parse(b.estimatedDepartureIso));
}
