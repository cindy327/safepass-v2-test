/*
 * KORAIL SAFE PASS 2.0
 * 허가번호 조회 및 수정 관리
 * STEP 36-2 / TEST VERSION
 */

(() => {

    "use strict";

    const API =
        "https://safepass-monitor.myeongeunyang495.workers.dev";

    const $ = id =>
        document.getElementById(id);

    const parent = $("pc-panel");

    if (!parent || $("pn-panel")) return;

    let record = null;
    let stats = null;
    let busy = false;
    let editing = false;
    let activeKey = "";
    let generation = 0;

    // =====================================
    // 화면 디자인
    // =====================================

    const css = document.createElement("style");

    css.textContent = `

        #pn-panel {

            background:white;
            border:1px solid #cbd5e1;
            border-radius:12px;
            padding:16px;
            margin:12px 0;
            color:#17365d;

        }

        #pn-panel [hidden] {

            display:none !important;

        }

        #pn-current-number {

            background:#edf2f7;
            color:#1754a1;
            font-size:23px;
            font-weight:bold;
            padding:16px;
            border-radius:10px;
            overflow-wrap:anywhere;
            margin:10px 0;

        }

        #pn-stats {

            display:grid;
            grid-template-columns:
                repeat(2,minmax(0,1fr));
            gap:8px;
            margin:12px 0;

        }

        .pn-stat {

            background:#f1f5f9;
            border-radius:10px;
            padding:14px;
            text-align:center;

        }

        .pn-stat-value {

            font-size:28px;
            font-weight:bold;
            margin:8px 0;

        }

        #pn-panel button {

            width:100%;
            min-height:54px;
            border:0;
            border-radius:9px;
            background:#1754a1;
            color:white;
            font-size:18px;
            font-weight:bold;
            margin:6px 0;
            padding:12px;

        }

        #pn-panel button:disabled {

            opacity:.45;

        }

        #pn-panel .pn-green {

            background:#18764c;

        }

        #pn-panel .pn-gray {

            background:#64748b;

        }

        #pn-panel input,
        #pn-panel textarea {

            width:100%;
            min-height:52px;
            font-size:18px;
            padding:12px;
            border:1px solid #94a3b8;
            border-radius:8px;

        }

        #pn-panel textarea {

            min-height:100px;

        }

        #pn-panel label {

            display:block;
            font-weight:bold;
            margin:12px 0 6px;

        }

        .pn-history-item {

            background:#f1f5f9;
            padding:14px;
            border-radius:10px;
            margin:8px 0;
            line-height:1.7;
            white-space:pre-wrap;
            overflow-wrap:anywhere;

        }

        #pn-message {

            font-weight:bold;
            line-height:1.7;
            white-space:pre-wrap;
            overflow-wrap:anywhere;

        }

        #pn-panel details {

            margin-top:14px;

        }

        #pn-panel summary {

            font-weight:bold;
            padding:12px 0;
            cursor:pointer;

        }

    `;

    document.head.appendChild(css);

    // =====================================
    // 허가번호 관리 화면 생성
    // =====================================

    const panel = document.createElement("div");

    panel.id = "pn-panel";

    panel.innerHTML = `

        <h2>허가번호 발급 관리</h2>

        <button id="pn-refresh">

            최신 허가번호 및 발급현황 조회

        </button>

        <div id="pn-result" hidden>

            <p id="pn-status"></p>

            <label>현재 허가번호</label>

            <div id="pn-current-number">-</div>

            <div id="pn-stats">

                <div class="pn-stat">

                    <div id="pn-year">

                        연간 실제 발급 건수

                    </div>

                    <div id="pn-count"
                         class="pn-stat-value">

                        -

                    </div>

                </div>

                <div class="pn-stat">

                    자동 발급 순번

                    <div id="pn-sequence"
                         class="pn-stat-value">

                        -

                    </div>

                </div>

            </div>

            <button id="pn-edit">

                허가번호 수정

            </button>

            <div id="pn-editor" hidden>

                <label for="pn-new-number">

                    변경할 허가번호

                </label>

                <input id="pn-new-number"
                       maxlength="150"
                       autocomplete="off">

                <label for="pn-reason">

                    수정 사유 (필수)

                </label>

                <textarea id="pn-reason"
                          maxlength="500"
                          placeholder="번호 수정 사유 입력">
                </textarea>

                <label for="pn-admin-key">

                    관리자 시험용 인증키

                </label>

                <input id="pn-admin-key"
                       type="password"
                       autocomplete="off"
                       placeholder="관리자 인증키 입력">

                <button id="pn-save"
                        class="pn-green">

                    변경번호 저장

                </button>

                <button id="pn-cancel"
                        class="pn-gray">

                    수정 취소

                </button>

            </div>

            <details>

                <summary>

                    허가번호 수정이력

                </summary>

                <div id="pn-history"></div>

            </details>

        </div>

        <p id="pn-message"
           role="status"
           aria-live="polite">

            허가번호 조회 대기 중

        </p>

        <p style="font-size:14px;color:#64748b">

            허가번호 수정은 실제 연간 발급 건수에
            영향을 주지 않습니다.
            번호 발급은 작업 개시 승인이 아닙니다.

        </p>

    `;

    // 작업허가서 작성 버튼 바로 위에 배치

    const loadButton = $("pc-load");

    if (loadButton &&
        loadButton.parentElement === parent) {

        parent.insertBefore(panel,loadButton);

    } else {

        parent.prepend(panel);

    }

    // =====================================
    // 기존 세션 연결
    // =====================================

    function credentials() {

        return {

            sid:typeof session === "string"
                ? session : "",

            tok:typeof token === "string"
                ? token : ""

        };

    }

    function connected() {

        const a = credentials();

        return Boolean(

            a.sid &&
            a.tok &&
            $("login")?.hidden

        );

    }

    function key() {

        const a = credentials();

        return a.sid + ":" + a.tok;

    }

    function message(text,error=false) {

        $("pn-message").textContent = text;

        $("pn-message").style.color =
            error ? "#b91c1c" : "#17365d";

    }

    function formatTime(value) {

        if (!Number.isFinite(value)) {

            return "-";

        }

        return new Date(value).toLocaleString(

            "ko-KR",

            {timeZone:"Asia/Seoul"}

        );

    }

    // =====================================
    // 서버 API 요청
    // =====================================

    async function request(body,admin=false) {

        if (!connected()) {

            throw new Error(
                "작업 세션에 먼저 연결하세요."
            );

        }

        const a = credentials();

        const auth = admin

            ? $("pn-admin-key").value.trim()

            : a.tok;

        if (!auth) {

            throw new Error(
                "관리자 인증키를 입력하세요."
            );

        }

        const current = generation;

        const requestKey = key();

        const controller = new AbortController();

        const timeout = setTimeout(

            () => controller.abort(),

            15000

        );

        try {

            const response = await fetch(

                API + "/v3/approval/" +

                encodeURIComponent(a.sid),

                {

                    method:"POST",

                    headers:{

                        "Authorization":
                            "Bearer " + auth,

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

                current !== generation ||

                requestKey !== key() ||

                !connected()

            ) {

                throw new Error("SESSION_CHANGED");

            }

            if (!response.ok || !data.ok) {

                const error = new Error(

                    data.error ||
                    "HTTP " + response.status

                );

                error.data = data;

                throw error;

            }

            return data;

        } finally {

            clearTimeout(timeout);

        }

    }

    // =====================================
    // 화면 상태 및 버튼 관리
    // =====================================

    function updateButtons() {

        $("pn-refresh").disabled = busy;

        $("pn-edit").disabled =

            busy || !record || editing;

        $("pn-save").disabled =

            busy || !record || !editing;

        $("pn-cancel").disabled = busy;

        for (const id of [

            "pn-new-number",
            "pn-reason",
            "pn-admin-key"

        ]) {

            $(id).disabled = busy;

        }

    }

    function lock(value) {

        busy = value;

        updateButtons();

    }

    function closeEditor() {

        editing = false;

        $("pn-editor").hidden = true;

        $("pn-new-number").value = "";

        $("pn-reason").value = "";

        $("pn-admin-key").value = "";

        updateButtons();

    }

    function clearResult() {

        record = null;

        stats = null;

        closeEditor();

        $("pn-result").hidden = true;

        $("pn-current-number").textContent = "-";

        $("pn-count").textContent = "-";

        $("pn-sequence").textContent = "-";

        $("pn-history").replaceChildren();

    }

    // =====================================
    // 허가번호 및 발급 건수 표시
    // =====================================

    function render(data) {

        if (

            !data.record ||

            typeof data.record.permitNumber !==
                "string" ||

            !Number.isInteger(
                data.record.revision
            )

        ) {

            throw new Error(
                "허가번호 서버 응답 확인이 필요합니다."
            );

        }

        record = data.record;

        stats = data.stats;

        $("pn-result").hidden = false;

        $("pn-status").textContent =

            "서버 발급정보 확인 완료";

        $("pn-status").style.color = "#18764c";

        $("pn-current-number").textContent =
            record.permitNumber;

        $("pn-year").textContent =

            record.permitYear +
            "년 실제 발급 건수";

        $("pn-count").textContent =

            stats?.ok === true &&

            Number.isInteger(stats.issuedCount)

                ? stats.issuedCount + "건"

                : "조회 불가";

        $("pn-sequence").textContent =

            Number.isInteger(record.annualSequence)

                ? String(record.annualSequence)
                    .padStart(4,"0")

                : "-";

        // 기존 작업허가서 번호 표시 연동
        // 서버에 저장된 번호만 사용

        if (

            $("pc-number") &&

            !$("pc-editor")?.hidden

        ) {

            $("pc-number").textContent =
                record.permitNumber;

        }

        // 허가번호 수정이력

        const history = $("pn-history");

        history.replaceChildren();

        const first = document.createElement("div");

        first.className = "pn-history-item";

        first.textContent =

            "최초 자동 발급번호\n" +

            (
                record.originalPermitNumber ||
                record.permitNumber
            );

        history.appendChild(first);

        const logs = Array.isArray(
            record.numberHistory
        )

            ? record.numberHistory

            : [];

        if (!logs.length) {

            const empty =
                document.createElement("p");

            empty.textContent = "수정이력 없음";

            history.appendChild(empty);

        }

        logs.forEach((item,index) => {

            const row =
                document.createElement("div");

            row.className = "pn-history-item";

            row.textContent =

                (index + 1) + "차 수정\n" +

                "변경 전: " + item.before + "\n" +

                "변경 후: " + item.after + "\n" +

                "수정 사유: " + item.reason + "\n" +

                "수정자: " +
                    (item.changedBy || "-") + "\n" +

                "수정시간: " +
                    formatTime(item.changedAt);

            history.appendChild(row);

        });

        updateButtons();

    }

    // =====================================
    // 서버 허가번호 조회
    // =====================================

    async function refresh() {

        if (busy || !connected()) return;

        if (

            editing &&

            !confirm(
                "작성 중인 수정사항을 취소하고 조회할까요?"
            )

        ) return;

        const current = generation;

        clearResult();

        lock(true);

        try {

            message("허가번호 조회 중...");

            const data = await request({

                action:"number_status"

            });

            render(data);

            message("최신 허가번호 조회 완료");

        } catch (error) {

            if (current === generation) {

                clearResult();

                message(

                    "허가번호 조회 결과 미확인\n" +

                    error.message +

                    "\n최종 결재 및 발급 상태를 확인하세요.",

                    true

                );

            }

        } finally {

            if (current === generation) {

                lock(false);

            }

        }

    }

    $("pn-refresh").onclick = refresh;

    // =====================================
    // 수정 화면 열기
    // =====================================

    $("pn-edit").onclick = () => {

        if (!record || busy) return;

        editing = true;

        $("pn-editor").hidden = false;

        $("pn-new-number").value =
            record.permitNumber;

        $("pn-reason").value = "";

        $("pn-admin-key").value = "";

        updateButtons();

    };

    $("pn-cancel").onclick = closeEditor;

    // =====================================
    // 허가번호 수정 저장
    // =====================================

    $("pn-save").onclick = async () => {

        if (busy || !editing || !record) return;

        const newNumber =
            $("pn-new-number").value.trim();

        const reason =
            $("pn-reason").value.trim();

        const adminKey =
            $("pn-admin-key").value.trim();

        if (!newNumber || !reason || !adminKey) {

            message(

                "변경번호, 수정 사유 및 " +

                "관리자 인증키를 모두 입력하세요.",

                true

            );

            return;

        }

        if (newNumber === record.permitNumber) {

            message(
                "변경된 허가번호가 없습니다.",
                true
            );

            return;

        }

        if (!confirm(

            "허가번호를 변경하시겠습니까?\n\n" +

            "변경 전: " +
                record.permitNumber + "\n" +

            "변경 후: " + newNumber + "\n\n" +

            "실제 연간 발급 건수는 변경되지 않습니다."

        )) return;

        const current = generation;

        lock(true);

        try {

            message("변경번호 서버 저장 중...");

            const data = await request({

                action:"number_edit",

                revision:record.revision,

                newNumber,

                reason

            },true);

            render(data);

            closeEditor();

            message(

                "허가번호 수정 완료\n" +

                "실제 발급 건수는 유지됩니다.\n" +

                "수정이력이 서버에 저장되었습니다."

            );

        } catch (error) {

            if (current === generation) {

                clearResult();

                message(

                    "허가번호 수정 결과 미확인\n" +

                    error.message +

                    "\n중복 저장 방지를 위해 " +

                    "최신 허가번호를 다시 조회하세요.",

                    true

                );

            }

        } finally {

            if (current === generation) {

                $("pn-admin-key").value = "";

                lock(false);

            }

        }

    };

    // =====================================
    // 세션 변경 시 기존 정보 제거
    // =====================================

    setInterval(() => {

        const online = connected();

        const currentKey = online
            ? key()
            : "";

        if (currentKey !== activeKey) {

            activeKey = currentKey;

            generation++;

            busy = false;

            clearResult();

            message(

                online

                    ? "허가번호 조회 준비 완료"

                    : "작업 세션 연결 대기 중"

            );

        }

    },500);

    window.addEventListener("pagehide",() => {

        $("pn-admin-key").value = "";

    });

    updateButtons();

})();
