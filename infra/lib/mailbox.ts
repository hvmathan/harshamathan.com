import { CfnOutput, Duration, RemovalPolicy, Stack } from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as ses from 'aws-cdk-lib/aws-ses';
import * as actions from 'aws-cdk-lib/aws-ses-actions';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import * as cr from 'aws-cdk-lib/custom-resources';
import { Construct } from 'constructs';
import { join } from 'node:path';

export interface MailboxProps {
  domainName: string;
  zone: route53.IPublicHostedZone;
  /** The domain's SES identity (from the newsletter). */
  identity: ses.EmailIdentity;
  /** The part before the @, for example hello. */
  localPart: string;
  /**
   * An SSM parameter holding the personal inbox that mail is forwarded to.
   * Kept out of the repo, which is public. Create it before deploying:
   *   aws ssm put-parameter --name <name> --type String --value you@gmail.com
   */
  forwardToParameterName: string;
}

/**
 * A real address on the domain, for example hello@harshamathan.com, with no mail server:
 * SES receives the mail (MX record), saves a copy in S3, drops spam and viruses, and a Lambda
 * forwards it to a personal inbox. Replies go out through SES too ("Send mail as" in Gmail,
 * with the SMTP user below), so the personal address stays private.
 */
export class Mailbox extends Construct {
  /** The full address, for example hello@harshamathan.com. */
  readonly address: string;

  constructor(scope: Construct, id: string, props: MailboxProps) {
    super(scope, id);
    const { domainName, zone } = props;
    const region = Stack.of(this).region;
    this.address = `${props.localPart}@${domainName}`;

    // Mail for the domain goes to SES. The newsletter's MAIL FROM subdomain has its own MX record.
    new route53.MxRecord(this, 'Mx', {
      zone,
      values: [{ priority: 10, hostName: `inbound-smtp.${region}.amazonaws.com` }],
    });
    // Says that SES may send as the domain (Gmail's "Send mail as" goes out through SES).
    new route53.TxtRecord(this, 'Spf', { zone, values: ['v=spf1 include:amazonses.com ~all'] });

    // The raw messages, kept for 30 days in case forwarding ever fails.
    const bucket = new s3.Bucket(this, 'Inbox', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.RETAIN,
      lifecycleRules: [{ expiration: Duration.days(30) }],
    });

    const forwarder = new lambda.Function(this, 'Forwarder', {
      description: `Forwards mail for ${this.address} to a personal inbox`,
      runtime: lambda.Runtime.NODEJS_24_X,
      architecture: lambda.Architecture.ARM_64,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(join(__dirname, '..', 'lambda', 'mail-forwarder')),
      memorySize: 512,
      timeout: Duration.seconds(30),
      logGroup: new logs.LogGroup(this, 'Logs', { retention: logs.RetentionDays.ONE_MONTH, removalPolicy: RemovalPolicy.DESTROY }),
      environment: {
        BUCKET: bucket.bucketName,
        PREFIX: 'inbox/',
        FROM_ADDRESS: this.address,
        SITE_NAME: domainName,
        // Resolved by CloudFormation at deploy time, so the address never appears in the code.
        FORWARD_TO: ssm.StringParameter.valueForStringParameter(this, props.forwardToParameterName),
      },
    });
    bucket.grantRead(forwarder, 'inbox/*');
    props.identity.grantSendEmail(forwarder);

    const ruleSet = new ses.ReceiptRuleSet(this, 'Rules', {
      rules: [{
        recipients: [this.address],
        scanEnabled: true,
        actions: [
          new actions.S3({ bucket, objectKeyPrefix: 'inbox/' }),
          new actions.Lambda({ function: forwarder, invocationType: actions.LambdaInvocationType.EVENT }),
        ],
      }],
    });

    // SES only uses one receipt rule set per region, and it has to be switched on.
    new cr.AwsCustomResource(this, 'ActivateRules', {
      onUpdate: {
        service: 'SES',
        action: 'setActiveReceiptRuleSet',
        parameters: { RuleSetName: ruleSet.receiptRuleSetName },
        physicalResourceId: cr.PhysicalResourceId.of(`active-${ruleSet.receiptRuleSetName}`),
      },
      onDelete: { service: 'SES', action: 'setActiveReceiptRuleSet', parameters: {} },
      policy: cr.AwsCustomResourcePolicy.fromSdkCalls({ resources: cr.AwsCustomResourcePolicy.ANY_RESOURCE }),
      installLatestAwsSdk: false,
    });

    // SMTP sign-in for Gmail's "Send mail as". It can send only as this one address.
    // Its password comes from an access key: see infra/scripts/smtp-credentials.mjs.
    const smtpUser = new iam.User(this, 'SmtpUser');
    smtpUser.addToPolicy(new iam.PolicyStatement({
      actions: ['ses:SendRawEmail'],
      resources: [props.identity.emailIdentityArn],
      conditions: { StringEquals: { 'ses:FromAddress': this.address } },
    }));

    new CfnOutput(Stack.of(this), 'SmtpUserName', { value: smtpUser.userName });
  }
}
