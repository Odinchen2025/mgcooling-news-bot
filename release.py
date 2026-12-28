"""Single-repository editorial gate. Read-only unless the publish command is explicit.
Drafts and the recovery journal belong in a private workspace outside the checkout.
"""
import argparse
import base64
import copy
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import shutil
import tempfile
import time
from datetime import date, datetime, timezone
from urllib.parse import urlsplit
from daily_bot import (TW, load_json, timestamp, validate_retention, validate_snapshot,
                       web_link, _unique_keys, _invalid_number)

REPO = "Odinchen2025/mgcooling-news-bot"
API = "https://api.github.com/repos/" + REPO
SITE = "https://odinchen2025.github.io/mgcooling-news-bot/"
STAGE, NEWS = "data/staged-news.json", "data/news.json"
SECTIONS = dict(modules="company radar watchlist benchmark sources archive".split(),
                topics="ceo sales competitor tech factory quality si standards".split(),
                roles="all ceo sales engineering".split())
PARTS = ("summary", "insights", "modules", "topics", "categories", "roles")
SECRET = re.compile(r"(?i)(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_|sk-[a-zA-Z0-9_-]{18,}|"
                    r"-----BEGIN [A-Z ]*PRIVATE KEY|Bearer\s+\S{8,}|(?:password|access_token|"
                    r"api[_-]?key|client_secret)\s*[:=]\s*[^\s]+|公司機密|內部限定|未公開客戶|"
                    r"(?<!\w)BOM(?!\w)|[\w.+-]+@[\w.-]+\.[a-z]{2,})")

class Blocked(ValueError):
    pass

def require(ok, message):
    if not ok:
        raise Blocked(message)

def now():
    return datetime.now(timezone.utc)

def parse(raw):
    return json.loads(raw, object_pairs_hook=_unique_keys, parse_constant=_invalid_number)

def encode(data):
    return json.dumps(data, indent=1, ensure_ascii=False, allow_nan=False).encode()

def blob(raw):
    return hashlib.sha1(b"blob " + str(len(raw)).encode() + b"\0" + raw).hexdigest()

def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        temp = Path(f.name)
        f.write(data if isinstance(data, bytes) else encode(data))
        f.flush()
        os.fsync(f.fileno())
    os.replace(temp, path)

def window(value):
    d = value.astimezone(TW)
    if (d.hour, d.minute) < (6, 30):
        return None
    pm = d.weekday() < 5 and (d.hour, d.minute) >= (14, 10)
    return d.date().isoformat() + ("-PM" if pm else "-AM")

def gate(stage, published, clock, scheduled=None):
    s = validate_snapshot(stage, clock)
    p = validate_snapshot(published, clock)
    require("editorial" not in stage, "staging already contains editorial")
    require(s >= p, "staging behind published")
    if s == p:
        require({k:v for k,v in published.items() if k != "editorial"} == stage,
                "same timestamp with different payload")
        ed = published.get("editorial", {})
        require(ed.get("source_generated_at") == published["generated_at"]
                and ed.get("status") == "reviewed" and ed.get("publisher") == "ChatGPT",
                "same batch without confirmed editorial")
        return "VERIFY_ONLY"
    validate_retention(published, stage, 30)
    require(stage["categories"] == published["categories"], "category schema changed, review config")
    require({x["id"] for x in published["official_news"]} <= {x["id"] for x in stage["official_news"]},
            "official news lost")
    require({q["symbol"] for q in published["stocks"]} <= {q["symbol"] for q in stage["stocks"]},
            "stock rows missing")
    slot = (scheduled or clock).astimezone(TW)
    if slot.weekday() >= 5 and slot.hour >= 14:
        return "WEEKEND_SKIP"
    if not window(clock) or window(slot) != window(clock) or window(s) != window(clock):
        return "STALE"
    if window(p) == window(s):
        return "ALREADY_PUBLISHED_WINDOW"
    if stage["new_count"] == 0:
        return "NO_FRESH_ITEMS"
    return "ELIGIBLE"

def words(obj, names, location):
    for k in names.split():
        require(isinstance(obj.get(k), str) and obj[k].strip(), location+"."+k)

def exact(obj, required, where):
    require(type(obj) is dict, where+" invalid object")
    missing, extra = set(required)-set(obj), set(obj)-set(required)
    require(not missing and not extra, f"{where} missing={sorted(missing)} extra={sorted(extra)}")

