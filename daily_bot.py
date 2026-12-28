"""
MGCooling 產業情報站 — 每日自動蒐集
- 依 config.json 的分類與搜尋字串抓 Google News RSS
- 去重、去雜訊、依時間排序、標註商機標籤
- 抓相關個股行情（Yahoo Finance，失敗時沿用上次資料）
- 依 config.json 的 official_site 抓官網「最新消息」，寫入 official_news
- 輸出 data/staged-news.json（等待 ChatGPT 驗收發布；公開情報）
"""
import html
import json
import os
import re
import tempfile
import time
import urllib.parse
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from difflib import SequenceMatcher
from email.utils import parsedate_to_datetime

TW = timezone(timedelta(hours=8))
CONFIG_PATH = "config.json"
DATA_PATH = os.path.join("data", "staged-news.json")
PUBLISHED_PATH = os.path.join("data", "news.json")
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"}


# ---------------------------------------------------------------- utils
def http_get(*args, **kwargs):
    # Keep offline validation and the pre-install batch check standard-library only.
    import requests
    return requests.get(*args, **kwargs)


def _unique_keys(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError("duplicate JSON key")
    return obj


def _invalid_number(value):
    raise ValueError("non-finite JSON number")


def load_json(path):
    # A missing or corrupt stage may contain unpublished items. Never reset to news.json.
    with open(path, encoding="utf-8") as f:
        return json.load(f, object_pairs_hook=_unique_keys, parse_constant=_invalid_number)


def timestamp(value):
    stamp = datetime.fromisoformat(value)
    if stamp.utcoffset() is None:
        raise ValueError("timestamp without timezone")
    return stamp


def web_link(url):
    if not isinstance(url, str) or any(c.isspace() or ord(c) < 32 for c in url):
        return False
    try:
        parsed = urllib.parse.urlsplit(url)
        return (parsed.scheme == "https" and bool(parsed.hostname) and parsed.username is None
                and parsed.port in (None, 443) and "\\" not in url)
    except ValueError:
        return False


def validate_snapshot(data, now):
    """Check schema and batch consistency without requiring an article per category."""
    stamp = timestamp(data["generated_at"])
    if stamp > now:
        raise ValueError("future batch")
    for k in ("items", "categories", "tags", "stocks", "official_news"):
        if not isinstance(data[k], list):
            raise ValueError(f"invalid {k}")
    categories = {c["id"] for c in data["categories"]}
    if (not categories or len(categories) != len(data["categories"]) or not data["items"]
            or any(not c["id"] or not c["name"] for c in data["categories"])):
        raise ValueError("empty items or invalid categories")
    if data["summary"] is not None or data["summary_at"] is not None:
        raise ValueError("unexpected legacy summary")
    fresh_count = 0
    for key in ("items", "official_news"):
        ids = set()
        for row in data[key]:
            if (any(not isinstance(row[f], str) or not row[f].strip()
                    for f in ("id", "title", "query", "source"))
                    or row["id"] in ids or row["category"] not in categories
                    or not isinstance(row["tags"], list) or not web_link(row["link"])):
                raise ValueError(f"invalid or duplicate row in {key}")
            ids.add(row["id"])
            first = timestamp(row["first_seen"])
            if not timestamp(row["published"]) <= first <= stamp:
                raise ValueError(f"invalid publication/first_seen in {key}")
            if key == "items":
                if row["id"] != norm(row["title"])[:40]:
                    raise ValueError("item id does not match title")
                fresh_count += first == stamp
    if type(data["new_count"]) is not int or fresh_count != data["new_count"]:
        raise ValueError("new_count does not match first_seen")
    if len({x["symbol"] for x in data["stocks"]}) != len(data["stocks"]):
        raise ValueError("duplicate stock symbol")
    for quote in data["stocks"]:
        if timestamp(quote["updated"]) > stamp or not quote["price"] > 0:
            raise ValueError("invalid stock quote")
    return stamp


def validate_retention(previous, candidate, keep_days):
    """Every unexpired article must survive the transition with its original first_seen."""
    cutoff = timestamp(candidate["generated_at"]) - timedelta(days=keep_days)
    current = {row["id"]: row for row in candidate["items"]}
    for row in previous["items"]:
        if row["category"] == "company" or timestamp(row["published"]) >= cutoff:
            if current.get(row["id"]) != row:
                raise ValueError("unexpired article missing or changed")


def write_stage(data, previous):
    # Same-directory rename keeps an interrupted write from truncating the last batch.
    tmp = tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=os.path.dirname(DATA_PATH) or ".",
                                      prefix=".staged-", delete=False)
    try:
        with tmp:
            json.dump(data, tmp, ensure_ascii=False, indent=1, allow_nan=False)
            tmp.flush()
            os.fsync(tmp.fileno())
        if load_json(DATA_PATH) != previous:
            raise RuntimeError("staged data changed during collection")
        os.chmod(tmp.name, os.stat(DATA_PATH).st_mode & 0o666)
        os.replace(tmp.name, DATA_PATH)
    finally:
        if os.path.exists(tmp.name):
            os.unlink(tmp.name)


