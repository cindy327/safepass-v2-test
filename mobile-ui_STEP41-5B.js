/* SAFE PASS 2.0 STEP 41-5B - TEST ONLY
 * Load after existing index scripts. UI convenience; not an authorization system.
 * No site records, credentials, or network requests in this patch.
 */
(() => {
  'use strict';
  if (document.getElementById('sp415b-nav')) return;
  const q = (s, root=document) => root.querySelector(s);
  const qa = (s, root=document) => [...root.querySelectorAll(s)];
  const form = q('#permitForm');
  if (!form || !q('#homeSpaceBtn') || !q('#gasDevice')) return;
  const fields = ['o2','h2s','co','co2'];
  const style = document.createElement('style');
  style.id = 'sp415b-css';
  style.textContent = `
  :root{--sp415b-height:0px}
  html body.sp415b-active.tbm-one-question{padding-top:var(--sp415b-height)!important}
  #sp415b-nav{position:fixed!important;inset:0 0 auto!important;z-index:12300!important;background:#153654;color:#fff;padding:calc(5px + env(safe-area-inset-top,0px)) 9px 6px;box-shadow:0 2px 8px #0004;box-sizing:border-box;font-family:inherit}
  #sp415b-nav .sp-line{display:flex;max-width:900px;margin:auto;gap:6px;align-items:center}
  #sp415b-nav .sp-line + .sp-line{margin-top:5px}
  #sp415b-nav button,#sp415b-nav a{flex:1;min-width:0;min-height:44px;padding:5px 6px;border:1px solid #7190ad;border-radius:8px;background:#254d72;color:white;line-height:1.2;font-family:inherit;font-size:14px;font-weight:800;text-align:center;text-decoration:none;display:flex;align-items:center;justify-content:center;box-sizing:border-box}
  #sp415b-nav .sp-current{background:#fff;color:#153654}
  #sp415b-nav .sp-test{font-size:11px;white-space:nowrap;color:#fff;background:#9d312b;border-radius:5px;padding:5px}
  #sp415b-nav [hidden]{display:none!important}
  body.sp415b-active .compact-header,body.sp415b-active #safeStageBar,body.sp415b-active .tbm-top{top:var(--sp415b-height)!important}
  body.sp415b-active.safe-stage-permit #permitMobileTopBar,body.sp415b-active.safe-stage-permit .tbm-permit-back{display:none!important}
  body.sp415b-active.safe-stage-permit #view-permit{padding-top:10px!important}
  body.sp415b-active.safe-stage-permit #view-permit .permit-actions{position:static!important;inset:auto!important;transform:none!important}
  #sp415b-nav .sp-site{font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:2}
  .sp415b-tools{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0;align-items:center;color:#19364f}
  .sp415b-tools button,.sp415b-role button{border:1px solid #9aafc0;border-radius:8px;padding:8px 10px;background:#edf5fa;color:#153654;min-height:44px;font-size:14px;font-weight:750;cursor:pointer}
  .sp415b-tools button:disabled{opacity:.5}
  .sp415b-tools small{flex-basis:100%;font-size:12px;color:#40576b}
  .sp415b-role{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px}
  .sp415b-role button{min-height:36px;font-size:13px;padding:5px 8px}
  .sp415b-role button[aria-pressed=true]{background:#17558b;color:#fff}
  #gasDeviceCheck{min-height:44px}
  #sp415b-device-list{width:100%;min-height:44px;font-size:15px}
  @media(max-width:760px){
    body.sp415b-active.safe-stage-permit #view-permit .permit-wizard-controls{position:sticky!important;bottom:0!important;z-index:90!important;background:#121c29!important;margin-top:14px!important;padding:8px 0 calc(8px + env(safe-area-inset-bottom,0px))!important}
    #permitForm input:not([type=checkbox]):not([type=hidden]),#permitForm select,#permitForm textarea{font-size:16px!important}
    #permitForm input[type=checkbox]{min-width:24px;min-height:24px}
  }
  @media print{#sp415b-nav,.sp415b-tools,.sp415b-role{display:none!important}html body.sp415b-active.tbm-one-question{padding-top:0!important}}
  `;
  document.head.append(style);
  const nav = document.createElement('nav');
  nav.id = 'sp415b-nav';
  nav.setAttribute('aria-label','SAFE PASS 통합 메뉴');
  nav.innerHTML = '<div class="sp-line"><button type="button" id="sp415b-home" class="sp-current">작업자 뷰</button><a href="monitor-v3.html" target="_blank" rel="noopener">감시인·관리자 뷰</a><span class="sp-test">시험용</span></div><div class="sp-line" id="sp415b-actions" hidden><span class="sp-site" id="sp415b-site"></span><button type="button" id="sp415b-save">저장</button><button type="button" id="sp415b-list">목록</button></div><div class="sp-line" id="sp415b-session" hidden><a href="worker-v3.html" target="_blank" rel="noopener">작업자 세션 연결</a></div>';
  document.body.prepend(nav);
  document.body.classList.add('sp415b-active');
  const home = () => {
    if (document.body.classList.contains('safe-stage-permit')) {
      if (!confirm('작성 화면을 나가시겠습니까? 필요한 경우 먼저 저장하세요.')) return;
      q('#tbmPermitBack')?.click();
    } else if (document.body.classList.contains('safe-stage-open') || document.body.classList.contains('tbm-old-open')) {
      q('#safeStageBack')?.click();
    }
  };
  q('#sp415b-home').onclick=home;
  q('#sp415b-list').onclick=home;
  q('#sp415b-save').onclick=()=>q('#permitSaveBtn')?.click();
  function syncNav() {
    const inPermit=document.body.classList.contains('safe-stage-permit') || (!!q('#view-permit.active') && !document.body.classList.contains('safe-3step-home') && !document.body.classList.contains('safe-stage-open'));
    q('#sp415b-actions').hidden=!inPermit;
    q('#sp415b-session').hidden=!document.body.classList.contains('safe-3step-home');
    q('#sp415b-site').textContent=q('#permitSpaceSearch')?.value||'작업개소 미선택';
    document.documentElement.style.setProperty('--sp415b-height',Math.ceil(nav.getBoundingClientRect().height)+'px');
  }
  new MutationObserver(syncNav).observe(document.body,{attributes:true,attributeFilter:['class']});
  if (typeof ResizeObserver==='function') new ResizeObserver(syncNav).observe(nav);
  window.addEventListener('resize',syncNav);
  q('#permitSpaceSearch')?.addEventListener('input',syncNav);
  syncNav();

  // Keep existing input names and FormData compatibility, including custom roles.
  const roles=['주임','대리','과장','선임장','반장','소장','부소장','팀장'];
  function addRole(name) {
    const input=q('[name="'+name+'"]',form);
    if (!input || q('[data-sp415b-role="'+name+'"]')) return;
    const row=document.createElement('div');row.className='sp415b-role';row.dataset.sp415bRole=name;
    for(const role of roles){
      const b=document.createElement('button');b.type='button';b.textContent=role;
      b.onclick=()=>{
        input.value=role;
        input.dispatchEvent(new Event('input',{bubbles:true}));
        input.dispatchEvent(new Event('change',{bubbles:true}));
        sync();
      };
      row.append(b);
    }
    const sync=()=>qa('button',row).forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===input.value)));
    input.after(row);input.addEventListener('input',sync);input.addEventListener('change',sync);sync();
  }
  ['appTitle','supervisorTitle','watcherTitle'].forEach(addRole);

  // Only suggest existing equipment inventory. Catalog models are not actual serial/inspection records.
  const device=q('#gasDevice'), oldCheck=q('#gasDeviceCheck');
  const check=document.createElement('select');check.id=oldCheck.id;check.className=oldCheck.className;
  for(const [value,label] of [['','현장 장비 상태 선택'],['이상 없음','이상 없음'],['이상 있음','이상 있음']]){
    const option=document.createElement('option');option.value=value;option.textContent=label;check.append(option);
  }
  check.value=['이상 없음','이상 있음'].includes(oldCheck.value)?oldCheck.value:'';
  oldCheck.replaceWith(check);
  const deviceTools=document.createElement('div');deviceTools.className='sp415b-tools';
  deviceTools.innerHTML='<button type="button" id="sp415b-device-load">보유 측정기 불러오기</button><select id="sp415b-device-list" aria-label="보유 측정기 선택" hidden></select><small id="sp415b-device-note">보유현황은 참고정보입니다. 실제 사용 장비를 확인하고 상태를 선택하세요.</small>';
  device.closest('label').after(deviceTools);
  const deviceList=q('#sp415b-device-list');
  q('#sp415b-device-load').onclick=()=>{
    let s=null,rows=[];
    try{s=spaces.find(x=>x.id===Number(permitSelectedId));if(s)rows=evidenceFor(s).gasRows||[]}catch(_){}
    deviceList.replaceChildren(new Option('실제 사용 장비 선택',''));
    const values=[...new Set(rows.map(r=>[r.gasType,r.gasModel].filter(v=>v&&v!=='-').join(' · ')).filter(Boolean))];
    values.forEach(v=>deviceList.add(new Option(v,v)));
    deviceList.hidden=!values.length;
    q('#sp415b-device-note').textContent=values.length?'보유 모델을 선택하고 실제 장비번호는 직접 확인하세요.':'보유 장비정보가 없습니다. 직접 입력하세요.';
  };
  function updateGas(){
    if(typeof syncGasHidden==='function')syncGasHidden();
    if(typeof renderGasMeasure==='function')renderGasMeasure();
    if(typeof syncGasToSignal==='function')syncGasToSignal();
    if(typeof renderApprovalWorkflow==='function')renderApprovalWorkflow();
  }
  deviceList.onchange=()=>{
    if(!deviceList.value)return;
    device.value=deviceList.value;check.value='';
    device.dispatchEvent(new Event('input',{bubbles:true}));updateGas();
  };
  check.addEventListener('change',updateGas);
  device.addEventListener('change',()=>{check.value='';updateGas()});

  // Clear the inventory picker whenever another permit is filled. Persist only existing legacy fields.
  if(typeof fillPermit==='function'){
    const originalFill=fillPermit;
    fillPermit=function(){
      const result=originalFill.apply(this,arguments);
      deviceList.hidden=true;
      deviceList.replaceChildren(new Option('실제 사용 장비 선택',''));
      qa('[data-sp415b-role]',form).forEach(row=>{
        const input=q('[name="'+row.dataset.sp415bRole+'"]',form);
        if(input)qa('button',row).forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===input.value)));
      });
      syncNav();
      return result;
    };
  }

  // No positive measurement state when equipment has not been explicitly checked.
  if(typeof gasOverallEval==='function'){
    const original=gasOverallEval;
    gasOverallEval=function(){const current=original.apply(this,arguments);if(current==='bad')return current;return check.value==='이상 없음'?current:'wait'};
  }
  if(typeof currentGasOverallEval==='function'){
    const original=currentGasOverallEval;
    currentGasOverallEval=function(){const current=original.apply(this,arguments);if(current==='bad')return current;return check.value==='이상 없음'?current:'wait'};
  }

  // Bulk actions are explicit attestations only; do not mark approval/signatures.
  const tools=document.createElement('div');tools.className='sp415b-tools';
  tools.innerHTML='<button type="button" id="sp415b-need-all">필요 전체 선택</button><button type="button" id="sp415b-need-clear">필요 전체 해제</button><button type="button" id="sp415b-ok-all">필요 항목 일괄 확인</button><button type="button" id="sp415b-ok-clear">확인 전체 해제</button><small>실제 필요한 항목만 선택하고, 현장에서 확인을 마친 조치만 확인 처리하세요.</small>';
  q('.permit-table-wrap',form).before(tools);
  function setBoxes(selector,value){qa(selector,form).forEach(el=>{el.checked=value;el.dispatchEvent(new Event('change',{bubbles:true}))});}
  q('#sp415b-need-all').onclick=()=>setBoxes('[data-pneed]',true);
  q('#sp415b-need-clear').onclick=()=>{if(confirm('필요 및 확인 표시를 모두 해제하시겠습니까?')){setBoxes('[data-pneed]',false);setBoxes('[data-pok]',false)}};
  q('#sp415b-ok-clear').onclick=()=>setBoxes('[data-pok]',false);
  q('#sp415b-ok-all').onclick=()=>{
    const chosen=qa('[data-pneed]:checked',form);
    if(!chosen.length){alert('먼저 필요한 조치를 선택하세요.');return}
    if(!confirm('선택한 '+chosen.length+'개 조치를 모두 실제로 확인했습니까? 확인한 경우에만 진행하세요.'))return;
    chosen.forEach(el=>{const ok=q('[data-pok="'+el.dataset.pneed+'"]',form);if(ok){ok.checked=true;ok.dispatchEvent(new Event('change',{bubbles:true}))}});
  };
  // Copy only to empty selected destinations, never overwrite a recorded or pending point.
  const gasTools=document.createElement('div');gasTools.className='sp415b-tools';
  gasTools.innerHTML='<button type="button" id="sp415b-copy-gas">첫 지점 값 → 빈 지점에 복사</button><small>복사값은 입력 초안입니다. 각 지점의 실제 계기판 값과 대조하고 개별 확인해야 합니다.</small>';
  q('#gasReadingList').before(gasTools);
  q('#sp415b-copy-gas').onclick=()=>{
    try{
      const selected=[...gasMeasure.selected].sort((a,b)=>a-b),source=gasMeasure.readings[selected[0]];
      if(selected.length<2||!source||source.aiPending||fields.some(k=>source[k]===''||source[k]==null||!Number.isFinite(Number(source[k]))||Number(source[k])<0)){alert('선택한 첫 지점의 실제 측정값을 먼저 입력·확인하세요.');return}
      const dest=selected.slice(1).filter(n=>{const r=gasMeasure.readings[n];return !r?.aiPending&&fields.every(k=>r?.[k]===''||r?.[k]==null)});
      if(!dest.length){alert('선택한 지점 중 비어 있는 입력칸이 없습니다.');return}
      if(!confirm('P'+selected[0]+' 값을 '+dest.length+'개 빈 지점의 초안으로 복사할까요? 실제 측정 및 개별 확인이 필요합니다.'))return;
      dest.forEach(n=>{const r={};fields.forEach(k=>r[k]=source[k]);r.aiPending=true;r.aiSource='copy-draft';r.aiNote='다른 지점에서 복사한 초안입니다. 이 지점에서 실제 측정하고 값과 단위를 대조하세요.';gasMeasure.readings[n]=r});
      updateGas();
    }catch(_){alert('측정 화면을 다시 열어주세요.')}
  };
  // A failed camera attempt in the legacy UI clears aiPending. Never let that
  // accidentally validate a copied draft. Reassert the flag until a point is confirmed.
  if(typeof gasPointEval==='function'){
    const originalPointEval=gasPointEval;
    gasPointEval=function(r){
      if(r?.aiSource==='copy-draft'&&!r.aiConfirmedAt)return 'wait';
      return originalPointEval.apply(this,arguments);
    };
  }
  if(typeof renderGasMeasure==='function'){
    const originalRender=renderGasMeasure;
    renderGasMeasure=function(){
      try{Object.values(gasMeasure.readings||{}).forEach(r=>{if(r?.aiSource==='copy-draft'&&!r.aiConfirmedAt)r.aiPending=true})}catch(_){}
      return originalRender.apply(this,arguments);
    };
  }
  // The legacy camera confirmation mechanism already blocks pending readings.
  // Relabel copy drafts only, retaining per-point confirmation and existing evaluation.
  function labelCopies(){
    try{
      qa('[data-gas-confirm]').forEach(b=>{
        const r=gasMeasure.readings[Number(b.dataset.gasConfirm)];
        if(r?.aiSource!=='copy-draft')return;
        const card=b.closest('.gas-reading-card');
        const status=q('h4 .gas-eval',card),note=q('.gas-ai-status.pending b',card);
        if(status)status.textContent='복사값 확인 필요';
        if(note)note.textContent='복사한 입력 초안';
      });
    }catch(_){}
  }
  new MutationObserver(labelCopies).observe(q('#gasReadingList'),{childList:true});
  // New rounds require a fresh equipment condition; keep the device identity only.
  q('#gasAddRoundBtn').addEventListener('click',()=>{
    try{if(!gasMeasure.selected.length){check.value='';gasMeasure.meta.deviceCheck='';updateGas()}}catch(_){}
  });
  syncNav();
})();



