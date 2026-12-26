"""외국인유입(foreign.html)·골든크로스(golden.html) 페이지 데이터 생성 (2026-12-25)

입력: stock-screening/data
  stocks/*.json  일봉(open·high·low·close·volume)·ma50·ma150
  search/*.json  업종(sector·mid)·시총(cap, 억)·최근 10일 수급 flow(frgn·inst, 억)
  index_detail.json  코스피·코스닥 일봉 chart(이평 포함)·table(시장 거래대금 value, 원)
출력: data/foreign.json, data/golden.json  (assets/watchlist.js 형식: tiers[].items[], extra 열)
      data/allcharts.json  모든차트(allcharts.html): 시총 3,000억↑ 섹터별 3개월 일봉 + 코스피·코스닥 (12/26)

대상: 시총 1,000억 이상, 마지막 거래일 데이터가 있는 종목
실행: python tools/export_signal_pages.py [--data <stock-screening/data 경로>]
매일 15:40 일일 업데이트(stock_price/collector/scheduled_daily_update.py)에서 stock-screening 데이터가 다 만들어진 뒤 실행
"""
import argparse
import glob
import json
import os
from datetime import datetime

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_DATA = os.path.join(os.path.dirname(REPO), "stock-screening", "data")
OUT_DIR = os.path.join(REPO, "data")

MIN_CAP = 1000          # 억
CHART_DAYS = 63         # 3개월

# 섹터 대분류 보정 (사용자 지정 12/25)
SHIP_EXTRA = {"009540"}                                             # HD한국조선해양
NUKE_EXTRA = {"051600", "130660", "126720", "094820", "083650"}     # 한전KPS·한전산업·수산인더스트리·일진파워·비에이치아이
SECURITY_MIDS = {"정보보안", "물리보안"}
# 우주항공(12/25 추가): 중분류 위성통신 + 항공기·발사체 부품 — 켄코아에어로스페이스·아스트·하이즈항공·에이치브이엠·그린광학
# 12/26 사용자: 세아베스틸지주·한화시스템 추가, 한국항공우주·한화에어로스페이스는 제외(방산으로)
SPACE_MIDS = {"위성통신"}
SPACE_EXTRA = {"274090", "067390", "221840", "295310", "0015G0", "001430", "272210"}


def sector_of(code, s):
    if code in SHIP_EXTRA or s.get("sector") == "조선":
        return "조선"
    if code in NUKE_EXTRA or s.get("mid") == "원자력":
        return "원전"
    if s.get("mid") in SECURITY_MIDS:
        return "보안"
    if code in SPACE_EXTRA or s.get("mid") in SPACE_MIDS:
        return "우주항공"
    return s.get("sector") or "기타"


def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def r1(v, n=1):
    return None if v is None else round(v, n)


def pct(a, b):
    return None if not a or not b else (a / b - 1) * 100


# ── 종목 로드 ──────────────────────────────────────────────
def load_universe(data_dir, asof):
    out = []
    for path in glob.glob(os.path.join(data_dir, "search", "*.json")):
        code = os.path.basename(path)[:-5]
        sp = os.path.join(data_dir, "stocks", f"{code}.json")
        if not os.path.exists(sp):
            continue
        try:
            s = load_json(path)
            if (s.get("cap") or 0) < MIN_CAP:
                continue
            p = load_json(sp).get("price") or {}
        except Exception:
            continue
        d = p.get("dates") or []
        if not d or d[-1] != asof or len(d) < 30:
            continue
        out.append({"code": code, "s": s, "p": p, "sector": sector_of(code, s)})
    # 종목 중복 금지(12/25 사용자): 코드 기준 한 번만 → 한 종목은 섹터 하나, 표 하나에만
    seen, uniq = set(), []
    for u in sorted(out, key=lambda x: x["code"]):
        if u["code"] not in seen:
            seen.add(u["code"])
            uniq.append(u)
    return uniq


def flow_by_date(s, dates):
    """flow 'MM/DD' → 일봉 날짜(YYYY-MM-DD) 매칭, {date: {frgn, inst}}"""
    mmdd = {d[5:].replace("-", "/"): d for d in dates[-30:]}
    out = {}
    for f in s.get("flow") or []:
        d = mmdd.get(f.get("d"))
        if d:
            out[d] = f
    return out


