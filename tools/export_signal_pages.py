"""외국인유입(foreign.html)·골든크로스(golden.html) 페이지 데이터 생성 (2026-12-25)

입력: stock-screening/data
  stocks/*.json  일봉(open·high·low·close·volume)·ma50·ma150
  search/*.json  업종(sector·mid)·시총(cap, 억)·최근 10일 수급 flow(frgn·inst, 억)
  index_detail.json  코스피·코스닥 일봉 chart(이평 포함)·table(시장 거래대금 value, 원)
출력: data/foreign.json, data/golden.json  (assets/watchlist.js 형식: tiers[].items[], extra 열)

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
# 우주항공(12/25 추가): 중분류 위성통신 + 항공기·발사체 부품 — 한국항공우주·한화에어로스페이스·켄코아에어로스페이스·아스트·하이즈항공·에이치브이엠·그린광학
SPACE_MIDS = {"위성통신"}
SPACE_EXTRA = {"047810", "012450", "274090", "067390", "221840", "295310", "0015G0"}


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


def tv(p, i):
    """거래대금 근사(억) = 대표가격 (고가+저가+종가)/3 × 거래량 — 일별 거래대금이 입력에 없어서 (상한가처럼 변동폭 큰 날 종가×거래량은 과대)"""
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
    return {"code": u["code"], "name": s.get("name"), "market": s.get("market"), "sm": u["sector"] + (f" · {s['mid']}" if s.get("mid") else ""),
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
            "l": [r["low"] for r in t], "c": [r["close"] for r in t],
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
        value = tv(p, i)
        if value <= 0 or f < 0.03 * value:
            continue
        hit = {"sig_date": d[i][5:].replace("-", "/"), "body": r1((c[i] / o[i] - 1) * 100), "body_ratio": round((c[i] - o[i]) / rng * 100),
               "sig_frgn": round(f), "sig_mult": r1(f / avg) if avg else None, "sig_value_pct": r1(f / value * 100)}
    return hit


def sector_table(univ, flows, idx):
    """섹터별 외국인 순매수 합 ÷ (코스피+코스닥 거래대금) — 최근 5일 vs 직전 5일"""
    val = {}
    for key in ("kospi", "kosdaq"):
        for r in idx[key]["table"]:
            val[r["date"]] = val.get(r["date"], 0) + (r.get("value") or 0) / 1e8
    dates = [d for d in univ[0]["p"]["dates"] if d in val][-10:]
    recent, prior = dates[-5:], dates[:5]
    mv_r, mv_p = sum(val[d] for d in recent), sum(val[d] for d in prior)
    agg = {}
    for u in univ:
        a = agg.setdefault(u["sector"], {"n": 0, "cap": 0, "net_d": 0, "net_r": 0, "net_p": 0, "tv_r": 0,
                                         "dnet": [0.0] * len(dates), "dtv": [0.0] * len(dates)})
        fl, p = flows[u["code"]], u["p"]
        a["n"] += 1
        a["cap"] += u["s"].get("cap") or 0
        a["net_d"] += (fl.get(recent[-1]) or {}).get("frgn") or 0
        a["net_r"] += sum((fl.get(d) or {}).get("frgn") or 0 for d in recent)
        a["net_p"] += sum((fl.get(d) or {}).get("frgn") or 0 for d in prior)
        pos = {x: i for i, x in enumerate(p["dates"][-15:], len(p["dates"]) - 15)}
        a["tv_r"] += sum(tv(p, pos[d]) for d in recent if d in pos)
        for j, d in enumerate(dates):   # 12/25 섹터 일별 그래프: 외국인 순매수·섹터 거래대금(억)
            a["dnet"][j] += (fl.get(d) or {}).get("frgn") or 0
            if d in pos:
                a["dtv"][j] += tv(p, pos[d])
    rows = []
    for sec, a in agg.items():
        sh_r, sh_p = a["net_r"] / mv_r * 100, a["net_p"] / mv_p * 100
        chg = sh_r - sh_p
        state = ("순유입 증가" if a["net_r"] > 0 else "순매도 축소") if chg > 0 else "감소"
        rows.append({"sector": sec, "state": state, "n": a["n"], "cap": round(a["cap"]), "chg": round(chg, 3),
                     "sh_d": round(a["net_d"] / val[recent[-1]] * 100, 3), "net_d": round(a["net_d"]),
                     "sh_r": round(sh_r, 3), "sh_p": round(sh_p, 3), "net_r": round(a["net_r"]), "net_p": round(a["net_p"]),
                     "vs_tv": r1(a["net_r"] / a["tv_r"] * 100, 2) if a["tv_r"] else None,
                     "daily": {"net": [round(x) for x in a["dnet"]], "tv": [round(x) for x in a["dtv"]],
                               "sh": [round(x / val[d] * 100, 3) for x, d in zip(a["dnet"], dates)]}})
    order = {"순유입 증가": 0, "순매도 축소": 1, "감소": 2}
    rows.sort(key=lambda r: (order[r["state"]], -r["chg"]))
    period = {"day": recent[-1][5:], "recent": f"{recent[0][5:]}~{recent[-1][5:]}", "prior": f"{prior[0][5:]}~{prior[-1][5:]}",
              "mv_recent": round(mv_r), "mv_prior": round(mv_p),
              "dates": [d[5:].replace("-", "/") for d in dates], "mv": [round(val[d]) for d in dates]}
    return rows, period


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


def write(name, obj):
    path = os.path.join(OUT_DIR, name)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    return path


def main(data_dir=DEFAULT_DATA):
    idx = load_json(os.path.join(data_dir, "index_detail.json"))["indices"]
    asof = idx["kospi"]["chart"][-1]["date"]
    univ = load_universe(data_dir, asof)
    flows = {u["code"]: flow_by_date(u["s"], u["p"]["dates"]) for u in univ}
    gen = datetime.now().strftime("%Y-%m-%d %H:%M")

    # 외국인유입
    sectors, period = sector_table(univ, flows, idx)
    inflow = {r["sector"] for r in sectors if r["state"] == "순유입 증가"}
    t_in, t_out = [], []
    for u in univ:
        hit = foreign_signal(u, flows[u["code"]])
        if hit:
            (t_in if u["sector"] in inflow else t_out).append({**base_item(u, flows[u["code"]]), **hit})
    for t in (t_in, t_out):
        t.sort(key=lambda it: (it["sig_date"], it["sig_value_pct"]), reverse=True)
    extra_f = [["sig_date", "신호일", ""], ["body", "시가 대비", "%"], ["body_ratio", "몸통", "%몸"],
               ["sig_frgn", "외국인 순매수", "억"], ["sig_mult", "평소 대비", "배"], ["sig_value_pct", "거래대금 대비", "%비"]]
    desc_f = "최근 5거래일 중 하루: 50일선>150일선 · 전일 대비 상승 · 장대양봉(시가 대비 +5%↑, 몸통 60%↑) · 외국인 순매수 10억↑ · 직전 9일 평균(절댓값) 3배↑ · 거래대금 3%↑ · 시총 1,000억↑"
    foreign = {"generated_at": gen, "asof": asof, "period": period,
               "indices": [index_block(idx, "kospi"), index_block(idx, "kosdaq")], "sectors": sectors,
               "tiers": [{"tier": 1, "title": "순유입 증가 섹터 종목", "desc": desc_f, "extra": extra_f, "items": t_in},
                         {"tier": 2, "title": "그 외 섹터", "desc": "같은 조건 · 섹터가 순유입 증가가 아닌 종목", "extra": extra_f, "items": t_out}]}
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

    for name, obj in (("foreign", foreign), ("golden", golden)):
        codes = [it["code"] for t in obj["tiers"] for it in t["items"]]
        assert len(codes) == len(set(codes)), f"{name}: 종목 중복"
    assert sum(r["n"] for r in sectors) == len(univ), "섹터 종목 중복"

    cnt = {}
    for u in univ:
        cnt[u["sector"]] = cnt.get(u["sector"], 0) + 1
    print(f"[export_signal_pages] 기준 {asof} · 대상 {len(univ)}종목 · 외국인유입 {len(t_in)}+{len(t_out)} · 골든크로스 {len(g)}")
    print("  순유입 증가 섹터:", [it["name"] for it in t_in], "/ 그 외:", [it["name"] for it in t_out])
    print("  종목수 조선·원전·보안·우주항공:", cnt.get("조선"), cnt.get("원전"), cnt.get("보안"), cnt.get("우주항공"))
    print("  지수:", [(b["label"], "위" if b["above"] else "아래", b["days"]) for b in foreign["indices"]])
    return {"asof": asof, "foreign": len(t_in) + len(t_out), "golden": len(g)}


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=DEFAULT_DATA)
    main(ap.parse_args().data)
