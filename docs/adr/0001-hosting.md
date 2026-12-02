# ADR 0001: Host the study map on S3 + CloudFront, deployed by CodeBuild

- **Status:** Accepted
- **Date:** 2026-12-01

## Context

The study map is a static site: HTML, CSS, JavaScript and JSON, with no server-side logic. It needs to be:

- **Secure:** no public bucket, HTTPS only, sensible security headers
- **Fast:** quick to load on a phone
- **Cheap:** near zero at personal-study traffic
- **Repeatable:** defined as code, redeployed on every push, with a record of each change
- **A learning vehicle:** built with the services the SAA-C03 exam tests

## Options considered

| Option | Pros | Cons | Decision |
|---|---|---|---|
| **S3 + CloudFront (OAC) + CodeBuild** | Private bucket, edge caching, HTTPS, security headers, all in CloudFormation; exercises exam topics directly | More moving parts than a managed host | **Chosen** |
| S3 static website hosting (public bucket) | Simplest | Bucket must be public, no HTTPS on the website endpoint, fails the "secure" constraint | Rejected |
| AWS Amplify Hosting | Git-connected, very little setup | Hides the parts I need to learn; less control over IAM and caching | Rejected for now |
| EC2 + nginx | Full control | A server to patch and pay for 24/7, which is overkill for static files | Rejected |
| Vercel | Fastest to ship | Not AWS, so no exam practice | Kept as fallback (`vercel.json`) |

## Decision

- **S3** stores the site with Block Public Access on, encryption at rest, and versioning so a bad deploy can be rolled back. A lifecycle rule expires old versions after 30 days to control cost.
- **CloudFront** serves it over HTTPS with **Origin Access Control**. The bucket policy allows only this distribution, using `AWS:SourceArn`. The managed `CachingOptimized` and `SecurityHeadersPolicy` policies are attached, and `PriceClass_100` keeps cost low.
- **CodeBuild** runs on each push to `main` through a GitHub webhook. It validates the data, syncs to S3 (long cache for assets, `no-cache` for HTML and JSON), and invalidates CloudFront.
- **IAM:** the build role can only write to this one bucket, invalidate this one distribution, write its own log group, and use the one GitHub connection.

## Consequences

- Deploys are automatic and leave a record: CodeBuild history plus git history.
- Content changes show up within seconds of a deploy because HTML and JSON aren't cached.
- `/*` invalidations are free up to a monthly limit; a busy repo would switch to targeted paths.
- Progress ticks live in the browser. Syncing them across devices would need Cognito + API Gateway + Lambda + DynamoDB, which is a good future ADR.

## Well-Architected mapping

| Pillar | How this design addresses it |
|---|---|
| Security | Private bucket, OAC, HTTPS redirect, security headers, least-privilege build role |
| Reliability | S3 durability, versioned rollbacks, CloudFront edge redundancy |
| Performance | Edge caching, compression, HTTP/2 and HTTP/3 |
| Cost | No servers, PriceClass_100, version expiry, short log retention |
| Operational excellence | Infrastructure as code, automated validation and deploys |
