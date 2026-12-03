
/* ==========================================================
   KORAIL 밀폐 SAFE PASS
   iPhone / iPad Safari 통합 호환 패치
   PDF 서명 잘림 방지
   VERSION: 2026.12.03 V2
   ========================================================== */

(function () {
  'use strict';

  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (
      navigator.platform === 'MacIntel' &&
      navigator.maxTouchPoints > 1
    );

  const $id = id => document.getElementById(id);

  const q = (selector, root = document) =>
    root.querySelector(selector);

  const qa = (selector, root = document) =>
    Array.from(root.querySelectorAll(selector));


  /* ==========================================================
     1. 서명 좌표 분석 및 PDF 크기 자동 보정
     ========================================================== */

  function parsePaths(value) {
    try {
      const paths =
        typeof value === 'string'
          ? JSON.parse(value || '[]')
          : value;

      if (!Array.isArray(paths)) return [];

      return paths
        .filter(Array.isArray)
        .map(path =>
          path.filter(point =>
            Array.isArray(point) &&
            Number.isFinite(Number(point[0])) &&
            Number.isFinite(Number(point[1]))
          ).map(point => [
            Number(point[0]),
            Number(point[1])
          ])
        )
        .filter(path => path.length > 0);

    } catch (error) {
      return [];
    }
  }


  function getSignatureBounds(paths) {

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    paths.forEach(path => {
      path.forEach(([x, y]) => {

        minX = Math.min(minX, x);
        minY = Math.min(minY, y);

        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);

      });
    });

    if (!Number.isFinite(minX)) return null;

    return {
      minX,
      minY,
      maxX,
      maxY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY)
    };
  }


  function fitSignature(value, width, height) {

    const paths = parsePaths(value);
    const bounds = getSignatureBounds(paths);

    if (!bounds) return [];

    const paddingX = Math.max(8, width * 0.07);
    const paddingY = Math.max(8, height * 0.08);

    const availableWidth =
      width - paddingX * 2;

    const availableHeight =
      height - paddingY * 2;

    const scale = Math.min(
      availableWidth / bounds.width,
      availableHeight / bounds.height
    );

    const offsetX =
      (width - bounds.width * scale) / 2 -
      bounds.minX * scale;

    const offsetY =
      (height - bounds.height * scale) / 2 -
      bounds.minY * scale;

    return paths.map(path =>
      path.map(([x, y]) => [
        x * scale + offsetX,
        y * scale + offsetY
      ])
    );
  }


  /* ==========================================================
     2. PDF 서명 출력
     원본 저장 데이터는 수정하지 않음
     ========================================================== */

  function installPDFSignatureFix() {

    if (typeof signSvgFromJson !== 'function') {
      console.warn('[SAFE PASS] PDF 서명 함수 없음');
      return;
    }

    signSvgFromJson = function (
      value,
      width = 600,
      height = 180
    ) {

      const paths = fitSignature(
        value,
        width,
        height
      );

      const lines = paths.map(path => {

        if (path.length === 1) {

          return `
            <circle
              cx="${path[0][0]}"
              cy="${path[0][1]}"
              r="2"
              fill="#111"
            />
          `;

        }

        const points = path
          .map(([x, y]) =>
            `${x.toFixed(2)},${y.toFixed(2)}`
          )
          .join(' ');

        return `
          <polyline
            points="${points}"
            fill="none"
            stroke="#111"
            stroke-width="4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        `;

      }).join('');

      return `
        <div class="safe-pdf-signature-box">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 ${width} ${height}"
            preserveAspectRatio="xMidYMid meet"
          >
            ${lines}
          </svg>
        </div>
      `;
    };
  }


  /* ==========================================================
     3. PDF 출력용 CSS
     ========================================================== */

  function installPrintCSS() {

    if ($id('safePassPrintFixV2')) return;

    const style = document.createElement('style');

    style.id = 'safePassPrintFixV2';

    style.textContent = `

      .safe-pdf-signature-box {
        width: 100%;
        height: 13mm;
        box-sizing: border-box;
        border: 1px solid #888;
        padding: 1mm;
        background: #fff;
      }

      .safe-pdf-signature-box svg {
        display: block !important;
        width: 100% !important;
        height: 100% !important;
        max-width: 100% !important;
      }

      @media print {

        @page {
          size: A4 portrait;
          margin: 8mm;
        }

        #printPermitSheet {
          width: 100% !important;
          max-width: none !important;
          overflow: visible !important;
          color: #111 !important;
          background: #fff !important;
        }

        #printPermitSheet table {
          width: 100% !important;
          table-layout: fixed !important;
          border-collapse: collapse !important;
        }

        #printPermitSheet tr {
          break-inside: avoid !important;
          page-break-inside: avoid !important;
        }

        .print-approvals {
          display: table !important;
          width: 100% !important;
          table-layout: fixed !important;
          border-collapse: collapse !important;

          break-inside: avoid !important;
          page-break-inside: avoid !important;
        }

        .print-approvals > div {
          display: table-cell !important;
          width: 33.333% !important;
          vertical-align: top !important;
          box-sizing: border-box !important;
          padding: 2mm !important;
          border: 1px solid #111 !important;
        }

        .print-sign {
          vertical-align: middle !important;
          padding: 1mm !important;
        }

        .safe-pdf-signature-box {
          width: 100% !important;
          height: 13mm !important;
          min-height: 13mm !important;
          max-height: 13mm !important;
          box-sizing: border-box !important;
        }

        .safe-pdf-signature-box svg {
          display: block !important;
          width: 100% !important;
          height: 100% !important;
          max-width: 100% !important;
          margin: 0 !important;
        }

        .print-gas-round {
          break-inside: avoid !important;
          page-break-inside: avoid !important;
        }

      }
    `;

    document.head.appendChild(style);
  }


  /* ==========================================================
     4. iPhone / iPad 입력 및 화면 호환 CSS
     ========================================================== */

  function installIOSCSS() {

    if (!isIOS) return;
    if ($id('safePassIOSFixV2')) return;

    document.documentElement.classList.add(
      'safe-ios-device'
    );

    const style = document.createElement('style');

    style.id = 'safePassIOSFixV2';

    style.textContent = `

      @media screen {

        html.safe-ios-device {
          -webkit-text-size-adjust: 100%;
          text-size-adjust: 100%;
          min-height: 100%;
        }

        .safe-ios-device body {
          min-height: 100vh;
          min-height: 100dvh;
        }

        /* 텍스트 입력 시 Safari 자동 확대 방지 */

        .safe-ios-device input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]),

        .safe-ios-device textarea,

        .safe-ios-device select {
          font-size: 16px !important;
          box-sizing: border-box !important;
          max-width: 100% !important;
          min-width: 0 !important;
        }

        .safe-ios-device input:not([readonly]),

        .safe-ios-device textarea:not([readonly]) {
          -webkit-user-select: text !important;
          user-select: text !important;
        }

        /* 버튼 터치 안정화 */

        .safe-ios-device button,

        .safe-ios-device a,

        .safe-ios-device [role="button"] {
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }

        /* 입력칸의 터치 기능 유지 */

        .safe-ios-device input:focus,

        .safe-ios-device textarea:focus,

        .safe-ios-device select:focus {
          outline-offset: 2px;
        }

        /* 허가서 화면 상단 고정바 충돌 제거 */

        .safe-ios-device body.safe-stage-permit
        #view-permit {

          padding-top: calc(
            12px + env(safe-area-inset-top)
          ) !important;

          padding-bottom: calc(
            30px + env(safe-area-inset-bottom)
          ) !important;

          width: 100% !important;
          max-width: 100% !important;
          box-sizing: border-box !important;
        }

        .safe-ios-device body.safe-stage-permit
        #view-permit .permit-actions {

          position: static !important;
          inset: auto !important;
          transform: none !important;
          width: 100% !important;
          max-width: 100% !important;
          z-index: auto !important;

          backdrop-filter: none !important;
          -webkit-backdrop-filter: none !important;
        }

        .safe-ios-device
        #view-permit .permit-form,

        .safe-ios-device
        #view-permit .permit-wizard-track,

        .safe-ios-device
        #view-permit .permit-wizard-slide {

          width: 100% !important;
          max-width: 100% !important;
          min-width: 0 !important;

          box-sizing: border-box !important;
          overflow: visible !important;
          transform: none !important;
        }

        .safe-ios-device
        #view-permit .permit-wizard-controls {

          position: static !important;
          inset: auto !important;
          transform: none !important;

          width: 100% !important;
          max-width: 100% !important;
          pointer-events: auto !important;
        }

        /* 날짜 및 시간 입력 */

        .safe-ios-device input[type="date"],

        .safe-ios-device input[type="time"],

        .safe-ios-device input[type="datetime-local"] {

          min-height: 48px !important;
          max-width: 100% !important;

          -webkit-appearance: none;
          appearance: none;
        }

        /* 가로로 긴 안전조치 표 */

        .safe-ios-device .permit-table-wrap {
          overflow-x: auto !important;
          max-width: 100% !important;
          -webkit-overflow-scrolling: touch;
        }

        /* 서명 영역에서만 스크롤 차단 */

        .safe-ios-device #workSignCanvas,

        .safe-ios-device #manageSignCanvas,

        .safe-ios-device #coopSignCanvas,

        .safe-ios-device #signatureLargeCanvas,

        .safe-ios-device .worker-mini-pad canvas {

          touch-action: none !important;

          -webkit-user-select: none !important;
          user-select: none !important;

          -webkit-touch-callout: none !important;

          max-width: 100% !important;
        }

        /* 큰 서명 팝업 */

        .safe-ios-device .signature-dialog {

          max-height: calc(100vh - 24px);
          max-height: calc(100dvh - 24px);

          overflow-y: auto !important;

          -webkit-overflow-scrolling: touch;
        }

        .safe-ios-device .signature-modal.open {
          overscroll-behavior: contain;
        }

        /* 선택 완료된 초기 로딩 화면 */

        .safe-ios-device #bootSplash.hide {
          display: none !important;
          pointer-events: none !important;
        }

      }

    `;

    document.head.appendChild(style);

  }


  /* ==========================================================
     5. 작업개소 검색 readonly 충돌 해결

     기존 코드에서 모바일 검색칸을
     여러 차례 readonly 처리하는 부분 보정
     ========================================================== */

  function unlockPermitSearch() {

    if (!isIOS) return;

    const input = $id('permitSpaceSearch');

    if (!input) return;

    if (input.readOnly) {
      input.readOnly = false;
    }

    if (input.hasAttribute('readonly')) {
      input.removeAttribute('readonly');
    }

    if (input.hasAttribute('aria-readonly')) {
      input.removeAttribute('aria-readonly');
    }

  }


  function installSearchFix() {

    if (!isIOS) return;

    const input = $id('permitSpaceSearch');

    if (!input) return;

    unlockPermitSearch();

    const observer = new MutationObserver(() => {
      unlockPermitSearch();
    });

    observer.observe(input, {
      attributes: true,
      attributeFilter: [
        'readonly',
        'aria-readonly'
      ]
    });

    input.addEventListener(
      'focus',
      unlockPermitSearch
    );

    input.addEventListener(
      'keydown',
      event => {

        if (event.key !== 'Enter') return;

        unlockPermitSearch();

      }
    );

  }


  /* ==========================================================
     6. 허가서 입력 중 swipe 충돌 방지

     일반 버튼 및 입력 이벤트는 차단하지 않음
     ========================================================== */

  function installSwipeProtection() {

    if (!isIOS) return;

    const track = $id('permitWizardTrack');

    if (!track || track.dataset.iosSwipeFix) {
      return;
    }

    track.dataset.iosSwipeFix = 'true';

    let interactiveGesture = false;

    const selector =
      'input, textarea, select, button, label, canvas, a';

    track.addEventListener(
      'touchstart',
      event => {

        interactiveGesture =
          !!event.target.closest(selector);

      },
      {
        passive: true,
        capture: true
      }
    );

    track.addEventListener(
      'touchend',
      event => {

        if (interactiveGesture) {
          event.stopImmediatePropagation();
        }

        interactiveGesture = false;

      },
      {
        passive: true,
        capture: true
      }
    );

    track.addEventListener(
      'touchcancel',
      () => {
        interactiveGesture = false;
      },
      {
        passive: true
      }
    );

  }


  /* ==========================================================
     7. 화면 단계 레이아웃 안정화
     기존 단계별 필수항목 검증은 유지
     ========================================================== */

  function stabilizePermitLayout() {

    if (!isIOS) return;

    if (
      !document.body.classList.contains(
        'safe-stage-permit'
      )
    ) {
      return;
    }

    const track = $id('permitWizardTrack');

    if (track) {

      track.style.setProperty(
        'height',
        'auto',
        'important'
      );

      track.style.setProperty(
        'overflow',
        'visible',
        'important'
      );

      track.style.setProperty(
        'transform',
        'none',
        'important'
      );

    }

    unlockPermitSearch();
    installSwipeProtection();

  }


  function installLayoutFix() {

    if (!isIOS) return;

    const observer = new MutationObserver(() => {
      requestAnimationFrame(stabilizePermitLayout);
    });

    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['class']
    });

    window.addEventListener(
      'orientationchange',
      () => {
        setTimeout(stabilizePermitLayout, 200);
      },
      { passive: true }
    );

    window.addEventListener(
      'resize',
      stabilizePermitLayout,
      { passive: true }
    );

    if (window.visualViewport) {

      window.visualViewport.addEventListener(
        'resize',
        stabilizePermitLayout,
        { passive: true }
      );

    }

    document.addEventListener(
      'focusin',
      event => {

        if (
          event.target.matches(
            'input, textarea, select'
          )
        ) {
          unlockPermitSearch();
        }

      }
    );

  }


  /* ==========================================================
     8. 서명 터치 좌표 보정
     ========================================================== */

  function installPointerCompatibility() {

    if (!isIOS) return;

    /*
      Safari에서 setPointerCapture 호출이 실패해도
      서명 이벤트 전체가 중단되지 않도록 보정
    */

    if (
      typeof Element.prototype.setPointerCapture
        !== 'function'
    ) {

      Element.prototype.setPointerCapture =
        function () {};

    }

    const selector = [

      '#workSignCanvas',
      '#manageSignCanvas',
      '#coopSignCanvas',
      '#signatureLargeCanvas',
      '.worker-mini-pad canvas'

    ].join(',');

    function applyCanvasFix() {

      qa(selector).forEach(canvas => {

        if (canvas.dataset.safePointerFix) return;

        canvas.dataset.safePointerFix = 'true';

        const capture = canvas.setPointerCapture;

        canvas.setPointerCapture = function (id) {

          if (typeof capture !== 'function') {
            return;
          }

          try {
            capture.call(this, id);
          } catch (error) {
            console.warn(
              '[SAFE PASS] Pointer capture fallback'
            );
          }

        };

      });

    }

    applyCanvasFix();

    const root = $id('permitForm');

    if (root) {

      new MutationObserver(applyCanvasFix)
        .observe(root, {
          childList: true,
          subtree: true
        });

    }

  }


  /* ==========================================================
     9. 가스농도 입력 실시간 저장

     입력 중 DOM을 다시 생성하지 않으므로
     키보드가 갑자기 닫히는 현상을 줄임
     ========================================================== */

  function installGasInputFix() {

    if (!isIOS) return;

    document.addEventListener(
      'input',
      event => {

        const input = event.target;

        if (!input.matches('[data-gas-read]')) {
          return;
        }

        try {

          const point =
            Number(input.dataset.gasRead);

          const key =
            input.dataset.gasKey;

          if (
            !Number.isFinite(point) ||
            !['o2', 'h2s', 'co', 'co2'].includes(key)
          ) {
            return;
          }

          if (typeof gasMeasure === 'undefined') {
            return;
          }

          gasMeasure.readings[point] =
            gasMeasure.readings[point] || {
              o2: '',
              h2s: '',
              co: '',
              co2: ''
            };

          gasMeasure.readings[point][key] =
            input.value;

          /*
            AI 확인 여부와 기존 안전기준은 변경하지 않음
          */

          if (
            typeof syncGasHidden === 'function'
          ) {
            syncGasHidden();
          }

        } catch (error) {

          console.error(
            '[SAFE PASS] Gas input error',
            error
          );

        }

      }
    );

  }


  /* ==========================================================
     10. iPhone 사진 / 카메라 파일 선택
     ========================================================== */

  function installCameraFix() {

    if (!isIOS) return;

    if (
      typeof captureGasPoint !== 'function'
    ) {
      return;
    }

    captureGasPoint = function (point) {

      if (
        typeof SAFE_AI_ENDPOINT === 'undefined' ||
        !SAFE_AI_ENDPOINT
      ) {

        alert(
          'AI 연결이 설정되지 않았습니다. ' +
          '측정값을 직접 입력해 주세요.'
        );

        return;

      }

      const previousInput =
        $id('safeIOSGasCameraInput');

      if (previousInput) {
        previousInput.remove();
      }

      const input =
        document.createElement('input');

      input.id = 'safeIOSGasCameraInput';

      input.type = 'file';
      input.accept = 'image/*';

      input.setAttribute(
        'aria-label',
        '가스측정기 사진 선택'
      );

      input.style.cssText = `
        display: block !important;
        position: fixed;
        width: 1px;
        height: 1px;
        opacity: 0;
        left: 0;
        bottom: 0;
      `;

      document.body.appendChild(input);

      input.addEventListener(
        'cancel',
        () => input.remove(),
        { once: true }
      );

      input.addEventListener(
        'change',
        async function () {

          const file =
            input.files && input.files[0];

          if (!file) {
            input.remove();
            return;
          }

          try {

            gasCameraBusyPoint = point;

            renderGasMeasure();

            const imageDataUrl =
              await gasImageDataUrl(file);

            const response =
              await fetch(
                SAFE_AI_ENDPOINT,
                {
                  method: 'POST',

                  headers: {
                    'Content-Type':
                      'application/json'
                  },

                  body: JSON.stringify({
                    mode: 'gas_vision',
                    point: `P${point}`,
                    imageDataUrl
                  })
                }
              );

            const data = await response.json();

            if (!response.ok || !data.readable) {

              throw new Error(
                data.error ||
                data.notes ||
                '측정기 표시값을 읽지 못했습니다.'
              );

            }

            const record =
              gasMeasure.readings[point] =
                gasMeasure.readings[point] || {
                  o2: '',
                  h2s: '',
                  co: '',
                  co2: ''
                };

            let found = 0;

            ['o2', 'h2s', 'co', 'co2']
              .forEach(key => {

                const value =
                  gasSafeNumber(data[key]);

                if (value !== '') {

                  record[key] = value;

                  found++;

                }

              });

            if (!found) {

              throw new Error(
                '측정값을 인식하지 못했습니다.'
              );

            }

            /* 실제 계기판 확인 전 승인 금지 */

            record.aiPending = true;
            record.aiSource = 'camera';

            record.aiConfidence =
              data.confidence || '';

            record.aiNote =
              data.notes || '';

            record.aiAt =
              new Date().toISOString();

            record.aiConfirmedAt = '';

            const measuredAt =
              $id('gasMeasuredAt');

            if (
              measuredAt &&
              !measuredAt.value
            ) {

              measuredAt.value =
                gasLocalDateTime();

            }

            syncGasHidden();
            syncGasToSignal();
            renderApprovalWorkflow();

          } catch (error) {

            const record =
              gasMeasure.readings[point] =
                gasMeasure.readings[point] || {};

            record.aiError =
              error.message || String(error);

            /*
              인식 실패 시 미확인 상태 유지
            */

            record.aiPending = true;

            syncGasHidden();
            syncGasToSignal();
            renderApprovalWorkflow();

            alert(
              '사진 인식에 실패했습니다. ' +
              '실제 측정값을 직접 확인해 주세요.\n' +
              record.aiError
            );

          } finally {

            gasCameraBusyPoint = null;

            renderGasMeasure();

            input.remove();

          }

        },
        { once: true }
      );

      /*
        네트워크 요청 전에 사용자 터치에서
        직접 파일 선택창을 호출
      */

      input.click();

    };

  }


  /* ==========================================================
     11. iPhone 카카오톡 공유 준비창
     ========================================================== */

  function showShareDialog(
    title,
    description,
    url
  ) {

    const old = $id('safeIOSShareDialog');

    if (old) old.remove();

    const overlay =
      document.createElement('div');

    overlay.id = 'safeIOSShareDialog';

    overlay.style.cssText = `

      position: fixed;

      inset: 0;

      z-index: 2147483000;

      background: rgba(0,0,0,.65);

      display: flex;

      align-items: flex-end;

      justify-content: center;

      padding: 16px;

      padding-bottom: calc(
        16px + env(safe-area-inset-bottom)
      );

      box-sizing: border-box;

    `;

    const panel =
      document.createElement('div');

    panel.style.cssText = `

      width: 100%;

      max-width: 460px;

      padding: 20px;

      border-radius: 18px;

      background: #fff;

      color: #111;

      box-sizing: border-box;

    `;

    const heading =
      document.createElement('h3');

    heading.textContent =
      '작업허가서 공유 준비 완료';

    const message =
      document.createElement('p');

    message.textContent =
      '아래 버튼을 눌러 카카오톡으로 전달하세요.';

    message.style.cssText =
      'font-size:14px;line-height:1.6;';

    function makeButton(text, background) {

      const button =
        document.createElement('button');

      button.type = 'button';

      button.textContent = text;

      button.style.cssText = `

        display: block;

        width: 100%;

        min-height: 52px;

        margin-top: 10px;

        border: 0;

        border-radius: 12px;

        background: ${background};

        color: #111;

        font-size: 16px;

        font-weight: 800;

      `;

      return button;

    }

    const kakaoButton =
      makeButton(
        '카카오톡으로 공유',
        '#FEE500'
      );

    const nativeButton =
      makeButton(
        'iPhone 기본 공유',
        '#DDEBFF'
      );

    const copyButton =
      makeButton(
        '공유 링크 복사',
        '#EEEEEE'
      );

    const closeButton =
      makeButton(
        '닫기',
        '#EEEEEE'
      );


    /* 카카오톡 SDK 직접 호출 */

    kakaoButton.onclick = function () {

      try {

        if (
          window.Kakao &&
          Kakao.isInitialized() &&
          Kakao.Share
        ) {

          const thumbnail =
            new URL(
              'share-thumbnail.png',
              location.href
            ).href;

          Kakao.Share.sendDefault({

            objectType: 'feed',

            content: {

              title: title,

              description: description,

              imageUrl: thumbnail,

              link: {

                mobileWebUrl: url,

                webUrl: url

              }

            },

            buttons: [{

              title: '허가서 확인·서명',

              link: {

                mobileWebUrl: url,

                webUrl: url

              }

            }]

          });

          return;

        }

      } catch (error) {

        console.warn(
          '[SAFE PASS] Kakao share error',
          error
        );

      }

      nativeShare();

    };


    /* iPhone 기본 공유창 */

    async function nativeShare() {

      if (!navigator.share) {

        alert(
          '기본 공유를 지원하지 않습니다. ' +
          '공유 링크 복사를 이용하세요.'
        );

        return;

      }

      try {

        await navigator.share({

          title: title,

          text: description,

          url: url

        });

        overlay.remove();

      } catch (error) {

        if (error.name === 'AbortError') {
          return;
        }

        alert(
          '공유창을 열지 못했습니다. ' +
          '링크 복사를 이용해 주세요.'
        );

      }

    }

    nativeButton.onclick = nativeShare;


    /* 링크 복사 */

    copyButton.onclick = async function () {

      const text =
        `${title}\n${description}\n${url}`;

      try {

        await navigator.clipboard.writeText(
          text
        );

        alert(
          '공유 링크를 복사했습니다. ' +
          '카카오톡에 붙여넣으세요.'
        );

      } catch (error) {

        prompt(
          '아래 링크를 복사해 주세요.',
          url
        );

      }

    };

    closeButton.onclick = () => {
      overlay.remove();
    };

    panel.append(

      heading,

      message,

      kakaoButton,

      nativeButton,

      copyButton,

      closeButton

    );

    overlay.appendChild(panel);

    document.body.appendChild(overlay);

  }


  /* ==========================================================
     12. 카카오톡 공유 함수 변경

     기존 순차 승인 조건은 유지
     ========================================================== */

  function installShareFix() {

    if (!isIOS) return;

    if (
      typeof sharePermitTo !== 'function'
    ) {
      return;
    }

    sharePermitTo = async function (target) {

      const pc = currentPermitContext();

      if (!pc) {

        safeToast(
          '작업개소를 먼저 선택하세요.',
          'warn'
        );

        return;

      }

      const ctx = pc.ctx;

      const skipManage =
        ctx.group === 'korail' ||
        !ctx.manageDept;

      if (!hasSign('work')) {

        safeToast(
          '작업부서 담당자가 먼저 서명하세요.',
          'warn'
        );

        return;

      }

      if (
        target === 'manage' &&
        skipManage
      ) {

        safeToast(
          '협조부서로 직접 공유하세요.',
          'warn'
        );

        return;

      }

      if (
        target === 'coop' &&
        !skipManage &&
        !hasSign('manage')
      ) {

        safeToast(
          '작업관리부서의 승인이 필요합니다.',
          'warn'
        );

        return;

      }

      try {

        savePermit();

        safeToast(
          '공유 링크를 준비하고 있습니다.',
          'info'
        );

        const shared =
          await createPermitShareRecord(
            target
          );

        const title =

          'KORAIL 밀폐 SAFE PASS · ' +

          (
            target === 'manage'
              ? '작업관리부서'
              : '협조부서'
          ) +

          ' 서명 요청';

        const to =

          target === 'manage'

            ? ctx.manageDept

            : ctx.coopDept;

        const description =

          `${pc.s.site} · ${pc.s.detailName}\n` +

          `작업부서 ${ctx.workDept} → ${to}`;

        /*
          공유창을 표시하기 전에 SDK 준비
        */

        if (typeof kakaoReady === 'function') {

          try {
            await kakaoReady();
          } catch (_) {}

        }

        /*
          실제 앱 호출은 다음 사용자 터치에서 실행
        */

        showShareDialog(

          title,

          description,

          shared.url

        );

      } catch (error) {

        safeToast(

          '공유 실패: ' +

          (
            error.message ||
            String(error)
          ),

          'warn'

        );

      }

    };

  }


  /* ==========================================================
     13. PDF 인쇄 준비
     ========================================================== */

  function installPrintEvents() {

    window.addEventListener(
      'beforeprint',
      function () {

        try {

          installPDFSignatureFix();

          if (
            typeof renderPrintPermitSheet
              === 'function'
          ) {

            renderPrintPermitSheet();

          }

        } catch (error) {

          console.error(
            '[SAFE PASS] PDF 출력 오류',
            error
          );

        }

      }
    );

  }


  /* ==========================================================
     14. 초기 로딩 및 오류 확인
     ========================================================== */

  function installErrorDiagnostics() {

    window.addEventListener(
      'error',
      event => {

        console.error(
          '[SAFE PASS] JavaScript Error:',
          event.message,
          event.filename,
          event.lineno
        );

      }
    );

    window.addEventListener(
      'unhandledrejection',
      event => {

        console.error(
          '[SAFE PASS] Promise Error:',
          event.reason
        );

      }
    );

  }


  /* ==========================================================
     15. 통합 패치 실행
     ========================================================== */

  function boot() {

    installErrorDiagnostics();

    /* Android / iPhone 공통 PDF 수정 */

    installPrintCSS();
    installPDFSignatureFix();
    installPrintEvents();


    /* iPhone / iPad 전용 수정 */

    if (isIOS) {

      installIOSCSS();

      installSearchFix();

      installLayoutFix();

      installSwipeProtection();

      installPointerCompatibility();

      installGasInputFix();

      installCameraFix();

      installShareFix();

      stabilizePermitLayout();

      /*
        기존 모바일 레이아웃 스크립트 실행 후
        마지막 상태를 한 번 더 확인
      */

      [300, 800, 1500].forEach(delay => {

        setTimeout(() => {

          unlockPermitSearch();

          stabilizePermitLayout();

        }, delay);

      });

      console.info(
        '[SAFE PASS] iOS Compatibility V2 적용'
      );

    } else {

      console.info(
        '[SAFE PASS] Android / PC PDF Fix V2 적용'
      );

    }

  }


  if (
    document.readyState === 'loading'
  ) {

    document.addEventListener(
      'DOMContentLoaded',
      boot,
      { once: true }
    );

  } else {

    boot();

  }

})();