def audit(stage, ed, evidence, clock):
    exact(ed, [*PARTS,"publisher","status","analyzed_at","module_analyzed_at",
               "source_generated_at"], "editorial")
    stamp = stage["generated_at"]
    require(ed["source_generated_at"] == evidence["source_generated_at"] == stamp,
            "source_generated_at mismatch")
    require(ed["publisher"] == "ChatGPT" and ed["status"] == "reviewed", "not reviewed")
    for key in ["analyzed_at","module_analyzed_at"]:
        require(timestamp(stamp) <= timestamp(ed[key]) <= clock, "invalid "+key)
    words(ed,"summary","editorial")
    require(re.search("[一-鿿]",ed["summary"]), "summary language")
    records, used = {}, set()
    for item in evidence["records"]:
        src = item["source"]
        exact(src, ["name","url","date","type"], "source")
        words(src,"name url date type","source")
        words(item,"evidence","record")
        url = src["url"]
        require(web_link(url) and "." in urlsplit(url).hostname and url not in records
                and not re.search(r"(?i)(?:[?&](?:token|key|sig|auth|code)=|\.local/)",url),
                "invalid or duplicated URL")
        require(date.fromisoformat(src["date"]) <= timestamp(ed["analyzed_at"]).astimezone(TW).date(),
                "future source")
        records[url] = src
    def refs(obj, where, strong=False):
        ss = obj.get("sources")
        require(type(ss) is list, where+".sources")
        require(ss or (not strong and re.search("未|無|缺",obj.get("summary",""))), where+".sources empty")
        seen = set()
        for src in ss:
            url = src["url"]
            require(records.get(url)==src and url not in seen, where+" unknown or repeated source")
            if where in ("modules.company","categories.company"):
                require(urlsplit(url).hostname in ("mg-cooling.com","www.mg-cooling.com"),
                        "company requires official public information")
            used.add(url)
            seen.add(url)
        if strong:
            require(any(not re.search("待核|標題|未核|轉引|線索|引用關係", t["type"])
                        and urlsplit(t["url"]).hostname!="news.google.com" for t in ss),
                    where+" verified source missing")
        return seen
    ins = ed["insights"]
    require(isinstance(ins,list) and 3 <= len(ins) <= 5, "insights count")
    ids = {x["id"] for x in stage["items"] if timestamp(x["first_seen"])==timestamp(stamp)}
    title_map = {}
    for i,x in enumerate(ins):
        loc = f"insights[{i}]"
        keys = "role confidence title fact analysis action uncertainty"
        exact(x,keys.split()+["sources"],loc)
        words(x,keys,loc)
        title = x["title"]
        require(title not in title_map and x["role"] in SECTIONS["roles"] and
                x["confidence"] in ["low","medium","high"], loc+" duplicate title/role/confidence")
        require(all(re.search("[一-鿿]",x[k]) for k in ("title","fact","analysis","action","uncertainty")),
                loc+" incomplete text")
        mapped = evidence["item_ids"].get(title,[])
        require(mapped and set(mapped)<=ids,loc+" missing fresh item provenance")
        title_map[title] = refs(x,loc,True)
    sections = {**SECTIONS,"categories":[x["id"] for x in stage["categories"]]}
    actions, headlines, summaries = set(),set(),set()
    for key,required in sections.items():
        exact(ed[key],required,key)
        for k,v in ed[key].items():
            where = key+"."+k
            words(v,"summary",where)
            require(re.search("[一-鿿]",v["summary"]),where+" summary")
            if key != "roles":
                exact(v,["summary","sources"],where)
                refs(v,where)
                continue
            exact(v,["summary","headline","actions","sources","insight_titles"],where)
            words(v,"headline",where)
            titles = v["insight_titles"]
            require(type(titles) is list and titles and len(set(titles))==len(titles)
                    and set(titles)<=set(title_map),where+".insight_titles")
            if k=="all":
                require(set(titles)==set(title_map),where+" missing insights")
            acts = v["actions"]
            require(type(acts) is list and len(acts)==3 and
                    all(type(a) is str and re.search("[一-鿿]",a) for a in acts),where+".actions")
            actions.update(a.strip() for a in acts)
            headlines.add(v["headline"].strip())
            summaries.add(v["summary"].strip())
            backed = refs(v,where,True)
            require(all(backed & title_map[t] for t in titles),where+" sources not tied to insights")
    require(len(actions)==12 and len(headlines)==len(summaries)==4,"repeated role copy")
    require(used == set(records),"unused or unregistered source")
    b = ed["modules"]["benchmark"]["summary"]
    require(all(re.search(k,b,re.I) for k in ("ATD|趨近","流量|L/min","揚程|壓差","供電|輸入",
                "備援|N\\+1","量產","訂購|下單","展示|展出")), "benchmark incomplete")
    return {"insights":len(ins),**{k:len(ed[k]) for k in sections},"actions":len(actions),
            "unique_sources":len(used),"missing_keys":[],"role_titles_exact":True}