IV_TV = {}   # {code: {YYYY-MM-DD: 실제 거래대금(억)}} — investor_value 캐시에서 (main 에서 채움)


def tv(p, i, code=None):
    """실제 거래대금이 캐시에 있으면 그것, 없으면 거래대금 근사(억) = 대표가격 (고가+저가+종가)/3 × 거래량 — 일별 거래대금이 입력에 없어서 (상한가처럼 변동폭 큰 날 종가×거래량은 과대)"""
    real = (IV_TV.get(code) or {}).get(p["dates"][i]) if code else None
    if real:
        return real
    return (p["high"][i] + p["low"][i] + p["close"][i]) / 3 * p["volume"][i] / 1e8


def returns(p):
    c, d = p["close"], p["dates"]
    n = len(c)
    back = lambda k: pct(c[-1], c[-1 - k]) if n > k else None
    prev_year = [i for i, x in enumerate(d) if x[:4] < d[-1][:4]]
    return {"d1": r1(back(1)), "d3": r1(back(3)), "w1": r1(back(5)), "m1": r1(back(21)),
            "m6": r1(back(126)), "ytd": r1(pct(c[-1], c[prev_year[-1]])) if prev_year else None}


def chart(p):
    k = -CHART_DAYS
    rnd = lambda xs: [None if x is None else round(x, 2) for x in xs[k:]]
    return {"d": [x[5:].replace("-", "/") for x in p["dates"][k:]], "o": p["open"][k:], "h": p["high"][k:],
            "l": p["low"][k:], "c": p["close"][k:], "v": p["volume"][k:], "ma20": rnd(p["ma20"]), "ma50": rnd(p["ma50"]), "ma150": rnd(p["ma150"])}


def base_item(u, fl):
    s, p = u["s"], u["p"]
    last5 = p["dates"][-5:]
    f5 = sum((fl.get(d) or {}).get("frgn") or 0 for d in last5)
    i5 = sum((fl.get(d) or {}).get("inst") or 0 for d in last5)
    return {"code": u["code"], "name": s.get("name"), "market": s.get("market"), "sm": u["sector"],   # 업종은 대분류만 (12/25)
            "cap": round(s.get("cap") or 0), "close": p["close"][-1], "last_date": p["dates"][-1],
            **returns(p), "f5": round(f5), "i5": round(i5), "chart": chart(p)}


# ── 지수 ──────────────────────────────────────────────────
def index_block(idx, key):
    rows = idx[key]["chart"]
    close = [r["close"] for r in rows]
    ma50 = [r["ma"].get("50") for r in rows]
    above = close[-1] > ma50[-1]
    days = 0
    for c, m in zip(reversed(close), reversed(ma50)):
        if m is None or (c > m) != above:
            break
        days += 1
    t = rows[-CHART_DAYS:]
    return {"key": key, "label": idx[key]["label"], "close": close[-1], "ma50_now": ma50[-1], "above": above, "days": days,
            "gap": r1(pct(close[-1], ma50[-1]), 2),
            "d": [r["date"][5:].replace("-", "/") for r in t], "o": [r["open"] for r in t], "h": [r["high"] for r in t],
            "l": [r["low"] for r in t], "c": [r["close"] for r in t], "v": [r.get("volume") for r in t],
            "ma20": [r["ma"].get("20") for r in t], "ma50": [r["ma"].get("50") for r in t], "ma150": [r["ma"].get("150") for r in t]}


