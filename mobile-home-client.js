/*
 * KORAIL SAFE PASS 2.0
 * 모바일 첫 화면 통합 및 사용성 개선
 * STEP 36-3-C / TEST ONLY
 */

(() => {

    'use strict';

    const $ = id =>
        document.getElementById(id);

    function init() {

        if ($('mh-panel')) return;

        const login = $('login');
        const auto = $('as-panel');
        const resume = $('sr-panel');

        if (!login || !auto || !resume) {

            console.warn(
                'SAFE PASS: 모바일 화면 연결 요소 확인 필요'
            );

            return;

        }

        const newButton = $('as-open');
        const drillButton = $('as-drill');
        const resumeButton = $('sr-continue');
        const remember = $('sr-remember');
        const sid = $('sid');
        const tok = $('tok');
        const connect = $('connect');

        if (

            !newButton ||
            !drillButton ||
            !resumeButton ||
            !remember ||
            !sid ||
            !tok ||
            !connect

        ) {

            console.warn(
                'SAFE PASS: 기존 버튼 확인 필요'
            );

            return;

        }

        // =====================================
        // 1. 모바일 디자인
        // =====================================

        const style =
            document.createElement('style');

        style.textContent = `

            #mh-panel {

                color:#17365d;
                padding:8px 0;
                line-height:1.6;

            }

            #mh-panel * {

                box-sizing:border-box;

            }

            #mh-panel [hidden] {

                display:none!important;

            }

            #mh-panel button {

                display:block;
                width:100%;
                min-height:64px;
                padding:16px;
                margin:10px 0;
                border-radius:14px;
                border:none;
                font-size:20px;
                font-weight:bold;
                cursor:pointer;

            }

            #mh-new {

                background:#1754a1;
                color:white;

            }

            #mh-resume {

                background:#18764c;
                color:white;

            }

            #mh-resume:disabled {

                background:#64748b;
                color:white;
                opacity:1;

            }

            #mh-drill {

                background:white;
                color:#17365d;
                border:2px solid #17365d!important;

            }

            #mh-settings {

                background:#e2e8f0;
                color:#334155;
                font-size:17px!important;
                min-height:48px!important;

            }

            #mh-settings-box {

                background:#f1f5f9;
                border-radius:12px;
                padding:14px;

            }

            #mh-panel input[type="checkbox"] {

                display:inline-block!important;
                width:24px!important;
                min-width:24px!important;
                height:24px!important;
                min-height:24px!important;
                margin:0 8px 0 0!important;
                flex:none;

            }

            #mh-panel .mh-remember-label {

                display:flex!important;
                align-items:center;
                justify-content:flex-start;
                gap:8px;
                font-size:16px;
                padding:10px 0;

            }

            #mh-status {

                background:#f1f5f9;
                border-radius:10px;
                padding:12px;
                white-space:pre-wrap;
                overflow-wrap:anywhere;
                font-size:16px;

            }

            #mh-panel .mh-small {

                display:block;
                font-size:14px;
                font-weight:normal;
                margin-top:5px;

            }

            #as-panel,
            #sr-panel {

                box-sizing:border-box;

            }

        `;

        document.head.appendChild(style);

        // =====================================
        // 2. 통합 시작 화면 생성
        // =====================================

        const panel =
            document.createElement('section');

        panel.id = 'mh-panel';

        panel.innerHTML = `

            <h2>모바일 작업 시작</h2>

            <button type="button" id="mh-new">

                ＋ 새 작업 시작

                <span class="mh-small">

                    시험 작업 등록 및 자동 연결

                </span>

            </button>

            <button type="button"
                    id="mh-resume"
                    disabled>

                ▶ 진행 중인 작업

                <span id="mh-resume-info"
                      class="mh-small">

                    저장된 작업이 없습니다.

                </span>

            </button>

            <button type="button" id="mh-drill">

                모의훈련 시작

                <span class="mh-small">

                    시험용 작업자 3명 자동 등록

                </span>

            </button>

            <div id="mh-status"
                 role="status"
                 aria-live="polite">

                시험 작업을 선택하세요.

            </div>

            <button type="button"
                    id="mh-settings"
                    aria-expanded="false">

                ⚙ 기타 설정 ▼

            </button>

            <div id="mh-settings-box" hidden>

                <p>

                    개인 기기에서만 접속정보를
                    저장하세요.

                </p>

                <div id="mh-remember-area"></div>

                <div id="mh-manual-area"></div>

                <button type="button"
                        id="mh-forget">

                    저장된 접속정보 삭제

                </button>

            </div>

        `;

        login.prepend(panel);

        // =====================================
        // 3. 기존 자동발급 화면 연결
        // =====================================

        newButton.hidden = true;

        drillButton.hidden = true;

        panel.after(auto);

        function openCreation(drill) {

            auto.hidden = false;

            if (drill) {

                drillButton.click();

            } else {

                newButton.click();

            }

            auto.scrollIntoView({

                behavior:'smooth',

                block:'start'

            });

        }

        $('mh-new').onclick =
            () => openCreation(false);

        $('mh-drill').onclick =
            () => openCreation(true);

        // =====================================
        // 4. 기존 재접속 기능 연결
        // =====================================

        resume.hidden = true;

        $('mh-resume').onclick = () => {

            if (resumeButton.disabled) return;

            resumeButton.click();

        };

        // 기존 저장 체크박스를 이동
        // 이벤트 및 상태는 그대로 유지

        const rememberLabel =
            remember.closest('label');

        if (rememberLabel) {

            rememberLabel.classList.add(
                'mh-remember-label'
            );

            $('mh-remember-area')
                .appendChild(rememberLabel);

        }

        // =====================================
        // 5. 수동 입력란 기타 설정으로 이동
        // =====================================

        const manual =
            $('mh-manual-area');

        function moveField(input,labelText) {

            const oldLabel =

                login.querySelector(

                    'label[for="' + input.id + '"]'

                );

            if (oldLabel) {

                manual.appendChild(oldLabel);

            } else {

                const label =
                    document.createElement('label');

                label.htmlFor = input.id;

                label.textContent = labelText;

                manual.appendChild(label);

            }

            manual.appendChild(input);

        }

        moveField(sid,'세션 ID');

        moveField(tok,'감시인 토큰');

        tok.type = 'password';

        manual.appendChild(connect);

        // =====================================
        // 6. 기타 설정 열기 및 닫기
        // =====================================

        $('mh-settings').onclick = () => {

            const box =
                $('mh-settings-box');

            box.hidden = !box.hidden;

            $('mh-settings').textContent =

                box.hidden

                    ? '⚙ 기타 설정 ▼'

                    : '⚙ 기타 설정 ▲';

            $('mh-settings').setAttribute(

                'aria-expanded',

                String(!box.hidden)

            );

        };

        $('mh-forget').onclick = () => {

            const button =
                $('sr-delete');

            if (

                button &&

                !$('sr-details')?.hidden

            ) {

                button.click();

            } else {

                $('mh-status').textContent =

                    '삭제할 접속정보가 없습니다.';

            }

        };

        // =====================================
        // 7. 진행 중인 작업 상태 표시
        // =====================================

        function update() {

            const details =
                $('sr-details');

            const available = Boolean(

                details &&

                !details.hidden &&

                !resumeButton.disabled

            );

            $('mh-resume').disabled =
                !available;

            $('mh-forget').disabled =
                !available;

            const resumeInfo =
                $('mh-resume-info');

            if (available) {

                const site =

                    $('sr-site')?.textContent ||
                    '시험 작업개소';

                const time =

                    $('sr-clock')?.textContent ||
                    '-';

                resumeInfo.textContent =

                    site + ' / 남은 시간 ' + time;

            } else {

                resumeInfo.textContent =

                    '저장된 작업이 없습니다.';

            }

            $('mh-new').disabled =
                newButton.disabled;

            $('mh-drill').disabled =
                drillButton.disabled;

            const editor =
                $('as-editor');

            const retry =
                $('as-retry');

            // 기존 오류 메시지와 재연결 버튼 유지

            if (

                editor &&

                editor.hidden &&

                retry &&

                retry.hidden &&

                !$('as-create')?.disabled

            ) {

                const message =
                    $('as-message')?.textContent || '';

                // 자동발급 화면에 오류가 있으면
                // 오류 내용을 숨기지 않음

                if (

                    $('as-message')?.style.color ===
                        'rgb(185, 28, 28)'

                ) {

                    auto.hidden = false;

                } else {

                    auto.hidden = true;

                }

            }

            const resumeMessage =

                $('sr-message')?.textContent || '';

            if (resumeMessage) {

                $('mh-status').textContent =
                    resumeMessage;

            }

        }

        update();

        setInterval(update,1000);

    }

    if (document.readyState === 'loading') {

        document.addEventListener(

            'DOMContentLoaded',

            init,

            {once:true}

        );

    } else {

        init();

    }

})();
