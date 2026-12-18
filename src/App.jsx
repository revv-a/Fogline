import { useMemo, useState } from 'react';
import {
  applySelectedAlternative,
  applySimulatedMonitorEvent,
  assessConnection,
  evaluateAlternatives,
} from './domain/connection-adapter.mjs';
import {
  SIMULATED_MONITOR_EVENTS,
  buildScenarioTimestamps,
  getDemoScenarios,
} from './data/demo-scenarios.mjs';
import { buildIstIso, getIstDateString } from './utils/ist-time.mjs';
import { ShellLayout } from './components/ShellLayout.jsx';
import { PlannerView } from './components/PlannerView.jsx';
import { JourneyMonitorView } from './components/JourneyMonitorView.jsx';
import { RiskAlertsView } from './components/RiskAlertsView.jsx';
import { AlternativesView } from './components/AlternativesView.jsx';

function runAssessmentForForm(form, scenario, isCustomEdited, referenceNow, dataSourceOverride = null) {
  const { scheduledArrival, scheduledDeparture, lastUpdatedAt } = buildScenarioTimestamps(
    form,
    referenceNow,
  );

  return assessConnection({
    incomingTrain: form.incomingTrain,
    onwardTrain: form.onwardTrain,
    changeStation: form.changeStation,
    scheduledArrival,
    scheduledDeparture,
    incomingDelayMinutes: form.incomingDelay === '' ? 0 : Number(form.incomingDelay),
    connectingDelayMinutes: form.connectingDelay === '' ? 0 : Number(form.connectingDelay),
    incomingStatus: form.incomingStatus,
    connectingStatus: form.connectingStatus,
    transferOptions: {
      stationTier: form.stationTier,
      heavyLuggage: form.heavyLuggage,
      accessibilitySupport: form.accessibilitySupport,
      unfamiliarStation: form.unfamiliarStation,
      extraMinutes: form.extraMinutes === '' ? 0 : Number(form.extraMinutes),
      customMinutes: form.customMinutes === '' ? 0 : Number(form.customMinutes),
    },
    lastUpdatedAt,
    now: referenceNow,
    isDemoData: true,
    dataSource:
      dataSourceOverride ||
      (isCustomEdited
        ? 'Passenger-edited inputs + sample scenario baseline (not live railway data)'
        : scenario.dataSource),
    historicalSampleSize: 0,
  });
}

