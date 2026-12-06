/*
 * KORAIL SAFE PASS 2.0
 * 감시인 가스농도 모니터링
 * TEST VERSION
 */

(() => {

    "use strict";

    const API =
        "https://safepass-monitor.myeongeunyang495.workers.dev";

    const $ = id =>
        document.getElementById(id);

    const REFRESH = 5000;
    const STALE = 15000;

    let busy = false;
    let activeKey = "";
    let lastSuccess = 0;
    let latest = null;
    let records = [];
    let dangerLatched = false;

    const gases = [

        {id:"o2", name:"산소", unit:"%"},
        {id:"co2", name:"이산화탄소", unit:"%"},
        {id:"co", name:"일산화탄소", unit:"ppm"},
        {id:"h2s", name:"황화수소", unit:"ppm"},
        {id:"lel", name:"가연성가스", unit:"%LEL"}

    ];

    // =====================================
    // 화면 디자인
    // =====================================

    const css = document.createElement("style");

    css.textContent = `

        #gm-panel {
            background:white;
            color:#17365d;
            padding:16px;
            margin:14px 0;
            border-radius:14px;
            border:1px solid #cbd5e1;
            font-family:system-ui,sans-serif;
        }

        #gm-panel[hidden],
        #gm-panel [hidden] {
            display:none !important;
        }

        #gm-panel * {
            box-sizing:border-box;
        }

        #gm-panel h2 {
            font-size:23px;
            margin:0 0 12px;
        }

        #gm-panel p {
            line-height:1.6;
            overflow-wrap:anywhere;
        }

        #gm-grid {
            display:grid;
            grid-template-columns:repeat(2,minmax(0,1fr));
            gap:10px;
            margin:14px 0;
        }

        .gm-tile {
            background:#edf2f7;
            padding:14px;
            border-radius:10px;
        }

        .gm-number {
            font-size:25px;
            font-weight:bold;
            overflow-wrap:anywhere;
            margin:5px 0;
        }

        #gm-panel button {
            min-height:54px;
            width:100%;
            border:0;
            border-radius:9px;
            margin:6px 0;
            font-size:18px;
            font-weight:bold;
            background:#1754a1;
            color:white;
        }

        #gm-evaluation {
            padding:15px;
            font-size:19px;
            font-weight:bold;
            border-radius:10px;
        }

        #gm-warning {
            background:#b91c1c;
            color:white;
            padding:18px;
            border-radius:12px;
            margin:12px 0;
            font-weight:bold;
            line-height:1.7;
            white-space:pre-line;
        }

        #gm-detail,
        #gm-history {
            max-height:450px;
            overflow:auto;
        }

        .gm-record {
            padding:14px;
            margin:10px 0;
            background:#f1f5f9;
            border-radius:10px;
            line-height:1.7;
            overflow-wrap:anywhere;
        }

        .gm-danger {
            border:2px solid #b91c1c;
            color:#b91c1c;
        }

        .gm-scroll {
            overflow-x:auto;
        }

        #gm-panel table {
            border-collapse:collapse;
            width:100%;
            font-size:14px;
            color:#17365d;
        }

        #gm-panel th,
        #gm-panel td {
            padding:9px;
            border:1px solid #cbd5e1;
            text-align:center;
            white-space:nowrap;
        }

        #gm-panel th {
            background:#e2e8f0;
        }

    `;

    document.head.appendChild(css);

    // =====================================
    // 감시인 가스농도 화면 생성
    // =====================================

    const panel = document.createElement("section");

    panel.id = "gm-panel";
    panel.hidden = true;

    panel.innerHTML = `

        <h2>실시간 가스농도 모니터링</h2>

        <p id="gm-connection"
           role="status">
            측정정보 연결 대기 중
        </p>

        <p id="gm-update">
            최종 서버 수신: -
        </p>

        <div id="gm-warning"
             role="alert"
             hidden></div>

        <div id="gm-evaluation">
            측정기록 없음
        </div>

        <p id="gm-meta"></p>

        <div id="gm-grid"></div>

        <button id="gm-detail-btn">
            지점별 측정값 상세보기
        </button>

        <div id="gm-detail" hidden></div>

        <button id="gm-history-btn">
            전체 측정 이력
        </button>

        <div id="gm-history" hidden></div>

        <button id="gm-refresh">
            측정정보 새로고침
        </button>

        <p style="font-size:14px;color:#64748b">
            시험용 화면 · 측정기 자동 연동이 아닌
            작업자 입력값 공유 기능입니다.
            현장 가스측정 및 직접 통신을 대체하지 않습니다.
        </p>

    `;

    document.body.appendChild(panel);

// 긴급 위험 경고를 화면 최상단으로 이동

const urgentWarning = $("gm-warning");

document.body.prepend(urgentWarning);

urgentWarning.style.cssText += `

    position:sticky;

    top:0;

    z-index:9999;

    margin:0 0 12px 0;

    border-radius:0 0 12px 12px;

    font-size:20px;

    box-shadow:0 4px 12px #00000030;

`;

urgentWarning.hidden = true;


    // =====================================
    // 공통 기능
    // =====================================

    function credentials() {

        return {

            sid: typeof session === "string"
                ? session : "",

            tok: typeof token === "string"
                ? token : ""

        };

    }

    function create(tag, text, cls) {

        const el = document.createElement(tag);

        if (text !== undefined) {
            el.textContent = text;
        }

        if (cls) el.className = cls;

        return el;

    }

    function formatTime(value) {

        if (
            value === null ||
            value === undefined
        ) return "-";

        const date = new Date(value);

        if (!Number.isFinite(date.getTime())) {
            return "-";
        }

        return date.toLocaleString("ko-KR", {

            timeZone:"Asia/Seoul"

        });

    }

    function numberText(value) {

        return typeof value === "number" &&
            Number.isFinite(value)
                ? String(value)
                : "미확인";

    }

    function evaluationText(record) {

        if (!record) return "측정기록 없음";

        if (record.dangerous) {
            return "부적정";
        }

        if (record.status === "within_limits") {
            return "입력값 기준 범위 충족";
        }

        return "판정 보류";

    }

    // =====================================
    // 가스별 농도 카드
    // =====================================

    function renderTiles(record) {

        $("gm-grid").replaceChildren();

        for (const gas of gases) {

            const tile = create(
                "div", undefined, "gm-tile"
            );

            const summary =
                record?.summary?.[gas.id];

            const min = summary?.min;
            const max = summary?.max;

            const value = gas.id === "o2"

                ? min == null || max == null
                    ? "미확인"
                    : numberText(min) +
                      " ~ " + numberText(max)

                : numberText(max);

            const isDanger =
                record?.alerts?.some(
                    a => a.gas === gas.id
                );

            if (isDanger) {

                tile.classList.add("gm-danger");

                tile.style.background = "#fee2e2";

            }

            tile.append(

                create(
                    "div",
                    gas.name +
                    (gas.id === "o2"
                        ? " 최저~최고"
                        : " 최고")
                ),

                create(
                    "div",
                    value,
                    "gm-number"
                ),

                create("div", gas.unit)

            );

            if (isDanger) {

                tile.append(
                    create("strong", "기준 이탈")
                );

            }

            $("gm-grid").appendChild(tile);

        }

    }

    // =====================================
    // 지점별 상세 측정값 표시
    // =====================================

    function makePointTable(record) {

        const wrap = create(
            "div", undefined, "gm-scroll"
        );

        const table = create("table");

        const header = create("tr");

        for (const name of [

            "지점",
            "O₂ (%)",
            "CO₂ (%)",
            "CO (ppm)",
            "H₂S (ppm)",
            "LEL (%)",
            "평가"

        ]) {

            header.append(
                create("th", name)
            );

        }

        table.appendChild(header);

        for (const point of record?.points || []) {

            const row = create("tr");

            row.append(

                create(
                    "td",
                    point.point + "번"
                )

            );

            for (const gas of gases) {

                const result =
                    point.results?.[gas.id];

                const cell = create(

                    "td",

                    numberText(result?.value)

                );

                if (
                    result?.status === "abnormal"
                ) {

                    cell.style.background =
                        "#fee2e2";

                    cell.style.color = "#b91c1c";

                    cell.style.fontWeight = "bold";

                }

                row.appendChild(cell);

            }

            row.append(

                create(

                    "td",

                    point.dangerous
                        ? "부적정"
                        : point.complete
                            ? "기준 범위 충족"
                            : "판정 보류"

                )

            );

            table.appendChild(row);

        }

        wrap.appendChild(table);

        return wrap;

    }

    function renderDetail() {

        const detail = $("gm-detail");

        detail.replaceChildren();

        if (!latest) {

            detail.append(
                create("p", "측정기록 없음")
            );

            return;

        }

        detail.append(

            create(
                "p",
                "측정장소: " +
                (latest.measurementSite || "미확인")
            ),

            create(
                "p",
                "장비번호: " +
                (latest.equipment?.equipmentId || "미확인")
            ),

            create(
                "p",
                "모델명: " +
                (latest.equipment?.model || "미확인")
            ),

            create(
                "p",
                "검·교정일자: " +
                (latest.equipment?.calibrationDate || "미확인")
            ),

            create(
                "p",
                "정상작동 여부: " +
                (
                    latest.equipment?.operationStatus
                        === "normal"
                        ? "정상"
                        : latest.equipment?.operationStatus
                            === "abnormal"
                            ? "비정상"
                            : "미확인"
                )
            ),

            makePointTable(latest)

        );

    }

    // =====================================
    // 전체 측정 이력
    // =====================================

    function renderHistory() {

        const box = $("gm-history");

        box.replaceChildren();

        if (!records.length) {

            box.append(
                create("p", "저장된 측정기록 없음")
            );

            return;

        }

        const sorted = [...records].sort(

            (a,b) => b.recordedAt - a.recordedAt

        );

        for (const record of sorted) {

            const item = create(

                "details",

                undefined,

                "gm-record"

            );

            if (record.dangerous) {

                item.classList.add("gm-danger");

            }

            item.append(

                create(
                    "summary",
                    formatTime(record.recordedAt) +
                    " · " +
                    evaluationText(record)
                ),

                create(
                    "p",
                    "측정자: " +
                    (record.workerName || "미확인")
                ),

                create(
                    "p",
                    "측정 시기: " +
                    (record.measurementTypeLabel || "미확인")
                ),

                create(
                    "p",
                    "측정장소: " +
                    (record.measurementSite || "미확인")
                ),

                makePointTable(record)

            );

            box.appendChild(item);

        }

    }

    // =====================================
    // 서버 응답 화면 반영
    // =====================================

    function render(data) {

        latest = data.latestGas || null;

        const newRecords = Array.isArray(data.gasRecords)
            ? data.gasRecords
            : [];

        const changed =
            JSON.stringify(records.map(r => r.id)) !==
            JSON.stringify(newRecords.map(r => r.id));

        records = newRecords;

        $("gm-connection").textContent =
            "서버 연결 확인 · 5초 간격 조회";

        $("gm-connection").style.color =
            "#18764c";

        $("gm-update").textContent =
            "최종 서버 수신: " +
            formatTime(lastSuccess);

        $("gm-history-btn").textContent =
            "전체 측정 이력 (" +
            records.length + "건)";

        const evaluation = $("gm-evaluation");

        evaluation.textContent =
            evaluationText(latest);

        evaluation.style.background =
            latest?.dangerous
                ? "#fee2e2"
                : latest?.status === "within_limits"
                    ? "#e8f5e9"
                    : "#fff0d0";

        evaluation.style.color =
            latest?.dangerous
                ? "#b91c1c"
                : "#17365d";

        if (latest) {

            $("gm-meta").textContent =

                "측정자: " +

                (latest.workerName || "미확인") +

                " / 측정 시기: " +

                (latest.measurementTypeLabel || "미확인") +

                " / 서버 기록시간: " +

                formatTime(latest.recordedAt) +

                " / 지점: " +

                (latest.points || [])
                    .map(p => p.point)
                    .join(", ");

        } else {

            $("gm-meta").textContent =
                "작업자의 측정정보 전송을 기다리는 중";

        }

        renderTiles(latest);

        if (!$("gm-detail").hidden) {
            renderDetail();
        }

        if (changed && !$("gm-history").hidden) {
            renderHistory();
        }

        // 위험 또는 작업중지 상태 유지

        if (

            data.stopRequestedAt ||

            data.gasAlert ||

            data.gasStorageFull ||

            latest?.dangerous

        ) {

            dangerLatched = true;

        }

        if (dangerLatched) {

            const warning = $("gm-warning");

            const alertRecord = data.gasAlert;

            const details = (

                alertRecord?.alerts || []

            ).map(a =>

                (a.point || "?") + "번 지점 " +

                a.name + ": " +

                a.value + " " + a.unit

            ).join("\n");

            warning.hidden = false;

            warning.textContent =

                "위험 또는 작업중지 상태\n" +

                (details ? details + "\n" : "") +

                "작업자에게 즉시 직접 연락하세요.\n" +

                "대피 여부와 인원을 확인하세요.\n" +

                "임의로 작업을 재개하지 마세요.";

        }

    }

    // =====================================
    // 연결 끊김 표시
    // =====================================

    function showDisconnected() {

        $("gm-connection").textContent =

            "서버 통신 미확인 — 최신 정보가 아닐 수 있습니다.";

        $("gm-connection").style.color =
            "#b91c1c";

        $("gm-evaluation").textContent =

            "통신 미확인 — 이전 측정값으로 판단 금지";

        $("gm-evaluation").style.background =
            "#fee2e2";

        // 기존 위험 경보는 삭제하지 않음

    }

    function resetView() {

        lastSuccess = 0;
        latest = null;
        records = [];
        dangerLatched = false;

        $("gm-warning").hidden = true;
        $("gm-warning").textContent = "";

        $("gm-detail").replaceChildren();
        $("gm-history").replaceChildren();

        $("gm-meta").textContent = "";
        $("gm-update").textContent = "최종 서버 수신: -";

        $("gm-connection").textContent =
            "측정정보 연결 대기 중";

        $("gm-evaluation").textContent =
            "측정기록 없음";

        $("gm-evaluation").style.background =
            "#fff0d0";

        renderTiles(null);

    }

    // =====================================
    // 서버 측정정보 5초 간격 조회
    // =====================================

    async function refresh() {

        const auth = credentials();

        const login = $("login");

        const connected = Boolean(

            auth.sid &&
            auth.tok &&
            login &&
            login.hidden

        );

        panel.hidden = !connected;

        if (!connected) {

            if (activeKey) resetView();

            activeKey = "";

            return;

        }

        const key = auth.sid + ":" + auth.tok;

        if (key !== activeKey) {

            activeKey = key;

            resetView();

        }

        if (busy) return;

        busy = true;

        const controller = new AbortController();

        const timeout = setTimeout(

            () => controller.abort(),

            8000

        );

        try {

            const response = await fetch(

                API + "/v3/session/" +

                encodeURIComponent(auth.sid),

                {

                    method:"POST",

                    headers: {

                        "Authorization":
                            "Bearer " + auth.tok,

                        "Content-Type":
                            "application/json"

                    },

                    body:JSON.stringify({

                        action:"gas_status"

                    }),

                    cache:"no-store",

                    signal:controller.signal

                }

            );

            const data = await response.json();

            const current = credentials();

            if (

                current.sid !== auth.sid ||

                current.tok !== auth.tok ||

                activeKey !== key

            ) return;

            if (

                !response.ok ||

                !data.ok ||

                data.role !== "monitor"

            ) {

                throw new Error("감시인 조회 실패");

            }

            lastSuccess = Date.now();

            render(data);

        } catch (error) {

            if (activeKey === key) {

                showDisconnected();

            }

        } finally {

            clearTimeout(timeout);

            busy = false;

        }

    }

    // =====================================
    // 버튼 연결
    // =====================================

    $("gm-detail-btn").onclick = () => {

        const detail = $("gm-detail");

        detail.hidden = !detail.hidden;

        if (!detail.hidden) renderDetail();

    };

    $("gm-history-btn").onclick = () => {

        const history = $("gm-history");

        history.hidden = !history.hidden;

        if (!history.hidden) renderHistory();

    };

    $("gm-refresh").onclick = refresh;

    setInterval(refresh, REFRESH);

    // 서버 응답이 오래된 경우 경고 표시

    setInterval(() => {

        if (

            !panel.hidden &&

            (

                !lastSuccess ||

                Date.now() - lastSuccess > STALE

            )

        ) {

            showDisconnected();

        }

    }, 1000);

    document.addEventListener(

        "visibilitychange",

        () => {

            if (!document.hidden) refresh();

        }

    );

    renderTiles(null);

    refresh();

})();