# ── 외국인유입 ────────────────────────────────────────────
def foreign_signal(u, fl):
    """최근 5거래일 중 조건을 모두 충족한 마지막 날 → dict 또는 None"""
    p = u["p"]
    d, o, h, l, c, v, m50, m150 = (p[k] for k in ("dates", "open", "high", "low", "close", "volume", "ma50", "ma150"))
    n = len(d)
    hit = None
    for i in range(n - 5, n):
        if m50[i] is None or m150[i] is None or m50[i] <= m150[i] or c[i] <= c[i - 1]:
            continue
        rng = h[i] - l[i]
        if not o[i] or rng <= 0 or (c[i] / o[i] - 1) * 100 < 5 or (c[i] - o[i]) / rng < 0.6:
            continue
        f = (fl.get(d[i]) or {}).get("frgn")
        if f is None or f < 10:
            continue
        prev = [abs(fl[x]["frgn"]) for x in d[max(0, i - 9):i] if x in fl and fl[x].get("frgn") is not None]
        avg = sum(prev) / len(prev) if prev else 0
        if prev and f < 3 * avg:
            continue
        value = tv(p, i, u["code"])
        if value <= 0 or f < 0.03 * value:
            continue
        hit = {"sig_date": d[i][5:].replace("-", "/"), "body": r1((c[i] / o[i] - 1) * 100), "body_ratio": round((c[i] - o[i]) / rng * 100),
               "sig_frgn": round(f), "sig_mult": r1(f / avg) if avg else None, "sig_value_pct": r1(f / value * 100)}
    return hit


IV_DEFAULT = os.path.join(os.path.dirname(REPO), "stock_price", "cache", "investor_value.json")
OFFSETS = [("D", 0), ("D-1", 1), ("D-2", 2), ("D-3", 3), ("D-4", 4), ("1주전", 5), ("1M", 21), ("3M", 63)]
OTHER = "기타(시총 1,000억 미만 등)"


def load_iv(path):
    """stock_price/collector/investor_value.py 캐시 → (dates, {code: {YYYYMMDD: [tv, fb, fs, ob, os, pb, ps]}}) 억"""
    if not os.path.exists(path):
        return [], {}
    c = load_json(path)
    return c.get("dates") or [], c.get("data") or {}


def market_summary(iv_dates, iv, d):
    """D 하루 코스피+코스닥 전 종목 합: 전체 거래대금, 외국인·기관·개인 거래대금((매수+매도)/2)과 비중"""
    tot = fr = og = pr = 0.0
    for rows in iv.values():
        v = rows.get(d)
        if v:
            tot += v[0]; fr += (v[1] + v[2]) / 2; og += (v[3] + v[4]) / 2; pr += (v[5] + v[6]) / 2
    if not tot:
        return None
    etc = max(tot - fr - og - pr, 0)
    sh = lambda x: round(x / tot * 100, 2)
    return {"date": f"{d[4:6]}/{d[6:]}", "total": round(tot), "frgn": round(fr), "orgn": round(og), "prsn": round(pr), "etc": round(etc),
            "frgn_pct": sh(fr), "orgn_pct": sh(og), "prsn_pct": sh(pr), "etc_pct": sh(etc)}


