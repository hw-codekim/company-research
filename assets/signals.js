// 외국인유입 페이지(foreign.html) 위쪽 칸: 지수 3개월 캔들 + 섹터 외국인 비중 표 (2026-12-25)
// assets/watchlist.js 가 data 를 불러온 뒤 window.sigRender(data) 호출 · 데이터: tools/export_signal_pages.py
(function () {
    const fmt = (v, n = 3) => v == null ? "-" : `${v > 0 ? "+" : ""}${v.toFixed(n)}%`;
    const cls = v => v == null ? "" : v > 0 ? "up" : v < 0 ? "down" : "";
    const eok = v => v == null ? "-" : `${v > 0 ? "+" : ""}${Math.round(v).toLocaleString()}억`;
    const cap = c => c >= 10000 ? `${(c / 10000).toFixed(c >= 100000 ? 0 : 1)}조` : `${Math.round(c).toLocaleString()}억`;
    const STATE = { "순유입 증가": "in", "순매도 축소": "sh", "감소": "dn" };

    function drawIndex(el, b) {
        const chart = echarts.init(el);
        chart.setOption({
            animation: false,
            grid: { left: 52, right: 10, top: 28, bottom: 26 },
            legend: { top: 0, right: 4, itemWidth: 14, textStyle: { fontSize: 10 }, data: ["20일선", "50일선", "150일선"] },
            tooltip: { trigger: "axis", axisPointer: { type: "cross" }, textStyle: { fontSize: 11 } },
            xAxis: { type: "category", data: b.d, axisLabel: { fontSize: 9 } },
            yAxis: { scale: true, axisLabel: { fontSize: 9 }, splitLine: { lineStyle: { color: "#F0F3F8" } } },
            series: [
                { type: "candlestick", data: b.d.map((_, i) => [b.o[i], b.c[i], b.l[i], b.h[i]]),
                  itemStyle: { color: "#D9534F", color0: "#3B6FB6", borderColor: "#D9534F", borderColor0: "#3B6FB6" } },
                { name: "20일선", type: "line", data: b.ma20, symbol: "none", lineStyle: { width: 1.1, color: "#5BAA6B" }, itemStyle: { color: "#5BAA6B" } },
                { name: "50일선", type: "line", data: b.ma50, symbol: "none", lineStyle: { width: 1.5, color: "#F08C00" }, itemStyle: { color: "#F08C00" } },
                { name: "150일선", type: "line", data: b.ma150, symbol: "none", lineStyle: { width: 1.3, color: "#888" }, itemStyle: { color: "#888" } },
            ],
        });
        window.addEventListener("resize", () => chart.resize());
    }

    function indices(data) {
        const box = document.getElementById("sig-index");
        if (!box || !data.indices) return;
        box.innerHTML = `<div class="sig-idx-grid">${data.indices.map(b => `
            <div class="kc-card sig-idx-card">
                <div class="sig-idx-head"><b>${b.label}</b> ${b.close.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    <span class="sig-ma ${b.above ? "above" : "below"}">50일선 ${b.above ? "위" : "아래"} ${b.days}일째</span>
                    <span class="sig-gap">50일선 ${Math.round(b.ma50_now).toLocaleString()} · ${fmt(b.gap, 1)}</span></div>
                <div class="sig-idx-chart" id="sig-idx-${b.key}"></div></div>`).join("")}</div>`;
        data.indices.forEach(b => drawIndex(document.getElementById(`sig-idx-${b.key}`), b));
    }

    function sectors(data) {
        const box = document.getElementById("sig-sectors");
        if (!box || !data.sectors) return;
        const p = data.period, nDn = data.sectors.filter(r => r.state === "감소").length;
        const rows = data.sectors.map(r => `<tr class="sig-${STATE[r.state]}">
            <td class="sec-name">${r.sector}</td><td><span class="sig-state ${STATE[r.state]}">${r.state}</span></td>
            <td>${r.n}</td><td>${cap(r.cap)}</td><td class="b ${cls(r.chg)}">${fmt(r.chg)}p</td>
            <td class="${cls(r.sh_d)}" title="당일 순매수 ${eok(r.net_d)}">${fmt(r.sh_d)}</td><td class="${cls(r.sh_r)}">${fmt(r.sh_r)}</td><td class="${cls(r.sh_p)}">${fmt(r.sh_p)}</td>
            <td class="${cls(r.net_r)}">${eok(r.net_r)}</td><td class="${cls(r.net_p)}">${eok(r.net_p)}</td>
            <td class="${cls(r.vs_tv)}">${fmt(r.vs_tv, 2)}</td></tr>`).join("");
        box.innerHTML = `<h2 class="dp-h">🌏 섹터별 외국인 순매수 비중 <span>섹터 외국인 순매수 합 ÷ 코스피+코스닥 전체 거래대금 · 당일(${p.day}) · 최근 5일(${p.recent}) vs 직전 5일(${p.prior})</span></h2>
            <div class="dp-wrap"><table class="dp-table sig-sec-table ${"hide-dn"}"><thead><tr><th>섹터</th><th>상태</th><th>종목수</th><th>시총합계</th><th>비중 변화</th>
            <th>당일<br><span class="sm">${p.day || ""}</span></th><th>최근 5일</th><th>직전 5일</th><th>최근 순매수</th><th>직전 순매수</th><th>섹터 거래대금 대비</th></tr></thead><tbody>${rows}</tbody></table></div>
            <button type="button" class="sig-toggle" id="sig-toggle">감소 섹터 ${nDn}개 보기 ▼</button>
            <p class="small sig-note">시장 거래대금: 최근 5일 ${Math.round(p.mv_recent / 10000).toLocaleString()}조 · 직전 5일 ${Math.round(p.mv_prior / 10000).toLocaleString()}조. 섹터 거래대금 대비 = 최근 5일 순매수 ÷ 그 섹터 종목 거래대금 합.</p>`;
        const tbl = box.querySelector("table"), btn = document.getElementById("sig-toggle");
        btn.onclick = () => { const h = tbl.classList.toggle("hide-dn"); btn.textContent = `감소 섹터 ${nDn}개 ${h ? "보기 ▼" : "숨기기 ▲"}`; };
    }

    window.sigRender = data => { indices(data); sectors(data); };
})();
