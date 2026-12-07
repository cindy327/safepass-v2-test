/*
 * KORAIL SAFE PASS 2.0
 * STEP 38-2
 * 작업개소 및 소속 자동 매핑
 * TEST ONLY
 */

(() => {

    "use strict";

    const $ = id =>
        document.getElementById(id);

    let spaces = [];
    let selected = null;

    const norm = v =>
        String(v || "")
            .replace(/\s+/g, "")
            .toLowerCase();

    const clean = v =>
        String(v || "").trim();

    const uniq = arr =>
        [...new Set(arr)];

    // ==================================
    // 1. 작업부서 분류
    // ==================================

    function splitDepts(v) {

        return String(v || "")
            .split(/[,;/]+/)
            .map(clean)
            .filter(Boolean);

    }

    function canonical(v) {

        const n = norm(v);

        if (n.includes("수정환경플랜트")) {
            return "㈜수정환경플랜트";
        }

        if (n.includes("성립종합환경")) {
            return "성립종합환경";
        }

        if (n === "수원건축") {
            return "수원건축사업소";
        }

        if (n === "외부업체") {
            return "외부업체(회사명 확인 필요)";
        }

        return clean(v);

    }

    function group(v) {

        const n = norm(v);

        if (!n) return "";

        if (n.includes("코레일테크")) {
            return "subsidiary";
        }

        if (
            /수정환경플랜트|성립종합환경|외부업체|㈜|\(주\)|회사|플랜트/.test(n)
        ) {
            return "external";
        }

        if (
            /사업소|철도교통관제센터/.test(n) ||
            n === "수원건축" ||
            n.endsWith("역")
        ) {
            return "korail";
        }

        return "external";

    }

    function deptsForGroup(g) {

        return uniq(

            spaces.flatMap(s =>

                splitDepts(s.workDept)

                    .filter(d => group(d) === g)

                    .map(canonical)

            )

        ).sort(
            (a,b) => a.localeCompare(b,"ko")
        );

    }

    function hasDept(s,dept) {

        return splitDepts(s.workDept)

            .some(d =>

                norm(canonical(d)) ===
                norm(canonical(dept))

            );

    }

    // ==================================
    // 2. 작업관리부서 후보
    // ==================================

    function office(v) {

        const x = clean(v)
            .replace(/사업소장$/,"사업소");

        if (
            /사업소/.test(x) &&
            !norm(x).includes("코레일테크")
        ) {
            return x;
        }

        return "";

    }

    function manager(s,g,dept) {

        if (g === "korail") {

            return "";

        }

        const supervisor = clean(
            s.externalSupervisor
        ).replace(
            /사업소장$/,"사업소"
        ).replace(
            /역장$/,"역"
        ).replace(
            /센터장$/,"센터"
        );

        if (g === "subsidiary") {

            return (

                office(supervisor) ||

                office(s.manageDept) ||

                "공사 관리사업소 확인 필요"

            );

        }

        if (g === "external") {

            if (
                group(supervisor) === "korail" &&
                norm(supervisor) !== norm(dept)
            ) {

                return supervisor;

            }

            const candidate =
                splitDepts(s.manageDept)

                    .find(d =>

                        group(d) === "korail" &&

                        norm(d) !== norm(dept)

                    );

            return candidate ||
                "발주처 확인 필요";

        }

        return "확인 필요";

    }

    // ==================================
    // 3. 협조부서 후보
    // ==================================

    function cooperation(s) {

        if (
            clean(s.coopDept) &&
            !/^(없음|-)$/.test(clean(s.coopDept))
        ) {

            return clean(s.coopDept);

        }

        for (const v of [

            s.site,

            s.detailLocation,

            s.manageNo

        ]) {

            const hits = clean(v)

                .match(/[가-힣A-Za-z0-9]+역/g)

                || [];

            if (hits.length) {

                return hits[0];

            }

        }

        return "해당 역 확인 필요";

    }

    // ==================================
    // 4. 기존 HTML 데이터 읽기
    // ==================================

    async function readOriginal(file) {

        if (!file) {

            throw new Error(
                "기존 HTML 파일을 선택하세요."
            );

        }

        if (file.size > 20 * 1024 * 1024) {

            throw new Error(
                "파일 용량 제한을 초과했습니다."
            );

        }

        const source = await file.text();

        // 기존 HTML의 JSON 데이터만 추출
        // 원본 HTML 스크립트는 실행하지 않음

        const match = source.match(

            /const\s+INITIAL_SPACES\s*=\s*(\[[^\r\n]*\])\s*;/

        );

        if (!match) {

            throw new Error(
                "기존 작업개소 데이터가 없습니다."
            );

        }

        const rows = JSON.parse(match[1]);

        if (
            !Array.isArray(rows) ||
            !rows.length
        ) {

            throw new Error(
                "작업개소 데이터 형식 오류"
            );

        }

        const ids = new Set();

        for (const row of rows) {

            if (
                !row ||
                row.id === undefined ||
                ids.has(String(row.id)) ||
                !clean(row.site) ||
                !clean(row.workDept)
            ) {

                throw new Error(
                    "누락 또는 중복 데이터 확인 필요"
                );

            }

            ids.add(String(row.id));

        }

        return rows;

    }

    // ==================================
    // 5. 모바일 화면 생성
    // ==================================

    function init() {

        if ($("sm-panel")) return;

        const siteInput = $("as-site");

        if (!siteInput) {

            console.warn(
                "자동 세션 발급 화면을 찾을 수 없습니다."
            );

            return;

        }

        const panel =
            document.createElement("section");

        panel.id = "sm-panel";

        const style =
            document.createElement("style");

        style.textContent = `

            #sm-panel {
                background:#ffffff;
                color:#17365d;
                border:1px solid #cbd5e1;
                border-radius:13px;
                padding:14px;
                margin:12px 0;
                line-height:1.6;
            }

            #sm-panel * {
                box-sizing:border-box;
            }

            #sm-panel [hidden] {
                display:none!important;
            }

            #sm-panel h3 {
                font-size:20px;
                margin:0 0 12px;
            }

            #sm-panel label {
                display:block;
                font-size:17px;
                font-weight:bold;
                margin:13px 0 6px;
            }

            #sm-panel select,
            #sm-panel input,
            #sm-panel button {
                width:100%;
                min-height:50px;
                border-radius:9px;
                padding:10px;
                font:inherit;
                margin:6px 0;
            }

            #sm-panel select,
            #sm-panel input {
                background:white;
                color:#17365d;
                border:1px solid #94a3b8;
            }

            #sm-panel button {
                background:#1754a1;
                color:white;
                border:0;
                font-size:17px;
                font-weight:bold;
            }

            #sm-panel button:disabled {
                opacity:.45;
            }

            #sm-panel .sm-info {
                background:#edf2f7;
                border-radius:10px;
                padding:12px;
                margin:8px 0;
                overflow-wrap:anywhere;
                white-space:pre-wrap;
            }

            #sm-panel .sm-note {
                font-size:13px;
                color:#64748b;
            }

            #sm-confirm-label {
                display:flex!important;
                align-items:center;
                gap:10px;
                font-size:16px!important;
            }

            #sm-confirm {
                width:25px!important;
                height:25px!important;
                min-height:25px!important;
                margin:0!important;
                flex:none;
            }

        `;

        document.head.appendChild(style);

        panel.innerHTML = `

            <h3>작업부서 및 개소 자동 선택</h3>

            <p class="sm-note">
                시험 전용 · 원본 파일은 서버로
                전송하지 않습니다.
            </p>

            <label for="sm-file">
                기존 웹앱 HTML 불러오기
            </label>

            <input type="file"
                   id="sm-file"
                   accept=".html,.htm">

            <p id="sm-data">
                작업개소 데이터 미등록
            </p>

            <div id="sm-form" hidden>

                <label for="sm-group">
                    ① 작업자 소속
                </label>

                <select id="sm-group">

                    <option value="">
                        소속을 선택하세요
                    </option>

                    <option value="korail">
                        한국철도공사
                    </option>

                    <option value="subsidiary">
                        자회사
                    </option>

                    <option value="external">
                        외부업체
                    </option>

                </select>

                <label for="sm-dept">
                    ② 작업부서
                </label>

                <select id="sm-dept"></select>

                <label for="sm-search">
                    ③ 역·시설 검색
                </label>

                <input id="sm-search"
                       type="search"
                       placeholder="역 또는 시설명 입력">

                <label for="sm-site">
                    ④ 역·시설 선택
                </label>

                <select id="sm-site"></select>

                <label for="sm-space">
                    ⑤ 세부 밀폐공간
                </label>

                <select id="sm-space"></select>

                <div id="sm-result"
                     class="sm-info"
                     hidden>

                    <strong>부서 매핑 결과</strong>

                    <p id="sm-work"></p>

                    <p id="sm-manager"></p>

                    <p id="sm-coop"></p>

                    <p id="sm-detail"></p>

                    <p class="sm-note">
                        매핑 결과는 확인용 후보입니다.
                        실제 관리부서 및 협조부서는
                        담당자가 별도로 확인해야 합니다.
                    </p>

                    <label id="sm-confirm-label">

                        <input type="checkbox"
                               id="sm-confirm">

                        선택 결과를 확인했습니다.

                    </label>

                    <button type="button"
                            id="sm-apply"
                            disabled>

                        시험 작업개소에 반영

                    </button>

                </div>

            </div>

            <p id="sm-message"
               role="status"
               aria-live="polite"></p>

        `;

        const label = document.querySelector(
            'label[for="as-site"]'
        );

        (label || siteInput)

            .insertAdjacentElement(
                "beforebegin",panel
            );

        // ==================================
        // 6. 목록 및 상태 갱신
        // ==================================

        function message(text,error=false) {

            $("sm-message").textContent = text;

            $("sm-message").style.color =

                error ? "#b91c1c" : "#17365d";

        }

        function options(
            id,
            values,
            placeholder
        ) {

            const target = $(id);

            target.replaceChildren(
                new Option(placeholder,"")
            );

            for (const item of values) {

                target.add(

                    new Option(
                        item.label,
                        item.value
                    )

                );

            }

        }

        function clearResult() {

            selected = null;

            $("sm-result").hidden = true;

            $("sm-confirm").checked = false;

            $("sm-apply").disabled = true;

        }

        function renderDepts() {

            const g = $("sm-group").value;

            options(

                "sm-dept",

                deptsForGroup(g).map(d => ({

                    label:d,

                    value:d

                })),

                "작업부서 선택"

            );

            $("sm-search").value = "";

            renderSites();

        }

        function renderSites() {

            clearResult();

            const dept = $("sm-dept").value;

            const query = norm(
                $("sm-search").value
            );

            const rows = spaces.filter(s =>

                dept &&

                hasDept(s,dept) &&

                norm([

                    s.site,

                    s.detailName,

                    s.detailLocation,

                    s.manageNo

                ].join(" ")).includes(query)

            );

            const names = uniq(

                rows.map(s => clean(s.site))

            ).sort(
                (a,b) => a.localeCompare(b,"ko")
            );

            options(

                "sm-site",

                names.map(name => ({

                    label:name,

                    value:name

                })),

                "역·시설 선택"

            );

            renderSpaces();

        }

        function renderSpaces() {

            clearResult();

            const dept = $("sm-dept").value;

            const site = $("sm-site").value;

            const rows = spaces.filter(s =>

                dept && site &&

                hasDept(s,dept) &&

                clean(s.site) === site

            );

            options(

                "sm-space",

                rows.map(s => ({

                    label:[

                        s.detailName,

                        s.manageNo,

                        s.detailLocation

                    ].filter(Boolean).join(" · "),

                    value:String(s.id)

                })),

                "세부 밀폐공간 선택"

            );

        }

        function renderResult() {

            clearResult();

            const id = $("sm-space").value;

            const dept = $("sm-dept").value;

            const g = $("sm-group").value;

            if (!id || !dept || !g) return;

            const s = spaces.find(

                x => String(x.id) === id

            );

            if (
                !s ||
                !hasDept(s,dept) ||
                clean(s.site) !== $("sm-site").value ||
                group(dept) !== g
            ) {

                message(
                    "작업개소를 다시 선택하세요.",
                    true
                );

                return;

            }

            selected = {

                spaceId:s.id,

                manageNo:clean(s.manageNo),

                site:clean(s.site),

                detailName:clean(s.detailName),

                detailLocation:
                    clean(s.detailLocation),

                workerGroup:g,

                workDept:dept,

                manageDept:manager(s,g,dept),

                coopDept:cooperation(s),

                mode:"TEST",

                verified:false

            };

            $("sm-work").textContent =

                "작업부서: " +
                selected.workDept;

            $("sm-manager").textContent =

                "작업관리부서: " +

                (
                    g === "korail"

                        ? "해당 없음 · 공사 직접작업"

                        : selected.manageDept +
                          " (확인 필요)"
                );

            $("sm-coop").textContent =

                "협조부서: " +
                selected.coopDept +
                " (확인 필요)";

            $("sm-detail").textContent =

                "세부 공간: " +
                selected.detailName +

                "\n관리번호: " +
                selected.manageNo;

            $("sm-result").hidden = false;

        }

        // ==================================
        // 7. 기존 데이터 불러오기
        // ==================================

        let loadVersion = 0;

        $("sm-file").onchange = async () => {

            const version = ++loadVersion;

            spaces = [];

            clearResult();

            $("sm-form").hidden = true;

            $("sm-data").textContent =
                "데이터 확인 중";

            try {

                const rows = await readOriginal(

                    $("sm-file").files[0]

                );

                if (
                    version !== loadVersion
                ) return;

                spaces = rows;

                $("sm-data").textContent =

                    "작업개소 " +
                    spaces.length +
                    "건 불러오기 완료";

                $("sm-form").hidden = false;

                $("sm-group").value = "";

                renderDepts();

                message(
                    "작업자 소속을 선택하세요."
                );

            } catch(error) {

                if (
                    version !== loadVersion
                ) return;

                $("sm-data").textContent =
                    "데이터 불러오기 실패";

                message(error.message,true);

            }

        };

        $("sm-group").onchange =
            renderDepts;

        $("sm-dept").onchange =
            renderSites;

        $("sm-search").oninput =
            renderSites;

        $("sm-site").onchange =
            renderSpaces;

        $("sm-space").onchange =
            renderResult;

        $("sm-confirm").onchange = () => {

            $("sm-apply").disabled =

                !selected ||

                !$("sm-confirm").checked;

        };

        // ==================================
        // 8. 시험 세션 입력창 반영
        // ==================================

        $("sm-apply").onclick = () => {

            if (
                !selected ||
                !$("sm-confirm").checked ||
                siteInput.disabled
            ) return;

            // 실제 시설정보의 서버 저장을 방지하기 위해
            // 이번 단계는 가상 시험 개소명만 반영

            siteInput.value =

                "모의훈련 선택 개소";

            siteInput.dispatchEvent(

                new Event("input",{

                    bubbles:true

                })

            );

            // 브라우저 메모리에서만 유지
            // localStorage 저장 및 외부 전송 금지

            window.SAFE_TEST_SITE_CONTEXT = {

                ...selected,

                selectionConfirmed:true,

                verified:false

            };

            message(

                "시험 개소명 반영 완료. " +

                "부서 매핑 정보는 현재 화면에만 유지됩니다."

            );

        };

        function invalidateSelection() {

            delete window.SAFE_TEST_SITE_CONTEXT;

            clearResult();

            $("sm-space").value = "";

        }

        for (const id of [

            "sm-file",

            "sm-group",

            "sm-dept",

            "sm-search",

            "sm-site",

            "sm-space"

        ]) {

            $(id).addEventListener(

                "change",

                () => {

                    delete window.SAFE_TEST_SITE_CONTEXT;

                }

            );

        }

        $("sm-search").addEventListener(

            "input",

            () => {

                delete window.SAFE_TEST_SITE_CONTEXT;

            }

        );

        for (const id of [

            "as-open",

            "as-drill",

            "as-cancel"

        ]) {

            $(id)?.addEventListener(

                "click",

                invalidateSelection

            );

        }

        options(
            "sm-dept",[],
            "작업부서 선택"
        );

        options(
            "sm-site",[],
            "역·시설 선택"
        );

        options(
            "sm-space",[],
            "세부 밀폐공간 선택"
        );

    }

    function start() {

        let count = 0;

        const timer = setInterval(() => {

            if ($("as-site")) {

                clearInterval(timer);

                init();

            } else if (++count >= 100) {

                clearInterval(timer);

                console.warn(
                    "작업개소 입력창 연결 실패"
                );

            }

        },100);

    }

    if (document.readyState === "loading") {

        document.addEventListener(

            "DOMContentLoaded",

            start,

            {once:true}

        );

    } else {

        start();

    }

})();
