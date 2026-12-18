"""Opt-in local meter. Uses official Claude statusLine and cumulative OTLP metrics.
No conversation/transcript parsing, API keys, or remote analytics.
"""
import contextlib, hashlib, json, math, os, re, secrets, shlex, shutil
import sqlite3, subprocess, sys, threading, time
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STATE = ROOT / ".studio-local"
KINDS = ("input", "output", "cacheRead", "cacheCreation")
def digest(x):
    return hashlib.sha256(x.encode("utf-8")).hexdigest()[:24]

def run_id(raw=None):
    raw = raw or os.getenv("CS_RUN_ID", "manual")
    if not re.fullmatch("[a-f0-9]{16}|manual", raw):
        raise ValueError("Invalid run ID")
    return raw

@contextlib.contextmanager
def db():
    STATE.mkdir(mode=0o700, parents=True, exist_ok=True)
    conn = sqlite3.connect(STATE/"usage.sqlite3", timeout=6)
    conn.row_factory = sqlite3.Row
    try:
        conn.executescript("""
        CREATE TABLE IF NOT EXISTS status(run TEXT PRIMARY KEY, sample TEXT);
        CREATE TABLE IF NOT EXISTS streams(run TEXT, stream TEXT, kind TEXT, n INTEGER, updated REAL, PRIMARY KEY(run,stream));
        CREATE TABLE IF NOT EXISTS segments(id INTEGER PRIMARY KEY, run TEXT, project TEXT, video TEXT, a TEXT, b TEXT);
        CREATE UNIQUE INDEX IF NOT EXISTS active_run ON segments(run) WHERE b IS NULL;
        CREATE TABLE IF NOT EXISTS expenses(project TEXT, video TEXT, ref TEXT, vendor TEXT, value REAL, unit TEXT, PRIMARY KEY(project,ref));
        """)
        with conn:
            yield conn
    finally:
        conn.close()

def valid(v, high=1e14):
    return v if type(v) in (int,float) and math.isfinite(v) and 0 <= v <= high else None

def status(data, run):
    """Save only a derived session identifier and permitted numeric readings."""
    d = {"at":time.time(), "session":digest(str(data["session_id"])) if data.get("session_id") else None,
         "usd":valid((data.get("cost") or {}).get("total_cost_usd"))}
    for period, name in (("five_hour","h"),("seven_day","w")):
        x = (data.get("rate_limits") or {}).get(period) or {}
        d[name] = valid(x.get("used_percentage"),100)
        d[name+"r"] = valid(x.get("resets_at"),1e11)
        if d[name+"r"] is not None and d[name+"r"] <= d["at"]:
            d[name] = None
    with db() as c:
        c.execute("INSERT OR REPLACE INTO status VALUES(?,?)",(run,json.dumps(d)))
        row = c.execute("SELECT video FROM segments WHERE run=? AND b IS NULL",(run,)).fetchone()
    def show(k): return "?" if d[k] is None else f"{d[k]:.1f}%"
    price = "?" if d["usd"] is None else f"{d['usd']:.3f}"
    return f"Studio {row[0] if row else '-'} | 5h {show('h')} | 7d {show('w')} | session ~USD {price}"

def record_metrics(body, run):
    parsed = []
    for resource in body.get("resourceMetrics",[]):
        for scope in resource.get("scopeMetrics",[]):
            for m in scope.get("metrics",[]):
                if m.get("name") != "claude_code.token.usage": continue
                series = m.get("sum") or {}
                if series.get("aggregationTemporality") not in (2,"2","AGGREGATION_TEMPORALITY_CUMULATIVE"):
                    continue
                for pt in series.get("dataPoints",[]):
                    attrs = {a["key"]:a["value"] for a in pt.get("attributes",[])}
                    kind = attrs.get("type",{}).get("stringValue")
                    if kind not in KINDS: continue
                    n = float(pt.get("asInt",pt.get("asDouble",-1)))
                    if valid(n) is None or n != int(n): continue
                    # Hash the stream identity, retain no cleartext attributes.
                    key = digest(json.dumps([pt.get("startTimeUnixNano"),attrs],sort_keys=True))
                    parsed.append((run,key,kind,int(n),time.time()))
    if parsed:
        with db() as c:
            c.executemany("""INSERT INTO streams VALUES(?,?,?,?,?) ON CONFLICT(run,stream)
              DO UPDATE SET n=max(streams.n,excluded.n), updated=excluded.updated""",parsed)
    return len(parsed)

