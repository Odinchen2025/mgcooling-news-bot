"""Offline collector checks. All HTTP is mocked, writes go only to a temporary directory."""
import io
import json
import tempfile
import unittest
from contextlib import redirect_stdout
from copy import deepcopy
from datetime import datetime, timedelta, timezone
from email.utils import format_datetime
from pathlib import Path
from unittest.mock import Mock, patch

import daily_bot as bot


NOW = datetime(2026, 12, 28, 2, tzinfo=timezone.utc)
BEFORE = (NOW - timedelta(days=1)).isoformat()
CFG = {"categories": [{"id": "company", "name": "Company", "queries": ["one"]}],
       "official_site": {"posts_api": "https://example.org/posts", "category_id": 21}}
OLD = {"generated_at": BEFORE, "new_count": 1, "summary": None, "summary_at": None,
       "categories": [{"id": "company", "name": "Company", "priority": False}],
       "tags": [], "stocks": [], "official_news": [],
       "items": [{"id": "previous", "title": "Previous", "source": "Source",
                  "link": "https://example.org/old", "published": BEFORE, "first_seen": BEFORE,
                  "category": "company", "query": "one", "tags": []}]}


def rss(title="Current", at=NOW, link="https://example.org/news"):
    return (f"<item><title>{title} - Source</title><link>{link}</link>"
            f"<pubDate>{format_datetime(at)}</pubDate></item>")


def response(items=""):
    return Mock(content=f"<rss><channel>{items}</channel></rss>".encode())


