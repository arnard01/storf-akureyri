# Setup / go-live

1. Create a Google Sheet. Add tabs named exactly: `Störf`, `Vinnuveitendur`, `_state`.
   - Put header rows in `Störf` and `Vinnuveitendur` matching JOB_COLUMNS / EMP_COLUMNS order.
   - Leave `_state` empty (the tool writes cell A1).
2. Share the Sheet (Editor) with your Google **service account** email (the `client_email`
   value inside your service-account JSON key file).
3. Reuse the existing GCP project's **Places API** key (or mint a fresh restricted key).
4. Create an **Anthropic API key** for the Haiku classifier.
5. Make the GitHub repo **public**. Add 4 repo **Secrets**:
   `GOOGLE_MAPS_API_KEY`, `GOOGLE_SHEETS_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON`, `ANTHROPIC_API_KEY`.
6. Replace `OWNER` in `config/settings.ts` userAgent with the real GitHub owner/repo.
7. Dry run locally: set the 4 env vars, then `npm run start:dry` (no writes).
8. Manual first live run: Actions → `run` → "Run workflow". Confirm rows land in both tabs.
9. Add header/"NEW" conditional formatting in the Sheet by hand (cosmetic; the tool sets the `isNew` cell to `NEW`).
