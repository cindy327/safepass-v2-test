/*
 * KORAIL SAFE PASS 2.0
 * STEP 40-1 / TEST ONLY
 * 감시인 작업 이력 스냅샷 및 PDF 인쇄 미리보기
 * 서버 수정 없음 · 승인서/완전한 작업이력 아님
 */
(() => {
    "use strict";

    const TEST_SITES = new Set([
        "[TEST] 모의훈련 A시설 · 배수 맨홀 · TEST-001",
        "[TEST] 모의훈련 B시설 · 집수정 · TEST-002",
        "[TEST] 모의훈련 C시설 · 저수조 · TEST-003",
        "[TEST] 모의훈련 작업개소",
        "[TEST] 모의훈련 선택 개소",
        "[TEST] 시험 작업개소"
    ]);

    const eventNames = Object.freeze({
        invite_created: "초대 발급",
        invite_redeemed: "초대 인증",
        invite_revoked: "초대 폐기",
        ack: "작업자 직접 응답",
        phone_check: "직접 통화 결과 기록",
        check_timer_started: "확인 주기 시작",
        stop: "작업중지 요청",
        stop_received: "작업중지 수신 확인",
        emergency: "SOS 요청",
        suspension_created: "중지 상태 등록",
        suspension_evacuation: "대피 확인 관련 기록",
        suspension_checklist: "중지 점검표 기록",
        suspension_resume_request: "재개 요청",
        suspension_hazard_review: "위험 검토 기록",
        suspension_approve_test: "시험 재개 승인 기록",
        permit_created: "작업허가서 초안 생성",
        permit_updated: "작업허가서 초안 수정",
        ai_review_requested: "AI 검토 요청",
        gas_record: "가스 측정 기록",
        gas_danger: "가스 위험 기록",
        gas_storage_error: "측정 저장 오류"
    });
    const phoneNames = Object.freeze({
        confirmed: "직접 통화 확인 기록",
        no_answer: "미응답",
        abnormal: "이상 발생"
    });
    const roleNames = Object.freeze({
        monitor: "감시인",
        worker: "작업자",
        admin: "관리자",
        "test-admin": "시험 관리자"
    });

    function known(table, key, fallback) {
        return Object.prototype.hasOwnProperty.call(table, key) ? table[key] : fallback;
    }

    function time(value) {
        if (!Number.isFinite(value) || value <= 0) return "기록 없음";
        const date = new Date(value);
        if (!Number.isFinite(date.getTime())) return "기록 없음";
        return date.toLocaleString("ko-KR", {timeZone: "Asia/Seoul"});
    }

    // 기존 monitor-v3.html의 현재 인증 세션 및 최근 응답만 사용한다.
    // access token, 전화번호, 원본 이벤트 result, 실제 개인정보는 복제하지 않는다.
    function snapshot() {
        if (typeof fresh !== "function" || typeof lastData === "undefined" ||
            typeof session === "undefined" || !fresh() || !lastData) {
            throw new Error("최근 서버 응답이 없습니다. 감시인 연결 상태를 확인하세요.");
        }
        const data = lastData;
        if (data.ok !== true || data.mode !== "TEST" || data.role !== "monitor" ||
            data.sessionId !== session || !Array.isArray(data.workers) ||
            !Number.isFinite(data.serverTime) || !Number.isFinite(data.expiresAt) ||
            data.expiresAt <= data.serverTime ||
            typeof data.site !== "string" || !data.site.startsWith("[TEST] ") ||
            data.workers.length < 1 || data.workers.length > 20) {
            throw new Error("검증된 시험용 감시인 세션만 출력할 수 있습니다.");
        }

        const workerNames = new Map(data.workers.map((w, i) => [w.id, "시험 작업자 " + (i + 1)]));
        const workers = data.workers.map((w, i) => ({
            name: "시험 작업자 " + (i + 1),
            connected: w.connected === true ? "최근 신호 있음" : "통신 확인 필요",
            seen: time(w.lastSeen),
            ack: time(w.lastAck),
            phone: time(w.lastPhoneCheck),
            phoneResult: known(phoneNames, w.phoneResult, "기록 없음"),
            confirmed: time(w.lastConfirmedAt),
            sos: time(w.emergencyAt),
            stop: time(w.stopReceivedAt)
        }));

        const rawEvents = Array.isArray(data.events) ? data.events : null;
        const events = (rawEvents || []).slice(-200).map(e => {
            const event = e && typeof e === "object" ? e : {};
            let result = "—";
            if (event.type === "phone_check") {
                result = known(phoneNames, event.result, "미분류");
            } else if (event.type === "check_timer_started" &&
                [1, 5, 10, 15, 30].includes(event.result)) {
                result = event.result + "분";
            }
            return [
                time(event.at),
                known(eventNames, event.type, "기타 기록 (상세 미출력)"),
                known(roleNames, event.role, "미분류"),
                event.workerId ? (workerNames.get(event.workerId) || "대상 미확인") : "—",
                result
            ];
        });

        return {
            site: TEST_SITES.has(data.site) ? data.site : "[TEST] 기타 시험 개소 (명칭 비표시)",
            observed: time(data.serverTime),
            expires: time(data.expiresAt),
            generated: time(Date.now()),
            count: workers.length,
            online: workers.filter(w => w.connected === "최근 신호 있음").length,
            timer: time(data.checkStartedAt),
            interval: [60000, 300000, 600000, 900000, 1800000].includes(data.checkIntervalMs)
                ? data.checkIntervalMs / 60000 + "분" : "미설정",
            stop: time(data.stopRequestedAt),
            workers,
            events,
            eventsAvailable: rawEvents !== null
        };
    }

    function add(doc, parent, tag, text, className) {
        const node = doc.createElement(tag);
        if (text !== undefined) node.textContent = text;
        if (className) node.className = className;
        parent.appendChild(node);
        return node;
    }

    function table(doc, parent, heads, rows) {
        const t = add(doc, parent, "table");
        const head = add(doc, t, "thead");
        const tr = add(doc, head, "tr");
        heads.forEach(h => add(doc, tr, "th", h));
        const body = add(doc, t, "tbody");
        for (const row of rows) {
            const r = add(doc, body, "tr");
            row.forEach(v => add(doc, r, "td", String(v ?? "—")));
        }
        return t;
    }

    function drawReport(popup, data) {
        const doc = popup.document;
        doc.open();
        doc.write("<!doctype html><html lang='ko'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width, initial-scale=1'><title>SAFE PASS 시험 작업이력</title></head><body></body></html>");
        doc.close();
        const style = add(doc, doc.head, "style");
        style.textContent = `
            *{box-sizing:border-box}
            body{font-family:system-ui,"Malgun Gothic",sans-serif;color:#172554;background:white;margin:0;padding:20px;font-size:13px;line-height:1.5}
            main{max-width:1000px;margin:0 auto}
            h1{font-size:25px;margin:0 0 6px;color:#17365d}
            h2{font-size:18px;margin:22px 0 8px;color:#17365d;border-bottom:1px solid #cbd5e1;padding-bottom:5px}
            h3{font-size:15px;margin:12px 0 6px}
            .warn{border:1px solid #b91c1c;background:#fff7ed;color:#7f1d1d;padding:12px;margin:12px 0;font-weight:600}
            table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:12px}
            th,td{border:1px solid #cbd5e1;padding:7px;text-align:left;vertical-align:top;overflow-wrap:anywhere}
            th{background:#e7effa}
            .worker{border:1px solid #cbd5e1;padding:10px;margin:8px 0;break-inside:avoid}
            .actions{display:flex;gap:8px;margin:0 0 16px;flex-wrap:wrap}
            button{background:#1754a1;color:white;border:0;border-radius:7px;padding:12px 20px;font:inherit;font-weight:bold;cursor:pointer}
            button.secondary{background:#475569}
            @page{size:A4;margin:13mm}
            @media print{
                body{padding:0;font-size:11px;print-color-adjust:exact;-webkit-print-color-adjust:exact}
                main{max-width:none}
                .actions{display:none!important}
                table{font-size:10px}
                thead{display:table-header-group}
                tr{break-inside:avoid}
                h2,h3{break-after:avoid}
            }
        `;
        const main = add(doc, doc.body, "main");
        const actions = add(doc, main, "div", undefined, "actions");
        const print = add(doc, actions, "button", "PDF 저장 / 인쇄");
        print.type = "button";
        print.onclick = () => popup.print();
        const close = add(doc, actions, "button", "닫기", "secondary");
        close.type = "button";
        close.onclick = () => popup.close();

        add(doc, main, "h1", "SAFE PASS 2.0 시험 작업이력");
        add(doc, main, "p", "STEP 40-1 · 감시인 화면의 최근 서버 응답 기준");
        add(doc, main, "div",
            "시험 전용 · 실제 작업허가서 또는 완전한 작업이력 증빙이 아닙니다. 통신 신호, 응답, 중지 수신은 생존·안전·대피 완료를 보증하지 않습니다.", "warn");

        add(doc, main, "h2", "1. 시험 세션 개요");
        table(doc, main, ["항목", "기록"], [
            ["가상 작업개소", data.site],
            ["최근 서버 응답 (KST)", data.observed],
            ["미리보기 생성 (KST)", data.generated],
            ["세션 만료 예정 (KST)", data.expires],
            ["등록 인원", data.count + "명"],
            ["최근 통신 신호", data.online + "명 / " + data.count + "명 (안전 확인 아님)"],
            ["직접 확인 주기", data.interval],
            ["확인 주기 시작", data.timer],
            ["작업중지 요청 시간", data.stop]
        ]);

        add(doc, main, "h2", "2. 작업자별 최근 확인 기록");
        for (const w of data.workers) {
            const card = add(doc, main, "div", undefined, "worker");
            add(doc, card, "h3", w.name + " · " + w.connected);
            table(doc, card, ["항목", "최근 기록 (KST)"], [
                ["통신 신호", w.seen],
                ["작업자 직접 응답", w.ack],
                ["직접 통화 기록", w.phone],
                ["통화 결과", w.phoneResult],
                ["마지막 확인 기록", w.confirmed],
                ["SOS 요청", w.sos],
                ["작업중지 수신 (대피 미확인)", w.stop]
            ]);
        }

        add(doc, main, "h2", "3. 최근 서버 이벤트");
        add(doc, main, "p", "서버 응답에 포함된 최근 최대 200건만 표시합니다. 전체 이력은 아니며 원본 ID·자유입력 결과는 제외됩니다.");
        if (!data.eventsAvailable) {
            add(doc, main, "p", "이벤트 조회 데이터가 제공되지 않았습니다.");
        } else if (!data.events.length) {
            add(doc, main, "p", "표시 가능한 이벤트가 없습니다.");
        } else {
            table(doc, main, ["시각 (KST)", "이벤트", "역할", "대상", "결과"], data.events);
        }

        add(doc, main, "h2", "4. 미통합 항목");
        add(doc, main, "p", "작업허가서 원본·전자서명·승인 이력·가스농도 수치·AI 브리핑·입퇴실 기록·실제 대피 확인은 이번 스냅샷에 포함되지 않습니다.");
        add(doc, main, "p", "시험 전용 자료이며 실제 작업 승인 및 법정 증빙 용도로 사용할 수 없습니다.");
    }

    function init() {
        if (document.getElementById("sp-history-report")) return;
        const dashboard = document.getElementById("dashboard");
        if (!dashboard) return;
        const section = document.createElement("section");
        section.id = "sp-history-report";
        section.className = "panel";
        const h = document.createElement("h2");
        h.textContent = "시험 작업이력 PDF (1차)";
        const note = document.createElement("p");
        note.textContent = "최근 감시인 통신·통화·응답·SOS·중지 기록을 출력합니다. 실제 작업허가서가 아닙니다.";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "full";
        button.textContent = "작업이력 미리보기";
        const status = document.createElement("p");
        status.setAttribute("role", "status");
        status.setAttribute("aria-live", "polite");
        section.append(h, note, button, status);
        dashboard.append(section);

        button.onclick = () => {
            let data;
            try {
                data = snapshot();
            } catch (error) {
                status.textContent = error.message;
                return;
            }
            const popup = window.open("", "_blank");
            if (!popup) {
                status.textContent = "팝업이 차단되었습니다. 이 시험 웹앱의 팝업을 허용한 후 다시 시도하세요.";
                return;
            }
            try {
                popup.opener = null;
                drawReport(popup, data);
                status.textContent = "시험 기록 미리보기를 열었습니다.";
            } catch {
                popup.close();
                status.textContent = "미리보기 생성 실패. 다시 시도하세요.";
            }
        };
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, {once: true});
    } else init();
})();



