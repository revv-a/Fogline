import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateScheduledGapMinutes,
  calculateUsableSlackMinutes,
  estimateHistoricalMissProbability,
  estimateLiveMissProbability,
  classifyServiceStatus,
  assessDataFreshness,
} from '../src/domain/risk-engine.mjs';

test('calculates an overnight scheduled gap using explicit time zones', () => {
  const gap = calculateScheduledGapMinutes(
    '2026-12-17T23:40:00+05:30',
    '2026-12-18T01:10:00+05:30',
  );
  assert.equal(gap, 90);
});

test('does not subtract transfer time twice', () => {
  assert.equal(calculateUsableSlackMinutes(57, 10), 47);
});

test('estimates historical incoming-train-only miss frequency', () => {
  const result = estimateHistoricalMissProbability({
    scheduledGapMinutes: 57,
    transferTimeMinutes: 10,
    samples: [0, 20, 47, 48, 60].map((delay) => ({ incomingArrivalDelayMinutes: delay })),
  });
  assert.equal(result.missProbability, 0.4);
  assert.equal(result.missedSampleCount, 2);
  assert.equal(result.sampleSize, 5);
  assert.equal(result.usableSlackMinutes, 47);
  assert.equal(result.sampleSupport, 'LOW');
  assert.equal(result.calibration, 'NOT_VALIDATED');
});

test('uses paired incoming and connecting delays without assuming independence', () => {
  const result = estimateHistoricalMissProbability({
    scheduledGapMinutes: 57,
    transferTimeMinutes: 10,
    samples: [
      { incomingArrivalDelayMinutes: 50, connectingDepartureDelayMinutes: 10 },
      { incomingArrivalDelayMinutes: 50, connectingDepartureDelayMinutes: 0 },
      { incomingArrivalDelayMinutes: 20, connectingDepartureDelayMinutes: 15 },
    ],
  });
  assert.equal(result.missProbability, 1 / 3);
  assert.equal(result.method, 'EMPIRICAL_PAIRED_DELAYS');
});

test('updates risk from current delays plus conditional remaining-delay samples', () => {
  const result = estimateLiveMissProbability({
    scheduledGapMinutes: 57,
    transferTimeMinutes: 10,
    currentIncomingDelayMinutes: 35,
    currentConnectingDelayMinutes: 0,
    remainingDelaySamples: [
      { incomingAdditionalDelayMinutes: -5 },
      { incomingAdditionalDelayMinutes: 0 },
      { incomingAdditionalDelayMinutes: 5 },
      { incomingAdditionalDelayMinutes: 15 },
    ],
  });
  // There are 12 minutes of usable slack now. Only the +15 minute scenario misses.
  assert.equal(result.usableSlackMinutes, 12);
  assert.equal(result.missProbability, 0.25);
  assert.equal(result.missedSampleCount, 1);
});

test('paired live samples account for additional delay to both trains', () => {
  const result = estimateLiveMissProbability({
    scheduledGapMinutes: 57,
    transferTimeMinutes: 10,
    currentIncomingDelayMinutes: 35,
    currentConnectingDelayMinutes: 0,
    remainingDelaySamples: [
      { incomingAdditionalDelayMinutes: 15, connectingAdditionalDelayMinutes: 0 },
      { incomingAdditionalDelayMinutes: 15, connectingAdditionalDelayMinutes: 10 },
    ],
  });
  assert.equal(result.missProbability, 0.5);
});

test('returns no probability when historical data is absent', () => {
  const result = estimateHistoricalMissProbability({
    scheduledGapMinutes: 57,
    transferTimeMinutes: 10,
    samples: [],
  });
  assert.equal(result.estimateAvailable, false);
  assert.equal(result.missProbability, null);
  assert.equal(result.sampleSupport, 'NONE');
});

test('treats cancellations and diversions as disruptions, not ordinary delay risk', () => {
  assert.deepEqual(classifyServiceStatus('CANCELLED'), {
    outcome: 'DISRUPTED',
    runOrdinaryRiskModel: false,
  });
  assert.deepEqual(classifyServiceStatus('RUNNING'), {
    outcome: 'NORMAL_OPERATION',
    runOrdinaryRiskModel: true,
  });
});

test('flags stale data using a caller-configured source age limit', () => {
  const result = assessDataFreshness({
    lastUpdatedAt: '2026-12-17T12:00:00+05:30',
    now: new Date('2026-12-17T12:20:00+05:30'),
    maxAgeMinutes: 15,
  });
  assert.equal(result.ageMinutes, 20);
  assert.equal(result.isStale, true);
});

test('rejects mixed paired and unpaired historical samples', () => {
  assert.throws(() => estimateHistoricalMissProbability({
    scheduledGapMinutes: 57,
    transferTimeMinutes: 10,
    samples: [
      { incomingArrivalDelayMinutes: 20 },
      { incomingArrivalDelayMinutes: 30, connectingDepartureDelayMinutes: 5 },
    ],
  }), /do not mix/);
});
