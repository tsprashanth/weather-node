# Weather Forecast Service (Node.js)

A simple HTTP service that returns today's weather forecast for a given latitude/longitude, using the [National Weather Service API](https://www.weather.gov/documentation/services-web-api) as the data source.

## Prerequisites

- **Node.js 18+** (uses built-in `fetch` and `node:test`)

## Setup & Run

```bash
npm install
npm start
```

The server starts on **port 8080** (override with `PORT` env var).

## Usage

```bash
curl "http://localhost:8080/forecast?latitude=39.7456&longitude=-97.0892"
```

**Response:**
```json
{
  "latitude": 39.7456,
  "longitude": -97.0892,
  "shortForecast": "Mostly Sunny",
  "temperatureF": 72,
  "temperatureCharacterization": "moderate"
}
```

**Note:** The NWS API only covers **US locations**. Coordinates outside the US will return an error.

## Temperature Characterization

| Range         | Label    |
|---------------|----------|
| >= 85°F       | hot      |
| 51°F – 84°F  | moderate |
| <= 50°F       | cold     |

## Running Tests

```bash
npm test
```

Uses Node's built-in test runner (`node:test`) — no test framework dependency needed.

## Design Decisions & Shortcuts

- **Express + built-in fetch**: Minimal dependencies. Express for routing; Node 18's native `fetch` for HTTP calls to NWS (no axios/node-fetch needed).
- **Zero-dep testing**: Uses `node:test` and `node:assert` so the only runtime dependency is Express.
- **No caching**: The `/points` lookup from NWS is effectively static for a given coordinate and should be cached. Forecasts update hourly and could benefit from a short TTL cache. Skipped for simplicity.
- **No retries / circuit breaker**: The NWS API can be intermittent. A production service would add retry logic with exponential backoff.
- **First period = "today"**: We return the first forecast period, which is the current or next upcoming period (e.g. "Today", "This Afternoon", "Tonight"). A more robust version might let callers specify which period they want.
- **No auth/rate-limiting** on our own endpoint.
- **Temperature thresholds** are subjective — 85°F/50°F seemed reasonable as general-purpose breakpoints.
- **Single process**: Production would use `cluster` module or a process manager like PM2.
