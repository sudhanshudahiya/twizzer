# Twitter/X API Tier Decision for Twizzer

> **Status:** Decided
> **Date:** 2026-03-07
> **Decision:** Basic tier ($200/month) — minimum viable tier for a quiz app that posts polls and reads results

---

## Context

Twizzer is a "Quizzes on Twitter" app. The core loop is:

1. **Create** a tweet with a poll (the quiz question + answer choices)
2. **Wait** for the poll duration to elapse
3. **Read** the poll results (vote counts per option)
4. **Score/announce** results (post a reply or new tweet)

Both **write** (create poll tweets) and **read** (retrieve poll vote counts) are hard requirements. This eliminates the Free tier immediately.

---

## X API Tiers (as of March 2026)

| Feature | Free ($0) | Basic ($200/mo) | Pro ($5,000/mo) | Enterprise ($42,000+/mo) |
|---|---|---|---|---|
| **Read tweets/month** | ~100 | 15,000 | 1,000,000 | Custom |
| **Post tweets/month** | ~500 | 50,000 | 300,000 | Custom |
| **API versions** | v2 only | v1.1 & v2 | v1.1 & v2 | v1.1 & v2 |
| **Search** | None | 7-day window | Full archive | Full archive |
| **Streaming** | No | No | Yes (50 connections) | Yes (custom) |
| **App environments** | 1 | 2 | 3 | Custom |
| **POST /2/tweets** | Yes | Yes | Yes | Yes |
| **GET tweet lookup** | No (effectively) | Yes | Yes | Yes |
| **OAuth 2.0** | Yes | Yes | Yes | Yes |

> **Note:** X announced a pay-as-you-go consumption model on Feb 6, 2026. Basic and Pro fixed plans remain available. Pay-as-you-go may reduce costs if usage is low but variable.

---

## Poll API Capabilities

### Creating a Poll Tweet

**Endpoint:** `POST https://api.x.com/2/tweets`

```json
{
  "text": "What is the capital of France?",
  "poll": {
    "options": ["Paris", "London", "Berlin", "Madrid"],
    "duration_minutes": 1440
  }
}
```

**Constraints:**
| Parameter | Constraint |
|---|---|
| `options` | Min: 2, Max: 4 choices |
| Option text | 1-25 characters each |
| `duration_minutes` | Min: 5, Max: 10,080 (7 days) |
| Authentication | OAuth 2.0 scopes: `tweet.write`, `tweet.read`, `users.read` |

**Mutual exclusivity:** A poll tweet **cannot** include media, quote tweets, or card URIs.

**Polls cannot be edited** after creation.

### Reading Poll Results

**Endpoint:** `GET https://api.x.com/2/tweets/:id`
with expansion: `?expansions=attachments.poll_ids&poll.fields=duration_minutes,end_datetime,id,options,voting_status`

**Response poll object fields:**
| Field | Description |
|---|---|
| `id` | Poll ID |
| `options` | Array of `{ position, label, votes }` |
| `duration_minutes` | Poll duration |
| `end_datetime` | When poll closes |
| `voting_status` | `"open"` or `"closed"` |

**This requires tweet read access — not available on the Free tier.**

---

## Why Not Free Tier ($0/month)

The Free tier is **write-only** in practice:
- ~500 posts/month, ~100 reads/month
- `POST /2/tweets` is available (polls can be created)
- `GET /2/tweets/:id` is effectively unavailable (100 reads/month is not workable)
- **Cannot reliably read poll results** — this breaks the core loop

A quiz app that can ask questions but can't check answers is useless.

## Why Not Pro Tier ($5,000/month)

