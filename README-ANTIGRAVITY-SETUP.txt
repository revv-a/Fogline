FOGLINE FRONTEND FOUNDATION

1. Extract the ZIP into C:\Users\Saloni\Fogline and choose to merge folders. Keep the existing .git folder and existing package-lock.json. Do not copy this ZIP's files over package.json.
2. In PowerShell, from C:\Users\Saloni\Fogline, run:

   npm pkg set scripts.dev="vite" scripts.build="vite build" scripts.preview="vite preview"
   npm install
   npm test
   npm run build
   npm run dev

3. Open the localhost URL printed by Vite (normally http://localhost:5173).
4. Open C:\Users\Saloni\Fogline as the project in Antigravity. Read docs/ANTIGRAVITY_FIRST_SESSION.md for the first task prompt.

The ZIP contains the React/Vite entry files, passenger-first planner screen, CSS, the existing domain engine and tests, and Antigravity guidance. It does not contain node_modules, .git, or a lockfile.