def sector_table(univ, iv_dates, iv, asof, idx_ret=None):
    """외국인 거래대금((매수+매도)/2, 전 종목 합)을 100%로 놓고 섹터별 비중 — D~D-4·1주전·1M·3M, 비중 변화 = D − D-1 (12/25 사용자)"""
    d0 = asof.replace("-", "")
    if d0 not in iv_dates:
        return [], None
    n = iv_dates.index(d0)
    cols = [(lab, iv_dates[n - k]) for lab, k in OFFSETS if n - k >= 0]
    chart_dates = iv_dates[max(0, n - 9):n + 1]     # 섹터별 차트: 최근 10거래일 거래대금·외국인 순매수 (12/25)
    need = sorted(set(d for _, d in cols) | set(chart_dates))
    fr_tot = {d: sum((r[d][1] + r[d][2]) / 2 for r in iv.values() if d in r) for d in need}
    sec_of = {u["code"]: u["sector"] for u in univ}
    agg = {}
    for code, rows in iv.items():
        sec = sec_of.get(code, OTHER)
        a = agg.setdefault(sec, {"fv": {d: 0.0 for d in need}, "net": 0.0, "tv": 0.0,
                                 "dtv": {d: 0.0 for d in chart_dates}, "dnet": {d: 0.0 for d in chart_dates}})
        for d in need:
            v = rows.get(d)
            if v:
                a["fv"][d] += (v[1] + v[2]) / 2
                if d in a["dtv"]:
                    a["dtv"][d] += v[0]
                    a["dnet"][d] += v[1] - v[2]
        v = rows.get(d0)
        if v:
            a["net"] += v[1] - v[2]
            a["tv"] += v[0]
    by_sec = {}
    for u in univ:
        by_sec.setdefault(u["sector"], []).append(u)
    rows_out = []
    for sec, a in agg.items():
        sh = {lab: round(a["fv"][d] / fr_tot[d] * 100, 2) if fr_tot[d] else None for lab, d in cols}
        chg = round(sh["D"] - sh["D-1"], 2) if sh.get("D") is not None and sh.get("D-1") is not None else None
        if sec == OTHER:
            state = "기타"
        else:
            state = ("순유입 증가" if a["net"] > 0 else "순매도 축소") if (chg or 0) > 0 else "감소"
        members = sorted(by_sec.get(sec, []), key=lambda u: -(u["s"].get("cap") or 0))
        # 지수 대비 상대강도(12/25 사용자, 12/26 D·D-1·D-2): 섹터 시총 등락률 − 같은 비중의 지수 등락률(종목마다 자기 시장 코스피/코스닥)
        rs3, secr3, bench3 = [], [], []
        for k, ir in enumerate(idx_ret or [{}]):
            cap0 = sret = iret = 0.0
            for u in members:
                c = u["p"]["close"]
                if len(c) < k + 2 or not c[-2 - k] or not c[-1]:
                    continue
                r = c[-1 - k] / c[-2 - k] - 1
                w = (u["s"].get("cap") or 0) * c[-2 - k] / c[-1]      # 그날의 전일 시총
                cap0 += w; sret += w * r
                iret += w * ir.get("kosdaq" if u["s"].get("market") == "KOSDAQ" else "kospi", 0)
            sec_r = round(sret / cap0 * 100, 2) if cap0 else None
            bench = round(iret / cap0 * 100, 2) if cap0 else None
            secr3.append(sec_r); bench3.append(bench)
            rs3.append(round(sec_r - bench, 2) if cap0 else None)
        rs, sec_r, bench = rs3[0], secr3[0], bench3[0]
        stocks = []
        for u in members:
            v = (iv.get(u["code"]) or {}).get(d0)
            p = u["p"]
            stocks.append({"code": u["code"], "name": u["s"].get("name"), "mid": u["s"].get("mid") or "", "cap": round(u["s"].get("cap") or 0),
                           "close": p["close"][-1], "d1": r1(pct(p["close"][-1], p["close"][-2])),
                           "fv": round((v[1] + v[2]) / 2) if v else None,
                           "fsh": round((v[1] + v[2]) / 2 / fr_tot[d0] * 100, 2) if v and fr_tot[d0] else None,
                           "fpct": round((v[1] + v[2]) / 2 / v[0] * 100, 1) if v and v[0] else None,
                           "net": round(v[1] - v[2]) if v else None})
        rows_out.append({"sector": sec, "state": state, "n": len(members), "cap": round(sum(u["s"].get("cap") or 0 for u in members)),
                         "chg": chg, "sh": sh, "rs": rs, "rs3": rs3, "sec_r": sec_r, "bench": bench, "fv": round(a["fv"][d0]), "net": round(a["net"]),
                         "fpct": round(a["fv"][d0] / a["tv"] * 100, 1) if a["tv"] else None,
                         "daily_tv": [round(a["dtv"][d]) for d in chart_dates], "daily_net": [round(a["dnet"][d]) for d in chart_dates],
                         "stocks": stocks})
    # 12/25 사용자: 전체 섹터를 상대강도(최근일) 내림차순, 기타는 맨 아래
    rows_out.sort(key=lambda r: (r["state"] == "기타", r["rs"] is None, -(r["rs"] or 0)))
    meta = {"cols": [[lab, f"{d[4:6]}/{d[6:]}"] for lab, d in cols], "chart_dates": [f"{d[4:6]}/{d[6:]}" for d in chart_dates],
            "frgn_total": round(fr_tot[d0]), "frgn_total_prev": round(fr_tot[iv_dates[n - 1]]) if n else None}
    return rows_out, meta


