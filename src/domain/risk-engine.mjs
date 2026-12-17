/**
 * FogLine connection-risk engine, v1 reference implementation.
 *
 * Important: probabilities from this module are empirical estimates, not
 * guaranteed outcomes. Use representative, licensed historical observations.
 * Do not label estimates as calibrated until temporal validation is complete.
 */

const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value);

function requireFiniteNumber(name, value) {
  if (!isFiniteNumber(value)) {
    throw new TypeError(`${name} must be a finite number.`);
  }
}

function requireNonNegativeNumber(name, value) {
  requireFiniteNumber(name, value);
  if (value < 0) {
    throw new RangeError(`${name} must be zero or greater.`);
  }
}

/**
 * Calculate the scheduled time gap between two ISO date-time values.
 * Date strings must include a timezone offset (for example, +05:30 or Z).
 */
export function calculateScheduledGapMinutes(incomingArrival, connectingDeparture) {
  if (typeof incomingArrival !== 'string' || typeof connectingDeparture !== 'string') {
    throw new TypeError('Both scheduled times must be ISO date-time strings.');
  }
  if (!/(Z|[+-]\d{2}:?\d{2})$/i.test(incomingArrival) || !/(Z|[+-]\d{2}:?\d{2})$/i.test(connectingDeparture)) {
    throw new RangeError('Scheduled date-time strings must include an explicit timezone.');
  }

  const arrivalMs = Date.parse(incomingArrival);
  const departureMs = Date.parse(connectingDeparture);
  if (!Number.isFinite(arrivalMs) || !Number.isFinite(departureMs)) {
    throw new RangeError('A scheduled date-time value is invalid.');
  }

  const gap = (departureMs - arrivalMs) / 60_000;
  if (gap < 0) {
    throw new RangeError('Connecting departure cannot be before incoming scheduled arrival.');
  }
  return gap;
}

/** G is the full scheduled gap. S is the usable scheduled slack, G - T. */
export function calculateUsableSlackMinutes(scheduledGapMinutes, transferTimeMinutes) {
  requireNonNegativeNumber('scheduledGapMinutes', scheduledGapMinutes);
  requireNonNegativeNumber('transferTimeMinutes', transferTimeMinutes);
  return scheduledGapMinutes - transferTimeMinutes;
}

function validateHistoricalSamples(samples) {
  if (!Array.isArray(samples)) {
    throw new TypeError('samples must be an array.');
  }

  for (const [index, sample] of samples.entries()) {
    if (!sample || typeof sample !== 'object') {
      throw new TypeError(`samples[${index}] must be an object.`);
    }
    requireFiniteNumber(`samples[${index}].incomingArrivalDelayMinutes`, sample.incomingArrivalDelayMinutes);
    if (sample.connectingDepartureDelayMinutes !== undefined) {
      requireFiniteNumber(`samples[${index}].connectingDepartureDelayMinutes`, sample.connectingDepartureDelayMinutes);
    }
  }

  const pairedCount = samples.filter((sample) => sample.connectingDepartureDelayMinutes !== undefined).length;
  if (pairedCount !== 0 && pairedCount !== samples.length) {
    throw new RangeError('Use either incoming-train-only samples or fully paired train-delay samples; do not mix them.');
  }
  return pairedCount === samples.length && samples.length > 0;
}

/**
 * Estimate historical connection-miss probability using an empirical frequency.
 *
 * Samples should be comparable to the planned train/station/season/time context.
 * If every sample contains connectingDepartureDelayMinutes, paired delays are
 * evaluated together, preserving any dependence present in the observations.
 * If not, this is an incoming-train-only estimate and assumes the connection
 * train departs on schedule. That limitation is returned explicitly.
 */
