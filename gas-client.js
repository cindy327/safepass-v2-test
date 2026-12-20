/*
 * KORAIL SAFE PASS 2.0
 * 작업자 가스농도 추가 측정
 * TEST VERSION
 */

(() => {

    "use strict";

    const API =
        "https://safepass-monitor.myeongeunyang495.workers.dev";

    const $ = id =>
        document.getElementById(id);

    const gases = [

        {id:"o2", name:"산소", unit:"%", min:18, max:23.5},

        {id:"co2", name:"이산화탄소", unit:"%", max:1.5},

        {id:"co", name:"일산화탄소", unit:"ppm", max:30},

        {id:"h2s", name:"황화수소", unit:"ppm", max:10},

        {id:"lel", name:"가연성가스", unit:"%LEL", max:10}

    ];

    let selected = new Set();

    let busy = false;

    let localDanger = false;

    const css = document.createElement("style");

    css.textContent = `

        #gas-open, #gas-panel button {
            min-height:54px;
            border:0;
            border-radius:10px;
            font-size:18px;
            font-weight:bold;
            cursor:pointer;
        }

        #gas-open {
            display:block;
            box-sizing:border-box;
            width:100%;
            max-width:100%;
            min-height:58px;
            background:#1754a1;
            color:white;
            margin:12px 0;
            padding:12px 10px;
            white-space:normal;
            overflow-wrap:anywhere;
        }

        #gas-open[hidden] {
            display:none !important;
        }

        #gas-panel {
            position:fixed;
            inset:0;
            z-index:99999;
            background:#edf2f7;
            color:#17365d;
            overflow:auto;
            padding:14px;
            font-family:system-ui,sans-serif;
        }

        #gas-panel * {
            box-sizing:border-box;
        }

        #gas-panel[hidden] {
            display:none !important;
        }

        #gas-panel section {
            background:white;
            border-radius:14px;
            padding:16px;
            margin-bottom:14px;
        }

        #gas-panel h2 {
            font-size:21px;
            margin:0 0 12px;
        }

        #gas-panel label {
            display:block;
            font-size:17px;
            margin-top:10px;
        }

        #gas-panel input,
        #gas-panel select {
            width:100%;
            min-height:50px;
            border:1px solid #94a3b8;
            border-radius:8px;
            padding:10px;
            font-size:19px;
            margin:6px 0;
            background:white;
            color:#17365d;
        }

        .gas-blue {
            background:#1754a1;
            color:white;
        }

        .gas-gray {
            background:#64748b;
            color:white;
        }

        .gas-red {
            background:#b91c1c;
            color:white;
        }

        .gas-wide {
            width:100%;
            margin-top:10px;
        }

        #gas-points {
            display:grid;
            grid-template-columns:repeat(3,1fr);
            gap:8px;
        }

        .gas-point {
            background:#e2e8f0;
            color:#17365d;
        }

        .gas-point.active {
            background:#1754a1;
            color:white;
        }

        .gas-input-row {
            display:grid;
            grid-template-columns:1fr 105px 55px;
            align-items:center;
            gap:8px;
            margin:8px 0;
        }

        .gas-input-row input {
            text-align:center;
        }

        #gas-message {
            white-space:pre-wrap;
            overflow-wrap:anywhere;
            padding:14px;
            background:white;
            border-radius:10px;
            font-weight:bold;
            line-height:1.6;
        }

        #gas-panel button:disabled {
            opacity:.5;
        }

    `;

    document.head.appendChild(css);

    // 작업자 추가 측정 버튼

    const openButton =
        document.createElement("button");

    openButton.id = "gas-open";
    openButton.type = "button";

    openButton.textContent =
        "＋ 추가 가스농도 측정";

    openButton.hidden = true;

    // STEP 40-2D: 작업자 주요 조치 영역에 배치 (SOS 앞).
    // 기존 연결 확인 및 표시 조건은 유지한다.
    const actions = $("actions");
    const sos = $("sosBtn");
    const dashboard = $("dashboard");

    if (actions && sos && sos.parentElement === actions) {
        actions.insertBefore(openButton, sos);
    } else if (actions) {
        actions.appendChild(openButton);
    } else if (dashboard) {
        dashboard.appendChild(openButton);
    } else {
        // 이전 버전의 HTML 구조가 바뀐 경우에도 하단으로 밀리지 않게 한다.
        document.body.prepend(openButton);
    }

    // 측정 화면

    const panel =
        document.createElement("div");

    panel.id = "gas-panel";

    panel.hidden = true;

    panel.innerHTML = `

        <section style="background:#17365d;color:white">

            <h2>KORAIL SAFE PASS 2.0</h2>

            추가 가스농도 측정 · 시험용

            <button id="gas-new-measurement"
                    type="button"
                    class="gas-blue gas-wide">
                ＋ 추가 가스농도 측정
            </button>

            <button id="gas-close"
                    class="gas-gray gas-wide">
                측정 화면 닫기
            </button>

        </section>

        <section>

            <h2>① 측정 시기 및 장소</h2>

            <select id="gas-type">

                <option value="">
                    측정 시기 선택
                </option>

                <option value="before_permit">
                    작업허가 전
                </option>

                <option value="before_start">
                    작업시작 전
                </option>

                <option value="reentry">
                    재출입
                </option>

                <option value="during_work">
                    계속 작업 중
                </option>

            </select>

            <label>측정 장소</label>

            <input id="gas-site"
                   maxlength="100"
                   placeholder="실제 측정 장소">

        </section>

        <section>

            <h2>② 측정 장비 확인</h2>

            <label>장비번호</label>

            <input id="gas-equipment"
                   maxlength="60"
                   placeholder="장비번호 입력">

            <label>측정기 모델명</label>

            <input id="gas-model"
                   maxlength="80"
                   placeholder="모델명 입력">

            <label>검·교정일자</label>

            <input id="gas-calibration"
                   type="date">

            <label>정상작동 여부</label>

            <select id="gas-operation">

                <option value="unchecked">
                    확인 필요
                </option>

                <option value="normal">
                    정상
                </option>

                <option value="abnormal">
                    비정상
                </option>

            </select>

        </section>

        <section>

            <h2>③ 측정 지점 선택</h2>

            <p>
                실제 측정한 지점만 선택하세요.
            </p>

            <div id="gas-points"></div>

            <p id="gas-point-count">
                선택한 지점: 0개
            </p>

        </section>

        <div id="gas-values"></div>

        <section>

            <p>
                측정값을 임의로 입력하거나
                다른 지점의 값으로 대체하지 마세요.
            </p>

            <button id="gas-send"
                    class="gas-blue gas-wide">

                측정 결과 전송

            </button>

            <button id="gas-reset"
                    class="gas-gray gas-wide">

                측정값 초기화

            </button>

        </section>

        <div id="gas-message"
             role="status"
             aria-live="polite">

            측정값 입력 대기 중

        </div>

    `;

    document.body.appendChild(panel);

    function message(text, danger = false) {

        const el = $("gas-message");

        el.textContent = text;

        el.style.background =
            danger ? "#b91c1c" : "white";

        el.style.color =
            danger ? "white" : "#17365d";

    }

    function credentials() {

        // 기존 worker-v3.html 연결정보 사용

        const sid =
            typeof session === "string"
                ? session
                : "";

        const tok =
            typeof token === "string"
                ? token
                : "";

        return {sid, tok};

    }

    function pointName(point) {

        const height = [

            "상부",
            "중부",
            "하부"

        ][Math.floor((point - 1) / 3)];

        const position = [

            "초입",
            "중간",
            "말단"

        ][(point - 1) % 3];

        return position + " " + height;

    }

    // 9개 측정 지점 버튼

    for (let i = 1; i <= 9; i++) {

        const button =
            document.createElement("button");

        button.id = "gas-point-" + i;

        button.className = "gas-point";

        button.textContent =
            i + "번\n" + pointName(i);

        button.style.whiteSpace = "pre-line";

        button.setAttribute(
            "aria-pressed", "false"
        );

        button.onclick = () => {

            if (busy) return;

            if (selected.has(i)) {

                if (!confirm(
                    i + "번 지점 입력값을 삭제합니까?"
                )) return;

                selected.delete(i);

                button.classList.remove("active");

                button.setAttribute(
                    "aria-pressed", "false"
                );

                $("gas-form-" + i)?.remove();

            } else {

                selected.add(i);

                button.classList.add("active");

                button.setAttribute(
                    "aria-pressed", "true"
                );

                addPointForm(i);

            }

            $("gas-point-count").textContent =
                "선택한 지점: " +
                selected.size + "개";

        };

        $("gas-points").appendChild(button);

    }

    // 지점별 입력 화면

    function addPointForm(point) {

        const section =
            document.createElement("section");

        section.id = "gas-form-" + point;

        const title =
            document.createElement("h2");

        title.textContent =
            "측정 " + point + "번 · " +
            pointName(point);

        section.appendChild(title);

        for (const gas of gases) {

            const row =
                document.createElement("div");

            row.className = "gas-input-row";

            const label =
                document.createElement("label");

            label.textContent = gas.name;

            const input =
                document.createElement("input");

            input.id =
                "gas-" + point + "-" + gas.id;

            label.htmlFor = input.id;

            input.type = "number";

            input.min = "0";

            input.step = "any";

            input.inputMode = "decimal";

            input.placeholder = "입력";

            const unit =
                document.createElement("span");

            unit.textContent = gas.unit;

input.oninput = () => {

    // 입력 도중에는 위험 상태를 확정하지 않음

    input.style.background = "white";

};

input.onchange = () => {

    let draftDanger = false;

    const warnings = [];

    for (const p of selected) {

        for (const g of gases) {

            const el = $(
                "gas-" + p + "-" + g.id
            );

            if (!el) continue;

            const raw = el.value.trim();

            const n = Number(raw);

            const danger =

                raw !== "" &&

                Number.isFinite(n) &&

                (

                    n >= g.max ||

                    (

                        g.min !== undefined &&

                        n < g.min

                    )

                );

            el.style.background =

                danger
                    ? "#fee2e2"
                    : "white";

            if (danger) {

                draftDanger = true;

                warnings.push(

                    p + "번 지점 " +

                    g.name + ": " +

                    raw + " " + g.unit

                );

            }

        }

    }

    if (draftDanger) {

        message(

            "입력된 측정값 기준 이탈\n" +

            warnings.join("\n") +

            "\n즉시 작업을 중지하고 대피하세요." +

            "\n감시인에게 직접 알리세요.",

            true

        );

    } else if (localDanger) {

        message(

            "기존 위험 또는 작업중지 상태 유지\n" +

            "임의로 작업을 재개하지 마세요.",

            true

        );

    } else {

        message(

            "측정값 입력 중\n" +

            "모든 측정값을 확인한 후 전송하세요."

        );

    }

};


            row.append(
                label,
                input,
                unit
            );

            section.appendChild(row);

        }

        $("gas-values").appendChild(section);

    }

    // 측정 화면 열기

    openButton.onclick = () => {

        const auth = credentials();

        if (!auth.sid || !auth.tok) {

            alert("작업 세션에 먼저 연결하세요.");

            return;

        }

        panel.hidden = false;

        if (localDanger) {

            message(
                "기준 이탈 감지 이력이 있습니다. " +
                "작업을 임의로 재개하지 마세요.",
                true
            );

        }

    };

    $("gas-close").onclick = () => {

        if (!busy) {
            panel.hidden = true;
        }

    };

    // 측정 결과 전송

    $("gas-send").onclick = async () => {

        if (busy) return;

        const auth = credentials();

        if (!auth.sid || !auth.tok) {

            message(
                "서버 연결정보가 없습니다.",
                true
            );

            return;

        }

        if (!selected.size) {

            message(
                "실제 측정한 지점을 선택하세요."
            );

            return;

        }

        const points = [];

        let incomplete = false;

        for (
            const point of
            [...selected].sort((a,b) => a-b)
        ) {

            const values = {};

            for (const gas of gases) {

                const raw =
                    $("gas-" + point +
                      "-" + gas.id).value;

                if (raw === "") {

                    values[gas.id] = null;

                    incomplete = true;

                } else {

                    const n = Number(raw);

                    values[gas.id] =
                        Number.isFinite(n)
                            ? n
                            : null;

                    if (
                        !Number.isFinite(n) ||
                        n < 0
                    ) {
                        incomplete = true;
                    }

                }

            }

            points.push({

                point,

                location: pointName(point),

                values

            });

        }

        const payload = {

            action: "gas_record",

            measurementType:
                $("gas-type").value,

            measurementSite:
                $("gas-site").value.trim(),

            equipment: {

                equipmentId:
                    $("gas-equipment").value.trim(),

                model:
                    $("gas-model").value.trim(),

                calibrationDate:
                    $("gas-calibration").value,

                operationStatus:
                    $("gas-operation").value

            },

            points

        };

        if (
            incomplete ||
            !payload.measurementType ||
            !payload.measurementSite ||
            !payload.equipment.equipmentId ||
            !payload.equipment.model ||
            !payload.equipment.calibrationDate ||
            payload.equipment.operationStatus !==
                "normal"
        ) {

           if (!localDanger &&

    !points.some(p =>

        gases.some(g => {

            const n = p.values[g.id];

            return n !== null &&

                Number.isFinite(n) &&

                (

                    n >= g.max ||

                    (

                        g.min !== undefined &&

                        n < g.min

                    )

                );

        })

    ) &&


                payload.equipment.operationStatus
                    !== "abnormal" &&

                !confirm(

                    "미확인 항목이 있습니다.\n" +

                    "판정 보류 기록으로 전송할까요?"

                )

            ) return;

        }

        busy = true;

        $("gas-send").disabled = true;

        $("gas-reset").disabled = true;

        $("gas-new-measurement").disabled = true;

        $("gas-close").disabled = true;

        const controller =
            new AbortController();

        const timeout = setTimeout(
            () => controller.abort(),
            10000
        );

        try {

            const response = await fetch(

                API +

                "/v3/session/" +

                encodeURIComponent(auth.sid),

                {

                    method: "POST",

                    headers: {

                        "Authorization":
                            "Bearer " + auth.tok,

                        "Content-Type":
                            "application/json"

                    },

                    body: JSON.stringify(payload),

                    cache: "no-store",

                    signal: controller.signal

                }

            );

            const data =
                await response.json();

            if (!response.ok || !data.ok) {

                throw new Error(
                    data.error ||
                    "HTTP " + response.status
                );

            }

            const record = data.latestGas;

            if (!record) {

                throw new Error(
                    "측정기록 응답 확인 불가"
                );

            }

            if (
                record.dangerous ||
                data.stopRequestedAt ||
                localDanger
            ) {

                localDanger = true;

                message(

                    "위험 또는 작업중지 상태\n" +

                    "서버 응답 수신 완료\n" +

                    "즉시 작업을 중지하고 대피하세요.\n" +

                    "감시인에게 직접 알리세요.",

                    true

                );

            } else if (

                record.status === "incomplete"

            ) {

                message(

                    "측정기록 전송 완료\n" +

                    "판정 보류: 미확인 항목 또는 " +

                    "측정 지점을 확인하세요."

                );

            } else if (

                record.status === "within_limits"

            ) {

                message(

                    "측정기록 전송 완료\n" +

                    "입력값 기준 범위 충족\n" +

                    "작업허가 또는 안전 보증이 아닙니다."

                );

            } else {

                message(

                    "서버 응답 확인 필요\n" +

                    "작업을 임의로 진행하지 마세요.",

                    true

                );

            }

        } catch (error) {

            message(

                "서버 저장 여부 확인 실패\n" +

                "감시인에게 직접 측정값을 전달하세요.\n" +

                error.message,

                true

            );

        } finally {

            clearTimeout(timeout);

            busy = false;

            $("gas-send").disabled = false;

            $("gas-reset").disabled = false;

            $("gas-new-measurement").disabled = false;

            $("gas-close").disabled = false;

        }

    };

    // 장비정보는 유지하고 측정값만 초기화

    function resetMeasurement(startNew = false) {

        if (busy) return;

        const auth = credentials();
        const login = $("login");

        if (!auth.sid || !auth.tok || !login || !login.hidden) {
            message("작업 세션에 먼저 연결하세요.", true);
            return;
        }

        const prompt = startNew
            ? "새 시험 측정을 시작할까요? 현재 입력 중인 측정값은 초기화됩니다. 서버에 저장된 측정기록과 작업중지 상태는 유지됩니다."
            : "모든 측정 지점과 입력값을 초기화합니까?";

        if (!confirm(prompt)) return;

        selected.clear();

        $("gas-values").replaceChildren();

        for (let i = 1; i <= 9; i++) {

            const btn = $("gas-point-" + i);

            btn.classList.remove("active");

            btn.setAttribute(
                "aria-pressed", "false"
            );

        }

        $("gas-point-count").textContent =
            "선택한 지점: 0개";

        message(

            localDanger

                ? "측정값 초기화 완료. " +
                  "기존 위험 및 작업중지 상태는 유지됩니다."

                : "새로운 측정값을 입력하세요.",

            localDanger

        );

        if (startNew) {
            // 새 측정에서는 측정 시기와 장비 상태를 다시 확인한다.
            // 장소, 장비번호, 모델명, 검·교정일자 및 위험 이력은 유지한다.
            $("gas-type").value = "";
            $("gas-operation").value = "unchecked";
            panel.scrollTop = 0;
        }

    }

    $("gas-reset").onclick = () => resetMeasurement(false);
    $("gas-new-measurement").onclick = () => resetMeasurement(true);

    // 기존 작업자 로그인 상태 확인
        // =====================================
    // 최초 측정정보 자동 불러오기
    // =====================================

    let gasSessionId = "";

    const infoFields = {

        "gas-site": "measurementSite",

        "gas-equipment": "equipmentId",

        "gas-model": "model",

        "gas-calibration": "calibrationDate"

    };

    const infoStatus =
        document.createElement("p");

    infoStatus.style.cssText =
        "color:#1754a1;" +
        "font-weight:bold;" +
        "line-height:1.6;";

    $("gas-site").after(infoStatus);

    async function loadInitialGasInfo() {

        const auth = credentials();

        if (!auth.sid || !auth.tok) return;

        // 다른 작업 세션으로 변경된 경우 초기화

        if (gasSessionId !== auth.sid) {

            gasSessionId = auth.sid;

            for (
                const id of Object.keys(infoFields)
            ) {
                $(id).value = "";
            }

            $("gas-type").value = "";

            selected.clear();

            $("gas-values").replaceChildren();

            for (let i = 1; i <= 9; i++) {

                const btn = $("gas-point-" + i);

                btn.classList.remove("active");

                btn.setAttribute(
                    "aria-pressed", "false"
                );

            }

            $("gas-point-count").textContent =
                "선택한 지점: 0개";

            localDanger = false;

        }

        // 장비 정상작동 여부는 매회 확인

        $("gas-operation").value = "unchecked";

        infoStatus.textContent =
            "최초 측정정보 불러오는 중...";

        const controller =
            new AbortController();

        const timeout = setTimeout(
            () => controller.abort(), 10000
        );

        try {

            const response = await fetch(

                API + "/v3/session/" +
                encodeURIComponent(auth.sid),

                {

                    method: "POST",

                    headers: {

                        "Authorization":
                            "Bearer " + auth.tok,

                        "Content-Type":
                            "application/json"

                    },

                    body: JSON.stringify({

                        action: "gas_status"

                    }),

                    cache: "no-store",

                    signal: controller.signal

                }

            );

            const data = await response.json();

            if (!response.ok || !data.ok) {

                throw new Error(
                    "측정정보 조회 실패"
                );

            }

            // 다른 세션으로 변경된 응답은 무시

            const current = credentials();

            if (
                current.sid !== auth.sid ||
                current.tok !== auth.tok
            ) return;

            const records = Array.isArray(
                data.gasRecords
            )
                ? data.gasRecords
                : [];

            // 작업허가 전 최초 측정기록 우선

            const ordered = [...records].sort(

                (a,b) =>
                    a.recordedAt - b.recordedAt

            );

            const initial = ordered.find(

                r => r.measurementType ===
                    "before_permit"

            ) || ordered[0];

            if (!initial) {

                infoStatus.textContent =
                    "최초 측정기록이 없습니다. " +
                    "장비정보를 직접 입력하세요.";

                return;

            }

            const values = {

                "gas-site":
                    initial.measurementSite || "",

                "gas-equipment":
                    initial.equipment?.equipmentId || "",

                "gas-model":
                    initial.equipment?.model || "",

                "gas-calibration":
                    initial.equipment?.calibrationDate || ""

            };

            let filled = 0;

            for (
                const [id, value]
                of Object.entries(values)
            ) {

                // 사용자가 수정한 정보는 덮어쓰지 않음

                if (!$(id).value && value) {

                    $(id).value = value;

                    filled++;

                }

            }

            infoStatus.textContent =

                filled > 0

                    ? "✓ 최초 측정정보 자동 불러오기 완료"

                    : "기존 입력정보 유지 중";

            if (
                data.stopRequestedAt ||
                data.gasAlert
            ) {

                localDanger = true;

                message(

                    "기존 위험 또는 작업중지 상태가 " +
                    "유지되고 있습니다.",

                    true

                );

            }

        } catch (error) {

            if (
                credentials().sid !== auth.sid
            ) return;

            infoStatus.textContent =
                "자동 불러오기 실패. " +
                "서버 연결 및 장비정보를 확인하세요.";

        } finally {

            clearTimeout(timeout);

        }

    }

    openButton.addEventListener(

        "click",

        () => {

            if (!panel.hidden) {

                loadInitialGasInfo();

            }

        }

    );

    // =====================================
    // 첫 번째 지점 측정값 전체 적용
    // =====================================

    const applyAll =
        document.createElement("button");

    applyAll.id = "gas-apply-all";

    applyAll.className = "gas-blue gas-wide";

    applyAll.textContent =
        "첫 번째 지점 수치 전체 적용";

    $("gas-send").before(applyAll);

    applyAll.onclick = () => {

        if (busy) return;

        if (selected.size < 2) {

            message(
                "측정 지점을 2개 이상 선택하세요."
            );

            return;

        }

        // 처음 선택한 지점을 기준으로 복사

        const points = [...selected];

        const first = points[0];

        const values = {};

        for (const gas of gases) {

            const input = $(

                "gas-" + first + "-" + gas.id

            );

            const raw = input.value;

            const n = Number(raw);

            if (

                raw === "" ||

                !Number.isFinite(n) ||

                n < 0 ||

                (gas.unit === "%" && n > 100)

            ) {

                message(

                    first + "번 지점의 " +

                    gas.name +

                    " 측정값을 확인하세요."

                );

                return;

            }

            values[gas.id] = raw;

        }

        const targets = points.slice(1);

        const confirmed = confirm(

            "기준 지점: " + first + "번\n" +

            "적용 지점: " +

            targets.join(", ") + "번\n\n" +

            "각 지점을 실제 측정했으며 " +

            "측정값이 동일합니까?\n\n" +

            "확인하면 기존 입력값을 덮어씁니다."

        );

        if (!confirmed) return;

        for (const point of targets) {

            for (const gas of gases) {

                const input = $(

                    "gas-" + point + "-" + gas.id

                );

                input.value = values[gas.id];

                // 기존 위험 판정 기능도 실행

                input.dispatchEvent(

                    new Event("change", {

                        bubbles: true

                    })

                );

            }

        }

        message(

            first + "번 지점의 수치를 " +

            targets.join(", ") +

            "번 지점에 적용했습니다.\n" +

            (

                localDanger

                    ? "위험 감지 이력이 있습니다. " +
                      "즉시 작업을 중지하고 대피하세요."

                    : "각 지점의 실제 측정값과 " +
                      "일치하는지 확인하세요."

            ),

            localDanger

        );

    };


    setInterval(() => {

        const auth = credentials();

        const login = $("login");

        const connected =

            Boolean(auth.sid && auth.tok) &&

            Boolean(login && login.hidden);

        openButton.hidden = !connected;

        if (!connected && !busy) {
            panel.hidden = true;
        }

    }, 1000);

})();



