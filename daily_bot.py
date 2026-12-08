"""
MGCooling 產業情報站 — 每日自動蒐集
- 依 config.json 的分類與搜尋字串抓 Google News RSS
- 去重、去雜訊、依時間排序、標註商機標籤
- 抓相關個股行情（Yahoo Finance，失敗時沿用上次資料）
- 若設定 ANTHROPIC_API_KEY，產生「今日三大重點」AI 摘要（可選）
- 依 config.json 的 official_site 抓官網「最新消息」，寫入 official_news
- 輸出 data/staged-news.json（等待 ChatGPT 驗收發布；公開情報）
"""
import html
import json
import os
import re
import time
import urllib.parse
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from difflib import SequenceMatcher
from email.utils import parsedate_to_datetime

import requests

TW = timezone(timedelta(hours=8))
NOW = datetime.now(timezone.utc)
DATA_PATH = os.path.join("data", "staged-news.json")
PUBLISHED_PATH = os.path.join("data", "news.json")
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"}


# ---------------------------------------------------------------- utils
def load_json(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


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
            r = requests.get(url, headers=UA, timeout=15)
            r.raise_for_status()
            return r.content
        except Exception as e:
            print(f"  ⚠️ {query}: {e} (retry {attempt + 1})")
            time.sleep(2 + attempt * 2)
    return None


def parse_rss(xml_bytes, limit):
    items = []
    if not xml_bytes:
        return items
    try:
        root = ET.fromstring(xml_bytes)
    except ET.ParseError as e:
        print(f"  ⚠️ XML 解析失敗: {e}")
        return items
    for it in root.findall("./channel/item")[:limit]:
        title, source = split_title(it.findtext("title"))
        src_node = it.find("source")
        if src_node is not None and src_node.text:
            source = src_node.text.strip()
        try:
            published = parsedate_to_datetime(it.findtext("pubDate")).astimezone(timezone.utc)
        except Exception:
            continue
        items.append({"title": title, "source": source, "link": it.findtext("link"), "published": published})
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


def collect_news(cfg, old_items):
    exclude = [w.lower() for w in cfg.get("exclude_keywords", [])]
    keep_days = cfg.get("keep_days", 30)
    per_query = cfg.get("per_query", 8)
    cutoff = NOW - timedelta(days=keep_days)

    # 舊資料先放進來（滾動保留）
    pool, keys = [], set()
    for it in old_items:
        try:
            pub = datetime.fromisoformat(it["published"])
        except Exception:
            continue
        if pub < cutoff and it.get("category") != "company":
            continue
        k = norm(it["title"])[:40]
        if k in keys:
            continue
        keys.add(k)
        pool.append(it)
    recent_titles = [norm(i["title"]) for i in pool]

    added = 0
    successful_feeds = 0
    for cat in cfg["categories"]:
        must = [m.lower() for m in cat.get("must_include", [])]
        print(f"📂 {cat['name']}")
        for q in cat["queries"]:
            raw = fetch_rss(q, cat.get("window", "7d"))
            if raw:
                try:
                    if ET.fromstring(raw).find("channel") is not None:
                        successful_feeds += 1
                except ET.ParseError:
                    pass
            for it in parse_rss(raw, per_query):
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
                    "first_seen": NOW.isoformat(),
                    "category": cat["id"],
                    "query": q,
                    "tags": tag_item(it["title"], cfg.get("tags", [])),
                })
                added += 1
            time.sleep(0.6)  # 對 Google 客氣一點

    if not successful_feeds:
        raise RuntimeError("All RSS feeds failed; preserving last valid published data")
    pool.sort(key=lambda x: x["published"], reverse=True)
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
            r = requests.get(url, headers=headers or {}, timeout=15)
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


def fetch_stocks(cfg, old_stocks):
    old = {s["symbol"]: s for s in old_stocks}
    conf = cfg.get("stocks", [])
    quotes = {}
    tw = [s["symbol"] for s in conf if "." in s["symbol"]]
    if tw:
        try:
            quotes.update(fetch_tw_quotes(tw))
        except Exception as e:
            print(f"  ⚠️ 台股報價失敗: {e}")
    for s in conf:
        if "." not in s["symbol"]:
            try:
                quotes[s["symbol"]] = fetch_us_quote(s["symbol"])
            except Exception as e:
                print(f"  ⚠️ 股價 {s['symbol']}: {e}")
            time.sleep(0.4)
    out = []
    for s in conf:
        if s["symbol"] in quotes:
            price, prev, cur = quotes[s["symbol"]]
            out.append({
                "symbol": s["symbol"], "name": s["name"], "price": round(price, 2),
                "change_pct": round((price - prev) / prev * 100, 2) if prev else None,
                "currency": cur, "updated": NOW.isoformat(), "stale": False,
            })
        elif s["symbol"] in old:
            out.append({**old[s["symbol"]], "stale": True})
    return out