export function estimateHistoricalMissProbability({
  scheduledGapMinutes,
  transferTimeMinutes,
  samples,
  calibrated = false,
}) {
  requireNonNegativeNumber('scheduledGapMinutes', scheduledGapMinutes);
  requireNonNegativeNumber('transferTimeMinutes', transferTimeMinutes);
  const hasPairedConnectingDelays = validateHistoricalSamples(samples);
  const usableSlackMinutes = calculateUsableSlackMinutes(scheduledGapMinutes, transferTimeMinutes);

  if (samples.length === 0) {
    return {
      estimateAvailable: false,
      missProbability: null,
      missedSampleCount: 0,
      sampleSize: 0,
      usableSlackMinutes,
      sampleSupport: 'NONE',
      calibration: calibrated ? 'VALIDATED' : 'NOT_VALIDATED',
      method: 'EMPIRICAL',
      assumptions: ['No comparable historical observations are available.'],
    };
  }

  const missedSampleCount = samples.filter((sample) => {
    const connectingDelay = hasPairedConnectingDelays ? sample.connectingDepartureDelayMinutes : 0;
    return sample.incomingArrivalDelayMinutes + transferTimeMinutes - connectingDelay > scheduledGapMinutes;
  }).length;

  const sampleSize = samples.length;
  return {
    estimateAvailable: true,
    missProbability: missedSampleCount / sampleSize,
    missedSampleCount,
    sampleSize,
    usableSlackMinutes,
    sampleSupport: sampleSize < 30 ? 'LOW' : 'AT_LEAST_30',
    calibration: calibrated ? 'VALIDATED' : 'NOT_VALIDATED',
    method: hasPairedConnectingDelays ? 'EMPIRICAL_PAIRED_DELAYS' : 'EMPIRICAL_INCOMING_DELAY_ONLY',
    assumptions: hasPairedConnectingDelays
      ? ['Historical incoming and connecting departure delays are paired observations from comparable operating conditions.']
      : ['The connecting train is assumed to depart on schedule in this probability estimate.'],
  };
}

function validateRemainingSamples(samples) {
  if (!Array.isArray(samples)) {
    throw new TypeError('remainingDelaySamples must be an array.');
  }
  for (const [index, sample] of samples.entries()) {
    if (!sample || typeof sample !== 'object') {
      throw new TypeError(`remainingDelaySamples[${index}] must be an object.`);
    }
    requireFiniteNumber(`remainingDelaySamples[${index}].incomingAdditionalDelayMinutes`, sample.incomingAdditionalDelayMinutes);
    if (sample.connectingAdditionalDelayMinutes !== undefined) {
      requireFiniteNumber(`remainingDelaySamples[${index}].connectingAdditionalDelayMinutes`, sample.connectingAdditionalDelayMinutes);
    }
  }
  const pairedCount = samples.filter((sample) => sample.connectingAdditionalDelayMinutes !== undefined).length;
  if (pairedCount !== 0 && pairedCount !== samples.length) {
    throw new RangeError('Use either incoming-only or fully paired remaining-delay samples; do not mix them.');
  }
  return pairedCount === samples.length && samples.length > 0;
}

/**
 * Re-estimate risk while both trains are moving.
 *
 * remainingDelaySamples must be conditional on a comparable current-delay
 * bucket, route progress, train/route context and operating regime. Each sample
 * represents additional delay from now until the relevant station/departure.
 * Current delays are observed values; additional delays are random future values.
 */
