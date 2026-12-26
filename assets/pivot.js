// 27년 후보(pivot.html, 2026-12-26): 탭 '1~30등'(12/26, 점수 순위·수익률 표·30개 차트, data/pivot.json rank) · '기록'(12/26, data/pivot_record.json) · data/pivot.json + data/pivot/{code}.json — 탭 '베이스 돌파'(매수 고려·임박 차트 + 접힌 섹터 목록) · '패턴 차트'(수렴 패턴 돌파·임박 차트) · '최종 후보 6'(12/26, 매수 기준·차트 깨짐 선)
const pvEsc = s => String(s ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
const pvPct = (v, d = 1) => v == null ? "-" : (v > 0 ? "+" : "") + v.toFixed(d) + "%";
const pvCls = v => v > 0 ? "up" : v < 0 ? "down" : "";
const pvNum = v => v == null ? "-" : Math.round(v).toLocaleString("ko-KR");
const pvCap = v => v >= 10000 ? (v / 10000).toFixed(1) + "조" : pvNum(v) + "억";
const pvMD = s => s ? s.slice(5).replace("-", "/") : "";
let PV = {};
// 종목별 차트·뉴스·리포트는 data/pivot/{code}.json — 차트가 보일 때·종목을 펼칠 때만 불러옴 (12/26 전 섹터 확대)
const PVL = {};
const pvLoad = code => PVL[code] || (PVL[code] = fetch(`data/pivot/${code}.json?d=${PV.asof}`).then(r => r.json()).then(x => Object.assign(PV.byCode[code], x)));
async function pvShow(el, code, mode) { await pvLoad(code); pvDraw(el, PV.byCode[code], mode); }

function pvDraw(el, it, mode) {          // mode: base = 박스만 · conv = 추세선만 · 없음 = 모두
    const c = it.chart, chart = echarts.init(el);
    const k = c.d.map((_, i) => [c.o[i], c.c[i], c.l[i], c.h[i]]);
    const vol = c.v.map((v, i) => ({ value: v, itemStyle: { color: c.c[i] >= c.o[i] ? "#E8A39C" : "#9DB5D9" } }));
    const idx = dd => c.dd.indexOf(dd);
    const b = it.base, areas = [], lines = [];
    const showB = mode !== "conv", showC = mode !== "base";   // final = 모두 + 매수 기준·차트 깨짐
    if (b && showB) {
        const s = Math.max(0, idx(b.start)), e = idx(b.end), t = idx(b.date);
        if (e >= 0) areas.push([{ xAxis: c.d[s === -1 ? 0 : s], yAxis: b.low, itemStyle: { color: "rgba(123,79,182,0.08)" } }, { xAxis: c.d[e], yAxis: b.high }]);
        if (t >= 0) lines.push({ xAxis: c.d[t], lineStyle: { color: "#7B4FB6", type: "solid", width: 0.8, opacity: 0.6 }, label: { show: false } });
        lines.push({ yAxis: b.high, lineStyle: { color: "#7B4FB6", type: "solid", width: 1.2 }, label: { show: true, position: "insideEndTop", fontSize: 9, color: "#7B4FB6", formatter: "기준 " + pvNum(b.high) } });
    }
    const cv = it.conv;                                   // 수렴 패턴 추세선(12/26)
    if (cv && showC && idx(cv.start) >= 0) {
        const si = idx(cv.start), L = cv.lines, ei = Math.min(si + L.x_end, c.d.length - 1);
        const at = (y0, y1) => y0 + (y1 - y0) / L.x_end * (ei - si);
        const st = { color: "#F08C00", width: 2 };
        lines.push([{ coord: [c.d[si], L.u0], lineStyle: st, label: { show: false } }, { coord: [c.d[ei], at(L.u0, L.u1)] }]);
        lines.push([{ coord: [c.d[si], L.l0], lineStyle: st, label: { show: false } }, { coord: [c.d[ei], at(L.l0, L.l1)] }]);
        if (cv.date && idx(cv.date) >= 0) lines.push({ xAxis: c.d[idx(cv.date)], lineStyle: { color: "#F08C00", type: "solid", width: 0.8, opacity: 0.6 }, label: { show: false } });
    }
    const fg = it.flag;                                   // 상승 깃발(12/26, D:/차트분석/플래그패턴): 깃대 + 평행 하락 두 선
    if (fg && showC && idx(fg.fstart) >= 0) {
        const si = idx(fg.fstart), L = fg.lines, ei = Math.min(si + L.x_end, c.d.length - 1);
        const at = (y0, y1) => y0 + (y1 - y0) / L.x_end * (ei - si);
        const st = { color: "#2E86C1", width: 2 };
        lines.push([{ coord: [c.d[si], L.u0], lineStyle: st, label: { show: false } }, { coord: [c.d[ei], at(L.u0, L.u1)] }]);
        lines.push([{ coord: [c.d[si], L.l0], lineStyle: st, label: { show: false } }, { coord: [c.d[ei], at(L.l0, L.l1)] }]);
        if (idx(fg.start) >= 0) lines.push([{ coord: [c.d[idx(fg.start)], fg.pole_low], lineStyle: { color: "#2E86C1", width: 1, opacity: 0.7 }, label: { show: false } }, { coord: [c.d[si], fg.pole_high] }]);
        if (fg.date && idx(fg.date) >= 0) lines.push({ xAxis: c.d[idx(fg.date)], lineStyle: { color: "#2E86C1", type: "solid", width: 0.8, opacity: 0.6 }, label: { show: false } });
    }
    if (mode === "rank") {                                // 1~30등: 매수 기준(초록)·패턴 깨짐(빨강) 실선
        if (it.buy) lines.push({ yAxis: it.buy, lineStyle: { color: "#1E8449", type: "solid", width: 1.6 }, label: { show: true, position: "insideStartTop", fontSize: 10, color: "#1E8449", formatter: "기준 " + pvNum(it.buy) } });
        lines.push({ yAxis: it.stop, lineStyle: { color: "#C0392B", type: "solid", width: 1.6 }, label: { show: true, position: "insideStartBottom", fontSize: 10, color: "#C0392B", formatter: "깨짐 " + pvNum(it.stop) } });
    }
    const nb = it.near;                                   // 돌파 임박 박스(12/26)
    if (nb && showB && idx(nb.start) >= 0) {
        areas.push([{ xAxis: c.d[idx(nb.start)], yAxis: nb.low, itemStyle: { color: "rgba(240,140,0,0.10)" } }, { xAxis: c.d[c.d.length - 1], yAxis: nb.high }]);
        lines.push({ yAxis: nb.high, lineStyle: { color: "#C77700", type: "solid", width: 1.2 }, label: { show: true, position: "insideStartTop", fontSize: 9, color: "#C77700", formatter: "박스 고점 " + pvNum(nb.high) } });
    }
    if (it.final && mode === "final") {                   // 최종 후보: 매수 기준(초록)·차트 깨짐(빨강) 실선
        const f = it.final;
        lines.push({ yAxis: f.pivot, lineStyle: { color: "#1E8449", type: "solid", width: 1.6 }, label: { show: true, position: "insideStartTop", fontSize: 10, color: "#1E8449", formatter: "매수 기준 " + pvNum(f.pivot) } });
        lines.push({ yAxis: f.stop, lineStyle: { color: "#C0392B", type: "solid", width: 1.6 }, label: { show: true, position: "insideStartBottom", fontSize: 10, color: "#C0392B", formatter: "차트 깨짐 " + pvNum(f.stop) } });
    }
    if (it.candle && showB && idx(it.candle.date) >= 0)
        lines.push({ xAxis: c.d[idx(it.candle.date)], lineStyle: { color: "#C0392B", type: "solid", width: 0.8, opacity: 0.6 }, label: { show: false } });
    chart.setOption({
        animation: false,
        tooltip: { trigger: "axis", axisPointer: { type: "cross" }, confine: true, textStyle: { fontSize: 11 },
            formatter: ps => { const i = ps[0].dataIndex; return `${c.dd[i]}<br>시 ${pvNum(c.o[i])} 고 ${pvNum(c.h[i])}<br>저 ${pvNum(c.l[i])} 종 ${pvNum(c.c[i])}<br>거래량 ${pvNum(c.v[i])}`; } },
        axisPointer: { link: [{ xAxisIndex: "all" }] },
        grid: [{ left: 54, right: 8, top: 14, height: "60%" }, { left: 54, right: 8, top: "76%", height: "16%" }],
        xAxis: [{ type: "category", data: c.d, axisLabel: { fontSize: 9 }, boundaryGap: true },
                { type: "category", data: c.d, gridIndex: 1, axisLabel: { show: false }, axisTick: { show: false } }],
        yAxis: [{ scale: true, axisLabel: { fontSize: 9 }, splitLine: { lineStyle: { color: "#F0F3F8" } } },
                { gridIndex: 1, axisLabel: { show: false }, splitLine: { show: false } }],
        series: [
            { type: "candlestick", data: k, itemStyle: { color: "#D9534F", color0: "#3B6FB6", borderColor: "#D9534F", borderColor0: "#3B6FB6" },
              markArea: areas.length ? { silent: true, data: areas } : undefined,
              markLine: lines.length ? { symbol: "none", silent: true, data: lines } : undefined },
            { name: "20일선", type: "line", data: c.ma20, symbol: "none", lineStyle: { width: 1.1, color: "#5BAA6B" } },
            { name: "50일선", type: "line", data: c.ma50, symbol: "none", lineStyle: { width: 1.3, color: "#F08C00" } },
            { name: "150일선", type: "line", data: c.ma150, symbol: "none", lineStyle: { width: 1.3, color: "#888" } },
            { name: "거래량", type: "bar", xAxisIndex: 1, yAxisIndex: 1, data: vol },
        ],
    });
    window.addEventListener("resize", () => chart.resize());
}

function pvPattern(it, mode) {
    const out = [], B = mode !== "conv";
    if (it.base && B) {
        const b = it.base;
        out.push(`<span class="pv-pat${b.type.startsWith("바닥") ? " bot" : ""}">${b.type} ${pvMD(b.date)}</span>
            <span class="pv-off">(박스 ${b.bars}봉 ${b.width}%, 거래량 ${b.vol}배)</span>`);
    }
    if (it.candle && B) out.push(`<span class="pv-pat bot">바닥 장대양봉 ${pvMD(it.candle.date)}</span> <span class="pv-off">(+${it.candle.body}%, ${it.candle.vol}배)</span>`);
    if (it.near && B) { const nb = it.near;
        out.push(`<span class="pv-near">박스 돌파 임박${nb.bottom ? "(바닥)" : ""}</span> <span class="pv-off">(박스 ${nb.bars}봉 ${nb.width}%, 최근 10봉 폭 ${nb.tight}%, 거래량 ${nb.vdry ?? "-"}배)</span>`); }
    if (it.conv && mode !== "base") out.push(pvConv(it.conv));
    if (it.flag && mode !== "base") out.push(pvFlag(it.flag));
    return out.join("<br>") || '<span class="pv-off">-</span>';
}
function pvConv(v) {
    const tag = v.state === "돌파" ? `돌파 ${pvMD(v.date)}` : `임박 (위 선까지 +${v.dist}%)`;
    return `<span class="pv-conv">${v.kind} ${tag}</span> <span class="pv-off">(${v.bars}봉, 수렴 ${v.prog}%, 거래량 ${v.vdec}배${v.vol ? `, 돌파일 ${v.vol}배` : ""})</span>`;
}
function pvFlag(f) {
    const tag = f.state === "돌파" ? `돌파 ${pvMD(f.date)}` : `진행 (위 선까지 +${f.dist}%)`;
    return `<span class="pv-flag">상승 깃발 ${tag}</span> <span class="pv-off">(깃대 +${f.pole}% ${f.pole_bars}봉, 깃발 ${f.bars}봉, 되돌림 ${f.retr}%, 거래량 ${f.vratio}배${f.vol ? `, 돌파일 ${f.vol}배` : ""})</span>`;
}
function pvState(it) {
    if (it.base) return `${pvNum(it.base.high)} <span class="${it.base.hold ? "pv-hold" : "pv-fail"}">${it.base.hold ? "유지" : "되밀림"} ${pvPct(it.base.since)}</span>`;
    if (it.candle) return `저가 ${pvNum(it.candle.low)} <span class="${it.candle.hold ? "pv-hold" : "pv-fail"}">${it.candle.hold ? "유지" : "이탈"}</span>`;
    if (it.conv) return it.conv.state === "돌파" ? `위 선 ${pvNum(it.conv.level)} <span class="pv-hold">유지</span>` : `위 선 ${pvNum(it.conv.upper_now)}`;
    return "-";
}
// 돌파 고점 대비(12/26): 돌파 유지 0~+5% = 사용자 매수 고려 구간(초록) · 임박 = 박스 고점/위 선까지(주황)
const pvStage = (it, mode) => mode === "base" ? (it.stage === 0 ? 0 : it.near ? 1 : (it.base || it.candle) ? 2 : 3)
    : it.stage === 0 ? 0 : (it.near || (it.conv && it.conv.state !== "돌파")) ? 1 : it.stage;
const pvLine = (it, mode) => [it.base && mode !== "conv" ? pvNum(it.base.high) : "", it.near && mode !== "conv" ? `<span class="pv-near">${pvNum(it.near.high)}</span>` : "",
    it.conv && mode !== "base" ? `<span class="pv-conv">위 선 ${pvNum(it.conv.state === "돌파" ? it.conv.level : it.conv.upper_now)}</span>` : "",
    !it.base && !it.near && !it.conv && it.candle ? "저가 " + pvNum(it.candle.low) : ""].filter(Boolean).join("<br>") || "-";
function pvSince(it, mode) {
    const out = [], z = PV.rule.buy_zone, B = mode !== "conv";
    if (it.base && B) { const v = it.base.since, buy = it.base.hold && v <= z;
        out.push(`<span class="${buy ? "pv-buy" : it.base.hold ? "pv-over" : "pv-fail"}">${pvPct(v)}</span>${buy ? ' <span class="pv-tag buy">매수 고려</span>' : it.base.hold ? "" : ' <span class="pv-off">되밀림</span>'}`); }
    if (it.near && B) out.push(`<span class="pv-near">${pvPct(it.near.gap)}</span> <span class="pv-tag near">임박</span>`);
    if (it.conv && mode !== "base") { const v = it.conv;
        if (v.state === "돌파") { const g = (it.close / v.level - 1) * 100, buy = g >= 0 && g <= z;
            out.push(`<span class="${buy ? "pv-buy" : "pv-over"}">${pvPct(g)}</span> <span class="pv-off">위 선 돌파</span>${buy ? ' <span class="pv-tag buy">매수 고려</span>' : ""}`); }
        else out.push(`<span class="pv-near">${pvPct(-v.dist)}</span> <span class="pv-tag near">수렴 임박</span>`); }
    if (!out.length && B && it.candle) out.push(`<span class="${it.candle.hold ? "" : "pv-fail"}">${pvPct((it.close / it.candle.low - 1) * 100)}</span> <span class="pv-off">장대양봉 저가 대비</span>`);
    return out.join("<br>") || '<span class="pv-off">-</span>';
}
const pvBadge = p => p ? `<span class="pv-badge ${p === "1순위" ? "p1" : "p2"}">${p}</span>` : "";
const pvOp = it => it.op_turn ? "흑자전환" : pvPct(it.op_g, 0);

// 차트 오른쪽 설명(12/26): 차트 해설(자동 문장) + 실적·내러티브 + 최근 리포트 3 + 최근 뉴스 5 (stock_daily_extra 캐시)
function pvComment(it) {
    const out = [], m50dir = it.m50dir;
    if (it.base) {
        const b = it.base;
        out.push(`${pvMD(b.start)}~${pvMD(b.end)} <b>${b.bars}봉 박스</b>(폭 ${b.width}%)를 ${pvMD(b.date)}에 거래량 ${b.vol}배로 돌파${b.type.startsWith("바닥") ? " — 1년 바닥권에서 만든 박스" : ""}.`);
        out.push(b.hold ? `지금은 기준선 ${pvNum(b.high)} 위 <span class="pv-hold">${pvPct(b.since)}</span>로 돌파를 지키는 중.`
                        : `지금은 기준선 ${pvNum(b.high)} 아래 <span class="pv-fail">${pvPct(b.since)}</span> — 돌파 후 되밀림.`);
    }
    if (it.candle) out.push(`${pvMD(it.candle.date)} 바닥권 장대양봉(+${it.candle.body}%, 거래량 ${it.candle.vol}배). 그날 저가 ${pvNum(it.candle.low)} ${it.candle.hold ? "위에서 유지 중" : "를 이탈"}.`);
    if (it.conv) {
        const v = it.conv;
        out.push(`${pvMD(v.start)}부터 ${v.bars}봉 <b>${v.kind}</b>(주황 실선 = 위 추세선, 점선 = 아래 추세선, 접점 ${v.tu}·${v.tl}). 꼭짓점까지 ${v.prog}% 진행, 거래량 끝 1/3이 처음 1/3의 ${v.vdec}배.`);
        out.push(v.state === "돌파" ? `${pvMD(v.date)} 위 선(${pvNum(v.level)})을 거래량 ${v.vol}배로 돌파, 지금도 위 선 위.`
                                   : `아직 돌파 전 — 오늘 위 선 ${pvNum(v.upper_now)}(종가 대비 +${v.dist}%). 거래량을 동반해 위 선 위로 마감하면 돌파.`);
    }
    if (it.flag) { const f = it.flag;
        out.push(`${pvMD(f.start)}부터 ${f.pole_bars}봉 깃대 +${f.pole}% 뒤 ${pvMD(f.fstart)}부터 ${f.bars}봉 <b>상승 깃발</b>(파랑 실선, 되돌림 ${f.retr}% — 50% 넘으면 실패, 거래량 깃대의 ${f.vratio}배).`);
        out.push(f.state === "돌파" ? `${pvMD(f.date)} 위 선(${pvNum(f.level)})을 거래량 ${f.vol}배로 돌파, 지금도 위.` : `아직 돌파 전 — 위 선 ${pvNum(f.upper_now)}(+${f.dist}%), 깃대 50% 되돌림 ${pvNum(f.half)}.`); }
    if (it.near) { const nb = it.near;
        out.push(`${pvMD(nb.start)}~오늘 <b>${nb.bars}봉 박스</b>(폭 ${nb.width}%, 주황 음영)를 아직 안 뚫음 — 종가가 박스 고점 ${pvNum(nb.high)}의 <span class="pv-near">${pvPct(nb.gap)}</span>. 최근 10봉 폭 ${nb.tight}%, 최근 10일 거래량은 이전 50일 평균의 ${nb.vdry ?? "-"}배${nb.vdry != null && nb.vdry < 1 ? "(줄어드는 중)" : ""}.`); }
    if (!it.base && !it.candle && !it.conv && !it.near && !it.flag) out.push(`최근 ${PV.rule.lookback}거래일 안에 베이스 돌파·바닥 장대양봉 없음.`);
    out.push(`50일선 ${pvPct(it.gap50, 0)} 이격${m50dir ? `, 50일선 ${m50dir}` : ""} · 150일선 ${it.above150 == null ? "-" : it.above150 ? "위" : "아래"} · 1년 고점 대비 ${pvPct(it.from_hi, 0)}.`);
    if (it.base && it.base.hold) out.push(`<span class="pv-off">관찰 기준: 종가가 기준선 ${pvNum(it.base.high)} 아래로 내려오면 돌파 실패로 봄.</span>`);
    return out.map(x => `<li>${x}</li>`).join("");
}
function pvInfo(it) {
    const reps = (it.reports || []).map(r => `<li><span class="pv-dt">${pvMD(r.dt)}</span> ${pvEsc(r.broker)} · ${pvEsc(r.title)}
        <span class="pv-off">${pvEsc(r.op || "")}${r.tp ? " · 목표 " + pvNum(r.tp) : ""}</span>${r.sum ? `<div class="pv-sum">${pvEsc(r.sum)}${r.sum.length >= 260 ? "…" : ""}</div>` : ""}</li>`).join("");
    const news = (it.news || []).map(x => `<li><span class="pv-dt">${pvEsc((x.dt || "").slice(5, 10).replace("-", "/"))}</span>
        <a href="${pvEsc(x.url)}" target="_blank" rel="noopener noreferrer">${pvEsc(x.title)}</a> <span class="pv-off">${pvEsc(x.press || "")}</span></li>`).join("");
    return `<div class="pv-info">
        <h4>차트</h4><ul>${pvComment(it)}</ul>
        <h4>실적 · 내러티브</h4><ul><li>매출 YoY 분기 ${pvPct(it.q_yoy, 0)} · 4분기 합 ${pvPct(it.ttm_yoy, 0)} · ${PV.y1}E 영업이익 ${pvOp(it)}${it.per1 ? ` · ${PV.y1}E PER ${it.per1}` : ""}</li>
        ${it.narr ? `<li>${pvEsc(it.narr)}</li>` : ""}</ul>
        <h4>최근 리포트</h4>${reps ? `<ul>${reps}</ul>` : '<p class="pv-off">최근 1년 리포트 없음</p>'}
        <h4>최근 뉴스</h4>${news ? `<ul>${news}</ul>` : '<p class="pv-off">뉴스 없음</p>'}
        <p class="pv-off" style="margin-top:6px">뉴스·리포트 수집일 ${it.extra_date || "-"} (네이버 증권)</p></div>`;
}
function pvHead(it) {
    return `<div class="kc-card-label"><div class="kc-card-left"><span class="kc-card-name">${pvEsc(it.name)}${pvBadge(it.pick)}</span>
        <span class="kc-card-mktcap">${it.code}</span></div><span class="kc-card-mktcap">시총 ${pvCap(it.cap)} · ${pvNum(it.close)}원</span></div>`;
}

function pvCard(it, mode) {
    return `<div class="kc-card"><div class="kc-card-label"><div class="kc-card-left"><span class="kc-card-name">${pvEsc(it.name)}${pvBadge(it.pick)}</span>
        <span class="kc-card-mktcap">${it.code}</span></div><span class="kc-card-mktcap">시총 ${pvCap(it.cap)}</span></div>
        <div class="pv-note">${pvEsc(it.narr)}</div>
        <div class="kc-card-price">${pvNum(it.close)}원 · ${mode === "conv" ? "위 선 대비" : "돌파 고점 대비"} ${pvSince(it, mode).replace(/<br>/g, " · ")} · 50일선 ${pvPct(it.gap50, 0)}</div>
        <div class="pv-note">${pvEsc(it.sector)} · ${pvPattern(it, mode)}</div>
        <div class="kc-chart" data-code="${it.code}" data-mode="${mode || ""}"></div></div>`;
}

function pvFinalCard(it) {
    const f = it.final, z = (v => `${pvPct((v / it.close - 1) * 100)}`);
    return `<div class="kc-card pv-final"><div class="kc-card-label"><div class="kc-card-left"><span class="kc-card-name">${f.rank}. ${pvEsc(it.name)}</span>
        <span class="kc-card-mktcap">${it.code} · ${pvEsc(it.sector)}</span></div><span class="kc-card-mktcap">시총 ${pvCap(it.cap)} · ${pvNum(it.close)}원</span></div>
        <div class="kc-chart" data-code="${it.code}" data-mode="final"></div>
        <ul class="pv-why"><li><b>수급</b> ${pvEsc(f.flow)}</li><li><b>내러티브</b> ${pvEsc(f.narr)}</li>
        <li><b>이벤트·기대</b> ${pvEsc(f.event)}</li><li><b>차트</b> ${pvEsc(f.chart)}</li>
        <li><b class="pv-buy">매수 기준 ${pvNum(f.pivot)}</b> (${z(f.pivot)}) · <b style="color:#C0392B">차트 깨짐 ${pvNum(f.stop)}</b> (${z(f.stop)}, 매수 기준 대비 ${pvPct((f.stop / f.pivot - 1) * 100)}) <span class="pv-off">— ${pvEsc(f.stop_note)}</span></li></ul></div>`;
}
function pvRow(it, withSector, mode) {
    return `<tr class="st${pvStage(it, mode)}${it.pick ? " pick" : ""}" data-code="${it.code}">
        ${withSector ? `<td class="nm" style="font-weight:400">${pvEsc(it.sector)}</td>` : ""}
        <td class="nm"><a onclick="pvToggle(this,'${it.code}','${mode || ""}')">${pvEsc(it.name)}</a>${pvBadge(it.pick)}</td>
        <td>${pvCap(it.cap)}</td><td>${pvNum(it.close)}</td>
        <td class="l">${pvPattern(it, mode)}</td><td>${pvLine(it, mode)}</td><td class="since">${pvSince(it, mode)}</td>
        <td class="${pvCls(it.gap50)}">${pvPct(it.gap50, 0)}</td><td>${it.above150 == null ? "-" : it.above150 ? "위" : "아래"}</td>
        ${withSector ? "" : `<td class="l" style="min-width:220px">${pvEsc(it.narr) || '<span class="pv-off">-</span>'}</td>`}</tr>`;
}
// 표 열(12/26 사용자): 매출 YoY 분기·4분기, 27E 영업이익·PER 제거 → '돌파 고점 대비' 추가 (실적은 종목 펼침 오른쪽 설명에만)
const pvHeadRow = (withSector, mode) => `<tr>${withSector ? "<th>섹터</th>" : ""}<th>종목</th><th>시총</th><th>종가</th><th>${mode === "conv" ? "수렴 패턴" : "피벗 패턴"}</th><th>기준선<br>(${mode === "conv" ? "위 추세선" : "박스 고점"})</th>
    <th>${mode === "conv" ? "위 선 대비" : "돌파 고점 대비"}</th><th>50일선</th><th>150일선</th>${withSector ? "" : "<th>내러티브</th>"}</tr>`;

async function pvToggle(a, code, mode) {
    const tr = a.closest("tr"), next = tr.nextElementSibling;
    if (next && next.classList.contains("pv-inline")) { next.remove(); return; }
    const row = document.createElement("tr");
    row.className = "pv-inline";
    row.innerHTML = `<td colspan="${tr.children.length}"><p class="pv-off">차트 불러오는 중...</p></td>`;
    tr.after(row);
    await pvLoad(code);
    row.innerHTML = `<td colspan="${tr.children.length}"><div class="pv-split"><div class="kc-card">${pvHead(PV.byCode[code])}<div class="kc-chart"></div></div>${pvInfo(PV.byCode[code])}</div></td>`;
    pvDraw(row.querySelector(".kc-chart"), PV.byCode[code], mode || undefined);
}

// ── 1~30등(12/26 사용자) ─ 섹터 외국인·기관 수급 + 주가 상승 + 의미 있는 피벗 점수 순, 매일 갱신 · 패턴 깨짐(빨강) 종가 이탈 = 손절
const pvRet = v => v == null ? '<td class="rt">-</td>' : `<td class="rt" style="background:${v > 0 ? `rgba(217,83,79,${Math.min(Math.abs(v) / 12, 1) * 0.45})` : `rgba(59,111,182,${Math.min(Math.abs(v) / 12, 1) * 0.45})`}">${pvPct(v)}</td>`;
const pvEok = v => v == null ? "-" : `<span class="${pvCls(v)}">${v > 0 ? "+" : ""}${Math.round(v).toLocaleString("ko-KR")}</span>`;
function pvMove(r) {
    if (r.prev == null) return '<span class="rk-new">NEW</span>';
    const d = r.prev - r.rank;
    return d > 0 ? `<span class="up">▲${d}</span>` : d < 0 ? `<span class="down">▼${-d}</span>` : '<span class="pv-off">-</span>';
}
const pvParts = p => `피벗 ${p.pivot} · 수익률 ${p.price} · 수급 ${p.flow} · 시총 증가 ${p.capg} · 27E 이익 ${p.op} · 이벤트 ${p.event} · 가점 ${p.bonus} · 감점 ${p.pen}`;
function pvRankHtml() {
    const R = PV.rank; if (!R) return '<section id="pv-tab-rank" hidden><p class="pv-off">순위 데이터 없음</p></section>';
    const days = R.days.map(pvMD), k = R.kospi, W = R.weights;
    const rows = R.top.map(r => ({ ...r, it: PV.byCode[r.code] }));
    const avg = key => { const xs = rows.map(r => r.it.ret[key]).filter(v => v != null); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; };
    const pill = (on, t) => `<span class="rk-pill${on ? " on" : ""}">${t}</span>`;
    const tr = rows.map(({ it, ...r }) => {
        const f = r.flow || {}, near = it.stop_dist > -4;
        return `<tr data-code="${it.code}" class="${near ? "rk-warn" : ""}">
            <td class="rk-no">${r.rank}</td><td>${pvMove(r)}</td>
            <td class="nm rk-nm"><a onclick="pvJump('${it.code}')">${pvEsc(it.name)}</a></td>
            <td class="l rk-sec">${pvEsc(it.sector)}<span class="pv-off"> ${r.sec_rank}/${PV.sectors.length}</span></td>
            <td class="rk-sc" title="${pvEsc(pvParts(r.parts))}"><b>${r.score.toFixed(1)}</b></td>
            <td class="rk-pl">${pill(r.pillars[2], "피벗 " + r.parts.pivot.toFixed(0))}${pill(r.pillars[1], "수익률 " + r.parts.price.toFixed(0))}${pill(r.pillars[0], "수급 " + r.parts.flow.toFixed(0))}<br>
                <span class="rk-sm">시총 ${r.parts.capg.toFixed(0)} · 이익 ${r.parts.op.toFixed(0)} · 이벤트 ${r.parts.event.toFixed(0)}</span></td>
            <td>${pvNum(it.close)}</td>
            ${pvRet(it.ret.d0)}${pvRet(it.ret.d1)}${pvRet(it.ret.d2)}${pvRet(it.ret.d3)}${pvRet(it.ret.w1)}${pvRet(it.ret.m1)}${pvRet(r.ret_in)}
            <td>${pvEok(f.f5)}</td><td>${pvEok(f.f20)}</td><td>${pvEok(f.o5)}</td><td>${pvEok(f.o20)}</td><td>${f.streak ?? "-"}</td>
            <td class="${pvCls(r.capg)}">${pvPct(r.capg, 0)}</td>
            <td>${r.op_turn27 ? '<span class="up">흑자전환</span>' : r.op_g27 == null ? '<span class="pv-off">-</span>' : `<span class="${pvCls(r.op_g27)}">${pvPct(r.op_g27, 0)}</span>`}${r.op_rev != null && Math.abs(r.op_rev) >= 3 ? `<br><span class="rk-sm ${pvCls(r.op_rev)}">컨센 ${pvPct(r.op_rev, 0)}</span>` : ""}</td>
            <td class="l rk-ev">${(r.events || []).map(pvEsc).join("<br>") || '<span class="pv-off">-</span>'}</td>
            <td class="l rk-pat">${pvEsc(it.pattern)}</td>
            <td>${it.buy ? `${pvNum(it.buy)} <span class="pv-off">${pvPct(it.buy_dist)}</span>` : "-"}</td>
            <td class="rk-stop">${pvNum(it.stop)} <b>${pvPct(it.stop_dist)}</b></td></tr>`;
    }).join("");
    const kr = v => `<td class="rt">${pvPct(v)}</td>`;
    const dropped = (R.dropped || []).map(x => `<li><b>${pvEsc(x.name)}</b> ${x.prev}위 → ${x.rank ? x.rank + "위" : "대상 밖"} <span class="pv-off">(${x.why || "-"}, 오늘 ${pvPct(x.ret_d0)})</span></li>`).join("");
    const cards = rows.map(({ it, ...r }) => `<div class="kc-card" id="rk-${it.code}"><div class="kc-card-label"><div class="kc-card-left"><span class="kc-card-name">${r.rank}. ${pvEsc(it.name)} ${pvMove(r)}</span>
        <span class="kc-card-mktcap">${it.code} · ${pvEsc(it.sector)}</span></div><span class="kc-card-mktcap">점수 ${r.score.toFixed(1)} · 시총 ${pvCap(it.cap)}</span></div>
        <div class="kc-card-price">${pvNum(it.close)}원 · 오늘 <span class="${pvCls(it.ret.d0)}">${pvPct(it.ret.d0)}</span> · 1M <span class="${pvCls(it.ret.m1)}">${pvPct(it.ret.m1)}</span> · <span class="pv-buy">${pvEsc(it.pattern)}</span></div>
        <div class="pv-note">외국인 20일 ${pvEok((r.flow || {}).f20)}억 · 기관 20일 ${pvEok((r.flow || {}).o20)}억 · <b style="color:#C0392B">깨짐 ${pvNum(it.stop)} (${pvPct(it.stop_dist)})</b> ${pvEsc(it.stop_note)}</div>
        <div class="kc-chart" data-code="${it.code}" data-mode="rank"></div></div>`).join("");
    return `<section id="pv-tab-rank" hidden>
        <h3 class="pv-h">1~${R.top_n}등 <span class="pv-off">${PV.asof} 종가 · 매일 15:40 갱신 · 피벗 > 수익률 > 수급 > 섹터 안 시총 증가율 > 27E 영업이익 YoY > 이벤트</span></h3>
        ${pvRegime(R.regime)}
        <div class="pv-sub">점수 = 피벗 ${W.pivot}(기준선 0~+5% 위 최고·−5~0% 임박·+5~15% 절반 + 깨짐 가격이 가까울수록) + 수익률 ${W.price}(1년 고점 근접 + 1개월 수익률) + 수급 ${W.flow}(외국인 20일 순매수 ÷ 시총)
        + 섹터 안 시총 증가율 ${W.capg}(60거래일, 같은 섹터 안 순위) + 27E 영업이익 YoY ${W.op}(흑자전환 만점) + 이벤트 ${W.ev_stock + W.ev_sector + W.ev_rev}(30일 안 실적·IR ${W.ev_stock}·주총 ${W.ev_stock / 2}, 섹터 행사 ${W.ev_sector}, 컨센 8주 +3%↑ ${W.ev_rev}).
        12/27 백테스트(2025-04~2026-12)로 각 항목 계산을 두 해 모두 통한 쪽으로 바꿈 — '기록' 탭. 점수에 마우스를 올리면 항목별 점수.
        <b style="color:#C0392B">깨짐</b> = 패턴이 깨지는 가격(종가 이탈 시 손절, 기준선 −12% 넘지 않게). 노란 줄 = 깨짐까지 4% 안. 외국인·기관 단위 억원. 백테스트로 검증하지 않은 관찰용 점수.</div>
        <div class="pv-wrap rk-wrap"><table class="pv-table rk-table"><thead><tr>
            <th>순위</th><th>변화</th><th>종목</th><th>섹터<br><span class="pv-off">수급순위</span></th><th>점수</th><th>피벗 · 수익률 · 수급</th><th>종가</th>
            <th>D<br><span class="pv-off">${days[5] || ""}</span></th><th>D-1<br><span class="pv-off">${days[4] || ""}</span></th><th>D-2<br><span class="pv-off">${days[3] || ""}</span></th><th>D-3<br><span class="pv-off">${days[2] || ""}</span></th>
            <th>1W</th><th>1M</th><th>편입 후</th><th>외국인<br>5일</th><th>외국인<br>20일</th><th>기관<br>5일</th><th>기관<br>20일</th><th>연속<br>순매수</th><th>시총<br>60일</th><th>27E 영업<br>이익 YoY</th><th>이벤트<br><span class="pv-off">30일 안</span></th>
            <th>피벗 패턴</th><th>기준선<br><span class="pv-off">대비</span></th><th>깨짐 가격<br><span class="pv-off">거리</span></th></tr></thead>
            <tbody>${tr}
            <tr class="rk-sum"><td colspan="7" class="l"><b>${R.top_n}종목 평균</b></td>${pvRet(avg("d0"))}${pvRet(avg("d1"))}${pvRet(avg("d2"))}${pvRet(avg("d3"))}${pvRet(avg("w1"))}${pvRet(avg("m1"))}<td colspan="12"></td></tr>
            <tr class="rk-sum"><td colspan="7" class="l"><b>코스피</b></td>${kr(k.d0)}${kr(k.d1)}${kr(k.d2)}${kr(k.d3)}${kr(k.w1)}${kr(k.m1)}<td colspan="12"></td></tr>
            </tbody></table></div>
        ${dropped ? `<div class="pv-fold rk-drop"><b>어제 ${R.top_n}위 안 → 오늘 빠진 종목</b><ul>${dropped}</ul></div>` : ""}
        <div class="kc-grid pv-cards">${cards}</div></section>`;
}
function pvJump(code) { const el = document.getElementById("rk-" + code); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }

// ── 기록(12/26 사용자) ─ 1~30등이 실제로 어떻게 되는지: 순위별 성적표·가상 포트폴리오·1등 기록·편입·편출 (data/pivot_record.json)
// 원칙: 순위가 높을수록 오를 확률이 높아야 한다 → 성적표가 그 순서인지 확인, 어긋나면 배점 수정 (연구 메모: stock_price/27년후보_순위연구.md)
// 코스피 50일선 국면(12/27): 위 = 순위가 통함(높을수록 더 오름), 아래 = 거꾸로였음 → 신규 매수 보류
const pvRegime = g => !g || g.up == null ? "" : g.up
    ? `<div class="rg rg-up"><b>코스피 50일선 위</b> (${pvNum(g.kospi)} / 50일선 ${pvNum(g.ma50)}, ${pvPct(g.gap)}) — 순위 사용 구간: 2025-04~2026-12 이 국면에서 1등 20일 뒤 상승 56%·1~5등이 31~150등보다 나음. 신규 매수 가능.</div>`
    : `<div class="rg rg-dn"><b>코스피 50일선 아래</b> (${pvNum(g.kospi)} / 50일선 ${pvNum(g.ma50)}, ${pvPct(g.gap)}) — <b>신규 매수 보류</b>: 이 국면에서는 상위 순위가 오히려 가장 약했음(1~5등 20일 뒤 초과 −4%p). 보유 종목은 깨짐 가격·고점 대비 −20%만 관리.</div>`;
let PVR = null;
async function pvRecord() {
    const box = document.getElementById("pv-tab-record");
    if (PVR) return;
    PVR = await (await fetch("data/pivot_record.json?t=" + Date.now())).json();
    const R = PVR, H = R.horizons;
    const cell = v => v == null ? '<td class="pv-off">-</td>' : `<td class="${pvCls(v)}">${pvPct(v)}</td>`;
    const upc = v => v == null ? '<td class="pv-off">-</td>' : `<td style="background:rgba(${v >= 50 ? "217,83,79" : "59,111,182"},${Math.min(Math.abs(v - 50) / 30, 1) * 0.4})"><b>${v}%</b></td>`;
    const scT = rows => rows.map(s => `<tr${s.a === 1 && s.b === 1 ? ' class="rc-first"' : ""}><td class="nm">${s.bucket}</td>${H.map(h => { const x = s.h[h];
        return x ? `${upc(x.up)}${cell(x.avg)}${cell(x.ex)}<td class="pv-off">${x.n}</td>` : '<td colspan="4" class="pv-off">-</td>'; }).join("")}</tr>`).join("");
    const scHead = `<thead><tr><th rowspan="2">순위</th>${H.map(h => `<th colspan="4">${h}일 뒤</th>`).join("")}</tr>
            <tr>${H.map(() => "<th>상승 확률</th><th>평균</th><th>코스피 대비</th><th>건수</th>").join("")}</tr></thead>`;
    const A = R.acct, why = {};
    (A.trades || []).forEach(t => why[t.why] = (why[t.why] || 0) + 1);
    const hold = (A.holding || []).map(x => `<tr><td class="nm">${pvEsc(x.name)}</td><td>${pvMD(x.in)}</td><td>${pvNum(x.entry)}</td><td>${pvNum(x.close)}</td>${cell(x.ret)}${cell(x.peak_dd)}<td>${pvNum(x.stop)}</td><td>${x.days}일</td></tr>`).join("");
    const trs = (A.trades || []).slice(0, 80).map(t => `<tr><td>${pvMD(t.in)}</td><td>${pvMD(t.out)}</td><td class="nm">${pvEsc(t.name)}</td><td>${pvNum(t.entry)}</td><td>${pvNum(t.exit)}</td>${cell(t.ret)}<td>${t.days}일</td><td class="l">${pvEsc(t.why)}</td></tr>`).join("");
    const acctHtml = `<h3 class="pv-h">가상 운용 계좌 <span class="pv-off">${R.from} 시작 · 규칙대로 자동 기록</span></h3>
        <div class="pv-rule"><b>규칙</b> 코스피 50일선 위에서만 신규 매수 · 그날 상위 ${A.rule.entry_top}등 중 빈 자리만큼 다음 날 시가 매수(최대 ${A.rule.n}종목, 동일 금액) ·
            오르는 동안 보유 · <b>매도</b> = 종가가 편입 때 깨짐 가격 아래 / 보유 중 최고 종가 대비 −${A.rule.trail * 100}% / 보유 ${A.rule.lag_days}일↑ 그리고 ${A.rule.lag_days}일 수익률이 그날 상위 30 평균보다 낮음(뒤처짐) → 다음 날 시가 · 비용 ${A.rule.cost * 100}%<br>
            <b>결과</b> 누적 <span class="${pvCls(A.total)}"><b>${pvPct(A.total)}</b></span> vs 코스피 ${pvPct(A.kospi_total)} · 최대 낙폭 ${pvPct(A.mdd)} · 매매 ${A.n_trades}건 · 이긴 비율 ${A.win}% · 건당 평균 ${pvPct(A.avg)} · 지금 현금 ${A.cash}%
            <span class="pv-off">· 매도 이유 ${Object.entries(why).map(([k, v]) => `${k} ${v}`).join(" · ")}</span></div>
        <div class="kc-card"><div class="kc-chart" id="rc-acct" style="height:280px"></div></div>
        <div class="pv-nowh">지금 보유</div>
        ${hold ? `<div class="pv-wrap"><table class="pv-table rc-table"><thead><tr><th>종목</th><th>매수일</th><th>매수가</th><th>종가</th><th>수익률</th><th>고점 대비</th><th>깨짐 가격</th><th>보유</th></tr></thead><tbody>${hold}</tbody></table></div>` : '<p class="pv-off">보유 없음 (전부 현금)</p>'}
        <div class="pv-nowh">매매 기록</div>
        <div class="pv-wrap"><table class="pv-table rc-table"><thead><tr><th>매수</th><th>매도</th><th>종목</th><th>매수가</th><th>매도가</th><th>수익률</th><th>보유</th><th>매도 이유</th></tr></thead><tbody>${trs}</tbody></table></div>`;
    const mono = H.map(h => { const m = R.mono[h]; return m ? `${h}일 ${m.up ? '<b class="pv-hold">✔ 순서 맞음</b>' : '<b class="down">✘ 순서 어긋남</b>'}` : `${h}일 -`; }).join(" · ");
    const ic = Object.entries(R.ic).map(([h, v]) => `${h}일 ${v.mean > 0 ? "+" : ""}${v.mean} (맞은 날 ${v.pos}%, ${v.days}일)`).join(" · ");
    const firsts = R.firsts.slice(0, 40).map(f => `<tr><td>${pvMD(f.d)}</td><td class="nm">${pvEsc(f.name)}</td><td>${f.score}</td><td>${pvNum(f.close)}</td>${cell(f.r1)}${cell(f.r5)}${cell(f.r20)}</tr>`).join("");
    const daily = R.daily.slice(0, 60).map(x => `<tr><td>${pvMD(x.d)}</td><td class="nm">${pvEsc(x.first)}</td>${cell(x.r1)}${cell(x.r5)}${cell(x.r30)}${cell(x.rk)}
        <td>${x.n_in ?? "-"}</td><td>${x.n_out ?? "-"}</td><td>${x.turn == null ? "-" : x.turn + "%"}</td>
        <td class="l rc-names">${(x.ins || []).map(pvEsc).join(", ")}</td><td class="l rc-names">${(x.outs || []).map(pvEsc).join(", ")}</td></tr>`).join("");
    const log = R.log.slice(0, 200).map(x => `<tr class="${x.type === "편입" ? "rc-in" : "rc-out"}"><td>${pvMD(x.d)}</td><td><b>${x.type}</b></td><td class="nm">${pvEsc(x.name)}</td>
        <td>${x.prev_rank ?? "-"} → ${x.rank ?? "150밖"}</td><td>${pvNum(x.close)}</td>
        <td class="l">${x.type === "편출" ? pvEsc(x.why) : `점수 ${x.score}`}</td><td>${x.in_d ? pvMD(x.in_d) : ""}</td>${x.type === "편출" ? cell(x.ret_stay) : "<td></td>"}</tr>`).join("");
    box.innerHTML = `
        <h3 class="pv-h">기록 <span class="pv-off">${R.from} ~ ${R.to} · ${R.n_days}거래일 · 갱신 ${R.generated_at}</span></h3>
        <div class="pv-rule"><b>원칙</b> 순위가 높을수록 오를 확률이 높아야 한다 → 아래 성적표가 위에서 아래로 상승 확률이 줄어드는지 매일 확인, 어긋나면 배점을 고친다.<br>
            <b>순위 순서(전체 기간)</b> (상승 확률이 1~5 ≥ 6~10 ≥ 11~20 ≥ 21~30 ≥ 31~150인가) ${mono}<br>
            <b>순위상관</b> 날마다 순위와 이후 수익률의 순위상관 평균(+면 높은 순위가 더 오름) ${ic || "-"}<br>
            <span class="pv-off">12/26 이전 기록은 같은 방식으로 다시 계산한 값(이벤트 일정은 11/10 이후만 있음). 비용·체결 미반영, 표본이 짧아 날마다 크게 바뀔 수 있음.</span></div>
        ${pvRegime(PV.rank && PV.rank.regime)}
        <h3 class="pv-h">순위별 성적표 — 코스피 50일선 위 <span class="pv-off">${R.regime_days.up}일 · 순위를 쓰는 구간 · 그날 종가 → 이후 N거래일</span></h3>
        <div class="pv-wrap"><table class="pv-table rc-table">${scHead}<tbody>${scT(R.scorecard_up)}</tbody></table></div>
        <h3 class="pv-h">순위별 성적표 — 코스피 50일선 아래 <span class="pv-off">${R.regime_days.down}일 · 상위가 오히려 약했던 구간</span></h3>
        <div class="pv-wrap"><table class="pv-table rc-table">${scHead}<tbody>${scT(R.scorecard_dn)}</tbody></table></div>
        <details class="pv-fold"><summary>전체 기간 성적표</summary><div class="pv-wrap"><table class="pv-table rc-table">${scHead}<tbody>${scT(R.scorecard)}</tbody></table></div></details>
        ${acctHtml}
        <h3 class="pv-h">가상 포트폴리오 누적 <span class="pv-off">매일 종가에 그날 상위 5·10·30 동일 비중 → 다음 날 종가 (매일 교체, 비용 미반영)</span></h3>
        <div class="kc-card"><div class="kc-chart" id="rc-curve" style="height:300px"></div></div>
        <h3 class="pv-h">날짜별 요약 <span class="pv-off">수익률 = 전날 순위로 담았을 때 그날 수익률</span></h3>
        <div class="pv-wrap"><table class="pv-table rc-table"><thead><tr><th>날짜</th><th>그날 1등</th><th>1등</th><th>1~5등</th><th>1~30등</th><th>코스피</th><th>편입</th><th>편출</th><th>교체율</th><th>편입 종목</th><th>편출 종목</th></tr></thead><tbody>${daily}</tbody></table></div>
        <h3 class="pv-h">1등 기록 <span class="pv-off">그날 1등의 이후 수익률</span></h3>
        <div class="pv-wrap"><table class="pv-table rc-table"><thead><tr><th>날짜</th><th>1등</th><th>점수</th><th>종가</th><th>1일 뒤</th><th>5일 뒤</th><th>20일 뒤</th></tr></thead><tbody>${firsts}</tbody></table></div>
        <h3 class="pv-h">편입·편출 기록 <span class="pv-off">상위 ${R.top_n} 기준 · 편출 이유 = 깨짐 가격 이탈 / 패턴 없음 / 점수 하락 / 150위 밖</span></h3>
        <div class="pv-wrap"><table class="pv-table rc-table"><thead><tr><th>날짜</th><th>구분</th><th>종목</th><th>순위</th><th>종가</th><th>이유</th><th>편입일</th><th>머문 기간 수익률</th></tr></thead><tbody>${log}</tbody></table></div>`;
    const cv = R.curve, ch = echarts.init(document.getElementById("rc-curve"));
    const ln = (name, key, color, w) => ({ name, type: "line", data: cv[key], symbol: "none", lineStyle: { width: w, color }, itemStyle: { color } });
    ch.setOption({ animation: false, tooltip: { trigger: "axis", valueFormatter: v => v == null ? "-" : (v - 100).toFixed(1) + "%" }, legend: { top: 0, textStyle: { fontSize: 11 } },
        grid: { left: 44, right: 12, top: 30, bottom: 26 }, xAxis: { type: "category", data: cv.d.map(pvMD), axisLabel: { fontSize: 9 } },
        yAxis: { scale: true, axisLabel: { fontSize: 9, formatter: v => (v - 100).toFixed(0) + "%" } },
        series: [ln("상위 5", "top5", "#C0392B", 2), ln("상위 10", "top10", "#F08C00", 1.5), ln("상위 30", "top30", "#1E8449", 1.5), ln("코스피", "kospi", "#888", 1.5)] });
    const ac = echarts.init(document.getElementById("rc-acct"));
    ac.setOption({ animation: false, tooltip: { trigger: "axis", valueFormatter: v => v == null ? "-" : (v - 100).toFixed(1) + "%" }, legend: { top: 0, textStyle: { fontSize: 11 } },
        grid: { left: 44, right: 12, top: 30, bottom: 26 }, xAxis: { type: "category", data: A.d.map(pvMD), axisLabel: { fontSize: 9 } },
        yAxis: { scale: true, axisLabel: { fontSize: 9, formatter: v => (v - 100).toFixed(0) + "%" } },
        series: [ln.call(null, "가상 계좌", "eq", "#C0392B", 2), { name: "코스피", type: "line", data: A.kospi, symbol: "none", lineStyle: { width: 1.5, color: "#888" }, itemStyle: { color: "#888" } }].map((x, i) => i === 0 ? { ...x, data: A.eq } : x) });
    window.addEventListener("resize", () => { ch.resize(); ac.resize(); });
}

async function pvInit() {
    PV = await (await fetch("data/pivot.json?t=" + Date.now())).json();
    PV.byCode = Object.fromEntries(PV.items.map(it => [it.code, it]));
    const r = PV.rule;
    document.getElementById("pv-rule").innerHTML = `<b>기준</b> ${PV.asof} 종가 · 갱신 ${PV.generated_at} · 시총 ${pvNum(r.min_cap)}억 이상<br>
        <b>섹터</b> 테마 ${PV.sectors.slice(0, 6).map(s => `${s.key} = ${s.desc}`).join(" · ")} + sector_info 대분류 전체(총 ${PV.sectors.length}개 섹터, ${PV.items.length}종목) · 섹터당 1종목 운용<br>
        <b>베이스 돌파</b> 돌파일 직전 연속 봉 구간에서 (최고가 − 최저가) ÷ 최고가 ≤ ${r.base_width}%, 최소 ${r.base_min}봉(만족하는 가장 긴 구간, 최대 ${r.base_max}봉) → 종가가 구간 최고가를 넘고 거래량 50일 평균 2배↑·전일 대비 상승, 최근 ${r.lookback}거래일 안. 차트의 보라 음영 = 박스, 점선 = 기준선(박스 최고가)<br>
        <b>바닥 베이스 돌파</b> 박스 저점이 1년 최저가의 1.15배 이내이고 1년 고점이 박스 고점의 1.25배 이상 · <b>바닥 장대양봉</b> 시가 대비 +6%↑·고가 근처 마감·거래량 3배↑·1년 최저 종가의 1.3배 이내 (빨간 점선)<br>
        <b>수렴 패턴</b> 하락 쐐기(두 선 모두 하락, 위 선이 더 가파름)·상승 삼각(위 평평·아래 상승)·대칭 삼각(위 하락·아래 상승), 각 선 접점 2개↑, 처음 폭이 가격의 8% 이상이고 지금 폭이 처음의 60% 이하. <b>임박</b> = 진행 중·꼭짓점까지 60~105%·거래량 감소(끝 1/3 &lt; 처음 1/3의 0.9배)·종가가 위 선 6% 안, <b>돌파</b> = 최근 5거래일 안 위 선 위 마감·거래량 1.5배↑·지금도 유지. 주황 실선·점선 = 추세선. 2023~2026 전체 돌파의 20일 뒤 상승 44~47%(초벌, 시장 대비 미차감)<br>
        <b>돌파 고점 대비</b> 지금 종가 ÷ 돌파 기준선 − 1. <span class="pv-buy">0~+${r.buy_zone}%</span> = 매수 고려 구간(사용자 기준) · <b>박스 돌파 임박</b> 오늘까지 포함한 박스(최소 ${r.base_min}봉·폭 ${r.base_width}% 이내, 가장 긴 구간)를 아직 안 뚫었고 종가가 박스 고점의 −${r.near_pct}% 이내 + 50일선 위 (주황 음영·점선)<br>
        <b>선정</b> 1순위·대안 = Claude 의견(12/26). 매출 YoY = 최근 분기·최근 4분기 합(연결 우선), ${PV.y1}E 영업이익·PER = 컨센서스. 백테스트로 검증하지 않은 관찰용이며 매수 추천이 아닙니다.`;
    // 12/26 사용자: '베이스 돌파'·'패턴 차트' 두 탭, 둘 다 차트(돌파 + 임박), 섹터 목록은 접어 두고 누르면 펼침
    document.getElementById("pv-jump").innerHTML = `<button class="pv-tab on" data-tab="final">최종 후보 6</button><button class="pv-tab" data-tab="base">베이스 돌파</button><button class="pv-tab" data-tab="conv">패턴 차트 (쐐기·삼각·깃발)</button><button class="pv-tab" data-tab="rank">1~30등</button><button class="pv-tab" data-tab="record">기록</button>`
        + `<label class="pv-filter"><input type="checkbox" id="pv-only"> 목록에서 매수 고려·임박만 보기</label>`;
    const grid = (xs, mode) => xs.length ? `<div class="kc-grid pv-cards">${xs.map(it => pvCard(it, mode)).join("")}</div>` : '<p class="pv-off">없음</p>';
    const head = (t, n, d) => `<h3 class="pv-h">${t} <span class="pv-off">${n}종목</span></h3>${d ? `<div class="pv-sub">${d}</div>` : ""}`;
    // 베이스 돌파 탭
    const z0 = PV.items.filter(it => pvStage(it, "base") === 0).sort((a, b) => a.base.since - b.base.since);
    const z1 = PV.items.filter(it => it.near).sort((a, b) => b.near.gap - a.near.gap);
    const secs = PV.sectors.map((s, i) => {
        const items = PV.items.filter(it => it.sector === s.key);
        const cnt = st => items.filter(it => pvStage(it, "base") === st).length;
        const cards = items.filter(it => it.pick);
        return `<details class="pv-sec pv-fold" id="pv-${i}"><summary><b>${pvEsc(s.key)}</b> <span class="pv-off">· ${pvEsc(s.desc)} · ${items.length}종목 · 매수 고려 ${cnt(0)} · 임박 ${cnt(1)} · 기타 패턴 ${cnt(2)}</span></summary>
            ${cards.length ? `<div class="pv-sub">선정 종목</div>${grid(cards, "base")}` : ""}
            <div class="pv-wrap"><table class="pv-table"><thead>${pvHeadRow(false, "base")}</thead>
            <tbody>${items.map(it => pvRow(it, false, "base")).join("")}</tbody></table></div></details>`;
    }).join("");
    const fin = PV.items.filter(it => it.final).sort((a, b) => a.final.rank - b.final.rank);
    const finalHtml = `<section id="pv-tab-final">
        <h3 class="pv-h">최종 후보 6 <span class="pv-off">${PV.asof} 종가 기준 · 같은 섹터 안 수급(외국인+기관 순매수) 상위 + 내러티브 + 차트 완성 직전 + 이벤트·기대</span></h3>
        <div class="pv-sub">초록 실선 = 매수 기준(박스 고점 — 거래량 동반 돌파 확인 후), 빨강 실선 = 차트 깨짐(종가로 이탈하면 매도). Claude 선정이며 판단은 사용자.</div>
        <div class="kc-grid pv-cards">${fin.map(pvFinalCard).join("")}</div>
        <p class="pv-off" style="font-size:0.76rem">${pvEsc(PV.rule.final_note || "")}</p></section>`;
    const baseHtml = `<section id="pv-tab-base" hidden>
        ${head(`매수 고려 — 박스 돌파 후 기준선 위 0~+${r.buy_zone}%`, z0.length, "기준선에 가까운 순 · 보라 음영 = 돌파한 박스, 점선 = 기준선")}${grid(z0, "base")}
        ${head(`박스 돌파 임박 — 박스 고점 −${r.near_pct}% 이내`, z1.length, "고점에 가까운 순 · 주황 음영 = 아직 안 뚫은 박스")}${grid(z1, "base")}
        <h3 class="pv-h">섹터별 종목 목록 <span class="pv-off">${PV.sectors.length}개 섹터 · 섹터를 누르면 펼쳐짐</span></h3>
        <div class="pv-jump">${PV.sectors.map((s, i) => `<a href="#pv-${i}" onclick="document.getElementById('pv-${i}').open=true">${pvEsc(s.key)}</a>`).join("")}</div>
        ${secs}</section>`;
    // 패턴 차트 탭
    const convs = PV.items.filter(it => it.conv);
    const cb = convs.filter(it => it.conv.state === "돌파").sort((a, b) => a.close / a.conv.level - b.close / b.conv.level);
    const ci = convs.filter(it => it.conv.state !== "돌파").sort((a, b) => a.conv.dist - b.conv.dist);
    const flags = PV.items.filter(it => it.flag).sort((a, b) => (a.flag.state === "돌파" ? 0 : 1) - (b.flag.state === "돌파" ? 0 : 1) || a.flag.dist - b.flag.dist);
    const convHtml = `<section id="pv-tab-conv" hidden>
        ${head("수렴 패턴 돌파 — 최근 5거래일 안 위 추세선 돌파·유지", cb.length, "위 선에 가까운 순 · 주황 실선 = 위 추세선, 점선 = 아래 추세선, 세로 점선 = 돌파일")}${grid(cb, "conv")}
        ${head("수렴 패턴 임박 — 꼭짓점 60~105% 진행·거래량 감소·위 선 6% 안", ci.length, "위 선에 가까운 순")}${grid(ci, "conv")}
        ${head("상승 깃발 — 깃대 +20%↑ 뒤 평행 하락 두 선·거래량 감소·되돌림 50% 안 (돌파 먼저)", flags.length, "파랑 실선 = 깃발 두 선, 가는 선 = 깃대 · D:/차트분석/플래그패턴 기준")}${grid(flags, "conv")}
        <h3 class="pv-h">전체 목록 <span class="pv-off">${convs.length}종목</span></h3>
        <div class="pv-wrap"><table class="pv-table pv-mini"><thead>${pvHeadRow(true, "conv")}</thead><tbody>${[...cb, ...ci].map(it => pvRow(it, true, "conv")).join("")}</tbody></table></div></section>`;
    document.getElementById("pv-body").innerHTML = finalHtml + baseHtml + convHtml + pvRankHtml() + '<section id="pv-tab-record" hidden><p class="pv-off">불러오는 중...</p></section>';
    document.querySelectorAll(".pv-tab").forEach(btn => btn.onclick = () => {
        document.querySelectorAll(".pv-tab").forEach(x => x.classList.toggle("on", x === btn));
        document.getElementById("pv-tab-final").hidden = btn.dataset.tab !== "final";
        document.getElementById("pv-tab-base").hidden = btn.dataset.tab !== "base";
        document.getElementById("pv-tab-conv").hidden = btn.dataset.tab !== "conv";
        document.getElementById("pv-tab-rank").hidden = btn.dataset.tab !== "rank";
        document.getElementById("pv-tab-record").hidden = btn.dataset.tab !== "record";
        if (btn.dataset.tab === "record") pvRecord().catch(e => { document.getElementById("pv-tab-record").innerHTML = `<p class="placeholder">기록 불러오기 실패: ${pvEsc(e.message)}</p>`; });
        history.replaceState(null, "", "#" + btn.dataset.tab);
    });
    const t0 = location.hash.slice(1);                    // 주소 #rank 로 바로 열기
    if (t0) { const b0 = document.querySelector(`.pv-tab[data-tab="${t0}"]`); if (b0) b0.click(); }
    document.getElementById("pv-only").addEventListener("change", e => document.body.classList.toggle("pv-only", e.target.checked));
    const obs = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting && !e.target.dataset.done) { e.target.dataset.done = "1"; pvShow(e.target, e.target.dataset.code, e.target.dataset.mode || undefined); }
    }), { rootMargin: "300px" });
    document.querySelectorAll(".pv-cards .kc-chart").forEach(el => obs.observe(el));
}

const pvTop = document.getElementById("scroll-top-btn");
window.addEventListener("scroll", () => pvTop.classList.toggle("visible", window.scrollY > 600));
pvTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
pvInit().catch(e => { document.getElementById("pv-body").innerHTML = `<p class="placeholder">불러오기 실패: ${pvEsc(e.message)}</p>`; });
