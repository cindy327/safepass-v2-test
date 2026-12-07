/*
 * KORAIL SAFE PASS 2.0
 * 작업중지 및 재개 모바일 관리
 * STEP 36-3-8 / TEST ONLY
 */

(() => {

    "use strict";

    const API =
        "https://safepass-monitor.myeongeunyang495.workers.dev";

    const $ = id =>
        document.getElementById(id);

    function init() {

        if ($("su-panel")) return;

        const parent = $("pc-panel");

        if (!parent) {
            console.warn("작업허가서 화면 연결 필요");
            return;
        }

        let current = null;
        let validation = null;
        let busy = false;
        let dirty = false;
        let activeSession = "";
        let generation = 0;
        let lastFetched = 0;

        // ==================================
        // 1. 화면 디자인
        // ==================================

        const style =
            document.createElement("style");

        style.textContent = `

            #su-panel {
                background:white;
                border:1px solid #cbd5e1;
                border-radius:14px;
                padding:14px;
                margin:12px 0;
                color:#17365d;
                line-height:1.6;
            }

            #su-panel * {
                box-sizing:border-box;
            }

            #su-panel [hidden] {
                display:none!important;
            }

            #su-panel h2 {
                font-size:22px;
            }

            #su-panel h3 {
                font-size:19px;
                margin:16px 0 10px;
            }

            #su-panel button {
                width:100%;
                min-height:54px;
                padding:12px;
                margin:6px 0;
                border:0;
                border-radius:10px;
                background:#1754a1;
                color:white;
                font-size:18px;
                font-weight:bold;
            }

            #su-panel button:disabled {
                background:#94a3b8!important;
                opacity:.7;
            }

            #su-panel .su-red {
                background:#b91c1c;
            }

            #su-panel .su-green {
                background:#18764c;
            }

            #su-panel .su-gray {
                background:#475569;
            }

            #su-banner {
                border-radius:12px;
                padding:16px;
                font-size:20px;
                font-weight:bold;
                white-space:pre-wrap;
                overflow-wrap:anywhere;
                background:#e2e8f0;
            }

            #su-panel .su-item {
                background:#f1f5f9;
                border-radius:10px;
                padding:12px;
                margin:8px 0;
            }

            #su-panel label.su-check {
                display:flex!important;
                align-items:center;
                gap:12px;
                min-height:50px;
                margin:8px 0;
                font-size:17px;
            }

            #su-panel input[type=checkbox] {
                display:inline-block!important;
                width:26px!important;
                min-width:26px!important;
                height:26px!important;
                min-height:26px!important;
                margin:0!important;
                flex:none;
            }

            #su-panel input:not([type=checkbox]),
            #su-panel textarea,
            #su-panel select {
                width:100%;
                max-width:100%;
                padding:12px;
                font-size:17px;
                border:1px solid #94a3b8;
                border-radius:9px;
                margin:8px 0;
                background:white;
                color:#17365d;
            }

            #su-panel textarea {
                min-height:100px;
            }

            #su-panel .su-note {
                font-size:14px;
                color:#475569;
            }

            #su-message,
            #su-validation,
            #su-history {
                white-space:pre-wrap;
                overflow-wrap:anywhere;
            }

            #su-panel summary {
                font-size:20px;
                font-weight:bold;
                padding:12px 0;
                cursor:pointer;
            }

        `;

        document.head.appendChild(style);

        // ==================================
        // 2. 작업중지 및 재개 화면
        // ==================================

        const panel =
            document.createElement("section");

        panel.id = "su-panel";

        panel.innerHTML = `

            <details id="su-details">

                <summary>
                    작업중지·재개 관리
                </summary>

                <p class="su-note">
                    시험 전용입니다.
                    실제 작업재개 및 출입 승인은
                    불가능합니다.
                </p>

                <div id="su-banner">
                    서버 상태 미확인
                </div>

                <button type="button"
                        id="su-refresh">

                    최신 작업중지 상태 조회

                </button>

                <h3>작업중지 요청</h3>

                <select id="su-stop-reason">

                    <option value="temporary_stop">
                        작업 일시중지
                    </option>

                    <option value="manual_stop">
                        수동 작업중지
                    </option>

                    <option value="communication_lost">
                        연락 및 통신 두절
                    </option>

                    <option value="ventilation_failure">
                        환기장비 이상
                    </option>

                    <option value="worker_condition">
                        작업자 건강상태 이상
                    </option>

                    <option value="other">
                        기타 위험요인
                    </option>

                </select>

                <textarea id="su-stop-detail"
                          maxlength="500"
                          placeholder="작업중지 사유를 입력하세요.">
                </textarea>

                <button type="button"
                        id="su-stop"
                        class="su-red">

                    전체 작업중지 요청

                </button>

                <div id="su-content" hidden>

                    <h3>① 작업자 실제 대피 확인</h3>

                    <p class="su-note">
                        메시지 수신 여부와 실제 대피는
                        서로 다릅니다.
                        직접 확인한 경우에만 기록하세요.
                    </p>

                    <div id="su-evacuation"></div>

                    <h3>② 재개 전 안전조치</h3>

                    <div id="su-checklist"></div>

                    <label for="su-measures">
                        위험요인 제거 및 조치내용
                    </label>

                    <textarea id="su-measures"
                              maxlength="1000">
                    </textarea>

                    <button type="button"
                            id="su-save-check">

                        안전조치 확인사항 저장

                    </button>

                    <h3>③ 재개 전 검증 결과</h3>

                    <div id="su-validation"
                         class="su-item">
                    </div>

                    <p class="su-note">
                        재출입 전 가스 측정은
                        작업자 화면에서 등록하세요.
                        측정 유효시간은 시험용 5분입니다.
                    </p>

                    <h3>④ 관리자 위험 해소 확인</h3>

                    <label class="su-check">

                        <input type="checkbox"
                               id="su-hazard-confirm">

                        실제 위험요인 해소를
                        직접 확인했습니다.

                    </label>

                    <textarea id="su-hazard-reason"
                              maxlength="1000"
                              placeholder="위험 해소 확인 및 조치 사유">
                    </textarea>

                    <input id="su-admin-key"
                           type="password"
                           autocomplete="off"
                           placeholder="관리자 시험용 인증키">

                    <button type="button"
                            id="su-hazard-review">

                        관리자 위험 해소 확인

                    </button>

                    <h3>⑤ 작업재개 검토 요청</h3>

                    <button type="button"
                            id="su-request">

                        작업재개 요청

                    </button>

                    <h3>⑥ 관리자 시험용 재개 승인</h3>

                    <label class="su-check">

                        <input type="checkbox"
                               id="su-approve-confirm">

                        재개 조건을 직접 확인했습니다.

                    </label>

                    <textarea id="su-approve-reason"
                              maxlength="1000"
                              placeholder="재개 검토 승인 사유">
                    </textarea>

                    <input id="su-approve-key"
                           type="password"
                           autocomplete="off"
                           placeholder="관리자 시험용 인증키">

                    <button type="button"
                            id="su-approve"
                            class="su-green">

                        시험용 재개 승인 기록

                    </button>

                    <p class="su-note">
                        승인 기록 후에도
                        작업중지 상태는 해제되지 않습니다.
                    </p>

                    <h3>⑦ 현재 중지기록 이력</h3>

                    <div id="su-history"
                         class="su-item">
                    </div>

                </div>

                <p id="su-message"
                   role="status"
                   aria-live="polite">

                    최신 상태를 조회하세요.

                </p>

            </details>

        `;

        parent.prepend(panel);

        // ==================================
        // 3. 세션 확인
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

            $("su-message").textContent = text;

            $("su-message").style.color =
                error ? "#b91c1c" : "#17365d";

        }

        function formatTime(time) {

            return Number.isFinite(time)

                ? new Date(time).toLocaleString(
                    "ko-KR",
                    {timeZone:"Asia/Seoul"}
                )

                : "-";

        }

        // ==================================
        // 4. 서버 요청
        // ==================================

        async function request(body,adminKey=null) {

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
                15000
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
                                "Bearer " +
                                (adminKey ?? c.tok)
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

                    const issues =
                        data.validation?.issues ||
                        [];

                    throw new Error(

                        (data.error ||
                            "서버 처리 실패") +

                        (issues.length

                            ? "\n" +
                              issues.join("\n")

                            : "")

                    );

                }

                return data;

            } finally {

                clearTimeout(timer);

            }

        }

        // ==================================
        // 5. 버튼 잠금 및 상태 확인
        // ==================================

        function fresh() {

            return lastFetched > 0 &&
                Date.now() - lastFetched < 30000;

        }

        function controls() {

            const online = connected();

            const stopped =
                current?.status === "stopped";

            const requested =
                current?.status ===
                    "resume_requested";

            const usable =
                online &&
                !busy &&
                fresh() &&
                Boolean(current);

            $("su-refresh").disabled =
                busy || !online;

            $("su-stop").disabled =
                busy || !online;

            $("su-save-check").disabled =
                !usable || !stopped;

            $("su-hazard-review").disabled =
                !usable || !stopped || dirty;

            $("su-request").disabled =
                !usable ||
                !stopped ||
                dirty ||
                validation?.ok !== true;

            $("su-approve").disabled =
                !usable ||
                !requested ||
                validation?.ok !== true;

            panel.querySelectorAll(
                ".su-evac-button"
            ).forEach(button => {

                button.disabled =
                    !usable || !stopped || dirty;

            });

            panel.querySelectorAll(
                "#su-checklist input"
            ).forEach(input => {

                input.disabled =
                    !usable || !stopped;

            });

            $("su-measures").disabled =
                !usable || !stopped;

            if (
                current &&
                !fresh() &&
                !busy
            ) {

                message(

                    "조회 정보가 오래되었습니다. " +
                    "최신 상태를 다시 조회하세요.",

                    true

                );

            }

        }

        // ==================================
        // 6. 화면 초기화
        // ==================================

        function reset() {

            current = null;
            validation = null;
            dirty = false;
            lastFetched = 0;

            $("su-content").hidden = true;

            $("su-banner").textContent =
                "서버 상태 미확인";

            $("su-banner").style.background =
                "#e2e8f0";

            $("su-banner").style.color =
                "#17365d";

            $("su-evacuation").replaceChildren();
            $("su-checklist").replaceChildren();

            $("su-measures").value = "";

            $("su-history").textContent = "";

            $("su-admin-key").value = "";
            $("su-approve-key").value = "";

            $("su-hazard-confirm").checked = false;
            $("su-approve-confirm").checked = false;

            $("su-hazard-reason").value = "";
            $("su-approve-reason").value = "";

            controls();

        }

        // ==================================
        // 7. 대피 확인 화면
        // ==================================

        function renderEvacuation() {

            const area = $("su-evacuation");

            area.replaceChildren();

            const records =
                current.evacuationRecords || [];

            const count =
                records.filter(
                    w => w.confirmed === true
                ).length;

            const total =
                document.createElement("p");

            total.textContent =
                "대피 확인: " +
                count + " / " +
                records.length + "명";

            area.appendChild(total);

            for (const worker of records) {

                const row =
                    document.createElement("div");

                row.className = "su-item";

                const title =
                    document.createElement("strong");

                title.textContent =
                    worker.workerName;

                row.appendChild(title);

                const button =
                    document.createElement("button");

                button.type = "button";

                button.className =
                    "su-evac-button " +

                    (worker.confirmed

                        ? "su-green"

                        : "su-red");

                button.textContent =
                    worker.confirmed

                        ? "대피 확인 완료 · 취소"

                        : "미확인 · 실제 대피 확인";

                button.onclick = async () => {

                    const confirmed =
                        !worker.confirmed;

                    if (!confirm(

                        worker.workerName +

                        (confirmed

                            ? "의 실제 대피를 확인했습니까?"

                            : "의 대피 확인을 취소할까요?")

                    )) return;

                    await perform({

                        action:"suspension_evacuation",

                        workerId:worker.workerId,

                        confirmed

                    });

                };

                row.appendChild(button);

                area.appendChild(row);

            }

        }

        // ==================================
        // 8. 안전조치 체크리스트
        // ==================================

        function renderChecklist() {

            const area = $("su-checklist");

            area.replaceChildren();

            for (
                const item of current.checklist || []
            ) {

                const label =
                    document.createElement("label");

                label.className = "su-check";

                const input =
                    document.createElement("input");

                input.type = "checkbox";

                input.dataset.checkId = item.id;

                input.checked =
                    item.confirmed === true;

                input.onchange = () => {

                    dirty = true;
                    controls();

                };

                label.appendChild(input);

                label.appendChild(
                    document.createTextNode(item.text)
                );

                area.appendChild(label);

            }

            $("su-measures").value =
                current.correctiveMeasures || "";

        }

        $("su-measures").oninput = () => {

            dirty = true;

            controls();

        };

        // ==================================
        // 9. 서버 응답 표시
        // ==================================

        function render(data) {

            const status = data.suspensionStatus;

            if (!status) {

                throw new Error(
                    "작업중지 서버 응답을 확인하세요."
                );

            }

            if (
                status.stopped !== true &&
                status.stopped !== false
            ) {

                throw new Error(
                    "작업중지 상태를 확인할 수 없습니다."
                );

            }

            current = status.suspension || null;

            validation = status.validation || null;

            dirty = false;

            lastFetched = Date.now();

            const banner = $("su-banner");

            if (!status.stopped) {

                banner.textContent =
                    "등록된 작업중지 신호 없음\n" +
                    "작업허가 및 실제 안전상태는 별도 확인";

                banner.style.background =
                    "#e2e8f0";

                banner.style.color =
                    "#17365d";

                $("su-content").hidden = true;

                controls();

                return;

            }

            banner.style.background =
                "#b91c1c";

            banner.style.color =
                "#ffffff";

            if (!current) {

                banner.textContent =
                    "작업중지 상태\n중지기록 확인 필요";

                $("su-content").hidden = true;

                controls();

                return;

            }

            const approved =
                current.status ===
                    "resume_approved_test";

            banner.textContent =

                "작업중지 상태\n" +

                "사유: " +
                (current.reasonLabel || "미확인") +

                "\n중지시각: " +
                formatTime(current.stoppedAt) +

                (approved

                    ? "\n시험용 재개 승인 기록 완료" +
                      "\n실제 작업재개 금지"

                    : "");

            $("su-content").hidden = false;

            renderEvacuation();

            renderChecklist();

            const issues =
                validation?.issues || [];

            $("su-validation").textContent =

                approved

                    ? "시험용 승인 기록 완료\n" +
                      "실제 작업중지 상태 유지"

                    : validation?.ok

                        ? "서버 재개 검토 조건 충족\n" +
                          "실제 작업재개 승인은 아님"

                        : issues.length

                            ? issues.map(
                                x => "• " + x
                              ).join("\n")

                            : "안전조건 확인 필요";

            const eventNames = {

                work_stopped:
                    "작업중지",

                evacuation_checked:
                    "작업자 대피 확인 변경",

                resume_checklist_updated:
                    "안전조치 저장",

                hazards_reviewed_test:
                    "관리자 위험 해소 확인",

                resume_requested:
                    "재개 검토 요청",

                resume_approved_test:
                    "시험용 재개 승인",

                resume_invalidated_new_measurement:
                    "신규 측정으로 기존 승인 무효화"

            };

            const events =
                current.events || [];

            $("su-history").textContent =

                events.slice(-50).map(e =>

                    formatTime(e.recordedAt) +

                    "\n" +

                    (
                        eventNames[e.action] ||
                        e.action
                    ) +

                    (e.reason
                        ? "\n사유: " + e.reason
                        : "")

                ).join("\n\n") ||

                "기록 없음";

            controls();

        }

        // ==================================
        // 10. 공통 서버 처리
        // ==================================

        async function perform(
            body,
            adminKey=null,
            useCurrent=true
        ) {

            if (busy || !connected()) return;

            if (
                useCurrent &&
                (!current || !fresh())
            ) {

                message(
                    "최신 상태를 다시 조회하세요.",
                    true
                );

                return;

            }

            busy = true;

            const g = generation;

            controls();

            try {

                const payload = useCurrent

                    ? {

                        ...body,

                        suspensionId:current.id,

                        revision:current.revision

                    }

                    : body;

                message("서버 처리 중...");

                const data =
                    await request(payload,adminKey);

                if (g !== generation) return;

                render(data);

                message("서버 처리 결과 확인 완료");

            } catch (error) {

                if (g === generation) {

                    lastFetched = 0;

                    $("su-banner").textContent =
                        "현재 상태 재확인 필요\n" +
                        "임의 작업재개 금지";

                    $("su-banner").style.background =
                        "#b91c1c";

                    $("su-banner").style.color =
                        "#ffffff";

                    message(

                        error.message +

                        "\n처리 결과가 불명확하면 " +
                        "다시 실행하기 전에 상태를 조회하세요.",

                        true

                    );

                }

            } finally {

                adminKey = null;

                if (g === generation) {

                    busy = false;

                    controls();

                }

            }

        }

        // ==================================
        // 11. 상태 조회
        // ==================================

        async function refresh() {

            if (busy || !connected()) return;

            if (
                dirty &&
                !confirm(
                    "저장하지 않은 안전조치를 " +
                    "취소하고 다시 조회할까요?"
                )
            ) return;

            await perform(

                {
                    action:"suspension_status"
                },

                null,

                false

            );

        }

        $("su-refresh").onclick = refresh;

        // ==================================
        // 12. 수동 작업중지 요청
        // ==================================

        $("su-stop").onclick = async () => {

            const reason =
                $("su-stop-reason").value;

            const detail =
                $("su-stop-detail").value.trim();

            if (!detail) {

                message(
                    "작업중지 사유를 입력하세요.",
                    true
                );

                return;

            }

            if (!confirm(

                "전체 작업중지를 요청할까요?\n" +
                "기존 대피 및 재개 확인사항은 " +
                "초기화될 수 있습니다."

            )) return;

            await perform(

                {
                    action:"stop",
                    reason,
                    detail
                },

                null,

                false

            );

        };

        // ==================================
        // 13. 안전조치 저장
        // ==================================

        $("su-save-check").onclick = async () => {

            const checklist = Array.from(

                panel.querySelectorAll(
                    "#su-checklist input"
                )

            ).map(input => ({

                id:input.dataset.checkId,

                confirmed:input.checked

            }));

            const correctiveMeasures =
                $("su-measures").value.trim();

            await perform({

                action:"suspension_checklist",

                checklist,

                correctiveMeasures

            });

        };

        // ==================================
        // 14. 관리자 위험 해소 확인
        // ==================================

        $("su-hazard-review").onclick =
            async () => {

            const confirmed =
                $("su-hazard-confirm").checked;

            const reason =
                $("su-hazard-reason").value.trim();

            let key =
                $("su-admin-key").value.trim();

            if (!confirmed || !reason || !key) {

                message(

                    "실제 위험 해소 확인, " +
                    "조치 사유 및 인증키를 입력하세요.",

                    true

                );

                return;

            }

            if (!confirm(

                "위험 해소 확인 기록을 저장할까요?\n" +
                "작업중지 신호는 해제되지 않습니다."

            )) return;

            $("su-admin-key").value = "";

            try {

                await perform({

                    action:"suspension_hazard_review",

                    confirmed:true,

                    reason

                },key);

            } finally {

                key = "";

                $("su-hazard-confirm").checked =
                    false;

            }

        };

        // ==================================
        // 15. 작업재개 검토 요청
        // ==================================

        $("su-request").onclick = async () => {

            if (!confirm(

                "재개 검토를 요청할까요?\n" +
                "관리자 승인 전까지 작업중지를 유지하세요."

            )) return;

            await perform({

                action:"suspension_resume_request"

            });

        };

        // ==================================
        // 16. 관리자 시험용 재개 승인
        // ==================================

        $("su-approve").onclick = async () => {

            const confirmed =
                $("su-approve-confirm").checked;

            const reason =
                $("su-approve-reason").value.trim();

            let key =
                $("su-approve-key").value.trim();

            if (!confirmed || !reason || !key) {

                message(

                    "확인사항, 승인 사유 및 " +
                    "관리자 인증키를 확인하세요.",

                    true

                );

                return;

            }

            if (!confirm(

                "시험용 재개 승인 기록을 저장할까요?\n" +
                "실제 작업을 재개해서는 안 됩니다."

            )) return;

            $("su-approve-key").value = "";

            try {

                await perform({

                    action:"suspension_approve_test",

                    confirmed:true,

                    reason

                },key);

            } finally {

                key = "";

                $("su-approve-confirm").checked =
                    false;

            }

        };

        // ==================================
        // 17. 세션 변경 및 상태 확인
        // ==================================

        $("su-details").addEventListener(

            "toggle",

            () => {

                if (
                    $("su-details").open &&
                    connected() &&
                    !dirty
                ) {
                    refresh();
                }

            }

        );

        setInterval(() => {

            const next = connected()

                ? sessionKey()

                : "";

            if (next !== activeSession) {

                activeSession = next;

                generation++;

                busy = false;

                reset();

                message(

                    next

                        ? "작업중지 상태를 조회하세요."

                        : "감시인 세션 연결 대기 중"

                );

            }

            controls();

        },1000);

        window.addEventListener("pagehide",() => {

            $("su-admin-key").value = "";
            $("su-approve-key").value = "";

        });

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
