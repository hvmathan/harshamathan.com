// Free 1:1 mentorship applications, behind CloudFront at /api/*.
//
//   POST /api/mentorship   the application form (+ "company", a hidden field only bots fill in)
//
// Saves the application, emails it to hello@ (reply-to: the applicant), and sends the
// applicant a short note to say it arrived. Each application is deleted after six months (DynamoDB TTL).
import { DynamoDBClient, GetItemCommand, PutItemCommand } from '@aws-sdk/client-dynamodb';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';

const db = new DynamoDBClient({});
const ses = new SESv2Client({});
const { TABLE_NAME, SITE_URL, FROM_ADDRESS, NOTIFY_TO, REPLY_TO } = process.env;

const DAY_MS = 24 * 60 * 60 * 1000;
const REAPPLY_AFTER_MS = 30 * DAY_MS; // one application per address per month
const KEEP_FOR_MS = 182 * DAY_MS; // about six months
const EMAIL = /^[^\s@<>()[\]\\,;:"]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
const AREAS = { aws: 'AWS', data: 'Data Engineering', ai: 'AI', unsure: 'Not sure yet' };

// [field, label, required, max length]
const FIELDS = [
  ['name', 'Name', true, 100],
  ['today', 'Where are you today?', true, 1500],
  ['goal', 'Stuck on / goal for the month', true, 2000],
  ['why', 'Why mentorship, and why now?', true, 2000],
  ['timezone', 'Time zone and weekend availability', true, 300],
  ['links', 'LinkedIn or GitHub', false, 300],
];

const json = (statusCode, body) => ({ statusCode, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify(body) });
const redirect = (path) => ({ statusCode: 303, headers: { location: `${SITE_URL}${path}`, 'cache-control': 'no-store' } });

function readBody(event) {
  const raw = event.body ? (event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body) : '';
  const type = (event.headers?.['content-type'] || '').toLowerCase();
  if (type.includes('application/json')) {
    try { return { fields: JSON.parse(raw) || {}, fromForm: false }; } catch { return { fields: {}, fromForm: false }; }
  }
  return { fields: Object.fromEntries(new URLSearchParams(raw)), fromForm: true };
}

// Trim, drop control characters (keeping new lines), and normalise line endings.
const clean = (v) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').trim();
const oneLine = (v) => v.replace(/\s+/g, ' ');

function validate(fields) {
  const app = {};
  for (const [key, label, required, max] of FIELDS) {
    const value = clean(fields[key]);
    if (required && !value) return { error: `Please fill in: ${label}` };
    if (value.length > max) return { error: `"${label}" is too long (up to ${max} characters, please).` };
    app[key] = key === 'name' || key === 'timezone' || key === 'links' ? oneLine(value) : value;
  }
  const email = clean(fields.email).toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return { error: 'Please enter a valid email address.' };
  const area = clean(fields.area);
  if (!AREAS[area]) return { error: 'Please pick an area.' };
  if (!['yes', 'on', 'true'].includes(clean(fields.commit).toLowerCase())) {
    return { error: 'Please confirm you can give about four hours a week for the month.' };
  }
  return { app: { ...app, email, area } };
}

async function notifyOwner(app) {
  const text = [
    `New mentorship application from ${app.name}`,
    '',
    `Email: ${app.email}`,
    `Area: ${AREAS[app.area]}`,
    `Time zone and availability: ${app.timezone}`,
    `Links: ${app.links || '(none)'}`,
    'Can commit about four hours a week: yes',
    '',
    'Where are you today?',
    app.today,
    '',
    'What are you stuck on, or where would you like to be by the end of the month?',
    app.goal,
    '',
    'Why mentorship, and why now?',
    app.why,
    '',
    '(Reply to this email to write to the applicant.)',
  ].join('\n');
  await ses.send(new SendEmailCommand({
    FromEmailAddress: FROM_ADDRESS,
    Destination: { ToAddresses: [NOTIFY_TO] },
    ReplyToAddresses: [app.email],
    Content: {
      Simple: {
        Subject: { Data: `Mentorship application: ${app.name.slice(0, 60)} (${AREAS[app.area]})` },
        Body: { Text: { Data: text } },
      },
    },
  }));
}

// Fixed wording only: nothing the applicant typed goes into this email, so the form can't be
// used to send someone else a message of the sender's choosing.
async function thankApplicant(email) {
  const text = [
    'Hi,',
    '',
    'Thank you for applying for free 1:1 mentorship on harshamathan.com. Your application has arrived.',
    '',
    "I read every application myself, and I'll reply within two weeks either way.",
    '',
    "If you didn't apply, someone may have used your address by mistake. You can ignore this email.",
    '',
    'Harsha',
  ].join('\n');
  await ses.send(new SendEmailCommand({
    FromEmailAddress: FROM_ADDRESS,
    Destination: { ToAddresses: [email] },
    ReplyToAddresses: [REPLY_TO],
    Content: {
      Simple: {
        Subject: { Data: 'Your mentorship application has arrived' },
        Body: { Text: { Data: text } },
      },
    },
  }));
}

async function apply(event) {
  const { fields, fromForm } = readBody(event);
  const done = () => (fromForm ? redirect('/mentorship/thanks/') : json(200, { ok: true }));
  const fail = (error) => (fromForm ? redirect('/mentorship/problem/') : json(400, { ok: false, error }));

  // Bots fill in every field; people never see this one.
  if (fields.company) return done();

  const { app, error } = validate(fields);
  if (error) return fail(error);

  // One application per address a month. Same answer either way, so nobody can use the form
  // to find out whether someone has applied, or to fill a stranger's inbox.
  const existing = (await db.send(new GetItemCommand({ TableName: TABLE_NAME, Key: { email: { S: app.email } } }))).Item;
  if (existing && Date.now() - Number(existing.submittedAt?.N || 0) < REAPPLY_AFTER_MS) return done();

  const now = Date.now();
  const item = {
    email: { S: app.email },
    status: { S: 'new' },
    submittedAt: { N: String(now) },
    expiresAt: { N: String(Math.floor((now + KEEP_FOR_MS) / 1000)) },
    area: { S: app.area },
  };
  for (const [key] of FIELDS) if (app[key]) item[key] = { S: app[key] };

  // Email the owner first: if that fails, nothing is saved, so the applicant can simply try again.
  await notifyOwner(app);
  await db.send(new PutItemCommand({ TableName: TABLE_NAME, Item: item }));
  try {
    await thankApplicant(app.email);
  } catch (err) {
    // The application is safe; only the courtesy note failed.
    console.error(JSON.stringify({ route: 'thank-applicant', error: err.name }));
  }
  return done();
}

export async function handler(event) {
  const route = event.routeKey;
  try {
    if (route === 'POST /api/mentorship') return await apply(event);
    return json(400, { ok: false, error: 'Unknown request.' });
  } catch (err) {
    // The error name only: SES messages can contain the applicant's address.
    console.error(JSON.stringify({ route, error: err.name }));
    return json(500, { ok: false, error: 'Something went wrong. Please try again later.' });
  }
}