# ── 골든크로스 ────────────────────────────────────────────
def golden_signal(u):
    p = u["p"]
    d, c, v, m50, m150 = (p[k] for k in ("dates", "close", "volume", "ma50", "ma150"))
    n = len(d)
    ok = lambda i: m50[i] is not None and m150[i] is not None
    if not ok(n - 1) or m50[n - 1] <= m150[n - 1]:
        return None
    cross = None
    for j in range(n - 1, n - 21, -1):
        if ok(j) and ok(j - 1) and m50[j] > m150[j] and m50[j - 1] <= m150[j - 1]:
            cross = j
            break
    if cross is None:
        return None
    best = None
    for k in range(max(10, cross - 5), min(n - 1, cross + 5) + 1):
        avg = sum(v[k - 10:k]) / 10
        if avg > 0 and v[k] >= 3 * avg and (best is None or v[k] / avg > best[1]):
            best = (k, v[k] / avg)
    if best is None:
        return None
    k, mult = best
    return {"cross_date": d[cross][5:].replace("-", "/"), "elapsed": n - 1 - cross, "surge_date": d[k][5:].replace("-", "/"),
            "vol_mult": r1(mult), "surge_chg": r1(pct(c[k], c[k - 1])), "vs150": r1(pct(c[-1], m150[-1])), "_cross": d[cross]}


# ── 모든차트 (12/26 사용자: 시총 3,000억↑ 전 종목 3개월 캔들+거래량, 섹터별, 맨 위 코스피·코스닥) ──
ALL_MIN_CAP = 3000      # 억


def allcharts_page(idx, univ, gen, asof):
    by_sec = {}
    for u in univ:
        if (u["s"].get("cap") or 0) < ALL_MIN_CAP:
            continue
        p = u["p"]
        by_sec.setdefault(u["sector"], []).append({
            "code": u["code"], "name": u["s"].get("name"), "market": u["s"].get("market"), "mid": u["s"].get("mid") or "",
            "cap": round(u["s"].get("cap") or 0), "close": p["close"][-1], "d1": returns(p)["d1"], "m1": returns(p)["m1"],
            "chart": chart(p)})
    sectors = [{"sector": sec, "cap": sum(it["cap"] for it in items), "items": sorted(items, key=lambda it: -it["cap"])}
               for sec, items in by_sec.items()]
    sectors.sort(key=lambda r: (r["sector"] == "기타", -r["cap"]))     # 섹터 = 시총 합 큰 순, 기타 맨 아래
    return {"generated_at": gen, "asof": asof, "min_cap": ALL_MIN_CAP,
            "indices": [index_block(idx, "kospi"), index_block(idx, "kosdaq")], "sectors": sectors}


def write(name, obj):
    path = os.path.join(OUT_DIR, name)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    return path