export function estimateLiveMissProbability({
  scheduledGapMinutes,
  transferTimeMinutes,
  currentIncomingDelayMinutes,
  currentConnectingDelayMinutes = 0,
  remainingDelaySamples,
  calibrated = false,
}) {
  requireNonNegativeNumber('scheduledGapMinutes', scheduledGapMinutes);
  requireNonNegativeNumber('transferTimeMinutes', transferTimeMinutes);
  requireFiniteNumber('currentIncomingDelayMinutes', currentIncomingDelayMinutes);
  requireFiniteNumber('currentConnectingDelayMinutes', currentConnectingDelayMinutes);
  const hasPairedRemainingDelays = validateRemainingSamples(remainingDelaySamples);
  const usableSlackMinutes = scheduledGapMinutes - transferTimeMinutes
    - currentIncomingDelayMinutes + currentConnectingDelayMinutes;

  if (remainingDelaySamples.length === 0) {
    return {
      estimateAvailable: false,
      missProbability: null,
      missedSampleCount: 0,
      sampleSize: 0,
      usableSlackMinutes,
      sampleSupport: 'NONE',
      calibration: calibrated ? 'VALIDATED' : 'NOT_VALIDATED',
      method: 'CONDITIONAL_REMAINING_DELAY_EMPIRICAL',
      assumptions: ['No comparable conditional remaining-delay observations are available.'],
    };
  }

  const missedSampleCount = remainingDelaySamples.filter((sample) => {
    const connectingAdditional = hasPairedRemainingDelays ? sample.connectingAdditionalDelayMinutes : 0;
    return currentIncomingDelayMinutes
      + sample.incomingAdditionalDelayMinutes
      + transferTimeMinutes
      > scheduledGapMinutes
        + currentConnectingDelayMinutes
        + connectingAdditional;
  }).length;

  const sampleSize = remainingDelaySamples.length;
  return {
    estimateAvailable: true,
    missProbability: missedSampleCount / sampleSize,
    missedSampleCount,
    sampleSize,
    usableSlackMinutes,
    sampleSupport: sampleSize < 30 ? 'LOW' : 'AT_LEAST_30',
    calibration: calibrated ? 'VALIDATED' : 'NOT_VALIDATED',
    method: hasPairedRemainingDelays
      ? 'CONDITIONAL_EMPIRICAL_PAIRED_REMAINING_DELAYS'
      : 'CONDITIONAL_EMPIRICAL_INCOMING_REMAINING_DELAY_ONLY',
    assumptions: [
      'Remaining-delay samples are conditional on a comparable current-delay bucket and route progress.',
      ...(hasPairedRemainingDelays
        ? ['Incoming and connecting additional delays are paired observations.']
        : ['No further connecting-train delay is assumed beyond its currently observed delay.']),
    ],
  };
}

/**
 * Service disruptions override ordinary delay probability. A cancelled,
 * diverted or short-terminated service must not be presented as merely delayed.
 */
export function classifyServiceStatus(status) {
  const allowed = new Set(['SCHEDULED', 'RUNNING', 'CANCELLED', 'DIVERTED', 'SHORT_TERMINATED', 'UNKNOWN']);
  if (!allowed.has(status)) {
    throw new RangeError(`Unsupported service status: ${status}`);
  }
  if (status === 'CANCELLED' || status === 'DIVERTED' || status === 'SHORT_TERMINATED') {
    return { outcome: 'DISRUPTED', runOrdinaryRiskModel: false };
  }
  if (status === 'UNKNOWN') {
    return { outcome: 'STATUS_UNKNOWN', runOrdinaryRiskModel: true };
  }
  return { outcome: 'NORMAL_OPERATION', runOrdinaryRiskModel: true };
}

/**
 * Evaluate data freshness using a source-specific maximum age configured by
 * the caller. This function does not prescribe one universal freshness limit.
 */
export function assessDataFreshness({ lastUpdatedAt, now = new Date(), maxAgeMinutes }) {
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) {
    throw new TypeError('now must be a valid Date.');
  }
  requireNonNegativeNumber('maxAgeMinutes', maxAgeMinutes);
  const updated = new Date(lastUpdatedAt);
  if (!Number.isFinite(updated.getTime())) {
    throw new RangeError('lastUpdatedAt must be a valid date-time.');
  }
  const ageMinutes = (now.getTime() - updated.getTime()) / 60_000;
  return {
    ageMinutes,
    isStale: ageMinutes > maxAgeMinutes,
    isFutureDated: ageMinutes < 0,
  };
}