def norm(text):
    """標題正規化：用於去重比對"""
    text = text.lower()
    return re.sub(r"[\W_]+", "", text)


def split_title(raw):
    """Google News 標題格式為『標題 - 媒體』，拆開"""
    raw = html.unescape(raw or "").strip()
    if " - " in raw:
        title, source = raw.rsplit(" - ", 1)
        return title.strip(), source.strip()
    return raw, ""


# ---------------------------------------------------------------- news
def fetch_rss(query, window):
    q = f"{query} when:{window}" if window else query
    locale = {"hl": "zh-TW", "gl": "TW", "ceid": "TW:zh-Hant"} if re.search(r"[\u3400-\u9fff]", query) else {"hl": "en-US", "gl": "US", "ceid": "US:en"}
    url = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": q, **locale})
    for attempt in range(3):
        try:
            r = http_get(url, headers=UA, timeout=15)
            r.raise_for_status()
            channel = ET.fromstring(r.content).find("channel")
            if channel is None:
                raise ValueError("missing RSS channel")
            return channel
        except Exception as e:
            print(f"  RSS {type(e).__name__} ({attempt + 1}/3)")
            if attempt < 2:
                time.sleep(2 + attempt * 2)
    return None


def parse_rss(channel, limit, now):
    items = []
    for it in channel.findall("item")[:limit]:
        title, source = split_title(it.findtext("title"))
        source = (it.findtext("source") or source).strip()
        link = (it.findtext("link") or "").strip()
        if not norm(title) or not source or not web_link(link):
            continue
        try:
            published = parsedate_to_datetime(it.findtext("pubDate"))
            if published.utcoffset() is None or published > now:
                continue
        except (ValueError, TypeError, OverflowError):
            continue
        items.append({"title": title, "source": source, "link": link,
                      "published": published.astimezone(timezone.utc)})
    return items


def tag_item(title, tag_rules):
    low = title.lower()
    return [t["name"] for t in tag_rules if any(w.lower() in low for w in t["words"])]


def is_duplicate(key, title, pool_keys, recent_titles):
    if key in pool_keys:
        return True
    n = norm(title)
    for other in recent_titles:
        if abs(len(other) - len(n)) < 12 and SequenceMatcher(None, n, other).ratio() > 0.82:
            return True
    return False


