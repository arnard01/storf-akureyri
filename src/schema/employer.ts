export interface EmployerRow {
  id: string;          // Places place_id
  firstSeen: string;
  lastSeen: string;
  isNew: string;       // 'NEW' | ''
  name: string;
  category: string;    // 'accounting'|'architecture'|'office'
  address: string;
  phone: string;
  website: string;
  mapsUrl: string;
  status: string;      // OWNER
  notes: string;       // OWNER
  contacted: string;   // OWNER
}

export const EMP_OWNER: (keyof EmployerRow)[] = ['status', 'notes', 'contacted'];

export const EMP_COLUMNS: (keyof EmployerRow)[] = [
  'id', 'firstSeen', 'lastSeen', 'isNew', 'name', 'category', 'address', 'phone',
  'website', 'mapsUrl', 'status', 'notes', 'contacted',
];

export function emptyEmployerRow(): EmployerRow {
  return {
    id: '', firstSeen: '', lastSeen: '', isNew: '', name: '', category: '', address: '',
    phone: '', website: '', mapsUrl: '', status: '', notes: '', contacted: '',
  };
}