class CollectionTests(unittest.TestCase):
    def setUp(self):
        self.get = self.enterContext(patch.object(bot, "http_get", return_value=response()))
        self.enterContext(patch.object(bot.time, "sleep"))
        self.logs = self.enterContext(redirect_stdout(io.StringIO()))
        self.tmp = Path(self.enterContext(tempfile.TemporaryDirectory()))
        config = self.tmp / "config.json"
        config.write_text(json.dumps(CFG), encoding="utf-8")
        self.enterContext(patch.object(bot, "CONFIG_PATH", config))
        self.stage = self.tmp / "staged-news.json"
        self.published = self.tmp / "news.json"
        for name, path in (("DATA_PATH", self.stage), ("PUBLISHED_PATH", self.published)):
            self.enterContext(patch.object(bot, name, path))
            path.write_text(json.dumps(OLD), encoding="utf-8")

    def test_offline_full_collection_keeps_schema_and_existing_rows(self):
        self.get.side_effect = [response(rss() + rss() + rss("Previous")),
                                ConnectionError("must not appear in logs")]
        with patch.object(bot, "datetime", wraps=datetime) as clock:
            clock.now.return_value = NOW
            bot.main()
        new = bot.load_json(self.stage)
        self.assertEqual(set(new), set(OLD))
        self.assertEqual(new["new_count"], 1)
        self.assertEqual(new["items"][0]["first_seen"], new["generated_at"])
        self.assertEqual(new["items"][1:], OLD["items"])
        self.assertEqual(bot.load_json(self.published), OLD)
        self.assertNotIn("must not appear", self.logs.getvalue())
        self.assertEqual(self.get.call_count, 2)

    def test_bad_or_missing_stage_never_falls_back(self):
        for broken in ("{", '{"k": NaN}', '{"items": [], "items": []}', json.dumps(dict(OLD, items=[]))):
            with self.subTest(broken=broken[:8]):
                self.stage.write_text(broken, encoding="utf-8")
                with self.assertRaises(ValueError):
                    bot.main()
                self.assertEqual(self.stage.read_text(encoding="utf-8"), broken)
        self.stage.unlink()
        with self.assertRaises(FileNotFoundError):
            bot.main()
        self.get.assert_not_called()

    def test_corrupt_metadata_or_rows_are_rejected(self):
        for change in ({"new_count": 0}, {"generated_at": (NOW + timedelta(days=1)).isoformat()},
                       {"generated_at": "2026-12-28"}, {"categories": OLD["categories"] * 2},
                       {"items": OLD["items"] * 2}, {"new_count": True}):
            with self.subTest(change=next(iter(change))), self.assertRaises(ValueError):
                bot.validate_snapshot(dict(OLD, **change), NOW)
        for key, value in (("id", "wrong"), ("first_seen", NOW.isoformat()),
                           ("published", NOW.isoformat()), ("source", ""),
                           ("category", "unknown"), ("link", "javascript:void(0)")):
            candidate = deepcopy(OLD)
            candidate["items"][0][key] = value
            with self.subTest(key=key), self.assertRaises(ValueError):
                bot.validate_snapshot(candidate, NOW)

    def test_offset_equivalence(self):
        data = deepcopy(OLD)
        data["items"][0]["first_seen"] = bot.timestamp(BEFORE).astimezone(bot.TW).isoformat()
        self.assertEqual(bot.validate_snapshot(data, NOW), bot.timestamp(BEFORE))

    def test_retries_and_filters_unusable_rss_rows(self):
        items = (rss() + rss("Tomorrow", NOW + timedelta(minutes=1)) +
                 rss("Unsafe", link="javascript:x") + rss("Unknown", NOW.replace(tzinfo=None)))
        self.get.side_effect = [TimeoutError(), Mock(content=b"<bad>"), response(items)]
        data, count = bot.collect_news(CFG, [], NOW)
        self.assertEqual(self.get.call_count, 3)
        self.assertEqual([x["title"] for x in data], ["Current"])
        self.assertEqual(count, 1)

    def test_total_rss_failure_with_history_cannot_refresh_timestamp(self):
        self.get.side_effect = TimeoutError()
        with self.assertRaises(RuntimeError):
            bot.collect_news(CFG, OLD["items"], NOW)
        self.assertEqual(self.get.call_count, 3)
        self.assertIn("successful=0/1", self.logs.getvalue())

    def test_all_expired_and_no_data_cannot_empty_stage(self):
        expired = dict(OLD["items"][0], category="tech", published=(NOW - timedelta(days=31)).isoformat())
        with self.assertRaises(RuntimeError):
            bot.collect_news(CFG, [expired], NOW)
        bot.validate_retention({"items": [expired]}, OLD | {"items": [], "generated_at": NOW.isoformat()}, 30)
        with self.assertRaises(ValueError):
            bot.validate_retention(OLD, OLD | {"items": []}, 30)

    def test_partial_outage_and_zero_additions_only_warn(self):
        cfg = deepcopy(CFG)
        cfg["categories"].append({"id": "tech", "name": "Tech", "queries": ["two"]})
        self.get.side_effect = [response(), TimeoutError(), TimeoutError(), TimeoutError()]
        self.assertEqual(bot.collect_news(cfg, OLD["items"], NOW), (OLD["items"], 0))
        self.assertIn("::warning::RSS tech failed=1/1", self.logs.getvalue())
        self.assertIn("::warning::RSS new_count=0", self.logs.getvalue())
        self.assertIn("successful=1/2", self.logs.getvalue())

    def test_official_news_first_seen_and_incomplete_response(self):
        post = {"id": 1, "title": {"rendered": "Press"}, "link": "https://example.org/p",
                "date_gmt": "2026-12-26T00:00:00"}
        resp = self.get.return_value
        resp.headers = {}
        resp.json.return_value = [post, dict(post, id=2, date_gmt="2026-12-30T00:00:00")]
        rows = bot.fetch_official_news(CFG, [], NOW)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["first_seen"], NOW.isoformat())
        resp.json.return_value = [dict(post, id=3), dict(post, date_gmt="2026-12-30T00:00:00")]
        self.assertIsNone(bot.fetch_official_news(CFG, rows, NOW))

    def test_quote_failure_retains_price_and_marks_stale(self):
        self.get.side_effect = TimeoutError()
        quote = {"symbol": "123.TW", "price": 40, "updated": BEFORE, "stale": False}
        rows = bot.fetch_stocks({"stocks": [{"symbol": "123.TW"}]}, [quote], NOW)
        self.assertEqual(rows, [dict(quote, stale=True)])
        self.assertEqual(self.get.call_count, 4)

    def test_interrupted_write_and_concurrent_change_keep_last_file(self):
        original = self.stage.read_bytes()
        with patch.object(bot.os, "replace", side_effect=OSError()), self.assertRaises(OSError):
            bot.write_stage(OLD, OLD)
        self.assertEqual(self.stage.read_bytes(), original)
        with self.assertRaises(RuntimeError):
            bot.write_stage(OLD, {})
        self.assertEqual(self.stage.read_bytes(), original)
        self.assertFalse(list(self.tmp.glob(".staged-*")))


if __name__ == "__main__":
    unittest.main()
