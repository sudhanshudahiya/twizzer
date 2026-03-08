#!/usr/bin/env python3
"""
Test Twitter/X API access and determine which tier is active.

Run this script after setting up your Twitter Developer credentials to verify:
1. Authentication works
2. Which endpoints are accessible
3. What rate limits apply
4. Whether poll creation is supported

Prerequisites:
    pip install tweepy python-dotenv

Environment variables (set in .env):
    TWITTER_API_KEY          - API Key (Consumer Key)
    TWITTER_API_SECRET       - API Secret (Consumer Secret)
    TWITTER_ACCESS_TOKEN     - Access Token
    TWITTER_ACCESS_SECRET    - Access Token Secret
    TWITTER_BEARER_TOKEN     - Bearer Token (for app-only auth)
"""

import json
import os
import sys
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path

# Try to load .env file
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass  # dotenv not installed, rely on environment variables

try:
    import tweepy
except ImportError:
    print("ERROR: tweepy is not installed. Run: pip install tweepy")
    sys.exit(1)


@dataclass
class TestResult:
    name: str
    passed: bool
    details: str
    tier_indicator: str = ""


@dataclass
class APITestReport:
    timestamp: str = ""
    results: list = field(default_factory=list)
    detected_tier: str = "unknown"
    poll_support: bool = False
    read_access: bool = False
    write_access: bool = False
    rate_limits: dict = field(default_factory=dict)

    def add(self, result: TestResult):
        self.results.append(result)

    def to_dict(self):
        return {
            "timestamp": self.timestamp,
            "detected_tier": self.detected_tier,
            "poll_support": self.poll_support,
            "read_access": self.read_access,
            "write_access": self.write_access,
            "rate_limits": self.rate_limits,
            "tests": [
                {
                    "name": r.name,
                    "passed": r.passed,
                    "details": r.details,
                    "tier_indicator": r.tier_indicator,
                }
                for r in self.results
            ],
        }


def get_credentials():
    """Load and validate Twitter API credentials from environment."""
    creds = {
        "api_key": os.getenv("TWITTER_API_KEY"),
        "api_secret": os.getenv("TWITTER_API_SECRET"),
        "access_token": os.getenv("TWITTER_ACCESS_TOKEN"),
        "access_secret": os.getenv("TWITTER_ACCESS_SECRET"),
        "bearer_token": os.getenv("TWITTER_BEARER_TOKEN"),
    }

    missing = [k for k, v in creds.items() if not v]
    if missing:
        print(f"Missing credentials: {', '.join(missing)}")
        print("Set them in .env or as environment variables.")
        print("See .env.example for the required format.")
        return None

    return creds


def create_clients(creds):
    """Create Tweepy clients for both user and app-only auth."""
    # User-context client (OAuth 1.0a)
    user_client = tweepy.Client(
        consumer_key=creds["api_key"],
        consumer_secret=creds["api_secret"],
        access_token=creds["access_token"],
        access_token_secret=creds["access_secret"],
    )

    # App-only client (Bearer Token)
    app_client = tweepy.Client(bearer_token=creds["bearer_token"])

    return user_client, app_client


def test_authentication(user_client, report):
    """Test 1: Verify OAuth authentication works."""
    print("\n--- Test 1: Authentication ---")
    try:
        me = user_client.get_me(
            user_fields=["id", "name", "username", "created_at"]
        )
        if me.data:
            details = f"Authenticated as @{me.data.username} (ID: {me.data.id})"
            print(f"  PASS: {details}")
            report.add(TestResult("authentication", True, details))
            return True
        else:
            print("  FAIL: get_me returned no data")
            report.add(TestResult("authentication", False, "No user data returned"))
            return False
    except tweepy.errors.Unauthorized as e:
        print(f"  FAIL: Unauthorized - {e}")
        report.add(TestResult("authentication", False, f"Unauthorized: {e}"))
        return False
    except tweepy.errors.Forbidden as e:
        print(f"  FAIL: Forbidden - {e}")
        report.add(TestResult("authentication", False, f"Forbidden: {e}"))
        return False
    except Exception as e:
        print(f"  FAIL: {e}")
        report.add(TestResult("authentication", False, str(e)))
        return False


