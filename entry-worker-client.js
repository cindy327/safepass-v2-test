/*
 * KORAIL SAFE PASS 2.0
 * 작업자 입실·퇴실 전자서명
 * STEP 37-4 / TEST ONLY
 */

(() => {

    "use strict";

    const API =
        "https://safepass-monitor.myeongeunyang495.workers.dev";

    const $ = id =>
        document.getElementById(id);

    function init() {

        if ($("ew-panel")) return;

        const login = $("login");

        if (!login) {
            console.warn("기존 로그인 화면 확인 필요");
            return;
        }

        let current = null;
        let busy = false;
        let mode = "";
        let generation = 0;
        let activeSession = "";
        let lastFetched = 0;
        let stopped = null;
        let completed = false;
        let drawing = false;
        let hasInk = false;
        let pointerId = null;

        // ==================================
        // 1. 모바일 화면 디자인
        // ==================================

        const style =
            document.createElement("style");

        style.textContent = `

            #ew-panel {
                background:white;
                color:#17365d;
                border:1px solid #cbd5e1;
                border-radius:14px;
                padding:15px;
                margin:12px 0;
                line-height:1.6;
            }

            #ew-panel * {
                box-sizing:border-box;
            }

            #ew-panel[hidden],
            #ew-panel [hidden] {
                display:none!important;
            }

            #ew-panel h2 {
                font-size:23px;
                margin:0 0 12px;
            }

            #ew-panel button {
                display:block;
                width:100%;
                min-height:60px;
                margin:8px 0;
                padding:12px;
                border:0;
                border-radius:12px;
                font-size:20px;
                font-weight:bold;
                color:white;
                background:#1754a1;
            }

            #ew-panel button:disabled {
                background:#94a3b8!important;
                opacity:.7;
            }

            #ew-panel .ew-green {
                background:#18764c;
            }

            #ew-panel .ew-gray {
                background:#475569;
            }

            #ew-status {
                background:#f1f5f9;
                padding:14px;
                border-radius:10px;
                white-space:pre-wrap;
                overflow-wrap:anywhere;
            }

            #ew-warning {
                background:#b91c1c;
                color:white;
                font-weight:bold;
                padding:14px;
                border-radius:10px;
                margin:10px 0;
            }

            #ew-name {
                font-size:23px;
                font-weight:bold;
            }

            #ew-canvas {
                display:block;
                width:100%;
                max-width:600px;
                height:auto;
                aspect-ratio:2/1;
                border:2px solid #94a3b8;
                border-radius:10px;
                background:white;
                touch-action:none;
                user-select:none;
                -webkit-user-select:none;
            }

            #ew-panel label {
                display:flex;
                align-items:center;
                gap:10px;
                min-height:52px;
                font-size:18px;
            }

            #ew-panel input[type=checkbox] {
                display:inline-block!important;
                width:26px!important;
                min-width:26px!important;
                height:26px!important;
                margin:0!important;
                flex:none;
            }

            #ew-message {
                font-size:16px;
                font-weight:bold;
                white-space:pre-wrap;
                overflow-wrap:anywhere;
            }

            #ew-panel .ew-note {
                font-size:14px;
                color:#475569;
            }

        `;

        document.head.appendChild(style);

        // ==================================
        // 2. 화면 구성
        // ==================================

        const panel =
            document.createElement("section");

        panel.id = "ew-panel";

        panel.hidden = true;

        panel.innerHTML = `

            <h2>입실·퇴실 관리</h2>

            <p class="ew-note">
                모의훈련 전용 · 실제 출입 승인 불가
            </p>

            <div id="ew-warning" hidden>
                작업중지 상태입니다.
                즉시 대피하고 감시인에게 연락하세요.
                대피를 위해 앱이나 서명을 기다리지 마세요.
            </div>

            <div id="ew-status">

                <div>작업자 성명</div>

                <div id="ew-name">-</div>

                <p id="ew-site">-</p>

                <p id="ew-state">상태 미확인</p>

                <p id="ew-entry-time"></p>

                <p id="ew-exit-time"></p>

            </div>

            <button type="button"
                    id="ew-refresh">

                최신 출입 상태 확인

            </button>

            <button type="button"
                    id="ew-enter"
                    disabled>

                입실 요청

            </button>

            <button type="button"
                    id="ew-exit"
                    class="ew-green"
                    disabled>

                퇴실 신고

            </button>

            <button type="button"
                    id="ew-cancel-request"
                    class="ew-gray"
                    hidden>

                입실 요청 취소

            </button>

            <div id="ew-sign-area" hidden>

                <h3 id="ew-sign-title">
                    전자서명
                </h3>

                <p>
                    손가락으로 아래 서명란에
                    직접 서명하세요.
                </p>

                <canvas id="ew-canvas"
                        width="480"
                        height="240">
                </canvas>

                <button type="button"
                        id="ew-clear"
                        class="ew-gray">

                    서명 다시 작성

                </button>

                <label>

                    <input type="checkbox"
                           id="ew-confirm">

                    본인이 직접 확인했습니다.

                </label>

                <button type="button"
                        id="ew-submit"
                        disabled>

                    기록 제출

                </button>

                <button type="button"
                        id="ew-close"
                        class="ew-gray">

                    서명창 닫기

                </button>

            </div>

            <p id="ew-message"
               role="status"
               aria-live="polite">

                출입 상태를 확인하세요.

            </p>

            <p class="ew-note">
                입실 요청은 작업허가가 아닙니다.
                실제 퇴실 및 대피는 앱 조작보다
                우선합니다.
            </p>

        `;

        // 기존 긴급 SOS 및 안전경고는 변경하지 않음

        login.insertAdjacentElement(
            "afterend",
            panel
        );

        // ==================================
        // 3. 전자서명 설정
        // ==================================

        const canvas = $("ew-canvas");

        const ctx = canvas.getContext("2d");

        if (!ctx) {
            $("ew-message").textContent =
                "이 브라우저는 서명 기능을 지원하지 않습니다.";
            return;
        }

        function clearSignature() {

            ctx.fillStyle = "#ffffff";

            ctx.fillRect(
                0,0,canvas.width,canvas.height
            );

            ctx.strokeStyle = "#172554";

            ctx.lineWidth = 3;

            ctx.lineCap = "round";

            ctx.lineJoin = "round";

            drawing = false;

            pointerId = null;

            hasInk = false;

            $("ew-confirm").checked = false;

            controls();

        }

        function point(event) {

            const rect =
                canvas.getBoundingClientRect();

            return {

                x:(event.clientX - rect.left) *
                    canvas.width / rect.width,

                y:(event.clientY - rect.top) *
                    canvas.height / rect.height

            };

        }

        canvas.addEventListener(
            "pointerdown",
            event => {

                if (
                    busy ||
                    !mode ||
                    drawing
                ) return;

                event.preventDefault();

                drawing = true;

                pointerId = event.pointerId;

                try {
                    canvas.setPointerCapture(
                        pointerId
                    );
                } catch {}

                const p = point(event);

                ctx.beginPath();

                ctx.moveTo(p.x,p.y);

            }
        );

        canvas.addEventListener(
            "pointermove",
            event => {

                if (
                    !drawing ||
                    busy ||
                    event.pointerId !== pointerId
                ) return;

                event.preventDefault();

                const p = point(event);

                ctx.lineTo(p.x,p.y);

                ctx.stroke();

                hasInk = true;

                controls();

            }
        );

        function finishStroke(event) {

            if (
                event.pointerId !== pointerId
            ) return;

            drawing = false;

            pointerId = null;

            controls();

        }

        canvas.addEventListener(
            "pointerup",
            finishStroke
        );

        canvas.addEventListener(
            "pointercancel",
            finishStroke
        );

        canvas.addEventListener(
            "lostpointercapture",
            finishStroke
        );

        // ==================================
        // 4. 기존 세션 연결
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

        function message(text,error=false) {

            $("ew-message").textContent = text;

            $("ew-message").style.color =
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
        // 5. 버튼 활성화 조건
        // ==================================

        function controls() {

            const status = current?.status;

            const ready =
                connected() &&
                !busy &&
                fresh() &&
                Boolean(current);

            const canEnter =
                ready &&
                stopped === false &&
                !completed &&
                [
                    "not_entered",
                    "exited",
                    "entry_cancelled"
                ].includes(status);

            const canExit =
                ready &&
                status === "inside";

            $("ew-enter").disabled =
                !canEnter || Boolean(mode);

            $("ew-exit").disabled =
                !canExit || Boolean(mode);

            $("ew-refresh").disabled =
                busy || !connected();

            $("ew-cancel-request").hidden =
                status !== "entry_requested";

            $("ew-cancel-request").disabled =
                !ready;

            $("ew-submit").disabled =

                busy ||
                !hasInk ||
                !$("ew-confirm").checked ||
                !(mode === "entry"
                    ? canEnter
                    : mode === "exit"
                        ? canExit
                        : false);

            $("ew-clear").disabled = busy;

            $("ew-close").disabled = busy;

            $("ew-confirm").disabled = busy;

        }

        // ==================================
        // 6. 서버 API
        // ==================================

        async function request(body) {

            if (!connected()) {
                throw new Error(
                    "작업자 세션에 먼저 연결하세요."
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
                    g !== generation ||
                    k !== sessionKey() ||
                    !connected()
                ) {

                    throw new Error(
                        "작업 세션이 변경되었습니다."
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
        // 7. 서명창 닫기
        // ==================================

        function closeSignature() {

            mode = "";

            $("ew-sign-area").hidden = true;

            clearSignature();

            controls();

        }

        // ==================================
        // 8. 출입 상태 표시
        // ==================================

        const labels = {

            not_entered:
                "입실 전",

            entry_requested:
                "입실 요청 완료 · 감시인 확인 대기",

            inside:
                "입실 확인 기록 완료",

            exit_reported:
                "퇴실 신고 완료 · 감시인 확인 대기",

            exited:
                "퇴실 확인 완료",

            entry_cancelled:
                "입실 요청 취소"

        };

        function render(data) {

            if (
                data.role !== "worker" ||
                !data.entryStatus ||
                !Array.isArray(
                    data.entryStatus.people
                ) ||
                data.entryStatus.people.length !== 1
            ) {

                throw new Error(
                    "작업자 출입정보 확인 실패"
                );

            }

            const next =
                data.entryStatus.people[0];

            if (
                !next ||
                !Object.hasOwn(labels,next.status)
            ) {

                throw new Error(
                    "출입 상태 확인 필요"
                );

            }

            if (
                mode &&
                current &&
                (
                    current.recordId !== next.recordId ||
                    current.status !== next.status
                )
            ) {

                closeSignature();

            }

            current = next;

            completed =
                Boolean(data.entryStatus.completion);

            stopped =
                Boolean(data.stopRequestedAt);

            lastFetched = Date.now();

            $("ew-name").textContent =
                current.workerName || "-";

            $("ew-site").textContent =
                "작업개소: " + (data.site || "-");

            $("ew-state").textContent =
                labels[current.status];

            $("ew-entry-time").textContent =
                "입실 확인시각: " +
                formatTime(current.entryAt);

            $("ew-exit-time").textContent =
                "퇴실 확인시각: " +
                formatTime(current.exitAt);

            $("ew-warning").hidden =
                !stopped;

            if (stopped && mode === "entry") {
                closeSignature();
            }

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

                if (g !== generation) return;

                render(data);

                if (body.action !== "entry_status") {

                    closeSignature();

                    message(
                        "서버 기록 완료. " +
                        "실제 출입 여부는 감시인과 확인하세요."
                    );

                } else if (!quiet) {

                    message("최신 상태 확인 완료");

                }

            } catch (error) {

                if (g === generation) {

                    lastFetched = 0;

                    stopped = null;

                    message(

                        error.message +

                        "\n현재 상태를 다시 확인하세요. " +
                        "실제 대피를 지연하지 마세요.",

                        true

                    );

                }

            } finally {

                if (g === generation) {

                    busy = false;

                    controls();

                }

            }

        }

        // ==================================
        // 10. 서명창 열기
        // ==================================

        function openSignature(type) {

            if (
                busy ||
                !fresh() ||
                !current
            ) return;

            if (
                type === "entry" &&
                (
                    stopped !== false ||
                    completed
                )
            ) return;

            mode = type;

            $("ew-sign-area").hidden = false;

            $("ew-sign-title").textContent =

                type === "entry"

                    ? "입실 요청 전자서명"

                    : "퇴실 신고 전자서명";

            $("ew-submit").textContent =

                type === "entry"

                    ? "입실 요청 제출"

                    : "퇴실 신고 제출";

            clearSignature();

            $("ew-sign-area").scrollIntoView({

                behavior:"smooth",

                block:"start"

            });

        }

        $("ew-enter").onclick =
            () => openSignature("entry");

        $("ew-exit").onclick =
            () => openSignature("exit");

        $("ew-clear").onclick =
            clearSignature;

        $("ew-close").onclick =
            closeSignature;

        $("ew-confirm").onchange =
            controls;

        $("ew-refresh").onclick =

            () => perform({
                action:"entry_status"
            });

        // ==================================
        // 11. 입실·퇴실 서명 제출
        // ==================================

        $("ew-submit").onclick = async () => {

            if (
                $("ew-submit").disabled ||
                !mode ||
                !current
            ) return;

            const type = mode;

            // 서버의 12,000자 서명 제한 고려
            // 해상도를 줄여 PNG 서명 생성

            let signature = "";

            for (const width of [
                480,360,300,240,180
            ]) {

                const temp =
                    document.createElement("canvas");

                temp.width = width;

                temp.height = width / 2;

                const tc =
                    temp.getContext("2d");

                tc.drawImage(
                    canvas,
                    0,0,
                    temp.width,
                    temp.height
                );

                signature =
                    temp.toDataURL("image/png");

                if (signature.length <= 12000) {

                    break;

                }

            }

            if (
                !signature ||
                signature.length > 12000
            ) {

                message(
                    "서명 용량이 너무 큽니다. " +
                    "간단하게 다시 서명하세요.",
                    true
                );

                return;

            }

            if (!confirm(

                type === "entry"

                    ? "시험 입실 요청을 제출할까요? " +
                      "실제 출입 승인은 아닙니다."

                    : "실제 퇴실을 확인했습니까?"

            )) return;

            await perform({

                action:type === "entry"
                    ? "entry_request"
                    : "exit_report",

                recordId:current.recordId,

                confirmed:true,

                signature

            });

        };

        // ==================================
        // 12. 입실 요청 취소
        // ==================================

        $("ew-cancel-request").onclick =
            async () => {

            if (
                busy ||
                !fresh() ||
                current?.status !==
                    "entry_requested"
            ) return;

            if (!confirm(
                "입실 요청을 취소할까요?"
            )) return;

            await perform({

                action:"entry_cancel",

                recordId:current.recordId

            });

        };

        // ==================================
        // 13. 실시간 상태 갱신
        // ==================================

        function tick() {

            const online = connected();

            const next = online
                ? sessionKey()
                : "";

            if (next !== activeSession) {

                activeSession = next;

                generation++;

                busy = false;

                current = null;

                stopped = null;

                completed = false;

                lastFetched = 0;

                closeSignature();

                panel.hidden = !online;

                $("ew-name").textContent = "-";

                $("ew-site").textContent = "-";

                $("ew-state").textContent =
                    "서버 상태 미확인";

                $("ew-entry-time").textContent = "";

                $("ew-exit-time").textContent = "";

                $("ew-warning").hidden = true;

                if (online) {

                    perform({

                        action:"entry_status"

                    });

                }

            }

            controls();

        }

        setInterval(tick,1000);

        setInterval(() => {

            if (
                connected() &&
                !busy
            ) {

                perform({

                    action:"entry_status"

                },true);

            }

        },5000);

        window.addEventListener(
            "pagehide",
            () => clearSignature()
        );

        clearSignature();

        tick();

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
