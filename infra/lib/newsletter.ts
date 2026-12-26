import { CfnOutput, Duration, RemovalPolicy, Stack } from 'aws-cdk-lib';
import * as apigw from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as ses from 'aws-cdk-lib/aws-ses';
import { Construct } from 'constructs';
import { join } from 'node:path';

export interface NewsletterProps {
  domainName: string;
  zone: route53.IPublicHostedZone;
  /** What the newsletter is called in emails, for example Snail Mail. */
  newsletterName: string;
}

/**
 * Snail Mail: sign-ups with double opt-in.
 * API Gateway (HTTP API) -> Lambda -> DynamoDB, and SES to send the emails.
 * CloudFront serves the API at https://<domain>/api/*, so the site calls it on its own domain.
 */
export class Newsletter extends Construct {
  /** The site's HTTP API, served at /api/*. Other features add their routes to it. */
  readonly api: apigw.HttpApi;
  /** The SES identity for the domain, so other features can send email as it. */
  readonly identity: ses.EmailIdentity;

  constructor(scope: Construct, id: string, props: NewsletterProps) {
    super(scope, id);
    const { domainName, zone } = props;

    // Lets SES send as anything@<domain>: DKIM records, plus a MAIL FROM subdomain (MX + SPF)
    // so the emails pass SPF and DMARC alignment, all created in Route 53.
    const identity = this.identity = new ses.EmailIdentity(this, 'Domain', {
      identity: ses.Identity.publicHostedZone(zone),
      mailFromDomain: `mail.${domainName}`,
    });
    new route53.TxtRecord(this, 'Dmarc', {
      zone,
      recordName: `_dmarc.${domainName}`,
      values: ['v=DMARC1; p=none;'],
    });

    // One item per subscriber, keyed by email. The token is in every link we send.
    const table = new dynamodb.TableV2(this, 'Subscribers', {
      partitionKey: { name: 'email', type: dynamodb.AttributeType.STRING },
      billing: dynamodb.Billing.onDemand(),
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
      removalPolicy: RemovalPolicy.RETAIN,
      globalSecondaryIndexes: [{
        indexName: 'byToken',
        partitionKey: { name: 'token', type: dynamodb.AttributeType.STRING },
        projectionType: dynamodb.ProjectionType.KEYS_ONLY,
      }],
    });

    const fn = new lambda.Function(this, 'Handler', {
      description: `${props.newsletterName} sign-ups, confirmations and unsubscribes`,
      runtime: lambda.Runtime.NODEJS_24_X,
      architecture: lambda.Architecture.ARM_64,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(join(__dirname, '..', 'lambda', 'newsletter')),
      memorySize: 256,
      timeout: Duration.seconds(10),
      logGroup: new logs.LogGroup(this, 'Logs', { retention: logs.RetentionDays.ONE_MONTH, removalPolicy: RemovalPolicy.DESTROY }),
      environment: {
        TABLE_NAME: table.tableName,
        TOKEN_INDEX: 'byToken',
        SITE_URL: `https://${domainName}`,
        FROM_ADDRESS: `${props.newsletterName} <newsletter@${domainName}>`,
        NEWSLETTER_NAME: props.newsletterName,
        REPLY_TO: `hello@${domainName}`,
      },
    });
    table.grantReadWriteData(fn);
    identity.grantSendEmail(fn);

    // A low rate limit: real people sign up a few times a day, so anything faster is a bot.
    this.api = new apigw.HttpApi(this, 'Api', {
      description: `${props.newsletterName} API for ${domainName}`,
      createDefaultStage: false,
    });
    new apigw.HttpStage(this, 'Stage', {
      httpApi: this.api,
      stageName: '$default',
      autoDeploy: true,
      throttle: { rateLimit: 5, burstLimit: 10 },
    });
    const integration = new HttpLambdaIntegration('Lambda', fn);
    for (const [method, path] of [
      [apigw.HttpMethod.POST, '/api/subscribe'],
      [apigw.HttpMethod.GET, '/api/confirm'],
      [apigw.HttpMethod.GET, '/api/unsubscribe'],
      [apigw.HttpMethod.POST, '/api/unsubscribe'],
    ] as const) {
      this.api.addRoutes({ path, methods: [method], integration });
    }

    new CfnOutput(Stack.of(this), 'SubscribersTable', { value: table.tableName });
  }

  /** The API's host name, for the CloudFront origin. */
  get apiDomain(): string {
    return `${this.api.apiId}.execute-api.${Stack.of(this).region}.${Stack.of(this).urlSuffix}`;
  }
}
