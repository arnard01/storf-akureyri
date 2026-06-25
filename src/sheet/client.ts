import { google } from 'googleapis';
import { JOB_COLUMNS, JOB_OWNER, type JobRow, emptyJobRow } from '../schema/job';
import { EMP_COLUMNS, EMP_OWNER, type EmployerRow, emptyEmployerRow } from '../schema/employer';

const JOBS = 'Störf';
const EMPLOYERS = 'Vinnuveitendur';
const STATE = '_state';

export interface SheetState { lastRunAt: string; classifierCache: Record<string, unknown>; }

export interface SheetClient {
  readJobs(): Promise<JobRow[]>;
  appendJobs(rows: JobRow[]): Promise<void>;
  enrichJobs(updates: { rowIndex: number; patch: Partial<JobRow> }[]): Promise<void>;
  readEmployers(): Promise<EmployerRow[]>;
  appendEmployers(rows: EmployerRow[]): Promise<void>;
  enrichEmployers(updates: { rowIndex: number; patch: Partial<EmployerRow> }[]): Promise<void>;
  readState(): Promise<SheetState | null>;
  writeState(s: SheetState): Promise<void>;
}

const colLetter = (i: number): string =>
  i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(64 + Math.floor(i / 26)) + String.fromCharCode(65 + (i % 26));

export class GoogleSheetClient implements SheetClient {
  private sheets;
  constructor(private spreadsheetId: string, serviceAccountJson: string) {
    const creds = JSON.parse(serviceAccountJson);
    const auth = new google.auth.GoogleAuth({ credentials: creds, scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
    this.sheets = google.sheets({ version: 'v4', auth });
  }

  private async read<T>(tab: string, columns: string[], empty: () => T): Promise<T[]> {
    const res = await this.sheets.spreadsheets.values.get({
      spreadsheetId: this.spreadsheetId, range: `${tab}!A2:ZZ` });
    return (res.data.values ?? []).map(cells => {
      const r = empty() as any;
      columns.forEach((k, i) => { r[k] = cells[i] ?? r[k]; });
      return r as T;
    });
  }

  private async append<T>(tab: string, columns: string[], rows: T[]): Promise<void> {
    if (!rows.length) return;
    const values = rows.map(r => columns.map(k => (r as any)[k] ?? ''));
    await this.sheets.spreadsheets.values.append({
      spreadsheetId: this.spreadsheetId, range: `${tab}!A1`,
      valueInputOption: 'RAW', requestBody: { values } });
  }

  private async enrich<T>(tab: string, columns: string[], owner: string[],
      updates: { rowIndex: number; patch: Partial<T> }[]): Promise<void> {
    const data = updates.flatMap(({ rowIndex, patch }) => {
      const sheetRow = rowIndex + 2;
      return (Object.keys(patch) as string[])
        .filter(k => !owner.includes(k))
        .map(k => ({ k, col: columns.indexOf(k) }))
        .filter(({ col }) => col >= 0)
        .map(({ k, col }) => ({ range: `${tab}!${colLetter(col)}${sheetRow}`, values: [[(patch as any)[k]]] }));
    });
    const CHUNK = 1000;
    for (let i = 0; i < data.length; i += CHUNK) {
      await this.sheets.spreadsheets.values.batchUpdate({
        spreadsheetId: this.spreadsheetId,
        requestBody: { valueInputOption: 'RAW', data: data.slice(i, i + CHUNK) } });
    }
  }

  readJobs() { return this.read<JobRow>(JOBS, JOB_COLUMNS as string[], emptyJobRow); }
  appendJobs(rows: JobRow[]) { return this.append(JOBS, JOB_COLUMNS as string[], rows); }
  enrichJobs(u: { rowIndex: number; patch: Partial<JobRow> }[]) { return this.enrich(JOBS, JOB_COLUMNS as string[], JOB_OWNER as string[], u); }
  readEmployers() { return this.read<EmployerRow>(EMPLOYERS, EMP_COLUMNS as string[], emptyEmployerRow); }
  appendEmployers(rows: EmployerRow[]) { return this.append(EMPLOYERS, EMP_COLUMNS as string[], rows); }
  enrichEmployers(u: { rowIndex: number; patch: Partial<EmployerRow> }[]) { return this.enrich(EMPLOYERS, EMP_COLUMNS as string[], EMP_OWNER as string[], u); }

  async readState(): Promise<SheetState | null> {
    const res = await this.sheets.spreadsheets.values.get({ spreadsheetId: this.spreadsheetId, range: `${STATE}!A1` });
    const cell = res.data.values?.[0]?.[0];
    return cell ? JSON.parse(cell) as SheetState : null;
  }
  async writeState(s: SheetState): Promise<void> {
    await this.sheets.spreadsheets.values.update({ spreadsheetId: this.spreadsheetId, range: `${STATE}!A1`,
      valueInputOption: 'RAW', requestBody: { values: [[JSON.stringify(s)]] } });
  }
}
