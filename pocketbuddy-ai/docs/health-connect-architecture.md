# Health Connect Sleep Integration Architecture

## Flow

1. Android WebView injects `HealthConnectBridge`.
2. `HealthConnectManager` requests Health Connect read permissions and reads `SleepSessionRecord` data.
3. Sleep sessions are normalized in the web client with steps, heart rate, activity, device metadata, and total duration.
4. The client sends the payload to `POST /api/wellness/health-connect/import` with the existing bearer token.
5. The backend normalizes records in `sleepDataService`, upserts MongoDB wellness history, and preserves sleep stage and device metadata.
6. Dashboard and Wellness trends read from `GET /api/wellness/trends` and sleep-specific endpoints under `/api/wellness/sleep/*`.
7. The burnout engine uses sleep duration and Health Connect sleep score as part of the burnout risk calculation.

## Demo Mode

When `window.HealthConnectBridge` is unavailable, `/api/wellness/health-connect/sync` returns realistic mock data. Saving demo data uses the same persistence path with `source: "mock"` and `healthConnect.isDemo: true`, so dashboard, history, and burnout calculations behave like the live integration without claiming the data is live.

## Security Notes

- Health data import endpoints are protected by the existing JWT middleware.
- The client sends only normalized sleep and wellness metrics, not raw Health Connect permission grants.
- Production deployments should serve the API over HTTPS and keep `MONGODB_URI` outside source control.
