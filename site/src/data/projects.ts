// Side projects, newest first.
export interface Project {
  name: string;
  summary: string;
  stack: string[];
  links: Array<{ href: string; label: string }>;
  status?: string;
}

export const PROJECTS: Project[] = [
  {
    name: 'harshamathan.com',
    summary: 'This website: an Astro site on S3 and CloudFront, defined in AWS CDK and deployed by GitHub Actions with OIDC.',
    stack: ['CloudFront', 'S3', 'Route 53', 'CDK'],
    links: [{ href: 'https://github.com/hvmathan/harshamathan.com', label: 'Code on GitHub' }],
  },
  {
    name: 'live-quiz-aws',
    summary: 'A live, timed team quiz that people join from their phones with a QR code. One Lambda function, one DynamoDB table, about 2 cents a session.',
    stack: ['Lambda', 'DynamoDB', 'API Gateway', 'CloudFront'],
    links: [
      { href: 'https://github.com/hvmathan/live-quiz-aws', label: 'Code on GitHub' },
      { href: 'https://builder.aws.com/content/3Ne37CdTS9zkto2yzf0cmEJLdiH/from-idea-to-live-in-one-evening-a-serverless-quiz-for-my-team-on-aws', label: 'How I built it' },
    ],
  },
  {
    name: 'X quote bot',
    summary: 'A bot that posts one quote a day to X: quotes in S3, the next index in DynamoDB, credentials in Secrets Manager, scheduled by EventBridge.',
    stack: ['Lambda', 'S3', 'DynamoDB', 'EventBridge'],
    links: [{ href: '/writing/i-built-a-serverless-x-twitter-quote-bot-with-aws-lambda-s3-dynamodb/', label: 'How I built it' }],
  },
  {
    name: 'Proactive AI travel agent',
    summary: 'A multi-agent travel concierge, from a local prototype to Amazon Bedrock AgentCore, in a 4-part series.',
    stack: ['Bedrock', 'AgentCore'],
    links: [{ href: '/writing/building-a-proactive-ai-travel-agent-on-aws-my-journey-with-bedrock-agentcore-part-1/', label: 'Read the series' }],
  },
];
