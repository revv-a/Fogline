# FogLine

A passenger-first Indian Railways connection-risk assistant built with React, Vite, and a framework-neutral risk domain module.

FogLine helps passengers answer four questions:

1. Will I make my connecting train?
2. How much transfer time do I have?
3. What should I do if the incoming train is delayed or disrupted?
4. Is there a safer alternative?

The product is designed for ordinary passengers, not railway operations analysts. The interface uses plain language, works cleanly on mobile and desktop, keeps all schedules in explicit IST (`+05:30`), and explains uncertainty instead of presenting unsupported precision.

## Current repository status

- **Frontend:** React 19 + Vite 8 passenger-first web application featuring four dedicated screens:
  - **Connection Planner** (`src/components/PlannerView.jsx`): Configure incoming/onward trains, IST arrival/departure times (including overnight transfers), station-tier transfer estimates with personal adjustments, and train statuses/update ages.
  - **Journey Monitor** (`src/components/JourneyMonitorView.jsx`): Track the active transfer, remaining usable buffer, delay/status history chart, and manually triggered **simulated** monitoring events.
  - **Risk Alerts** (`src/components/RiskAlertsView.jsx`): Separately view operational disruptions, ordinary delay/buffer warnings, and stale or unknown train-information warnings along with source and freshness metadata.
  - **Safer Alternatives** (`src/components/AlternativesView.jsx`): Compare illustrative sample departures or passenger-entered onward trains, and select an alternative to recalculate the active connection.
- **Domain & Utilities:**
  - `src/domain/risk-engine.mjs`: Core connection-risk math, status classification, and data-freshness checks.
  - `src/domain/transfer-estimator.mjs`: Station-tier transfer-time planning estimates and passenger adjustments (explicitly labelled as estimates).
  - `src/domain/connection-adapter.mjs`: Adapter linking UI state to `risk-engine.mjs`, categorized alerts, simulated monitoring updates, and alternative selection.
  - `src/utils/ist-time.mjs`: Explicit IST (`+05:30`) date/time parsing and formatting helpers.
  - `src/data/demo-scenarios.mjs`: Clearly labelled sample scenarios and deterministic simulated monitoring events (no live railway API).
  - `docs/PRODUCT_AND_RISK_DECISIONS.md`: Product and modelling decisions.

## Run locally

Requires Node.js 18 or later:

```bash
npm install
npm test
npm run dev
```

Build for production:

```bash
npm run build
```

## Modelling integrity

A probability is only meaningful when historical observations represent comparable trains, stations, routes, seasons and operating conditions. The engine marks estimates as not validated by default. FogLine does not display an unvalidated estimate as a dependable real-world probability.

Until appropriate data and chronological validation exist, FogLine uses transparent buffer-based explanations, heuristic transfer-time estimates, and clearly labelled demo/simulated data.

## Data and passenger safety

- Demo scenarios, sample alternatives, and simulated monitoring events are always labelled as simulated/sample, never live train updates.
- Do not assume a connecting train will wait.
- Do not infer or fabricate platform assignments.
- Treat cancellation, diversion, and short termination for either train as service disruptions, separate from ordinary delay buffer warnings.
- Show the data source, last update time (IST), data age, and historical sample size (`0 observations · Not validated`).
- Verify API access permissions, licences, rate limits, and terms before integrating any live railway data source.
