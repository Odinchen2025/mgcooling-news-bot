"""Offline release fault injection. No network, repository writes or real credentials."""
import base64
import copy
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch,Mock
import release as r

AT="2026-12-28T10:18:04+08:00"
CLOCK=r.timestamp("2026-12-28T11:35:00+08:00")
SLOT=CLOCK.isoformat()
HEAD="a"*40
OID="b"*40
def sample(stamp):
    return dict(generated_at=stamp,items=[dict(id="demo",title="Demo",source="fixture",query="test",
        tags=[],link="https://example.org/demo",first_seen=stamp,published=stamp,category="company")],
        new_count=1,official_news=[],tags=[],stocks=[],summary=None,summary_at=None,
        categories=[dict(id="company",name="測試")])

def fixture():
    s,p=sample(AT),sample("2026-12-27T12:00:00+08:00")
    p.update(items=[],new_count=0)
    p["items"]=[dict(s["items"][0],id="past",title="Past",first_seen=p["generated_at"],published=p["generated_at"])]
    p["new_count"]=1
    s["items"]+=p["items"]
    src=dict(name="offline",type="測試用來源",url="https://mg-cooling.com/",date="2026-12-27")
    e=dict(source_generated_at=AT,publisher="ChatGPT",status="reviewed",analyzed_at=SLOT,
           module_analyzed_at=SLOT,summary="本機測試",insights=[])
    ev=dict(source_generated_at=AT,records=[dict(source=src,evidence="本機測試")],item_ids={})
    for name in ["甲","乙","丙"]:
        e["insights"].append(dict(role="ceo",confidence="high",title=name,fact="甲",analysis="乙",
            action="丙",uncertainty="丁",sources=[src]))
        ev["item_ids"][name]=["demo"]
    for key,ids in {**r.SECTIONS,"categories":["company"]}.items():
        e[key]={a:dict(summary=a+"測試",sources=[src]) for a in ids}
    e["modules"]["benchmark"]["summary"]="ATD 流量 揚程 供電 備援 量產 訂購 展示"
    for k,v in e["roles"].items():
        v.update(headline=k+"觀察",actions=[k+x for x in "甲乙丙"],insight_titles=list("甲乙丙"))
    return s,p,e,ev

