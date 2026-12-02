# SAA-C03 Study Map

A visual, hands-on study site for the **AWS Certified Solutions Architect – Associate (SAA-C03)** exam, deployed on AWS with S3, CloudFront and CodeBuild.

Every AWS service is a **station**. Every industry solution is a **route** through those stations. Each station has its own **lesson** in four phases:

| Phase | What you do |
|---|---|
| 1. Hear it | Watch an embedded video, or search YouTube for one, then skim the official FAQ |
| 2. See it | Sketch the scenario yourself, then reveal the answer |
| 3. Do it | A short hands-on lab in the console or Terraform |
| 4. Lock it in | The "versus" pairs the exam swaps, which routes use this station, and a "Got it" check |

Plus a **Practice** tab: 130 scenario questions weighted like the real exam, where every option is explained, right or wrong. Sets draw unseen questions first and shuffle the option order, so repeated practice works through the bank instead of rehearsing the same handful in the same positions. Set lengths are 10, 20, 65 (full exam length) or everything.

Coverage is audited against the [official SAA-C03 exam guide](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03.html) (guide version 1.1, 29 October 2026): 65 questions, 130 minutes, 720 of 1000 to pass, weighted Secure 30%, Resilient 26%, High-performing 24%, Cost-optimized 20%.

The practice questions are written for this repo from the exam guide's task statements and the AWS documentation. They are **not** copied from any vendor's question bank, and they are not real exam questions — reproducing those breaks both copyright and the AWS Certification agreement, and gets candidates banned. Use them alongside the official free practice question set on AWS Skill Builder.

The deployment itself is a portfolio piece. See [docs/adr/0001-hosting.md](docs/adr/0001-hosting.md) for the architecture decision and its trade-offs.

---

## Project layout

```
site/                 the website (no build step, plain HTML/CSS/JS)
  index.html
  css/styles.css
  js/app.js           renders every view from the JSON below
  data/
    services.json     76 lessons: what, pick-when, scenario, lab, videos, links
    questions.json    130 practice questions, every option explained
    plan.json         exam date, countdown and the week-by-week plan
    versus.json       16 commonly confused pairs + trigger words
    routes.json       7 industry routes (the crosswalk)
    papers.json       whitepapers and deep dives
    diagnostics.json  your practice-test history
scripts/validate.mjs  checks the data before every deploy
scripts/check-links.mjs  verifies every outbound link resolves (run by hand)
buildspec.yml         CodeBuild: validate, sync to S3, invalidate CloudFront
infra/stack.yaml      CloudFormation: S3 + CloudFront (OAC) + CodeBuild + IAM
vercel.json           optional: deploy to Vercel instead
docs/                 architecture notes and decision records
```

## Run it locally

```bash
node scripts/validate.mjs     # check the data
node scripts/check-links.mjs  # check every outbound link (needs network)
npx serve site                # open the URL it prints
```

Opening `index.html` straight from disk won't work, because the page loads its JSON with `fetch`.

## Deploy to AWS (recommended)

You need the AWS CLI configured, and the repo pushed to GitHub.

**1. Push the repo to GitHub**

```bash
git remote add origin https://github.com/<you>/saa-study-map.git
git push -u origin main
```

**2. Create a GitHub connection** (one-time, in the console)

Developer Tools → Settings → Connections → Create connection → GitHub. Authorize it, then copy its ARN. The status must read **Available**; a Pending connection won't work.

**3. Deploy the stack**

```bash
aws cloudformation deploy \
  --stack-name saa-study-map \
  --template-file infra/stack.yaml \
  --capabilities CAPABILITY_IAM \
  --parameter-overrides \
      GitHubRepoUrl=https://github.com/<you>/saa-study-map \
      ConnectionArn=<your-connection-arn>
```

CloudFront takes a few minutes to create.

**4. Run the first build**

```bash
aws codebuild start-build --project-name saa-study-map-deploy
aws cloudformation describe-stacks --stack-name saa-study-map \
  --query "Stacks[0].Outputs[?OutputKey=='SiteUrl'].OutputValue" --output text
```

After that, **every push to `main` redeploys automatically.**

**Cost:** for one person's study traffic, S3 and CloudFront cost pennies, and CodeBuild has a free tier. Set a budget alert anyway; that's the Budgets lesson.

**Tear down:** empty the bucket first (including old versions), then `aws cloudformation delete-stack --stack-name saa-study-map`.

## Deploy to Vercel (alternative)

Import the repo in Vercel. `vercel.json` already tells it to run the validator and serve `site/`.

## Updating content

- **Add a video to a lesson:** in `site/data/services.json`, find the service and add `{"title": "...", "id": "VIDEO_ID"}` to its `videos` list. The ID is the 11 characters after `watch?v=`.
- **Log a practice test:** append an entry to `site/data/diagnostics.json`.
- **Add an industry route:** add an object to `routes.json`; every `id` in `stops` must match a service.
- **Add a practice question:** append to `site/data/questions.json`. Use the next free id in that domain's series (`s40`, `r35`, `p32`, `c27`). The validator enforces the exam's own shape: multiple choice is exactly 4 options with 1 correct, multiple response is 5 or more with 2 or more correct, every option needs a `why`, and the bank must stay within 6 points of the real domain weighting.
- **Change the exam date or the plan:** edit `site/data/plan.json`. The countdown on the Start tab is computed from `examDate`.

Push, and CodeBuild validates and deploys. If you make a typo, the build fails and the live site stays as it was.

## Progress

"Got it" checks and practice-set scores are saved in your browser's local storage, so they don't sync between devices. Your score history in `diagnostics.json` lives in git, which makes it a permanent record.
