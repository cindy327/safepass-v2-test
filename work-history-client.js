/*
 * KORAIL SAFE PASS 2.0
 * STEP 41-2C / TEST ONLY
 * 감시인 현재 시험 세션의 서버 보관 요청
 * D1 저장은 서버에서만 수행한다. 개인정보·토큰을 별도 저장하지 않는다.
 */
(() => {
    "use strict";

    const API = "https://safepass-monitor.myeongeunyang495.workers.dev";
    const allowedSites = new Set([
        "[TEST] 모의훈련 A시설 · 배수 맨홀 · TEST-001",
        "[TEST] 모의훈련 B시설 · 집수정 · TEST-002",
        "[TEST] 모의훈련 C시설 · 저수조 · TEST-003",
        "[TEST] 모의훈련 작업개소",
        "[TEST] 모의훈련 선택 개소",
        "[TEST] 시험 작업개소"
    ]);
    const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
    const $ = id => document.getElementById(id);

    function connection() {
        return {
            sid: typeof session === "string" ? session : "",
            gen: typeof generation === "number" ? generation : null
        };
    }
    function ready() {
        const c = connection();
        const data = typeof lastData === "undefined" ? null : lastData;
        return Boolean($("login")?.hidden && typeof fresh === "function" && fresh() &&
            uuid.test(c.sid) && typeof token === "string" && /^[a-f0-9]{64}$/i.test(token) &&
            data?.ok === true && data.mode === "TEST" && data.role === "monitor" &&
            data.sessionId === c.sid && Number.isFinite(data.expiresAt) &&
            data.expiresAt > Date.now() && allowedSites.has(data.site) &&
            Array.isArray(data.workers) && data.workers.length >= 1 && data.workers.length <= 20 &&
            data.workers.every(w => /^시험 작업자 (?:[1-9]|1[0-9]|20)$/.test(w?.name || "")));
    }
    function same(c) {
        const n = connection();
        return n.sid === c.sid && n.gen === c.gen && $("login")?.hidden === true;
    }
    function element(tag, text) {
        const e = document.createElement(tag);
        if (text !== undefined) e.textContent = text;
        return e;
    }

    function init() {
        if ($("sp-history-archive")) return;
        const dashboard = $("dashboard");
        if (!dashboard) return;
        const section = element("section");
        section.id = "sp-history-archive";
        section.className = "panel";
        const title = element("h2","시험 작업이력 서버 저장");
        const note = element("p","현재 연결된 가상 세션의 조회 가능한 일부 시험 기록만 D1에 저장합니다. 자동 보관이나 실제 작업 승인·종료는 아닙니다.");
        const button = element("button","서버에 작업이력 저장");
        button.id = "sp-history-archive-button";
        button.type = "button";
        button.className = "full";
        const status = element("p");
        status.id = "sp-history-archive-status";
        status.setAttribute("role","status");
        status.setAttribute("aria-live","polite");
        status.style.overflowWrap = "anywhere";
        section.append(title,note,button,status);
        // 기존 PDF 보고서와 별도 영역으로 배치하여 기능이 서로 영향을 주지 않도록 한다.
        dashboard.append(section);
        let pending = false;
        let lastConnection = connection();
        let epoch = 0;

        function message(text, error = false) {
            status.textContent = text;
            status.style.color = error ? "#b91c1c" : "#17365d";
        }
        function update() {
            const c = connection();
            if (c.sid !== lastConnection.sid || c.gen !== lastConnection.gen) {
                epoch++;
                lastConnection = c;
                message("새 시험 세션입니다. 연결 상태를 확인하세요.");
            }
            button.disabled = pending || !ready();
        }
        message("시험 감시인 연결 및 최신 서버 응답 확인 후 저장할 수 있습니다.");
        update();
        setInterval(update,1000);

        button.onclick = async () => {
            if (pending || !ready()) {
                message("유효한 가상 감시인 세션과 최신 서버 응답을 확인하세요.",true);
                update();
                return;
            }
            const c = connection();
            if (!confirm("현재 가상 시험 세션의 일부 이력을 서버에 저장할까요? 작업 종료나 실제 승인 처리는 하지 않습니다.")) return;
            if (!same(c) || !ready()) {
                message("세션 또는 연결 상태가 변경되었습니다.",true);
                update();
                return;
            }
            pending = true;
            const startedEpoch = epoch;
            let auth = token;
            button.disabled = true;
            message("서버에서 시험 이력을 조회하고 저장하는 중입니다...");
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 15000);
            try {
                const r = await fetch(API + "/v3/history/archive", {
                    method:"POST",
                    headers:{"Content-Type":"application/json","Authorization":"Bearer "+auth},
                    body:JSON.stringify({sessionId:c.sid}),
                    cache:"no-store",
                    credentials:"omit",
                    redirect:"error",
                    signal:controller.signal
                });
                const d = await r.json();
                if (!same(c) || startedEpoch !== epoch) return;
                if (!r.ok || d?.ok !== true) {
                    const messages = {
                        "History binding missing":"D1 연결 이름 WORK_HISTORY_DB를 확인하세요.",
                        "Origin not allowed":"시험 웹앱 주소가 서버에서 허용한 주소와 일치하는지 확인하세요.",
                        "Allowlisted synthetic test data only":"가상 개소와 시험 작업자 1~20 이름을 사용하세요.",
                        "Valid test monitor session required":"유효한 시험 감시인 세션인지 확인하세요.",
                        "Monitor authentication required":"감시인 인증 상태를 확인하세요.",
                        "Session expired before archive":"시험 세션이 만료되어 저장할 수 없습니다."
                    };
                    const hint = Object.prototype.hasOwnProperty.call(messages,d?.error)
                        ? messages[d.error] : "서버 저장 확인 실패. 배포 및 D1 상태를 확인하세요.";
                    message(hint + " (HTTP " + r.status + ")",true);
                    return;
                }
                if (d.mode !== "TEST" || d.kind !== "TEST_SESSION_SNAPSHOT" ||
                    !uuid.test(d.archiveId || "") || !Number.isFinite(d.archivedAt) ||
                    d.archivedAt <= 0 || d.archivedAt > 8640000000000000 ||
                    typeof d.duplicate !== "boolean") {
                    throw Error("Unverified archive");
                }
                message((d.duplicate ? "동일한 시험 이력이 이미 저장되어 있습니다." : "시험 작업이력 서버 저장 완료.") +
                    " · 보관 시각(KST): " + new Date(d.archivedAt).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"}));
            } catch {
                if (same(c) && startedEpoch === epoch) {
                    message("서버 저장 여부를 확인하지 못했습니다. D1 기록과 연결 상태를 확인하세요. 재요청 시 동일한 스냅샷은 중복 저장하지 않습니다.",true);
                }
            } finally {
                auth = "";
                clearTimeout(timer);
                pending = false;
                update();
            }
        };
    }

    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded",init,{once:true});
    else init();
})();