def compare_raw(stage,candidate):
    require(candidate["summary"] is None and candidate["summary_at"] is None,"legacy summary")
    base = {k:v for k,v in candidate.items() if k!="editorial"}
    require(base == stage and encode(stage)==encode(base), "raw data changed")
    require(not SECRET.search(encode(candidate).decode()),"sensitive-data pattern")
    return {k:True for k in base}

def build(stage,published,ed,evidence,clock,scheduled=None):
    status = gate(stage,published,clock,scheduled)
    require(status in ("ELIGIBLE","STALE","WEEKEND_SKIP"),status)
    report = audit(stage,ed,evidence,clock)
    candidate = copy.deepcopy(stage)
    candidate.update(editorial=ed,summary=None,summary_at=None)
    raw = encode(candidate)
    report.update(deep_equal=compare_raw(stage,parse(raw)), source_generated_at=stage["generated_at"],
                  candidate_blob=blob(raw), bytes=len(raw), eligibility=status, secret_scan="no pattern hit")
    return raw,report

# Read immutable blobs, never the possibly empty "content" of a large Contents response.
def read_public(url):
    require(url.startswith((API+"/", SITE, "https://raw.githubusercontent.com/"+REPO+"/")),
            "read destination")
    for attempt in range(3):
        result = subprocess.run(["curl","-q","--proto","=https","-fsS","--max-time","25",
                                 "-H","Cache-Control: no-cache",url], capture_output=True)
        if not result.returncode and result.stdout:
            return result.stdout
        if attempt < 2:
            time.sleep(2**attempt)
    raise Blocked("public read failed")

def fetch_snapshot():
    head = parse(read_public(API+"/commits/main"))["sha"]
    require(re.fullmatch("[0-9a-f]{40}",head), "head SHA")
    tree = parse(read_public(API+"/git/trees/"+head+"?recursive=1"))
    require(not tree.get("truncated"),"truncated tree")
    indexed = {item["path"]: item for item in tree["tree"] if item["type"]=="blob"}
    data = {}
    for filename in (STAGE, NEWS):
        item = indexed[filename]
        raw = read_public("https://raw.githubusercontent.com/"+REPO+"/"+head+"/"+filename)
        require(len(raw)==item["size"] and blob(raw)==item["sha"], "size/SHA "+filename)
        data[filename] = raw
    return head,data

def identity(data):
    return {name:blob(data[name]) for name in (STAGE, NEWS)}

def snapshot(folder, head, data):
    s,p = parse(data[STAGE]),parse(data[NEWS])
    status = gate(s,p,now())
    ids = identity(data)
    path = folder/ids[STAGE]/ids[NEWS]
    if (path/"write-intent.json").exists():
        print(json.dumps(dict(folder=str(path),eligibility="VERIFY_ONLY",pending=[])))
        return path
    if (path/"base.json").exists() and load_json(path/"base.json")["head"] != head:
        (path/"report.json").unlink(missing_ok=True)
    manifest = dict(head=head, blobs=ids, source_generated_at=s["generated_at"])
    for name,raw in data.items():
        save(path/name,raw)
    save(path/"base.json",manifest)
    fresh = [item for item in s["items"] if timestamp(item["first_seen"])==timestamp(s["generated_at"])]
    save(path/"brief.json",dict(source_generated_at=s["generated_at"],new=fresh,
         representatives={c["id"]:[x for x in s["items"] if x["category"]==c["id"]][:3]
                          for c in s["categories"]},official_news=s["official_news"][:3]))
    print(json.dumps(dict(**manifest,folder=str(path),eligibility=status,stage=len(s["items"]),
          published=len(p["items"]),fresh=len(fresh),
          pending=[x for x in (*PARTS,"evidence") if not (path/(x+".json")).is_file()])))
    return path

