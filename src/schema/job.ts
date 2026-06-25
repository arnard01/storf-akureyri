export interface JobRow {
  id: string;          // `${source}:${externalId}`
  source: string;
  firstSeen: string;   // ISO date of first sighting
  lastSeen: string;
  isNew: string;       // 'NEW' | ''
  title: string;
  employer: string;
  location: string;
  posted: string;
  deadline: string;
  roleFit: string;     // 'accounting'|'architecture'|'office'|'other'|'unclassified'
  language: string;    // 'icelandic-required'|'english-ok'|'unclear'|''
  summary: string;
  url: string;
  status: string;      // OWNER
  notes: string;       // OWNER
}

export const JOB_OWNER: (keyof JobRow)[] = ['status', 'notes'];

export const JOB_COLUMNS: (keyof JobRow)[] = [
  'id', 'source', 'firstSeen', 'lastSeen', 'isNew', 'title', 'employer', 'location',
  'posted', 'deadline', 'roleFit', 'language', 'summary', 'url', 'status', 'notes',
];

export function emptyJobRow(): JobRow {
  return {
    id: '', source: '', firstSeen: '', lastSeen: '', isNew: '', title: '', employer: '',
    location: '', posted: '', deadline: '', roleFit: '', language: '', summary: '', url: '',
    status: '', notes: '',
  };
}
