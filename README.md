# Flappy Kiro

A retro, browser-based Flappy Bird-style game. Guide the ghost through the pipes.

## Example UI

![Flappy Kiro UI](img/example-ui.png)

## Resources

- `app/` - The game: `index.html`, `game.js`, `logic.js` (pure helpers), `style.css`, `assets/` (sprite, favicon, sounds)
- `tests/` - `node --test` tests for `app/logic.js`
- `img/` - Screenshots and images
- `infra/` - AWS CDK v2 app that hosts `app/` on a private S3 bucket behind CloudFront (stack `flappy-kiro-web`, `us-east-1`)

## How to run

From the repository root:

```bash
python3 -m http.server 8081
```

Then open `/app/index.html` (served at `/app/` in the workshop browser).

## Controls

Space or click to flap. The same input starts a round and restarts after game over.

## Tests
From the repository root:
```bash
node --test
```
QA check: `bash .kiro/skills/flappy-kiro-qa/scripts/check.sh`

## Deploy to AWS

The game itself has no dependencies. Deployment uses a separate CDK package in `infra/`, which uploads only the contents of `app/`:

```bash
cd infra
npm ci
npx cdk diff flappy-kiro-web --no-change-set   # preview
npx cdk deploy flappy-kiro-web                 # prints SiteUrl (https://<id>.cloudfront.net)
npx cdk destroy flappy-kiro-web                # removes the bucket, distribution, functions and log groups
```

Always name the `flappy-kiro-web` stack; never use `--all`.

## AWS deployment

The `flappy-kiro-web` stack was deployed to `us-east-1` from the committed `infra/` code. The game code and visual design were not changed for the deployment.

> **Temporary URL.** The live game ran at `https://dg7al2p88p0xb.cloudfront.net` in a workshop AWS account. That account and URL are temporary and may stop working when the workshop ends or the stack is destroyed. Do not rely on it. To get your own URL, deploy the stack to your own account (see [Deploy to AWS](#deploy-to-aws)).

### Architecture

```
Browser --HTTPS--> CloudFront distribution --Origin Access Control--> private S3 bucket (contents of app/)
```

- **Amazon S3:** a private bucket holds only the contents of `app/`. All four Block Public Access settings are on, objects are encrypted with S3-managed keys, and the bucket policy requires HTTPS. Only the distribution can read it.
- **Amazon CloudFront:** serves the site over the default `*.cloudfront.net` domain and certificate (the workshop account has no ACM or Route 53 access). HTTP redirects to HTTPS, `index.html` is the default root object, and HTTP/2 and HTTP/3 are enabled. Objects are cached for a day.
- **S3 BucketDeployment (Lambda custom resource):** uploads `app/`, prunes removed files and invalidates `/*` on every deploy that changes a file.
- **CloudWatch Logs:** stack-owned log groups (one-week retention) for the two helper Lambda functions, so `cdk destroy` removes them.
- **AWS CDK v2 (JavaScript, CommonJS):** `aws-cdk-lib`, `constructs` and the `aws-cdk` CLI, pinned to exact versions with a committed lockfile. The stack deploys 16 resources.

### Verification results

| Check | Result |
|---|---|
| CloudFormation `flappy-kiro-web` | `CREATE_COMPLETE`, 16 of 16 resources, about 247 s |
| CloudFront distribution | `Deployed`, enabled |
| S3 bucket | Block Public Access fully on; a direct request to the bucket returns 403 |
| HTTP to HTTPS | `http://` returns a 301 redirect to `https://` |
| Game files | `index.html`, `game.js`, `logic.js`, `style.css`, `ghosty.png`, `jump.wav`, `game_over.wav` and `favicon.png` all return 200 (the audio files load with range requests, 206, in the browser) |
| Browser console | 0 errors and 0 warnings after loading the page and pressing Space |
| Unit tests (`node --test`) | 40 of 40 pass |

Not verified: the bucket policy status API (`GetBucketPolicyStatus`) is denied to the workshop role, so public access was confirmed through the Block Public Access settings and the 403 on direct access.

### Screenshots of the deployed game

| Ready | Playing | Game over |
|---|---|---|
| ![Ready screen](img/deployed-ready.png) | ![Playing](img/deployed-playing.png) | ![Game over](img/deployed-gameover.png) |

## Kiro workspace config

`.kiro/specs` (requirements, design, tasks), `.kiro/steering` (project rules), `.kiro/agents` (code reviewer), `.kiro/hooks` (quality checks), `.kiro/skills` (QA skill).
