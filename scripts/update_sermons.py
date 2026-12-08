#!/usr/bin/env python3
"""서울드림교회 주일설교 게시판에서 최근 설교를 가져와 sermons.json을 갱신한다.
사용: python3 update_sermons.py [출력 경로]  (기본: 같은 폴더의 sermons.json)
새 설교가 있으면 'NEW <날짜>'를, 없으면 'NOCHANGE'를 출력한다."""
import json, re, sys, os, html, unicodedata, urllib.request

# 게시판 제목 오타 보정 (설교 id: 바른 제목)
FIX = {"5253": "영적 매너리즘과의 싸움"}

BASE = "https://www.seouldream.org/Board/Index/18?page={}"
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "sermons.json")

def text(s):
    return unicodedata.normalize("NFC", re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip())

def page(n):
    req = urllib.request.Request(BASE.format(n), headers={"User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace")

def parse(h):
    out = []
    for box in re.split(r'class="[^"]*sermon-box', h)[1:]:
        g = lambda p: (re.search(p, box, re.S) or [None, ""])[1]
        sid = g(r'/Board/Detail/18/(\d+)')
        if not sid:
            continue
        out.append({
            "id": sid,
            "title": FIX.get(sid) or text(g(r"<h4>(.*?)</h4>")),
            "bible": text(g(r"<h5>(.*?)</h5>")),
            "date": text(g(r'class="sermon-date">(.*?)</p>')),
            "speaker": text(g(r'class="sermon-speaker">(.*?)</p>')),
            "yt": g(r"img\.youtube\.com/vi/([^/\"']+)/"),
        })
    return out

new = []
for n in range(1, 7):
    new += parse(page(n))
if len(new) < 12:
    sys.exit("ERROR: 설교 목록을 읽지 못했어요 (%d개)" % len(new))

old = []
if os.path.exists(OUT):
    old = json.load(open(OUT, encoding="utf-8"))
latest_old = max((s["date"] for s in old), default="")
latest_new = max(s["date"] for s in new)

json.dump(new, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("NEW " + latest_new if latest_new > latest_old else "NOCHANGE " + latest_new)
