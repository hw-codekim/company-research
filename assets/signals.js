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

    const jo = v => v == null ? "-" : v >= 10000 ? `${(v / 10000).toFixed(1)}조` : `${Math.round(v).toLocaleString()}억`;
    const p2 = (v, sign) => v == null ? "-" : `${sign && v > 0 ? "+" : ""}${v.toFixed(2)}%`;

    // 맨 위: D 전체 거래대금과 외국인·기관·개인 비중 (12/25)
    function summary(data) {
        const box = document.getElementById("sig-summary"), s = data.summary;
        if (!box) return;
        if (!s) { box.innerHTML = ""; return; }
        const it = (lab, v, pc, c) => `<div class="sig-sum-item ${c || ""}"><span>${lab}</span><b>${jo(v)}</b><em>${pc.toFixed(2)}%</em></div>`;
        box.innerHTML = `<div class="kc-card sig-sum"><div class="sig-sum-item total"><span>${s.date} 코스피+코스닥 거래대금</span><b>${jo(s.total)}</b><em>100%</em></div>
            ${it("외국인", s.frgn, s.frgn_pct, "f")}${it("기관", s.orgn, s.orgn_pct)}${it("개인", s.prsn, s.prsn_pct)}${it("기타법인 등", s.etc, s.etc_pct)}</div>
            <p class="small sig-note">투자자 거래대금 = (매수 + 매도) ÷ 2. 전 종목(우선주 포함) 합계이며 ETF·ETN은 빠집니다. 아래 섹터 비중은 외국인 거래대금 ${jo(s.frgn)}을 100%로 놓은 값입니다.</p>`;
    }

    function sectors(data) {
        const box = document.getElementById("sig-sectors");
        if (!box) return;
        const m = data.smeta;
        if (!m || !data.sectors || !data.sectors.length) { box.innerHTML = '<p class="placeholder">투자자별 거래대금 자료가 아직 없습니다.</p>'; return; }
        const nDn = data.sectors.filter(r => r.state === "감소").length;
        const ir = m.idx_ret || {};
        const row = r => `<tr class="sig-${STATE[r.state] || "etc"}" data-sec="${r.sector}">
            <td class="sec-name">${r.stocks.length ? "▸ " : ""}${r.sector}</td><td><span class="sig-state ${STATE[r.state] || "etc"}">${r.state}</span></td>
            <td>${r.n || "-"}</td><td>${r.cap ? cap(r.cap) : "-"}</td>
            <td class="${cls(r.rs)}" title="섹터 ${p2(r.sec_r, 1)} − 지수 ${p2(r.bench, 1)}">${p2(r.rs, 1)}</td>
            <td class="b ${cls(r.chg)}">${r.chg == null ? "-" : `${r.chg > 0 ? "+" : ""}${r.chg.toFixed(2)}%p`}</td>
            ${m.cols.map(([lab]) => `<td${lab === "D" ? ' class="b"' : ""}>${r.sh[lab] == null ? "-" : r.sh[lab].toFixed(2) + "%"}</td>`).join("")}
            <td>${jo(r.fv)}</td><td class="${cls(r.net)}">${eok(r.net)}</td></tr>
            <tr class="sig-stocks" data-for="${r.sector}" hidden><td colspan="${8 + m.cols.length}">${stockList(r)}</td></tr>`;
        const total = data.sectors.reduce((a, r) => a + (r.sh.D || 0), 0);
        box.innerHTML = `<h2 class="dp-h">🌏 섹터별 외국인 거래대금 비중 <span>외국인 거래대금(매수+매도)/2 = 100% · 비중 변화 = D − D-1 · 상대강도 = 당일 섹터 시총 등락 − 지수 등락(코스피 ${p2(ir.kospi, 1)}, 코스닥 ${p2(ir.kosdaq, 1)}) · 섹터 이름을 누르면 종목</span></h2>
            <div class="dp-wrap"><table class="dp-table sig-sec-table hide-dn"><thead><tr><th>섹터</th><th>상태</th><th>종목수</th><th>시총합계</th><th>상대강도</th><th>비중 변화</th>
            ${m.cols.map(([lab, d]) => `<th>${lab}<br><span class="sm">${d}</span></th>`).join("")}<th>외국인 거래대금<br><span class="sm">D</span></th><th>외국인 순매수<br><span class="sm">D</span></th></tr></thead>
            <tbody>${data.sectors.map(row).join("")}</tbody></table></div>
            <button type="button" class="sig-toggle" id="sig-toggle">감소 섹터 ${nDn}개 보기 ▼</button>
            <p class="small sig-note">D 비중 합계 ${total.toFixed(2)}% (반올림 차이). 상태: 순유입 증가 = 비중 증가 + D 외국인 순매수 / 순매도 축소 = 비중 증가 + D 순매도 / 감소 = 비중 감소. 1주전 = D-5, 1M = D-21, 3M = D-63 거래일.</p>
            <h2 class="dp-h">📊 섹터별 거래대금·외국인 순매수 <span>최근 10거래일 · 위 = 외국인 순매수(빨강 매수·파랑 매도) · 아래 = 섹터 거래대금 · 표 순서</span></h2>
            <div class="kc-grid wl-grid" id="sig-sec-charts">${data.sectors.filter(r => r.state !== "기타").map(r => `
                <div class="kc-card sig-sc-card" id="sig-sc-${r.sector}"><div class="sig-sc-head"><b>${r.sector}</b> <span class="sig-state ${STATE[r.state] || "etc"}">${r.state}</span>
                <span class="${cls(r.net)}">D 순매수 ${eok(r.net)}</span></div><div class="sig-sc-chart" data-sec="${r.sector}"></div></div>`).join("")}</div>`;
        const tbl = box.querySelector("table"), btn = document.getElementById("sig-toggle");
        btn.onclick = () => { const h = tbl.classList.toggle("hide-dn"); btn.textContent = `감소 섹터 ${nDn}개 ${h ? "보기 ▼" : "숨기기 ▲"}`; };
        tbl.querySelectorAll("td.sec-name").forEach(td => {
            td.style.cursor = "pointer"; td.title = "종목 보기 · 일별 그래프";
            td.onclick = () => {
                const sec = td.parentElement.dataset.sec, sub = tbl.querySelector(`tr.sig-stocks[data-for="${CSS.escape(sec)}"]`);
                if (sub) { sub.hidden = !sub.hidden; td.textContent = (sub.hidden ? "▸ " : "▾ ") + sec; }
            };
        });
        const bySec = Object.fromEntries(data.sectors.map(r => [r.sector, r]));
        const obs = new IntersectionObserver(es => es.forEach(e => {
            if (e.isIntersecting && !e.target.dataset.done) { e.target.dataset.done = "1"; drawSec(e.target, bySec[e.target.dataset.sec], data.smeta.chart_dates); }
        }), { rootMargin: "300px" });
        box.querySelectorAll(".sig-sc-chart").forEach(el => obs.observe(el));
    }

    // 섹터 종목: 시총 내림차순
    function stockList(r) {
        if (!r.stocks.length) return "";
        return `<table class="sig-stock-table"><thead><tr><th>종목</th><th>세부 업종</th><th>시총</th><th>종가</th><th>등락</th><th>외국인 거래대금</th><th>외국인 전체 중</th><th>종목 거래대금 중</th><th>외국인 순매수</th></tr></thead><tbody>
            ${r.stocks.map(s => `<tr><td><a href="https://hw-codekim.github.io/stock-screening/stock-search.html#${s.code}" target="_blank" rel="noopener" class="wl-name">${s.name}</a> <span class="wl-code">${s.code}</span></td>
            <td class="sec">${s.mid}</td><td>${cap(s.cap)}</td><td>${s.close.toLocaleString()}</td><td class="${cls(s.d1)}">${p2(s.d1, 1)}</td>
            <td>${jo(s.fv)}</td><td>${s.fsh == null ? "-" : s.fsh.toFixed(2) + "%"}</td><td>${s.fpct == null ? "-" : s.fpct.toFixed(1) + "%"}</td>
            <td class="${cls(s.net)}">${eok(s.net)}</td></tr>`).join("")}</tbody></table>`;
    }

    // 섹터별 차트(12/25): 위 = 외국인 순매수(억), 아래 = 섹터 거래대금(억) — 최근 10거래일
    function drawSec(el, r, dts) {
        const chart = echarts.init(el);
        chart.setOption({
            animation: false,
            grid: [{ left: 50, right: 8, top: 8, height: "46%" }, { left: 50, right: 8, top: "64%", height: "26%" }],
            tooltip: { trigger: "axis", textStyle: { fontSize: 11 }, formatter: ps => { const i = ps[0].dataIndex;
                return `<b>${r.sector} ${dts[i]}</b><br>외국인 순매수 ${eok(r.daily_net[i])}<br>섹터 거래대금 ${jo(r.daily_tv[i])}`; } },
            xAxis: [{ type: "category", data: dts, axisLabel: { show: false }, axisTick: { show: false } },
                    { type: "category", data: dts, gridIndex: 1, axisLabel: { fontSize: 9 } }],
            yAxis: [{ axisLabel: { fontSize: 9, formatter: v => jo(v) }, splitLine: { lineStyle: { color: "#F0F3F8" } } },
                    { gridIndex: 1, axisLabel: { fontSize: 9, formatter: v => jo(v) }, splitNumber: 2, splitLine: { show: false } }],
            series: [
                { name: "외국인 순매수", type: "bar", barMaxWidth: 18, data: r.daily_net.map(v => ({ value: v, itemStyle: { color: v >= 0 ? "#D9534F" : "#3B6FB6" } })) },
                { name: "섹터 거래대금", type: "bar", xAxisIndex: 1, yAxisIndex: 1, barMaxWidth: 18, data: r.daily_tv, itemStyle: { color: "#B8C4D6" } },
            ],
        });
        window.addEventListener("resize", () => chart.resize());
    }

    window.sigRender = data => { summary(data); indices(data); sectors(data); };
})();
