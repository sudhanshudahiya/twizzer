# Twitter (X) API Tier Analysis for Twizzer

> **Decision**: Which X API tier should Twizzer use?
>
> **Date**: 2026-03-07
>
> **Status**: Proposed

---

## 1. Twizzer Feature Requirements

Twizzer is a "Quizzes on Twitter" app. The core features require these API capabilities:

| Feature | API Operation | Endpoint | Direction |
|---------|--------------|----------|-----------|
| Post quiz tweets | Create tweet | `POST /2/tweets` | Write |
| Post quiz as poll | Create tweet with poll | `POST /2/tweets` (with `poll` object) | Write |
| Read replies/answers | User mentions timeline | `GET /2/users/:id/mentions` | Read |
| Read specific tweets | Tweet lookup | `GET /2/tweets` | Read |
| Search for quiz responses | Recent search | `GET /2/tweets/search/recent` | Read |
| Check who answered | User lookup | `GET /2/users` | Read |
| Track engagement | Tweet metrics | `GET /2/tweets` (with metrics fields) | Read |
| Send results via DM | Create DM | `POST /2/dm_conversations` | Write |

### Poll Tweet Specifics (Critical for Twizzer)

The X API v2 supports creating tweets with polls via `POST /2/tweets`:

- **Poll options**: 2-4 choices per poll
- **Option text length**: 1-25 characters per choice
- **Duration**: 5 to 10,080 minutes (5 min to 7 days)
- **Constraint**: Polls are mutually exclusive with media, quote tweets, and card URIs
- **Auth required**: OAuth 2.0 with scopes `tweet.read`, `tweet.write`, `users.read`

---

## 2. X API Pricing Tiers (as of March 2026)

### 2a. Fixed Monthly Plans

| | Free | Basic | Pro | Enterprise |
|---|---|---|---|---|
| **Cost** | $0/mo | $200/mo | $5,000/mo | $42,000+/mo |
| **Annual cost** | $0 | ~$2,100/yr | ~$54,000/yr | Custom |
| **Read cap** | ~100/mo | 15,000/mo | 1,000,000/mo | Custom |
| **Write cap** | 500/mo | 50,000/mo | 300,000/mo | Custom |
| **App IDs** | 1 | 2 | 3 | Custom |
| **API versions** | v2 only | v1.1 + v2 | v1.1 + v2 | v1.1 + v2 |
| **Search** | None | 7-day recent | Full archive | Full archive |
| **Filtered stream** | No | No | Yes | Yes |

### 2b. Pay-As-You-Go (Launched Feb 2026)

Credit-based system, no subscription required:

| Operation | Cost per request |
|-----------|-----------------|
| Read a post | $0.005 |
| Access user profile | $0.010 |
| Create a post | $0.010 |
| Search | Not publicly disclosed (higher than reads) |
| DMs | Not publicly disclosed |

**Features**:
- Purchase credits upfront in Developer Console
- Auto-recharge when balance runs low
- Spending caps to prevent runaway costs
- Monthly cap: 2 million Post reads
- Legacy free users get $10 one-time voucher
- xAI credits bonus: 10% at $200+, 15% at $500+, 20% at $1,000+ spend

### 2c. Rate Limits (Per-Endpoint, All Tiers)

| Endpoint | Per App (15min) | Per User (15min) |
|----------|----------------|------------------|
| `POST /2/tweets` (create) | 10,000/24hrs | 100/15min |
| `GET /2/tweets` (lookup) | 3,500/15min | 5,000/15min |
| `GET /2/tweets/search/recent` | 450/15min | 300/15min |
| `GET /2/users/:id/mentions` | 450/15min | 300/15min |
| `GET /2/dm_events` | - | 15/15min |
| `POST /2/dm_conversations` | 1,440/24hrs | 15/15min |

**Important**: Free tier uses 24-hour rate windows (very restrictive). Basic/Pro use 15-minute windows (much more generous).

---

## 3. Feature-to-Tier Mapping

| Feature | Free | Basic | Pro | Pay-As-You-Go |
|---------|------|-------|-----|---------------|
| Post quiz tweets (text) | Yes (500/mo) | Yes (50K/mo) | Yes (300K/mo) | Yes |
| Post quiz as poll | Unclear* | Yes | Yes | Yes |
| Read mentions/replies | **No** | Yes (15K reads/mo) | Yes (1M reads/mo) | Yes |
| Search for responses | **No** | Yes (7-day) | Yes (full archive) | Yes |
| Tweet lookup | **No** | Yes | Yes | Yes |
| User lookup | Limited (25/24hrs) | Yes | Yes | Yes |
| DMs (send results) | **No** | Yes | Yes | Yes |
| Media upload | Yes (v1.1) | Yes (v1.1) | Yes (v1.1) | Yes |

> \* Free tier documentation does not explicitly list poll creation as available. Given the extreme read restrictions, even if polls can be created, you cannot read the results.

### Critical Finding: Free Tier Is Not Viable

The Free tier is **write-only**. You cannot:
- Read user timelines or mentions
- Search tweets
- Look up tweet details (including poll results)

**This kills Twizzer on Free tier.** A quiz app that can post questions but cannot read answers is useless.

---

## 4. Cost Estimation for Twizzer MVP

### Assumptions (MVP scale)

| Metric | Daily | Monthly |
|--------|-------|---------|
| Quizzes posted (as polls) | 5 | 150 |
| Replies/mentions to read | 50 | 1,500 |
| Tweet lookups (check results) | 20 | 600 |
| Search queries | 10 | 300 |
| User profile lookups | 30 | 900 |
| DMs sent (results) | 10 | 300 |

