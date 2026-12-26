import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as targets from 'aws-cdk-lib/aws-route53-targets';
import * as s3 from 'aws-cdk-lib/aws-s3';
import type { Construct } from 'constructs';
import { Mailbox } from './mailbox';
import { Mentorship } from './mentorship';
import { Newsletter } from './newsletter';

export interface SiteStackProps extends StackProps {
  /** The apex domain, for example harshamathan.com. */
  domainName: string;
  /** The Route 53 hosted zone created when the domain was registered. */
  hostedZoneId: string;
  /** owner/name of the GitHub repo allowed to deploy, for example hvmathan/harshamathan.com. */
  githubRepo: string;
  /**
   * The start of the repo's OIDC `sub` claim. GitHub's immutable subject format includes the
   * owner and repo IDs (repo:<owner>@<ownerId>/<repo>@<repoId>), so a renamed or re-created repo
   * can't assume the role. Check it with: gh api repos/<owner>/<repo>/actions/oidc/customization/sub
   */
  githubSubjectPrefix: string;
}

/**
 * The static website: a private S3 bucket behind CloudFront (OAC), on the apex domain
 * and www, with an ACM certificate, DNS records, and a deploy role for GitHub Actions.
 */
export class SiteStack extends Stack {
  constructor(scope: Construct, id: string, props: SiteStackProps) {
    super(scope, id, props);

    const { domainName } = props;
    const wwwName = `www.${domainName}`;

    const zone = route53.PublicHostedZone.fromPublicHostedZoneAttributes(this, 'Zone', {
      hostedZoneId: props.hostedZoneId,
      zoneName: domainName,
    });

    // CloudFront only accepts certificates from us-east-1, which is where this stack lives.
    const certificate = new acm.Certificate(this, 'Certificate', {
      domainName,
      subjectAlternativeNames: [wwwName],
      validation: acm.CertificateValidation.fromDns(zone),
    });

    const bucket = new s3.Bucket(this, 'SiteBucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.RETAIN,
    });

    // Runs at the edge before the cache: sends www to the apex domain, and maps
    // clean URLs (/writing, /writing/) to the index.html files Astro builds.
    const viewerRequest = new cloudfront.Function(this, 'ViewerRequest', {
      runtime: cloudfront.FunctionRuntime.JS_2_0,
      comment: 'www to apex redirect, clean URLs to index.html',
      code: cloudfront.FunctionCode.fromInline(`
function handler(event) {
  var request = event.request;
  var host = request.headers.host ? request.headers.host.value : '';
  if (host.indexOf('www.') === 0) {
    return {
      statusCode: 301,
      statusDescription: 'Moved Permanently',
      headers: { location: { value: 'https://' + host.substring(4) + request.uri } }
    };
  }
  var uri = request.uri;
  if (uri.charAt(uri.length - 1) === '/') {
    request.uri = uri + 'index.html';
  } else if (uri.lastIndexOf('.') < uri.lastIndexOf('/')) {
    request.uri = uri + '/index.html';
  }
  return request;
}`),
    });

    const headers = new cloudfront.ResponseHeadersPolicy(this, 'SecurityHeaders', {
      comment: 'Security headers for the website',
      securityHeadersBehavior: {
        strictTransportSecurity: { accessControlMaxAge: Duration.days(365), includeSubdomains: true, override: true },
        contentTypeOptions: { override: true },
        frameOptions: { frameOption: cloudfront.HeadersFrameOption.DENY, override: true },
        referrerPolicy: { referrerPolicy: cloudfront.HeadersReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN, override: true },
      },
    });

    const newsletter = new Newsletter(this, 'Newsletter', { domainName, zone, newsletterName: 'Snail Mail' });
    const mailbox = new Mailbox(this, 'Mailbox', {
      domainName,
      zone,
      identity: newsletter.identity,
      localPart: 'hello',
      forwardToParameterName: '/harshamathan.com/mail/forward-to',
    });
    new Mentorship(this, 'Mentorship', {
      domainName,
      api: newsletter.api,
      identity: newsletter.identity,
      notifyTo: mailbox.address,
      replyTo: mailbox.address,
    });

    const distribution = new cloudfront.Distribution(this, 'Distribution', {
      comment: domainName,
      domainNames: [domainName, wwwName],
      certificate,
      defaultRootObject: 'index.html',
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(bucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        responseHeadersPolicy: headers,
        compress: true,
        functionAssociations: [{ function: viewerRequest, eventType: cloudfront.FunctionEventType.VIEWER_REQUEST }],
      },
      // The site's API (newsletter and mentorship), on the site's own domain (so no CORS). Never cached.
      additionalBehaviors: {
        '/api/*': {
          origin: new origins.HttpOrigin(newsletter.apiDomain),
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
          cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
          originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
          responseHeadersPolicy: headers,
        },
      },
      // A missing object in a private bucket comes back as 403; show the site's 404 page instead.
      errorResponses: [
        { httpStatus: 403, responseHttpStatus: 404, responsePagePath: '/404.html', ttl: Duration.minutes(5) },
        { httpStatus: 404, responseHttpStatus: 404, responsePagePath: '/404.html', ttl: Duration.minutes(5) },
      ],
    });

    const target = route53.RecordTarget.fromAlias(new targets.CloudFrontTarget(distribution));
    [domainName, wwwName].forEach((recordName, i) => {
      new route53.ARecord(this, `AliasA${i}`, { zone, recordName, target });
      new route53.AaaaRecord(this, `AliasAAAA${i}`, { zone, recordName, target });
    });

    // GitHub Actions signs in with OIDC: short-lived credentials, no AWS keys stored in GitHub.
    const github = new iam.OidcProviderNative(this, 'GitHubOidc', {
      url: 'https://token.actions.githubusercontent.com',
      clientIds: ['sts.amazonaws.com'],
    });

    const deployRole = new iam.Role(this, 'GitHubDeployRole', {
      description: `Deploys ${domainName} from the main branch of ${props.githubRepo}`,
      maxSessionDuration: Duration.hours(1),
      assumedBy: new iam.OpenIdConnectPrincipal(github, {
        StringEquals: {
          'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
          'token.actions.githubusercontent.com:sub': `${props.githubSubjectPrefix}:ref:refs/heads/main`,
        },
      }),
    });
    bucket.grantReadWrite(deployRole);
    distribution.grantCreateInvalidation(deployRole);

    new CfnOutput(this, 'SiteUrl', { value: `https://${domainName}` });
    new CfnOutput(this, 'BucketName', { value: bucket.bucketName });
    new CfnOutput(this, 'DistributionId', { value: distribution.distributionId });
    new CfnOutput(this, 'DeployRoleArn', { value: deployRole.roleArn });
  }
}