def collector(run):
    endpoint = "/" + secrets.token_hex(24) + "/v1/metrics"
    class Receiver(BaseHTTPRequestHandler):
        def log_message(self,*args): pass
        def do_POST(self):
            try:
                self.connection.settimeout(3)
                n = int(self.headers.get("Content-Length","0"))
                if not secrets.compare_digest(self.path,endpoint) or not (0<n<=4*1024*1024):
                    self.send_error(404)
                    return
                record_metrics(json.loads(self.rfile.read(n)),run)
                self.send_response(200)
                self.send_header("Content-Type","application/json")
                self.send_header("Content-Length","2")
                self.end_headers()
                self.wfile.write(b"{}")
            except (AttributeError,TypeError,KeyError,ValueError,OverflowError,OSError,sqlite3.Error):
                self.send_error(400)
    server=HTTPServer(("127.0.0.1",0),Receiver)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_port}{endpoint}"

def snapshot(c, run):
    row=c.execute("SELECT sample FROM status WHERE run=?",(run,)).fetchone()
    d=json.loads(row[0]) if row else {}
    now=time.time()
    # A stale baseline is unknown. Never fill a missing weekly reading with 0.
    if now - d.get("at",0)>180: d={}
    d["time"]=int(now)
    d["tokens"]={}
    for k,n,t in c.execute("SELECT kind,sum(n),max(updated) FROM streams WHERE run=? GROUP BY kind",(run,)):
        d["tokens"][k]=n
        d["lastMetric"]=max(d.get("lastMetric",0),t)
    return d

def mark(project,video,begin,run=None,wait=True):
    run=run_id(run)
    if run!="manual" and wait and os.environ.get("CS_METER")=="yes":
        time.sleep(2.3) # let the 2-second export catch up
    with db() as c:
        c.execute("BEGIN IMMEDIATE")
        row=c.execute("SELECT id,project,video FROM segments WHERE run=? AND b IS NULL",(run,)).fetchone()
        point=json.dumps(snapshot(c,run))
        if begin:
            if row:
                if (row["project"],row["video"])==(project,video):
                    return "Already measuring the same segment"
                raise ValueError("A different segment is open. End that segment first.")
            c.execute("INSERT INTO segments(run,project,video,a) VALUES(?,?,?,?)",(run,project,video,point))
        else:
            if not row or (row["project"],row["video"])!=(project,video):
                raise ValueError("No matching active segment in this run.")
            c.execute("UPDATE segments SET b=? WHERE id=?",(point,row["id"]))
    return ("Started" if begin else "Finished")+(" (timestamps only, meter inactive)" if run=="manual" else "")

def difference(a,b,k):
    x,y=a.get(k),b.get(k)
    if x is None or y is None or y<x: return None
    return round(y-x,6)

def segment(a,b):
    same=bool(a.get("session")) and a.get("session")==b.get("session")
    out={"start":a["time"],"end":b["time"],"usd":difference(a,b,"usd") if same else None}
    for k in ("h","w"):
        reset=b.get(k+"r")
        comparable=(same and reset and a.get(k+"r")==reset and reset>b["time"])
        out[k]=difference(a,b,k) if comparable else None
        out[k+"0"]=a.get(k)
        out[k+"1"]=b.get(k)
        out[k+"r"]=reset
    x,y=a.get("tokens",{}),b.get("tokens",{})
    # Missing token streams remain unknown. Never use context_window token fields.
    fresh=all(abs(d["time"]-d.get("lastMetric",0))<15 for d in (a,b))
    for k in KINDS: out[k]=difference(x,y,k) if same and fresh else None
    if not same: out["note"]="بيانات الجلسة ناقصة أو تغيّرت الجلسة"
    elif out["w"] is None: out["note"]="تعذّرت مقارنة نافذة الأسبوع"
    else: out["note"]="قياس تقريبي خلال الفترة"
    return out

