/*
 * KORAIL SAFE PASS 2.0
 * STEP 40-2-A / TEST ONLY
 * 가스 측정·입퇴실·중지 기록 통합 시험 보고서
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
    const gasTypes = Object.freeze({
        before_permit: "작업허가 전",
        before_start: "작업시작 전",
        reentry: "재출입",
        during_work: "계속 작업 중"
    });
    const gasStates = Object.freeze({
        within_limits: "서버 입력값 기준 범위 충족 기록",
        danger: "서버 위험 기록",
        incomplete: "판정 보류 기록"
    });
    const entryStates = Object.freeze({
        not_entered: "입실 기록 없음", entry_requested: "입실 요청",
        entry_cancelled: "입실 요청 취소", inside: "입실 확인 기록",
        exit_reported: "퇴실 신고 (확인 전)", exited: "퇴실 확인 기록"
    });
    const stopStates = Object.freeze({
        stopped: "작업중지", resume_requested: "재개 요청",
        approved: "시험 승인 기록", resumed: "시험 재개 기록"
    });

    function numberText(value) {
        return typeof value === "number" && Number.isFinite(value) ? String(value) : "미기록";
    }

    function gasSnapshot(data, workerNames) {
        if (!Array.isArray(data.gasRecords)) return null;
        return {
            count: data.gasRecords.length,
            countMismatch: Number.isInteger(data.gasRecordCount) &&
                data.gasRecordCount !== data.gasRecords.length,
            items: data.gasRecords.slice(-100).map(raw => {
                const r = raw && typeof raw === "object" ? raw : {};
                return {
                    when: time(r.recordedAt),
                    worker: workerNames.get(r.workerId) || "대상 미확인",
                    type: known(gasTypes, r.measurementType, "측정 구분 미확인"),
                    status: known(gasStates, r.status, "판정 기록 미확인"),
                    points: (Array.isArray(r.points) ? r.points : []).slice(0,9).map(p => {
                        const q = p && typeof p === "object" ? p : {};
                        const point = Number.isInteger(q.point) && q.point >= 1 && q.point <= 9
                            ? "지점 " + q.point : "지점 미확인";
                        return [point, ...["o2", "co2", "co", "h2s", "lel"].map(k =>
                            numberText(q.results?.[k]?.value))];
                    })
                };
            })
        };
    }

    // 별도의 읽기 전용 조회. 기존 모니터 heartbeat, 상태, 토큰과 UI를 수정하지 않는다.
    async function readDetail(action, sid, auth) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 7000);
        try {
            const response = await fetch(
                "https://safepass-monitor.myeongeunyang495.workers.dev/v3/session/" +
                encodeURIComponent(sid),
                {
                    method: "POST",
                    headers: {"Content-Type": "application/json", Authorization: "Bearer " + auth},
                    body: JSON.stringify({action}),
                    cache: "no-store",
                    signal: controller.signal
                }
            );
            if (!response.ok) return null;
            const result = await response.json();
            if (result.ok !== true || result.mode !== "TEST" || result.role !== "monitor" ||
                result.sessionId !== sid || !Number.isFinite(result.serverTime)) return null;
            return result;
        } catch {
            return null;
        } finally {
            auth = "";
            clearTimeout(timeout);
        }
    }

    function summarizeEntry(response, workerNames) {
        const e = response?.entryStatus;
        if (!e || e.mode !== "TEST" || !Array.isArray(e.people)) return null;
        return {
            observed: time(response.serverTime),
            items: e.people.slice(0,20).map(p => {
                const person = p && typeof p === "object" ? p : {};
                return [
                    workerNames.get(person.workerId) || "대상 미확인",
                    known(entryStates, person.status, "상태 미확인"),
                    time(person.entryAt), time(person.exitAt),
                    person.entrySigned === true ? "기록 있음" : "미확인",
                    person.exitSigned === true ? "기록 있음" : "미확인"
                ];
            })
        };
    }

    function summarizeStop(response, workerNames) {
        const status = response?.suspensionStatus;
        if (!status || typeof status.stopped !== "boolean") return null;
        const s = status.suspension;
        return {
            observed: time(response.serverTime),
            stopped: status.stopped ? "서버 중지 상태 기록 있음" : "서버 중지 상태 표시 없음",
            count: Number.isInteger(status.suspensionCount) ? String(status.suspensionCount) : "미확인",
            active: s && s.mode === "TEST" ? {
                status: known(stopStates, s.status, "상태 미확인"),
                since: time(s.stoppedAt),
                items: (Array.isArray(s.evacuationRecords) ? s.evacuationRecords : []).slice(0,20)
                    .map(raw => {
                        const r = raw && typeof raw === "object" ? raw : {};
                        return [workerNames.get(r.workerId) || "대상 미확인",
                            r.confirmed === true ? "확인 기록 있음" : "미확인", time(r.confirmedAt)];
                    })
            } : null
        };
    }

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
            eventsAvailable: rawEvents !== null,
            gas: gasSnapshot(data, workerNames),
            aiRequests: (rawEvents || []).filter(e => e?.type === "ai_review_requested").slice(-200)
                .map(e => [time(e.at), "AI 안전성 검토 요청 기록"]),
            entry: null,
            suspension: null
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
        add(doc, main, "p", "STEP 40-2-A · 시험용 서버 기록 기준");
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

        add(doc, main, "h2", "4. 가스농도 측정 이력");
        add(doc, main, "p", "최근 응답의 수치와 서버 기록만 표시합니다. 독립적인 농도 판정, 안전 보장 또는 작업 재개 승인이 아닙니다.");
        if (!data.gas) {
            add(doc, main, "p", "측정 데이터 미제공 또는 조회 불가.");
        } else if (!data.gas.items.length) {
            add(doc, main, "p", "현재 응답에 가스 측정 기록이 없습니다.");
        } else {
            add(doc, main, "p", "응답 내 측정 기록 " + data.gas.count + "건 · 최대 100건 표시" +
                (data.gas.countMismatch ? " · 서버 표시 건수 불일치, 별도 확인 필요" : ""));
            for (const record of data.gas.items) {
                const box = add(doc, main, "div", undefined, "worker");
                add(doc, box, "h3", record.type + " · " + record.when);
                add(doc, box, "p", record.worker + " / " + record.status);
                if (record.points.length) table(doc, box,
                    ["지점", "O₂ (%)", "CO₂ (%)", "CO (ppm)", "H₂S (ppm)", "LEL (%LEL)"],
                    record.points);
                else add(doc, box, "p", "지점별 수치 미제공.");
            }
        }

        add(doc, main, "h2", "5. AI 검토 요청 기록");
        if (data.aiRequests.length) table(doc, main, ["시각 (KST)", "기록"], data.aiRequests);
        else add(doc, main, "p", "최근 이벤트에 AI 검토 요청 기록 없음 또는 미제공.");
        add(doc, main, "p", "AI 분석 결과 원문 및 역할별 브리핑 확인 기록은 아직 연동하지 않았습니다. 새 AI 분석을 자동 실행하지 않습니다.");

        add(doc, main, "h2", "6. 작업자별 최신 입·퇴실 기록");
        if (!data.entry) {
            add(doc, main, "p", "입퇴실 상태 조회 불가 또는 응답 미제공. 입실이나 퇴실이 없었다는 의미가 아닙니다.");
        } else {
            add(doc, main, "p", "별도 서버 조회 시각: " + data.entry.observed + " · 작업자별 최신 기록만 표시");
            table(doc, main, ["대상", "상태", "입실 (KST)", "퇴실 (KST)", "입실서명", "퇴실서명"],
                data.entry.items);
        }

        add(doc, main, "h2", "7. 작업중지·대피 확인 기록");
        if (!data.suspension) {
            add(doc, main, "p", "중지·대피 상세 상태 조회 불가 또는 미제공. 별도 확인 필요.");
        } else {
            add(doc, main, "p", "별도 서버 조회 시각: " + data.suspension.observed);
            add(doc, main, "p", data.suspension.stopped + " · 서버 기록 건수 " + data.suspension.count);
            if (data.suspension.active) {
                add(doc, main, "p", "현재 중지 상태: " + data.suspension.active.status +
                    " / " + data.suspension.active.since);
                if (data.suspension.active.items.length) table(doc, main,
                    ["대상", "대피 확인 기록", "기록 시각 (KST)"], data.suspension.active.items);
                else add(doc, main, "p", "대피 확인 기록 미제공.");
            } else add(doc, main, "p", "현재 활성 중지 상세 기록 미제공.");
        }
        add(doc, main, "p", "앱의 기록은 실제 대피 완료 또는 위험 해소를 보증하지 않습니다.");

        add(doc, main, "h2", "8. 미통합 항목");
        add(doc, main, "p", "작업허가서 원본·전자서명 원문·승인 이력·AI 결과 원문·전체 입퇴실 변동 기록 및 모든 과거 중지 상세 기록은 아직 통합되지 않았습니다.");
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
        h.textContent = "시험 작업이력 PDF (2차)";
        const note = document.createElement("p");
        note.textContent = "최근 통신·통화·가스·입퇴실·중지 등 조회 가능한 시험 기록을 출력합니다. 실제 작업허가서가 아닙니다.";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "full";
        button.textContent = "작업이력 미리보기";
        const status = document.createElement("p");
        status.setAttribute("role", "status");
        status.setAttribute("aria-live", "polite");
        section.append(h, note, button, status);
        dashboard.append(section);

        button.onclick = async () => {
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
            button.disabled = true;
            const sid = session;
            const gen = typeof generation === "number" ? generation : null;
            let auth = typeof token === "string" ? token : "";
            const names = new Map(lastData.workers.map((w,i) => [w.id,"시험 작업자 " + (i+1)]));
            try {
                popup.opener = null;
                popup.document.body.textContent = "시험 작업이력 불러오는 중...";
                status.textContent = "입퇴실·중지 상세 이력 조회 중...";
                if (auth) {
                    const [entry, stop] = await Promise.all([
                        readDetail("entry_status", sid, auth),
                        readDetail("suspension_status", sid, auth)
                    ]);
                    // 세션이 변경되었으면 다른 세션 기록과 혼합하지 않는다.
                    if (session !== sid || (gen !== null && generation !== gen)) {
                        throw new Error("Session changed");
                    }
                    data.entry = summarizeEntry(entry, names);
                    data.suspension = summarizeStop(stop, names);
                }
                if (popup.closed) return;
                drawReport(popup, data);
                status.textContent = "시험 기록 미리보기를 열었습니다.";
            } catch {
                if (!popup.closed) popup.close();
                status.textContent = "미리보기 생성 실패 또는 세션 변경. 다시 시도하세요.";
            } finally {
                auth = "";
                button.disabled = false;
            }
        };
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, {once: true});
    } else init();
})();



