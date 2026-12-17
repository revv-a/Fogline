# FogLine: Product and risk-engine decisions

These are the current engineering decisions based on the Perplexity, Claude and Grok research reviews. They are project decisions, not claims that every proposed model has already been empirically validated.

## Product principles

- Build for ordinary Indian train passengers, not railway analysts.
- Design mobile-first, in plain language, around four questions: Will I make my connection? How much time do I have? What should I do if delayed? Is there a safer alternative?
- Keep the existing dark navy/cyan visual identity, but simplify the information architecture and wording.
- Track trains and the passenger's planned journey; do not secretly track a passenger's physical location.
- Keep operational/developer tooling separate from the passenger experience.

## Core variables

- `G`: full scheduled gap between incoming arrival and connecting departure.
- `T`: estimated transfer time required by this passenger at this station.
- `S = G - T`: usable scheduled slack.
- `X`: incoming train arrival delay.
- `Y`: connecting train departure delay.

The passenger makes the connection when:

`X + T - Y <= G`

Therefore:

`P(miss) = P(X + T - Y > G)`

For the first historical baseline, use empirical frequencies. With incoming-train-only samples, the estimate is the share of comparable runs where `X > G - T`; this explicitly assumes the connecting train departs on schedule. With paired historical observations, evaluate `X + T - Y > G` for each paired sample so the observed relationship between train delays is preserved.

## Live monitoring

Separate observed current delays from additional delay still to come. Estimate additional delay using samples conditional on comparable current-delay bucket, route progress, train/route context and operating regime. Do not apply an unconditional remaining-delay distribution as though current and future delay were independent.

## Transfer-time estimation

- Transfer time is station- and passenger-dependent, not one universal constant.
- Begin with transparent station-tier estimates where validated station data is unavailable.
- Allow passengers to add time for luggage, mobility/accessibility needs or other constraints.
- Represent platform uncertainty. Recalculate only when new, verified platform information arrives; do not invent platform assignments.

## Operational cases

Treat the following as explicit conditions or disruptions:

- Platform changes and station works.
- Fog/seasonal disruption and route congestion.
- Stale or inconsistent train information.
- Connecting-train delay.
- Cancellation, diversion and short termination.
- Near-zero or negative remaining transfer slack.
- Accessibility constraints, long inter-platform walks and unavailable lifts/escalators.

Never assume the connecting train will wait.

## Passenger-facing output

Show connection risk separately from prediction confidence. Explain the available buffer, required transfer time, train delays, sample size, source and last update. Sample count is not a confidence interval and does not prove calibration. Do not display invented precise probabilities as real. Until data and chronological validation are available, use a buffer-based warning and label all simulated information clearly.

## Data policy

- Simulated data is acceptable for development and demos only when clearly labelled.
- A public webpage is not automatically permission to scrape or redistribute its data.
- Verify source terms, access permissions, licensing, rate limits, update cadence and reliability before integration.
- Do not treat a dataset labelled “15 minutes late” as a missed-connection outcome dataset.
- Keep live data optional; the MVP must work without a live API.

## Validation plan

Use a chronological holdout, training on earlier observations and testing on later observations. Compare against a simple buffer-only baseline. Evaluate probability quality with Brier score, log loss and calibration plots, not accuracy alone. Do not mark model estimates as validated until this evaluation supports that claim.