def entries(project):
    by_video={}
    def item(key):
        return by_video.setdefault(key,dict(video=key,segments=[],expenses=[]))
    with db() as c:
        for row in c.execute("SELECT * FROM segments WHERE project=? ORDER BY id",(project,)):
            it=item(row["video"])
            if not row["b"]:
                it["open"]=True
                continue
            it["segments"].append(segment(json.loads(row["a"]),json.loads(row["b"])))
        for row in c.execute("SELECT video,vendor,value,unit FROM expenses WHERE project=? ORDER BY rowid",(project,)):
            it=item(row["video"])
            it["expenses"].append({k:row[k] for k in ("vendor","value","unit")})
    return list(reversed(list(by_video.values())))

def launch(resume=False,meter=False):
    if os.getenv("CS_RUN_ID"): raise ValueError("Run chat from a separate terminal, outside Claude Code.")
    binary=shutil.which("claude")
    if not binary: raise ValueError("Install Claude Code first, or open the folder in Claude Code manually.")
    if meter and any(k.startswith("OTEL_") or k=="CLAUDE_CODE_ENABLE_TELEMETRY" for k in os.environ):
        raise ValueError("Existing telemetry settings detected. Use chat without --meter or consult your administrator.")
    run=secrets.token_hex(8)
    env=dict(os.environ,CS_RUN_ID=run,CS_METER="yes" if meter else "no")
    cmd=shlex.join([Path(sys.executable).as_posix(),(ROOT/"studio.py").as_posix(),"_line",run])
    STATE.mkdir(mode=0o700,parents=True,exist_ok=True)
    settings=STATE/f"line-{run}.json"
    settings.write_text(json.dumps(dict(statusLine={"type":"command","command":cmd})),encoding="utf-8")
    service=None
    try:
        if meter:
            service,url=collector(run)
            env.update(CLAUDE_CODE_ENABLE_TELEMETRY="1",OTEL_METRICS_EXPORTER="otlp",
                OTEL_LOGS_EXPORTER="none",OTEL_TRACES_EXPORTER="none",
                OTEL_EXPORTER_OTLP_METRICS_PROTOCOL="http/json",OTEL_EXPORTER_OTLP_METRICS_ENDPOINT=url,
                OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE="cumulative",OTEL_METRIC_EXPORT_INTERVAL="2000",
                OTEL_METRICS_INCLUDE_ACCOUNT_UUID="false", OTEL_METRICS_INCLUDE_REPOSITORY="false",
                OTEL_METRICS_INCLUDE_RESOURCE_ATTRIBUTES="false")
            print("Local token meter enabled for this terminal. Ctrl+C / exit ends the session.",flush=True)
        args=[binary,"--settings",str(settings)]+(["--resume"] if resume else [])
        return subprocess.call(args,cwd=ROOT,env=env)
    finally:
        if service:
            service.shutdown()
            service.server_close()
        settings.unlink(missing_ok=True)
        with db() as c:
            # Interruptions are explicitly unmeasured, never inferred completion.
            for row in c.execute("SELECT id FROM segments WHERE run=? AND b IS NULL",(run,)).fetchall():
                c.execute("UPDATE segments SET b=? WHERE id=?",(json.dumps({"time":int(time.time())}),row[0]))
            c.execute("DELETE FROM status WHERE run=?",(run,))
            c.execute("DELETE FROM streams WHERE run=?",(run,))
