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

## Kiro workspace config

`.kiro/specs` (requirements, design, tasks), `.kiro/steering` (project rules), `.kiro/agents` (code reviewer), `.kiro/hooks` (quality checks), `.kiro/skills` (QA skill).