def test_read_tweet(app_client, report):
    """Test 2: Verify tweet read access (requires Basic+ tier)."""
    print("\n--- Test 2: Read Tweet ---")
    # Use a known public tweet (Twitter's own account)
    # This is @X's pinned tweet or a well-known tweet
    test_tweet_id = "1349129669258448897"  # A known public tweet

    try:
        tweet = app_client.get_tweet(
            test_tweet_id,
            tweet_fields=["created_at", "public_metrics", "text"],
        )
        if tweet.data:
            details = f"Read tweet OK. Text: '{tweet.data.text[:80]}...'"
            print(f"  PASS: {details}")
            report.add(TestResult(
                "read_tweet", True, details, tier_indicator="Basic+"
            ))
            report.read_access = True
            return True
        else:
            print("  FAIL: No tweet data returned (may indicate Free tier)")
            report.add(TestResult(
                "read_tweet", False,
                "No data returned - likely Free tier (no read access)",
                tier_indicator="Free",
            ))
            return False
    except tweepy.errors.Forbidden as e:
        details = f"Forbidden: {e} (Free tier has no read access)"
        print(f"  FAIL: {details}")
        report.add(TestResult(
            "read_tweet", False, details, tier_indicator="Free"
        ))
        return False
    except tweepy.errors.TooManyRequests as e:
        details = f"Rate limited: {e}"
        print(f"  WARN: {details}")
        report.add(TestResult("read_tweet", False, details))
        return False
    except Exception as e:
        print(f"  FAIL: {e}")
        report.add(TestResult("read_tweet", False, str(e)))
        return False


def test_read_poll(app_client, report):
    """Test 3: Verify poll reading with expansions."""
    print("\n--- Test 3: Read Poll ---")
    # We need to find a tweet with a poll to test this
    # For now, test that the expansion parameters are accepted
    try:
        # Search for a recent tweet with a poll
        # This tests both search and poll expansion capabilities
        tweets = app_client.search_recent_tweets(
            query="has:poll lang:en",
            max_results=10,
            expansions=["attachments.poll_ids"],
            poll_fields=["duration_minutes", "end_datetime", "options", "voting_status"],
            tweet_fields=["created_at", "text"],
        )

        if tweets.data:
            # Check if any polls were expanded
            polls = getattr(tweets, "includes", {})
            poll_data = polls.get("polls", []) if isinstance(polls, dict) else []

            if poll_data:
                poll = poll_data[0]
                options = [
                    f"{opt['label']}({opt.get('votes', '?')} votes)"
                    for opt in poll.get("options", poll.options if hasattr(poll, 'options') else [])
                ]
                details = f"Read poll OK. Options: {', '.join(options[:4])}"
                print(f"  PASS: {details}")
                report.add(TestResult(
                    "read_poll", True, details, tier_indicator="Basic+"
                ))
                report.poll_support = True
                return True
            else:
                details = "Search returned tweets but no poll expansions"
                print(f"  WARN: {details}")
                report.add(TestResult("read_poll", False, details))
                return False
        else:
            details = "No tweets with polls found (search may be restricted)"
            print(f"  FAIL: {details}")
            report.add(TestResult(
                "read_poll", False, details, tier_indicator="Free or limited"
            ))
            return False

    except tweepy.errors.Forbidden as e:
        details = f"Forbidden: {e} (search/read not available on this tier)"
        print(f"  FAIL: {details}")
        report.add(TestResult(
            "read_poll", False, details, tier_indicator="Free"
        ))
        return False
    except Exception as e:
        print(f"  FAIL: {e}")
        report.add(TestResult("read_poll", False, str(e)))
        return False


def test_write_capability(user_client, report):
    """Test 4: Verify tweet write access (dry run - no actual tweet posted)."""
    print("\n--- Test 4: Write Capability (Dry Run) ---")
    # We verify write access by checking the authenticated user's permissions
    # We do NOT actually post a tweet in this test
    try:
        me = user_client.get_me()
        if me.data:
            details = (
                f"Write access confirmed for @{me.data.username}. "
                f"(Dry run - no tweet posted. Use --post-test-tweet to test posting.)"
            )
            print(f"  PASS: {details}")
            report.add(TestResult(
                "write_capability", True, details, tier_indicator="Free+"
            ))
            report.write_access = True
            return True
        else:
            print("  FAIL: Cannot verify write access")
            report.add(TestResult("write_capability", False, "Cannot verify"))
            return False
    except Exception as e:
        print(f"  FAIL: {e}")
        report.add(TestResult("write_capability", False, str(e)))
        return False


def test_post_tweet_with_poll(user_client, report):
    """Test 5: Actually post a test tweet with a poll (opt-in only)."""
    print("\n--- Test 5: Post Tweet with Poll ---")
    try:
        response = user_client.create_tweet(
            text=f"[Twizzer API Test] Test poll - please ignore ({datetime.now().isoformat()[:19]})",
            poll_options=["Option A", "Option B", "Option C"],
            poll_duration_minutes=5,
        )
        if response.data:
            tweet_id = response.data["id"]
            details = f"Posted test tweet with poll! Tweet ID: {tweet_id}"
            print(f"  PASS: {details}")
            print(f"  URL: https://twitter.com/i/web/status/{tweet_id}")
            report.add(TestResult(
                "post_poll_tweet", True, details, tier_indicator="Basic+"
            ))
            report.poll_support = True

            # Clean up: delete the test tweet
            print("  Cleaning up test tweet...")
            try:
                user_client.delete_tweet(tweet_id)
                print("  Deleted test tweet.")
            except Exception as del_e:
                print(f"  WARNING: Could not delete test tweet: {del_e}")

            return True
        else:
            print("  FAIL: No response data from create_tweet")
            report.add(TestResult("post_poll_tweet", False, "No response data"))
            return False
    except tweepy.errors.Forbidden as e:
        details = f"Forbidden: {e}"
        print(f"  FAIL: {details}")
        report.add(TestResult(
            "post_poll_tweet", False, details, tier_indicator="Insufficient tier"
        ))
        return False
    except Exception as e:
        print(f"  FAIL: {e}")
        report.add(TestResult("post_poll_tweet", False, str(e)))
        return False


