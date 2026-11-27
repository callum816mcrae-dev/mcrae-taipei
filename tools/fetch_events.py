"""Pull what's on in Taipei and New Taipei during the visit (Dec 24 to 28, 2026)
from the Ministry of Culture open data feed (cloud.culture.tw) into data/events.json.
Runs daily from .github/workflows/events.yml. On any network failure it keeps the old file."""
import json, os, sys, urllib.request, datetime

START, END = "2026/12/24", "2026/12/28"
CATS = {"1": "Music", "2": "Theatre", "3": "Dance", "4": "Family", "5": "Indie music", "6": "Exhibition",
        "7": "Talk", "8": "Film", "11": "Variety", "15": "Other", "17": "Concert"}
URL = "https://cloud.culture.tw/frontsite/trans/SearchShowAction.do?method=doFindTypeJ&category="
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "events.json")

def fetch(cat):
    req = urllib.request.Request(URL + cat, headers={"User-Agent": "mcrae-taipei-planner/1.0"})
    return json.loads(urllib.request.urlopen(req, timeout=60).read().decode("utf-8"))

events, ok = [], 0
for cat, label in CATS.items():
    try:
        rows = fetch(cat); ok += 1
    except Exception as e:
        print("skip", cat, e); continue
    for r in rows:
        for s in r.get("showInfo") or []:
            t = (s.get("time") or "")[:10]
            loc = (s.get("location") or "")
            if not (START <= t <= END): continue
            if not (loc.startswith("臺北") or loc.startswith("台北") or loc.startswith("新北")): continue
            try: lat, lng = float(s.get("latitude") or 0), float(s.get("longitude") or 0)
            except ValueError: lat = lng = 0
            events.append(dict(uid=r["UID"], title=r["title"].strip(), cat=label, start=s["time"][:16].replace("/", "-"),
                end=(s.get("endTime") or "")[:16].replace("/", "-"), venue=(s.get("locationName") or "").strip(), address=loc,
                ll=[round(lat, 5), round(lng, 5)] if lat and lng else None, price=(s.get("price") or "").strip(),
                url=r.get("webSales") or r.get("sourceWebPromote") or "", run_end=r.get("endDate", "")))

if ok < len(CATS):
    print(f"only {ok}/{len(CATS)} categories reachable, keeping old file"); sys.exit(0)
seen, uniq = set(), []
for e in sorted(events, key=lambda e: (e["start"], e["title"])):
    k = (e["uid"], e["start"])
    if k in seen: continue
    seen.add(k); uniq.append(e)
try:
    old = len(json.load(open(OUT))["events"])
except Exception:
    old = 0
if old and len(uniq) < old * 0.6:
    print(f"got {len(uniq)} events vs {old} before, looks like a partial feed, keeping old file"); sys.exit(0)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(dict(fetched=datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), source="Ministry of Culture open data (cloud.culture.tw)",
               events=uniq), open(OUT, "w"), ensure_ascii=False, indent=0)
print(len(uniq), "events")
