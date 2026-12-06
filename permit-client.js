/*
 * KORAIL SAFE PASS 2.0
 * 작업허가서 모바일 작성
 * STEP 36 / TEST VERSION
 */

(() => {

    "use strict";

    const API =
        "https://safepass-monitor.myeongeunyang495.workers.dev";

    const $ = id =>
        document.getElementById(id);

    let permit = null;
    let busy = false;
    let dirty = false;
    let activeKey = "";
    let generation = 0;

    const css = document.createElement("style");

    css.textContent = `
        #pc-panel {
            background:#edf2f7;
            color:#17365d;
            padding:14px;
            margin:14px 0;
            border-radius:14px;
            font-family:system-ui,sans-serif;
        }

        #pc-panel * {
            box-sizing:border-box;
        }

        #pc-panel[hidden],
        #pc-panel [hidden] {
            display:none !important;
        }

        #pc-panel section {
            background:white;
            border-radius:12px;
            padding:16px;
            margin:12px 0;
        }

        #pc-panel h2 {
            font-size:23px;
            margin:0 0 12px;
        }

        #pc-panel h3 {
            font-size:20px;
        }

        #pc-panel label {
            display:block;
            margin:12px 0 5px;
            font-weight:bold;
        }

        #pc-panel input,
        #pc-panel select,
        #pc-panel textarea {
            width:100%;
            min-height:52px;
            padding:12px;
            font-size:18px;
            border:1px solid #94a3b8;
            border-radius:8px;
            background:white;
            color:#17365d;
        }

        #pc-panel textarea {
            min-height:100px;
        }

        #pc-panel button {
            min-height:54px;
            width:100%;
            padding:12px;
            margin:6px 0;
            border:0;
            border-radius:9px;
            font-size:18px;
            font-weight:bold;
            background:#1754a1;
            color:white;
        }

        #pc-panel button:disabled {
            opacity:.5;
        }

        .pc-check-item {
            padding:14px;
            margin:10px 0;
            border:1px solid #cbd5e1;
            border-radius:10px;
            line-height:1.7;
        }

        .pc-buttons {
            display:grid;
            grid-template-columns:1fr 1fr;
            gap:8px;
        }

        #pc-panel .pc-gray {
            background:#64748b;
        }

        #pc-panel .pc-green {
            background:#18764c;
        }

        #pc-panel .pc-off {
            background:#e2e8f0;
            color:#17365d;
        }

        #pc-panel .pc-selected {
            background:#1754a1;
            color:white;
        }

        #pc-message {
            padding:12px;
            font-weight:bold;
            white-space:pre-wrap;
            overflow-wrap:anywhere;
        }

        #pc-number {
            background:#f1f5f9;
            border-radius:8px;
            padding:14px;
            font-weight:bold;
            overflow-wrap:anywhere;
        }
    `;

    document.head.appendChild(css);

    const panel = document.createElement("section");

    panel.id = "pc-panel";
    panel.hidden = true;

    panel.innerHTML = `

        <h2>밀폐공간작업 출입 허가서</h2>

        <p>코레일 표준서식 · 시험용</p>

        <button id="pc-load">
            작업허가서 작성 / 불러오기
        </button>

        <div id="pc-editor" hidden>

            <section>

                <h3>① 작업 기본정보</h3>

                <label>허가번호</label>

                <div id="pc-number">
                    최종 승인 후 자동 발급
                </div>

                <label for="pc-dept">
                    작업소속
                </label>

                <input id="pc-dept"
                       maxlength="100"
                       placeholder="예: 영등포건축사업소">

                <label for="pc-dept-id">
                    소속코드 (시험용)
                </label>

                <input id="pc-dept-id"
                       maxlength="100"
                       placeholder="시험용 고유 소속코드">

                <label for="pc-app-dept">
                    신청자 부서명
                </label>

                <input id="pc-app-dept"
                       maxlength="100">

                <label for="pc-position">
                    신청자 직책
                </label>

                <input id="pc-position"
                       maxlength="50">

                <label for="pc-name">
                    신청자 성명
                </label>

                <input id="pc-name"
                       maxlength="50">

                <label for="pc-start">
                    작업 시작시간
                </label>

                <input id="pc-start"
                       type="datetime-local">

                <label for="pc-end">
                    작업 종료시간
                </label>

                <input id="pc-end"
                       type="datetime-local">

                <label for="pc-site">
                    작업장소
                </label>

                <input id="pc-site"
                       maxlength="200">

                <label for="pc-description">
                    작업내용
                </label>

                <textarea id="pc-description"
                          maxlength="1000"></textarea>

                <label for="pc-contact">
                    내부 연락방법
                </label>

                <input id="pc-contact"
                       maxlength="200"
                       placeholder="전화 또는 무선기기">

            </section>

            <section>

                <h3>② 안전보건조치 요구사항</h3>

                <p id="pc-progress">
                    확인 대기 중
                </p>

                <button id="pc-all-required">
                    전체 필요 선택
                </button>

                <button id="pc-all-confirmed"
                        class="pc-green">
                    필요 항목 전체 확인
                </button>

                <div id="pc-checklist"></div>

            </section>

            <section>

                <h3>③ 환기 실시 여부</h3>

                <select id="pc-ventilation">

                    <option value="unchecked">
                        선택하세요
                    </option>

                    <option value="not_performed">
                        미실시
                    </option>

                    <option value="under_30">
                        30분 미만
                    </option>

                    <option value="30_or_more">
                        30분 이상
                    </option>

                </select>

                <label for="pc-vent-min">
                    환기 실시시간 (분)
                </label>

                <input id="pc-vent-min"
                       type="number"
                       min="0"
                       step="1">

                <label for="pc-vent-notes">
                    환기 관련 특이사항
                </label>

                <textarea id="pc-vent-notes"
                          maxlength="300"></textarea>

            </section>

            <section>

                <h3>④ 특별조치 필요사항</h3>

                <textarea id="pc-special"
                          maxlength="1000"></textarea>

            </section>

            <button id="pc-save"
                    class="pc-green">
                작업허가서 임시저장
            </button>

            <button id="pc-reload"
                    class="pc-gray">
                서버 저장정보 다시 불러오기
            </button>

            <p>
                임시저장은 작업허가가 아닙니다.
                전자서명과 최종 승인 절차가 필요합니다.
            </p>

        </div>

        <div id="pc-message"
             role="status"
             aria-live="polite">
            작업 세션 연결 대기 중
        </div>

    `;

    document.body.appendChild(panel);

    function credentials() {

        return {

            sid: typeof session === "string"
                ? session : "",

            tok: typeof token === "string"
                ? token : ""

        };

    }

    function key() {

        const auth = credentials();

        return auth.sid + ":" + auth.tok;

    }

    function connected() {

        const auth = credentials();

        return Boolean(

            auth.sid &&
            auth.tok &&
            $("login")?.hidden

        );

    }

    function message(text, error = false) {

        $("pc-message").textContent = text;

        $("pc-message").style.color =
            error ? "#b91c1c" : "#17365d";

    }

    function lock(value) {

        busy = value;

        for (const el of panel.querySelectorAll(
            "input,textarea,select,button"
        )) {

            el.disabled = value;

        }

        if (!value && permit?.status !== "draft") {

            for (const el of $("pc-editor")
                .querySelectorAll(
                    "input,textarea,select,button"
                )) {

                el.disabled = true;

            }

            $("pc-reload").disabled = false;

        }

    }

    async function request(body) {

        const auth = credentials();

        const requestKey = key();

        const requestGeneration = generation;

        const controller = new AbortController();

        const timeout = setTimeout(

            () => controller.abort(),

            15000

        );

        try {

            if (!connected()) {

                throw new Error(
                    "작업 세션 연결이 필요합니다."
                );

            }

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

                    body:JSON.stringify(body),

                    cache:"no-store",

                    signal:controller.signal

                }

            );

            const data = await response.json();

            if (

                generation !== requestGeneration ||

                key() !== requestKey ||

                !connected()

            ) {

                throw new Error("SESSION_CHANGED");

            }

            if (!response.ok || !data.ok) {

                throw new Error(
                    data.error ||
                    "HTTP " + response.status
                );

            }

            if (

                data.role !== "monitor" ||

                !data.permitStatus

            ) {

                throw new Error(
                    "허가서 조회 권한 또는 응답 확인 필요"
                );

            }

            return data;

        } finally {

            clearTimeout(timeout);

        }

    }

    function create(tag, text, cls) {

        const el = document.createElement(tag);

        if (text !== undefined) {

            el.textContent = text;

        }

        if (cls) el.className = cls;

        return el;

    }

    // 한국시간으로 작업일시 표시

    function dateInput(value) {

        if (!Number.isFinite(value)) return "";

        const date = new Date(
            value + 9 * 60 * 60 * 1000
        );

        return date.toISOString().slice(0,16);

    }

    function parseDate(value) {

        if (!value) return null;

        const result = Date.parse(
            value + ":00+09:00"
        );

        return Number.isFinite(result)
            ? result : null;

    }

    function setValue(id, value) {

        $(id).value = value ?? "";

    }

    function updateProgress() {

        const list = permit?.checklist || [];

        const confirmed = list.filter(

            item =>
                item.required === true &&
                item.confirmed === true

        ).length;

        const excluded = list.filter(

            item =>
                !item.mandatory &&
                item.required === false &&
                item.notApplicableReason.trim()

        ).length;

        $("pc-progress").textContent =

            "확인 완료 " + confirmed + "개 / " +

            "해당 없음 " + excluded + "개 / " +

            "전체 " + list.length + "개";

    }

    // ====================================
    // 안전보건조치 16개 항목 표시
    // ====================================

    function renderChecklist() {

        const box = $("pc-checklist");

        box.replaceChildren();

        let previousGroup = "";

        for (const item of permit.checklist) {

            if (previousGroup !== item.group) {

                box.append(
                    create("h3", item.group)
                );

                previousGroup = item.group;

            }

            const card = create(
                "div",
                undefined,
                "pc-check-item"
            );

            card.append(
                create("strong", item.text)
            );

            const buttons = create(
                "div",
                undefined,
                "pc-buttons"
            );

            const required = create(

                "button",

                item.required === true
                    ? "✓ 필요"
                    : "필요",

                item.required === true
                    ? "pc-selected"
                    : "pc-off"

            );

            const confirmed = create(

                "button",

                item.confirmed
                    ? "✓ 확인완료"
                    : "확인",

                item.confirmed
                    ? "pc-green"
                    : "pc-off"

            );

            required.onclick = () => {

                if (busy) return;

                item.required = true;

                item.notApplicableReason = "";

                dirty = true;

                renderChecklist();

            };

            confirmed.onclick = () => {

                if (busy) return;

                if (item.required !== true) {

                    message(
                        "먼저 필요 여부를 선택하세요.",
                        true
                    );

                    return;

                }

                item.confirmed = !item.confirmed;

                dirty = true;

                renderChecklist();

            };

            buttons.append(required, confirmed);

            card.appendChild(buttons);

            if (!item.mandatory) {

                const excluded = create(

                    "button",

                    item.required === false
                        ? "✓ 해당 없음"
                        : "해당 없음",

                    item.required === false
                        ? "pc-selected"
                        : "pc-off"

                );

                excluded.onclick = () => {

                    if (busy) return;

                    item.required = false;

                    item.confirmed = false;

                    dirty = true;

                    renderChecklist();

                };

                card.appendChild(excluded);

                if (item.required === false) {

                    const reason =
                        document.createElement("textarea");

                    reason.placeholder =
                        "해당 없음 사유 입력";

                    reason.maxLength = 300;

                    reason.value =
                        item.notApplicableReason || "";

                    reason.oninput = () => {

                        item.notApplicableReason =
                            reason.value;

                        dirty = true;

                        updateProgress();

                    };

                    card.appendChild(reason);

                }

            }

            box.appendChild(card);

        }

        updateProgress();

    }

    // ====================================
    // 서버에서 저장정보 불러오기
    // ====================================

    function renderPermit(data) {

        permit = structuredClone(
            data.permitStatus.permit
        );

        if (!permit) {

            throw new Error(
                "허가서 기록이 없습니다."
            );

        }

        $("pc-editor").hidden = false;

        $("pc-number").textContent =

            permit.permitNumber ||

            "최종 승인 후 자동 발급";

        setValue(
            "pc-dept", permit.departmentName
        );

        setValue(
            "pc-dept-id", permit.departmentId
        );

        setValue(
            "pc-app-dept",
            permit.applicant?.department
        );

        setValue(
            "pc-position",
            permit.applicant?.position
        );

        setValue(
            "pc-name",
            permit.applicant?.name
        );

        setValue(
            "pc-start",
            dateInput(permit.work?.startAt)
        );

        setValue(
            "pc-end",
            dateInput(permit.work?.endAt)
        );

        setValue(
            "pc-site",
            permit.work?.site || data.site || ""
        );

        setValue(
            "pc-description",
            permit.work?.description
        );

        setValue(
            "pc-contact",
            permit.work?.communicationMethod
        );

        setValue(
            "pc-ventilation",
            permit.ventilation?.status ||
            "unchecked"
        );

        setValue(
            "pc-vent-min",
            permit.ventilation?.durationMinutes
        );

        setValue(
            "pc-vent-notes",
            permit.ventilation?.notes
        );

        setValue(
            "pc-special",
            permit.specialMeasures
        );

        renderChecklist();

        dirty = false;

    }

    async function loadPermit() {

        if (busy) return;

        if (dirty && !confirm(

            "저장하지 않은 변경사항이 있습니다.\n" +

            "서버 저장정보를 다시 불러올까요?"

        )) return;

        const current = generation;

        lock(true);

        try {

            message("작업허가서 불러오는 중...");

            const data = await request({

                action:"permit_create"

            });

            renderPermit(data);

            message(
                "작업허가서 조회 완료 · 임시작성 단계"
            );

        } catch (error) {

            if (current === generation) {

                message(error.message, true);

            }

        } finally {

            if (current === generation) {

                lock(false);

            }

        }

    }

    $("pc-load").onclick = loadPermit;

    $("pc-reload").onclick = loadPermit;

    // 신청부서 자동 입력
    // 실제 소속 매핑은 통합 단계에서 적용

    $("pc-dept").addEventListener(

        "change",

        () => {

            if (!$("pc-app-dept").value) {

                $("pc-app-dept").value =
                    $("pc-dept").value.trim();

            }

        }

    );

    // ====================================
    // 전체 선택 기능
    // ====================================

    $("pc-all-required").onclick = () => {

        if (busy || !permit) return;

        for (const item of permit.checklist) {

            item.required = true;

            item.notApplicableReason = "";

        }

        dirty = true;

        renderChecklist();

    };

    $("pc-all-confirmed").onclick = () => {

        if (busy || !permit) return;

        if (!confirm(

            "필요로 선택한 모든 항목에 대해\n" +

            "실제 안전조치를 완료하고 확인했습니까?\n\n" +

            "미조치 항목이 있으면 취소 후 개별 확인하세요."

        )) return;

        for (const item of permit.checklist) {

            if (item.required === true) {

                item.confirmed = true;

            }

        }

        dirty = true;

        renderChecklist();

    };

    // ====================================
    // 서버 임시저장
    // ====================================

    $("pc-save").onclick = async () => {

        if (busy || !permit) return;

        if (permit.status !== "draft") return;

        const start = parseDate(
            $("pc-start").value
        );

        const end = parseDate(
            $("pc-end").value
        );

        if (

            start !== null &&
            end !== null &&

            (
                end <= start ||
                end - start > 8 * 60 * 60 * 1000
            )

        ) {

            message(

                "작업시간은 시작시간 이후부터 " +

                "최대 8시간 이내로 입력하세요.",

                true

            );

            return;

        }

        const ventilation =
            $("pc-ventilation").value;

        const rawMinutes =
            $("pc-vent-min").value;

        const minutes = rawMinutes === ""
            ? null : Number(rawMinutes);

        if (

            minutes !== null &&

            (
                !Number.isInteger(minutes) ||
                minutes < 0
            )

        ) {

            message(
                "환기 실시시간을 확인하세요.",
                true
            );

            return;

        }

        if (

            (ventilation === "not_performed" &&
                minutes !== null &&
                minutes !== 0) ||

            (ventilation === "under_30" &&
                (minutes === null ||
                 minutes <= 0 ||
                 minutes >= 30)) ||

            (ventilation === "30_or_more" &&
                (minutes === null ||
                 minutes < 30))

        ) {

            message(

                "환기 실시 여부와 입력한 시간이 " +

                "일치하지 않습니다.",

                true

            );

            return;

        }

        if (

            ventilation === "not_performed" ||

            ventilation === "unchecked"

        ) {

            const item = permit.checklist.find(
                c => c.id === "ventilation"
            );

            if (item) item.confirmed = false;

            renderChecklist();

        }

        const payload = {

            action:"permit_update",

            revision:permit.revision,

            data: {

                departmentId:
                    $("pc-dept-id").value.trim(),

                departmentName:
                    $("pc-dept").value.trim(),

                applicant: {

                    department:
                        $("pc-app-dept").value.trim(),

                    position:
                        $("pc-position").value.trim(),

                    name:
                        $("pc-name").value.trim()

                },

                work: {

                    site:
                        $("pc-site").value.trim(),

                    description:
                        $("pc-description").value.trim(),

                    communicationMethod:
                        $("pc-contact").value.trim(),

                    startAt:start,

                    endAt:end

                },

                checklist:permit.checklist.map(

                    item => ({

                        id:item.id,

                        required:item.required,

                        confirmed:item.confirmed,

                        notApplicableReason:
                            item.notApplicableReason

                    })

                ),

                ventilation: {

                    status:ventilation,

                    durationMinutes:minutes,

                    notes:
                        $("pc-vent-notes").value.trim()

                },

                specialMeasures:
                    $("pc-special").value.trim()

            }

        };

        const current = generation;

        lock(true);

        try {

            message("서버 임시저장 중...");

            const data = await request(payload);

            renderPermit(data);

            const validation =
                data.permitStatus.validation;

            const basicCount =
                validation?.basicIssues?.length;

            const checkCount =
                validation?.checklist?.issueCount;

            message(

                "작업허가서 임시저장 완료\n" +

                "기본정보 미확인: " +

                (basicCount ?? "확인 불가") + "개\n" +

                "안전보건조치 미확인: " +

                (checkCount ?? "확인 불가") + "개\n" +

                "현재 상태: 작업허가 전"

            );

        } catch (error) {

            if (current === generation) {

                message(

                    "저장 여부 확인 실패\n" +

                    error.message +

                    "\n서버 저장정보를 확인하세요.",

                    true

                );

            }

        } finally {

            if (current === generation) {

                lock(false);

            }

        }

    };

    panel.addEventListener("input", () => {

        if (permit) dirty = true;

    });

    panel.addEventListener("change", () => {

        if (permit) dirty = true;

    });

    window.addEventListener("beforeunload", e => {

        if (dirty) {

            e.preventDefault();

            e.returnValue = "";

        }

    });

    // ====================================
    // 기존 감시인 로그인 연동
    // ====================================

    setInterval(() => {

        const online = connected();

        const currentKey = online ? key() : "";

        panel.hidden = !online;

        if (currentKey !== activeKey) {

            generation++;

            activeKey = currentKey;

            permit = null;

            dirty = false;

            busy = false;

            $("pc-editor").hidden = true;

            $("pc-checklist").replaceChildren();

            $("pc-load").disabled = false;

            for (const field of panel.querySelectorAll(
                "input,textarea,select"
            )) {

                field.value = "";

            }

            message(

                online
                    ? "작업허가서 작성 준비 완료"
                    : "작업 세션 연결 대기 중"

            );

        }

    }, 1000);

})();
