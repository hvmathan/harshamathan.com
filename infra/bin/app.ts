#!/usr/bin/env node
import { App } from 'aws-cdk-lib';
import { SiteStack } from '../lib/site-stack';

const app = new App();

new SiteStack(app, 'HarshaMathanSite', {
  description: 'harshamathan.com: static site on S3 + CloudFront, DNS, certificate and deploy role',
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: 'us-east-1' },
  domainName: 'harshamathan.com',
  hostedZoneId: 'Z057430618M9462GOX2E',
  githubRepo: 'hvmathan/harshamathan.com',
  githubSubjectPrefix: 'repo:hvmathan@96016431/harshamathan.com@1511059413',
});