def collect_news(cfg, old_items, now):
    exclude = [w.lower() for w in cfg.get("exclude_keywords", [])]
    keep_days = cfg.get("keep_days", 30)
    per_query = cfg.get("per_query", 8)
    cutoff = now - timedelta(days=keep_days)

    # 舊資料先放進來（滾動保留）
    pool, keys = [], set()
    for it in old_items:
        pub = timestamp(it["published"])
        if pub < cutoff and it.get("category") != "company":
            continue
        keys.add(it["id"])
        pool.append(it)
    recent_titles = [norm(i["title"]) for i in pool]

    added = 0
    successful_feeds = total_feeds = valid_rows = 0
    for cat in cfg["categories"]:
        must = [m.lower() for m in cat.get("must_include", [])]
        print(f"📂 {cat['name']}")
        failed = 0
        for q in cat["queries"]:
            total_feeds += 1
            channel = fetch_rss(q, cat.get("window", "7d"))
            if channel is None:
                failed += 1
                continue
            rows = parse_rss(channel, per_query, now)
            if not rows and channel.find("item") is not None:
                # Distinguish a genuinely empty query from a malformed/future-only response.
                failed += 1
                continue
            successful_feeds += 1
            valid_rows += len(rows)
            for it in rows:
                low = it["title"].lower()
                if any(w in low for w in exclude):
                    continue
                if must and not any(m in low for m in must):
                    continue
                # 公司新聞保留較久，其他依 keep_days
                if it["published"] < cutoff and cat["id"] != "company":
                    continue
                k = norm(it["title"])[:40]
                if is_duplicate(k, it["title"], keys, recent_titles):
                    continue
                keys.add(k)
                recent_titles.append(norm(it["title"]))
                pool.append({
                    "id": k,
                    "title": it["title"],
                    "source": it["source"],
                    "link": it["link"],
                    "published": it["published"].isoformat(),
                    "first_seen": now.isoformat(),
                    "category": cat["id"],
                    "query": q,
                    "tags": tag_item(it["title"], cfg.get("tags", [])),
                })
                added += 1
            time.sleep(0.6)  # 對 Google 客氣一點
        if failed:
            print(f"::warning::RSS {cat['id']} failed={failed}/{len(cat['queries'])}")

    print(f"RSS successful={successful_feeds}/{total_feeds} valid_rows={valid_rows} added={added}")
    if not successful_feeds or not pool:
        raise RuntimeError("No successful RSS query or no retained articles. Previous stage kept.")
    if not added:
        print("::warning::RSS new_count=0. Retained articles keep their original first_seen.")
    pool.sort(key=lambda x: timestamp(x["published"]), reverse=True)
    print(f"✅ 新增 {added} 則，資料庫共 {len(pool)} 則")
    return pool, added


# ---------------------------------------------------------------- stocks
def _num(v):
    try:
        f = float(str(v).split("_")[0])
        return f if f > 0 else None
    except Exception:
        return None


def get_with_retry(url, headers=None, tries=4):
    err = None
    for i in range(tries):
        try:
            r = http_get(url, headers=headers or {}, timeout=15)
            r.raise_for_status()
            return r
        except Exception as e:
            err = e
            time.sleep(1.5 * (i + 1))
    raise err


def fetch_tw_quotes(symbols):
    """台股：證交所 MIS 公開報價（上市 .TW / 上櫃 .TWO）"""
    chans = []
    for sym in symbols:
        code, ex = sym.split(".")
        chans.append(f"{'otc' if ex.upper() == 'TWO' else 'tse'}_{code}.tw")
    url = "https://mis.twse.com.tw/stock/api/getStockInfo.jsp?json=1&delay=0&ex_ch=" + "|".join(chans)
    r = get_with_retry(url)
    out = {}
    for m in r.json().get("msgArray", []):
        prev = _num(m.get("y"))
        price = _num(m.get("z")) or _num((m.get("trade") or {}).get("z")) or _num(m.get("b")) or prev
        sym = f"{m['c']}.{'TWO' if m.get('ex') == 'otc' else 'TW'}"
        if price:
            out[sym] = (price, prev, "TWD")
    return out


