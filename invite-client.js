'use strict';

(() => {

    const API =
        'https://safepass-monitor.myeongeunyang495.workers.dev';

    const page =
        location.pathname.split('/').pop();

    const role =
        page === 'monitor-v3.html'
            ? 'monitor'
            : page === 'worker-v3.html'
                ? 'worker'
                : null;

    if (!role) return;

    const params = new URLSearchParams(
        location.hash.slice(1)
    );

    const sid = params.get('sid');
    let code = params.get('code');

    // 일반 접속은 기존 로그인 방식 유지
    if (!sid && !code) return;

    // 주소창에서 초대 코드 제거
    history.replaceState(
        null,
        '',
        location.pathname + location.search
    );

    function show(text) {

        const msg =
            document.getElementById('message');

        if (msg) {
            msg.textContent = text;
        }

    }

    if (
        !sid ||
        !/^[a-f0-9-]{36}$/i.test(sid) ||
        !code ||
        !/^[a-f0-9]{64}$/.test(code)
    ) {

        show('유효하지 않은 초대 링크입니다.');
        return;

    }

    const login =
        document.getElementById('login');

    const sidInput =
        document.getElementById('sid');

    const tokenInput =
        document.getElementById('tok');

    const connect =
        document.getElementById('connect');

    if (
        !login ||
        !sidInput ||
        !tokenInput ||
        !connect
    ) {

        show('접속 화면 구성 오류');
        return;

    }

    const panel =
        document.createElement('section');

    panel.style.cssText =
        'background:#e7effa;' +
        'border:2px solid #1754a1;' +
        'border-radius:14px;' +
        'padding:20px;' +
        'margin-bottom:15px;';

    const title =
        document.createElement('h2');

    title.textContent =
        role === 'monitor'
            ? '감시인 초대 연결'
            : '작업자 초대 연결';

    const info =
        document.createElement('p');

    info.textContent =
        '시험용 초대 링크입니다. ' +
        '본인에게 전달된 링크인지 확인하세요.';

    const button =
        document.createElement('button');

    button.textContent =
        '초대 확인 및 연결하기';

    button.style.cssText =
        'width:100%;' +
        'min-height:65px;' +
        'background:#1754a1;' +
        'color:white;' +
        'font-size:20px;' +
        'font-weight:bold;' +
        'border:0;' +
        'border-radius:10px;';

    const cancel =
        document.createElement('button');

    cancel.textContent =
        '기존 수동 연결 사용';

    cancel.style.cssText =
        'width:100%;' +
        'min-height:50px;' +
        'background:#64748b;' +
        'color:white;' +
        'border:0;' +
        'border-radius:10px;' +
        'margin-top:10px;';

    panel.append(
        title,
        info,
        button,
        cancel
    );

    login.before(panel);
    login.hidden = true;

    cancel.onclick = () => {

        code = null;

        panel.remove();
        login.hidden = false;

        show('수동 연결 정보를 입력하세요.');

    };

    button.onclick = async () => {

        if (!code || button.disabled) {
            return;
        }

        button.disabled = true;
        cancel.disabled = true;

        button.textContent =
            '초대 인증 중...';

        const controller =
            new AbortController();

        const timeout = setTimeout(
            () => controller.abort(),
            10000
        );

        try {

            const response = await fetch(

                API +
                '/v3/session/' +
                encodeURIComponent(sid) +
                '/redeem',

                {

                    method: 'POST',

                    headers: {
                        'Content-Type':
                            'application/json'
                    },

                    body: JSON.stringify({
                        role,
                        code
                    }),

                    cache: 'no-store',

                    signal: controller.signal

                }

            );

            const data =
                await response.json();

            if (
                !response.ok ||
                !data.ok
            ) {

                throw new Error(
                    data.error ||
                    'HTTP ' + response.status
                );

            }

            if (
                data.sessionId !== sid ||
                data.role !== role ||
                typeof data.accessToken !== 'string' ||
                !/^[a-f0-9]{64}$/.test(data.accessToken)
            ) {

                throw new Error(
                    '초대 인증 정보 불일치'
                );

            }

            code = null;

            // 기존 로그인 기능 재활용

            sidInput.value =
                data.sessionId;

            tokenInput.value =
                data.accessToken;

            panel.remove();

            login.hidden = false;

            show('초대 인증 완료. 서버 연결 중...');

            connect.click();

        } catch (error) {

            code = null;

            button.textContent =
                '초대 인증 실패';

            info.textContent =
                '초대 링크 만료, 사용 완료 또는 ' +
                '통신 오류입니다. 관리자에게 ' +
                '새로운 초대 링크를 요청하세요.';

            cancel.disabled = false;

            show(
                '초대 인증 실패: ' +
                error.message
            );

        } finally {

            clearTimeout(timeout);

        }

    };

})();
