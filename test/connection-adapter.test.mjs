import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMinutesIst,
  buildIstIso,
  formatIstTime24,
  formatMinutesLabel,
  getIstDateString,
  normalizeToIstIso,
} from '../src/utils/ist-time.mjs';
import { estimateTransferTime } from '../src/domain/transfer-estimator.mjs';
import {
  applySelectedAlternative,
  applySimulatedMonitorEvent,
  assessConnection,
  evaluateAlternatives,
} from '../src/domain/connection-adapter.mjs';
import {
  SIMULATED_MONITOR_EVENTS,
  buildScenarioTimestamps,
  getDemoScenarios,
} from '../src/data/demo-scenarios.mjs';

test('IST helpers build and shift explicit +05:30 timestamps', () => {
  const iso = buildIstIso('2026-12-17', '23:40');
  assert.equal(iso, '2026-12-17T23:40:00+05:30');
  const shifted = addMinutesIst(iso, 35);
  assert.equal(shifted, '2026-12-18T00:15:00+05:30');
  assert.equal(formatIstTime24(shifted), '00:15');
  assert.equal(normalizeToIstIso('2026-12-17T09:13'), '2026-12-17T09:13:00+05:30');
  assert.equal(formatMinutesLabel(-8), '−8 min');
});

test('transfer estimator marks outputs as estimates and applies passenger adjustments', () => {
  const estimate = estimateTransferTime({
    stationTier: 'MAJOR_JUNCTION',
    heavyLuggage: true,
    accessibilitySupport: true,
    unfamiliarStation: false,
    extraMinutes: 3,
  });
  assert.equal(estimate.isEstimate, true);
  assert.equal(estimate.totalMinutes, 25);
  assert.match(estimate.disclaimer, /estimate/i);

  const custom = estimateTransferTime({
    stationTier: 'CUSTOM',
    customMinutes: 18,
  });
  assert.equal(custom.isEstimate, true);
  assert.equal(custom.totalMinutes, 18);
});

test('adapter assesses tight transfer buffer and keeps probability unvalidated', () => {
  const now = new Date('2026-12-17T08:12:00+05:30');
  const result = assessConnection({
    incomingTrain: '12301 · Howrah Rajdhani',
    onwardTrain: '12003 · Lucknow Shatabdi',
    changeStation: 'Kanpur Central',
    scheduledArrival: '2026-12-17T09:13:00+05:30',
    scheduledDeparture: '2026-12-17T10:10:00+05:30',
    incomingDelayMinutes: 35,
    connectingDelayMinutes: 0,
    incomingStatus: 'RUNNING',
    connectingStatus: 'RUNNING',
    transferOptions: { stationTier: 'MAJOR_JUNCTION' },
    lastUpdatedAt: '2026-12-17T08:08:00+05:30',
    now,
  });

  assert.equal(result.scheduledGapMinutes, 57);
  assert.equal(result.usableScheduledSlackMinutes, 47);
  assert.equal(result.remainingBufferMinutes, 12);
  assert.equal(result.verdictState, 'TIGHT');
  assert.equal(result.estimatedArrivalTimeLabel, '09:48');
  assert.equal(result.probabilitySummary.estimateAvailable, false);
  assert.equal(result.probabilitySummary.calibration, 'NOT_VALIDATED');
  assert.equal(result.warnings.length, 0);
});

test('adapter handles overnight IST transfers accurately', () => {
  const now = new Date('2026-12-17T22:55:00+05:30');
  const result = assessConnection({
    scheduledArrival: '2026-12-17T23:25:00+05:30',
    scheduledDeparture: '2026-12-18T01:15:00+05:30',
    incomingDelayMinutes: 15,
    connectingDelayMinutes: 5,
    transferOptions: { stationTier: 'MAJOR_JUNCTION', heavyLuggage: true },
    lastUpdatedAt: '2026-12-17T22:52:00+05:30',
    now,
  });

  assert.equal(result.scheduledGapMinutes, 110);
  assert.equal(result.transferEstimate.totalMinutes, 14);
  assert.equal(result.remainingBufferMinutes, 86);
  assert.equal(result.verdictState, 'COMFORTABLE');
});

test('adapter flags disruption for either incoming or connecting train', () => {
  const now = new Date('2026-12-17T08:00:00+05:30');
  const incomingDiverted = assessConnection({
    scheduledArrival: '2026-12-17T09:00:00+05:30',
    scheduledDeparture: '2026-12-17T11:30:00+05:30',
    incomingStatus: 'DIVERTED',
    connectingStatus: 'RUNNING',
    lastUpdatedAt: '2026-12-17T07:55:00+05:30',
    now,
  });
  assert.equal(incomingDiverted.hasDisruption, true);
  assert.equal(incomingDiverted.verdictState, 'DISRUPTED');
  assert.equal(incomingDiverted.warnings.some((w) => w.id === 'disruption'), true);

  const connectingCancelled = assessConnection({
    scheduledArrival: '2026-12-17T09:00:00+05:30',
    scheduledDeparture: '2026-12-17T11:30:00+05:30',
    incomingStatus: 'RUNNING',
    connectingStatus: 'CANCELLED',
    lastUpdatedAt: '2026-12-17T07:55:00+05:30',
    now,
  });
  assert.equal(connectingCancelled.hasDisruption, true);
  assert.equal(connectingCancelled.verdictState, 'DISRUPTED');
});

