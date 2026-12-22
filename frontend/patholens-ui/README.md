# PathoLens frontend

This Angular app provides sign-in, the patient case list, and the OpenSeadragon slide viewer. See the [project README](../../README.md) for backend, database, and OpenSlide setup.

## Run locally

Use Node.js **24.15 or later in the 24.x series**. From this directory, run:

```powershell
npm ci
npm start
```

Open [http://localhost:4200](http://localhost:4200). The frontend uses `https://localhost:44363` for the API by default. Change `API_CONFIG.baseUrl` in [app.config.ts](src/app/core/config/app.config.ts) if your IIS Express port differs.

| Command | Purpose |
| --- | --- |
| `npm start` | Start the local Angular server |
| `npm run build` | Build the frontend for production |
| `npm test` | Run the Angular unit tests with Vitest |
