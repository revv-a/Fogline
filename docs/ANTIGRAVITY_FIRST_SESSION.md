# Antigravity: first session for FogLine

## Open the correct local repository

Open the folder `C:\Users\Saloni\Fogline` in Antigravity. Trust the workspace when prompted. Do not open the similarly named OneDrive folder; the Git repository is the folder containing `.git`.

## First run

In the integrated terminal:

    npm install
    npm test
    npm run dev

Open the local URL printed by Vite (normally http://localhost:5173).

For a production check:

    npm run build

## Working agreement for the agent

- Read `README.md`, `docs/PRODUCT_AND_RISK_DECISIONS.md`, and `src/domain/risk-engine.mjs` before editing.
- Preserve the existing risk engine and tests. Do not rewrite the maths to make a UI demo easier.
- Work in small, reviewable increments. Show a plan before a multi-file change.
- Run `npm test` and `npm run build` after relevant changes.
- Do not invent a live train API, historical dataset, platform assignment, model accuracy, or probability.
- Keep simulated values visibly labelled as sample/demo data.
- Never show a probability as validated unless the data and chronological validation actually support it.
- Keep passenger-facing wording simple. Avoid analyst terms such as CDF, quantile, or distribution in the primary interface.
- Design mobile-first, retain the dark navy/cyan visual direction, and provide accessible labels, focus states and keyboard operation.
- Do not add authentication, payments, maps, or live scraping in the first frontend pass.

## First prompt

Read the project docs and inspect the current code. The Vite/React foundation has a passenger-first connection planner and uses the existing risk engine only for supported calculations. First audit the app for correctness, accessibility, responsive layout and missing behaviours. Do not replace the visual design or rewrite the risk engine. Make a concise implementation plan, then fix only clear issues in the planner. Run the existing tests and production build, report exact results, and list assumptions that still use demo data.
