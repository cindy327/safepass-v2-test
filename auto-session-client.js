/*
 * KORAIL SAFE PASS 2.0
 * 모바일 세션 자동발급 및 연결
 * STEP 36-3-A / TEST ONLY
 */

(() => {

    'use strict';

    const API =
        'https://safepass-monitor.myeongeunyang495.workers.dev';

    const $ = id =>
        document.getElementById(id);

    function init() {

        if ($('as-panel')) return;

        const login = $('login');

        if (!login) {

            console.warn(
                'SAFE PASS: login container not found'
            );

            return;

        }

        const panel =
            document.createElement('section');

        panel.id = 'as-panel';

        // =====================================
        // 모바일 화면 디자인
        // =====================================

        panel.innerHTML = `

            <style>

                #as-panel {

                    box-sizing:border-box;
                    background:#f1f5f9;
                    border:1px solid #cbd5e1;
                    border-radius:14px;
                    padding:16px;
                    margin:0 0 16px;
                    color:#17365d;
                    line-height:1.6;

                }

                #as-panel * {

                    box-sizing:border-box;

                }

                #as-panel [hidden] {

                    display:none!important;

                }

                #as-panel label {

                    display:block;
                    font-weight:bold;
                    margin-top:12px;

                }

                #as-panel input,
                #as-panel textarea,
                #as-panel button {

                    display:block;
                    width:100%;
                    max-width:100%;
                    font:inherit;
                    font-size:18px;
                    padding:12px;
                    border-radius:9px;
                    min-height:50px;
                    margin:6px 0;

                }

                #as-panel input,
                #as-panel textarea {

                    border:1px solid #94a3b8;
                    background:white;
                    color:#172554;

                }

                #as-panel button {

                    border:0;
                    background:#1754a1;
                    color:white;
                    font-weight:bold;
                    cursor:pointer;

                }

                #as-panel button:disabled {

                    opacity:.5;
                    cursor:default;

                }

                #as-panel .as-green {

                    background:#18764c;

                }

                #as-panel .as-muted {

                    background:#475569;

                }

                #as-panel h2 {

                    font-size:22px;
                    margin:0 0 8px;

                }

                #as-panel p {

                    margin:8px 0;
                    overflow-wrap:anywhere;

                }

            </style>

            <h2>모바일 작업 시작</h2>

            <p>
                <strong>
                    시험용 · 실제 작업 및 출입 승인 불가
                </strong>
            </p>

            <button type="button"
                    id="as-open">

                ＋ 새 시험 작업 시작

            </button>

            <button type="button"
                    id="as-drill"
                    class="as-green">

                모의훈련 시작 (3명)

            </button>

            <div id="as-editor" hidden>

                <label for="as-site">

                    시험 작업개소

                </label>

                <input id="as-site"
                       maxlength="90"
                       placeholder="예: 시험 맨홀 1번"
                       autocomplete="off">

                <label for="as-workers">

                    시험 작업자 이름 (한 줄에 한 명)

                </label>

                <textarea id="as-workers"
                          rows="4"
                          maxlength="1500"
                          placeholder="시험 작업자 1&#10;시험 작업자 2">
                </textarea>

                <p>

                    1~20명, 가명만 입력하세요.
                    전화번호는 등록하지 않습니다.

                </p>

                <label for="as-key">

                    기존 관리자 시험용 인증키

                </label>

                <input id="as-key"
                       type="password"
                       autocomplete="off"
                       autocapitalize="none"
                       spellcheck="false">

                <button type="button"
                        id="as-create">

                    세션 자동 발급 및 연결

                </button>

                <button type="button"
                        id="as-cancel"
                        class="as-muted">

                    취소

                </button>

            </div>

            <p id="as-message"
               role="status"
               aria-live="polite">

                세션 ID와 감시인 토큰을
                직접 입력하지 않아도 됩니다.

            </p>

            <button type="button"
                    id="as-retry"
                    hidden>

                발급된 세션 다시 연결

            </button>

        `;

        login.prepend(panel);

        let busy = false;

        let issued = null;

        // =====================================
        // 1. 상태 메시지
        // =====================================

        function message(text, error = false) {

            $('as-message').textContent = text;

            $('as-message').style.color =

                error

                    ? '#b91c1c'

                    : '#17365d';

        }

        // =====================================
        // 2. 버튼 상태 관리
        // =====================================

        function controls() {

            for (const id of [

                'as-open',
                'as-drill',
                'as-create',
                'as-cancel',
                'as-site',
                'as-workers',
                'as-key'

            ]) {

                $(id).disabled =

                    busy ||

                    (

                        Boolean(issued) &&

                        [

                            'as-open',
                            'as-drill',
                            'as-create'

                        ].includes(id)

                    );

            }

            $('as-retry').hidden = !issued;

            $('as-retry').disabled = busy;

        }

        // =====================================
        // 3. 신규 작업 및 모의훈련 시작
        // =====================================

        function open(drill) {

            if (busy || issued) return;

            $('as-editor').hidden = false;

            $('as-site').value =

                drill

                    ? '모의훈련 작업개소'

                    : '시험 작업개소';

            $('as-workers').value =

                drill

                    ? '시험 작업자 1\n시험 작업자 2\n시험 작업자 3'

                    : '시험 작업자 1';

            $('as-key').value = '';

            message(

                '시험 정보를 확인하고 ' +

                '관리자 인증키를 입력하세요.'

            );

            $('as-key').focus();

        }

        // =====================================
        // 4. 감시인 화면 자동 연결
        // =====================================

        function connectIssued() {

            if (!issued) return;

            if (issued.expiresAt <= Date.now()) {

                issued = null;

                controls();

                message(

                    '세션이 만료되었습니다. ' +

                    '새 시험 작업을 시작하세요.',

                    true

                );

                return;

            }

            const sid = $('sid');

            const tok = $('tok');

            const connect = $('connect');

            if (

                !sid ||

                !tok ||

                !connect ||

                typeof connect.click !== 'function' ||

                !('value' in sid) ||

                !('value' in tok)

            ) {

                message(

                    '세션은 발급되었지만 기존 로그인 화면의 ' +

                    '자동 연결 요소를 찾지 못했습니다. ' +

                    '새로 발급하지 말고 화면 구조를 확인하세요.',

                    true

                );

                return;

            }

            // 세션 ID 및 감시인 토큰 자동 입력

            sid.value = issued.sessionId;

            tok.value = issued.monitorToken;

            message(

                '세션 발급 완료. ' +

                '기존 감시인 화면에 연결을 요청합니다.'

            );

            // 기존 접속 버튼 자동 실행

            connect.click();

        }

        // =====================================
        // 5. 버튼 연결
        // =====================================

        $('as-open').onclick =

            () => open(false);

        $('as-drill').onclick =

            () => open(true);

        $('as-cancel').onclick = () => {

            if (busy) return;

            $('as-key').value = '';

            $('as-editor').hidden = true;

        };

        $('as-retry').onclick =
            connectIssued;

        // =====================================
        // 6. 서버 세션 자동 발급
        // =====================================

        $('as-create').onclick = async () => {

            if (busy || issued) return;

            const site =
                $('as-site').value.trim();

            const names =
                $('as-workers').value

                    .split(/\r?\n/)

                    .map(x => x.trim())

                    .filter(Boolean);

            let key =
                $('as-key').value.trim();

            // 필수 입력사항 확인

            if (

                !site ||

                !names.length ||

                names.length > 20 ||

                names.some(x => x.length > 60) ||

                !key

            ) {

                message(

                    '시험 작업개소, ' +

                    '작업자 1~20명(각 60자 이하), ' +

                    '관리자 인증키를 확인하세요.',

                    true

                );

                return;

            }

            if (!confirm(

                '모의시험용 세션을 발급하시겠습니까? ' +

                '실제 작업에는 사용하지 마세요.'

            )) return;

            busy = true;

            controls();

            // 관리자 인증키 화면에서 제거

            $('as-key').value = '';

            message('시험 세션 발급 중...');

            const controller =
                new AbortController();

            const timer = setTimeout(

                () => controller.abort(),

                15000

            );

            try {

                const response = await fetch(

                    API + '/v3/session/create',

                    {

                        method:'POST',

                        headers:{

                            'Content-Type':
                                'application/json',

                            'Authorization':
                                'Bearer ' + key

                        },

                        body:JSON.stringify({

                            site:'[TEST] ' + site,

                            workers:names.map(

                                name => ({

                                    name,

                                    role:'작업원',

                                    phone:''

                                })

                            )

                        }),

                        cache:'no-store',

                        signal:controller.signal

                    }

                );

                // 관리자 인증 확인

                if (

                    response.status === 401 ||

                    response.status === 403

                ) {

                    throw new Error(

                        '관리자 인증키 또는 ' +

                        '접속 권한을 확인하세요.'

                    );

                }

                const data =
                    await response.json();

                if (!response.ok || !data.ok) {

                    throw new Error(

                        '서버가 세션 발급 성공을 ' +

                        '확인하지 못했습니다.'

                    );

                }

                // 발급정보 검증

                if (

                    !/^[a-f0-9-]{36}$/i.test(

                        data.sessionId || ''

                    ) ||

                    !/^[a-f0-9]{64}$/i.test(

                        data.monitorToken || ''

                    ) ||

                    !Number.isFinite(data.expiresAt) ||

                    data.expiresAt <= Date.now()

                ) {

                    throw new Error(

                        '서버 발급정보 형식 또는 ' +

                        '만료시간을 확인해야 합니다.'

                    );

                }

                // 발급된 세션 정보 보관
                // 현재 페이지 메모리에만 보관

                issued = {

                    sessionId:data.sessionId,

                    monitorToken:data.monitorToken,

                    expiresAt:data.expiresAt

                };

                $('as-editor').hidden = true;

                // 감시인 화면 자동 연결

                connectIssued();

            } catch (e) {

                message(

                    (

                        e.name === 'AbortError'

                            ? '응답 시간이 초과되었습니다.'

                            : e.message

                    ) +

                    '\n발급 결과가 불명확하면 ' +

                    '반복 발급하지 말고 ' +

                    '서버 상태를 먼저 확인하세요.',

                    true

                );

            } finally {

                key = '';

                clearTimeout(timer);

                busy = false;

                controls();

            }

        };

        // =====================================
        // 7. 관리자 인증키 보호
        // =====================================

        window.addEventListener(

            'pagehide',

            () => {

                $('as-key').value = '';

            }

        );

        controls();

    }

    // =====================================
    // 8. 화면 로딩 후 기능 실행
    // =====================================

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
