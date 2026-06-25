export interface EmployerCategory { label: 'accounting' | 'architecture' | 'office'; queries: string[]; }

export const EMPLOYER_CATEGORIES: EmployerCategory[] = [
  { label: 'accounting',  queries: ['endurskoðun Akureyri', 'bókhaldsþjónusta Akureyri', 'endurskoðendur Akureyri'] },
  { label: 'architecture', queries: ['arkitektastofa Akureyri', 'teiknistofa Akureyri'] },
  { label: 'office',       queries: ['verkfræðistofa Akureyri', 'lögmannsstofa Akureyri', 'skrifstofa Akureyri'] },
];
