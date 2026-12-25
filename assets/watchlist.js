// 종목서칭 → 관심종목 (data/watchlist.json, collector/export_watchlist.py)
// 2026-12-19 교체: 매수 후보 풀 후보1·후보2 표(1일·3일·1주·1M·6M·YTD) + 아래 3개월 차트(50·150일선, 거래량)
// 12/25: 외국인유입·골든크로스(foreign.html·golden.html)도 같은 JS — 페이지 전용 위쪽 칸은 window.sigRender(data) (assets/signals.js)
// 12/22: 같은 JS로 '초입' 페이지(entry.html, data-src="data/entry.json")도 그림. tier.extra = [[키, 제목, 단위]] 추가 열
let wlData = null, wlObs = null;
const WL_SRC = document.body.dataset.src || "data/watchlist.json";
const WL_COLS = [["d1", "1일"], ["d3", "3일"], ["w1", "1주"], ["m1", "1M"], ["m6", "6M"], ["ytd", "YTD"]];

async function wlLoad() {
    try { wlData = await (await fetch(WL_SRC + "?t=" + Date.now())).json(); }
    catch (e) { document.getElementById("wl-tables").innerHTML = '<p class="placeholder">데이터를 불러오지 못했습니다.</p>'; return; }
    document.getElementById("wl-generated-at").textContent = `${wlData.asof || "-"} 종가 · 갱신 ${wlData.generated_at}`;
    if (window.sigRender) window.sigRender(wlData);
    wlRender();
}

const wlPct = v => v == null ? "-" : `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;
const wlCls = v => v == null ? "" : v > 0 ? "up" : v < 0 ? "down" : "";
const wlCap = c => c ? (c >= 10000 ? `${(c / 10000).toFixed(c >= 100000 ? 0 : 1)}조` : `${Math.round(c).toLocaleString()}억`) : "-";

// 수급 (2026-12-19): 최근 5일 외국인·기관 순매수(억), 의미 있게 들어온 종목은 배지
const wlFlowCell = (v, sig, cap) => v == null ? "<td>-</td>" :
    `<td class="${sig ? "wl-sig" : wlCls(v)}" title="시총 대비 ${cap ?? "-"}%">${v > 0 ? "+" : ""}${v.toLocaleString()}억${sig ? " ✔" : ""}</td>`;
const wlBadges = it => (it.fsig ? '<span class="wl-badge f">외국인 유입</span>' : "") + (it.isig ? '<span class="wl-badge i">기관 유입</span>' : "");

const wlExtra = (it, [k, , u]) => {
    const v = it[k];
    if (v == null) return "<td>-</td>";
    if (u === "%") return `<td class="${wlCls(v)}">${v > 0 ? "+" : ""}${v.toFixed(1)}%</td>`;
    return `<td>${typeof v === "number" ? v.toLocaleString() : v}${u.replace(/^%./, "%")}</td>`;
};

function wlTable(t) {
    const ex = t.extra || [];
    const nf = t.items.filter(it => it.fsig || it.isig).length;
    const head = `<h2 class="dp-h">⭐ ${t.title} <span>${t.desc} · ${t.items.length}종목${nf ? ` · 최근 5일 수급 유입 ${nf}종목` : ""}</span></h2>`;
    if (!t.items.length) return head + '<p class="placeholder">아직 종목이 없습니다.</p>';
    const rows = t.items.map((it, i) => `<tr><td class="n">${i + 1}</td>
        <td><a href="#" class="wl-name" onclick="return wlInline(this, '${it.code}')">${it.name}</a> <span class="wl-code">${it.code}</span>${wlBadges(it)} <a href="https://hw-codekim.github.io/stock-screening/stock-search.html#${it.code}" target="_blank" rel="noopener" class="wl-ext" title="종목검색">↗</a></td>
        <td class="sec">${it.sm}</td><td>${wlCap(it.cap)}</td><td class="b">${it.close.toLocaleString()}</td>
        ${ex.map(e => wlExtra(it, e)).join("")}
        ${WL_COLS.map(([k]) => `<td class="${wlCls(it[k])}">${wlPct(it[k])}</td>`).join("")}
        ${wlFlowCell(it.f5, it.fsig, it.fcap)}${wlFlowCell(it.i5, it.isig, it.icap)}
        </tr>`).join("");
    return head + `<div class="dp-wrap"><table class="dp-table wl-table"><thead><tr><th></th><th>종목</th><th>업종</th><th>시총</th><th>종가</th>
        ${ex.map(([, l]) => `<th>${l}</th>`).join("")}
        ${WL_COLS.map(([, l]) => `<th>${l}</th>`).join("")}<th>외국인 5일</th><th>기관 5일</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function wlRender() {
    document.getElementById("wl-tables").innerHTML = wlData.tiers.map(wlTable).join("");
    wlByCode = Object.fromEntries(wlData.tiers.flatMap(t => t.items).map(it => [it.code, it]));
    if (wlObs) wlObs.disconnect();
    if (document.body.dataset.inline === "1") { const g = document.getElementById("wl-charts"); if (g) g.innerHTML = ""; return; }   // 12/25 외국인유입·골든크로스: 아래 차트 모음 없이 누르면 펼침
    const items = wlData.tiers.flatMap(t => t.items.map(it => ({ ...it, tier: t.title })));
    const byCode = Object.fromEntries(items.map(it => [it.code, it]));
    document.getElementById("wl-charts").innerHTML = items.length ? `<div class="kc-grid wl-grid">${items.map(it => `
        <div class="kc-card wl-card" id="wl-c-${it.code}">
            <div class="kc-card-label"><div class="kc-card-left"><span class="wl-tier">${it.tier}</span> <a href="https://hw-codekim.github.io/stock-screening/stock-search.html#${it.code}" target="_blank" rel="noopener" class="kc-card-name">${it.name}</a>${wlBadges(it)}</div>
            <span class="${wlCls(it.m1)}">1M ${wlPct(it.m1)}</span></div>
            <div class="wl-chart" data-code="${it.code}"></div></div>`).join("")}</div>` : "";
    const draw = el => { if (!el.dataset.done) { el.dataset.done = "1"; wlDraw(el, byCode[el.dataset.code]); } };
    wlObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) draw(e.target); }), { rootMargin: "300px" });
    document.querySelectorAll(".wl-chart").forEach(el => wlObs.observe(el));
}

