/*
 * KORAIL SAFE PASS 2.0
 * 상단 고정 메뉴 및 VIEW 전환
 * TEST VERSION
 */

(() => {

    "use strict";

    const $ = id =>
        document.getElementById(id);

    const isMonitor =
        location.pathname.endsWith(
            "monitor-v3.html"
        );

    if (!isMonitor) return;

    if ($("sp-navigation")) return;

    const menus = [

        {
            id: "workers",
            title: "작업자 현황",
            icon: "👥"
        },

        {
            id: "suspension",
            title: "작업중지·대피 확인",
            icon: "⚠️",
            panel: "su-panel"
        },

        {
            id: "gas",
            title: "실시간 가스농도 모니터링",
            icon: "📊",
            panel: "gm-panel"
        },

        {
            id: "ai",
            title: "AI 안전성 점검",
            icon: "🤖",
            panel: "ai-panel"
        },

       {
    id: "permit",
    title: "작업허가서",
    icon: "📋",
    panel: "pc-panel"
},

{
    id: "approval",
    title: "전자서명·결재",
    icon: "✍️",
    panel: "ap-panel"
}


    ];

    let currentView = "workers";

    let activeKey = "";

    // ====================================
    // 메뉴 디자인
    // ====================================

    const css =
        document.createElement("style");

    css.textContent = `

        #sp-navigation {

            position:sticky;
            top:0;
            z-index:9990;

            background:#edf2f7;

            padding:8px 10px;

            box-shadow:0 3px 10px #00000018;

        }

        #sp-navigation[hidden] {

            display:none !important;

        }

        #sp-menu-grid {

            display:grid;

            grid-template-columns:
                repeat(2,minmax(0,1fr));

            gap:7px;

        }

        #sp-menu-grid button {

            min-height:58px;

            width:100%;
            min-width:0;
            box-sizing:border-box;
            overflow-wrap:anywhere;

            padding:8px;

            border:1px solid #cbd5e1;

            border-radius:10px;

            background:white;

            color:#17365d;

            font-size:16px;

            font-weight:bold;

            line-height:1.4;

            cursor:pointer;

        }

        #sp-menu-grid button.active {

            background:#1754a1;

            color:white;

            border-color:#1754a1;

        }

        #sp-menu-grid button:disabled {

            opacity:.45;

        }

        #sp-view-area {

            width:100%;

            box-sizing:border-box;

        }

        .sp-view-inactive {

            display:none !important;

        }

        #sp-navigation #gm-warning {

            position:static !important;

            background:#b91c1c;

            color:white;

            padding:14px;

            margin:0 0 8px;

            border-radius:10px;

            font-size:17px;

            font-weight:bold;

            line-height:1.6;

            white-space:pre-line;

            overflow-wrap:anywhere;

            max-height:30vh;

            overflow-y:auto;

        }

        #sp-navigation #gm-warning[hidden] {

            display:none !important;

        }

        #sp-view-title {

            font-size:17px;

            font-weight:bold;

            color:#17365d;

            padding:8px 0 2px;

        }

        @media(min-width:900px) {

            #sp-menu-grid {

                grid-template-columns:
                    repeat(6,minmax(0,1fr));

            }

        }

    `;

    document.head.appendChild(css);

    // ====================================
    // 상단 고정 메뉴 생성
    // ====================================

    const navigation =
        document.createElement("nav");

    navigation.id = "sp-navigation";

    navigation.hidden = true;

    navigation.setAttribute(
        "aria-label",
        "SAFE PASS 기능 메뉴"
    );

    const menuGrid =
        document.createElement("div");

    menuGrid.id = "sp-menu-grid";

    const viewTitle =
        document.createElement("div");

    viewTitle.id = "sp-view-title";

    navigation.append(
        menuGrid,
        viewTitle
    );

    const viewArea =
        document.createElement("div");

    viewArea.id = "sp-view-area";

    document.body.prepend(navigation);

    navigation.after(viewArea);

    // ====================================
    // 기존 가스 위험 경고 상단 유지
    // ====================================

    const warning = $("gm-warning");

    if (warning) {

        navigation.prepend(warning);

    }

    // ====================================
    // 기능별 메뉴 버튼 생성
    // ====================================

    for (const menu of menus) {

        const button =
            document.createElement("button");

        button.id =
            "sp-menu-" + menu.id;

        button.type = "button";

        button.textContent =
            menu.icon + " " + menu.title;

        button.onclick = () => {

            showView(menu.id);

        };

        menuGrid.appendChild(button);

    }

    // ====================================
    // 기존 기능 패널 연결
    // ====================================

    function attachPanels() {

        for (const menu of menus) {

            if (!menu.panel) continue;

            const panel = $(menu.panel);

            const button =
                $("sp-menu-" + menu.id);

            button.disabled = !panel;

            if (

                panel &&

                panel.parentElement !== viewArea

            ) {

                viewArea.appendChild(panel);

                // DOMContentLoaded 이후 생성된 su-panel도 현재 탭에 맞춰 표시한다.
                panel.classList.toggle(
                    "sp-view-inactive",
                    menu.id !== currentView
                );

            }

        }

    }

    // ====================================
    // 기능별 화면 전환
    // ====================================

    function showView(id, scroll = true) {

        const target = menus.find(

            menu => menu.id === id

        );

        if (!target) return;

        if (
            target.panel &&
            !$(target.panel)
        ) return;

        currentView = id;

        for (const menu of menus) {

            const button =
                $("sp-menu-" + menu.id);

            const active =
                menu.id === id;

            button.classList.toggle(

                "active",

                active

            );

            button.setAttribute(

                "aria-pressed",

                String(active)

            );

            if (menu.panel) {

                const panel = $(menu.panel);

                if (panel) {

                    panel.classList.toggle(

                        "sp-view-inactive",

                        !active

                    );

                }

            }

        }

        viewTitle.textContent =
            target.title;

        // 기존 접이식 대피 확인 화면을 펼친다.
        // 기존 suspension-client.js의 toggle 이벤트가 상태를 조회한다.
        if (id === "suspension" && scroll) {
            const details = $("su-details");
            if (details && !details.open) details.open = true;
        }

        // 기존 작업자 모니터링은 유지하고
        // 추가 기능만 선택적으로 표시

        viewArea.hidden =
            id === "workers";

        if (scroll) {

            window.scrollTo({

                top:0,

                behavior:"auto"

            });

        }

    }

    // ====================================
    // 기존 세션 로그인 연동
    // ====================================

    function updateConnection() {

        // 일부 모듈은 DOMContentLoaded에서 패널을 뒤늦게 생성한다.
        attachPanels();

        const sid =
            typeof session === "string"
                ? session
                : "";

        const tok =
            typeof token === "string"
                ? token
                : "";

        const connected = Boolean(

            sid &&

            tok &&

            $("login")?.hidden

        );

        navigation.hidden =
            !connected;

        const key = connected
            ? sid + ":" + tok
            : "";

        if (key !== activeKey) {

            activeKey = key;

            showView("workers", false);

        }

        viewArea.hidden =

            !connected ||

            currentView === "workers";

    }

    // ====================================
    // 초기화
    // ====================================

    attachPanels();

    showView("workers", false);

    updateConnection();

    setInterval(

        updateConnection,

        500

    );

})();



