'use strict';

const API =
    'https://safepass-monitor.myeongeunyang495.workers.dev';

const $ = id => document.getElementById(id);

let session = '';
let token = '';
let timer = null;
let generation = 0;
let busy = false;
let lastGood = 0;

// 시간 표시
const fmt = v => v
    ? new Date(v).toLocaleString('ko-KR')
    : '기록 없음';

// 버튼 활성화 및 비활성화
function controls(on) {

    $('phoneBtn').disabled = !on;
    $('stopBtn').disabled = !on;

}

// 통신 상태 확인 불가 처리
function unknown(reason) {

    lastGood = 0;

    controls(false);

    $('network').textContent = reason;

    $('detail').textContent =
        '현재 상태 확인 불가';

    const labels = {
        worker: '작업자 통신',
        monitor: '감시인 통신',
        ack: '작업자 응답',
        phone: '직접 통화 기록',
        stop: '작업중지 상태',
        sos: '긴급 신호'
    };

    for (
        const [id, label]
        of Object.entries(labels)
    ) {

        $(id).textContent =
            label + ': 확인 불가';

    }

}

// 서버 응답을 화면에 표시
function render(d) {

    lastGood = Date.now();

    $('network').textContent =
        '서버 응답 확인';

    $('detail').textContent =
        '최근 조회: ' + fmt(lastGood);

    $('worker').textContent =
        '작업자 통신: ' +
        (
            d.workerConnected
            ? '최근 신호 있음'
            : '최근 신호 없음'
        ) +
        ' / ' +
        fmt(d.workerLastSeen);

    $('monitor').textContent =
        '감시인 통신: ' +
        (
            d.monitorConnected
            ? '최근 신호 있음'
            : '최근 신호 없음'
        );

    $('ack').textContent =
        '작업자 응답: ' +
        fmt(d.lastAck);

    $('phone').textContent =
        '직접 통화 기록: ' +
        fmt(d.lastPhoneCheck);

    $('stop').textContent =
        '작업중지 상태: ' +
        (
            !d.stopRequested
            ? '요청 기록 없음'
            : d.stopReceived
                ? '수신 확인됨 (대피 미확인)'
                : '요청됨 · 수신 미확인'
        );

    $('sos').textContent =
        '긴급 신호: ' +
        (
            d.emergency
            ? '발생 — 직접 비상 대응 필요'
            : '기록 없음 (안전 보증 아님)'
        );

    controls(true);

}

// Cloudflare Worker API 통신
async function send(action) {

    if (!session || busy) {
        return false;
    }

    busy = true;

    const g = generation;

    const controller =
        new AbortController();

    const timeout = setTimeout(
        () => controller.abort(),
        7000
    );

    try {

        const r = await fetch(

            API +
            '/session/' +
            encodeURIComponent(session),

            {

                method: 'POST',

                headers: {

                    Authorization:
                        'Bearer ' + token,

                    'Content-Type':
                        'application/json'

                },

                body: JSON.stringify({
                    action
                }),

                cache: 'no-store',

                signal: controller.signal

            }

        );

        if (!r.ok) {

            throw Error(
                'HTTP ' + r.status
            );

        }

        const d = await r.json();

        if (
            !d.ok ||
            d.role !== 'monitor' ||
            d.sessionId !== session
        ) {

            throw Error(
                '감시인 권한 또는 응답 오류'
            );

        }

        if (g !== generation) {

            return false;

        }

        render(d);

        return true;

    } catch (e) {

        if (g === generation) {

            unknown('통신 오류');

            $('message').textContent =
                '서버 확인 실패: ' +
                e.message +
                ' — 직접 연락으로 확인하세요.';

        }

        return false;

    } finally {

        clearTimeout(timeout);

        busy = false;

    }

}

// 연결 종료
function disconnect() {

    generation++;

    clearInterval(timer);

    timer = null;

    session = '';
    token = '';

    $('tok').value = '';

    $('login').hidden = false;

    $('disconnect').disabled = true;

    unknown('미연결');

    $('message').textContent =
        '연결 종료';

}

// 감시인 연결 버튼
$('connect').onclick = async () => {

    if (busy) return;

    const s = $('sid').value.trim();

    const t = $('tok').value.trim();

    if (
        !/^[a-f0-9-]{36}$/i.test(s) ||
        !t
    ) {

        $('message').textContent =
            '세션 ID와 감시인 토큰을 확인하세요.';

        return;

    }

    generation++;

    session = s;
    token = t;

    $('connect').disabled = true;

    $('message').textContent = '';

    const g = generation;

    const ok = await send('heartbeat');

    $('connect').disabled = false;

    if (g !== generation) return;

    if (!ok) {

        session = '';
        token = '';

        return;

    }

    $('tok').value = '';

    $('login').hidden = true;

    $('disconnect').disabled = false;

    clearInterval(timer);

    // 5초 간격으로 서버 연결 확인
    timer = setInterval(
        () => send('heartbeat'),
        5000
    );

};

// 직접 통화 확인 기록
$('phoneBtn').onclick = async () => {

    if (busy) return;

    if (
        !confirm(
            '실제로 작업자와 통화하여 상태를 확인했습니까?'
        )
    ) return;

    $('message').textContent =
        await send('phone_check')
        ? '직접 통화 완료 기록 저장됨'
        : '저장 확인 실패 — 직접 확인 필요';

};

// 긴급 작업중지 요청
$('stopBtn').onclick = async () => {

    if (busy) return;

    if (
        !confirm(
            '시험 작업중지 요청을 전송합니까?'
        )
    ) return;

    $('message').textContent =
        await send('stop')
        ? '중지 요청 저장됨 — 수신 및 대피는 별도 확인'
        : '요청 저장 확인 실패 — 직접 연락 필요';

};

// 연결 종료 버튼
$('disconnect').onclick = disconnect;

// 장시간 서버 응답이 없는 경우
setInterval(() => {

    if (
        session &&
        lastGood &&
        Date.now() - lastGood > 12000
    ) {

        unknown('최근 서버 응답 없음');

    }

}, 1000);

// 스마트폰 화면 비활성화 감지
document.addEventListener(
    'visibilitychange',
    () => {

        if (document.hidden && session) {

            unknown(
                '화면 비활성 — 통신 상태 확인 불가'
            );

        } else if (session) {

            send('heartbeat');

        }

    }
);

// 인터넷 연결 단절 감지
window.addEventListener(
    'offline',
    () => {

        if (session) {

            unknown('인터넷 연결 끊김');

        }

    }
);