def checkpoint(folder, source):
    # A small part may be repaired without regenerating the other five.
    require(not (folder/"write-intent.json").exists(),"write pending, verify only")
    obj = load_json(source)
    ts = load_json(folder/"base.json")["source_generated_at"]
    require(obj.get("source_generated_at")==ts, "checkpoint batch changed")
    if set(obj)=={"source_generated_at","records","item_ids"}:
        name = "evidence"
    else:
        part = set(obj)-{"source_generated_at"}
        require(len(part)==1 and part <= set(PARTS),"invalid checkpoint")
        name = part.pop()
    (folder/"report.json").unlink(missing_ok=True)
    save(folder/(name+".json"),obj)

def assemble(folder):
    meta = load_json(folder/"base.json")
    ts = meta["source_generated_at"]
    at = now().isoformat(timespec="microseconds")
    ed = dict(publisher="ChatGPT",status="reviewed",source_generated_at=ts,
              analyzed_at=at,module_analyzed_at=at)
    for part in PARTS:
        obj = load_json(folder/(part+".json"))
        require(obj["source_generated_at"]==ts,part+" stale")
        ed[part] = obj[part]
    return ed

def local(folder):
    base = load_json(folder/"base.json")
    data = {f:(folder/f).read_bytes() for f in (STAGE,NEWS)}
    require(identity(data)==base["blobs"], "local input SHA changed")
    return base,data

def trial(folder):
    require(not (folder/"write-intent.json").exists(),"write pending, verify only")
    (folder/"report.json").unlink(missing_ok=True)
    base,data = local(folder)
    ed = assemble(folder)
    raw,report = build(parse(data[STAGE]),parse(data[NEWS]),ed,load_json(folder/"evidence.json"),now())
    save(folder/"candidate.json",raw)
    save(folder/"editorial.json",ed)
    save(folder/"report.json",dict(**report,blobs=base["blobs"]))
    print(json.dumps(report,ensure_ascii=False))
    return raw

def preflight(base, data, current, candidate, evidence, clock, scheduled):
    stage,pub = parse(data[STAGE]), parse(data[NEWS])
    require(identity(current)==base["blobs"]==identity(data),"remote or local blob changed")
    require(gate(stage,pub,clock,scheduled)=="ELIGIBLE","outside current unpublished batch")
    rebuilt,report = build(stage,pub,parse(candidate)["editorial"],evidence,clock,scheduled)
    require(rebuilt==candidate,"candidate changed")
    return report

def check_access():
    require(shutil.which("gh"),"gh not available")
    result = subprocess.run(["gh","api","--hostname","github.com","repos/"+REPO],
                            capture_output=True,timeout=25)
    require(result.returncode==0,"no authenticated repository access")
    repo = parse(result.stdout)
    require(repo.get("full_name")==REPO and repo.get("permissions",{}).get("push") is True,
            "repository push unavailable")

def write_once(head,raw):
    # The branch is compared server-side too. No force-push and no automatic mutation retry.
    mutation = ("mutation Publish($input:CreateCommitOnBranchInput!){"
                "createCommitOnBranch(input:$input){commit{oid}}}")
    variables = {"input":{"branch":{"repositoryNameWithOwner":REPO,"branchName":"main"},
                 "expectedHeadOid":head,
                 "message":{"headline":"Publish reviewed intelligence "+parse(raw)["generated_at"]},
                 "fileChanges":{"additions":[{"path":NEWS,"contents":base64.b64encode(raw).decode()}]}}}
    result = subprocess.run(["gh","api","--hostname","github.com","graphql","--input","-"],
                 input=encode(dict(query=mutation,variables=variables)),capture_output=True,timeout=60)
    response = parse(result.stdout or b"{}")
    require(result.returncode==0 and not response.get("errors"),"write unconfirmed, reconcile only")
    oid = response["data"]["createCommitOnBranch"]["commit"]["oid"]
    require(re.fullmatch("[a-f0-9]{40}",oid),"commit missing")
    return oid

