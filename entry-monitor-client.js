/*
 * KORAIL SAFE PASS 2.0
 * 감시인 실시간 입실·퇴실 인원 관리
 * STEP 37-5 / TEST ONLY
 */

(() => {

    "use strict";

    const API =
        "https://safepass-monitor.myeongeunyang495.workers.dev";

    const $ = id =>
        document.getElementById(id);

    const LABELS = {

        not_entered:
            "입실 전",

        entry_requested:
            "입실 요청 · 확인 대기",

        inside:
            "입실 확인 · 미퇴실",

        exit_reported:
            "퇴실 신고 · 실제 확인 대기",

        exited:
            "퇴실 확인 완료",

        entry_cancelled:
            "입실 요청 취소"

    };

    function init() {

        if ($("em-panel")) return;

        const parent = $("pc-panel");

        if (!parent) {

            console.warn(
                "작업허가서 화면 연결 확인 필요"
            );

            return;

        }

        let current = null;
        let activeSession = "";
        let generation = 0;
        let lastFetched = 0;
        let busy = false;
        let stopped = null;
        let site = "";

        // ==================================
        // 1. 모바일 디자인
        // ==================================

        const style =
            document.createElement("style");

        style.textContent = `

            #em-panel {
                background:#ffffff;
                color:#17365d;
                border:1px solid #cbd5e1;
                border-radius:14px;
                padding:14px;
                margin:12px 0;
                line-height:1.6;
                overflow-wrap:anywhere;
            }

            #em-panel * {
                box-sizing:border-box;
            }

            #em-panel[hidden],
            #em-panel [hidden] {
                display:none!important;
            }

            #em-panel summary {
                font-size:21px;
                font-weight:bold;
                padding:12px 0;
                cursor:pointer;
            }

            #em-panel button {
                display:block;
                width:100%;
                min-height:54px;
                margin:8px 0;
                padding:12px;
                border:0;
                border-radius:10px;
                background:#1754a1;
                color:white;
                font-size:18px;
                font-weight:bold;
            }

            #em-panel button:disabled {
                background:#94a3b8!important;
                opacity:.7;
            }

            #em-panel .em-green {
                background:#18764c;
            }

            #em-panel .em-gray {
                background:#475569;
            }

            #em-panel .em-red {
                background:#b91c1c;
            }

            #em-panel .em-counts {
                display:grid;
                grid-template-columns:repeat(2,minmax(0,1fr));
                gap:10px;
                margin:12px 0;
            }

            #em-panel .em-count {
                padding:14px 8px;
                border:1px solid #cbd5e1;
                background:#f8fafc;
                border-radius:12px;
                text-align:center;
                font-weight:bold;
            }

            #em-panel .em-number {
                display:block;
                font-size:30px;
                line-height:1.4;
            }

            #em-inside {
                color:#b91c1c;
            }

            #em-pending {
                color:#b45309;
            }

            #em-exited {
                color:#18764c;
            }

            #em-banner {
                padding:14px;
                background:#e2e8f0;
                border-radius:10px;
                font-size:18px;
                font-weight:bold;
                white-space:pre-wrap;
            }

            #em-panel .em-worker {
                padding:14px;
                margin:10px 0;
                border:1px solid #cbd5e1;
                border-radius:12px;
                background:#f8fafc;
            }

            #em-panel .em-name {
                font-size:21px;
                font-weight:bold;
            }

            #em-panel .em-status {
                font-size:18px;
                font-weight:bold;
                margin:8px 0;
            }

            #em-panel .em-note {
                font-size:14px;
                color:#475569;
            }

            #em-panel .em-time {
                font-size:15px;
                margin:5px 0;
            }

            #em-panel textarea {
                width:100%;
                max-width:100%;
                min-height:90px;
                padding:12px;
                margin:8px 0;
                border:1px solid #94a3b8;
                border-radius:9px;
                font-size:17px;
                background:#ffffff;
                color:#17365d;
            }

            #em-panel label {
                display:flex;
                align-items:center;
                gap:10px;
                min-height:48px;
                font-size:17px;
            }

            #em-panel input[type=checkbox] {
                display:inline-block!important;
                width:26px!important;
                height:26px!important;
                min-width:26px!important;
                margin:0!important;
                flex:none;
            }

            #em-message {
                font-weight:bold;
                white-space:pre-wrap;
            }

        `;

        document.head.appendChild(style);

        // ==================================
        // 2. 감시인 화면 생성
        // ==================================

        const panel =
            document.createElement("section");

        panel.id = "em-panel";

        panel.hidden = true;

        panel.innerHTML = `

            <details id="em-details">

                <summary>
                    실시간 입실·퇴실 인원 관리
                </summary>

                <p class="em-note">
                    모의훈련 전용 · 실제 출입 승인 불가
                </p>

                <div id="em-banner">
                    서버 상태 미확인
                </div>

                <p id="em-site"></p>

                <div class="em-counts">

                    <div class="em-count">

                        등록 인원

                        <span class="em-number"
                              id="em-registered">-</span>

                    </div>

                    <div class="em-count">

                        미퇴실 인원

                        <span class="em-number"
                              id="em-inside">-</span>

                    </div>

                    <div class="em-count">

                        입실 요청

                        <span class="em-number"
                              id="em-pending">-</span>

                    </div>

                    <div class="em-count">

                        퇴실 완료

                        <span class="em-number"
                              id="em-exited">-</span>

                    </div>

                </div>

                <button type="button"
                        id="em-refresh">

                    최신 출입 상태 조회

                </button>

                <p id="em-updated"
                   class="em-note">
                    최근 조회: -
                </p>

                <div id="em-workers"></div>

                <h3>시험용 작업 종료</h3>

                <label>

                    <input type="checkbox"
                           id="em-complete-confirm">

                    전체 인원의 실제 퇴실 여부를
                    직접 확인했습니다.

                </label>

                <textarea id="em-complete-reason"
                          maxlength="500"
                          placeholder="작업 종료 확인내용을 입력하세요."></textarea>

                <button type="button"
                        id="em-complete"
                        disabled>

                    시험용 작업 종료 기록

                </button>

                <p class="em-note">

                    실제 작업 종료 및 허가서 반납은
                    별도 안전관리 절차에 따릅니다.

                </p>

                <p id="em-message"
                   role="status"
                   aria-live="polite">

                    감시인 세션 연결 대기 중

                </p>

            </details>

        `;

        parent.prepend(panel);

        // ==================================
        // 3. 기존 세션 인증
        // ==================================

        function credentials() {

            return {

                sid:typeof session === "string"
                    ? session : "",

                tok:typeof token === "string"
                    ? token : ""

            };

        }

        function connected() {

            const c = credentials();

            return Boolean(

                c.sid &&
                c.tok &&
                $("login")?.hidden

            );

        }

        function sessionKey() {

            const c = credentials();

            return c.sid + ":" + c.tok;

        }

        function message(value,error=false) {

            $("em-message").textContent = value;

            $("em-message").style.color =
                error ? "#b91c1c" : "#17365d";

        }

        function formatTime(t) {

            return Number.isFinite(t)

                ? new Date(t).toLocaleString(
                    "ko-KR",
                    {timeZone:"Asia/Seoul"}
                )

                : "-";

        }

        function fresh() {

            return lastFetched > 0 &&
                Date.now() - lastFetched < 15000;

        }

        // ==================================
        // 4. 서버 API 요청
        // ==================================

        async function request(body) {

            if (!connected()) {

                throw new Error(
                    "감시인 세션에 먼저 연결하세요."
                );

            }

            const c = credentials();

            const g = generation;

            const k = sessionKey();

            const controller =
                new AbortController();

            const timer = setTimeout(
                () => controller.abort(),
                12000
            );

            try {

                const response = await fetch(

                    API + "/v3/session/" +
                    encodeURIComponent(c.sid),

                    {

                        method:"POST",

                        headers:{

                            "Content-Type":
                                "application/json",

                            "Authorization":
                                "Bearer " + c.tok

                        },

                        body:JSON.stringify(body),

                        cache:"no-store",

                        signal:controller.signal

                    }

                );

                const data =
                    await response.json();

                if (

                    generation !== g ||
                    sessionKey() !== k ||
                    !connected()

                ) {

                    throw new Error(
                        "감시인 작업 세션이 변경되었습니다."
                    );

                }

                if (!response.ok || !data.ok) {

                    throw new Error(

                        data.error ||
                        "서버 처리 실패"

                    );

                }

                return data;

            } finally {

                clearTimeout(timer);

            }

        }

        // ==================================
        // 5. 서버 상태 검증
        // ==================================

        function validate(data) {

            const e = data.entryStatus;

            if (

                data.mode !== "TEST" ||
                data.role !== "monitor" ||
                data.sessionId !== credentials().sid ||
                !Object.hasOwn(data,"stopRequestedAt") ||
                !e ||
                e.mode !== "TEST" ||
                !Array.isArray(e.people) ||
                e.workStartAllowed !== false

            ) {

                throw new Error(
                    "시험용 감시인 출입정보 확인 실패"
                );

            }

            const ids = new Set();

            for (const w of e.people) {

                if (

                    !w.workerId ||
                    ids.has(w.workerId) ||
                    !Object.hasOwn(LABELS,w.status)

                ) {

                    throw new Error(
                        "작업자 출입기록 확인 필요"
                    );

                }

                ids.add(w.workerId);

            }

            const inside = e.people.filter(w =>

                [
                    "inside",
                    "exit_reported"
                ].includes(w.status)

            ).length;

            const pending = e.people.filter(w =>

                w.status === "entry_requested"

            ).length;

            const exited = e.people.filter(w =>

                w.status === "exited"

            ).length;

            if (

                e.registeredCount !== e.people.length ||
                e.insideCount !== inside ||
                e.pendingCount !== pending ||
                e.exitedCount !== exited

            ) {

                throw new Error(
                    "서버 인원 집계 불일치"
                );

            }

            return e;

        }

        // ==================================
        // 6. 버튼 활성화 조건
        // ==================================

        function controls() {

            const ready =

                connected() &&
                !busy &&
                fresh() &&
                Boolean(current);

            $("em-refresh").disabled =
                busy || !connected();

            panel.querySelectorAll(
                ".em-action"
            ).forEach(button => {

                button.disabled =

                    !ready ||

                    (
                        button.dataset.action ===
                            "entry_confirm" &&

                        stopped !== false
                    ) ||

                    (
                        Boolean(current?.completion) &&

                        button.dataset.action ===
                            "entry_confirm"
                    );

            });

            const canComplete =

                ready &&
                !current.completion &&
                current.registeredCount > 0 &&
                current.insideCount === 0 &&
                current.pendingCount === 0 &&
                current.exitedCount > 0 &&
                stopped === false &&
                $("em-complete-confirm").checked &&
                Boolean(
                    $("em-complete-reason").value.trim()
                );

            $("em-complete").disabled =
                !canComplete;

            if (!fresh() && !busy && connected()) {

                $("em-banner").textContent =

                    "현재 인원 상태 미확인\n" +
                    "직접 인원을 확인하세요.";

                $("em-banner").style.background =
                    "#b91c1c";

                $("em-banner").style.color =
                    "#ffffff";

                for (const id of [

                    "em-registered",
                    "em-inside",
                    "em-pending",
                    "em-exited"

                ]) {

                    $(id).textContent = "-";

                }

                $("em-complete-confirm").checked =
                    false;

                $("em-workers").replaceChildren();

            }

        }

        // ==================================
        // 7. 작업자 카드 생성
        // ==================================

        function addText(
            parent,
            className,
            value
        ) {

            const element =
                document.createElement("div");

            element.className = className;

            element.textContent = value;

            parent.appendChild(element);

            return element;

        }

        function addButton(
            parent,
            title,
            action,
            worker,
            color=""
        ) {

            const button =
                document.createElement("button");

            button.type = "button";

            button.className =
                "em-action " + color;

            button.dataset.action = action;

            button.textContent = title;

            button.onclick = () =>

                handleWorkerAction(
                    action,
                    worker
                );

            parent.appendChild(button);

        }

        function renderWorkers() {

            const area = $("em-workers");

            area.replaceChildren();

            for (const w of current.people) {

                const card =
                    document.createElement("div");

                card.className = "em-worker";

                addText(
                    card,
                    "em-name",
                    w.workerName || "성명 미확인"
                );

                const status = addText(

                    card,

                    "em-status",

                    LABELS[w.status]

                );

                status.style.color =

                    w.status === "exited"

                        ? "#18764c"

                        : [
                            "inside",
                            "exit_reported"
                          ].includes(w.status)

                            ? "#b91c1c"

                            : w.status ===
                                "entry_requested"

                                ? "#b45309"

                                : "#475569";

                addText(

                    card,

                    "em-time",

                    "입실 확인: " +
                    formatTime(w.entryAt)

                );

                addText(

                    card,

                    "em-time",

                    "퇴실 확인: " +
                    formatTime(w.exitAt)

                );

                addText(

                    card,

                    "em-note",

                    "입실 서명: " +
                    (w.entrySigned ? "등록" : "미등록") +

                    " / 퇴실 서명: " +
                    (w.exitSigned ? "등록" : "미등록")

                );

                if (w.status === "entry_requested") {

                    if (w.entrySigned) {

                        addButton(

                            card,

                            "시험용 입실 확인",

                            "entry_confirm",

                            w

                        );

                    } else {

                        addText(
                            card,
                            "em-note",
                            "입실 서명 확인 필요"
                        );

                    }

                    addButton(

                        card,

                        "입실 요청 취소",

                        "entry_cancel",

                        w,

                        "em-gray"

                    );

                }

                if (w.status === "inside") {

                    addButton(

                        card,

                        "실제 퇴실 확인 · 미신고",

                        "exit_confirm",

                        w,

                        "em-green"

                    );

                }

                if (w.status === "exit_reported") {

                    addButton(

                        card,

                        "실제 퇴실 확인",

                        "exit_confirm",

                        w,

                        "em-green"

                    );

                }

                area.appendChild(card);

            }

        }

        // ==================================
        // 8. 인원 상태 표시
        // ==================================

        function render(data) {

            const next = validate(data);

            const before = JSON.stringify({

                people:current?.people,
                completion:current?.completion,
                stopped

            });

            current = next;

            stopped =
                Boolean(data.stopRequestedAt);

            site = data.site || "";

            lastFetched = Date.now();

            const after = JSON.stringify({

                people:current.people,
                completion:current.completion,
                stopped

            });

            if (before !== after) {

                $("em-complete-confirm").checked =
                    false;

            }

            $("em-site").textContent =
                "작업개소: " + site;

            $("em-registered").textContent =
                current.registeredCount + "명";

            $("em-inside").textContent =
                current.insideCount + "명";

            $("em-pending").textContent =
                current.pendingCount + "명";

            $("em-exited").textContent =
                current.exitedCount + "명";

            $("em-updated").textContent =

                "최근 조회: " +
                formatTime(data.serverTime);

            const banner = $("em-banner");

            if (stopped) {

                banner.textContent =

                    "작업중지 상태\n" +
                    "미퇴실 기록: " +
                    current.insideCount + "명\n" +
                    "실제 대피 여부를 직접 확인하세요.";

                banner.style.background =
                    "#b91c1c";

                banner.style.color =
                    "#ffffff";

            } else if (current.insideCount > 0) {

                banner.textContent =

                    "미퇴실 기록 " +
                    current.insideCount + "명\n" +
                    "전체 퇴실 확인 전 종료 불가";

                banner.style.background =
                    "#fff3d6";

                banner.style.color =
                    "#92400e";

            } else if (current.pendingCount > 0) {

                banner.textContent =

                    "미처리 입실 요청 " +
                    current.pendingCount + "명";

                banner.style.background =
                    "#fff3d6";

                banner.style.color =
                    "#92400e";

            } else if (current.completion) {

                banner.textContent =

                    "시험용 종료 기록 완료\n" +
                    "실제 작업 종료 절차는 별도 확인";

                banner.style.background =
                    "#e2e8f0";

                banner.style.color =
                    "#17365d";

            } else {

                banner.textContent =

                    "현재 등록된 미퇴실 기록 없음\n" +
                    "실제 인원은 별도 확인";

                banner.style.background =
                    "#e2e8f0";

                banner.style.color =
                    "#17365d";

            }

            renderWorkers();

            controls();

        }

        // ==================================
        // 9. 서버 처리 공통
        // ==================================

        async function perform(
            body,
            quiet=false
        ) {

            if (busy || !connected()) return;

            busy = true;

            const g = generation;

            controls();

            try {

                if (!quiet) {

                    message("서버 처리 중...");

                }

                const data = await request(body);

                if (generation !== g) return;

                render(data);

                if (!quiet) {

                    message(
                        "서버 기록 및 상태 확인 완료"
                    );

                } else {

                    message(
                        "서버 출입기록 조회 완료"
                    );

                }

                if (
                    body.action ===
                        "entry_complete_test"
                ) {

                    $("em-complete-reason").value = "";

                    $("em-complete-confirm").checked =
                        false;

                }

            } catch (error) {

                if (generation === g) {

                    lastFetched = 0;

                    stopped = null;

                    $("em-banner").textContent =

                        "현재 상태 미확인\n" +
                        "실제 인원을 직접 확인하세요.";

                    $("em-banner").style.background =
                        "#b91c1c";

                    $("em-banner").style.color =
                        "#ffffff";

                    message(

                        error.message +

                        "\n처리 결과 확인 후 다시 진행하세요.",

                        true

                    );

                }

            } finally {

                if (generation === g) {

                    busy = false;

                    controls();

                }

            }

        }

        // ==================================
        // 10. 감시인 출입 확인
        // ==================================

        async function handleWorkerAction(
            action,
            w
        ) {

            if (

                busy ||
                !fresh() ||
                !connected() ||
                !w.recordId

            ) return;

            const g = generation;

            const k = sessionKey();

            const latest = current.people.find(

                p => p.workerId === w.workerId

            );

            if (

                !latest ||
                latest.status !== w.status ||
                latest.recordId !== w.recordId

            ) {

                message(
                    "최신 출입기록을 다시 조회하세요.",
                    true
                );

                return;

            }

            let reason = "";

            if (action === "entry_confirm") {

                if (

                    stopped !== false ||
                    current.completion ||
                    w.status !== "entry_requested" ||
                    !w.entrySigned

                ) return;

                if (!confirm(

                    w.workerName +

                    "의 시험용 입실 확인을 기록할까요?\n" +

                    "실제 출입 허가를 의미하지 않습니다."

                )) return;

            } else if (action === "entry_cancel") {

                if (
                    w.status !== "entry_requested"
                ) return;

                if (!confirm(

                    w.workerName +
                    "의 입실 요청을 취소할까요?"

                )) return;

            } else if (action === "exit_confirm") {

                if (
                    ![
                        "inside",
                        "exit_reported"
                    ].includes(w.status)
                ) return;

                if (!confirm(

                    w.workerName +

                    "의 실제 퇴실을 직접 확인했습니까?\n" +

                    "연락이나 메시지만으로 확인하지 마세요."

                )) return;

                if (w.status === "inside") {

                    const value = prompt(

                        "작업자 퇴실 신고가 없습니다.\n" +

                        "직접 확인한 퇴실 사유를 입력하세요."

                    );

                    if (value === null) return;

                    reason =
                        value.trim().slice(0,500);

                    if (!reason) {

                        message(
                            "퇴실 확인 사유가 필요합니다.",
                            true
                        );

                        return;

                    }

                }

            } else {

                return;

            }

            if (

                generation !== g ||
                sessionKey() !== k ||
                !fresh()

            ) {

                message(
                    "최신 상태를 다시 조회하세요.",
                    true
                );

                return;

            }

            await perform({

                action,

                workerId:w.workerId,

                recordId:w.recordId,

                confirmed:true,

                reason

            });

        }

        // ==================================
        // 11. 작업 종료 기록
        // ==================================

        $("em-complete-confirm").onchange =
            controls;

        $("em-complete-reason").oninput =
            controls;

        $("em-complete").onclick = async () => {

            if ($("em-complete").disabled) return;

            const reason =
                $("em-complete-reason").value.trim();

            if (!confirm(

                "전체 인원의 실제 퇴실을 확인했습니까?\n" +

                "시험용 작업 종료 기록을 저장합니다."

            )) return;

            if (!fresh() || !connected()) {

                message(
                    "최신 상태를 다시 조회하세요.",
                    true
                );

                return;

            }

            await perform({

                action:"entry_complete_test",

                confirmed:true,

                reason

            });

        };

        // ==================================
        // 12. 수동 상태 조회
        // ==================================

        $("em-refresh").onclick = () =>

            perform({

                action:"entry_status"

            });

        $("em-details").addEventListener(

            "toggle",

            () => {

                if (

                    $("em-details").open &&
                    connected() &&
                    !busy

                ) {

                    perform({

                        action:"entry_status"

                    });

                }

            }

        );

        // ==================================
        // 13. 세션 변경 감지
        // ==================================

        function tick() {

            const online = connected();

            const next = online
                ? sessionKey()
                : "";

            if (next !== activeSession) {

                activeSession = next;

                generation++;

                current = null;

                lastFetched = 0;

                busy = false;

                stopped = null;

                panel.hidden = !online;

                $("em-workers").replaceChildren();

                $("em-site").textContent = "";

                $("em-updated").textContent =
                    "최근 조회: -";

                $("em-complete-confirm").checked =
                    false;

                $("em-complete-reason").value = "";

                for (const id of [

                    "em-registered",
                    "em-inside",
                    "em-pending",
                    "em-exited"

                ]) {

                    $(id).textContent = "-";

                }

                $("em-banner").textContent =
                    "서버 상태 미확인";

                message(

                    online

                        ? "출입 상태 조회 중"

                        : "감시인 세션 연결 대기 중"

                );

                if (online) {

                    perform({

                        action:"entry_status"

                    });

                }

            }

            controls();

        }

        // ==================================
        // 14. 실시간 상태 조회
        // ==================================

        setInterval(tick,1000);

        setInterval(() => {

            if (
                connected() &&
                !busy &&
                !document.hidden
            ) {

                perform({

                    action:"entry_status"

                },true);

            }

        },5000);

        document.addEventListener(

            "visibilitychange",

            () => {

                if (document.hidden) {

                    lastFetched = 0;

                    $("em-complete-confirm").checked =
                        false;

                    controls();

                } else if (connected() && !busy) {

                    perform({

                        action:"entry_status"

                    },true);

                }

            }

        );

        window.addEventListener(

            "pagehide",

            () => {

                generation++;

                lastFetched = 0;

                busy = false;

                $("em-complete-confirm").checked =
                    false;

                controls();

            }

        );

        tick();

        controls();

    }

    if (document.readyState === "loading") {

        document.addEventListener(

            "DOMContentLoaded",

            init,

            {once:true}

        );

    } else {

        init();

    }

})();
