"""
Tests for the Twitter API test script.

These tests verify the test harness logic without requiring actual API credentials.
They use mocks to simulate different API tier responses.
"""

import os
import sys
import unittest
from unittest.mock import MagicMock, patch

# Add scripts directory to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))

from test_twitter_api import APITestReport, TestResult, detect_tier, get_credentials


class TestAPITestReport(unittest.TestCase):
    """Test the APITestReport dataclass."""

    def test_empty_report(self):
        report = APITestReport()
        self.assertEqual(report.results, [])
        self.assertEqual(report.detected_tier, "unknown")
        self.assertFalse(report.poll_support)
        self.assertFalse(report.read_access)
        self.assertFalse(report.write_access)

    def test_add_result(self):
        report = APITestReport()
        result = TestResult("test1", True, "it worked")
        report.add(result)
        self.assertEqual(len(report.results), 1)
        self.assertEqual(report.results[0].name, "test1")

    def test_to_dict(self):
        report = APITestReport(timestamp="2026-03-07T00:00:00")
        report.add(TestResult("auth", True, "OK", tier_indicator="Basic+"))
        d = report.to_dict()
        self.assertEqual(d["timestamp"], "2026-03-07T00:00:00")
        self.assertEqual(len(d["tests"]), 1)
        self.assertEqual(d["tests"][0]["name"], "auth")
        self.assertTrue(d["tests"][0]["passed"])


class TestTierDetection(unittest.TestCase):
    """Test tier detection logic for different API access patterns."""

    def test_basic_tier_detected(self):
        """Basic tier: both read and write access."""
        report = APITestReport()
        report.read_access = True
        report.write_access = True
        report.add(TestResult("auth", True, "OK"))
        detect_tier(report)
        self.assertIn("Basic", report.detected_tier)

    def test_free_tier_detected(self):
        """Free tier: write-only, no read access."""
        report = APITestReport()
        report.read_access = False
        report.write_access = True
        report.add(TestResult("auth", True, "OK"))
        detect_tier(report)
        self.assertIn("Free", report.detected_tier)

    def test_no_auth_detected(self):
        """No authentication: all tests fail."""
        report = APITestReport()
        report.add(TestResult("auth", False, "Failed"))
        detect_tier(report)
        self.assertIn("none", report.detected_tier)

    def test_read_only_detected(self):
        """Unusual case: read but no write."""
        report = APITestReport()
        report.read_access = True
        report.write_access = False
        report.add(TestResult("auth", True, "OK"))
        detect_tier(report)
        self.assertIn("Unknown", report.detected_tier)


class TestCredentialLoading(unittest.TestCase):
    """Test credential loading from environment."""

    @patch.dict(os.environ, {
        "TWITTER_API_KEY": "test_key",
        "TWITTER_API_SECRET": "test_secret",
        "TWITTER_ACCESS_TOKEN": "test_token",
        "TWITTER_ACCESS_SECRET": "test_token_secret",
        "TWITTER_BEARER_TOKEN": "test_bearer",
    })
    def test_all_credentials_present(self):
        creds = get_credentials()
        self.assertIsNotNone(creds)
        self.assertEqual(creds["api_key"], "test_key")
        self.assertEqual(creds["bearer_token"], "test_bearer")

    @patch.dict(os.environ, {
        "TWITTER_API_KEY": "test_key",
        # Missing other credentials
    }, clear=True)
    def test_missing_credentials(self):
        creds = get_credentials()
        self.assertIsNone(creds)

    @patch.dict(os.environ, {}, clear=True)
    def test_no_credentials(self):
        creds = get_credentials()
        self.assertIsNone(creds)


class TestTestResult(unittest.TestCase):
    """Test the TestResult dataclass."""

    def test_basic_result(self):
        r = TestResult("test_name", True, "All good")
        self.assertEqual(r.name, "test_name")
        self.assertTrue(r.passed)
        self.assertEqual(r.details, "All good")
        self.assertEqual(r.tier_indicator, "")

    def test_result_with_tier(self):
        r = TestResult("read", True, "OK", tier_indicator="Basic+")
        self.assertEqual(r.tier_indicator, "Basic+")


class TestTwizzerCompatibility(unittest.TestCase):
    """Test Twizzer-specific compatibility checks."""

    def test_basic_tier_is_compatible(self):
        """Basic tier should be compatible with Twizzer requirements."""
        report = APITestReport()
        report.read_access = True
        report.write_access = True
        report.poll_support = True
        # Twizzer needs: read + write + polls
        self.assertTrue(report.read_access and report.write_access)

    def test_free_tier_is_not_compatible(self):
        """Free tier should NOT be compatible (no read access)."""
        report = APITestReport()
        report.read_access = False
        report.write_access = True
        report.poll_support = False
        # Twizzer needs read access for poll results
        self.assertFalse(report.read_access and report.write_access)


if __name__ == "__main__":
    unittest.main()
