// 이벤트 일정 (events.html, data/events.json — stock_price/collector/event_calendar.py) 2026-12-25
// 보기: 일 · 주 · 월 · 분기, 분류 필터, 종목 검색
(function () {
    const CATS = [["실적", "earn"], ["IR·NDR", "ir"], ["주총", "agm"], ["정책·지표", "macro"], ["학회·행사", "conf"], ["빅테크", "tech"], ["우주·발사", "space"], ["만기·휴장", "exp"]];
    const CLS = Object.fromEntries(CATS);
    const WD = ["일", "월", "화", "수", "목", "금", "토"];
    let mstyle = localStorage.getItem("evMonth") || "grid";   // 월 보기: grid(달력) / list(리스트)
    let D = null, view = "month", anchor = null, on = new Set(CATS.map(c => c[0])), q = "";

    const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
    const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
    const tt = e => e.est && !e.title.includes("예상") ? `${e.title} (예상)` : e.title;
    const md = d => `${d.getMonth() + 1}/${d.getDate()}`;

    // 날짜별 묶기 (d~d2 기간 행사는 매일)
    let byDay = {};
    function index() {
        byDay = {};
        const kw = q.trim();
        for (const e of D.events) {
            if (!on.has(e.cat)) continue;
            if (kw && !(`${e.title} ${e.name || ""} ${e.code || ""} ${e.sector || ""}`.includes(kw))) continue;
            let d = parse(e.d); const last = parse(e.d2 || e.d);
            for (; d <= last; d = add(d, 1)) (byDay[iso(d)] = byDay[iso(d)] || []).push(e);
        }
    }

    const evRow = e => `<li class="ev-item ${CLS[e.cat]}${e.est ? " est" : ""}"><span class="ev-cat ${CLS[e.cat]}">${e.cat}</span>
        ${e.code ? `<a class="ev-name" href="https://hw-codekim.github.io/stock-screening/stock-search.html#${e.code}" target="_blank" rel="noopener">${tt(e)}</a>` : `<b>${tt(e)}</b>`}
        ${e.sector ? `<span class="ev-sec">${e.sector}</span>` : ""}${e.d2 ? `<span class="ev-sec">${e.d.slice(5).replace("-", "/")}~${e.d2.slice(5).replace("-", "/")}</span>` : ""}
        ${e.note ? `<span class="ev-note">${e.note}</span>` : ""}${e.url ? ` <a class="ev-src" href="${e.url}" target="_blank" rel="noopener">공시</a>` : ""}
        ${e.src && !e.url ? `<span class="ev-srcs">${e.src}</span>` : ""}</li>`;

    function dayList(dates) {
        const blocks = dates.filter(d => byDay[iso(d)]).map(d => {
            const k = iso(d), L = byDay[k];
            const holi = L.some(e => e.title === "국내 증시 휴장");
            return `<div class="ev-day${k === D.today ? " today" : ""}"><div class="ev-day-h">${md(d)} (${WD[d.getDay()]})${k === D.today ? " · 오늘" : ""}${holi ? " · 휴장" : ""} <span>${L.length}건</span></div>
                <ul>${L.map(evRow).join("")}</ul></div>`;
        });
        return blocks.length ? blocks.join("") : '<p class="placeholder">이 기간에 일정이 없습니다.</p>';
    }

    function monthGrid(y, m) {
        const first = new Date(y, m, 1), startD = add(first, -first.getDay()), cells = [];
        for (let i = 0; i < 42; i++) {
            const d = add(startD, i), k = iso(d), L = byDay[k] || [];
            if (i >= 35 && d.getMonth() !== m) break;
            const named = L.filter(e => !e.code);   // 정책·학회·만기 등은 제목, 종목 일정은 분류별 건수
            const cnt = {};
            L.filter(e => e.code).forEach(e => cnt[e.cat] = (cnt[e.cat] || 0) + 1);
            cells.push(`<div class="ev-cell${d.getMonth() !== m ? " out" : ""}${k === D.today ? " today" : ""}${d.getDay() === 0 ? " sun" : d.getDay() === 6 ? " sat" : ""}" data-d="${k}">
                <div class="ev-cell-d">${d.getDate()}</div>
                ${Object.entries(cnt).map(([c, n]) => `<span class="ev-chip ${CLS[c]}">${c} ${n}</span>`).join("")}
                ${named.slice(0, 4).map(e => `<div class="ev-line ${CLS[e.cat]}${e.est ? " est" : ""}">${tt(e)}</div>`).join("")}${named.length > 4 ? `<div class="ev-more">+${named.length - 4}</div>` : ""}</div>`);
        }
        return `<div class="ev-grid">${WD.map((w, i) => `<div class="ev-wd${i === 0 ? " sun" : i === 6 ? " sat" : ""}">${w}</div>`).join("")}${cells.join("")}</div>`;
    }

    function render() {
        index();
        const a = anchor, box = document.getElementById("ev-body"), title = document.getElementById("ev-title");
        if (view === "day") {
            title.textContent = `${a.getFullYear()}년 ${md(a)} (${WD[a.getDay()]})`;
            box.innerHTML = dayList([a]);
        } else if (view === "week") {
            const s = add(a, -((a.getDay() + 6) % 7)), days = [...Array(7)].map((_, i) => add(s, i));
            title.textContent = `${md(s)} ~ ${md(days[6])} 주간`;
            box.innerHTML = dayList(days);
        } else if (view === "month") {
            title.textContent = `${a.getFullYear()}년 ${a.getMonth() + 1}월`;
            if (mstyle === "list") {
                const days = []; for (let d = new Date(a.getFullYear(), a.getMonth(), 1); d.getMonth() === a.getMonth(); d = add(d, 1)) days.push(d);
                box.innerHTML = dayList(days);
            } else box.innerHTML = monthGrid(a.getFullYear(), a.getMonth());
            box.querySelectorAll(".ev-cell").forEach(c => c.onclick = () => { anchor = parse(c.dataset.d); setView("day"); });
        } else {
            const qs = Math.floor(a.getMonth() / 3) * 3, s = new Date(a.getFullYear(), qs, 1), e = new Date(a.getFullYear(), qs + 3, 0);
            title.textContent = `${a.getFullYear()}년 ${qs / 3 + 1}분기 (${qs + 1}~${qs + 3}월)`;
            const days = []; for (let d = s; d <= e; d = add(d, 1)) days.push(d);
            box.innerHTML = dayList(days);
        }
        document.querySelectorAll(".ev-cat-btn").forEach(b => {
            const n = D.events.filter(e => e.cat === b.dataset.c).length;
            b.classList.toggle("off", !on.has(b.dataset.c)); b.querySelector("em").textContent = n;
        });
    }

    function setView(v) {
        view = v;
        document.querySelectorAll(".ev-view").forEach(b => b.classList.toggle("on", b.dataset.v === v));
        document.getElementById("ev-mstyle").style.display = v === "month" ? "" : "none";
        document.querySelectorAll(".ev-ms").forEach(b => b.classList.toggle("on", b.dataset.m === mstyle));
        render();
    }

    function move(n) {
        const a = anchor;
        anchor = view === "day" ? add(a, n) : view === "week" ? add(a, 7 * n) : view === "month" ? new Date(a.getFullYear(), a.getMonth() + n, 1) : new Date(a.getFullYear(), a.getMonth() + 3 * n, 1);
        render();
    }

    async function load() {
        try { D = await (await fetch("data/events.json?t=" + Date.now())).json(); }
        catch (e) { document.getElementById("ev-body").innerHTML = '<p class="placeholder">일정을 불러오지 못했습니다.</p>'; return; }
        anchor = parse(D.today);
        document.getElementById("ev-gen").textContent = `기간 ${D.range[0]} ~ ${D.range[1]} · 갱신 ${D.generated_at}`;
        document.getElementById("ev-cats").innerHTML = CATS.map(([c, k]) => `<button type="button" class="ev-cat-btn ${k}" data-c="${c}">${c} <em></em></button>`).join("");
        document.querySelectorAll(".ev-cat-btn").forEach(b => b.onclick = () => { on.has(b.dataset.c) ? on.delete(b.dataset.c) : on.add(b.dataset.c); render(); });
        document.querySelectorAll(".ev-view").forEach(b => b.onclick = () => setView(b.dataset.v));
        document.querySelectorAll(".ev-ms").forEach(b => b.onclick = () => { mstyle = b.dataset.m; localStorage.setItem("evMonth", mstyle); setView("month"); });
        document.getElementById("ev-prev").onclick = () => move(-1);
        document.getElementById("ev-next").onclick = () => move(1);
        document.getElementById("ev-today").onclick = () => { anchor = parse(D.today); render(); };
        document.getElementById("ev-q").oninput = e => { q = e.target.value; render(); };
        setView(window.innerWidth < 640 ? "week" : "month");
    }
    load();
})();