### Cost by Tier

#### Basic Tier ($200/mo)

| Resource | Used | Cap | % Used |
|----------|------|-----|--------|
| Writes (quiz posts) | 150 | 50,000 | 0.3% |
| Reads (mentions + lookups + search) | 2,400 | 15,000 | 16% |
| **Monthly cost** | | | **$200** |

**Verdict**: MVP fits comfortably within Basic limits. Headroom for 6x growth.

#### Pay-As-You-Go

| Operation | Volume | Unit Cost | Total |
|-----------|--------|-----------|-------|
| Create posts | 150 | $0.010 | $1.50 |
| Read posts | 2,100 | $0.005 | $10.50 |
| User profiles | 900 | $0.010 | $9.00 |
| Search | 300 | ~$0.01 (est.) | ~$3.00 |
| DMs | 300 | ~$0.01 (est.) | ~$3.00 |
| **Monthly total** | | | **~$27** |

**Verdict**: Dramatically cheaper at MVP scale. ~87% savings vs Basic.

#### Growth Scenario (10x MVP)

| | Basic | Pay-As-You-Go |
|---|---|---|
| Monthly volume | 15K reads, 1.5K writes | Same |
| Fits in tier? | At read cap limit | Yes (under 2M cap) |
| Monthly cost | $200 | ~$270 |
| Next tier needed? | Maybe Pro ($5,000) | No, just buy more credits |

**Crossover point**: Pay-As-You-Go becomes more expensive than Basic at roughly ~30K reads/month (15K reads at $0.005 = $75 for reads alone, but Basic includes other features too). But the jump from Basic to Pro ($200 → $5,000) is brutal — Pay-As-You-Go stays cheaper until very high volumes.

---

## 5. Recommendation

### Start with: Pay-As-You-Go

**Reasons**:

1. **Cost**: ~$27/mo vs $200/mo at MVP scale = 87% savings
2. **No commitment**: No subscription lock-in; scale up or down freely
3. **All features available**: Same endpoints as fixed tiers
4. **Predictable**: Spending caps prevent surprises
5. **Growth-friendly**: No cliff from Basic → Pro ($200 → $5,000)
6. **New model**: X is clearly investing in this direction (launched Feb 2026)

### Fallback: Basic Tier ($200/mo)

Switch to Basic if:
- Pay-As-You-Go costs consistently exceed $200/mo
- Need v1.1 API access for specific features
- Prefer predictable monthly billing
- X deprecates or restricts Pay-As-You-Go

### Avoid: Free Tier

- Cannot read replies, mentions, or search — fatal for a quiz app
- Write-only access makes it impossible to check quiz answers or poll results

### Avoid: Pro Tier ($5,000/mo)

- Overkill for MVP and early growth
- Only needed at 1M+ reads/month scale
- Re-evaluate if Twizzer reaches 100+ quizzes/day with thousands of participants

---

## 6. Implementation Constraints from API Choice

These constraints should inform the architecture:

### Poll Constraints
- Max 4 answer options per quiz question → design quizzes around this limit
- Option text max 25 chars → keep answers short
- Poll duration 5 min to 7 days → define quiz timing windows
- Cannot combine polls with media → no image-based quiz questions via polls

### Rate Limits to Design Around
- 100 tweets per 15 min per user → batch quiz posting if needed
- 300 mention reads per 15 min → poll for results at reasonable intervals
- 15 DM sends per 15 min → queue result notifications

### Authentication
- OAuth 2.0 with PKCE recommended for user-facing auth
- Scopes needed: `tweet.read`, `tweet.write`, `users.read`
- For DMs: additional `dm.read`, `dm.write` scopes

### Pay-As-You-Go Specific
- Pre-purchase credits in Developer Console
- Set spending caps (recommend: start with $50/mo cap)
- Monitor usage via Developer Console dashboard
- Deduplication within 24-hour UTC window (reads for same post don't double-charge)

---

## 7. Decision Summary

| Question | Answer |
|----------|--------|
| Which tier? | **Pay-As-You-Go** (primary), Basic (fallback) |
| Monthly budget | ~$27-50 for MVP |
| Can we create polls? | Yes, on all paid tiers |
| Can we read answers? | Yes, on all paid tiers (NOT Free) |
| Can we send DM results? | Yes, on all paid tiers |
| Biggest risk? | Pay-As-You-Go pricing changes (new model, Feb 2026) |
| When to re-evaluate? | If costs exceed $200/mo consistently |

---

## Sources

- [X API Official Pricing](https://docs.x.com/x-api/getting-started/pricing)
- [X API Rate Limits](https://docs.x.com/x-api/fundamentals/rate-limits)
- [X API Create Post Docs](https://docs.x.com/x-api/posts/create-post)
- [X API Pricing Tiers 2025 - twitterapi.io](https://twitterapi.io/blog/twitter-api-pricing-2025)
- [X API Pricing 2026 - getlate.dev](https://getlate.dev/blog/twitter-api-pricing)
- [X API Pay-Per-Use Launch - wearefounders.uk](https://www.wearefounders.uk/the-x-api-price-hike-a-blow-to-indie-hackers/)
- [X API Pay-Per-Use Costs - medianama.com](https://www.medianama.com/2026/02/223-x-developer-api-pricing-pay-per-use-model/)
- [Twitter API Changes FAQ - dev.to](https://dev.to/superface/twitter-api-changes-the-missing-faq-for-free-basic-access-2lil)
- [X API About Page](https://docs.x.com/x-api/getting-started/about-x-api)
