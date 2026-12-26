// Makes the SMTP sign-in that Gmail's "Send mail as" uses to send as hello@<domain> through SES.
//
//   npm run smtp-credentials
//
// Creates an access key for the stack's SMTP user (it can only send as that one address),
// turns the secret into an SES SMTP password, and writes both to infra/gmail-smtp.txt
// (ignored by git). Paste them into Gmail, then delete the file. Nothing secret is printed.
//
// To replace the credentials later: delete the old key in IAM, then run this again.
import { createHmac } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const STACK = 'HarshaMathanSite';
const REGION = 'us-east-1';
const aws = (...args) => JSON.parse(execFileSync('aws', [...args, '--region', REGION, '--output', 'json'], { encoding: 'utf8', shell: process.platform === 'win32' }));

// The SES SMTP password is derived from the secret key (AWS documents this algorithm).
function smtpPassword(secret, region) {
  const sign = (key, msg) => createHmac('sha256', key).update(msg, 'utf8').digest();
  let sig = sign(`AWS4${secret}`, '11111111');
  for (const part of [region, 'ses', 'aws4_request', 'SendRawEmail']) sig = sign(sig, part);
  return Buffer.concat([Buffer.from([0x04]), sig]).toString('base64');
}

const outputs = aws('cloudformation', 'describe-stacks', '--stack-name', STACK).Stacks[0].Outputs;
const user = outputs.find((o) => o.OutputKey === 'SmtpUserName')?.OutputValue;
if (!user) throw new Error(`No SmtpUserName output on ${STACK}. Deploy the stack first.`);

const existing = aws('iam', 'list-access-keys', '--user-name', user).AccessKeyMetadata;
if (existing.length >= 1) {
  console.error(`${user} already has an access key (${existing.map((k) => k.AccessKeyId).join(', ')}). Delete it in IAM first if you want new credentials.`);
  process.exit(1);
}

const { AccessKeyId, SecretAccessKey } = aws('iam', 'create-access-key', '--user-name', user).AccessKey;
const file = join(import.meta.dirname, '..', 'gmail-smtp.txt');
writeFileSync(file, [
  'Gmail > Settings > Accounts and Import > Send mail as > Add another email address',
  '',
  'SMTP server: email-smtp.us-east-1.amazonaws.com',
  'Port: 587 (TLS)',
  `Username: ${AccessKeyId}`,
  `Password: ${smtpPassword(SecretAccessKey, REGION)}`,
  '',
  'Delete this file once Gmail has accepted them.',
  '',
].join('\n'), { mode: 0o600 });
console.log(`Wrote ${file}`);