def publish(folder, approved_blob, scheduled):
    base,data = local(folder)
    candidate = (folder/"candidate.json").read_bytes()
    require(blob(candidate)==approved_blob==load_json(folder/"report.json")["candidate_blob"],
            "require exact tested candidate blob")
    require(load_json(folder/"report.json")["eligibility"]=="ELIGIBLE","offline trial cannot publish")
    evidence = load_json(folder/"evidence.json")
    intent = folder/"write-intent.json"
    if intent.exists():
        return verify(folder)
    require(scheduled and timestamp(scheduled)<=now(),"invalid scheduled time")
    draft = assemble(folder)
    require(all(draft[k]==parse(candidate)["editorial"][k] for k in PARTS),"draft changed")
    check_access()
    head,current = fetch_snapshot()
    if current[NEWS]==candidate:
        return verify(folder)
    preflight(base,data,current,candidate,evidence,now(),timestamp(scheduled))
    require(head==base["head"], "main changed, refresh snapshot and retest")
    # O_EXCL keeps two processes from writing at once, including after a lost response.
    with intent.open("xb") as f:
        f.write(encode(dict(head=head,candidate=approved_blob,at=now().isoformat())))
        f.flush()
        os.fsync(f.fileno())
    oid = write_once(head,candidate)
    save(folder/"commit.json",{"sha":oid})
    return verify(folder)

def verify(folder):
    head,current = fetch_snapshot()
    base,data = local(folder)
    if (folder/"candidate.json").exists():
        raw = (folder/"candidate.json").read_bytes()
        require(blob(raw)==load_json(folder/"report.json")["candidate_blob"],"modified candidate")
        if (folder/"write-intent.json").exists():
            require(load_json(folder/"write-intent.json")["candidate"]==blob(raw),"intent mismatch")
    else:
        require(gate(parse(data[STAGE]),parse(data[NEWS]),now())=="VERIFY_ONLY",
                "no matching reviewed batch")
        raw = data[NEWS]
    expected = parse(raw)["generated_at"]
    require(expected == base["source_generated_at"],"batch mismatch")
    require(current[NEWS]==raw, "commit not confirmed/current news changed, do not resubmit")
    if (folder/"commit.json").exists():
        oid = load_json(folder/"commit.json")["sha"]
    else:
        oid = parse(read_public(API+"/commits?path="+NEWS+"&sha="+head+"&per_page=1"))[0]["sha"]
    require(re.fullmatch("[a-f0-9]{40}",oid),"unverified commit")
    from_commit = read_public("https://raw.githubusercontent.com/"+REPO+"/"+oid+"/"+NEWS)
    require(from_commit==raw,"commit content mismatch")
    # Verification is read-only, including after an ambiguous write timeout.
    runs = parse(read_public(API+"/actions/runs?head_sha="+oid+"&per_page=50"))["workflow_runs"]
    pages = [r for r in runs if r["head_sha"]==oid and r["name"]=="pages build and deployment"]
    ready = bool(pages and pages[0]["conclusion"]=="success")
    live = read_public(SITE+NEWS+"?v="+oid)
    report = dict(commit=oid,main=head,published_blob=blob(raw),public_blob=blob(live),
                  expected_at=expected,public_at=parse(live)["generated_at"],pages_success=ready,
                  current_window=window(timestamp(expected))==window(now()) and window(now()) is not None,
                  staged_matches=current[STAGE]==data[STAGE],bytes_match=live==raw,
                  pages_run=pages[0]["id"] if pages else None,ui="REQUIRES_BROWSER_CHECK")
    save(folder/"verification.json",report)
    print(json.dumps(report))
    require(ready and live==raw, "submitted, Pages pending, verify only")
    require(report["current_window"] and report["staged_matches"],"previous release verified, new slot pending")
    return report

def cli():
    parser = argparse.ArgumentParser()
    parser.add_argument("operation",choices=["snapshot","checkpoint","trial","publish","verify"])
    parser.add_argument("folder",type=Path)
    parser.add_argument("--part",type=Path,action="append")
    parser.add_argument("--tested-blob")
    parser.add_argument("--scheduled")
    args = parser.parse_args()
    folder = args.folder.resolve()
    require(not folder.is_relative_to(Path(__file__).resolve().parent),"use a private folder outside checkout")
    if args.operation=="snapshot":
        snapshot(folder,*fetch_snapshot())
    elif args.operation=="checkpoint":
        require(args.part,"missing --part")
        for path in args.part:
            checkpoint(folder,path)
    elif args.operation=="trial":
        trial(folder)
    elif args.operation=="publish":
        publish(folder,args.tested_blob,args.scheduled)
    else:
        verify(folder)

if __name__=="__main__":
    try:
        cli()
    except (OSError,ValueError,KeyError,TypeError,subprocess.SubprocessError) as exc:
        print("BLOCKED",type(exc).__name__,str(exc) if isinstance(exc,Blocked) else "check inputs or connection",
              file=sys.stderr)
        sys.exit(2)
