import { CfnOutput, Duration, RemovalPolicy, Stack } from 'aws-cdk-lib';
import * as apigw from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';
import type * as ses from 'aws-cdk-lib/aws-ses';
import { Construct } from 'constructs';
import { join } from 'node:path';

export interface MentorshipProps {
  domainName: string;
  /** The site's HTTP API (from the newsletter), served at /api/*. */
  api: apigw.HttpApi;
  /** The domain's SES identity (from the newsletter). */
  identity: ses.EmailIdentity;
  /** Where applications are emailed, for example hello@<domain> (forwarded to a personal inbox). */
  notifyTo: string;
  /** Where replies to the applicant's "it arrived" email go. */
  replyTo: string;
}

/**
 * Free 1:1 mentorship applications.
 * POST /api/mentorship -> Lambda -> DynamoDB, then SES emails the application to the site owner
 * and a short "received" note to the applicant. Applications are deleted automatically after six months.
 */
export class Mentorship extends Construct {
  constructor(scope: Construct, id: string, props: MentorshipProps) {
    super(scope, id);

    // One item per applicant, keyed by email. DynamoDB deletes each item when `expiresAt` passes.
    const table = new dynamodb.TableV2(this, 'Applications', {
      partitionKey: { name: 'email', type: dynamodb.AttributeType.STRING },
      billing: dynamodb.Billing.onDemand(),
      timeToLiveAttribute: 'expiresAt',
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
      removalPolicy: RemovalPolicy.RETAIN,
    });

    const fn = new lambda.Function(this, 'Handler', {
      description: `Mentorship applications for ${props.domainName}`,
      runtime: lambda.Runtime.NODEJS_24_X,
      architecture: lambda.Architecture.ARM_64,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(join(__dirname, '..', 'lambda', 'mentorship')),
      memorySize: 256,
      timeout: Duration.seconds(10),
      logGroup: new logs.LogGroup(this, 'Logs', { retention: logs.RetentionDays.ONE_MONTH, removalPolicy: RemovalPolicy.DESTROY }),
      environment: {
        TABLE_NAME: table.tableName,
        SITE_URL: `https://${props.domainName}`,
        FROM_ADDRESS: `Harsha Mathan <mentorship@${props.domainName}>`,
        NOTIFY_TO: props.notifyTo,
        REPLY_TO: props.replyTo,
      },
    });
    table.grantReadWriteData(fn);
    props.identity.grantSendEmail(fn);

    props.api.addRoutes({
      path: '/api/mentorship',
      methods: [apigw.HttpMethod.POST],
      integration: new HttpLambdaIntegration('Lambda', fn),
    });

    new CfnOutput(Stack.of(this), 'MentorshipTable', { value: table.tableName });
  }
}
