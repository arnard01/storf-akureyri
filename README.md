# storf-akureyri

A personal job-search list-builder for Akureyri.

## Setup

**See [`docs/SETUP.md`](docs/SETUP.md)** for the complete go-live checklist.

### Required Environment Variables

Create a `.env` file with the following secrets:

- `GOOGLE_MAPS_API_KEY` — API key for Google Maps access
- `GOOGLE_SHEETS_ID` — Google Sheets ID for output
- `GOOGLE_SERVICE_ACCOUNT_JSON` — Google Service Account JSON credentials
- `ANTHROPIC_API_KEY` — API key for Claude AI (Haiku classifier)

The repo includes a daily GitHub Actions workflow (`.github/workflows/run.yml`) that runs at 07:00 UTC and automatically refreshes the job list. The workflow requires these 4 secrets to be configured in the GitHub repo settings.

### Installation

```bash
npm install
```

## Usage

### Dry Run

```bash
npm run start:dry
```

### Start

```bash
npm start
```

## Development

```bash
npm test
npm run typecheck
```
