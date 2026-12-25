// Talks and community sessions, newest first.
export interface Talk {
  event: string;
  where: string;
  date: string; // e.g. "December 2026"
  title?: string;
  /** A write-up, slides or recording. */
  link?: { href: string; label: string };
}

export const TALKS: Talk[] = [
  { event: 'AWS re:Invent 2026', where: 'Las Vegas · two sessions', date: 'December 2026' },
  { event: 'AWS Loft India', where: 'Community sessions', date: '2026' },
  {
    event: 'AWS Data Day',
    where: 'Amazon, Hyderabad',
    date: 'November 2025',
    title: 'Our SQL Server to Snowflake migration journey using AWS DMS: best practices, pitfalls and lessons learned',
    link: { href: '/writing/my-experience-as-a-speaker-at-amazon-hyderabad/', label: 'My write-up' },
  },
];
