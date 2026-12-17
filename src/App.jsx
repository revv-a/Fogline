import { useMemo, useState } from 'react';
import {
  assessConnection,
  evaluateAlternatives,
} from './domain/connection-adapter.mjs';
import {
  buildScenarioTimestamps,
  getDemoScenarios,
} from './data/demo-scenarios.mjs';
import { buildIstIso, getIstDateString } from './utils/ist-time.mjs';
import { ShellLayout } from './components/ShellLayout.jsx';
import { PlannerView } from './components/PlannerView.jsx';
import { AlternativesView } from './components/AlternativesView.jsx';
import { UpdatesView } from './components/UpdatesView.jsx';

function runAssessmentForForm(form, scenario, isCustomEdited, referenceNow) {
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
    dataSource: isCustomEdited
      ? 'Passenger-edited inputs + sample scenario baseline (not live railway data)'
      : scenario.dataSource,
    historicalSampleSize: 0,
  });
}

function App() {
  const [referenceNow] = useState(() => new Date());
  const scenarios = useMemo(() => getDemoScenarios(referenceNow), [referenceNow]);

  const [activeTab, setActiveTab] = useState('planner');
  const [activeScenarioId, setActiveScenarioId] = useState(scenarios[0].id);
  const [isCustomEdited, setIsCustomEdited] = useState(false);
  const [form, setForm] = useState(() => ({ ...scenarios[0].form }));
  const [customAlternatives, setCustomAlternatives] = useState([]);
  const [formError, setFormError] = useState('');
  const [assessment, setAssessment] = useState(() =>
    runAssessmentForForm(scenarios[0].form, scenarios[0], false, referenceNow),
  );

  const activeScenario = useMemo(
    () => scenarios.find((s) => s.id === activeScenarioId) || scenarios[0],
    [scenarios, activeScenarioId],
  );

  function evaluateAndCommit(nextForm, nextScenario, nextEdited) {
    try {
      const nextAssessment = runAssessmentForForm(
        nextForm,
        nextScenario,
        nextEdited,
        referenceNow,
      );
      setAssessment(nextAssessment);
      setFormError('');
      return true;
    } catch (err) {
      setFormError(err.message || 'Please check your train times and values.');
      return false;
    }
  }

  function handleSelectScenario(scenarioId) {
    const chosen = scenarios.find((s) => s.id === scenarioId);
    if (!chosen) return;
    const freshForm = { ...chosen.form };
    setActiveScenarioId(chosen.id);
    setIsCustomEdited(false);
    setForm(freshForm);
    setCustomAlternatives([]);
    evaluateAndCommit(freshForm, chosen, false);
  }

  function handleFieldChange(key, value) {
    const nextForm = { ...form, [key]: value };
    setForm(nextForm);
    setIsCustomEdited(true);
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
    const ok = evaluateAndCommit(form, activeScenario, isCustomEdited);
    if (ok) {
      const heading = document.getElementById('analysis-heading');
      heading?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleAddCustomAlternative({ train, departureTime, nextDay }) {
    const baseDate = form.travelDate || getIstDateString(referenceNow);
    const arrivalBaseMs = Date.parse(buildIstIso(baseDate, form.scheduledArrivalTime || '09:00'));
    const depDate = nextDay
      ? getIstDateString(new Date(arrivalBaseMs + 24 * 3600 * 1000))
      : baseDate;
    const departureIso = buildIstIso(depDate, departureTime);

    setCustomAlternatives((current) => [
      ...current,
      {
        id: `custom-${Date.now()}-${current.length}`,
        train,
        departureIso,
        destinationArrivalIso: null,
        delayMinutes: 0,
        status: 'SCHEDULED',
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
      warningCount={assessment.warnings.length}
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
          onOpenUpdates={() => setActiveTab('updates')}
          activeScenario={activeScenario}
        />
      ) : null}

      {activeTab === 'alternatives' ? (
        <AlternativesView
          assessment={assessment}
          form={form}
          alternatives={alternatives}
          destinationName={activeScenario?.destinationName}
          onAddCustomAlternative={handleAddCustomAlternative}
          onBackToPlanner={() => setActiveTab('planner')}
        />
      ) : null}

      {activeTab === 'updates' ? (
        <UpdatesView
          assessment={assessment}
          form={form}
          activeScenario={activeScenario}
          isCustomEdited={isCustomEdited}
          winterWatch={Boolean(activeScenario?.winterWatch)}
          onOpenAlternatives={() => setActiveTab('alternatives')}
          onBackToPlanner={() => setActiveTab('planner')}
        />
      ) : null}
    </ShellLayout>
  );
}

export default App;
