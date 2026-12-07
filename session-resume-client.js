/*
 * KORAIL SAFE PASS 2.0
 * 진행 중인 시험 작업 재접속
 * STEP 36-3-B / TEST ONLY
 */

(() => {

    'use strict';

    const API =
        'https://safepass-monitor.myeongeunyang495.workers.dev';

    const STORAGE_KEY =
        'safepass_test_monitor_session_v1';

    const $ = id =>
        document.getElementById(id);

    let busy = false;
    let saved = null;
    let memoryOnly = null;

    // =====================================
    // 1. 세션 정보 검증
    // =====================================

    function valid(data) {

        return Boolean(

            data &&

            /^[a-f0-9-]{36}$/i.test(
                data.sessionId || ''
            ) &&

            /^[a-f0-9]{64}$/i.test(
                data.monitorToken || ''
            ) &&

            Number.isFinite(data.expiresAt) &&

            data.expiresAt > Date.now()

        );

    }

    // =====================================
    // 2. 접속정보 저장 및 삭제
    // =====================================

    function removeSaved() {

        memoryOnly = null;

        saved = null;

        try {

            localStorage.removeItem(STORAGE_KEY);

        } catch {}

    }

    function readSaved() {

        try {

            const raw =
                localStorage.getItem(STORAGE_KEY);

            const data = raw
                ? JSON.parse(raw)
                : memoryOnly;

            if (valid(data)) {

                return data;

            }

            removeSaved();

            return null;

        } catch {

            return valid(memoryOnly)
                ? memoryOnly
                : null;

        }

    }

    function store(data) {

        if (!valid(data)) return false;

        const clean = {

            sessionId:data.sessionId,

            monitorToken:data.monitorToken,

            expiresAt:data.expiresAt,

            site:String(
                data.site || '시험 작업개소'
            ).slice(0,100),

            workerCount:Number.isInteger(
                data.workerCount
            ) ? data.workerCount : 0

        };

        memoryOnly = clean;

        saved = clean;

        try {

            localStorage.setItem(

                STORAGE_KEY,

                JSON.stringify(clean)

            );

            return true;

        } catch {

            return false;

        }

    }

    // =====================================
    // 3. 서버 접속정보 검증
    // =====================================

    async function verify(sid, tok) {

        const controller =
            new AbortController();

        const timeout = setTimeout(

            () => controller.abort(),

            10000

        );

        try {

            const response = await fetch(

                API + '/v3/session/' +

                encodeURIComponent(sid),

                {

                    method:'POST',

                    headers:{

                        'Content-Type':
                            'application/json',

                        'Authorization':
                            'Bearer ' + tok

                    },

                    body:JSON.stringify({

                        action:'status'

                    }),

                    cache:'no-store',

                    signal:controller.signal

                }

            );

            if (

                [401,403,404,410].includes(
                    response.status
                )

            ) {

                const error = new Error(

                    '세션이 만료되었거나 ' +
                    '접속 권한이 없습니다.'

                );

                error.expired = true;

                throw error;

            }

            if (!response.ok) {

                throw new Error(
                    '서버 연결 상태를 확인하세요.'
                );

            }

            const data = await response.json();

            if (

                !data.ok ||

                data.role !== 'monitor' ||

                data.sessionId !== sid ||

                !Number.isFinite(
                    data.expiresAt
                ) ||

                data.expiresAt <= Date.now()

            ) {

                throw new Error(
                    '감시인 세션 확인 실패'
                );

            }

            return data;

        } finally {

            clearTimeout(timeout);

        }

    }

    // =====================================
    // 4. 화면 디자인
    // =====================================

    function init() {

        if ($('sr-panel')) return;

        const login = $('login');

        if (!login) return;

        const panel =
            document.createElement('section');

        panel.id = 'sr-panel';

        panel.innerHTML = `

            <style>

                #sr-panel {

                    background:#ffffff;
                    border:2px solid #18764c;
                    border-radius:14px;
                    padding:16px;
                    margin:12px 0;
                    color:#17365d;
                    line-height:1.6;

                }

                #sr-panel [hidden] {

                    display:none!important;

                }

                #sr-panel h2 {

                    font-size:22px;
                    margin:0 0 12px;

                }

                #sr-panel button {

                    width:100%;
                    min-height:54px;
                    border:0;
                    border-radius:9px;
                    padding:12px;
                    font-size:18px;
                    font-weight:bold;
                    margin:6px 0;

                }

                #sr-continue {

                    background:#18764c;
                    color:white;

                }

                #sr-delete {

                    background:#e2e8f0;
                    color:#334155;

                }

                #sr-panel button:disabled {

                    opacity:.45;

                }

                #sr-clock {

                    font-size:30px;
                    font-weight:bold;
                    color:#1754a1;
                    font-variant-numeric:tabular-nums;

                }

                #sr-site {

                    font-size:20px;
                    font-weight:bold;
                    overflow-wrap:anywhere;

                }

                #sr-message {

                    font-weight:bold;
                    white-space:pre-wrap;

                }

                #sr-panel label {

                    display:block;
                    margin:10px 0;

                }

            </style>

            <h2>진행 중인 시험 작업</h2>

            <label>

                <input type="checkbox"
                       id="sr-remember">

                개인 스마트폰에 접속정보 저장

            </label>

            <p style="font-size:14px">

                공용 스마트폰에서는 선택하지 마세요.
                관리자 인증키는 저장하지 않습니다.

            </p>

            <div id="sr-details" hidden>

                <div>작업개소</div>

                <div id="sr-site">-</div>

                <p id="sr-workers">-</p>

                <div>세션 남은 시간</div>

                <div id="sr-clock">

                    00:00:00

                </div>

                <button type="button"
                        id="sr-continue">

                    ▶ 진행 중인 작업 이어하기

                </button>

                <button type="button"
                        id="sr-delete">

                    기기에 저장된 접속정보 삭제

                </button>

            </div>

            <p id="sr-message"
               role="status"
               aria-live="polite">

                저장된 접속정보를 확인합니다.

            </p>

        `;

        login.prepend(panel);

        let lastCapture = '';
        let captureBusy = false;

        // =====================================
        // 5. 상태 메시지
        // =====================================

        function message(text,error=false) {

            $('sr-message').textContent = text;

            $('sr-message').style.color =

                error

                    ? '#b91c1c'

                    : '#17365d';

        }

        // =====================================
        // 6. 남은 시간 및 화면 표시
        // =====================================

        function render() {

            if (!valid(saved)) {

                removeSaved();

                $('sr-details').hidden = true;

                $('sr-remember').checked = false;

                return;

            }

            $('sr-details').hidden = false;

            $('sr-site').textContent =
                saved.site;

            $('sr-workers').textContent =

                '등록 인원: ' +

                saved.workerCount + '명';

            const seconds = Math.max(

                0,

                Math.floor(

                    (saved.expiresAt - Date.now())

                    / 1000

                )

            );

            const hours =
                Math.floor(seconds / 3600);

            const minutes =
                Math.floor(seconds % 3600 / 60);

            const secs = seconds % 60;

            $('sr-clock').textContent =

                [hours,minutes,secs]

                    .map(v => String(v)
                        .padStart(2,'0'))

                    .join(':');

        }

        saved = readSaved();

        $('sr-remember').checked =
            Boolean(saved);

        render();

        message(

            saved

                ? '저장된 시험 작업이 있습니다.'

                : '저장된 시험 작업이 없습니다.'

        );

        // =====================================
        // 7. 기존 세션 자동 연결
        // =====================================

        $('sr-continue').onclick = async () => {

            if (busy || !valid(saved)) return;

            busy = true;

            $('sr-continue').disabled = true;

            $('sr-delete').disabled = true;

            $('sr-remember').disabled = true;

            const current = saved;

            try {

                message('기존 작업 확인 중...');

                const data = await verify(

                    current.sessionId,

                    current.monitorToken

                );

                if (saved !== current) return;

                const sid = $('sid');

                const tok = $('tok');

                const connect = $('connect');

                if (!sid || !tok || !connect) {

                    throw new Error(

                        '기존 로그인 화면 연결 요소를 ' +

                        '확인할 수 없습니다.'

                    );

                }

                sid.value =
                    current.sessionId;

                tok.value =
                    current.monitorToken;

                if (data.stopRequestedAt) {

                    message(

                        '작업중지 상태인 세션입니다. ' +

                        '재접속 후에도 중지 상태를 유지하세요.',

                        true

                    );

                    alert(

                        '작업중지 상태입니다. ' +

                        '임의로 작업을 재개하지 마세요.'

                    );

                } else {

                    message('기존 작업에 연결합니다.');

                }

                connect.click();

            } catch (error) {

                if (error.expired) {

                    removeSaved();

                    render();

                }

                message(error.message,true);

            } finally {

                busy = false;

                $('sr-continue').disabled = false;

                $('sr-delete').disabled = false;

                $('sr-remember').disabled = false;

            }

        };

        // =====================================
        // 8. 기기 접속정보 삭제
        // =====================================

        $('sr-delete').onclick = () => {

            if (busy) return;

            if (!confirm(

                '이 스마트폰에 저장된 접속정보를 ' +

                '삭제하시겠습니까?\n\n' +

                '서버 작업기록은 삭제되지 않습니다.'

            )) return;

            removeSaved();

            render();

            $('sr-remember').checked = false;

            lastCapture = '';

            message('기기의 접속정보를 삭제했습니다.');

        };

        $('sr-remember').onchange = () => {

            if (!$('sr-remember').checked) {

                removeSaved();

                render();

                message(

                    '접속정보를 기기에 저장하지 않습니다.'

                );

            }

        };

        // =====================================
        // 9. 신규 발급 및 정상 로그인 감지
        // =====================================

        async function capture() {

            if (

                captureBusy ||

                !$('sr-remember').checked ||

                !$('login')?.hidden

            ) return;

            const sid =

                typeof session === 'string'

                    ? session : '';

            const tok =

                typeof token === 'string'

                    ? token : '';

            if (

                !/^[a-f0-9-]{36}$/i.test(sid) ||

                !/^[a-f0-9]{64}$/i.test(tok)

            ) return;

            const captureKey = sid + ':' + tok;

            if (captureKey === lastCapture) return;

            captureBusy = true;

            try {

                const data = await verify(sid,tok);

                if (

                    !$('sr-remember').checked ||

                    !$('login')?.hidden ||

                    typeof session !== 'string' ||

                    typeof token !== 'string' ||

                    session !== sid ||

                    token !== tok

                ) return;

                const persisted = store({

                    sessionId:sid,

                    monitorToken:tok,

                    expiresAt:data.expiresAt,

                    site:data.site,

                    workerCount:

                        Array.isArray(data.workers)

                            ? data.workers.length

                            : 0

                });

                lastCapture = captureKey;

                render();

                message(

                    persisted

                        ? '시험 작업 접속정보 저장 완료'

                        : '기기 저장이 차단되었습니다. ' +

                          '현재 페이지에서만 유지합니다.',

                    !persisted

                );

            } catch (error) {

                message(

                    '접속정보를 저장하지 못했습니다. ' +

                    error.message,

                    true

                );

            } finally {

                captureBusy = false;

            }

        }

        // =====================================
        // 10. 세션 만료 및 접속 감시
        // =====================================

        setInterval(() => {

            if (saved && !valid(saved)) {

                removeSaved();

                render();

                message(

                    '시험 세션이 만료되었습니다. ' +

                    '새 시험 작업을 시작하세요.',

                    true

                );

            } else if (saved) {

                render();

            }

        },1000);

        setInterval(capture,3000);

        // 다른 탭에서 삭제한 정보 동기화

        window.addEventListener(

            'storage',

            event => {

                if (

                    event.key === STORAGE_KEY ||

                    event.key === null

                ) {

                    if (!event.newValue) {

                        memoryOnly = null;

                    }

                    saved = readSaved();

                    $('sr-remember').checked =
                        Boolean(saved);

                    render();

                }

            }

        );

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
