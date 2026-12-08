#!/usr/bin/env node
'use strict';

const { App } = require('aws-cdk-lib');
const { FlappyKiroWebStack } = require('../lib/flappy-kiro-web-stack');

const app = new App();

// The stack id is also the CloudFormation stack name. The workshop account only allows us-east-1.
new FlappyKiroWebStack(app, 'flappy-kiro-web', {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: 'us-east-1' },
  description: 'Flappy Kiro static site: private S3 bucket behind CloudFront with Origin Access Control and HTTPS',
});
