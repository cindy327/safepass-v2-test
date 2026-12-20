/*
 * KORAIL SAFE PASS 2.0
 * STEP 39-4/5 / TEST ONLY
 * 가상 작업개소 선택 및 시험 세션 개소명 연동
 */
(() => {
    "use strict";

    const API = "https://safepass-monitor.myeongeunyang495.workers.dev";
    const $ = id => document.getElementById(id);
    const clean = value => String(value ?? "").trim();
    const norm = value => clean(value).replace(/\s+/g, "").toLowerCase();
    const uniq = values => [...new Set(values)];
    // 이 단계에서는 사전에 정의한 가상 개소명만 세션으로 보낸다.
    // 실제 시설명, 내부 위치, 부서 정보는 세션 생성 요청에 포함하지 않는다.
    const TEST_LABELS = Object.freeze({
        "TEST-001": {site: "모의훈련 A시설", detailName: "배수 맨홀"},
        "TEST-002": {site: "모의훈련 B시설", detailName: "집수정"},
        "TEST-003": {site: "모의훈련 C시설", detailName: "저수조"}
    });

    function canonical(value) {
        const v = clean(value);
        const n = norm(v);
        if (n.includes("수정환경플랜트")) return "㈜수정환경플랜트";
        if (n.includes("성립종합환경")) return "성립종합환경";
        if (n === "수원건축") return "수원건축사업소";
        return v;
    }

    function departments(row) {
        return uniq(clean(row.workDept).split(/[,;/]+/).map(canonical).filter(Boolean));
    }

    function group(dept) {
        const n = norm(dept);
        if (n.includes("코레일테크")) return "subsidiary";
        if (/외부업체|수정환경플랜트|성립종합환경|㈜|\(주\)|회사|플랜트/.test(n)) return "external";
        if (/사업소|철도교통관제센터|역$/.test(n)) return "korail";
        return "external";
    }

    function validate(data) {
        const ids = new Set(["TEST-001", "TEST-002", "TEST-003"]);
        const fields = ["id", "manageNo", "site", "detailName", "detailLocation",
            "workDept", "manageDept", "coopDept"];
        if (!data || data.ok !== true || data.mode !== "TEST" ||
            !Array.isArray(data.sites) || data.sites.length !== 3 ||
            data.sites.some(row => !row || !ids.delete(row.id) ||
                row.manageNo !== row.id ||
                !fields.every(k => typeof row[k] === "string" && row[k].length <= 200) ||
                !/^모의훈련 [ABC]시설$/.test(row.site) ||
                !/^가상 시험구역 [ABC]$/.test(row.detailLocation) ||
                !departments(row).length)) {
            throw new Error("시험용 개소 데이터 형식이 일치하지 않습니다.");
        }
        return data.sites.map(row => Object.fromEntries(fields.map(k => [k, row[k]])));
    }

    function init() {
        if ($("sm-panel")) return true;
        const key = $("as-key");
        const siteInput = $("as-site");
        const create = $("as-create");
        if (!key || !siteInput || !create) return false;

        const panel = document.createElement("section");
        panel.id = "sm-panel";
        panel.style.cssText = "background:#fff;color:#17365d;border:1px solid #cbd5e1;border-radius:12px;padding:12px;margin:12px 0;";
        panel.innerHTML = `
            <style>
                #sm-panel [hidden] {display:none!important}
                #sm-panel select {
                    display:block;width:100%;min-height:50px;font:inherit;
                    border:1px solid #94a3b8;border-radius:9px;
                    background:white;color:#17365d;padding:10px;margin:6px 0;
                }
                #sm-panel .sm-detail {background:#edf2f7;border-radius:9px;padding:10px;white-space:pre-wrap;overflow-wrap:anywhere}
                #sm-panel .sm-check {display:flex!important;align-items:center;gap:10px}
                #sm-panel input[type=checkbox] {width:25px!important;height:25px;min-height:25px!important;margin:0!important;flex:none}
            </style>
            <h3>작업개소 자동 조회</h3>
            <p>시험 전용 · 가상 개소 3개만 조회합니다. 실제 작업 승인용이 아닙니다.</p>
            <button type="button" id="sm-load">서버 작업개소 불러오기</button>
            <p id="sm-data" role="status" aria-live="polite">관리자 시험용 인증키를 입력한 후 조회하세요.</p>
            <div id="sm-form" hidden>
                <label for="sm-group">① 작업자 소속</label>
                <select id="sm-group">
                    <option value="">소속 선택</option>
                    <option value="korail">한국철도공사 (모의)</option>
                    <option value="subsidiary">자회사 (모의)</option>
                    <option value="external">외부업체 (모의)</option>
                </select>
                <label for="sm-dept">② 작업부서</label>
                <select id="sm-dept"></select>
                <label for="sm-search">③ 역·시설 검색</label>
                <input id="sm-search" type="search" placeholder="가상 시설명 또는 공간명">
                <label for="sm-site">④ 역·시설 선택</label>
                <select id="sm-site"></select>
                <label for="sm-space">⑤ 세부 밀폐공간 선택</label>
                <select id="sm-space"></select>
                <div id="sm-result" hidden>
                    <div id="sm-detail" class="sm-detail"></div>
                    <p>자동 매핑은 확인용 후보입니다. 실제 담당자가 별도 확인해야 합니다.</p>
                    <label class="sm-check">
                        <input type="checkbox" id="sm-confirm">
                        시험 선택 결과를 확인했습니다.
                    </label>
                    <button type="button" id="sm-apply" disabled>시험 작업개소에 반영</button>
                </div>
            </div>
            <p id="sm-message" role="status" aria-live="polite"></p>
        `;
        key.insertAdjacentElement("afterend", panel);

        let rows = [];
        let selected = null;
        let version = 0;
        let controller = null;
        let applied = false;
        let previousSite = "";
        let appliedSiteLabel = "";
        let closed = false;

        function message(text, error = false) {
            $("sm-message").textContent = text;
            $("sm-message").style.color = error ? "#b91c1c" : "#17365d";
        }

        function options(id, values, placeholder) {
            const el = $(id);
            el.replaceChildren(new Option(placeholder, ""));
            for (const item of values) el.add(new Option(item.label, item.value));
            el.value = "";
        }

        function clearApplied(restore = true) {
            const shouldRestore = restore && applied &&
                siteInput.value === appliedSiteLabel && !siteInput.disabled;
            const original = previousSite;
            applied = false;
            previousSite = "";
            appliedSiteLabel = "";
            delete window.SAFE_TEST_SITE_CONTEXT;
            if (shouldRestore) {
                siteInput.value = original;
                siteInput.dispatchEvent(new Event("input", {bubbles: true}));
            }
        }

        function clearResult() {
            selected = null;
            clearApplied();
            $("sm-result").hidden = true;
            $("sm-detail").textContent = "";
            $("sm-confirm").checked = false;
            $("sm-apply").disabled = true;
        }

        function reset(restore = true) {
            version++;
            if (controller) controller.abort();
            controller = null;
            if (!restore) clearApplied(false);
            rows = [];
            clearResult();
            $("sm-form").hidden = true;
            $("sm-group").value = "";
            $("sm-search").value = "";
            options("sm-dept", [], "작업부서 선택");
            options("sm-site", [], "역·시설 선택");
            options("sm-space", [], "세부 공간 선택");
            $("sm-load").disabled = false;
            $("sm-data").textContent = "관리자 시험용 인증키를 입력한 후 조회하세요.";
            message("");
        }

        function filtered() {
            const dept = $("sm-dept").value;
            const q = norm($("sm-search").value);
            return rows.filter(row => dept &&
                departments(row).includes(dept) &&
                norm([row.site, row.detailName, row.detailLocation, row.manageNo].join(" ")).includes(q));
        }

        function renderDepts() {
            const g = $("sm-group").value;
            const values = g ? uniq(rows.flatMap(departments).filter(d => group(d) === g)) : [];
            options("sm-dept", values.sort((a,b) => a.localeCompare(b, "ko"))
                .map(d => ({label: d, value: d})), "작업부서 선택");
            $("sm-search").value = "";
            renderSites();
        }

        function renderSites() {
            clearResult();
            options("sm-site", uniq(filtered().map(row => row.site))
                .sort((a,b) => a.localeCompare(b, "ko"))
                .map(s => ({label: s, value: s})), "역·시설 선택");
            renderSpaces();
        }

        function renderSpaces() {
            clearResult();
            const site = $("sm-site").value;
            options("sm-space", filtered().filter(row => site && row.site === site)
                .map(row => ({
                    label: row.detailName + " · " + row.manageNo,
                    value: row.id
                })), "세부 공간 선택");
        }

        function renderResult() {
            clearResult();
            const dept = $("sm-dept").value;
            const g = $("sm-group").value;
            const row = filtered().find(r =>
                r.id === $("sm-space").value && r.site === $("sm-site").value);
            if (!row || !dept || group(dept) !== g) return;

            selected = {
                spaceId: row.id,
                manageNo: row.manageNo,
                site: row.site,
                detailName: row.detailName,
                detailLocation: row.detailLocation,
                workerGroup: g,
                workDept: dept,
                manageDept: g === "korail" ? "" : clean(row.manageDept) || "확인 필요",
                coopDept: clean(row.coopDept) || "확인 필요",
                mode: "TEST",
                verified: false
            };

            $("sm-detail").textContent = [
                "작업부서: " + selected.workDept,
                "작업관리부서: " + (g === "korail" ? "해당 없음 · 공사 직접작업 (후보)" : selected.manageDept + " (후보)"),
                "협조부서: " + selected.coopDept + " (후보)",
                "작업개소: " + selected.site,
                "세부 공간: " + selected.detailName,
                "관리번호: " + selected.manageNo
            ].join("\n");
            $("sm-result").hidden = false;
        }

        $("sm-load").onclick = async () => {
            if (closed || key.disabled || siteInput.disabled || controller) return;
            let auth = key.value.trim();
            if (!auth) {
                message("관리자 시험용 인증키를 먼저 입력하세요.", true);
                key.focus();
                return;
            }
            reset();
            const v = version;
            const c = new AbortController();
            controller = c;
            $("sm-load").disabled = true;
            $("sm-data").textContent = "서버 작업개소 조회 중...";
            const timer = setTimeout(() => c.abort(), 10000);
            try {
                const response = await fetch(API + "/v3/site-catalog", {
                    method: "POST",
                    headers: {Authorization: "Bearer " + auth},
                    cache: "no-store",
                    signal: c.signal
                });
                if (closed || v !== version || key.value.trim() !== auth) return;
                if (response.status === 401 || response.status === 403) {
                    throw new Error("관리자 인증키 또는 접근 권한을 확인하세요.");
                }
                if (response.status === 404) throw new Error("시험 개소 데이터 또는 조회 경로를 확인하세요.");
                if (response.status === 422) throw new Error("KV 시험 데이터 형식을 확인하세요.");
                if (!response.ok) throw new Error("서버 조회 실패 (HTTP " + response.status + ")");
                const data = await response.json();
                if (closed || v !== version || key.value.trim() !== auth) return;
                rows = validate(data);
                $("sm-form").hidden = false;
                $("sm-data").textContent = "시험 작업개소 " + rows.length + "건 자동 조회 완료";
                renderDepts();
                message("작업자 소속을 선택하세요.");
            } catch (error) {
                if (!closed && v === version) {
                    $("sm-data").textContent = "조회 실패";
                    message(error.name === "AbortError" ? "응답 시간이 초과되었습니다." : error.message, true);
                }
            } finally {
                auth = "";
                clearTimeout(timer);
                if (!closed && v === version) {
                    controller = null;
                    $("sm-load").disabled = false;
                }
            }
        };

        $("sm-group").onchange = renderDepts;
        $("sm-dept").onchange = () => {
            $("sm-search").value = "";
            renderSites();
        };
        $("sm-search").oninput = renderSites;
        $("sm-site").onchange = renderSpaces;
        $("sm-space").onchange = renderResult;
        $("sm-confirm").onchange = () => {
            $("sm-apply").disabled = !selected || !$("sm-confirm").checked;
            if (!$("sm-confirm").checked) clearApplied();
        };
        $("sm-apply").onclick = () => {
            if (closed || !selected || !$("sm-confirm").checked || siteInput.disabled) return;
            const fixture = Object.prototype.hasOwnProperty.call(TEST_LABELS, selected.spaceId)
                ? TEST_LABELS[selected.spaceId] : null;
            if (!fixture || selected.manageNo !== selected.spaceId ||
                selected.site !== fixture.site || selected.detailName !== fixture.detailName) {
                clearApplied();
                message("등록된 가상 개소명과 공간명이 일치하지 않습니다. 시험 KV 데이터를 확인하세요.", true);
                return;
            }
            if (!applied) previousSite = siteInput.value;
            applied = true;
            appliedSiteLabel = fixture.site + " · " + fixture.detailName + " · " + selected.spaceId;
            siteInput.value = appliedSiteLabel;
            siteInput.dispatchEvent(new Event("input", {bubbles: true}));
            window.SAFE_TEST_SITE_CONTEXT = {
                ...selected,
                sessionSiteLabel: appliedSiteLabel,
                selectionConfirmed: true,
                verified: false
            };
            message("가상 개소명 반영 완료: " + appliedSiteLabel +
                " · 아래 세션 발급 버튼을 누르세요. 부서 정보와 상세 위치는 이 화면에만 유지됩니다.");
        };

        siteInput.addEventListener("input", () => {
            if (applied && siteInput.value !== appliedSiteLabel) {
                clearApplied(false);
                $("sm-confirm").checked = false;
                $("sm-apply").disabled = true;
                message("개소명이 수동 변경되었습니다. 자동 선택을 사용하려면 선택 결과를 다시 확인하세요.");
            }
        });

        key.addEventListener("input", () => reset());
        for (const id of ["as-open", "as-drill", "as-cancel"]) {
            $(id)?.addEventListener("click", () => reset(false));
        }

        // 기존 자동 세션 발급에서 인증키를 지우는 과정에 맞추어 조회 요청 중단.
        // 선택된 가상 개소 정보는 현재 페이지 메모리에만 유지한다.
        create.addEventListener("click", () => {
            if (key.value === "" && siteInput.disabled) {
                version++;
                controller?.abort();
                controller = null;
                rows = [];
                $("sm-load").disabled = true;
                $("sm-form").hidden = true;
                $("sm-data").textContent = "시험 세션 발급 처리 중";
                message("");
            }
        });

        window.addEventListener("pagehide", () => {
            closed = true;
            reset(false);
            $("sm-load").disabled = true;
        });
        return true;
    }

    function start() {
        if (init()) return;
        let tries = 0;
        const timer = setInterval(() => {
            if (init() || ++tries >= 100) clearInterval(timer);
        }, 100);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start, {once: true});
    } else {
        start();
    }
})();