// 20일선이 데이터에 없으면(예전 json) 차트 종가로 계산 — 앞 19일은 빈칸
const wlMa = (cs, n) => cs.map((_, i) => i < n - 1 ? null : +(cs.slice(i - n + 1, i + 1).reduce((a, b) => a + b, 0) / n).toFixed(2));

function wlDraw(el, it) {
    const c = it.chart, chart = echarts.init(el);
    const k = c.d.map((_, i) => [c.o[i], c.c[i], c.l[i], c.h[i]]);
    // 12/25: 골든크로스 돌파일·외국인유입 신호일 세로선
    const marks = [[it.cross_date, "크로스"], [it.surge_date, "거래량"], [it.sig_date, "신호"]].filter(([d]) => d && c.d.includes(d))
        .map(([d, n]) => ({ xAxis: d, label: { show: false }, lineStyle: { color: n === "거래량" ? "#C9A227" : "#7B4FB6", type: "dashed", width: 1 } }));
    const vol = c.v.map((v, i) => ({ value: v, itemStyle: { color: c.c[i] >= c.o[i] ? "#E8A39C" : "#9DB5D9" } }));
    chart.setOption({
        animation: false,
        grid: [{ left: 48, right: 8, top: 14, height: "60%" }, { left: 48, right: 8, top: "76%", height: "16%" }],
        xAxis: [{ type: "category", data: c.d, axisLabel: { fontSize: 9 }, boundaryGap: true },
                { type: "category", data: c.d, gridIndex: 1, axisLabel: { show: false }, axisTick: { show: false } }],
        yAxis: [{ scale: true, axisLabel: { fontSize: 9 }, splitLine: { lineStyle: { color: "#F0F3F8" } } },
                { gridIndex: 1, axisLabel: { show: false }, splitLine: { show: false } }],
        series: [
            { type: "candlestick", data: k, itemStyle: { color: "#D9534F", color0: "#3B6FB6", borderColor: "#D9534F", borderColor0: "#3B6FB6" },
              markLine: marks.length ? { symbol: "none", silent: true, data: marks } : undefined },
            { name: "20일선", type: "line", data: c.ma20 || wlMa(c.c, 20), symbol: "none", lineStyle: { width: 1.1, color: "#5BAA6B" } },
            { name: "50일선", type: "line", data: c.ma50, symbol: "none", lineStyle: { width: 1.3, color: "#F08C00" } },
            { name: "150일선", type: "line", data: c.ma150, symbol: "none", lineStyle: { width: 1.3, color: "#888" } },
            { name: "거래량", type: "bar", xAxisIndex: 1, yAxisIndex: 1, data: vol },
        ],
    });
    window.addEventListener("resize", () => chart.resize());
}

// 12/25: 종목 이름을 누르면 그 행 아래에 3개월 차트 (표에 없는 종목은 stock-screening 일봉 json 을 불러옴)
let wlByCode = {};
const WL_STOCK_URL = code => `https://hw-codekim.github.io/stock-screening/data/stocks/${code}.json`;
async function wlChartOf(code) {
    const it = wlByCode[code];
    if (it && it.chart) return it;
    const p = (await (await fetch(WL_STOCK_URL(code))).json()).price, k = -63;
    return { ...(it || {}), code, chart: { d: p.dates.slice(k).map(x => x.slice(5).replace("-", "/")), o: p.open.slice(k), h: p.high.slice(k), l: p.low.slice(k),
        c: p.close.slice(k), v: p.volume.slice(k), ma20: p.ma20.slice(k), ma50: p.ma50.slice(k), ma150: p.ma150.slice(k) } };
}
function wlInline(a, code, sec) {
    const tr = a.closest("tr"), next = tr.nextElementSibling;
    if (next && next.classList.contains("wl-inline")) { next.remove(); return false; }
    const row = document.createElement("tr");
    row.className = "wl-inline";
    row.innerHTML = `<td colspan="${tr.children.length}"><div class="wl-inline-head"></div><div class="wl-inline-chart"><p class="placeholder">차트 불러오는 중...</p></div></td>`;
    tr.after(row);
    const el = row.querySelector(".wl-inline-chart"), head = row.querySelector(".wl-inline-head");
    wlChartOf(code).then(it => {
        // 12/25: 그래프 위 종목명 · 섹터 · 1D · 1M (차트 종가로 계산)
        const c = it.chart.c, n = c.length, r = k => n > k && c[n - 1 - k] ? (c[n - 1] / c[n - 1 - k] - 1) * 100 : null;
        const d1 = r(1), m1 = r(21);
        head.innerHTML = `<b>${a.textContent}</b> <span class="wl-code">${code}</span> <span class="sec">${sec || it.sm || ""}</span>
            <span class="${wlCls(d1)}">1D ${wlPct(d1)}</span> <span class="${wlCls(m1)}">1M ${wlPct(m1)}</span>`;
        el.innerHTML = ""; wlDraw(el, it);
    }).catch(() => { el.innerHTML = '<p class="placeholder">차트를 불러오지 못했습니다.</p>'; });
    return false;
}
window.wlInline = wlInline;

wlLoad();