def fetch_us_quote(sym):
    """美股：Yahoo Finance chart API"""
    err = None
    for host in ("query2", "query1", "query2"):
        try:
            r = get_with_retry(f"https://{host}.finance.yahoo.com/v8/finance/chart/{sym}?range=5d&interval=1d",
                               headers=UA, tries=2)
            res = r.json()["chart"]["result"][0]
            closes = [c for c in res["indicators"]["quote"][0]["close"] if c is not None]
            price = res["meta"].get("regularMarketPrice") or closes[-1]
            prev = closes[-2] if len(closes) >= 2 else res["meta"].get("chartPreviousClose")
            return price, prev, res["meta"].get("currency", "USD")
        except Exception as e:
            err = e
    raise err


def fetch_stocks(cfg, old_stocks, now):
    old = {s["symbol"]: s for s in old_stocks}
    conf = cfg.get("stocks", [])
    quotes = {}
    tw = [s["symbol"] for s in conf if "." in s["symbol"]]
    if tw:
        try:
            quotes.update(fetch_tw_quotes(tw))
        except Exception as e:
            print(f"  ⚠️ 台股報價失敗: {type(e).__name__}")
    for s in conf:
        if "." not in s["symbol"]:
            try:
                quotes[s["symbol"]] = fetch_us_quote(s["symbol"])
            except Exception as e:
                print(f"  ⚠️ 股價 {s['symbol']}: {type(e).__name__}")
            time.sleep(0.4)
    out = []
    for s in conf:
        if s["symbol"] in quotes:
            price, prev, cur = quotes[s["symbol"]]
            out.append({
                "symbol": s["symbol"], "name": s["name"], "price": round(price, 2),
                "change_pct": round((price - prev) / prev * 100, 2) if prev else None,
                "currency": cur, "updated": now.isoformat(), "stale": False,
            })
        elif s["symbol"] in old:
            out.append({**old[s["symbol"]], "stale": True})
    if len(quotes) < len(conf):
        print(f"::warning::Stocks refreshed={len(quotes)}/{len(conf)} retained={len(out) - len(quotes)}")
    return out


# ---------------------------------------------------------------- official site news
def _plain(raw):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", raw or ""))).strip()


def fetch_official_news(cfg, old_official, now):
    """抓官網最新消息。失敗時回傳 None，呼叫端沿用上一筆，避免把清單清空。"""
    conf = cfg.get("official_site") or {}
    api = conf.get("posts_api")
    cat = conf.get("category_id")
    if not api or not cat:
        return None
    source = conf.get("source_name") or "元鈦官網"
    old_by_id = {i["id"]: i for i in (old_official or []) if isinstance(i, dict) and i.get("id")}
    posts = []
    try:
        page = 1
        while page <= 10:
            url = api + "?" + urllib.parse.urlencode({
                "categories": cat,
                "per_page": 100,
                "page": page,
                "orderby": "date",
                "order": "desc",
                "_fields": "id,date_gmt,link,title",
            })
            r = http_get(url, headers=UA, timeout=20)
            if r.status_code == 400 and page > 1:
                break
            r.raise_for_status()
            batch = r.json()
            if not isinstance(batch, list):
                raise ValueError("官網回傳不是文章清單")
            posts.extend(batch)
            total_pages = int(r.headers.get("X-WP-TotalPages") or 1)
            if page >= total_pages or not batch:
                break
            page += 1
    except Exception as e:
        print(f"  ⚠️ 官網最新消息抓取失敗，沿用上次資料: {type(e).__name__}")
        return None

    out, seen = [], set()
    for p in posts:
        if not isinstance(p, dict) or not isinstance(p.get("title"), dict):
            continue
        if not isinstance(p["title"].get("rendered"), str) or not isinstance(p.get("link"), str):
            continue
        title = _plain(p["title"]["rendered"])
        link = p["link"].strip()
        if (not title or not web_link(link) or not p.get("id") or "/en/" in link
                or urllib.parse.urlsplit(link).hostname != urllib.parse.urlsplit(api).hostname):
            continue
        oid = f"official-{p.get('id')}"
        if oid in seen:
            continue
        try:
            published = datetime.fromisoformat(p.get("date_gmt") or "")
            if published.tzinfo is None:  # WordPress date_gmt is UTC without an explicit offset.
                published = published.replace(tzinfo=timezone.utc)
            if published > now:
                continue
        except Exception:
            continue
        prev = old_by_id.get(oid) or {}
        if prev and timestamp(prev["first_seen"]) < published:
            return None
        seen.add(oid)
        out.append({
            "id": oid,
            "title": title,
            "source": source,
            "link": link,
            "published": published.isoformat(),
            "first_seen": prev.get("first_seen") or now.isoformat(),
            "category": "company",
            "query": "官網最新消息",
            "tags": tag_item(title, cfg.get("tags", [])),
            "origin": "official",
        })
    if not out or old_by_id.keys() - seen:
        return None
    out.sort(key=lambda x: timestamp(x["published"]), reverse=True)
    print(f"📰 官網最新消息 {len(out)} 則")
    return out