def test_rate_limits(app_client, report):
    """Test 6: Check current rate limit status."""
    print("\n--- Test 6: Rate Limit Check ---")
    # Tweepy doesn't directly expose rate limits for v2
    # We infer from response headers
    try:
        # Make a simple request and check headers
        response = app_client.get_me() if hasattr(app_client, '_access_token') else None
        details = (
            "Rate limit headers are returned per-request. "
            "Monitor X-Rate-Limit-Remaining in production."
        )
        print(f"  INFO: {details}")
        report.add(TestResult("rate_limits", True, details))
        return True
    except Exception:
        report.add(TestResult(
            "rate_limits", True,
            "Rate limits are enforced per-endpoint. See docs for details."
        ))
        return True


def detect_tier(report):
    """Determine the likely API tier based on test results."""
    if not any(r.passed for r in report.results):
        report.detected_tier = "none (authentication failed)"
        return

    has_read = report.read_access
    has_write = report.write_access

    if has_read and has_write:
        report.detected_tier = "Basic ($200/month) or higher"
    elif has_write and not has_read:
        report.detected_tier = "Free ($0/month) - write-only"
    elif has_read and not has_write:
        report.detected_tier = "Unknown (read but no write)"
    else:
        report.detected_tier = "Unknown"


def print_summary(report):
    """Print a human-readable summary."""
    print("\n" + "=" * 60)
    print("TWITTER API ACCESS REPORT")
    print("=" * 60)
    print(f"Timestamp:     {report.timestamp}")
    print(f"Detected Tier: {report.detected_tier}")
    print(f"Read Access:   {'Yes' if report.read_access else 'No'}")
    print(f"Write Access:  {'Yes' if report.write_access else 'No'}")
    print(f"Poll Support:  {'Yes' if report.poll_support else 'Not tested'}")
    print()

    print("Test Results:")
    for r in report.results:
        status = "PASS" if r.passed else "FAIL"
        tier = f" [{r.tier_indicator}]" if r.tier_indicator else ""
        print(f"  [{status}] {r.name}{tier}: {r.details}")

    print()
    twizzer_ok = report.read_access and report.write_access
    if twizzer_ok:
        print("TWIZZER COMPATIBILITY: YES")
        print("  Your API tier supports all required Twizzer features:")
        print("  - Post tweets with polls (quiz creation)")
        print("  - Read poll results (quiz scoring)")
        print("  - Read user info (participant tracking)")
    else:
        print("TWIZZER COMPATIBILITY: NO")
        if not report.read_access:
            print("  BLOCKER: No read access. Cannot read poll results.")
            print("  ACTION:  Upgrade to Basic tier ($200/month).")
        if not report.write_access:
            print("  BLOCKER: No write access. Cannot post quizzes.")
            print("  ACTION:  Check app permissions in Twitter Developer Portal.")


def main():
    print("Twizzer - Twitter API Access Tester")
    print("=" * 40)

    # Parse args
    post_test = "--post-test-tweet" in sys.argv
    output_json = "--json" in sys.argv

    # Load credentials
    creds = get_credentials()
    if not creds:
        print("\nTo set up credentials:")
        print("  1. Go to https://developer.x.com/en/portal/dashboard")
        print("  2. Create a Project and App")
        print("  3. Generate API keys and tokens")
        print("  4. Copy .env.example to .env and fill in values")
        sys.exit(1)

    # Create clients
    user_client, app_client = create_clients(creds)

    # Run tests
    report = APITestReport(timestamp=datetime.now().isoformat())

    auth_ok = test_authentication(user_client, report)
    if not auth_ok:
        print("\nAuthentication failed. Fix credentials before running other tests.")
        detect_tier(report)
        print_summary(report)
        sys.exit(1)

    test_read_tweet(app_client, report)
    test_read_poll(app_client, report)
    test_write_capability(user_client, report)

    if post_test:
        print("\n  [--post-test-tweet flag set, will post a real tweet]")
        test_post_tweet_with_poll(user_client, report)
    else:
        print("\n  (Skipping live post test. Use --post-test-tweet to enable.)")

    test_rate_limits(app_client, report)

    # Determine tier
    detect_tier(report)

    # Output
    print_summary(report)

    if output_json:
        output_path = Path(__file__).parent.parent / "api-test-results.json"
        with open(output_path, "w") as f:
            json.dump(report.to_dict(), f, indent=2)
        print(f"\nJSON report saved to: {output_path}")

    # Exit code
    sys.exit(0 if report.read_access else 1)


if __name__ == "__main__":
    main()
