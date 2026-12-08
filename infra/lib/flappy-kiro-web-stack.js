'use strict';

const path = require('node:path');
const { Stack, RemovalPolicy, CfnOutput } = require('aws-cdk-lib');
const s3 = require('aws-cdk-lib/aws-s3');
const cloudfront = require('aws-cdk-lib/aws-cloudfront');
const origins = require('aws-cdk-lib/aws-cloudfront-origins');
const s3deploy = require('aws-cdk-lib/aws-s3-deployment');
const logs = require('aws-cdk-lib/aws-logs');

// Only the game folder is uploaded: tests/, .kiro/, img/ and infra/ never reach the bucket.
const APP_DIR = path.join(__dirname, '..', '..', 'app');

// CloudFront keeps objects for a day (s-maxage) and is invalidated on every deploy that changes a file.
// Browsers revalidate (max-age=0), so players get a new version straight away instead of a stale game.js.
const CACHE_CONTROL = 'public, max-age=0, s-maxage=86400';

const LOG_RETENTION = logs.RetentionDays.ONE_WEEK;

// Construct ids CDK uses for the Lambda behind `autoDeleteObjects` (see routeAutoDeleteLogs).
const AUTO_DELETE_PROVIDER_ID = 'Custom::S3AutoDeleteObjectsCustomResourceProvider';
const AUTO_DELETE_HANDLER_ID = 'Handler';

class FlappyKiroWebStack extends Stack {
  constructor(scope, id, props) {
    super(scope, id, props);

    // Private and encrypted. Removed with the stack: autoDeleteObjects empties it first.
    const siteBucket = new s3.Bucket(this, 'SiteBucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // Origin Access Control: only this distribution can read the bucket. Viewers always use HTTPS.
    const distribution = new cloudfront.Distribution(this, 'SiteDistribution', {
      comment: 'Flappy Kiro static site',
      defaultRootObject: 'index.html',
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(siteBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        compress: true,
      },
    });

    // Uploads app/, deletes files removed from app/ (prune), then invalidates every CloudFront path.
    new s3deploy.BucketDeployment(this, 'DeploySite', {
      sources: [s3deploy.Source.asset(APP_DIR)],
      destinationBucket: siteBucket,
      prune: true,
      cacheControl: [s3deploy.CacheControl.fromString(CACHE_CONTROL)],
      distribution,
      distributionPaths: ['/*'],
      logGroup: this.stackLogGroup('DeploySiteLogs'),
    });

    this.routeAutoDeleteLogs();

    new CfnOutput(this, 'SiteUrl', { value: `https://${distribution.distributionDomainName}` });
    new CfnOutput(this, 'DistributionId', { value: distribution.distributionId });
    new CfnOutput(this, 'BucketName', { value: siteBucket.bucketName });
  }

  // A log group owned by this stack, so `cdk destroy` deletes it instead of leaving it behind.
  stackLogGroup(id) {
    return new logs.LogGroup(this, id, {
      retention: LOG_RETENTION,
      removalPolicy: RemovalPolicy.DESTROY,
    });
  }

  // The Lambda behind `autoDeleteObjects` runs while the stack is being deleted. Without a log group
  // of its own, Lambda creates /aws/lambda/<name> at that moment and nothing ever deletes it. The L2
  // exposes no option for this, so this escape hatch points the function at a stack-owned group.
  // The function references the group, so CloudFormation deletes the group only after the function.
  routeAutoDeleteLogs() {
    const provider = this.node.tryFindChild(AUTO_DELETE_PROVIDER_ID);
    const handler = provider && provider.node.tryFindChild(AUTO_DELETE_HANDLER_ID);
    if (!handler || typeof handler.addPropertyOverride !== 'function') {
      // Fail the synth loudly rather than silently leaving a log group behind after destroy.
      throw new Error(`${AUTO_DELETE_PROVIDER_ID}/${AUTO_DELETE_HANDLER_ID} not found; update routeAutoDeleteLogs()`);
    }
    const group = this.stackLogGroup('AutoDeleteObjectsLogs');
    handler.addPropertyOverride('LoggingConfig', { LogGroup: group.logGroupName });
  }
}

module.exports = { FlappyKiroWebStack };
