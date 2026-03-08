# Twitter/X API Tier Decision for Twizzer

**Date:** 2026-03-07
**Status:** Decision Made
**Decision:** Start with **Basic Tier ($200/month)**

---

## Context

Twizzer is a quiz app built on Twitter/X. Before writing any code, we need to
determine which API tier supports our requirements and budget.

## What Twizzer Needs from the API

| Capability                  | Priority | Why                                        |
|-----------------------------|----------|--------------------------------------------|
| Post tweets with polls      | P0       | Core quiz delivery mechanism               |
| Read poll results           | P0       | Score quizzes, determine winners            |
| Read tweet engagement       | P1       | Track quiz participation                   |
| Read user info              | P1       | Identify participants, leaderboards         |
| Search tweets               | P2       | Find quiz responses, hashtag monitoring     |
| Read replies                | P2       | Engagement, follow-up questions             |

## API Tier Comparison

### Free Tier — $0/month

| Feature          | Limit            |
|------------------|------------------|
| Read tweets      | **0/month**      |
| Post tweets      | 1,500/month      |
| API version      | v2 only          |
| Poll creation    | Yes (via POST)   |
| Poll reading     | **No (no reads)**|

**Verdict: REJECTED**
- Cannot read poll results — this is a P0 requirement.
- Write-only access makes it impossible to score quizzes.
- Would need a separate scraping solution, violating ToS.

### Basic Tier — $200/month

| Feature          | Limit            |
|------------------|------------------|
| Read tweets      | 15,000/month     |
| Post tweets      | 50,000/month     |
| API version      | v1.1 & v2        |
| Poll creation    | Yes              |
| Poll reading     | Yes              |
| Search           | Last 7 days      |

**Verdict: RECOMMENDED (Starting Tier)**
- Covers all P0 and P1 requirements.
- 15,000 reads/month = ~500 reads/day = enough for MVP.
- 50,000 writes/month = ~1,600 tweets/day = more than enough for quizzes.
- 7-day search window sufficient for active quiz tracking.

**Capacity estimate (Basic tier):**
- If each quiz = 1 poll tweet + 1 results tweet = 2 writes
- Reading results = 1 read per poll + expansions
- ~500 quizzes/day posting capacity
- ~250-500 poll result checks/day (with overhead for user lookups)

### Pro Tier — $5,000/month

| Feature          | Limit            |
|------------------|------------------|
| Read tweets      | 1,000,000/month  |
| Post tweets      | 300,000/month    |
| API version      | v1.1 & v2        |
| Poll creation    | Yes              |
| Poll reading     | Yes              |
| Search           | Full archive     |
| Filtered stream  | Yes              |

**Verdict: FUTURE UPGRADE PATH**
- 25x the cost of Basic.
- Only needed at scale (thousands of concurrent quizzes).
- Filtered stream useful for real-time quiz monitoring.
- Full archive search useful for historical quiz data.

### Enterprise Tier — $42,000+/month

**Verdict: NOT CONSIDERED**
- Overkill for a quiz app at any reasonable scale.
- Custom pricing, dedicated account manager.

## Key API Endpoints for Twizzer

### Creating a Quiz (Poll Tweet)

```
POST /2/tweets
{
  "text": "What is the capital of France?",
  "poll": {
    "options": ["Paris", "London", "Berlin", "Madrid"],
    "duration_minutes": 1440
  }
}
```

Requires: OAuth 2.0 User Context with `tweet.write` scope.

### Reading Poll Results

```
GET /2/tweets/:id?expansions=attachments.poll_ids&poll.fields=duration_minutes,end_datetime,id,options,voting_status
```

Requires: OAuth 2.0 with `tweet.read` scope. Each call counts against read quota.

### Rate Limits (Per 15-min window)

| Endpoint              | Per-App    | Per-User    |
|-----------------------|------------|-------------|
| GET /2/tweets         | 3,500      | 5,000       |
| POST /2/tweets        | 10,000/24h | 100/15min   |
| GET /2/users/search   | 300        | 900         |

These per-window limits are generous — the monthly read cap (15,000) is the
real bottleneck on Basic tier.

## Risks and Mitigations

| Risk                                    | Mitigation                                      |
|-----------------------------------------|-------------------------------------------------|
| 15K reads/month too low at scale        | Cache aggressively; upgrade to Pro when needed   |
| Poll creation unavailable on Free       | Confirmed: polls work on Basic (uses POST)       |
| Rate limit (429) during peak usage      | Implement exponential backoff + queue            |
| API pricing changes                     | Abstract API layer; support alternative backends |
| Poll duration limits                    | Min 5min, max 7 days — design quizzes within     |

## Decision

**Use Basic Tier ($200/month) for MVP and initial launch.**

Reasoning:
1. Free tier cannot read polls — non-starter for a quiz app.
2. Basic covers all P0/P1 features at a reasonable cost.
3. The $200 → $5,000 jump to Pro is steep; only justified at scale.
4. Design the app to be read-efficient (cache poll results, batch reads).
5. Monitor monthly read usage; upgrade to Pro if consistently hitting 12K+ reads.

## Follow-up Actions

- [ ] Create Twitter Developer Account and App
- [ ] Apply for Basic tier access
- [ ] Generate OAuth 2.0 credentials
- [ ] Run `scripts/test_twitter_api.py` to verify access levels
- [ ] Implement read-efficient caching layer from day 1
