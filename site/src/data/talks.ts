// Talks and community sessions, newest first.
export interface Talk {
  event: string;
  where: string;
  date: string; // e.g. "December 2026"
  sessions?: Array<{ title: string; detail?: string }>;
  /** A write-up, slides or recording. */
  link?: { href: string; label: string };
}

export const TALKS: Talk[] = [
  {
    event: 'AWS re:Invent 2026',
    where: 'Las Vegas · two community meetups',
    date: 'December 2026',
    sessions: [
      { title: 'AI Agents for Data Pipelines: From Alerts to Safe Recovery', detail: 'COM350 · MGM Grand, Content Hub' },
      { title: 'Same Query, Different Results: AI Agents for Migration Validation', detail: 'COM362 · Caesars Palace, Content Hub' },
    ],
  },
  { event: 'AWS Builder Loft', where: 'Contributor', date: '2026' },
  {
    event: 'AWS Data Day',
    where: 'Amazon, Hyderabad',
    date: 'November 2025',
    sessions: [{ title: 'Our SQL Server to Snowflake migration journey using AWS DMS: best practices, pitfalls and lessons learned' }],
    link: { href: '/writing/my-experience-as-a-speaker-at-amazon-hyderabad/', label: 'My write-up' },
  },
];
