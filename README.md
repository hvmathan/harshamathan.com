# harshamathan.com

The source for **[harshamathan.com](https://harshamathan.com)**, Harsha Mathan's website and the home of *Shell & Steady*: lessons from AWS, AI and data systems.

It's built the serverless way: a static site on Amazon S3 and CloudFront, defined in AWS CDK and deployed by GitHub Actions without any stored AWS keys.

## Architecture

```
Visitor ──HTTPS──► CloudFront ──(OAC)──► S3 bucket (private)
                     │  ACM certificate, HTTP/3, security headers
                     │  CloudFront Function: www → apex, /page → /page/index.html
                     └─ /api/* ──► API Gateway (HTTP API) ──► Lambda ──► DynamoDB (subscribers, mentorship applications)
                                                                 └──► Amazon SES (emails)
Mail to hello@ ──MX──► Amazon SES (receiving: spam/virus scan) ──► S3 (raw copy, 30 days)
                                                              └──► Lambda ──► SES ──► personal inbox
Route 53 ── A/AAAA alias records for harshamathan.com and www, plus MX, SPF, SES DKIM, MAIL FROM and DMARC records

GitHub (push to main) ──► GitHub Actions ──OIDC──► IAM role (this repo's main branch only)
                            npm run build ─► aws s3 sync ─► CloudFront invalidation
```

| Service | What it does here |
|---|---|
| **Amazon Route 53** | The domain and its DNS records |
| **AWS Certificate Manager** | The free HTTPS certificate for the apex domain and `www` |
| **Amazon CloudFront** | Serves the site from edge locations, adds security headers, redirects `www`, maps clean URLs |
| **Amazon S3** | Holds the built site. The bucket is private; only CloudFront can read it (Origin Access Control) |
| **AWS IAM** | A GitHub OIDC provider and a deploy role that can only upload to this bucket and clear this cache |
| **Amazon API Gateway** | The site's API at `/api/*` (newsletter and mentorship), rate-limited to 5 requests a second |
| **AWS Lambda** | Newsletter sign-ups, confirmations and unsubscribes ([infra/lambda/newsletter](infra/lambda/newsletter/index.mjs)), and mentorship applications ([infra/lambda/mentorship](infra/lambda/mentorship/index.mjs)) |
| **Amazon DynamoDB** | One item per subscriber (email, status and a random token used in links), and one per mentorship applicant, deleted after six months by TTL |
| **Amazon SES** | Sends the confirmation emails and the newsletter from `newsletter@harshamathan.com`, and receives mail for `hello@harshamathan.com` |
| **AWS Systems Manager** | A Parameter Store value with the personal inbox that `hello@` forwards to, so it stays out of this public repo |
| **AWS CDK** | Defines all of the above in TypeScript ([infra/lib/site-stack.ts](infra/lib/site-stack.ts), [infra/lib/newsletter.ts](infra/lib/newsletter.ts), [infra/lib/mentorship.ts](infra/lib/mentorship.ts), [infra/lib/mailbox.ts](infra/lib/mailbox.ts)) |

## The newsletter (Snail Mail)

Sign-ups use double opt-in: the form saves the address as `pending` and SES sends a confirmation link. Only a click on that link makes it `confirmed`. Every email carries an unsubscribe link, and unsubscribing deletes the address. The form answers the same way whether or not an address is already on the list, so it can't be used to look people up.

- **Turning sign-ups on:** set `NEWSLETTER.open` to `true` in [site/src/site.ts](site/src/site.ts). Do this only once Amazon SES has granted production access: before that, SES can only send to addresses verified in the account, so confirmations fail.
- **Seeing who has subscribed:** `cd infra && npm run subscribers` writes `infra/subscribers.csv` (ignored by git: it's personal data, never commit it).
- **Privacy:** the site's [privacy page](site/src/pages/privacy.astro) says what is kept and why. Keep it in step with any change here.

## Mentorship applications

The [mentorship page](site/src/pages/mentorship.astro) has an application form that posts to `/api/mentorship`. The Lambda checks the answers, emails the application to `hello@harshamathan.com` (reply to that email to write to the applicant), saves it in DynamoDB, and sends the applicant a fixed "it arrived" note. One application per address every 30 days; DynamoDB deletes each one after about six months.

- **Closing applications** (for example once the month's places are filled): set `MENTORSHIP.open` to `false` in [site/src/site.ts](site/src/site.ts). The page stays up and says when to check back.

## hello@harshamathan.com

A real address with no mail server ([infra/lib/mailbox.ts](infra/lib/mailbox.ts)). The domain's MX record points at Amazon SES. SES scans each message, saves the raw copy in a private S3 bucket (deleted after 30 days) and invokes the [forwarder](infra/lambda/mail-forwarder/index.mjs), which sends it on to a personal inbox as `"<sender> via harshamathan.com" <hello@harshamathan.com>`, with Reply-To set to the real sender. Spam, viruses and mail that fails DMARC with a reject policy are dropped.

- **Before the first deploy**, store the personal inbox (kept out of the repo):
  `aws ssm put-parameter --name /harshamathan.com/mail/forward-to --type String --value you@gmail.com`
- **Replying as hello@** from Gmail: run `cd infra && npm run smtp-credentials`. It writes an SES SMTP sign-in to `infra/gmail-smtp.txt` (ignored by git). Add it in Gmail under Settings → Accounts and Import → Send mail as, then delete the file. The SMTP user can only send as `hello@harshamathan.com`.

## Repo layout

```
infra/            AWS CDK app (TypeScript)
site/             Astro website
  src/content/posts/   Posts as Markdown (imported from dev.to and Medium, plus new ones)
  public/images/posts/ Images for those posts
  scripts/import-posts.mjs   The importer
.github/workflows/
  ci.yml          Builds the site and synthesises the CDK app on every pull request
  deploy.yml      Builds and deploys the site on every push to main
```

## Working on the site

You need Node.js 22.23 or later (Astro 7).

```bash
cd site
npm install
npm run dev          # http://localhost:4321
npm run build        # static files in site/dist
```

### Writing a new post

```bash
cd site
npm run new:post -- "My post title"
npm run dev          # drafts show here, never on the live site
```

This creates `site/src/content/posts/<slug>.md` as a draft. Write the post in Markdown and put its images in `site/public/images/posts/<slug>/`. When it's ready, set `draft: false`, commit it on a branch and open a pull request: merging it publishes the post.

To share it on AWS Builder Center too, publish it here first, then post it there with a line at the top saying where it was first published, so readers and search engines find the original.

### The "On X" card

The home page shows up to three hand-picked posts from X, built into the page: no X scripts, cookies or tracking. To add one:

```bash
cd site
npm run add:x -- https://x.com/hvmathan/status/<id>
```

It reads the post's text and date from X's public oEmbed endpoint (no API key) and saves them to `site/src/data/x-posts.json`, newest first. Edit or delete entries there by hand.

### Importing posts

```bash
cd site
npm run import:posts
```

This pulls every post from dev.to (public API) and the latest posts from Medium (RSS), converts them to Markdown, and downloads their images into `site/public/images/posts/`. Running it again overwrites imported posts, except any whose frontmatter says `imported: false`: set that once you edit a post by hand.

Medium's RSS feed only holds the latest 10 posts. For older ones, download your data from Medium (Settings → Security and apps → Download your information), unzip it, and run `npm run import:posts -- --medium-export <unzipped folder>`. It imports published stories only (no drafts or replies to other posts), skips any post already on the site, and on a re-run updates only the posts it imported itself.

Each imported post keeps `canonicalUrl` pointing at where it was first published, so search engines don't see duplicate content.

### Adding AWS Builder Center posts

```bash
cd site
npm run import:builder
```

This reads the public AWS Builder Center profile and adds any new post to `site/src/data/builder.json` as a card that links to builder.aws.com. Posts already in the file keep the summary, tags and `featured` flag you edited by hand. It uses the API the profile page itself calls, which isn't documented: if the script stops working, add the post to `builder.json` by hand.

## Deploying the infrastructure

The site's AWS resources are one CDK stack, `HarshaMathanSite`, in us-east-1 (CloudFront requires its certificate there).

```bash
cd infra
npm install
npx cdk diff
npx cdk deploy
```

The GitHub Actions deploy reads three settings from the repo:

| Name | Kind | Value |
|---|---|---|
| `AWS_DEPLOY_ROLE_ARN` | secret | the stack's `DeployRoleArn` output |
| `SITE_BUCKET` | variable | the stack's `BucketName` output |
| `DISTRIBUTION_ID` | variable | the stack's `DistributionId` output |

## License

The code is [MIT](LICENSE). The writing and images are © Harsha Mathan, all rights reserved.
