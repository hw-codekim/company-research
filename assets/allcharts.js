// 모든차트(allcharts.html, 2026-12-26): data/allcharts.json — 맨 위 코스피·코스닥, 아래 섹터별 시총 3,000억↑ 3개월 캔들+거래량
// 600여 개 차트를 한 번에 그리면 무거워서 화면 근처에 올 때 그리고, 멀어지면 해제
const acPct = v => v == null ? "-" : (v > 0 ? "+" : "") + v.toFixed(1) + "%";
const acCls = v => v > 0 ? "up" : v < 0 ? "down" : "";
const acNum = v => v == null ? "-" : Math.round(v).toLocaleString("ko-KR");
const acCap = v => v >= 10000 ? (v / 10000).toFixed(v >= 100000 ? 0 : 1) + "조" : acNum(v) + "억";
const acEsc = s => String(s ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

function acDraw(el, c) {
    const chart = echarts.init(el);
    const k = c.d.map((_, i) => [c.o[i], c.c[i], c.l[i], c.h[i]]);
    const vol = (c.v || []).map((v, i) => ({ value: v, itemStyle: { color: c.c[i] >= c.o[i] ? "#E8A39C" : "#9DB5D9" } }));
    chart.setOption({
        animation: false,
        tooltip: { trigger: "axis", axisPointer: { type: "cross" }, confine: true, textStyle: { fontSize: 11 },
            formatter: ps => {
                const i = ps[0].dataIndex;
                return `${c.d[i]}<br>시 ${acNum(c.o[i])} 고 ${acNum(c.h[i])}<br>저 ${acNum(c.l[i])} 종 ${acNum(c.c[i])}<br>거래량 ${acNum(c.v && c.v[i])}`;
            } },
        axisPointer: { link: [{ xAxisIndex: "all" }] },
        grid: [{ left: 52, right: 8, top: 14, height: "60%" }, { left: 52, right: 8, top: "76%", height: "16%" }],
        xAxis: [{ type: "category", data: c.d, axisLabel: { fontSize: 9 }, boundaryGap: true },
                { type: "category", data: c.d, gridIndex: 1, axisLabel: { show: false }, axisTick: { show: false } }],
        yAxis: [{ scale: true, axisLabel: { fontSize: 9 }, splitLine: { lineStyle: { color: "#F0F3F8" } } },
                { gridIndex: 1, axisLabel: { show: false }, splitLine: { show: false } }],
        series: [
            { type: "candlestick", data: k, itemStyle: { color: "#D9534F", color0: "#3B6FB6", borderColor: "#D9534F", borderColor0: "#3B6FB6" } },
            { name: "20일선", type: "line", data: c.ma20, symbol: "none", lineStyle: { width: 1.1, color: "#5BAA6B" } },
            { name: "50일선", type: "line", data: c.ma50, symbol: "none", lineStyle: { width: 1.3, color: "#F08C00" } },
            { name: "150일선", type: "line", data: c.ma150, symbol: "none", lineStyle: { width: 1.3, color: "#888" } },
            { name: "거래량", type: "bar", xAxisIndex: 1, yAxisIndex: 1, data: vol },
        ],
    });
    return chart;
}

const acData = {};      // id → chart data
const acLive = new Map();   // element → echarts instance
let acObs;

// 12/26: 최근일 종가가 150일선 위면 카드 테두리 빨강
function acAbove150(c) {
    const m = c.ma150 && c.ma150[c.ma150.length - 1], last = c.c[c.c.length - 1];
    return m != null && last > m;
}

function acCard(it) {
    acData[it.code] = it.chart;
    return `<div class="kc-card${acAbove150(it.chart) ? " ac-above150" : ""}" data-q="${acEsc((it.name + " " + it.code).toLowerCase())}">
        <div class="kc-card-label"><div class="kc-card-left"><span class="kc-card-name">
            <a href="https://finance.naver.com/item/main.naver?code=${it.code}" target="_blank" rel="noopener">${acEsc(it.name)}</a></span>
            <span class="kc-card-mktcap">${it.code}</span></div><span class="kc-card-mktcap">시총 ${acCap(it.cap)}</span></div>
        <div class="kc-card-sub"><span class="kc-card-mid">${acEsc(it.mid)}</span><span class="kc-card-market">${acEsc(it.market || "")}</span></div>
        <div class="kc-card-price">${acNum(it.close)}원 · <span class="${acCls(it.d1)}">1D ${acPct(it.d1)}</span> · <span class="${acCls(it.m1)}">1M ${acPct(it.m1)}</span></div>
        <div class="kc-chart" data-id="${it.code}"></div></div>`;
}

function acIndexCard(b) {
    acData["idx_" + b.key] = b;
    const chg = b.c.length > 1 ? (b.c[b.c.length - 1] / b.c[b.c.length - 2] - 1) * 100 : null;
    return `<div class="kc-card">
        <div class="kc-card-label"><span class="kc-card-name">${acEsc(b.label)}</span>
            <span class="kc-card-mktcap">50일선 ${b.above ? "위" : "아래"} ${b.days}일째 (${acPct(b.gap)})</span></div>
        <div class="kc-card-price">${b.close.toLocaleString("ko-KR", { maximumFractionDigits: 2 })} · <span class="${acCls(chg)}">1D ${acPct(chg)}</span></div>
        <div class="kc-chart" data-id="idx_${b.key}"></div></div>`;
}

function acObserve() {
    acObs = new IntersectionObserver(es => es.forEach(e => {
        const el = e.target;
        if (e.isIntersecting) {
            if (!acLive.has(el)) acLive.set(el, acDraw(el, acData[el.dataset.id]));
        } else if (acLive.has(el)) {
            acLive.get(el).dispose();
            acLive.delete(el);
        }
    }), { rootMargin: "800px 0px" });
    document.querySelectorAll(".kc-chart").forEach(el => acObs.observe(el));
}

function acFilter(q) {
    q = q.trim().toLowerCase();
    let shown = 0;
    document.querySelectorAll(".kc-sector").forEach(sec => {
        let n = 0;
        sec.querySelectorAll(".kc-card").forEach(card => {
            const ok = !q || card.dataset.q.includes(q);
            card.style.display = ok ? "" : "none";
            if (ok) n++;
        });
        sec.style.display = n ? "" : "none";
        shown += n;
    });
    document.getElementById("ac-count").textContent = `${shown}종목`;
}

async function acInit() {
    const d = await (await fetch("data/allcharts.json?t=" + Date.now())).json();
    document.getElementById("ac-meta").textContent = `기준 ${d.asof} · 갱신 ${d.generated_at}`;
    document.getElementById("ac-indices").innerHTML = d.indices.map(acIndexCard).join("");
    document.getElementById("ac-jump").innerHTML = d.sectors.map((s, i) =>
        `<a href="#sec-${i}">${acEsc(s.sector)}<span class="n">${s.items.length}</span></a>`).join("");
    document.getElementById("ac-sectors").innerHTML = d.sectors.map((s, i) => `<section class="kc-sector" id="sec-${i}">
        <h3 class="kc-sector-title">${acEsc(s.sector)}<span class="kc-sector-count">${s.items.length}종목 · 시총 합 ${acCap(s.cap)}</span></h3>
        <div class="kc-grid">${s.items.map(acCard).join("")}</div></section>`).join("");
    acObserve();
    acFilter("");
    let t;
    document.getElementById("ac-q").addEventListener("input", e => { clearTimeout(t); t = setTimeout(() => acFilter(e.target.value), 150); });
    window.addEventListener("resize", () => acLive.forEach(ch => ch.resize()));
}

const acTop = document.getElementById("scroll-top-btn");
window.addEventListener("scroll", () => acTop.classList.toggle("visible", window.scrollY > 600));
acTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

acInit().catch(e => { document.getElementById("ac-sectors").innerHTML = `<p class="placeholder">불러오기 실패: ${acEsc(e.message)}</p>`; });
