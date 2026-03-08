# Twizzer — Twitter API Tier Analysis

> **Goal:** Decide which Twitter/X API tier to use before writing any code.
>
> **Date:** 2026-03-07
>
> **TL;DR:** Start with **Basic tier ($200/month)**. Free tier can't read tweets (can't check poll results). Pro tier ($5,000/month) is overkill for MVP. The new Pay-Per-Use model is a viable alternative once we understand our volume.

---

## 1. Planned Features & Required Endpoints

### 1.1 Core Features (MVP)

| # | Feature | Description | Priority |
|---|---------|-------------|----------|
| F1 | **Post Quiz Questions** | Create tweets containing quiz questions with native Twitter polls | P0 |
| F2 | **Create Polls** | Attach 2–4 answer options via Twitter's native poll system | P0 |
| F3 | **Read Poll Results** | Retrieve poll voting data (options, counts, status) | P0 |
| F4 | **Read Replies/Mentions** | Detect participants who answer in replies (for open-ended questions) | P0 |
| F5 | **User Lookup** | Identify participants by username/ID | P1 |
| F6 | **Delete Quizzes** | Remove quiz tweets when needed | P1 |
| F7 | **Search Quizzes** | Find quiz-related tweets via recent search | P1 |

### 1.2 Future Features (Post-MVP)

| # | Feature | Description | Priority |
|---|---------|-------------|----------|
| F8 | **Media Attachments** | Add images/GIFs to quiz questions | P2 |
| F9 | **Direct Messages** | Send quiz results/scores privately to participants | P2 |
| F10 | **Real-time Streaming** | Webhooks/filtered stream for instant answer detection | P2 |
| F11 | **Engagement Tracking** | Track likes, retweets, quote tweets on quizzes | P2 |
| F12 | **Leaderboards** | Aggregate scores across multiple quizzes per user | P3 |

---

## 2. Required API Endpoints

### 2.1 MVP Endpoints

| Endpoint | Method | Purpose | Twizzer Feature |
|----------|--------|---------|-----------------|
| `/2/tweets` | `POST` | Create quiz tweet with poll | F1, F2 |
| `/2/tweets/:id` | `GET` | Read tweet + poll results (via `expansions=attachments.poll_ids`) | F3 |
| `/2/tweets/:id` | `DELETE` | Delete a quiz tweet | F6 |
| `/2/users/:id/mentions` | `GET` | Get mentions timeline (quiz answers in replies) | F4 |
| `/2/users/by/username/:username` | `GET` | Look up user by username | F5 |
| `/2/users/:id` | `GET` | Look up user by ID | F5 |
| `/2/tweets/search/recent` | `GET` | Search recent tweets (last 7 days) | F7 |

### 2.2 Post-MVP Endpoints

| Endpoint | Method | Purpose | Twizzer Feature |
|----------|--------|---------|-----------------|
| `POST /1.1/media/upload` | `POST` | Upload images/GIFs (v1.1 only) | F8 |
| `/2/dm_conversations` | `POST` | Send DM with quiz results | F9 |
| `/2/tweets/search/stream` | `GET` (streaming) | Filtered real-time stream | F10 |
| `/2/tweets/:id/liking_users` | `GET` | Get users who liked a quiz | F11 |
| `/2/tweets/:id/retweeted_by` | `GET` | Get users who retweeted a quiz | F11 |
| Webhooks (Account Activity API) | — | Real-time event notifications | F10 |

### 2.3 Key API Details: Creating a Poll Tweet

```json
POST /2/tweets
Authorization: Bearer <OAuth2 User Token>
Content-Type: application/json

{
  "text": "What is the capital of France? 🇫🇷",
  "poll": {
    "options": ["Paris", "London", "Berlin", "Madrid"],
    "duration_minutes": 1440
  }
}
```

**Constraints:**
- Poll options: 2–4 choices, each 1–25 characters
- Duration: 5–10,080 minutes (5 min to 7 days)
- Polls are **mutually exclusive** with media, quote tweets, and card URIs
- Authentication: OAuth 2.0 User Context with `tweet.read`, `tweet.write`, `users.read` scopes

### 2.4 Reading Poll Results

```
GET /2/tweets/1234567890?expansions=attachments.poll_ids&poll.fields=duration_minutes,end_datetime,id,options,voting_status
```

