# FogLine

A passenger-first Indian Railways connection-risk assistant.

FogLine helps passengers answer four questions:

1. Will I make my connecting train?
2. How much transfer time do I have?
3. What should I do if the incoming train is delayed?
4. Is there a safer alternative?

The product is designed for ordinary passengers, not railway operations analysts. The interface should use plain language, work well on mobile, and explain uncertainty instead of presenting unsupported precision.

## Current repository status

This is the initial, framework-neutral foundation. It contains the connection-risk domain module and its tests. The passenger UI, backend and railway data integrations are not wired up yet. We should choose the application stack after confirming the intended implementation path from the Figma prototype.

## Risk engine

- `src/domain/risk-engine.mjs` contains the calculations.
- `test/risk-engine.test.mjs` contains automated tests.
- `docs/PRODUCT_AND_RISK_DECISIONS.md` records the product and modelling decisions.

### Run tests

Requires Node.js 18 or later:

```bash
npm test
```

## Modelling integrity

A probability is only meaningful when historical observations represent comparable trains, stations, routes, seasons and operating conditions. The engine marks estimates as not validated by default. Do not display an unvalidated estimate as a dependable real-world probability.

Until appropriate data and chronological validation exist, use transparent buffer-based explanations and clearly labelled demo data.

## Data and passenger safety

- Demo/simulated data must always be labelled as such.
- Do not assume a connecting train will wait.
- Do not infer platform assignments when they are unavailable.
- Treat cancellation, diversion and short termination as service disruptions, not ordinary delay probabilities.
- Show the data source, last update, data age and sample size.
- Verify API access permissions, licences, rate limits and terms before integrating any railway data source.