# ---------------------------------------------------------------- AI summary (optional)
def ai_summary(items, cfg):
    key = os.environ.get("ANTHROPIC_API_KEY")
    if not key:
        return None
    names = {c["id"]: c["name"] for c in cfg["categories"]}
    since = NOW - timedelta(hours=36)
    fresh = [i for i in items if datetime.fromisoformat(i["published"]) >= since][:80]
    if not fresh:
        return None
    lines = "\n".join(f"- [{names.get(i['category'], '')}] {i['title']}（{i['source']}）" for i in fresh)
    prompt = (
        "你是液冷散熱公司「元鈦科技 MGCooling」的產業分析師。以下是過去一天的新聞標題。"
        "請用繁體中文寫給公司業務主管與老闆的「今日重點」：挑出 3–5 則對液冷散熱業務最有意義的事，"
        "每點一行、40 字內，說明發生什麼以及對我們業務的可能意涵（商機、客戶動向、競爭）。"
        "只根據標題，不要編造數字。只輸出條列，每行以「• 」開頭。\n\n" + lines
    )
    try:
        r = requests.post(
            "https://api.anthropic.com/v1/messages",
            headers={"x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json"},
            json={"model": os.environ.get("ANTHROPIC_MODEL") or "claude-haiku-5-5", "max_tokens": 800,
                  "messages": [{"role": "user", "content": prompt}]},
            timeout=60,
        )
        r.raise_for_status()
        text = "".join(b.get("text", "") for b in r.json().get("content", []))
        bullets = [l.lstrip("•-* ").strip() for l in text.splitlines() if l.strip()]
        return bullets[:6] or None
    except Exception as e:
        print(f"  ⚠️ AI 摘要失敗（不影響其他功能）: {e}")
        return None


# ---------------------------------------------------------------- official site news
def _plain(raw):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", raw or ""))).strip()


def fetch_official_news(cfg, old_official):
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
            r = requests.get(url, headers=UA, timeout=20)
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
        print(f"  ⚠️ 官網最新消息抓取失敗，沿用上次資料: {e}")
        return None

    out, seen = [], set()
    for p in posts:
        title = _plain((p.get("title") or {}).get("rendered"))
        link = (p.get("link") or "").strip()
        if not title or not link or "/en/" in link:
            continue
        oid = f"official-{p.get('id')}"
        if oid in seen:
            continue
        seen.add(oid)
        try:
            published = datetime.fromisoformat(p.get("date_gmt") or "").replace(tzinfo=timezone.utc)
        except Exception:
            continue
        prev = old_by_id.get(oid) or {}
        out.append({
            "id": oid,
            "title": title,
            "source": source,
            "link": link,
            "published": published.isoformat(),
            "first_seen": prev.get("first_seen") or published.isoformat(),
            "category": "company",
            "query": "官網最新消息",
            "tags": tag_item(title, cfg.get("tags", [])),
            "origin": "official",
        })
    if not out:
        print("  ⚠️ 官網最新消息是空的，沿用上次資料")
        return None
    out.sort(key=lambda x: x["published"], reverse=True)
    print(f"📰 官網最新消息 {len(out)} 則")
    return out


# ---------------------------------------------------------------- README (文字版)
def write_readme(data, cfg):
    gen = datetime.fromisoformat(data["generated_at"]).astimezone(TW)
    since = NOW - timedelta(hours=48)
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
    cfg = load_json("config.json", None)
    if not cfg:
        raise SystemExit("❌ 找不到 config.json")
    old = load_json(DATA_PATH, load_json(PUBLISHED_PATH, {}))

    items, added = collect_news(cfg, old.get("items", []))
    official = fetch_official_news(cfg, old.get("official_news") or [])
    if official is None:
        official = old.get("official_news") or []
        if official:
            print(f"📰 沿用上次官網最新消息 {len(official)} 則")
    stocks = fetch_stocks(cfg, old.get("stocks", []))
    summary = None  # ChatGPT editorial task owns analysis and publication; no paid API call.
    data = {
        "generated_at": NOW.isoformat(),
        "new_count": added,
        "summary": summary,
        "summary_at": NOW.isoformat() if summary else None,
        "categories": [
            {k: c[k] for k in ("id", "name", "icon") if k in c} | {"priority": c.get("priority", False)}
            for c in cfg["categories"]
        ],
        "tags": [{"name": t["name"], "icon": t["icon"]} for t in cfg.get("tags", [])],
        "stocks": stocks,
        "official_news": official,
        "items": items,
    }
    os.makedirs("data", exist_ok=True)
    with open(DATA_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print("💾 已輸出 data/staged-news.json，等待 AI 分析驗收發布；正式網站維持上一版")


if __name__ == "__main__":
    main()