class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.s,self.p,self.e,self.ev=fixture()
        self.clock=self.enterContext(patch.object(r,"now",return_value=CLOCK))
        self.tmp=Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.data={r.STAGE:r.encode(self.s),r.NEWS:r.encode(self.p)}
        self.folder=self.tmp/"case"
        self.base=dict(head=HEAD,blobs=r.identity(self.data),source_generated_at=AT)
        for f,b in self.data.items():r.save(self.folder/f,b)
        r.save(self.folder/"base.json",self.base)
        self.write=self.enterContext(patch.object(r,"write_once",return_value=OID))
        self.read=self.enterContext(patch.object(r,"fetch_snapshot",return_value=(HEAD,self.data)))
        self.access=self.enterContext(patch.object(r,"check_access"))
        self.online=self.enterContext(patch.object(r,"read_public",side_effect=AssertionError("no live reads")))
        self.enterContext(patch("builtins.print"))
    def part(self,k):
        value=self.ev if k=="evidence" else {"source_generated_at":AT,k:self.e[k]}
        r.save(self.tmp/"input",value)
        r.checkpoint(self.folder,self.tmp/"input")
    def ready(self):
        for k in (*r.PARTS,"evidence"):self.part(k)
        return r.trial(self.folder)
    def test_time_boundaries(self):
        for dt,slot in [("2026-12-28T06:29:59+08:00",None),("2026-12-27T22:30:00Z","2026-12-28-AM"),
           ("2026-12-28T06:09:59Z","2026-12-28-AM"),("2026-12-28T06:10:00Z","2026-12-28-PM"),
           ("2026-12-27T23:59:59+08:00","2026-12-27-AM"),("2026-12-28T16:00:00Z",None)]:
            self.assertEqual(r.window(r.timestamp(dt)),slot)
    def test_weekend(self):
        self.assertEqual(r.gate(self.s,self.p,r.timestamp("2027-01-02T17:35:00+08:00")),"WEEKEND_SKIP")
    def test_expired_check_and_future(self):
        self.assertEqual(r.gate(self.s,self.p,CLOCK),"ELIGIBLE")
        self.assertEqual(r.gate(self.s,self.p,r.timestamp("2026-12-28T14:10:00+08:00"),CLOCK),"STALE")
        with self.assertRaises(ValueError):r.gate(self.s,self.p,r.timestamp("2026-12-28T09:00:00+08:00"))
    def test_duplicate_verify_only(self):
        published=dict(self.s,editorial=self.e)
        self.assertEqual(r.gate(self.s,published,CLOCK),"VERIFY_ONLY")
        with self.assertRaises(r.Blocked):r.build(self.s,published,self.e,self.ev,CLOCK)
    def test_same_slot_new_scan(self):
        newer=dict(self.s,generated_at="2026-12-28T11:30:00+08:00",new_count=0)
        self.assertEqual(r.gate(newer,self.s,CLOCK),"ALREADY_PUBLISHED_WINDOW")
    def test_zero_new_items(self):
        self.assertEqual(r.gate(dict(self.p,generated_at=AT,new_count=0),self.p,CLOCK),"NO_FRESH_ITEMS")
    def test_schema_and_source_failures(self):
        for key in (*r.SECTIONS,"categories"):
            bad=copy.deepcopy(self.e);bad[key].pop(next(iter(bad[key])))
            with self.subTest(key=key),self.assertRaises(r.Blocked):r.audit(self.s,bad,self.ev,CLOCK)
        for field,value in [("action",""),("uncertainty",""),("sources",[]),("title","乙")]:
            bad=copy.deepcopy(self.e);bad["insights"][0][field]=value
            with self.subTest(field=field),self.assertRaises(r.Blocked):r.audit(self.s,bad,self.ev,CLOCK)
        for field,value in [("url","javascript:void(0)"),("date","2026-12-29"),("type","收錄標題／全文待核")]:
            e,ev=copy.deepcopy((self.e,self.ev));ev["records"][0]["source"][field]=value
            with self.subTest(field=field),self.assertRaises(r.Blocked):r.audit(self.s,e,ev,CLOCK)
    def test_wrong_roles(self):
        for k,v in [("actions",["甲"]),("insight_titles",["標題錯誤"]),("headline","ceo觀察")]:
            e=copy.deepcopy(self.e);e["roles"]["sales"][k]=v
            with self.subTest(k=k),self.assertRaises(r.Blocked):r.audit(self.s,e,self.ev,CLOCK)
    def test_foreign_evidence(self):
        self.ev["item_ids"]["乙"]=["past"]
        with self.assertRaises(r.Blocked):r.audit(self.s,self.e,self.ev,CLOCK)
    def test_raw_and_secret(self):
        raw=self.ready()
        self.assertEqual(len(r.compare_raw(self.s,r.parse(raw))),9)
        with self.assertRaises(r.Blocked):r.compare_raw(self.s,dict(r.parse(raw),stocks=[1]))
        self.e["summary"]="內部限定"
        with self.assertRaises(r.Blocked):r.build(self.s,self.p,self.e,self.ev,CLOCK)
    def test_resume(self):
        self.part("insights")
        with self.assertRaises(FileNotFoundError):r.trial(self.folder)
        for k in (*r.PARTS,"evidence"):
            if k!="insights":self.part(k)
        self.assertEqual(r.parse(r.trial(self.folder))["editorial"]["insights"],self.e["insights"])
        r.save(self.tmp/"input",dict(source_generated_at="old",summary="舊"))
        with self.assertRaises(r.Blocked):r.checkpoint(self.folder,self.tmp/"input")
    def test_checkpoint_invalidates_test(self):
        self.ready();self.part("topics");self.assertFalse((self.folder/"report.json").exists())
    def test_both_shas_and_head(self):
        raw=self.ready()
        for path in [r.STAGE,r.NEWS]:
            self.read.return_value=(HEAD,{**self.data,path:self.data[path]+b" "})
            with self.assertRaises(r.Blocked):r.publish(self.folder,r.blob(raw),SLOT)
        self.read.return_value=(OID,self.data)
        with self.assertRaises(r.Blocked):r.publish(self.folder,r.blob(raw),SLOT)
        self.write.assert_not_called()
    def test_wrong_tested_blob(self):
        self.ready()
        with self.assertRaises(r.Blocked):r.publish(self.folder,OID,SLOT)
        self.write.assert_not_called()
    def test_bad_data_after_test(self):
        raw=self.ready()
        self.e["summary"]="測試竄改"
        r.save(self.folder/"summary.json",dict(source_generated_at=AT,summary=self.e["summary"]))
        with self.assertRaises(r.Blocked):r.publish(self.folder,r.blob(raw),SLOT)
        self.write.assert_not_called()
    def test_access_before_intent(self):
        raw=self.ready();self.access.side_effect=r.Blocked("auth")
        with self.assertRaises(r.Blocked):r.publish(self.folder,r.blob(raw),SLOT)
        self.assertFalse((self.folder/"write-intent.json").exists())
        self.write.assert_not_called()
    def test_lost_response(self):
        raw=self.ready();self.write.side_effect=TimeoutError()
        with self.assertRaises(TimeoutError):r.publish(self.folder,r.blob(raw),SLOT)
        with self.assertRaises(r.Blocked):r.publish(self.folder,r.blob(raw),SLOT)
        with self.assertRaises(r.Blocked):r.trial(self.folder)
        with self.assertRaises(r.Blocked):self.part("roles")
        self.write.assert_called_once()
    def test_unpublished_cannot_verify_previous(self):
        with self.assertRaises(r.Blocked):r.verify(self.folder)
    def test_pages_lag_verify_without_repeat(self):
        raw=self.ready()
        self.read.side_effect=[(HEAD,self.data)]+[(OID,{**self.data,r.NEWS:raw})]*3
        run={"name":"pages build and deployment","head_sha":OID,"id":1}
        def runs(status):return r.encode({"workflow_runs":[dict(run,conclusion=status)]})
        self.online.side_effect=[raw,runs(None),self.data[r.NEWS],raw,runs("success"),self.data[r.NEWS],raw,runs("success"),raw]
        for i in range(2):
            with self.assertRaises(r.Blocked):r.publish(self.folder,r.blob(raw),SLOT)
        report=r.publish(self.folder,r.blob(raw),SLOT)
        self.assertTrue(report["bytes_match"] and report["pages_success"])
        self.assertEqual(report["ui"],"REQUIRES_BROWSER_CHECK")
        self.write.assert_called_once_with(HEAD,raw)
    def test_large_file_branch_guard(self):
        raw=b" "*1100000+self.ready()
        result=Mock(returncode=0,stdout=r.encode({"data":{"createCommitOnBranch":{"commit":{"oid":OID}}}}))
        with patch.object(r.subprocess,"run",return_value=result) as cmd:
            self.assertEqual(REAL_WRITE(HEAD,raw),OID)
            args=json.loads(cmd.call_args.kwargs["input"])["variables"]["input"]
            self.assertEqual(args["expectedHeadOid"],HEAD)
            self.assertEqual(args["branch"],dict(repositoryNameWithOwner=r.REPO,branchName="main"))
            entry,=args["fileChanges"]["additions"]
            self.assertEqual(entry["path"],r.NEWS)
            self.assertEqual(base64.b64decode(entry["contents"]),raw)
    def test_retry_reads(self):
        with patch.object(r.time,"sleep"),patch.object(r.subprocess,"run",side_effect=[
            Mock(returncode=28),Mock(returncode=22),Mock(returncode=0,stdout=b"ok")]) as cmd:
            self.assertEqual(REAL_READ(r.API+"/commits/main"),b"ok")
            self.assertEqual(cmd.call_count,3)
REAL_WRITE,REAL_READ=r.write_once,r.read_public
