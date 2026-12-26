// Snail Mail sign-ups, behind CloudFront at /api/*.
//
//   POST /api/subscribe     email (+ "company", a hidden field only bots fill in)
//   GET  /api/confirm       ?token=…   from the confirmation email
//   GET  /api/unsubscribe   ?token=…   from the link in every email
//   POST /api/unsubscribe   ?token=…   one-click unsubscribe from mail apps (RFC 8058)
//
// Double opt-in: an address is only added once its owner clicks the link we send it.
// Unsubscribing deletes the address.
import { randomBytes } from 'node:crypto';
import { DeleteItemCommand, DynamoDBClient, GetItemCommand, PutItemCommand, QueryCommand, UpdateItemCommand } from '@aws-sdk/client-dynamodb';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';

const db = new DynamoDBClient({});
const ses = new SESv2Client({});
const { TABLE_NAME, TOKEN_INDEX, SITE_URL, FROM_ADDRESS, NEWSLETTER_NAME, REPLY_TO } = process.env;

const RESEND_AFTER_MS = 10 * 60 * 1000; // don't send a second confirmation email within 10 minutes
const EMAIL = /^[^\s@<>()[\]\\,;:"]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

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

async function findByToken(token) {
  if (!token || !/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const res = await db.send(new QueryCommand({
    TableName: TABLE_NAME,
    IndexName: TOKEN_INDEX,
    KeyConditionExpression: '#t = :t',
    ExpressionAttributeNames: { '#t': 'token' },
    ExpressionAttributeValues: { ':t': { S: token } },
    Limit: 1,
  }));
  return res.Items?.[0]?.email?.S ?? null;
}

async function sendConfirmation(email, token) {
  const link = `${SITE_URL}/api/confirm?token=${token}`;
  const text = [
    'Hi,',
    '',
    `Someone, hopefully you, asked to get ${NEWSLETTER_NAME} from harshamathan.com.`,
    'Please confirm with this link:',
    '',
    link,
    '',
    "If it wasn't you, ignore this email and you won't hear from me again.",
    '',
    'Harsha',
  ].join('\n');
  const html = `<p>Hi,</p>
<p>Someone, hopefully you, asked to get <strong>${NEWSLETTER_NAME}</strong> from harshamathan.com.</p>
<p><a href="${link}" style="display:inline-block;padding:12px 20px;background:#0B5D6B;color:#ffffff;border-radius:10px;text-decoration:none;font-weight:600">Confirm my subscription</a></p>
<p>If it wasn't you, ignore this email and you won't hear from me again.</p>
<p>Harsha</p>`;
  await ses.send(new SendEmailCommand({
    FromEmailAddress: FROM_ADDRESS,
    Destination: { ToAddresses: [email] },
    ...(REPLY_TO && { ReplyToAddresses: [REPLY_TO] }),
    Content: {
      Simple: {
        Subject: { Data: `Confirm your ${NEWSLETTER_NAME} subscription` },
        Body: { Text: { Data: text }, Html: { Data: html } },
      },
    },
  }));
}

async function subscribe(event) {
  const { fields, fromForm } = readBody(event);
  const done = () => (fromForm ? redirect('/newsletter/check-your-inbox/') : json(200, { ok: true }));

  // Bots fill in every field; people never see this one.
  if (fields.company) return done();

  const email = String(fields.email || '').trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) {
    return fromForm ? redirect('/newsletter/link-problem/') : json(400, { ok: false, error: 'Please enter a valid email address.' });
  }

  const existing = (await db.send(new GetItemCommand({ TableName: TABLE_NAME, Key: { email: { S: email } } }))).Item;
  // Same answer whether or not the address is already subscribed, so the form can't be used to look people up.
  if (existing?.status?.S === 'confirmed') return done();
  if (existing && Date.now() - Number(existing.lastSentAt?.N || 0) < RESEND_AFTER_MS) return done();

  const now = Date.now();
  const token = existing?.token?.S || randomBytes(24).toString('base64url');
  await db.send(new PutItemCommand({
    TableName: TABLE_NAME,
    Item: {
      email: { S: email },
      status: { S: 'pending' },
      token: { S: token },
      createdAt: { N: String(Number(existing?.createdAt?.N) || now) },
      lastSentAt: { N: String(now) },
    },
  }));
  await sendConfirmation(email, token);
  return done();
}

async function confirm(event) {
  const email = await findByToken(event.queryStringParameters?.token);
  if (!email) return redirect('/newsletter/link-problem/');
  await db.send(new UpdateItemCommand({
    TableName: TABLE_NAME,
    Key: { email: { S: email } },
    UpdateExpression: 'SET #s = :c, confirmedAt = if_not_exists(confirmedAt, :now)',
    ExpressionAttributeNames: { '#s': 'status' },
    ExpressionAttributeValues: { ':c': { S: 'confirmed' }, ':now': { N: String(Date.now()) } },
  }));
  return redirect('/newsletter/confirmed/');
}

async function unsubscribe(event, oneClick) {
  const email = await findByToken(event.queryStringParameters?.token);
  if (email) await db.send(new DeleteItemCommand({ TableName: TABLE_NAME, Key: { email: { S: email } } }));
  if (oneClick) return json(200, { ok: true });
  return redirect(email ? '/newsletter/unsubscribed/' : '/newsletter/link-problem/');
}

export async function handler(event) {
  const route = event.routeKey;
  try {
    if (route === 'POST /api/subscribe') return await subscribe(event);
    if (route === 'GET /api/confirm') return await confirm(event);
    if (route === 'GET /api/unsubscribe') return await unsubscribe(event, false);
    if (route === 'POST /api/unsubscribe') return await unsubscribe(event, true);
    return json(400, { ok: false, error: 'Unknown request.' });
  } catch (err) {
    // The error name only: SES messages can contain the subscriber's address.
    console.error(JSON.stringify({ route, error: err.name }));
    return json(500, { ok: false, error: 'Something went wrong. Please try again later.' });
  }
}
