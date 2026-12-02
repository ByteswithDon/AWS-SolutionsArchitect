# Architecture

```mermaid
flowchart LR
  dev[You: git push] --> gh[GitHub repo]
  gh -- webhook --> cb[CodeBuild<br/>validate + deploy]
  cb -- s3 sync --> s3[(S3 bucket<br/>private, versioned)]
  cb -- invalidate --> cf
  user[Browser / phone] -- HTTPS --> cf[CloudFront<br/>OAC + security headers]
  cf -- signed request --> s3
```

See [adr/0001-hosting.md](adr/0001-hosting.md) for why each piece is there.

## Explain it in an interview (60 seconds)

1. **Problem:** a static study site that has to be secure, fast and nearly free, and redeploy itself on every push.
2. **Design:** a private S3 bucket behind CloudFront with Origin Access Control, so only the distribution can read it. CodeBuild deploys from GitHub using a least-privilege role.
3. **Trade-off:** I chose this over Amplify because I wanted to own the IAM and caching decisions. Amplify would be faster to set up, but it hides those choices.
4. **Next step:** to sync progress across devices I'd add Cognito, API Gateway, Lambda and DynamoDB, which is the serverless pattern from the "Lean SaaS" route in the app.
