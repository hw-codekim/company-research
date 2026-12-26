// 27년 후보(pivot.html, 2026-12-26): data/pivot.json — 섹터별 표 + 선정 종목 차트 카드 + 종목명 누르면 차트(베이스 박스·돌파일·기준선)
const pvEsc = s => String(s ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
const pvPct = (v, d = 1) => v == null ? "-" : (v > 0 ? "+" : "") + v.toFixed(d) + "%";
const pvCls = v => v > 0 ? "up" : v < 0 ? "down" : "";
const pvNum = v => v == null ? "-" : Math.round(v).toLocaleString("ko-KR");
const pvCap = v => v >= 10000 ? (v / 10000).toFixed(1) + "조" : pvNum(v) + "억";
const pvMD = s => s ? s.slice(5).replace("-", "/") : "";
let PV = {};

function pvDraw(el, it) {
    const c = it.chart, chart = echarts.init(el);
    const k = c.d.map((_, i) => [c.o[i], c.c[i], c.l[i], c.h[i]]);
    const vol = c.v.map((v, i) => ({ value: v, itemStyle: { color: c.c[i] >= c.o[i] ? "#E8A39C" : "#9DB5D9" } }));
    const idx = dd => c.dd.indexOf(dd);
    const b = it.base, areas = [], lines = [];
    if (b) {
        const s = Math.max(0, idx(b.start)), e = idx(b.end), t = idx(b.date);
        if (e >= 0) areas.push([{ xAxis: c.d[s === -1 ? 0 : s], yAxis: b.low, itemStyle: { color: "rgba(123,79,182,0.08)" } }, { xAxis: c.d[e], yAxis: b.high }]);
        if (t >= 0) lines.push({ xAxis: c.d[t], lineStyle: { color: "#7B4FB6", type: "dashed", width: 1 }, label: { show: false } });
        lines.push({ yAxis: b.high, lineStyle: { color: "#7B4FB6", type: "dotted", width: 1 }, label: { show: true, position: "insideEndTop", fontSize: 9, color: "#7B4FB6", formatter: "기준 " + pvNum(b.high) } });
    }
    const cv = it.conv;                                   // 수렴 패턴 추세선(12/26)
    if (cv && idx(cv.start) >= 0) {
        const si = idx(cv.start), L = cv.lines, ei = Math.min(si + L.x_end, c.d.length - 1);
        const at = (y0, y1) => y0 + (y1 - y0) / L.x_end * (ei - si);
        const st = { color: "#F08C00", width: 2 };
        lines.push([{ coord: [c.d[si], L.u0], lineStyle: st, label: { show: false } }, { coord: [c.d[ei], at(L.u0, L.u1)] }]);
        lines.push([{ coord: [c.d[si], L.l0], lineStyle: { ...st, type: "dashed" }, label: { show: false } }, { coord: [c.d[ei], at(L.l0, L.l1)] }]);
        if (cv.date && idx(cv.date) >= 0) lines.push({ xAxis: c.d[idx(cv.date)], lineStyle: { color: "#F08C00", type: "dashed", width: 1 }, label: { show: false } });
    }
    const nb = it.near;                                   // 돌파 임박 박스(12/26)
    if (nb && idx(nb.start) >= 0) {
        areas.push([{ xAxis: c.d[idx(nb.start)], yAxis: nb.low, itemStyle: { color: "rgba(240,140,0,0.10)" } }, { xAxis: c.d[c.d.length - 1], yAxis: nb.high }]);
        lines.push({ yAxis: nb.high, lineStyle: { color: "#C77700", type: "dotted", width: 1 }, label: { show: true, position: "insideStartTop", fontSize: 9, color: "#C77700", formatter: "박스 고점 " + pvNum(nb.high) } });
    }
    if (it.candle && idx(it.candle.date) >= 0)
        lines.push({ xAxis: c.d[idx(it.candle.date)], lineStyle: { color: "#C0392B", type: "dashed", width: 1 }, label: { show: false } });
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

function pvPattern(it) {
    const out = [];
    if (it.base) {
        const b = it.base;
        out.push(`<span class="pv-pat${b.type.startsWith("바닥") ? " bot" : ""}">${b.type} ${pvMD(b.date)}</span>
            <span class="pv-off">(박스 ${b.bars}봉 ${b.width}%, 거래량 ${b.vol}배)</span>`);
    }
    if (it.candle) out.push(`<span class="pv-pat bot">바닥 장대양봉 ${pvMD(it.candle.date)}</span> <span class="pv-off">(+${it.candle.body}%, ${it.candle.vol}배)</span>`);
    if (it.near) { const nb = it.near;
        out.push(`<span class="pv-near">박스 돌파 임박${nb.bottom ? "(바닥)" : ""}</span> <span class="pv-off">(박스 ${nb.bars}봉 ${nb.width}%, 최근 10봉 폭 ${nb.tight}%, 거래량 ${nb.vdry ?? "-"}배)</span>`); }
    if (it.conv) out.push(pvConv(it.conv));
    return out.join("<br>") || '<span class="pv-off">-</span>';
}
function pvConv(v) {
    const tag = v.state === "돌파" ? `돌파 ${pvMD(v.date)}` : `임박 (위 선까지 +${v.dist}%)`;
    return `<span class="pv-conv">${v.kind} ${tag}</span> <span class="pv-off">(${v.bars}봉, 수렴 ${v.prog}%, 거래량 ${v.vdec}배${v.vol ? `, 돌파일 ${v.vol}배` : ""})</span>`;
}
function pvState(it) {
    if (it.base) return `${pvNum(it.base.high)} <span class="${it.base.hold ? "pv-hold" : "pv-fail"}">${it.base.hold ? "유지" : "되밀림"} ${pvPct(it.base.since)}</span>`;
    if (it.candle) return `저가 ${pvNum(it.candle.low)} <span class="${it.candle.hold ? "pv-hold" : "pv-fail"}">${it.candle.hold ? "유지" : "이탈"}</span>`;
    if (it.conv) return it.conv.state === "돌파" ? `위 선 ${pvNum(it.conv.level)} <span class="pv-hold">유지</span>` : `위 선 ${pvNum(it.conv.upper_now)}`;
    return "-";
}
// 돌파 고점 대비(12/26): 돌파 유지 0~+5% = 사용자 매수 고려 구간(초록) · 임박 = 박스 고점/위 선까지(주황)
const pvStage = it => it.stage === 0 ? 0 : (it.near || (it.conv && it.conv.state !== "돌파")) ? 1 : it.stage;
const pvLine = it => [it.base ? pvNum(it.base.high) : "", it.near ? `<span class="pv-near">${pvNum(it.near.high)}</span>` : "",
    it.conv ? `<span class="pv-conv">위 선 ${pvNum(it.conv.state === "돌파" ? it.conv.level : it.conv.upper_now)}</span>` : "",
    !it.base && !it.near && !it.conv && it.candle ? "저가 " + pvNum(it.candle.low) : ""].filter(Boolean).join("<br>") || "-";
function pvSince(it) {
    const out = [], z = PV.rule.buy_zone;
    if (it.base) { const v = it.base.since, buy = it.base.hold && v <= z;
        out.push(`<span class="${buy ? "pv-buy" : it.base.hold ? "pv-over" : "pv-fail"}">${pvPct(v)}</span>${buy ? ' <span class="pv-tag buy">매수 고려</span>' : it.base.hold ? "" : ' <span class="pv-off">되밀림</span>'}`); }
    if (it.near) out.push(`<span class="pv-near">${pvPct(it.near.gap)}</span> <span class="pv-tag near">임박</span>`);
    if (it.conv) { const v = it.conv;
        if (v.state === "돌파") { const g = (it.close / v.level - 1) * 100, buy = g >= 0 && g <= z;
            out.push(`<span class="${buy ? "pv-buy" : "pv-over"}">${pvPct(g)}</span> <span class="pv-off">위 선 돌파</span>${buy ? ' <span class="pv-tag buy">매수 고려</span>' : ""}`); }
        else out.push(`<span class="pv-near">${pvPct(-v.dist)}</span> <span class="pv-tag near">수렴 임박</span>`); }
    if (!out.length && it.candle) out.push(`<span class="${it.candle.hold ? "" : "pv-fail"}">${pvPct((it.close / it.candle.low - 1) * 100)}</span> <span class="pv-off">장대양봉 저가 대비</span>`);
    return out.join("<br>") || '<span class="pv-off">-</span>';
}
const pvBadge = p => p ? `<span class="pv-badge ${p === "1순위" ? "p1" : "p2"}">${p}</span>` : "";
const pvOp = it => it.op_turn ? "흑자전환" : pvPct(it.op_g, 0);

// 차트 오른쪽 설명(12/26): 차트 해설(자동 문장) + 실적·내러티브 + 최근 리포트 3 + 최근 뉴스 5 (stock_daily_extra 캐시)
function pvComment(it) {
    const c = it.chart, n = c.c.length, m = c.ma50, out = [];
    const m50dir = m[n - 1] != null && m[n - 11] != null ? (m[n - 1] > m[n - 11] ? "상승" : "하락") : null;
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
    if (it.near) { const nb = it.near;
        out.push(`${pvMD(nb.start)}~오늘 <b>${nb.bars}봉 박스</b>(폭 ${nb.width}%, 주황 음영)를 아직 안 뚫음 — 종가가 박스 고점 ${pvNum(nb.high)}의 <span class="pv-near">${pvPct(nb.gap)}</span>. 최근 10봉 폭 ${nb.tight}%, 최근 10일 거래량은 이전 50일 평균의 ${nb.vdry ?? "-"}배${nb.vdry != null && nb.vdry < 1 ? "(줄어드는 중)" : ""}.`); }
    if (!it.base && !it.candle && !it.conv && !it.near) out.push(`최근 ${PV.rule.lookback}거래일 안에 베이스 돌파·바닥 장대양봉 없음.`);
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

function pvCard(it) {
    return `<div class="kc-card"><div class="kc-card-label"><div class="kc-card-left"><span class="kc-card-name">${pvEsc(it.name)}${pvBadge(it.pick)}</span>
        <span class="kc-card-mktcap">${it.code}</span></div><span class="kc-card-mktcap">시총 ${pvCap(it.cap)}</span></div>
        <div class="pv-note">${pvEsc(it.narr)}</div>
        <div class="kc-card-price">${pvNum(it.close)}원 · 돌파 고점 대비 ${pvSince(it).replace(/<br>/g, " · ")} · 50일선 ${pvPct(it.gap50, 0)}</div>
        <div class="pv-note">${pvPattern(it)}</div>
        <div class="kc-chart" data-code="${it.code}"></div></div>`;
}

function pvRow(it, withSector) {
    return `<tr class="st${pvStage(it)}${it.pick ? " pick" : ""}" data-code="${it.code}">
        ${withSector ? `<td class="nm" style="font-weight:400">${pvEsc(it.sector)}</td>` : ""}
        <td class="nm"><a onclick="pvToggle(this,'${it.code}')">${pvEsc(it.name)}</a>${pvBadge(it.pick)}</td>
        <td>${pvCap(it.cap)}</td><td>${pvNum(it.close)}</td>
        <td class="l">${pvPattern(it)}</td><td>${pvLine(it)}</td><td class="since">${pvSince(it)}</td>
        <td class="${pvCls(it.gap50)}">${pvPct(it.gap50, 0)}</td><td>${it.above150 == null ? "-" : it.above150 ? "위" : "아래"}</td>
        ${withSector ? "" : `<td class="l" style="min-width:220px">${pvEsc(it.narr) || '<span class="pv-off">-</span>'}</td>`}</tr>`;
}
// 표 열(12/26 사용자): 매출 YoY 분기·4분기, 27E 영업이익·PER 제거 → '돌파 고점 대비' 추가 (실적은 종목 펼침 오른쪽 설명에만)
const pvHeadRow = withSector => `<tr>${withSector ? "<th>섹터</th>" : ""}<th>종목</th><th>시총</th><th>종가</th><th>피벗 · 수렴 패턴</th><th>기준선<br>(박스 고점·위 선)</th>
    <th>돌파 고점 대비</th><th>50일선</th><th>150일선</th>${withSector ? "" : "<th>내러티브</th>"}</tr>`;

function pvToggle(a, code) {
    const tr = a.closest("tr"), next = tr.nextElementSibling;
    if (next && next.classList.contains("pv-inline")) { next.remove(); return; }
    const row = document.createElement("tr");
    row.className = "pv-inline";
    row.innerHTML = `<td colspan="${tr.children.length}"><div class="pv-split"><div class="kc-card">${pvHead(PV.byCode[code])}<div class="kc-chart"></div></div>${pvInfo(PV.byCode[code])}</div></td>`;
    tr.after(row);
    pvDraw(row.querySelector(".kc-chart"), PV.byCode[code]);
}

async function pvInit() {
    PV = await (await fetch("data/pivot.json?t=" + Date.now())).json();
    PV.byCode = Object.fromEntries(PV.items.map(it => [it.code, it]));
    const r = PV.rule;
    document.getElementById("pv-rule").innerHTML = `<b>기준</b> ${PV.asof} 종가 · 갱신 ${PV.generated_at} · 시총 ${pvNum(r.min_cap)}억 이상<br>
        <b>섹터</b> ${PV.sectors.map(s => `${s.key} = ${s.desc}`).join(" · ")} · 섹터당 1종목 운용<br>
        <b>베이스 돌파</b> 돌파일 직전 연속 봉 구간에서 (최고가 − 최저가) ÷ 최고가 ≤ ${r.base_width}%, 최소 ${r.base_min}봉(만족하는 가장 긴 구간, 최대 ${r.base_max}봉) → 종가가 구간 최고가를 넘고 거래량 50일 평균 2배↑·전일 대비 상승, 최근 ${r.lookback}거래일 안. 차트의 보라 음영 = 박스, 점선 = 기준선(박스 최고가)<br>
        <b>바닥 베이스 돌파</b> 박스 저점이 1년 최저가의 1.15배 이내이고 1년 고점이 박스 고점의 1.25배 이상 · <b>바닥 장대양봉</b> 시가 대비 +6%↑·고가 근처 마감·거래량 3배↑·1년 최저 종가의 1.3배 이내 (빨간 점선)<br>
        <b>수렴 패턴</b> 하락 쐐기(두 선 모두 하락, 위 선이 더 가파름)·상승 삼각(위 평평·아래 상승)·대칭 삼각(위 하락·아래 상승), 각 선 접점 2개↑, 폭이 처음의 60% 이하. <b>임박</b> = 진행 중·꼭짓점까지 60~105%·거래량 감소(끝 1/3 &lt; 처음 1/3의 0.9배)·종가가 위 선 6% 안, <b>돌파</b> = 최근 5거래일 안 위 선 위 마감·거래량 1.5배↑·지금도 유지. 주황 실선·점선 = 추세선. 2023~2026 전체 돌파의 20일 뒤 상승 44~47%(초벌, 시장 대비 미차감)<br>
        <b>돌파 고점 대비</b> 지금 종가 ÷ 돌파 기준선 − 1. <span class="pv-buy">0~+${r.buy_zone}%</span> = 매수 고려 구간(사용자 기준) · <b>박스 돌파 임박</b> 오늘까지 포함한 박스(최소 ${r.base_min}봉·폭 ${r.base_width}% 이내, 가장 긴 구간)를 아직 안 뚫었고 종가가 박스 고점의 −${r.near_pct}% 이내 + 50일선 위 (주황 음영·점선)<br>
        <b>선정</b> 1순위·대안 = Claude 의견(12/26). 매출 YoY = 최근 분기·최근 4분기 합(연결 우선), ${PV.y1}E 영업이익·PER = 컨센서스. 백테스트로 검증하지 않은 관찰용이며 매수 추천이 아닙니다.`;
    document.getElementById("pv-jump").innerHTML = `<a href="#pv-now">지금 볼 종목</a>` + PV.sectors.map((s, i) => `<a href="#pv-${i}">${s.key}</a>`).join("")
        + `<label class="pv-filter"><input type="checkbox" id="pv-only"> 매수 고려·임박만 보기</label>`;
    const gapOf = it => it.near ? it.near.gap : it.conv ? -it.conv.dist : -99;
    const z0 = PV.items.filter(it => pvStage(it) === 0).sort((a, b) => a.base.since - b.base.since);
    const z1 = PV.items.filter(it => pvStage(it) === 1).sort((a, b) => gapOf(b) - gapOf(a));
    const nowTable = (xs, title) => `<h4 class="pv-nowh">${title} <span class="pv-off">${xs.length}종목</span></h4>` + (xs.length
        ? `<div class="pv-wrap"><table class="pv-table pv-mini"><thead>${pvHeadRow(true)}</thead><tbody>${xs.map(it => pvRow(it, true)).join("")}</tbody></table></div>`
        : '<p class="pv-off">없음</p>');
    document.getElementById("pv-body").innerHTML = `<section class="pv-sec" id="pv-now"><h3>지금 볼 종목 <span style="font-weight:400;color:#888;font-size:0.82rem">· 전 섹터</span></h3>
        ${nowTable(z0, `매수 고려 — 박스 돌파 후 기준선 위 0~+${r.buy_zone}% (기준선에 가까운 순)`)}
        ${nowTable(z1, `돌파 임박 — 박스 고점 −${r.near_pct}% 이내 또는 수렴 패턴 임박 (고점에 가까운 순)`)}</section>`
        + PV.sectors.map((s, i) => {
        const items = PV.items.filter(it => it.sector === s.key);
        const cnt = st => items.filter(it => pvStage(it) === st).length;
        const cards = items.filter(it => it.pick);
        return `<section class="pv-sec" id="pv-${i}"><h3>${s.key} <span style="font-weight:400;color:#888;font-size:0.82rem">· ${s.desc}</span></h3>
            <div class="pv-sub">${items.length}종목 · 매수 고려 ${cnt(0)} · 임박 ${cnt(1)} · 기타 패턴 ${cnt(2)}${cards.length ? " · 위 차트 = 선정 종목" : ""} · 표의 종목명을 누르면 차트가 펼쳐집니다</div>
            ${cards.length ? `<div class="kc-grid pv-cards">${cards.map(pvCard).join("")}</div>` : ""}
            <div class="pv-wrap"><table class="pv-table"><thead>${pvHeadRow(false)}</thead>
            <tbody>${items.map(it => pvRow(it, false)).join("")}</tbody></table></div></section>`;
    }).join("");
    document.getElementById("pv-only").addEventListener("change", e => document.body.classList.toggle("pv-only", e.target.checked));
    const obs = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting && !e.target.dataset.done) { e.target.dataset.done = "1"; pvDraw(e.target, PV.byCode[e.target.dataset.code]); }
    }), { rootMargin: "300px" });
    document.querySelectorAll(".pv-cards .kc-chart").forEach(el => obs.observe(el));
}

const pvTop = document.getElementById("scroll-top-btn");
window.addEventListener("scroll", () => pvTop.classList.toggle("visible", window.scrollY > 600));
pvTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
pvInit().catch(e => { document.getElementById("pv-body").innerHTML = `<p class="placeholder">불러오기 실패: ${pvEsc(e.message)}</p>`; });
