/* SAFE PASS / STEP 41-5B-R3 / TEST ONLY
   Load immediately after the opening body tag of index.html.
   Mark local readiness after the existing refreshDeferred() finishes.
   No auth, session or server changes. */
(()=>{
  'use strict';
  const body=document.body;
  if(!body||document.getElementById('sp-intro-r3'))return;
  // Never cover existing shared permits, invite URLs or other deep links.
  if(location.search||location.hash)return;
  const q=(s,r=document)=>r.querySelector(s);
  const logo='<svg viewBox="0 0 100 110" width="92" height="101" aria-hidden="true" focusable="false"><path d="M50 6 L91 22 V53 Q91 86 50 104 Q9 86 9 53 V22 Z" fill="#fff" fill-opacity=".07" stroke="#fff" stroke-width="2.5"/><path d="M24 55 H37 L44 37 L57 74 L65 55 H77" fill="none" stroke="#86DFC1" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const css=document.createElement('style');
  css.textContent='#sp-intro-r3{position:fixed!important;inset:0!important;z-index:99998;background:#102D4A;color:#fff;overflow:auto;overscroll-behavior:contain;font-family:inherit;box-sizing:border-box}body.sp-intro-r3-active #bootSplash{display:none!important}#sp-intro-r3 [hidden]{display:none!important}#sp-intro-r3 .sp-intro-frame{min-height:100%;min-height:100dvh;max-width:520px;margin:0 auto;padding:calc(24px + env(safe-area-inset-top,0px)) 20px calc(22px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;box-sizing:border-box}#sp-intro-r3 .sp-intro-brand{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:12px;padding:26px 0}#sp-intro-r3 .sp-intro-korail{font-size:17px;letter-spacing:1px;color:#B9CEE2;font-weight:800}#sp-intro-r3 .sp-intro-title{font-size:clamp(22px,6vw,31px);font-weight:900;line-height:1.25;margin:0;color:#fff}#sp-intro-r3 .sp-intro-sub{font-size:13px;color:#C4D5E5;margin:0}#sp-intro-r3 .sp-intro-status{width:min(80%,320px);margin:0 auto 30px}#sp-intro-r3 .sp-intro-row{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:13px;color:#C4D5E5}#sp-intro-r3 .sp-intro-pct{font-size:16px;color:#fff;font-weight:800;font-variant-numeric:tabular-nums}#sp-intro-r3 .sp-intro-track{height:5px;border-radius:99px;background:#36536F;margin-top:8px;overflow:hidden}#sp-intro-r3 .sp-intro-fill{height:100%;width:25%;background:#fff;border-radius:99px;transition:width .16s linear}#sp-intro-r3 .sp-intro-footer{color:#9FB7CD;font-size:12px;text-align:center;margin-top:auto}#sp-intro-r3 .sp-intro-trial{font-size:12px;color:#C4D5E5;text-align:center;margin-top:6px}#sp-intro-r3 .sp-role-frame{background:#EDF2F6;min-height:100%;min-height:100dvh;color:#153654;box-sizing:border-box}#sp-intro-r3 .sp-role-head{background:#102D4A;color:#fff;padding:calc(18px + env(safe-area-inset-top,0px)) 20px 18px;text-align:center}#sp-intro-r3 .sp-role-head strong{font-size:24px;display:block}#sp-intro-r3 .sp-role-content{max-width:480px;margin:auto;padding:20px 16px 24px;text-align:center}#sp-intro-r3 .sp-role-content h2{font-size:21px;margin:0 0 18px;color:#153654}#sp-intro-r3 .sp-role-card{width:100%;display:block;background:#fff;border:1px solid #D4DFEA;border-radius:18px;padding:20px 16px;margin-bottom:14px;text-decoration:none;color:#153654;box-sizing:border-box;text-align:center;cursor:pointer;font-family:inherit;box-shadow:0 3px 12px #1536540d}#sp-intro-r3 .sp-role-card svg{display:block;margin:0 auto 12px}#sp-intro-r3 .sp-role-card strong{display:block;font-size:25px;color:#17558B;margin-bottom:9px}#sp-intro-r3 .sp-role-card.sp-worker strong{color:#166849}#sp-intro-r3 .sp-role-card span{display:block;font-size:14px;color:#50667A;line-height:1.55}#sp-intro-r3 .sp-role-action{border-radius:10px;background:#17558B;color:white!important;font-size:17px!important;font-weight:800;padding:14px;margin-top:15px}#sp-intro-r3 .sp-worker .sp-role-action{background:#16734E}#sp-intro-r3 .sp-intro-error{color:#fff;line-height:1.5;font-size:15px;text-align:center;margin:12px 0}#sp-intro-r3 .sp-intro-error button{display:block;width:100%;min-height:44px;border-radius:8px;border:1px solid #9FB7CD;background:#36536F;color:#fff;margin-top:10px;font-weight:700}@media print{#sp-intro-r3{display:none!important}}';
  document.head.append(css);
  const root=document.createElement('section');
  root.id='sp-intro-r3';
  root.setAttribute('aria-label','밀폐공간 SAFE PASS 시작 화면');
  root.innerHTML='<div class="sp-intro-frame" id="sp-r3-loading"><div class="sp-intro-brand">'+logo+'<div class="sp-intro-korail">KORAIL</div><h1 class="sp-intro-title">밀폐공간 SAFE PASS</h1><p class="sp-intro-sub">밀폐공간 통합 안전관리 시스템</p></div><div class="sp-intro-status"><div class="sp-intro-row"><span id="sp-r3-label">시스템 준비 중</span><span class="sp-intro-pct" id="sp-r3-pct">25%</span></div><div class="sp-intro-track" role="progressbar" aria-label="화면 준비 진행률" aria-valuemin="0" aria-valuemax="100" aria-valuenow="25"><div class="sp-intro-fill" id="sp-r3-fill"></div></div><div class="sp-intro-error" id="sp-r3-error" hidden>화면 준비를 확인하지 못했습니다. 시험 환경에서만 다시 시도하거나 기존 화면을 확인하세요.<button type="button" id="sp-r3-retry">다시 시도</button><button type="button" id="sp-r3-debug">기존 화면 확인 (점검용)</button></div></div><div class="sp-intro-footer">수도권서부본부 안전보건처</div><div class="sp-intro-trial">시험용 · 실제 작업승인 불가</div></div><div id="sp-r3-role" class="sp-role-frame" hidden><div class="sp-role-head"><strong>밀폐공간 SAFE PASS</strong><span class="sp-intro-sub">밀폐공간 통합 안전관리 시스템</span></div><div class="sp-role-content"><h2>사용자 유형을 선택하세요</h2><button type="button" id="sp-r3-worker" class="sp-role-card sp-worker"><svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#E4F3EC"/><path d="M13 40h38v7H13z M17 40v-6c0-12 8-20 15-20s15 8 15 20v6" fill="none" stroke="#16734E" stroke-width="4" stroke-linejoin="round"/><path d="M32 14v19" stroke="#16734E" stroke-width="4"/></svg><strong>작업자</strong><span>작업 준비 · 가스측정 · 생존확인</span><span class="sp-role-action">작업자 입장 →</span></button><a id="sp-r3-monitor" class="sp-role-card" href="monitor-v3.html"><svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#E6EFF9"/><rect x="13" y="15" width="38" height="30" rx="4" fill="none" stroke="#17558B" stroke-width="4"/><path d="M24 30l6 6 11-13 M32 45v7 M23 52h18" fill="none" stroke="#17558B" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><strong>감시인·관리자</strong><span>실시간 감시 · 승인 · 이력관리</span><span class="sp-role-action">감시인·관리자 입장 →</span></a><div style="color:#657B90;font-size:12px">수도권서부본부 안전보건처 · 시험용</div></div></div>';
  body.prepend(root);body.classList.add('sp-intro-r3-active');
  document.title='밀폐공간 SAFE PASS';
  const seen=new Set(['intro']);
  let timer=null,finished=false;
  function close(){
    if(finished)return;
    finished=true;clearInterval(timer);root.remove();body.classList.remove('sp-intro-r3-active');
    const focus=q('#homeSpaceBtn');if(focus)focus.focus({preventScroll:true});
  }
  function paint(){
    const n=seen.size*25;
    q('#sp-r3-pct').textContent=n+'%';q('#sp-r3-fill').style.width=n+'%';q('.sp-intro-track',root).setAttribute('aria-valuenow',String(n));
  }
  function mark(k){if(finished)return;seen.add(k);paint();if(seen.size===4){
    clearInterval(timer);
    // Do not place a role picker over an already opened workflow.
    if(!body.classList.contains('safe-3step-home')){close();return}
    q('#sp-r3-label').textContent='화면 준비 완료';
    q('#sp-r3-loading').hidden=true;q('#sp-r3-role').hidden=false;
    q('#sp-r3-worker').focus({preventScroll:true});
  }}
  window.SafePassIntroR3={markLocalReady(){mark('local')}};
  function inspect(){
    if(document.readyState!=='loading')mark('dom');
    if(q('#homeSpaceBtn')&&q('#homeCheckBtn')&&q('#homePermitBtn')&&q('#sp415b-nav')&&body.classList.contains('safe-3step-home'))mark('ui');
  }
  let start=Date.now();
  timer=setInterval(()=>{inspect();if(!finished&&seen.size!==4&&Date.now()-start>10000){clearInterval(timer);q('#sp-r3-label').textContent='화면 준비 확인 필요';q('#sp-r3-error').hidden=false;}},100);
  document.addEventListener('DOMContentLoaded',inspect,{once:true});
  q('#sp-r3-worker').onclick=close;
  q('#sp-r3-retry').onclick=()=>location.reload();
  q('#sp-r3-debug').onclick=close;
  inspect();
})();