function App() {
  const [referenceNow] = useState(() => new Date());
  const scenarios = useMemo(() => getDemoScenarios(referenceNow), [referenceNow]);

  const [activeTab, setActiveTab] = useState('planner');
  const [activeScenarioId, setActiveScenarioId] = useState(scenarios[0].id);
  const [isCustomEdited, setIsCustomEdited] = useState(false);
  const [hasSimulatedEdits, setHasSimulatedEdits] = useState(false);
  const [selectedAlternativeId, setSelectedAlternativeId] = useState(null);
  const [form, setForm] = useState(() => ({ ...scenarios[0].form }));
  const [monitorHistory, setMonitorHistory] = useState(() => [...scenarios[0].sampleTimeline]);
  const [customAlternatives, setCustomAlternatives] = useState([]);
  const [formError, setFormError] = useState('');
  const [assessment, setAssessment] = useState(() =>
    runAssessmentForForm(scenarios[0].form, scenarios[0], false, referenceNow),
  );

  const activeScenario = useMemo(
    () => scenarios.find((s) => s.id === activeScenarioId) || scenarios[0],
    [scenarios, activeScenarioId],
  );

  function evaluateAndCommit(nextForm, nextScenario, nextEdited, dataSourceOverride = null) {
    try {
      const nextAssessment = runAssessmentForForm(
        nextForm,
        nextScenario,
        nextEdited,
        referenceNow,
        dataSourceOverride,
      );
      setAssessment(nextAssessment);
      setFormError('');
      return nextAssessment;
    } catch (err) {
      setFormError(err.message || 'Please check your train times and values.');
      return null;
    }
  }

  function handleSelectScenario(scenarioId) {
    const chosen = scenarios.find((s) => s.id === scenarioId);
    if (!chosen) return;
    const freshForm = { ...chosen.form };
    setActiveScenarioId(chosen.id);
    setIsCustomEdited(false);
    setHasSimulatedEdits(false);
    setSelectedAlternativeId(null);
    setForm(freshForm);
    setMonitorHistory([...chosen.sampleTimeline]);
    setCustomAlternatives([]);
    evaluateAndCommit(freshForm, chosen, false);
  }

  function handleFieldChange(key, value) {
    const nextForm = { ...form, [key]: value };
    setForm(nextForm);
    setIsCustomEdited(true);
    if (['onwardTrain', 'scheduledDepartureTime', 'overnightDeparture', 'connectingDelay', 'connectingStatus'].includes(key)) {
      setSelectedAlternativeId(null);
    }
    evaluateAndCommit(nextForm, activeScenario, true);
  }

  function handleAdjustTransferMinutes(delta) {
    if (form.stationTier === 'CUSTOM') {
      const current = Number(form.customMinutes || 0);
      const nextValue = Math.max(0, Math.min(240, current + delta));
      handleFieldChange('customMinutes', String(nextValue));
      return;
    }
    const currentExtra = Number(form.extraMinutes || 0);
    const nextExtra = Math.max(-10, Math.min(180, currentExtra + delta));
    handleFieldChange('extraMinutes', String(nextExtra));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const result = evaluateAndCommit(form, activeScenario, isCustomEdited);
    if (result) {
      const heading = document.getElementById('analysis-heading');
      heading?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleTriggerSimulatedEvent(simEvent) {
    try {
      const { scheduledArrival, scheduledDeparture } = buildScenarioTimestamps(form, referenceNow);
      const stepIndex = monitorHistory.filter((item) => item.id?.startsWith('sim-')).length + 1;
      const { nextForm, assessment: nextAssessment, historyEntry } = applySimulatedMonitorEvent({
        form,
        event: simEvent,
        scheduledArrival,
        scheduledDeparture,
        referenceNow,
        stepIndex,
      });
      setForm(nextForm);
      setIsCustomEdited(true);
      setHasSimulatedEdits(true);
      setAssessment(nextAssessment);
      setMonitorHistory((current) => [...current, historyEntry]);
      setFormError('');
    } catch (err) {
      setFormError(err.message || 'Could not apply simulated monitoring event.');
    }
  }

  function handleResetSimulation() {
    handleSelectScenario(activeScenario.id);
  }

  function handleSelectAlternative(alternative) {
    const nextForm = applySelectedAlternative({ form, alternative });
    setForm(nextForm);
    setIsCustomEdited(true);
    setSelectedAlternativeId(alternative.id);
    const nextAssessment = evaluateAndCommit(nextForm, activeScenario, true);
    if (nextAssessment) {
      setMonitorHistory((current) => [
        ...current,
        {
          id: `sim-alt-${current.length + 1}`,
          timeLabel: 'Onward updated',
          title: `Switched onward train to ${alternative.train} (simulated/manual)`,
          detail: `Departure ${nextAssessment.estimatedDepartureTimeLabel} IST · Usable buffer: ${
            nextAssessment.hasDisruption
              ? 'Disrupted'
              : `${Math.round(nextAssessment.remainingBufferMinutes)} min`
          }.`,
          bufferMinutes: nextAssessment.hasDisruption ? 0 : Math.round(nextAssessment.remainingBufferMinutes),
          tone: nextAssessment.tone,
          isSimulated: true,
        },
      ]);
    }
  }

  function handleRestoreOriginalOnward() {
    const restoredForm = {
      ...form,
      onwardTrain: activeScenario.form.onwardTrain,
      scheduledDepartureTime: activeScenario.form.scheduledDepartureTime,
      overnightDeparture: activeScenario.form.overnightDeparture,
      connectingDelay: activeScenario.form.connectingDelay,
      connectingStatus: activeScenario.form.connectingStatus,
    };
    setForm(restoredForm);
    setSelectedAlternativeId(null);
    evaluateAndCommit(restoredForm, activeScenario, true);
  }

  function handleAddCustomAlternative({ train, departureTime, delayMinutes, status, nextDay }) {
    const baseDate = form.travelDate || getIstDateString(referenceNow);
    const arrivalBaseMs = Date.parse(buildIstIso(baseDate, form.scheduledArrivalTime || '09:00'));
    const depDate = nextDay
      ? getIstDateString(new Date(arrivalBaseMs + 24 * 3600 * 1000))
      : baseDate;
    const departureIso = buildIstIso(depDate, departureTime);

    setCustomAlternatives((current) => [
      ...current,
      {
        id: `custom-${current.length + 1}-${departureTime}`,
        train,
        departureIso,
        destinationArrivalIso: null,
        delayMinutes: Number(delayMinutes || 0),
        status: status || 'SCHEDULED',
        isSample: false,
      },
    ]);
  }

  const alternatives = useMemo(() => {
    const combined = [...(activeScenario.sampleAlternatives || []), ...customAlternatives];
    return evaluateAlternatives({
      estimatedArrivalIso: assessment.estimatedArrivalIso,
      transferTimeMinutes: assessment.transferEstimate.totalMinutes,
      alternatives: combined,
    });
  }, [activeScenario, customAlternatives, assessment]);

  return (
    <ShellLayout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      alertCount={assessment.categorizedAlerts.totalCount}
      winterWatch={Boolean(activeScenario?.winterWatch)}
      isCustomEdited={isCustomEdited}
    >
      {activeTab === 'planner' ? (
        <PlannerView
          scenarios={scenarios}
          activeScenarioId={activeScenarioId}
          isCustomEdited={isCustomEdited}
          onSelectScenario={handleSelectScenario}
          form={form}
          onFieldChange={handleFieldChange}
          onAdjustTransferMinutes={handleAdjustTransferMinutes}
          onSubmit={handleSubmit}
          formError={formError}
          assessment={assessment}
          alternatives={alternatives}
          onOpenAlternatives={() => setActiveTab('alternatives')}
          onOpenMonitor={() => setActiveTab('monitor')}
          onOpenAlerts={() => setActiveTab('alerts')}
          activeScenario={activeScenario}
        />
      ) : null}

      {activeTab === 'monitor' ? (
        <JourneyMonitorView
          assessment={assessment}
          form={form}
          monitorHistory={monitorHistory}
          simulatedEvents={SIMULATED_MONITOR_EVENTS}
          hasSimulatedEdits={hasSimulatedEdits}
          onTriggerSimulatedEvent={handleTriggerSimulatedEvent}
          onResetSimulation={handleResetSimulation}
          onOpenAlternatives={() => setActiveTab('alternatives')}
          onOpenAlerts={() => setActiveTab('alerts')}
          onBackToPlanner={() => setActiveTab('planner')}
        />
      ) : null}

      {activeTab === 'alerts' ? (
        <RiskAlertsView
          assessment={assessment}
          form={form}
          winterWatch={Boolean(activeScenario?.winterWatch)}
          onOpenMonitor={() => setActiveTab('monitor')}
          onOpenAlternatives={() => setActiveTab('alternatives')}
          onBackToPlanner={() => setActiveTab('planner')}
        />
      ) : null}

      {activeTab === 'alternatives' ? (
        <AlternativesView
          assessment={assessment}
          form={form}
          alternatives={alternatives}
          destinationName={activeScenario?.destinationName}
          selectedAlternativeId={selectedAlternativeId}
          onSelectAlternative={handleSelectAlternative}
          onRestoreOriginalOnward={handleRestoreOriginalOnward}
          onAddCustomAlternative={handleAddCustomAlternative}
          onOpenMonitor={() => setActiveTab('monitor')}
          onBackToPlanner={() => setActiveTab('planner')}
        />
      ) : null}
    </ShellLayout>
  );
}

export default App;