Pro is a 25x cost increase over Basic for capabilities we don't need yet:
- 1M reads/month (we need < 15,000 for MVP)
- Full archive search (not required)
- Streaming (not required for a poll-based quiz app)
- 300K posts/month (we'll use < 1,000 for MVP)

Pro makes sense if Twizzer scales to thousands of concurrent quizzes. Not before.

## Why Not Enterprise ($42,000+/month)

Self-explanatory. This is for large organizations with custom needs.

---

## Decision: Basic Tier ($200/month)

### What Basic gives us:

- **15,000 tweet reads/month** — enough to poll results for ~500 quizzes/day (checking each a few times)
- **50,000 posts/month** — enough to create quizzes and post results (~1,600/day)
- **v1.1 & v2 API access** — flexibility for any endpoints
- **7-day search** — useful for finding quiz-related mentions
- **2 app environments** — dev + production
- **OAuth 2.0** — required for poll creation

### Capacity math for MVP:

| Action | Per quiz | Quizzes/day | Monthly usage | Basic limit |
|---|---|---|---|---|
| Create poll tweet | 1 write | 10 | 300 writes | 50,000 |
| Check poll status | ~3 reads | 10 | 900 reads | 15,000 |
| Post results tweet | 1 write | 10 | 300 writes | 50,000 |
| **Total** | | | **600 writes, 900 reads** | **Plenty of headroom** |

Even at 50 quizzes/day, we'd use ~3,000 writes and ~4,500 reads — well within Basic limits.

### When to upgrade to Pro:

- Daily quiz volume exceeds ~150 quizzes/day consistently
- Need streaming for real-time engagement tracking
- Need full archive search for quiz history
- Read limit (15,000/month) becomes a bottleneck

---

## Constraints to Design Around

These constraints should shape the architecture from day 1:

### 1. Poll option limits
- **Max 4 choices** — quiz questions must have 2-4 answers
- **25 chars per option** — answer text must be concise
- **No media in poll tweets** — can't include images with poll questions

### 2. Rate limits (per 15-min window)
- **Tweet creation:** 100 per user per 15 min
- **Tweet lookup:** 5,000 per user per 15 min (but monthly cap of 15,000 on Basic)
- Design for **batched reads** — don't poll for results every minute; use smart intervals

### 3. Monthly caps (Basic tier)
- **15,000 reads/month** — cache aggressively, don't re-fetch what you already have
- **50,000 writes/month** — not a concern for MVP, but track usage

### 4. Poll timing
- **Min 5 minutes, max 7 days** — quiz duration must be within this range
- **No early close** — once a poll is created, it runs for the full duration
- **No editing** — quiz must be correct before posting; preview/confirmation flow is critical

### 5. Authentication
- **OAuth 2.0 required** — plan for PKCE flow for user authorization
- **Scopes needed:** `tweet.write`, `tweet.read`, `users.read`
- Consider whether the app posts as itself (app-level) or as the user (user-level)

### 6. API versioning
- Use **v2 exclusively** — v1.1 is legacy and may be deprecated
- Endpoint base: `https://api.x.com/2/`

---

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| X changes API pricing again | Cost increase or feature removal | Abstract API calls behind a service layer; monitor X developer announcements |
| 15,000 read cap hit early | Can't check quiz results | Cache all poll data; use webhooks if available; optimize polling intervals |
| Poll API deprecated | Core feature breaks | Monitor deprecation notices; design quiz logic to be poll-agnostic where possible |
| Rate limiting (429 errors) | Temporary service disruption | Implement exponential backoff; queue-based posting; respect rate limit headers |
| Pay-as-you-go pricing unpredictable | Budget overruns | Set usage alerts; consider staying on fixed plan until usage patterns are clear |

---

## Action Items

- [ ] Sign up for X Developer Portal and create a project
- [ ] Subscribe to Basic tier ($200/month)
- [ ] Create 2 app environments (dev + production)
- [ ] Generate OAuth 2.0 credentials with required scopes
- [ ] Test poll creation and reading in dev environment before writing app code
- [ ] Set up API usage monitoring/alerts

---

## References

- [X API Rate Limits](https://docs.x.com/x-api/fundamentals/rate-limits)
- [Create Post Endpoint](https://docs.x.com/x-api/posts/create-post)
- [X API Pricing Guide (2026)](https://getlate.dev/blog/twitter-api-pricing)
- [Twitter API Pricing Tiers & Alternatives](https://www.xpoz.ai/blog/guides/understanding-twitter-api-pricing-tiers-and-alternatives/)
- [X Developer Portal](https://developer.x.com)