# ---------------------------------------------------------------- README (文字版)
def write_readme(data, cfg):
    gen = datetime.fromisoformat(data["generated_at"]).astimezone(TW)
    since = gen - timedelta(hours=48)
    lines = [
        f"# 🧊 MGCooling 產業情報站 — {gen:%Y/%m/%d}",
        "",
        f"> 網頁版：https://odinchen2025.github.io/mgcooling-news-bot/　｜　更新時間 {gen:%Y/%m/%d %H:%M}（台北）",
        "",
    ]
    if data.get("summary"):
        lines += ["## ✨ 今日重點（AI 摘要）", ""] + [f"- {b}" for b in data["summary"]] + [""]
    for cat in cfg["categories"]:
        if cat["id"] == "company" and data.get("official_news"):
            its = data["official_news"][:6]
        else:
            its = [i for i in data["items"] if i["category"] == cat["id"]
                   and (cat["id"] == "company" or datetime.fromisoformat(i["published"]) >= since)][:6]
        if not its:
            continue
        lines += [f"## {cat.get('icon', '')} {cat['name']}", ""]
        for i in its:
            d = datetime.fromisoformat(i["published"]).astimezone(TW)
            tags = " ".join(f"`{t}`" for t in i["tags"])
            lines.append(f"- {d:%m/%d} [{i['title']}]({i['link']}) — {i['source']} {tags}")
        lines.append("")
    with open("README.md", "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


# ---------------------------------------------------------------- main
def main():
    now = datetime.now(timezone.utc)
    cfg = load_json(CONFIG_PATH)
    old = load_json(DATA_PATH)
    published = load_json(PUBLISHED_PATH)
    old_stamp = validate_snapshot(old, now)
    if not validate_snapshot(published, now) <= old_stamp < now:
        raise ValueError("stage is older than published data or clock did not advance")
    days = cfg.get("keep_days", 30)
    if type(days) is not int or days <= 0:
        raise ValueError("invalid keep_days")
    validate_retention(published, old, days)

    items, added = collect_news(cfg, old["items"], now)
    official = fetch_official_news(cfg, old["official_news"], now)
    if official is None:
        official = old["official_news"]
        print(f"::warning::Official news unavailable. Retained {len(official)} rows.")
    stocks = fetch_stocks(cfg, old["stocks"], now)
    data = {
        "generated_at": now.isoformat(),
        "new_count": added,
        "summary": None,
        "summary_at": None,
        "categories": [
            {k: c[k] for k in ("id", "name", "icon") if k in c} | {"priority": c.get("priority", False)}
            for c in cfg["categories"]
        ],
        "tags": [{"name": t["name"], "icon": t["icon"]} for t in cfg.get("tags", [])],
        "stocks": stocks,
        "official_news": official,
        "items": items,
    }
    validate_snapshot(data, now)
    validate_retention(old, data, days)
    write_stage(data, old)
    print("💾 已輸出 data/staged-news.json，等待 AI 分析驗收發布；正式網站維持上一版")


if __name__ == "__main__":
    main()
