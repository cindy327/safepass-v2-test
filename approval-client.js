/*
 * KORAIL SAFE PASS 2.0
 * 전자결재 관리 화면
 * TEST VERSION
 */

(() => {

    "use strict";

    const API =
        "https://safepass-monitor.myeongeunyang495.workers.dev";

    const $ = id =>
        document.getElementById(id);

    let activeKey = "";
    let generation = 0;
    let busy = false;
    let polling = false;
    let approval = null;
    let validation = null;
    let invite = null;
    let assigned = null;
    let currentRole = "";

    const POSITIONS = {

        applicant: [
            "주임","대리","과장",
            "선임장","반장","소장"
        ],

        supervisor: [
            "선임장","소장","반장","과장"
        ],

        monitor: [
            "주임","대리","과장","반장","소장"
        ],

        cooperation: [
            "역장","부역장","역무팀장"
        ],

        work_department: [
            "사업소장","부소장","선임장"
        ],

        management_department: [
            "사업소장","부소장","선임장"
        ]

    };

    // =====================================
    // 화면 디자인
    // =====================================

    const css = document.createElement("style");

    css.textContent = `

        #ap-panel {
            background:#edf2f7;
            color:#17365d;
            border-radius:14px;
            padding:14px;
            margin:12px 0;
            font-family:system-ui,sans-serif;
        }

        #ap-panel * {
            box-sizing:border-box;
        }

        #ap-panel[hidden],
        #ap-panel [hidden] {
            display:none !important;
        }

        #ap-panel section {
            background:white;
            padding:16px;
            margin:12px 0;
            border-radius:12px;
        }

        #ap-panel h2 {
            font-size:23px;
        }

        #ap-panel h3 {
            font-size:20px;
        }

        #ap-panel input {
            width:100%;
            min-height:52px;
            padding:12px;
            font-size:18px;
            border:1px solid #94a3b8;
            border-radius:8px;
            background:white;
            color:#17365d;
        }

        #ap-panel label {
            display:block;
            margin:12px 0 5px;
            font-weight:bold;
        }

        #ap-panel button {
            width:100%;
            min-height:54px;
            border:0;
            border-radius:9px;
            background:#1754a1;
            color:white;
            font-size:17px;
            font-weight:bold;
            padding:12px;
            margin:5px 0;
        }

        #ap-panel button:disabled {
            opacity:.45;
        }

        #ap-panel .ap-gray {
            background:#64748b;
        }

        #ap-panel .ap-green {
            background:#18764c;
        }

        #ap-panel .ap-kakao {
            background:#fee500;
            color:#191919;
        }

        .ap-step {
            padding:14px;
            margin:8px 0;
            border-radius:10px;
            background:#f1f5f9;
            line-height:1.7;
            white-space:pre-wrap;
            overflow-wrap:anywhere;
        }

        .ap-done {
            background:#dcfce7;
            color:#166534;
        }

        .ap-current {
            background:#fff0d0;
            color:#92400e;
        }

        .ap-danger {
            background:#fee2e2;
            color:#b91c1c;
        }

        #ap-positions {
            display:grid;
            grid-template-columns:
                repeat(3,minmax(0,1fr));
            gap:6px;
        }

        #ap-positions button {
            background:#e2e8f0;
            color:#17365d;
            font-size:16px;
        }

        #ap-positions button.selected {
            background:#1754a1;
            color:white;
        }

        #ap-progress {
            width:100%;
            height:12px;
            border-radius:8px;
            background:#e2e8f0;
            overflow:hidden;
        }

        #ap-progress-bar {
            height:100%;
            width:0;
            background:#18764c;
        }

        #ap-message {
            white-space:pre-wrap;
            overflow-wrap:anywhere;
            font-weight:bold;
            line-height:1.7;
        }

        #ap-validation {
            white-space:pre-wrap;
            line-height:1.7;
            overflow-wrap:anywhere;
        }

    `;

    document.head.appendChild(css);

    const panel = document.createElement("section");

    panel.id = "ap-panel";
    panel.hidden = true;

    panel.innerHTML = `

        <h2>전자서명 및 순차 결재</h2>

        <section>

            <h3>① 결재 전 확인</h3>

            <div id="ap-validation"
                 class="ap-step">

                서버 확인 대기 중

            </div>

            <button id="ap-refresh"
                    class="ap-gray">

                최신 결재현황 조회

            </button>

            <label for="ap-admin-key">

                관리자 시험용 인증키

            </label>

            <input id="ap-admin-key"
                   type="password"
                   autocomplete="off"
                   placeholder="관리자 인증키 입력">

            <button id="ap-create">

                결재 절차 생성

            </button>

            <p style="font-size:14px">

                관리자 인증키는 결재 관리에만
                사용하며 결재 링크에 포함하지 않습니다.

            </p>

        </section>

        <section>

            <h3>② 결재 진행현황</h3>

            <p id="ap-progress-text">

                결재 절차 생성 대기 중

            </p>

            <div id="ap-progress">

                <div id="ap-progress-bar"></div>

            </div>

            <div id="ap-steps"></div>

        </section>

        <section id="ap-assignment" hidden>

            <h3>③ 현재 결재 대상자 지정</h3>

            <div id="ap-role"
                 class="ap-step ap-current"></div>

            <label for="ap-department">
                결재자 소속
            </label>

            <input id="ap-department"
                   maxlength="100">

            <label>직책 선택</label>

            <div id="ap-positions"></div>

            <input id="ap-position"
                   maxlength="50"
                   placeholder="직책 직접 입력">

            <label for="ap-name">
                결재자 성명
            </label>

            <input id="ap-name"
                   maxlength="50">

            <button id="ap-assign">

                결재 대상자 지정

            </button>

            <p id="ap-assigned-info"></p>

            <button id="ap-invite"
                    class="ap-green"
                    disabled>

                개인별 결재 링크 발급

            </button>

            <div id="ap-link-box" hidden>

                <p id="ap-link-expiry"></p>

                <button id="ap-share"
                        class="ap-kakao">

                    카카오톡 결재 요청

                </button>

                <button id="ap-copy">

                    결재 링크 복사

                </button>

                <input id="ap-link"
                       readonly
                       autocomplete="off">

            </div>

        </section>

        <p id="ap-message"
           role="status"
           aria-live="polite">

            작업 세션 연결 대기 중

        </p>

        <p style="font-size:14px">

            시험용 전자결재 시스템입니다.
            결재 완료는 작업 개시 승인을
            자동으로 의미하지 않습니다.

        </p>

    `;

    document.body.appendChild(panel);

    // =====================================
    // 기존 로그인 연동
    // =====================================

    function credentials() {

        return {

            sid: typeof session === "string"
                ? session : "",

            tok: typeof token === "string"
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

        $("ap-message").textContent = text;

        $("ap-message").style.color =
            error ? "#b91c1c" : "#17365d";

    }

    function create(tag,text,cls) {

        const el = document.createElement(tag);

        if (text !== undefined) {
            el.textContent = text;
        }

        if (cls) el.className = cls;

        return el;

    }

    function time(value) {

        if (!Number.isFinite(value)) return "-";

        return new Date(value).toLocaleString(

            "ko-KR",

            {timeZone:"Asia/Seoul"}

        );

    }

    // =====================================
    // 서버 API
    // =====================================

    async function request(body,admin=false) {

        if (!connected()) {

            throw new Error(
                "작업 세션 연결이 필요합니다."
            );

        }

        const a = credentials();

        const auth = admin

            ? $("ap-admin-key").value.trim()

            : a.tok;

        if (!auth) {

            throw new Error(
                "관리자 시험용 인증키를 입력하세요."
            );

        }

        const requestKey = key();

        const requestGeneration = generation;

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

                    headers: {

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

                generation !== requestGeneration ||

                key() !== requestKey ||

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
    // 결재 링크 초기화
    // =====================================

    function clearInvite() {

        invite = null;

        $("ap-link").value = "";

        $("ap-link-box").hidden = true;

    }

    function resetAssignment() {

        assigned = null;

        clearInvite();

        $("ap-department").value = "";

        $("ap-position").value = "";

        $("ap-name").value = "";

        $("ap-assigned-info").textContent = "";

    }

    function inviteValid() {

        return Boolean(

            invite &&

            invite.role === currentRole &&

            Date.now() < invite.expiresAt

        );

    }

    function updateButtons() {

        $("ap-refresh").disabled =
            busy || polling;

        $("ap-create").disabled =

            busy ||

            polling ||

            validation?.ok !== true ||

            approval?.status === "pending" ||

            approval?.status ===
                "signatures_completed";

        $("ap-assign").disabled =

            busy ||

            polling ||

            !currentRole ||

            validation?.ok !== true;

        $("ap-invite").disabled =

            busy ||

            polling ||

            !assigned ||

            assigned.role !== currentRole ||

            validation?.ok !== true;

        $("ap-share").disabled =
            busy || !inviteValid();

        $("ap-copy").disabled =
            busy || !inviteValid();

        if (invite && !inviteValid()) {

            clearInvite();

        }

        for (const el of [

            $("ap-admin-key"),
            $("ap-department"),
            $("ap-position"),
            $("ap-name")

        ]) {

            el.disabled = busy;

        }

        for (const el of
            $("ap-positions").querySelectorAll("button")
        ) {

            el.disabled = busy;

        }

    }

    function renderValidation(value) {

        validation = value;

        const el = $("ap-validation");

        el.className = value?.ok === true

            ? "ap-step ap-done"

            : "ap-step ap-danger";

        el.textContent = value?.ok === true

            ? "서버 기록 사전검증 통과\n" +
              "담당자의 실제 안전조치 확인이 필요합니다."

            : "결재 전 재확인 필요\n" +

              (
                  value?.issues?.join("\n") ||
                  "서버 확인 결과 없음"
              );

    }

    // =====================================
    // 직책 버튼 생성
    // =====================================

    function renderPositions(role) {

        const box = $("ap-positions");

        box.replaceChildren();

        for (const name of POSITIONS[role] || []) {

            const button = create("button",name);

            button.type = "button";

            button.onclick = () => {

                $("ap-position").value = name;

                for (const b of box.children) {

                    b.classList.toggle(
                        "selected",
                        b === button
                    );

                }

                assigned = null;

                clearInvite();

                updateButtons();

            };

            box.appendChild(button);

        }

    }

    // =====================================
    // 결재 진행현황
    // =====================================

    function renderApproval(value) {

        approval = value;

        const nextRole =

            value?.status === "pending"

                ? value.currentStep || ""

                : "";

        if (currentRole !== nextRole) {

            currentRole = nextRole;

            resetAssignment();

            renderPositions(currentRole);

        }

        const total = value?.total || 0;

        const completed = value?.completed || 0;

        $("ap-progress-text").textContent =

            "결재 완료 " + completed +

            " / " + total + "단계";

        $("ap-progress-bar").style.width =

            total

                ? (completed / total * 100) + "%"

                : "0%";

        const box = $("ap-steps");

        box.replaceChildren();

        for (const step of value?.steps || []) {

            const done =
                step.status === "approved";

            const rejected =
                step.status === "rejected";

            const current =
                step.id === currentRole;

            const status = done

                ? "✓ 결재 완료"

                : rejected

                    ? "결재 반려"

                    : current

                        ? "현재 결재 대상"

                        : "결재 대기";

            const cls = done

                ? "ap-step ap-done"

                : rejected

                    ? "ap-step ap-danger"

                    : current

                        ? "ap-step ap-current"

                        : "ap-step";

            box.appendChild(

                create(

                    "div",

                    step.title + "\n" + status +

                    (
                        step.name

                            ? "\n" +
                              step.department + " " +
                              step.position + " " +
                              step.name

                            : ""
                    ) +

                    (
                        step.approvedAt

                            ? "\n" + time(step.approvedAt)

                            : ""
                    ),

                    cls

                )

            );

        }

        $("ap-assignment").hidden =
            !currentRole;

        $("ap-role").textContent =

            value?.currentStepTitle || "";

        if (
            value?.status === "signatures_completed"
        ) {

            box.appendChild(

                create(

                    "div",

                    "모든 서명 절차 완료\n" +
                    "최종 허가번호 발급 대기 중",

                    "ap-step ap-done"

                )

            );

        }

        updateButtons();

    }

    // =====================================
    // 결재현황 조회
    // =====================================

    async function refresh(manual=false) {

        if (!connected() || busy || polling) return;

        const current = generation;

        polling = true;

        updateButtons();

        try {

            const data = await request({

                action:"approval_status"

            });

            renderValidation(data.validation);

            renderApproval(data.approval);

            if (manual) {

                message("최신 결재현황 조회 완료");

            }

        } catch (error) {

            if (current === generation) {

                renderValidation(null);

                clearInvite();

                message(

                    "결재현황 확인 실패\n" +
                    error.message,

                    true

                );

            }

        } finally {

            if (current === generation) {

                polling = false;

                updateButtons();

            }

        }

    }

    $("ap-refresh").onclick =
        () => refresh(true);

    // =====================================
    // 관리자 기능 실행
    // =====================================

    async function runAdmin(body,onSuccess) {

        if (busy || polling) return;

        const current = generation;

        busy = true;

        updateButtons();

        try {

            const data = await request(
                body,true
            );

            onSuccess(data);

        } catch (error) {

            if (current === generation) {

                if (error.data?.validation) {

                    renderValidation(
                        error.data.validation
                    );

                }

                message(error.message,true);

            }

        } finally {

            if (current === generation) {

                busy = false;

                updateButtons();

                await refresh();

            }

        }

    }

    // =====================================
    // 결재 절차 생성
    // =====================================

    $("ap-create").onclick = () => {

        if (validation?.ok !== true) return;

        if (!confirm(

            "현재 작업허가서의 내용으로 " +
            "순차 결재 절차를 생성할까요?"

        )) return;

        runAdmin(

            {action:"approval_create"},

            data => {

                renderApproval(data.approval);

                message("결재 절차 생성 완료");

            }

        );

    };

    // =====================================
    // 결재 대상자 지정
    // =====================================

    $("ap-assign").onclick = () => {

        if (!currentRole) return;

        const department =
            $("ap-department").value.trim();

        const position =
            $("ap-position").value.trim();

        const name =
            $("ap-name").value.trim();

        if (!department || !position || !name) {

            message(

                "결재자의 소속, 직책, 성명을 " +
                "모두 입력하세요.",

                true

            );

            return;

        }

        if (!confirm(

            department + " " +
            position + " " +
            name + " 님을 결재자로 지정할까요?"

        )) return;

        clearInvite();

        assigned = null;

        runAdmin(

            {

                action:"approval_assign",

                role:currentRole,

                department,

                position,

                name

            },

            data => {

                assigned = data.actor;

                $("ap-assigned-info").textContent =

                    "지정 완료: " +

                    data.actor.department + " " +

                    data.actor.position + " " +

                    data.actor.name;

                message("결재 대상자 지정 완료");

            }

        );

    };

    for (const id of [

        "ap-department",
        "ap-position",
        "ap-name"

    ]) {

        $(id).addEventListener("input",() => {

            assigned = null;

            clearInvite();

            $("ap-assigned-info").textContent =

                "변경사항을 다시 지정해야 합니다.";

            updateButtons();

        });

    }

    // =====================================
    // 개인별 결재 링크 발급
    // =====================================

    $("ap-invite").onclick = () => {

        if (!assigned || !currentRole) return;

        if (!confirm(

            "개인별 결재 링크를 발급할까요?\n" +

            "재발급 시 이전 인증정보는 폐기됩니다."

        )) return;

        clearInvite();

        runAdmin(

            {

                action:"approval_invite",

                role:currentRole

            },

            data => {

                const url = new URL(

                    "approval-sign.html",

                    location.href

                );

                url.hash = new URLSearchParams({

                    sid:data.sessionId,

                    code:data.inviteCode

                }).toString();

                invite = {

                    url:url.href,

                    name:data.name,

                    role:data.role,

                    expiresAt:data.expiresAt

                };

                $("ap-link").value = invite.url;

                $("ap-link-expiry").textContent =

                    "링크 만료시간: " +

                    time(invite.expiresAt) +

                    "\n일회용 링크입니다.";

                $("ap-link-box").hidden = false;

                message("개인별 결재 링크 발급 완료");

            }

        );

    };

    // =====================================
    // 링크 복사
    // =====================================

    async function copyLink() {

        if (!inviteValid()) return;

        const url = invite.url;

        try {

            await navigator.clipboard.writeText(url);

            message(

                "결재 링크 복사 완료.\n" +
                "지정된 결재자에게만 전달하세요."

            );

        } catch {

            $("ap-link").focus();

            $("ap-link").select();

            message(

                "링크 자동 복사를 사용할 수 없습니다.\n" +
                "표시된 링크를 직접 복사하세요.",

                true

            );

        }

    }

    $("ap-copy").onclick = copyLink;

    // =====================================
    // 카카오톡 공유
    // =====================================

    $("ap-share").onclick = async () => {

        if (!inviteValid()) return;

        if (navigator.share) {

            try {

                await navigator.share({

                    title:"KORAIL SAFE PASS 전자결재",

                    text:

                        invite.name +

                        " 님께 밀폐공간작업 출입허가서 " +

                        "결재를 요청합니다.",

                    url:invite.url

                });

                message(

                    "공유 요청 종료.\n" +
                    "수신자에게 전달되었는지 확인하세요."

                );

            } catch (error) {

                if (error.name !== "AbortError") {

                    await copyLink();

                }

            }

        } else {

            await copyLink();

        }

    };

    // =====================================
    // 세션 전환 및 자동 갱신
    // =====================================

    function reset() {

        generation++;

        busy = false;

        polling = false;

        approval = null;

        validation = null;

        currentRole = "";

        $("ap-admin-key").value = "";

        resetAssignment();

        renderValidation(null);

        renderApproval(null);

    }

    setInterval(() => {

        const online = connected();

        const newKey = online ? key() : "";

        panel.hidden = !online;

        if (activeKey !== newKey) {

            activeKey = newKey;

            reset();

            if (online) refresh();

        }

        updateButtons();

    },1000);

    // 결재 메뉴를 보고 있을 때 자동 갱신

    setInterval(() => {

        if (

            connected() &&

            !panel.hidden &&

            !panel.classList.contains(
                "sp-view-inactive"
            )

        ) {

            refresh();

        }

    },5000);

    window.addEventListener("pagehide",() => {

        $("ap-admin-key").value = "";

        clearInvite();

    });

    updateButtons();

})();
