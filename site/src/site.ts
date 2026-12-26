// Site-wide settings. Add a link here and it appears in the footer and on the About page.
export const SITE = {
  name: 'Harsha Mathan',
  publication: 'Shell & Steady',
  newsletter: 'Snail Mail',
  title: 'Harsha Mathan · Shell & Steady',
  description: 'Lessons from AWS, AI and data systems, from a Data Engineering Manager and AWS Community Builder.',
  tagline: 'Slow and steady ships, as long as you keep showing up.',
  // Received by Amazon SES and forwarded to a personal inbox (infra/lib/mailbox.ts).
  email: 'hello@harshamathan.com',
};

export const NAV = [
  { href: '/writing/', label: 'Blogs' },
  { href: '/talks/', label: 'Talks' },
  { href: '/projects/', label: 'Projects' },
  { href: '/mentorship/', label: 'Mentorship' },
  { href: '/quotes/', label: 'Quotes' },
  { href: '/about/', label: 'About' },
];

export const ELSEWHERE = [
  { href: 'https://builder.aws.com/community/@harsha1603?tab=articles', label: 'AWS Builder Center' },
  { href: 'https://www.linkedin.com/in/hvmathan/', label: 'LinkedIn' },
  { href: 'https://x.com/hvmathan', label: 'X' },
  { href: 'https://github.com/hvmathan', label: 'GitHub' },
];

// Where older posts were first published. Shown on the About page, not in the footer.
export const ARCHIVES = [
  { href: 'https://dev.to/hvmathan', label: 'dev.to' },
  { href: 'https://medium.com/@harshavignesh1', label: 'Medium' },
];

// The three cards under "Things worth reading" on the home page, in order.
// Use a post's path on this site, or the full URL of an AWS Builder Center post.
export const FEATURED = [
  'https://builder.aws.com/content/3Ne37CdTS9zkto2yzf0cmEJLdiH/from-idea-to-live-in-one-evening-a-serverless-quiz-for-my-team-on-aws',
  '/writing/building-a-proactive-ai-travel-agent-on-aws-my-journey-with-bedrock-agentcore-part-1/',
  '/writing/i-built-a-serverless-x-twitter-quote-bot-with-aws-lambda-s3-dynamodb/',
];

export const BIO = {
  short: 'Data Engineering Manager, AWS Community Builder and AWS re:Invent 2026 speaker. I write about serverless, generative AI and data engineering.',
  long: "I'm a Data Engineering Manager with 14+ years in cloud data platforms, analytics and modernization, and I lead Data Engineers and BI Developers working across India and the US. I'm also an AWS Community Builder (Serverless) and an AWS Certification Subject Matter Expert. I write on AWS Builder Center and speak at community events: two meetups at AWS re:Invent 2026 and AWS Data Day at Amazon Hyderabad. I came to AWS with a decade of data work behind me, so I write for people making the same move.",
};

// Snail Mail sign-ups. SES production access was granted on 2026-12-25. Setting `open: false` hides the form:
// do that if sending ever stops working (for example if SES pauses the account).
export const NEWSLETTER = {
  open: true,
  firstIssue: 'January 2027',
  // The snail on the sign-up box crawls from `opened` to the flag on `firstIssueDate`, one bit a day.
  // After that date the track hides until it's pointed at the next issue.
  opened: '2026-12-25',
  firstIssueDate: '2027-01-15',
};

// Free 1:1 mentorship. Set `open: false` to close applications (for example once this month's
// places are filled); the page stays up and says when to check back.
export const MENTORSHIP = {
  open: true,
  places: 'one or two people',
  replyWithin: 'two weeks',
  // Shown when applications are closed.
  reopens: 'next month',
};