test('adapter produces visible warnings for unknown status, stale updates, and future timestamps', () => {
  const now = new Date('2026-12-17T08:30:00+05:30');
  const staleAndUnknown = assessConnection({
    scheduledArrival: '2026-12-17T09:00:00+05:30',
    scheduledDeparture: '2026-12-17T10:30:00+05:30',
    incomingStatus: 'UNKNOWN',
    connectingStatus: 'RUNNING',
    lastUpdatedAt: '2026-12-17T07:45:00+05:30',
    now,
    maxAgeMinutes: 15,
  });
  assert.equal(staleAndUnknown.hasUnknownStatus, true);
  assert.equal(staleAndUnknown.freshness.isStale, true);
  assert.equal(staleAndUnknown.warnings.some((w) => w.id === 'unknown-status'), true);
  assert.equal(staleAndUnknown.warnings.some((w) => w.id === 'freshness'), true);

  const futureDated = assessConnection({
    scheduledArrival: '2026-12-17T09:00:00+05:30',
    scheduledDeparture: '2026-12-17T10:30:00+05:30',
    lastUpdatedAt: '2026-12-17T08:40:00+05:30',
    now,
  });
  assert.equal(futureDated.freshness.isFutureDated, true);
  assert.equal(futureDated.warnings.some((w) => w.id === 'freshness'), true);
});

test('evaluateAlternatives computes sorted usable buffers and demo scenarios are clearly labelled', () => {
  const now = new Date('2026-12-17T08:12:00+05:30');
  const scenarios = getDemoScenarios(now);
  for (const scenario of scenarios) {
    assert.equal(scenario.isDemo, true);
    const ts = buildScenarioTimestamps(scenario.form, now);
    const assessed = assessConnection({
      ...scenario.form,
      scheduledArrival: ts.scheduledArrival,
      scheduledDeparture: ts.scheduledDeparture,
      incomingDelayMinutes: Number(scenario.form.incomingDelay),
      connectingDelayMinutes: Number(scenario.form.connectingDelay),
      transferOptions: {
        stationTier: scenario.form.stationTier,
        heavyLuggage: scenario.form.heavyLuggage,
        accessibilitySupport: scenario.form.accessibilitySupport,
        unfamiliarStation: scenario.form.unfamiliarStation,
        extraMinutes: Number(scenario.form.extraMinutes),
        customMinutes: Number(scenario.form.customMinutes),
      },
      lastUpdatedAt: ts.lastUpdatedAt,
      now,
    });
    assert.equal(assessed.metadata.isDemoData, true);
  }

  const missingTs = buildScenarioTimestamps({ ...scenarios[0].form, updateAgeMinutes: '' }, now);
  assert.equal(missingTs.lastUpdatedAt, '');
  const missingResult = assessConnection({
    scheduledArrival: missingTs.scheduledArrival,
    scheduledDeparture: missingTs.scheduledDeparture,
    lastUpdatedAt: missingTs.lastUpdatedAt,
    now,
  });
  assert.equal(missingResult.freshness.status, 'MISSING');
  assert.equal(missingResult.warnings.some((w) => w.id === 'freshness'), true);

  const alts = evaluateAlternatives({
    estimatedArrivalIso: '2026-12-17T09:48:00+05:30',
    transferTimeMinutes: 10,
    alternatives: scenarios[0].sampleAlternatives,
  });
  assert.equal(alts[0].usableBufferMinutes, 102);
  assert.equal(alts[1].usableBufferMinutes, 410);
});