def main(data_dir=DEFAULT_DATA, iv_path=IV_DEFAULT):
    idx = load_json(os.path.join(data_dir, "index_detail.json"))["indices"]
    asof = idx["kospi"]["chart"][-1]["date"]
    univ = load_universe(data_dir, asof)
    flows = {u["code"]: flow_by_date(u["s"], u["p"]["dates"]) for u in univ}
    gen = datetime.now().strftime("%Y-%m-%d %H:%M")

    # 외국인유입
    iv_dates, iv = load_iv(iv_path)
    ch = {k: idx[k]["chart"] for k in ("kospi", "kosdaq")}
    idx_ret = [{k: ch[k][-1 - j]["close"] / ch[k][-2 - j]["close"] - 1 for k in ch} for j in range(3)]     # D, D-1, D-2
    sectors, smeta = sector_table(univ, iv_dates, iv, asof, idx_ret)
    if smeta:
        smeta["idx_ret"] = {k: round(v * 100, 2) for k, v in idx_ret[0].items()}
        smeta["idx_ret3"] = [{k: round(v * 100, 2) for k, v in d.items()} for d in idx_ret]
        smeta["rs_dates"] = [ch["kospi"][-1 - j]["date"][5:].replace("-", "/") for j in range(3)]
    summary = market_summary(iv_dates, iv, asof.replace("-", "")) if iv else None
    global IV_TV
    IV_TV = {c: {f"{d[:4]}-{d[4:6]}-{d[6:]}": v[0] for d, v in rows.items()} for c, rows in iv.items()}
    # 12/25 사용자: 순유입 증가 섹터로 나누지 않고 전체 섹터 한 표
    t_all = []
    for u in univ:
        hit = foreign_signal(u, flows[u["code"]])
        if hit:
            t_all.append({**base_item(u, flows[u["code"]]), **hit})
    t_all.sort(key=lambda it: (it["sig_date"], it["sig_value_pct"]), reverse=True)
    extra_f = [["sig_date", "신호일", ""], ["body", "시가 대비", "%"], ["body_ratio", "몸통", "%몸"],
               ["sig_frgn", "외국인 순매수", "억"], ["sig_mult", "평소 대비", "배"], ["sig_value_pct", "거래대금 대비", "%비"]]
    desc_f = "최근 5거래일 중 하루: 50일선>150일선 · 전일 대비 상승 · 장대양봉(시가 대비 +5%↑, 몸통 60%↑) · 외국인 순매수 10억↑ · 직전 9일 평균(절댓값) 3배↑ · 거래대금 3%↑ · 시총 1,000억↑"
    foreign = {"generated_at": gen, "asof": asof, "summary": summary, "smeta": smeta,
               "indices": [index_block(idx, "kospi"), index_block(idx, "kosdaq")], "sectors": sectors,
               "tiers": [{"tier": 1, "title": "외국인 대량 순매수 종목 (전체 섹터)", "desc": desc_f, "extra": extra_f, "items": t_all}]}
    write("foreign.json", foreign)

    # 골든크로스
    g = []
    for u in univ:
        hit = golden_signal(u)
        if hit:
            g.append({**base_item(u, flows[u["code"]]), **hit})
    g.sort(key=lambda it: (it.pop("_cross"), it["vol_mult"]), reverse=True)
    golden = {"generated_at": gen, "asof": asof,
              "tiers": [{"tier": 1, "title": "골든크로스", "desc": "50일선이 150일선을 최근 20거래일 안에 상향 돌파·지금도 위 · 돌파 전후 5거래일 안에 거래량 직전 10일 평균 3배↑ · 시총 1,000억↑",
                         "extra": [["cross_date", "크로스", ""], ["elapsed", "경과", "일"], ["surge_date", "거래량 급증일", ""],
                                   ["vol_mult", "거래량", "배"], ["surge_chg", "급증일 등락", "%"], ["vs150", "150일선 대비", "%"]],
                         "items": g}]}
    write("golden.json", golden)

    allc = allcharts_page(idx, univ, gen, asof)
    write("allcharts.json", allc)
    n_all = sum(len(r["items"]) for r in allc["sectors"])

    for name, obj in (("foreign", foreign), ("golden", golden)):
        codes = [it["code"] for t in obj["tiers"] for it in t["items"]]
        assert len(codes) == len(set(codes)), f"{name}: 종목 중복"
    assert sum(r["n"] for r in sectors) == len(univ) or not sectors, "섹터 종목 중복"

    cnt = {}
    for u in univ:
        cnt[u["sector"]] = cnt.get(u["sector"], 0) + 1
    print(f"[export_signal_pages] 기준 {asof} · 대상 {len(univ)}종목 · 외국인유입 {len(t_all)} · 골든크로스 {len(g)} · 모든차트 {n_all}")
    print("  외국인유입:", [it["name"] for it in t_all])
    print("  종목수 조선·원전·보안·우주항공:", cnt.get("조선"), cnt.get("원전"), cnt.get("보안"), cnt.get("우주항공"))
    print("  지수:", [(b["label"], "위" if b["above"] else "아래", b["days"]) for b in foreign["indices"]])
    return {"asof": asof, "foreign": len(t_all), "golden": len(g)}


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=DEFAULT_DATA)
    ap.add_argument("--iv", default=IV_DEFAULT, help="stock_price/cache/investor_value.json")
    a = ap.parse_args()
    main(a.data, a.iv)