**Poll fields available:**
- `id` — Poll identifier
- `options` — Array of `{position, label, votes}` objects
- `voting_status` — `open` or `closed`
- `duration_minutes` — Poll duration
- `end_datetime` — When voting ends

---

## 3. API Tier Comparison

### 3.1 Current Pricing (as of March 2026)

| Tier | Cost | Read Limit | Write Limit | Key Features |
|------|------|-----------|-------------|--------------|
| **Free** | $0/mo | **0** (write-only) | 500 posts/mo | v2 only, no read access |
| **Basic** | $200/mo | 10K–15K tweets/mo | 50K tweets/mo | v1.1 + v2, user lookup, mentions, recent search |
| **Pro** | $5,000/mo | 1M tweets/mo | 300K tweets/mo | Full-archive search, filtered streams, higher limits |
| **Enterprise** | $42,000+/mo | Custom | Custom | Firehose, historical backfill, dedicated support |
| **Pay-Per-Use** | Variable | Per-request | Per-request | Credit-based, no monthly caps, 24h deduplication |

### 3.2 Rate Limits (Basic & Above)

| Endpoint | Per App (15 min) | Per User (15 min) |
|----------|-----------------|-------------------|
| `GET /2/tweets` | 3,500 | 5,000 |
| `GET /2/tweets/search/recent` | 450 | 300 |
| `POST /2/tweets` | 10,000/24h | 100/15m |
| `GET /2/tweets/search/all` | 300 + 1/sec | 1/sec |

### 3.3 Tier vs. Feature Matrix

| Feature | Free | Basic | Pro | Enterprise |
|---------|------|-------|-----|------------|
| Post tweets (with polls) | ✅ (500/mo) | ✅ (50K/mo) | ✅ (300K/mo) | ✅ |
| Read tweets / poll results | ❌ | ✅ | ✅ | ✅ |
| User mentions timeline | ❌ | ✅ | ✅ | ✅ |
| User lookup | ❌ | ✅ | ✅ | ✅ |
| Recent search (7 days) | ❌ | ✅ | ✅ | ✅ |
| Full-archive search | ❌ | ❌ | ✅ | ✅ |
| Filtered stream | ❌ | ❌ | ✅ | ✅ |
| Webhooks | ❌ | ❌ | ✅ | ✅ |
| Media upload (v1.1) | ✅ | ✅ | ✅ | ✅ |
| Direct messages | ❌ | ❌ | ✅ | ✅ |
| OAuth 2.0 User Context | ✅ | ✅ | ✅ | ✅ |
| OAuth 1.0a | ✅ | ✅ | ✅ | ✅ |

---

## 4. Tier Evaluation for Twizzer

### 4.1 Free Tier — ❌ NOT VIABLE

**Why not:** The Free tier cannot read tweets at all. Twizzer's entire value proposition requires reading poll results and participant replies. Posting quizzes without being able to check answers is useless.

- ✅ Can post quiz tweets with polls (500/mo)
- ❌ Cannot read poll results
- ❌ Cannot read replies/mentions
- ❌ Cannot look up users
- ❌ Cannot search tweets

### 4.2 Basic Tier — ✅ RECOMMENDED FOR MVP

**Why this tier:** Covers all MVP features. The 10K–15K read limit is sufficient for a quiz app where we read poll results and mentions. The 50K write limit is more than enough.

- ✅ Post quiz tweets with polls (50K/mo — ~1,600/day)
- ✅ Read poll results via tweet lookup
- ✅ Read replies via mentions timeline
- ✅ User lookup for participant identification
- ✅ Recent search (7-day window) for finding quiz content
- ✅ Media upload via v1.1 endpoints
- ⚠️ No real-time streaming (must poll periodically)
- ⚠️ No DMs (quiz results must be shared via tweet/reply)
- ⚠️ 10K–15K read cap may constrain at scale

**Capacity estimate (Basic tier):**
- If each quiz lifecycle needs ~10 API reads (poll check, mentions, user lookups)
- 10K reads/month ÷ 10 reads/quiz = ~1,000 quizzes/month
- That's ~33 quizzes/day — sufficient for MVP and early growth

### 4.3 Pro Tier — ⚠️ FUTURE CONSIDERATION

**When to upgrade:** When Twizzer needs real-time answer detection (filtered streams/webhooks), DM-based result delivery, full-archive search, or exceeds Basic tier read limits.

