// Forwards mail sent to hello@<domain> to a personal inbox.
//
// SES receives the message, saves it to S3 and then invokes this function. We read the raw
// message, make it safe to resend from our own domain, and send it on with SES:
//   - From becomes "<sender's name> via <domain>" <hello@<domain>>. SES may only send as our
//     own domain, and this keeps SPF, DKIM and DMARC passing at the personal inbox.
//   - Reply-To is set to the original sender (unless the message already has one), so pressing
//     Reply answers the real person.
//   - Headers that would break or confuse the resent message are removed (old DKIM signatures,
//     Return-Path, Sender, Message-ID).
// Spam, viruses and mail that fails DMARC with a reject policy are dropped, not forwarded.
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';

const s3 = new S3Client({});
const ses = new SESv2Client({});
const { BUCKET, PREFIX, FROM_ADDRESS, FORWARD_TO, SITE_NAME } = process.env;

const DROP_HEADERS = new Set(['return-path', 'sender', 'message-id', 'dkim-signature', 'domainkey-signature', 'x-ses-dkim-signature']);

/** Splits a raw message into its header lines (folded lines kept together) and its body. */
export function splitMessage(raw) {
  const match = raw.match(/\r?\n\r?\n/);
  const cut = match ? match.index : raw.length;
  const head = raw.slice(0, cut);
  const sep = match ? match[0] : '';
  const body = raw.slice(cut + sep.length);
  const nl = sep.startsWith('\r\n') || head.includes('\r\n') ? '\r\n' : '\n';
  const lines = [];
  for (const line of head.split(/\r?\n/)) {
    if (/^[ \t]/.test(line) && lines.length) lines[lines.length - 1] += nl + line;
    else if (line) lines.push(line);
  }
  return { lines, body, nl };
}

const nameOf = (line) => line.slice(0, line.indexOf(':')).trim().toLowerCase();
const valueOf = (line) => line.slice(line.indexOf(':') + 1).replace(/\r?\n[ \t]+/g, ' ').trim();

/** Decodes MIME encoded-words (=?charset?B|Q?...?=), as mail apps write non-ASCII names. */
export function decodeWords(text) {
  return text.replace(/=\?([^?]+)\?([BbQq])\?([^?]*)\?=\s*/g, (_, charset, kind, data) => {
    const bytes = kind.toUpperCase() === 'B'
      ? Buffer.from(data, 'base64')
      : Buffer.from(data.replace(/_/g, ' ').replace(/=([0-9A-Fa-f]{2})/g, (__, h) => String.fromCharCode(parseInt(h, 16))), 'latin1');
    try { return new TextDecoder(charset).decode(bytes); } catch { return bytes.toString('utf8'); }
  });
}

/** The display name in a From value, or the address if there's no name. */
export function displayName(from) {
  const angle = from.match(/^(.*)<([^>]+)>\s*$/);
  let name = angle ? decodeWords(angle[1].trim().replace(/^"(.*)"$/, '$1')) : from.trim();
  if (!name && angle) name = angle[2];
  // Keep it to one plain line, without quotes or angle brackets.
  return name.replace(/[\r\n"<>\\]/g, '').slice(0, 80) || 'Someone';
}

export function rewrite(raw) {
  const { lines, body, nl } = splitMessage(raw);
  const originalFrom = valueOf(lines.find((l) => nameOf(l) === 'from') || 'From: unknown');
  const hasReplyTo = lines.some((l) => nameOf(l) === 'reply-to');

  // Plain ASCII names go in quotes; anything else is MIME-encoded so the header stays valid.
  const name = `${displayName(originalFrom)} via ${SITE_NAME}`;
  const encoded = /^[\x20-\x7E]*$/.test(name) ? `"${name}"` : `=?UTF-8?B?${Buffer.from(name, 'utf8').toString('base64')}?=`;

  const kept = lines.filter((l) => !DROP_HEADERS.has(nameOf(l)) && nameOf(l) !== 'from');
  kept.unshift(`From: ${encoded} <${FROM_ADDRESS}>`);
  if (!hasReplyTo) kept.push(`Reply-To: ${originalFrom}`);
  return kept.join(nl) + nl + nl + body;
}

function shouldDrop(receipt) {
  if (receipt.virusVerdict?.status === 'FAIL') return 'virus';
  if (receipt.spamVerdict?.status === 'FAIL') return 'spam';
  if (receipt.dmarcVerdict?.status === 'FAIL' && receipt.dmarcPolicy === 'REJECT') return 'dmarc';
  return null;
}

export async function handler(event) {
  for (const record of event.Records || []) {
    const { mail, receipt } = record.ses;
    const reason = shouldDrop(receipt);
    if (reason) {
      console.log(JSON.stringify({ messageId: mail.messageId, dropped: reason }));
      continue;
    }
    const obj = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: `${PREFIX}${mail.messageId}` }));
    // latin1 keeps every byte as-is, so attachments and 8-bit text survive the round trip.
    const raw = Buffer.from(await obj.Body.transformToByteArray()).toString('latin1');
    const message = Buffer.from(rewrite(raw), 'latin1');
    await ses.send(new SendEmailCommand({
      FromEmailAddress: FROM_ADDRESS,
      Destination: { ToAddresses: [FORWARD_TO] },
      Content: { Raw: { Data: message } },
    }));
    // The message ID only: never addresses or subjects.
    console.log(JSON.stringify({ messageId: mail.messageId, forwarded: true }));
  }
}
