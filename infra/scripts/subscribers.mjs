// Writes your Snail Mail subscribers to subscribers.csv (git ignores it).
//
//   npm run subscribers
//
// Uses the AWS CLI with your default credentials, read-only: it looks up the table name
// from the stack's outputs, then scans the table.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const aws = (...args) => JSON.parse(execFileSync('aws', [...args, '--output', 'json', '--region', 'us-east-1'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));

const outputs = aws('cloudformation', 'describe-stacks', '--stack-name', 'HarshaMathanSite').Stacks[0].Outputs;
const table = outputs.find((o) => o.OutputKey === 'SubscribersTable')?.OutputValue;
if (!table) throw new Error('No SubscribersTable output: is the newsletter deployed?');

const items = aws('dynamodb', 'scan', '--table-name', table).Items;
const when = (n) => (n ? new Date(Number(n)).toISOString().slice(0, 10) : '');
const rows = items
  .map((i) => ({ email: i.email.S, status: i.status?.S ?? '', signedUp: when(i.createdAt?.N), confirmed: when(i.confirmedAt?.N) }))
  .sort((a, b) => a.signedUp.localeCompare(b.signedUp));

writeFileSync('subscribers.csv', ['email,status,signed_up,confirmed', ...rows.map((r) => [r.email, r.status, r.signedUp, r.confirmed].join(','))].join('\n') + '\n');
const confirmed = rows.filter((r) => r.status === 'confirmed').length;
console.log(`${rows.length} sign-ups (${confirmed} confirmed, ${rows.length - confirmed} waiting to confirm) written to infra/subscribers.csv`);