test('categorizedAlerts separates disruptions, ordinary delay warnings, and stale/unknown warnings', () => {
  const now = new Date('2026-12-18T08:12:00+05:30');
  const tightOnly = assessConnection({
    scheduledArrival: '2026-12-18T09:13:00+05:30',
    scheduledDeparture: '2026-12-18T10:10:00+05:30',
    incomingDelayMinutes: 35,
    connectingDelayMinutes: 0,
    incomingStatus: 'RUNNING',
    connectingStatus: 'RUNNING',
    transferOptions: { stationTier: 'MAJOR_JUNCTION' },
    lastUpdatedAt: '2026-12-18T08:08:00+05:30',
    now,
  });
  assert.equal(tightOnly.categorizedAlerts.disruptions.length, 0);
  assert.equal(tightOnly.categorizedAlerts.delayWarnings.length, 1);
  assert.equal(tightOnly.categorizedAlerts.delayWarnings[0].id, 'buffer-tight');
  assert.equal(tightOnly.categorizedAlerts.dataWarnings.length, 0);

  const disruptedAndStale = assessConnection({
    scheduledArrival: '2026-12-18T09:13:00+05:30',
    scheduledDeparture: '2026-12-18T10:10:00+05:30',
    incomingDelayMinutes: 50,
    incomingStatus: 'UNKNOWN',
    connectingStatus: 'CANCELLED',
    lastUpdatedAt: '2026-12-18T07:30:00+05:30',
    now,
    maxAgeMinutes: 15,
  });
  assert.equal(disruptedAndStale.categorizedAlerts.disruptions.length, 1);
  assert.equal(disruptedAndStale.categorizedAlerts.delayWarnings.length, 0);
  assert.equal(disruptedAndStale.categorizedAlerts.dataWarnings.length, 2);
  assert.equal(disruptedAndStale.categorizedAlerts.totalCount, 3);
});

test('applySimulatedMonitorEvent deterministically updates delays, status, assessment, and simulated history', () => {
  const now = new Date('2026-12-18T08:12:00+05:30');
  const scenario = getDemoScenarios(now)[0];
  const ts = buildScenarioTimestamps(scenario.form, now);

  const plus20Event = SIMULATED_MONITOR_EVENTS.find((e) => e.id === 'incoming-plus-20');
  const step1 = applySimulatedMonitorEvent({
    form: scenario.form,
    event: plus20Event,
    scheduledArrival: ts.scheduledArrival,
    scheduledDeparture: ts.scheduledDeparture,
    referenceNow: now,
    stepIndex: 1,
  });
  assert.equal(step1.nextForm.incomingDelay, '55');
  assert.equal(step1.assessment.remainingBufferMinutes, -8);
  assert.equal(step1.assessment.verdictState, 'NEGATIVE');
  assert.equal(step1.historyEntry.isSimulated, true);
  assert.equal(step1.historyEntry.bufferMinutes, -8);

  const cancelEvent = SIMULATED_MONITOR_EVENTS.find((e) => e.id === 'onward-cancelled');
  const step2 = applySimulatedMonitorEvent({
    form: step1.nextForm,
    event: cancelEvent,
    scheduledArrival: ts.scheduledArrival,
    scheduledDeparture: ts.scheduledDeparture,
    referenceNow: now,
    stepIndex: 2,
  });
  assert.equal(step2.nextForm.connectingStatus, 'CANCELLED');
  assert.equal(step2.assessment.hasDisruption, true);
  assert.equal(step2.assessment.categorizedAlerts.disruptions.length, 1);
  assert.equal(step2.historyEntry.isSimulated, true);
});

test('applySelectedAlternative updates onward train name, time, overnight flag, delay, status, and recalculates', () => {
  const now = new Date('2026-12-18T08:12:00+05:30');
  const scenario = getDemoScenarios(now)[0];
  const travelDate = scenario.form.travelDate;
  const nextDateIso = getIstDateString(
    new Date(Date.parse(`${travelDate}T00:00:00+05:30`) + 24 * 3600 * 1000),
  );

  const chosen = {
    id: 'custom-overnight-alt',
    train: '12309 · Rajdhani Express',
    departureIso: `${nextDateIso}T01:20:00+05:30`,
    delayMinutes: 10,
    status: 'RUNNING',
    isSample: false,
  };

  const nextForm = applySelectedAlternative({
    form: { ...scenario.form, connectingStatus: 'CANCELLED', connectingDelay: '25' },
    alternative: chosen,
  });

  assert.equal(nextForm.onwardTrain, '12309 · Rajdhani Express');
  assert.equal(nextForm.scheduledDepartureTime, '01:20');
  assert.equal(nextForm.overnightDeparture, true);
  assert.equal(nextForm.connectingDelay, '10');
  assert.equal(nextForm.connectingStatus, 'RUNNING');

  const ts = buildScenarioTimestamps(nextForm, now);
  const recalculated = assessConnection({
    incomingTrain: nextForm.incomingTrain,
    onwardTrain: nextForm.onwardTrain,
    changeStation: nextForm.changeStation,
    scheduledArrival: ts.scheduledArrival,
    scheduledDeparture: ts.scheduledDeparture,
    incomingDelayMinutes: Number(nextForm.incomingDelay),
    connectingDelayMinutes: Number(nextForm.connectingDelay),
    incomingStatus: nextForm.incomingStatus,
    connectingStatus: nextForm.connectingStatus,
    transferOptions: { stationTier: nextForm.stationTier },
    lastUpdatedAt: ts.lastUpdatedAt,
    now,
  });
  assert.equal(recalculated.hasDisruption, false);
  assert.equal(recalculated.estimatedDepartureTimeLabel, '01:30');
  assert.equal(recalculated.verdictState, 'COMFORTABLE');
});
