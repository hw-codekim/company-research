// 27년 후보(pivot.html, 2026-12-26): data/pivot.json + data/pivot/{code}.json — 탭 '베이스 돌파'(매수 고려·임박 차트 + 접힌 섹터 목록) · '패턴 차트'(수렴 패턴 돌파·임박 차트) · '최종 후보 6'(12/26, 매수 기준·차트 깨짐 선)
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
    document.getElementById("pv-jump").innerHTML = `<button class="pv-tab on" data-tab="final">최종 후보 6</button><button class="pv-tab" data-tab="base">베이스 돌파</button><button class="pv-tab" data-tab="conv">패턴 차트 (쐐기·삼각 수렴)</button>`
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
    const convHtml = `<section id="pv-tab-conv" hidden>
        ${head("수렴 패턴 돌파 — 최근 5거래일 안 위 추세선 돌파·유지", cb.length, "위 선에 가까운 순 · 주황 실선 = 위 추세선, 점선 = 아래 추세선, 세로 점선 = 돌파일")}${grid(cb, "conv")}
        ${head("수렴 패턴 임박 — 꼭짓점 60~105% 진행·거래량 감소·위 선 6% 안", ci.length, "위 선에 가까운 순")}${grid(ci, "conv")}
        <h3 class="pv-h">전체 목록 <span class="pv-off">${convs.length}종목</span></h3>
        <div class="pv-wrap"><table class="pv-table pv-mini"><thead>${pvHeadRow(true, "conv")}</thead><tbody>${[...cb, ...ci].map(it => pvRow(it, true, "conv")).join("")}</tbody></table></div></section>`;
    document.getElementById("pv-body").innerHTML = finalHtml + baseHtml + convHtml;
    document.querySelectorAll(".pv-tab").forEach(btn => btn.onclick = () => {
        document.querySelectorAll(".pv-tab").forEach(x => x.classList.toggle("on", x === btn));
        document.getElementById("pv-tab-final").hidden = btn.dataset.tab !== "final";
        document.getElementById("pv-tab-base").hidden = btn.dataset.tab !== "base";
        document.getElementById("pv-tab-conv").hidden = btn.dataset.tab !== "conv";
    });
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