- $5,000/mo is a 25× cost jump from Basic
- Only justified at significant user scale
- Unlocks: streams, webhooks, DMs, full-archive search

### 4.4 Pay-Per-Use — 🔍 WORTH MONITORING

**Potential fit:** Could be cheaper than Basic if Twizzer's volume is low but needs read access. Worth evaluating once per-endpoint pricing is better documented.

- Credit-based, no fixed monthly caps
- 24-hour deduplication reduces costs for repeated reads
- Pricing details are in Developer Console (not publicly documented)
- Risk: unpredictable costs at scale

---

## 5. Recommendation

### Decision: Start with Basic Tier ($200/month)

**Rationale:**
1. **Free tier is a non-starter** — cannot read tweets, which is essential for poll results
2. **Basic covers all MVP endpoints** — post tweets, read polls, get mentions, search, user lookup
3. **Pro is premature** — $5K/mo is not justified until we have users at scale
4. **Pay-Per-Use is unproven** — launched Feb 2026, pricing opaque, cost unpredictable

### Migration Path

```
Phase 1 (MVP):     Basic ($200/mo)  →  Post quizzes, read results, track participants
Phase 2 (Growth):  Evaluate PPU     →  Compare actual usage costs vs Basic flat rate
Phase 3 (Scale):   Pro ($5,000/mo)  →  When we need streams, webhooks, DMs, archive search
```

### Immediate Next Steps

1. **Sign up for Basic tier** on developer.x.com
2. **Create a Project + App** in the Developer Portal
3. **Configure OAuth 2.0** with scopes: `tweet.read`, `tweet.write`, `users.read`
4. **Test poll creation** with the POST /2/tweets endpoint
5. **Validate poll result reading** with expansions=attachments.poll_ids

---

## 6. Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| X changes pricing again | Cost increase or feature removal | Abstract API calls behind a service layer; consider third-party API providers as fallback |
| Read limit exhaustion (10K–15K/mo) | Can't check quiz results | Cache poll results aggressively; batch API calls; upgrade to Pro if needed |
| Poll API restrictions change | Core feature breaks | Design quiz system to also work with reply-based answers (no poll dependency) |
| OAuth token management complexity | Auth failures | Use a well-maintained SDK (e.g., tweepy for Python, twitter-api-v2 for Node) |
| Rate limiting (15-min windows) | Temporary API blocking | Implement exponential backoff + request queuing |

---

## 7. Technical Notes

### Authentication
- **OAuth 2.0 User Context** is required for posting tweets and reading user-specific data
- **OAuth 1.0a** is required for media upload (v1.1 endpoint)
- Both auth methods are supported on Basic tier and above

### SDK Options
- **Python:** [tweepy](https://docs.tweepy.org/) — mature, well-documented, supports v2
- **Node.js:** [twitter-api-v2](https://github.com/PLhery/node-twitter-api-v2) — TypeScript support, full v2 coverage
- **Ruby:** [x-ruby](https://github.com/sferik/x-ruby) — lightweight X API v2 client

### API Versioning
- All MVP endpoints use **API v2** (`/2/` prefix)
- Media upload remains on **v1.1** (`/1.1/media/upload`)
- Basic tier includes access to both v1.1 and v2

---

## Sources

- [X API Pricing Tiers — What You Actually Get](https://jesusiniesta.es/blog/x-api-pricing-tiers-what-you-actually-get)
- [X API Pricing in 2026: Every Tier Explained](https://www.wearefounders.uk/the-x-api-price-hike-a-blow-to-indie-hackers/)
- [X API Pricing in 2026: Complete Guide](https://getlate.dev/blog/twitter-api-pricing)
- [Twitter API Pricing 2026: Tiers, Costs & Alternatives](https://www.xpoz.ai/blog/guides/understanding-twitter-api-pricing-tiers-and-alternatives/)
- [Create or Edit Post — X API Docs](https://docs.x.com/x-api/posts/create-post)
- [Poll Object — X Developer Platform](https://developer.x.com/en/docs/x-api/data-dictionary/object-model/poll)
- [V2 Webhooks API — X](https://docs.x.com/x-api/webhooks/introduction)
- [X API v2 Endpoints Breakdown for Free Tier](https://devcommunity.x.com/t/twitter-v2-endpoints-breakdown-for-free-tier/188900)
- [How to Get X API Key: 2026 Guide](https://elfsight.com/blog/how-to-get-x-twitter-api-key-in-2026/)
