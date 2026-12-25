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
            <h2 class="dp-h">📈 섹터별 비중 그래프 <span>막대: 최근 5일(진한색) vs 직전 5일(연한색) 비중 · 표 순서</span></h2>
            <div class="kc-card sig-chart-card"><div id="sig-sum-chart"></div></div>
            <h2 class="dp-h">📊 섹터 일별 거래대금·비중 <span>표의 섹터 이름을 누르거나 아래에서 선택 · 최근 10거래일</span></h2>
            <div class="kc-card sig-chart-card"><select id="sig-sec-pick" class="sig-pick">${data.sectors.map(r => `<option>${r.sector}</option>`).join("")}</select>
                <div id="sig-day-chart"></div></div>
            <p class="small sig-note">시장 거래대금: 최근 5일 ${Math.round(p.mv_recent / 10000).toLocaleString()}조 · 직전 5일 ${Math.round(p.mv_prior / 10000).toLocaleString()}조. 섹터 거래대금 대비 = 최근 5일 순매수 ÷ 그 섹터 종목 거래대금 합.</p>`;
        const tbl = box.querySelector("table"), btn = document.getElementById("sig-toggle");
        btn.onclick = () => { const h = tbl.classList.toggle("hide-dn"); btn.textContent = `감소 섹터 ${nDn}개 ${h ? "보기 ▼" : "숨기기 ▲"}`; drawSum(data, !h); };
        drawSum(data, false);
        const pick = document.getElementById("sig-sec-pick");
        pick.onchange = () => drawDay(data, pick.value);
        tbl.querySelectorAll("td.sec-name").forEach(td => {
            td.style.cursor = "pointer"; td.title = "일별 그래프 보기";
            td.onclick = () => { pick.value = td.textContent; drawDay(data, td.textContent); document.getElementById("sig-day-chart").scrollIntoView({ behavior: "smooth", block: "center" }); };
        });
        drawDay(data, data.sectors[0].sector);
    }

    // 섹터 비중 요약: 가로 막대(최근 5일 vs 직전 5일), 표 순서 그대로 — 감소 섹터는 버튼을 눌렀을 때만
    let sumChart = null, dayChart = null;
    function drawSum(data, showDn) {
        const rows = data.sectors.filter(r => showDn || r.state !== "감소").slice().reverse();
        const el = document.getElementById("sig-sum-chart");
        el.style.height = `${Math.max(260, rows.length * 34 + 60)}px`;
        if (sumChart) sumChart.dispose();
        sumChart = echarts.init(el);
        const p = data.period;
        sumChart.setOption({
            animation: false,
            grid: { left: 78, right: 56, top: 30, bottom: 24 },
            legend: { top: 0, textStyle: { fontSize: 11 }, data: [`최근 5일(${p.recent})`, `직전 5일(${p.prior})`] },
            tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, textStyle: { fontSize: 11 },
                formatter: ps => { const r = rows[ps[0].dataIndex]; return `<b>${r.sector}</b> · ${r.state}<br>최근 5일 ${fmt(r.sh_r)} (${eok(r.net_r)})<br>직전 5일 ${fmt(r.sh_p)} (${eok(r.net_p)})<br>비중 변화 ${fmt(r.chg)}p`; } },
            xAxis: { type: "value", axisLabel: { fontSize: 9, formatter: v => `${v}%` }, splitLine: { lineStyle: { color: "#F0F3F8" } } },
            yAxis: { type: "category", data: rows.map(r => r.sector), axisLabel: { fontSize: 11 }, axisTick: { show: false } },
            series: [
                { name: `최근 5일(${p.recent})`, type: "bar", barGap: "10%", barMaxWidth: 12, data: rows.map(r => ({ value: r.sh_r, itemStyle: { color: r.sh_r >= 0 ? "#D9534F" : "#3B6FB6" } })),
                  label: { show: true, position: "right", fontSize: 9, color: "#555", formatter: o => `${(rows[o.dataIndex].chg > 0 ? "+" : "")}${rows[o.dataIndex].chg.toFixed(2)}%p` } },
                { name: `직전 5일(${p.prior})`, type: "bar", barMaxWidth: 12, data: rows.map(r => ({ value: r.sh_p, itemStyle: { color: r.sh_p >= 0 ? "#F2B8B5" : "#AFC4E6" } })) },
            ],
        });
        sumChart.on("click", o => { const sec = rows[o.dataIndex].sector; document.getElementById("sig-sec-pick").value = sec; drawDay(data, sec); });
    }

    // 섹터 하루하루: 위 = 외국인 순매수(억, 막대) + 비중(%, 선) / 아래 = 섹터 거래대금(억)
    function drawDay(data, sec) {
        const r = data.sectors.find(x => x.sector === sec); if (!r || !r.daily) return;
        const p = data.period, dd = r.daily, el = document.getElementById("sig-day-chart");
        if (!dayChart) { dayChart = echarts.init(el); window.addEventListener("resize", () => dayChart.resize()); }
        const mark = { symbol: "none", silent: true, label: { show: false }, lineStyle: { color: "#bbb", type: "dashed" }, data: [{ xAxis: p.dates[5] }] };
        dayChart.setOption({
            animation: false,
            title: { text: `${sec} · ${r.state} · 비중 변화 ${fmt(r.chg)}p`, left: 4, top: 0, textStyle: { fontSize: 12, color: "#14213D" } },
            legend: { top: 20, left: 4, itemWidth: 14, textStyle: { fontSize: 10 }, data: ["외국인 순매수", "비중", "섹터 거래대금"] },
            grid: [{ left: 56, right: 52, top: 58, height: "42%" }, { left: 56, right: 52, top: "68%", height: "22%" }],
            tooltip: { trigger: "axis", textStyle: { fontSize: 11 }, formatter: ps => { const i = ps[0].dataIndex;
                return `<b>${p.dates[i]}</b> ${i < 5 ? "직전 5일" : "최근 5일"}<br>외국인 순매수 ${eok(dd.net[i])}<br>비중 ${fmt(dd.sh[i])} (시장 거래대금 ${(p.mv[i] / 10000).toFixed(1)}조)<br>섹터 거래대금 ${dd.tv[i].toLocaleString()}억`; } },
            xAxis: [{ type: "category", data: p.dates, axisLabel: { fontSize: 9 } }, { type: "category", data: p.dates, gridIndex: 1, axisLabel: { fontSize: 9 } }],
            yAxis: [{ name: "억", nameTextStyle: { fontSize: 9 }, axisLabel: { fontSize: 9 }, splitLine: { lineStyle: { color: "#F0F3F8" } } },
                    { name: "%", nameTextStyle: { fontSize: 9 }, axisLabel: { fontSize: 9 }, splitLine: { show: false } },
                    { gridIndex: 1, name: "억", nameTextStyle: { fontSize: 9 }, axisLabel: { fontSize: 9 }, splitLine: { lineStyle: { color: "#F0F3F8" } } }],
            series: [
                { name: "외국인 순매수", type: "bar", barMaxWidth: 26, data: dd.net.map(v => ({ value: v, itemStyle: { color: v >= 0 ? "#D9534F" : "#3B6FB6" } })), itemStyle: { color: "#D9534F" }, markLine: mark },
                { name: "비중", type: "line", yAxisIndex: 1, data: dd.sh, symbolSize: 5, lineStyle: { width: 1.6, color: "#7B4FB6" }, itemStyle: { color: "#7B4FB6" } },
                { name: "섹터 거래대금", type: "bar", xAxisIndex: 1, yAxisIndex: 2, barMaxWidth: 26, data: dd.tv, itemStyle: { color: "#B8C4D6" } },
            ],
        }, true);
    }

    window.sigRender = data => { indices(data); sectors(data); };
})();
