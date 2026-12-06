/*
 * KORAIL SAFE PASS 2.0
 * AI 안전성 점검 및 음성 브리핑
 * STEP 35 / TEST VERSION
 */

(() => {

    "use strict";

    const API =
        "https://safepass-monitor.myeongeunyang495.workers.dev";

    const $ = id =>
        document.getElementById(id);

    const isMonitor =
        location.pathname.endsWith("monitor-v3.html");

    let busy = false;
    let activeKey = "";
    let briefings = null;
    let cooldownUntil = 0;
    let generation = 0;
    let voiceGeneration = 0;

    const css = document.createElement("style");

    css.textContent = `

        #ai-panel {
            background:white;
            color:#17365d;
            border:1px solid #cbd5e1;
            border-radius:14px;
            padding:16px;
            margin:14px 0;
            font-family:system-ui,sans-serif;
        }

        #ai-panel * {
            box-sizing:border-box;
        }

        #ai-panel[hidden],
        #ai-panel [hidden] {
            display:none !important;
        }

        #ai-panel h2 {
            font-size:23px;
            margin:0 0 12px;
        }

        #ai-panel h3 {
            font-size:19px;
        }

        #ai-panel p {
            line-height:1.7;
            overflow-wrap:anywhere;
        }

        #ai-panel button {
            width:100%;
            min-height:54px;
            border:0;
            border-radius:10px;
            font-size:18px;
            font-weight:bold;
            margin:6px 0;
            background:#1754a1;
            color:white;
            cursor:pointer;
        }

        #ai-panel button:disabled {
            opacity:.5;
        }

        #ai-counts {
            display:grid;
            grid-template-columns:1fr 1fr;
            gap:10px;
            margin:12px 0;
        }

        .ai-count {
            padding:15px;
            border-radius:10px;
            text-align:center;
        }

        .ai-number {
            font-size:32px;
            font-weight:bold;
        }

        .ai-item {
            padding:14px;
            margin:8px 0;
            border-radius:10px;
            line-height:1.7;
        }

        .ai-critical {
            background:#fee2e2;
            color:#b91c1c;
        }

        .ai-warning {
            background:#fff0d0;
            color:#92400e;
        }

        .ai-checked {
            background:#edf2f7;
            color:#17365d;
        }

        #ai-result {
            white-space:pre-wrap;
            overflow-wrap:anywhere;
            line-height:1.8;
            background:#f1f5f9;
            padding:15px;
            border-radius:10px;
        }

        #ai-message {
            font-weight:bold;
        }

        .ai-role {
            padding:12px;
            background:#f1f5f9;
            margin:10px 0;
            border-radius:10px;
        }

    `;

    document.head.appendChild(css);

    const panel = document.createElement("section");

    panel.id = "ai-panel";
    panel.hidden = true;

    panel.innerHTML = `

        <h2>AI 작업 안전성 점검</h2>

        <div id="ai-monitor-only">

            <button id="ai-check">

                ✨ AI 안전성 점검 시작

            </button>

            <button id="ai-rule-check"
                    style="background:#64748b">

                기본 안전성 점검

            </button>

            <p id="ai-reviewed-at"></p>

            <div id="ai-counts">

                <div class="ai-count ai-critical">

                    <div class="ai-number"
                         id="ai-critical-count">-</div>

                    필수 조치사항

                </div>

                <div class="ai-count ai-warning">

                    <div class="ai-number"
                         id="ai-warning-count">-</div>

                    추가 확인사항

                </div>

            </div>

            <div id="ai-items"></div>

            <h3>AI 추가 분석 결과</h3>

            <div id="ai-result">

                AI 분석 요청 대기 중

            </div>

        </div>

        <hr>

        <h2>역할별 안전 브리핑</h2>

        <button id="ai-load-roles">

            역할별 브리핑 불러오기

        </button>

        <div id="ai-roles"></div>

        <button id="ai-read-all"
                style="background:#18764c"
                disabled>

            🔊 전체 안전 브리핑 듣기

        </button>

        <button id="ai-stop-voice"
                style="background:#64748b">

            음성 안내 중지

        </button>

        <p id="ai-message"
           role="status"
           aria-live="polite">

            작업 세션 연결 대기 중

        </p>

        <p style="font-size:14px;color:#64748b">

            시험용 보조 점검 기능입니다.
            AI 결과는 작업허가 또는
            작업재개 승인을 의미하지 않습니다.

        </p>

    `;

    document.body.appendChild(panel);

    $("ai-monitor-only").hidden = !isMonitor;

    function credentials() {

        return {

            sid: typeof session === "string"
                ? session : "",

            tok: typeof token === "string"
                ? token : ""

        };

    }

    function connectionKey(auth) {

        return auth.sid + ":" + auth.tok;

    }

    function message(text, error = false) {

        const el = $("ai-message");

        el.textContent = text;

        el.style.color =
            error ? "#b91c1c" : "#17365d";

    }

    function create(tag, text, cls) {

        const el = document.createElement(tag);

        if (text !== undefined) {

            el.textContent = text;

        }

        if (cls) el.className = cls;

        return el;

    }

    // =====================================
    // 서버 통신
    // =====================================

    async function request(action) {

        const auth = credentials();

        if (!auth.sid || !auth.tok) {

            throw new Error(
                "작업 세션에 먼저 연결하세요."
            );

        }

        const requestGeneration = generation;

        const controller = new AbortController();

        const timeout = setTimeout(

            () => controller.abort(),

            action === "ai_review"
                ? 60000
                : 10000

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

                    body: JSON.stringify({action}),

                    cache: "no-store",

                    signal: controller.signal

                }

            );

            const data = await response.json();

            if (

                requestGeneration !== generation ||

                connectionKey(credentials()) !==
                    connectionKey(auth)

            ) {

                throw new Error("SESSION_CHANGED");

            }

            if (!response.ok || !data.ok) {

                throw new Error(

                    data.error ||
                    "HTTP " + response.status

                );

            }

            return data;

        } finally {

            clearTimeout(timeout);

        }

    }

    // =====================================
    // 기본 안전성 점검 결과 표시
    // =====================================

    function renderReview(review) {

        if (!review) {

            throw new Error(
                "안전성 점검 결과 확인 불가"
            );

        }

        $("ai-critical-count").textContent =
            review.criticalCount ?? "-";

        $("ai-warning-count").textContent =
            review.warningCount ?? "-";

        $("ai-reviewed-at").textContent =

            "점검 시각: " +

            new Date(
                review.reviewedAt
            ).toLocaleString("ko-KR") +

            " · 요청 시점의 기록 기준";

        const items = $("ai-items");

        items.replaceChildren();

        const groups = [

            {
                title: "필수 조치",
                cls: "ai-critical",
                values: review.critical
            },

            {
                title: "추가 확인",
                cls: "ai-warning",
                values: review.warnings
            },

            {
                title: "기록 확인",
                cls: "ai-checked",
                values: review.checked
            }

        ];

        for (const group of groups) {

            for (const item of group.values || []) {

                items.appendChild(

                    create(

                        "div",

                        group.title + "\n" +
                        item.text,

                        "ai-item " + group.cls

                    )

                );

                items.lastChild.style.whiteSpace =
                    "pre-wrap";

            }

        }

    }

    // =====================================
    // 안전성 점검 요청
    // =====================================

    async function runReview(useAI) {

        if (!isMonitor || busy) return;

        if (
            useAI &&
            Date.now() < cooldownUntil
        ) return;

        const requestGeneration = generation;

        busy = true;

        $("ai-check").disabled = true;

        $("ai-rule-check").disabled = true;

        $("ai-critical-count").textContent = "-";

        $("ai-warning-count").textContent = "-";

        $("ai-items").replaceChildren();

        $("ai-reviewed-at").textContent = "";

        $("ai-result").textContent =
            "새로운 점검 요청 중...";

        try {

            message("기본 안전성 점검 중...");

            // 규칙 기반 점검을 먼저 표시

            const base = await request(
                "safety_review"
            );

            renderReview(base.safetyReview);

            if (!useAI) {

                $("ai-result").textContent =
                    "기본 안전성 점검 완료. " +
                    "AI 분석은 실행하지 않았습니다.";

                message("기본 안전성 점검 완료");

                return;

            }

            cooldownUntil =
                Date.now() + 60000;

            message("AI 추가 위험요인 분석 중...");

            const data = await request("ai_review");

            renderReview(data.safetyReview);

            const result = data.aiAnalysis;

            if (

                result?.ok &&

                result.aiAvailable === true

            ) {

                $("ai-result").textContent =

                    result.text +

                    "\n\n※ AI 참고 의견이며 " +

                    "작업허가를 대체하지 않습니다.";

                message(
                    "AI 추가 분석 완료"
                );

            } else {

                $("ai-result").textContent =

                    "AI 분석을 사용할 수 없습니다.\n" +

                    "위의 기본 안전성 점검 결과를 " +

                    "확인하세요.";

                message(
                    "기본 점검 유지 · AI 분석 미확인",
                    true
                );

            }

        } catch (error) {

            if (
                requestGeneration !== generation ||
                error.message === "SESSION_CHANGED"
            ) return;

            $("ai-result").textContent =

                "분석 실패 또는 서버 응답 미확인.\n" +

                "현장 안전조치를 직접 확인하세요.";

            message(error.message, true);

        } finally {

            if (requestGeneration === generation) {

                busy = false;

                $("ai-rule-check").disabled = false;

                updateButton();

            }

        }

    }

    function updateButton() {

        const remaining = Math.max(

            0,

            Math.ceil(

                (cooldownUntil - Date.now()) / 1000

            )

        );

        $("ai-check").disabled =
            busy || remaining > 0;

        $("ai-check").textContent =

            busy

                ? "안전성 분석 중..."

                : remaining > 0

                    ? "AI 다시 점검 (" +
                      remaining + "초)"

                    : "✨ AI 안전성 점검 시작";

    }

    $("ai-check").onclick =
        () => runReview(true);

    $("ai-rule-check").onclick =
        () => runReview(false);

    // =====================================
    // 한국어 음성 브리핑
    // =====================================

    function stopVoice() {

        voiceGeneration++;

        if ("speechSynthesis" in window) {

            window.speechSynthesis.cancel();

        }

    }

    function speak(text) {

        if (

            !("speechSynthesis" in window) ||

            !("SpeechSynthesisUtterance" in window)

        ) {

            message(

                "이 브라우저는 음성 안내를 " +
                "지원하지 않습니다. " +
                "화면의 브리핑을 읽어 주세요.",

                true

            );

            return;

        }

        if (!text) return;

        stopVoice();

        const currentVoice = voiceGeneration;

        const utterance =
            new SpeechSynthesisUtterance(text);

        utterance.lang = "ko-KR";

        utterance.rate = 0.9;

        utterance.pitch = 1;

        utterance.volume = 1;

        const voices =
            window.speechSynthesis.getVoices();

        const koreanVoice = voices.find(

            v => v.lang.toLowerCase()
                .startsWith("ko")

        );

        if (koreanVoice) {

            utterance.voice = koreanVoice;

        }

        utterance.onend = () => {

            if (currentVoice !== voiceGeneration)
                return;

            message("음성 브리핑 종료");

        };

        utterance.onerror = () => {

            if (currentVoice !== voiceGeneration)
                return;

            message(

                "음성 재생 실패. " +
                "화면의 안내 내용을 확인하세요.",

                true

            );

        };

        window.speechSynthesis.speak(utterance);

        message("안전 브리핑 재생 중");

    }

    // =====================================
    // 역할별 안전 브리핑 화면
    // =====================================

    let rolesLoading = false;

    async function loadRoles() {

        if (rolesLoading) return;

        const requestGeneration = generation;

        rolesLoading = true;

        $("ai-load-roles").disabled = true;

        try {

            const data = await request(
                "role_briefing"
            );

            if (!data.roleBriefings) {

                throw new Error(
                    "브리핑 데이터 없음"
                );

            }

            briefings = data.roleBriefings;

            const box = $("ai-roles");

            box.replaceChildren();

            for (const role of Object.values(
                briefings
            )) {

                if (
                    typeof role.title !== "string" ||
                    typeof role.text !== "string"
                ) continue;

                const item = create(

                    "div",

                    undefined,

                    "ai-role"

                );

                const title = create(

                    "h3",

                    role.title

                );

                const text = create(

                    "p",

                    role.text

                );

                const button = create(

                    "button",

                    "🔊 " + role.title + " 브리핑 듣기"

                );

                button.onclick = () => {

                    speak(
                        role.title + ". " + role.text
                    );

                };

                item.append(

                    title,

                    text,

                    button

                );

                box.appendChild(item);

            }

            $("ai-read-all").disabled =
                !box.children.length;

            message("역할별 브리핑 준비 완료");

        } catch (error) {

            if (
                requestGeneration !== generation ||
                error.message === "SESSION_CHANGED"
            ) return;

            message(error.message, true);

        } finally {

            if (requestGeneration === generation) {

                rolesLoading = false;

                $("ai-load-roles").disabled = false;

            }

        }

    }

    $("ai-load-roles").onclick = loadRoles;

    $("ai-read-all").onclick = () => {

        if (!briefings) return;

        const text = Object.values(briefings)

            .map(role =>

                role.title + ". " + role.text

            )

            .join(" ");

        speak(text);

    };

    $("ai-stop-voice").onclick = () => {

        stopVoice();

        message("음성 안내 중지");

    };

    // =====================================
    // 세션 전환 및 기존 로그인 연동
    // =====================================

    function resetView() {

        generation++;

        stopVoice();

        busy = false;
        rolesLoading = false;
        briefings = null;
        cooldownUntil = 0;

        $("ai-items").replaceChildren();

        $("ai-roles").replaceChildren();

        $("ai-critical-count").textContent = "-";

        $("ai-warning-count").textContent = "-";

        $("ai-reviewed-at").textContent = "";

        $("ai-result").textContent =
            "AI 분석 요청 대기 중";

        $("ai-read-all").disabled = true;

        $("ai-rule-check").disabled = false;

        $("ai-load-roles").disabled = false;

        message("안전성 점검 준비 완료");

    }

    setInterval(() => {

        const auth = credentials();

        const login = $("login");

        const connected = Boolean(

            auth.sid &&

            auth.tok &&

            login &&

            login.hidden

        );

        panel.hidden = !connected;

        const key = connected
            ? connectionKey(auth)
            : "";

        if (key !== activeKey) {

            activeKey = key;

            resetView();

        }

        updateButton();

    }, 1000);

    // 페이지 이탈 시 음성 중지

    window.addEventListener(

        "pagehide",

        stopVoice

    );

})();
