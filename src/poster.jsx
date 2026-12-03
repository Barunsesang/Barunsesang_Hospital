/* ================================================================ POSTER ENGINE (prompt mode) */
const PT_PAL={
  trust:   {n:'신뢰·진료',   primary:'#0B5CAD',light:'#6FB1EC',dark:'#0A2F5C',accent:'#FFE66D',acl:'#E8590C',paper:'#F3F8FD'},
  campaign:{n:'캠페인·활기', primary:'#0E9F6E',light:'#7ADBB0',dark:'#065F46',accent:'#FFD43B',acl:'#F76707',paper:'#F1FBF6'},
  urgent:  {n:'긴급·공지',   primary:'#D62828',light:'#F4A3A3',dark:'#7A1010',accent:'#FFE066',acl:'#D62828',paper:'#FFF5F5'},
  modern:  {n:'모던·세련',   primary:'#1F2937',light:'#9CA3AF',dark:'#0B0F17',accent:'#38BDF8',acl:'#2563EB',paper:'#F5F5F4'},
  warm:    {n:'감성·따뜻',   primary:'#A8436F',light:'#E7AECB',dark:'#6B2447',accent:'#FFD27A',acl:'#B83280',paper:'#FFF6FA'},
  event:   {n:'행사·이벤트', primary:'#5B3CC4',light:'#BCA9F5',dark:'#2E1A78',accent:'#FFC94D',acl:'#7C3AED',paper:'#F7F5FF'},
};
const PT_ARCH={info:'정보 안내형',event:'강좌·행사형',notice:'공지형',modern:'모던형',bold:'캠페인형'};
const PT_GROUP_KEYS=Object.keys(PT_PAL), PT_ARCH_KEYS=Object.keys(PT_ARCH);
const PT_DESIGNS=[]; PT_GROUP_KEYS.forEach(gk=>PT_ARCH_KEYS.forEach(ak=>PT_DESIGNS.push({id:gk+'-'+ak,group:gk,arch:ak,name:`${PT_PAL[gk].n} · ${PT_ARCH[ak]}`})));
const PT_DESIGN=Object.fromEntries(PT_DESIGNS.map(d=>[d.id,d]));
const PT_SIZES=[{k:'a4',n:'A4 세로 포스터',w:1080,h:1528},{k:'insta',n:'인스타 피드',w:1080,h:1350},{k:'sq',n:'정사각형',w:1080,h:1080},{k:'story',n:'숏폼·스토리',w:1080,h:1920},{k:'wide',n:'대기실 가로형',w:1920,h:1080}];

const PT_EX=[
 {k:'flu',n:'예방접종 안내',size:{w:1080,h:1528},design:'auto',text:`머리띠: 바른세상병원 | 예방접종 안내
제목: [인플루엔자(독감)] / 예방접종 안내
부제: 비용 | [35,000원] (국가 무료접종대상 제외)
문의 | [1577-3175] (간호데스크 / 원무과)
접수 | [별관 4층 접수] (가정의학과)
* 가정의학과 접종 / 단 휴진 시 내과 접종
[박스] 성남시민은 [무료 독감 접종] 지정병원
대상자 | 만 15세 ~ 64세 (주민등록상 성남시민)
무료접종기간 | 0000년 00월 00일 ~ 0000년 00월 00일 (예시)
* 단, 증빙 자료제출 필수
[표] 65세 이상 어르신 무료접종기간
만 75세 이상 | 0000.00.00 ~ 0000.00.00 (예시)
만 70 ~ 74세 | 0000.00.00 ~ 0000.00.00 (예시)
만 65 ~ 69세 | 0000.00.00 ~ 0000.00.00 (예시)`},
 {k:'lecture',n:'공개건강강좌',size:{w:1080,h:1528},design:'trust-event',text:`머리띠: 바른세상병원 | 000 원장의 건강강좌
제목: 건강하게 / 오래 사는 법
아랫문구: [허리, 골반, 무릎] 건강관리
강사 | 000 원장 / 의학박사 (정형외과 · 재활의학과 전문의)
- 고려대의대 정형외과 외래교수
- 대한체육회 부회장
- 대한전문병원협회 부회장
일시 | 0000년 00월 00일 (예시) 오후 3시
장소 | 바른아트센터 (바른세상병원 별관 지하 1층)
신청 | 사전등록, 관심있는 분 누구나 참여 가능 [무료]
문의 | 전화 1577-3175 · QR 온라인 신청
1부 | 건강강좌
2부 | Q&A (현장질문, 사전질문, 온라인질문)
* 사전등록 시 궁금한 질문을 미리 남겨 주세요
[라이브] 바른세상TV 유튜브 LIVE | 지방에 계신 분들을 위해 해당 특강은 유튜브 LIVE 강의로도 진행합니다
하단: 주소 · 경기 성남시 분당구 야탑로 75번길 9 금호프라자 지하 1층 바른아트센터 (야탑역 3번 출구 방향)
하단: 해당 건물은 주차가 되지 않습니다. 대중교통이나 야탑 공영주차장을 이용해 주세요.
QR: https://www.barunsesang.co.kr 사전등록`},
 {k:'barocall',n:'바로콜 서비스',size:{w:1080,h:1920},design:'trust-bold',text:`윗문구: 척추·관절 [외상 환자]
제목: [바로콜 서비스]
아랫문구: 바로콜 안내
[전화] 365일 24시간 운영 | 1522-0175 (당일치료)
※ [긴급 수술 환자만] 이용 가능합니다
※ 그 외 일반 예약 및 상담은 1577-3175
[단계] 긴급 진료 > 빠른 치료`},
 {k:'cartilage',n:'무릎 연골 치료 도입',size:{w:1080,h:1920},design:'campaign-notice',text:`머리띠: 바른세상병원 | 관절센터
윗문구: 신 의료기술로 선정된
제목: [무릎 연골 결손] / 치료 도입
[박스] 메가카티 치료란?
무릎관절 연골 결손 부위에 미세천공술 시 혈병의 유실을 방지하여 연골 재생 및 연골 결손 치료에 사용하는 의료기기입니다.
[구조적 연골 재건 효과 입증!]
[특징]
@clock [1회 수술]로도 탁월한 효과
@bone [초자연골]의 재생 확인
@syringe 골관절염 등의 연골 결손에 대한 [재생 치료재]
@users [50세 이상]에서도 차별화된 연골재생 효과
@drop 큰 병변에서도 탁월한 [연골재생] 효과`},
];
const PT_EXAMPLES={flu:PT_EX[0].text,lecture:PT_EX[1].text};
const PT_HELP=`작성 규칙 (안 지켜도 자동으로 나눠 드립니다)
제목: 첫 줄 / 둘째 줄   ← ' / '로 줄바꿈
윗문구: 제목 위 작은 문구 · 아랫문구: 제목 아래 설명
라벨 | 내용   ← 정보 행 (예: 일시 | 0000년 00월 00일)
[단어]   ← 강조색 · * 문장 ← 주석
[박스] 박스 제목   ← 아래 줄들이 박스로 들어감
[표] 표 제목   ← 아래 '왼쪽 | 오른쪽' 줄이 표가 됨
- 항목   ← 바로 위 정보 행 아래 목록 (강사 경력 등)
[전화] 윗줄 | 1522-0175 (꼬리말)   ← 큰 번호 강조
[단계] 긴급 진료 > 빠른 치료   ← 단계 흐름
[특징] 다음 줄부터 한 줄에 하나 (@clock 처럼 아이콘 지정 가능)
[라이브] 제목 | 설명   ← 생중계 안내 띠
머리띠: 왼쪽 | 가운데 · 하단: 문구 · QR: 링크 설명`;

const ptBul=n=>String(n).startsWith('\u200B')?'   '+String(n).slice(1):'* '+n;
function ptEmptySpec(){return{header:null,kicker:'',title:'',sub:'',rows:[],box:null,table:null,notes:[],footer:[],qr:null,callout:null,steps:null,features:null,live:null};}
function ptParse(raw){
  const sp=ptEmptySpec(); let sec='main', last=null; const free=[];
  const lines=String(raw||'').split(/\r?\n/).map(l=>l.trim());
  for(const line of lines){
    if(!line){ if(sec==='table'||sec==='feat')sec='main'; last=null; continue; }
    const was=last; last=null;
    let m;
    if((m=line.match(/^(제목|타이틀|메인\s*타이틀)\s*[:：]\s*(.+)/))){sp.title=m[2];sec='main';continue;}
    if((m=line.match(/^(윗문구|머리말|상단\s*문구)\s*[:：]\s*(.+)/))){sp.kicker=m[2];continue;}
    if((m=line.match(/^(부제|아랫문구|설명|부문구)\s*[:：]\s*(.+)/))){sp.sub=m[2];continue;}
    if((m=line.match(/^(머리띠|상단)\s*[:：]\s*(.+)/))){const p=m[2].split(/\s*[|｜]\s*/);sp.header={left:p.length>1?p[0]:'',center:p.length>1?p[1]:p[0]};continue;}
    if((m=line.match(/^(하단|푸터)\s*[:：]\s*(.+)/))){sp.footer.push(m[2]);last='footer';continue;}
    if((m=line.match(/^QR\s*[:：]\s*(\S+)\s*(.*)$/i))){sp.qr={url:m[1],label:m[2]||'QR 바로가기'};continue;}
    if((m=line.match(/^\[(박스|강조\s*박스)\]\s*(.*)$/))){sp.box={title:m[2]||'',rows:[],lines:[],notes:[]};sec='box';continue;}
    if((m=line.match(/^\[(표)\]\s*(.*)$/))){sp.table={title:m[2]||'',rows:[]};sec='table';continue;}
    if(/^\[\/[^\]]*\]$/.test(line)){sec='main';continue;}
    if((m=line.match(/^\[(전화|강조번호|번호)\]\s*(.*)$/))){const p=m[2].split(/\s*[|｜]\s*/);const rest=p.length>1?p.slice(1).join(' '):p[0];const mm=rest.match(/^([\d\-+() ]{4,}\d)\s*(.*)$/);sp.callout={top:p.length>1?p[0]:'',num:mm?mm[1].trim():rest,tail:mm?mm[2]:''};sec='main';continue;}
    if((m=line.match(/^\[(단계|흐름)\]\s*(.+)$/))){sp.steps=m[2].split(/\s*(?:>|→|->|▶)\s*/).map(x=>x.trim()).filter(Boolean);sec='main';continue;}
    if((m=line.match(/^\[(특징|장점|포인트)\]\s*(.*)$/))){sp.features=[];sec='feat';continue;}
    if((m=line.match(/^\[(라이브|LIVE|생중계)\]\s*(.*)$/i))){const p=m[2].split(/\s*[|｜]\s*/);sp.live={title:p[0]||'',text:p.slice(1).join(' ')};sec='main';continue;}
    if(sec==='feat'&&sp.features){const mi=line.match(/^@(\w+)\s+(.+)$/);sp.features.push(mi?{icon:mi[1],text:mi[2]}:{icon:null,text:line.replace(/^[-•·]\s*/,'')});continue;}
    if(/^-\s+/.test(line)){const t=line.replace(/^-\s+/,''); if(sec==='box'&&sp.box)sp.box.lines.push('- '+t); else if(sp.rows.length){const r=sp.rows[sp.rows.length-1];(r.list=r.list||[]).push(t);last='row';} else free.push(t); continue;}
    if(/^[*※]/.test(line)){const n=line.replace(/^[*※]\s*/,''); if(sec==='box'&&sp.box){sp.box.notes.push(n);last='boxnote';} else {sp.notes.push(n);last='note';} continue;}
    if((m=line.match(/^([가-힣A-Za-z0-9][가-힣A-Za-z0-9\s·&]{0,9}?)\s*[|｜:：]\s*(.+)$/))&&!/^\d+[.,]\d/.test(line)){
      const row={label:m[1].trim(),text:m[2].trim()};
      if(sec==='table'&&sp.table)sp.table.rows.push([row.label,row.text]); else if(sec==='box'&&sp.box)sp.box.rows.push(row); else {sp.rows.push(row);last='row';} continue;}
    if(sec==='table'&&sp.table&&/[|｜]/.test(line)){const p=line.split(/\s*[|｜]\s*/);sp.table.rows.push([p[0],p.slice(1).join(' ')]);continue;}
    if(was==='footer'){sp.footer.push(line);last='footer';continue;}
    if(was==='note'){sp.notes.push('\u200B'+line);last='note';continue;}
    if(was==='boxnote'&&sec==='box'&&sp.box){sp.box.notes.push('\u200B'+line);last='boxnote';continue;}
    if(was==='row'&&sec!=='box'&&sp.rows.length){const r=sp.rows[sp.rows.length-1]; if(r.list&&r.list.length)r.list[r.list.length-1]+=' '+line; else r.text+=' '+line; last='row';continue;}
    if(sec==='box'&&sp.box){sp.box.lines.push(line);continue;}
    free.push(line);
  }
  // free-form fallback: first free line -> title, next -> sub, rest -> notes; detect date/place lines as rows
  const DATE=/(\d{4}\s*년|\d{1,2}\s*월\s*\d{1,2}\s*일|\d{1,2}[./]\d{1,2}|오전|오후|\d{1,2}\s*시|요일)/, PLACE=/(\d+\s*층|[가-힣]+실(?![가-힣])|본관|별관|센터|강당|로비|병동|구역|원내)/;
  for(const l of free){
    if(!sp.title){sp.title=l;continue;}
    if(DATE.test(l)&&!sp.rows.some(r=>r.label==='일시')&&l.length<40&&!/(요|세요)[.!]?$/.test(l)){sp.rows.push({label:'일시',text:l});continue;}
    if(PLACE.test(l)&&!sp.rows.some(r=>r.label==='장소')&&l.length<24&&!/(요|다|세요)[.!]?$/.test(l)){sp.rows.push({label:'장소',text:l});continue;}
    if(!sp.sub){sp.sub=l;continue;}
    sp.notes.push(l);
  }
  if(!sp.title)sp.title='제목을 입력해 주세요';
  return sp;
}
const PT_ICON_KW=[['ambulance',/응급|긴급\s*진료|외상/],['clock',/24시간|365일|빠른|1회/],['syringe',/접종|백신|주사/],['users',/강좌|설명회|교육|세미나|강의|모임/],['spine',/척추|허리|디스크/],['knee',/무릎|인공관절/],['bone',/관절|골절|어깨/],['hand',/손위생|손\s*씻|수부|손목/],['mask',/마스크|독감|감기|호흡기|기침/],['snow',/빙판|겨울|한파/],['walk',/낙상|보행/],['run',/운동|재활|스포츠/],['heart',/건강|감사|사랑/],['calendar',/휴진|연휴|일정|진료시간/],['smile',/피부|미용|성형|자신감/],['gift',/경품|이벤트|기념품|추첨/],['chat',/챗봇|AI|상담/],['phone',/문의|전화|예약/],['warning',/주의|경고|긴급/],['info',/안내|공지/]];
function ptGuessIcon(t){for(const [k,re] of PT_ICON_KW) if(re.test(t)&&ICON[k]) return k; return 'cross';}
function ptRecommend(sp,hasPhoto){
  const t=[sp.title,sp.kicker,sp.sub,...sp.rows.map(r=>r.label+' '+r.text),sp.box?sp.box.title:'',...sp.notes].join(' ');
  let group='trust';
  if(/긴급|중요|필수|금지|감염|경고|반드시/.test(t))group='urgent';
  else if(/강좌|설명회|행사|이벤트|세미나|축제|초청|기념/.test(t))group=/피부|미용|성형|여성/.test(t)?'warm':'event';
  else if(/피부|미용|성형|감사|가족|축하|여성/.test(t))group='warm';
  else if(/접종|백신|진료|검진/.test(t))group='trust';
  else if(/캠페인|예방|운동|낙상|함께|챌린지|빙판/.test(t))group='campaign';
  else if(/AI|챗봇|디지털|온라인|앱|시스템|로봇/.test(t))group='modern';
  let arch='notice';
  if(hasPhoto||sp.rows.some(r=>/강사|연자|발표/.test(r.label)))arch='event';
  else if(sp.table&&sp.table.rows.length)arch='info';
  else if(sp.rows.length<=2&&!sp.box)arch='bold';
  else if(group==='modern')arch='modern';
  return group+'-'+arch;
}

/* ---- rich text: [강조] runs, ' / ' line breaks, word wrap ---- */
function rtParse(s){const out=[];let hl=false,buf='';for(const ch of String(s||'')){if(ch==='['){if(buf)out.push({t:buf,hl});buf='';hl=true;}else if(ch===']'){if(buf)out.push({t:buf,hl});buf='';hl=false;}else buf+=ch;}if(buf)out.push({t:buf,hl});return out;}
function rtFit(g,fontAt,text,maxW,size,minR=.8,brk=true){ g.font=fontAt(size); const L0=rtLines(g,text,maxW,brk); if(L0.length<2) return {size,lines:L0};
  for(let k=1;k<=8;k++){ const z=size*(1-(1-minR)*k/8); g.font=fontAt(z); const L1=rtLines(g,text,maxW,brk); if(L1.length<L0.length) return {size:z,lines:L1}; }
  g.font=fontAt(size); return {size,lines:L0}; }
function rtLines(g,text,maxW,brk=true){
  const paras=brk?String(text||'').split(/\s+\/\s+|\n/):[String(text||'')], out=[];
  for(let pi=0;pi<paras.length;pi++){ const p=paras[pi]; const o0=out.length;
    const chars=[]; rtParse(p).forEach(r=>{for(const c of r.t)chars.push({c,hl:r.hl});});
    const words=[]; let cur=[]; chars.forEach(o=>{if(o.c===' '){if(cur.length)words.push(cur);words.push([o]);cur=[];}else cur.push(o);}); if(cur.length)words.push(cur);
    const wW=wd=>g.measureText(wd.map(o=>o.c).join('')).width;
    const wrapAt=(mw)=>{ const res=[]; let line=[],w=0; const push=()=>{while(line.length&&line[line.length-1].c===' ')line.pop(); if(line.length)res.push(line); line=[]; w=0;};
      for(let wd of words){ const sp_=wd.length===1&&wd[0].c===' '; if(sp_&&!line.length)continue; let ww=wW(wd);
        if(!sp_&&ww>mw){ for(const o of wd){const cw=g.measureText(o.c).width; if(w+cw>mw&&line.length)push(); line.push(o); w+=cw;} continue; }
        if(!sp_&&w+ww>mw&&line.length)push(); line.push(...wd); w+=ww; }
      push(); return res; };
    let ls=wrapAt(maxW);
    if(ls.length>1&&words.length>2&&!words.some(wd=>wd.length>1&&wW(wd)>maxW)){ const n=ls.length; let lo=Math.max(maxW*.45,...words.filter(wd=>!(wd.length===1&&wd[0].c===' ')).map(wW)), hi=maxW; for(let i=0;i<12;i++){ const mid=(lo+hi)/2; if(wrapAt(mid).length<=n) hi=mid; else lo=mid; } ls=wrapAt(Math.min(maxW,hi*1.03)); if(ls.length>n) ls=wrapAt(maxW); }
    out.push(...ls); for(let q=o0;q<out.length;q++) out[q].p=pi;
  }
  return out.map(l=>{const runs=[];l.forEach(o=>{const L=runs[runs.length-1];if(L&&L.hl===o.hl)L.t+=o.c;else runs.push({t:o.c,hl:o.hl});});runs.p=l.p;return runs;});
}
const rtW=(g,runs)=>runs.reduce((a,r)=>a+g.measureText(r.t).width,0);
function rtSegs(g,runs,x,w,align){ const tw=rtW(g,runs); let cx=align==='center'?x+(w-tw)/2:align==='right'?x+w-tw:x; return runs.map(r=>{ const rw=g.measureText(r.t).width, o={t:r.t,hl:r.hl,x:cx,w:rw}; cx+=rw; return o; }); }
function rtDraw(g,runs,x,y,w,align,col,hl,fx){
  const tw=rtW(g,runs); let cx=align==='center'?x+(w-tw)/2:align==='right'?x+w-tw:x;
  runs.forEach(r=>{ const rw=g.measureText(r.t).width; const fs=parseFloat(g.font.match(/(\d+(\.\d+)?)px/)[1]);
    if(fx&&fx.block&&r.hl){ if(!fx.noBg){ g.fillStyle=fx.block; rr(g,cx+fs*.04,y-fs*.84,rw-fs*.08,fs*1.02,fs*.14); g.fill(); } g.fillStyle=fx.blockText; g.fillText(r.t,cx,y); }
    else if(fx&&fx.outline){ g.save(); g.lineJoin='round'; g.fillStyle=fx.outline; g.fillText(r.t,cx+fs*.05,y+fs*.07); g.strokeStyle=fx.outline; g.lineWidth=fs*.16; g.strokeText(r.t,cx,y); g.fillStyle=r.hl?hl:col; g.fillText(r.t,cx,y); g.restore(); }
    else { g.fillStyle=r.hl?hl:col; g.fillText(r.t,cx,y); }
    cx+=rw; });
}
function ptQR(url){ try{ const q=qrcode(0,'H'); q.addData(url); q.make(); return q; }catch(e){ return null; } }
function ptDrawQR(g,q,x,y,size){ const n=q.getModuleCount(), pad=size*.06, cs=(size-2*pad)/n; g.fillStyle='#fff'; rr(g,x,y,size,size,size*.06); g.fill(); g.fillStyle='#111'; for(let r=0;r<n;r++)for(let c=0;c<n;c++) if(q.isDark(r,c)) g.fillRect(x+pad+c*cs,y+pad+r*cs,cs+.5,cs+.5); 
  const mk=ptQR.mark; if(mk&&mk.complete&&mk.naturalWidth){ const inner=size-2*pad, bw=Math.round(inner*.24/cs)*cs, bx=x+pad+(inner-bw)/2, by=y+pad+(inner-bw)/2; g.fillStyle='#fff'; rr(g,bx-cs*.5,by-cs*.5,bw+cs,bw+cs,cs*1.2); g.fill(); const m=bw*.06; g.drawImage(mk,bx+m,by+m,bw-2*m,bw-2*m); } }

/* ---- archetype look ---- */
function ptLook(arch,P){
  const L={info:{align:'center',hero:'outline',rows:'panel',box:'dashed',tableDark:true,header:false,footer:'band',footerDark:true,heroIcon:true},
    event:{align:'center',hero:'band',rows:'pill',box:'panel',tableDark:false,header:true,footer:'band'},
    notice:{align:'left',hero:'plain',rows:'bar',box:'outline',tableDark:false,header:true,footer:'line'},
    modern:{align:'left',hero:'plain',rows:'inline',box:'glass',tableDark:true,header:true,footer:'line',dark:true},
    bold:{align:'center',hero:'block',rows:'card',box:'card',tableDark:true,header:false,footer:'logo',onColor:true}}[arch];
  // colours per region
  const lightTxt='#1F2937', light2='#4B5563';
  L.c={
    hero: arch==='info'?{fg:'#fff',fg2:P.dark,hl:P.accent,hl2:P.acl}: arch==='event'?{fg:'#fff',fg2:'#fff',hl:P.accent,hl2:P.accent}: arch==='notice'?{fg:P.dark,fg2:light2,hl:P.acl,hl2:P.acl}: arch==='modern'?{fg:'#F9FAFB',fg2:'#CBD5E1',hl:P.accent,hl2:P.accent}:{fg:'#fff',fg2:'#fff',hl:P.accent,hl2:P.accent},
    body: arch==='modern'?{fg:'#F3F4F6',fg2:'#9CA3AF',hl:P.accent,lab:P.light}: arch==='bold'?{fg:'#fff',fg2:'rgba(255,255,255,.85)',hl:P.accent,lab:P.primary}: arch==='info'?{fg:'#fff',fg2:P.dark,hl:P.accent,lab:P.dark}:{fg:lightTxt,fg2:light2,hl:P.acl,lab:P.primary},
    box: arch==='modern'?{fg:'#F3F4F6',fg2:'#9CA3AF',hl:P.accent,title:'#fff'}:{fg:lightTxt,fg2:light2,hl:P.acl,title:arch==='event'?P.primary:P.dark},
    table: L.tableDark?{fg:'#fff',fg2:'rgba(255,255,255,.75)',hl:P.accent,line:'rgba(255,255,255,.55)'}:{fg:lightTxt,fg2:light2,hl:P.acl,line:'rgba(0,0,0,.25)'},
    foot: (arch==='notice')?{fg:light2,hl:P.acl}:{fg:'#fff',hl:P.accent},
  };
  return L;
}

/* ---- layout + render (records every element for motion graphics) ---- */
function ptRender(sp,designId,W,H,assets,variant=0){
  const d=PT_DESIGN[designId]||PT_DESIGNS[0], P=PT_PAL[d.group], arch=d.arch, L=ptLook(arch,P);
  const c=document.createElement('canvas'); c.width=W; c.height=H; let g=c.getContext('2d');
  const land=W/H>=1.25, U=Math.min(W,H*.72)/100, M=6*U;
  ptQR.mark=assets.mark||null; const qr=sp.qr&&sp.qr.url?ptQR(sp.qr.url):null, photo=assets.photo, logo=assets.logo, ic=ICON[ptGuessIcon([sp.title,sp.sub,sp.kicker,...sp.rows.map(r=>r.text)].join(' '))]||ICON.cross;
  const fnt=(w,s)=>F(w,s);
  const elems=[];
  let curT=null; const edits=assets.edits||{};
  let curUnit=null; const unitCnt={}, unitAnchor={}, UN=(u)=>{ if(u&&u.endsWith('#')){ const k=curSec+'|'+u; unitCnt[k]=(unitCnt[k]==null?-1:unitCnt[k])+1; curUnit=u.slice(0,-1)+unitCnt[k]; } else curUnit=u; };
  let spriteG=null; const getSpriteG=()=>{ if(!spriteG){ const sc_=document.createElement('canvas'); sc_.width=W; sc_.height=H; spriteG=sc_.getContext('2d'); } return spriteG; };
  const elem=(kind,x,y,w,h,fn,meta={})=>{ const unit=curUnit; curUnit=null; if(unit&&!unitAnchor[unit]) unitAnchor[unit]={x,y};
    const ue=unit&&!meta.shape&&edits[unit], T=curT, full=T&&kind==='band'&&w>=W*.95;
    let su=1,o1x=0,o1y=0; if(ue){ const A=unitAnchor[unit]; su=ue.sc||1; o1x=A.x-A.x*su+(ue.dx||0); o1y=A.y-A.y*su+(ue.dy||0); }
    const ss=T?T.sc:1, osx=T?T.ax+T.dx-T.ax*ss:0, osy=T?T.ay+T.dy-T.ay*ss:0;
    const sc=su*ss, sx=full?1:sc, ox=full?0:o1x*ss+osx, oy=o1y*ss+osy;
    const X=x*sx+ox, Y=y*sc+oy, Wd=w*sx, Hd=h*sc; const pad=4*U, bx=Math.floor(X-pad), by=Math.floor(Y-pad), bw=Math.ceil(Wd+2*pad), bh=Math.ceil(Hd+2*pad);
    if(bw<2||bh<2){fn();return;}
    const prev=g, ec=document.createElement('canvas'); ec.width=bw; ec.height=bh; const ng=ec.getContext('2d');
    ['font','textBaseline','textAlign','fillStyle','strokeStyle','lineWidth'].forEach(k=>{try{ng[k]=prev[k];}catch(e){}}); ng.setTransform(sx,0,0,sc,ox-bx,oy-by); g=ng;
    try{fn();}finally{g=prev;} const hid=!!((unit&&hideSet.has(unit))||(curSec&&hideSet.has(curSec)));
    const m={...meta}; if(m.tx!=null&&(T||ue)){ m.tx=m.tx*sx+ox; if(m.tw!=null)m.tw*=sc; } if(m.shape){ m.geom={x:m.gx*sx+ox,y:m.gy*sc+oy,w:m.gw*sx,h:m.gh*sc}; }
    elems.push({kind,x:bx,y:by,w:bw,h:bh,c:ec,U,sec:curSec,unit,mg:curMg,nat:elems.length,hid,...m}); };
  let mgId=0, curMg=null; const MG=()=>{curMg=++mgId;}, MGend=()=>{curMg=null;};
  const SH=(u,kind,x,y,w,h,fn,meta={})=>{ const e=u&&edits[u]; let X=x,Y=y,Wd=w,Hd=h; if(e){ X+=e.dx||0; Y+=e.dy||0; Wd=Math.max(4,w+(e.dw||0)); Hd=Math.max(4,h+(e.dh||0)); }
    const mm={...meta}; if(mm.tx!=null&&e){ mm.tx=X; mm.tw=Wd; } curUnit=u; elem(kind,X,Y,Wd,Hd,()=>fn(X,Y,Wd,Hd),{...mm,shape:true,gx:X,gy:Y,gw:Wd,gh:Hd}); };
  const TX=(u,kind,x,y,w,h,fn,meta)=>{ curUnit=u; elem(kind,x,y,w,h,fn,meta); };
  let curSec=null; const hideSet=new Set(Array.isArray(assets.hide)?assets.hide:assets.hide?[assets.hide]:[]);
  const hasHeader=L.header||!!sp.header, isHosp=t=>String(t||'').replace(/\s/g,'')==='바른세상병원', logoFoot=!hasHeader||arch==='bold', wl=assets.logoW&&assets.logoW.naturalWidth?assets.logoW:null;
  const darkHead=arch==='event'||arch==='modern';
  let heroZ=1;
  const mk=(s,colW)=>{
    const secs={};
    if(hasHeader){ const h=(land?10.5:7.6)*U*s; secs.header={band:true,h,draw:(x,y,w)=>{ MG();
        const hd=sp.header||{left:'',center:''};
        elem('header',0,y,W,h+1.2*U*s,()=>{ if(arch==='event'){ g.fillStyle=P.dark; g.fillRect(0,y,W,h); } else if(arch==='notice'){ g.fillStyle=P.primary; g.fillRect(0,y,W,1.1*U*s); } });
        const midY=y+h/2+(arch==='notice'?.5*U*s:0);
        if(arch!=='bold'&&logo&&logo.naturalWidth){ const useW=darkHead&&wl, im=useW?wl:logo, lh=h*.42, lw=lh*im.naturalWidth/im.naturalHeight, lx=W-M-lw;
          TX('header.logo','header',lx-lh*.35,midY-lh*.8,lw+lh*.7,lh*1.6,()=>{ if(darkHead&&!useW){ g.fillStyle='#fff'; rr(g,lx-lh*.35,midY-lh*.8,lw+lh*.7,lh*1.6,lh*.8); g.fill(); } g.drawImage(im,lx,midY-lh/2,lw,lh); }); }
        const on=arch==='event'||arch==='modern'||arch==='bold'; const leftTxt=[hd.left,assets.dept].find(v=>v&&!isHosp(v))||'';
        if(leftTxt&&arch!=='bold'){ g.font=fnt(600,2.6*U*s); const lw_=g.measureText(leftTxt).width; TX('header.left','header',M,midY-1.8*U*s,lw_,3.6*U*s,()=>{ g.font=fnt(600,2.6*U*s); g.textBaseline='middle'; g.fillStyle=on?'rgba(255,255,255,.85)':'#4B5563'; g.textAlign='left'; g.fillText(leftTxt,M,midY); }); }
        if(arch==='bold'){ const txt=[leftTxt,hd.center].filter(Boolean).join('  ·  '); if(txt){ let fs=3.4*U*s; g.font=fnt(900,fs); let tw=g.measureText(txt).width; const maxW=W-2*M-6*U*s; if(tw>maxW){fs*=maxW/tw; g.font=fnt(900,fs); tw=maxW;}
            const ph=fs*2.1, pw=tw+fs*2.4, px=W/2-pw/2, py=midY-ph/2+1.2*U*s;
            SH('header.pill','header',px,py,pw,ph,(X,Y,Wd,Hd)=>{ g.save(); rr(g,X,Y,Wd,Hd,Math.min(Wd,Hd)/2); g.fillStyle='rgba(0,0,0,.22)'; g.fill(); g.lineWidth=.2*U*s; g.strokeStyle='rgba(255,255,255,.35)'; g.stroke(); g.restore(); });
            TX('header.center','header',W/2-tw/2,py,tw,ph,()=>{ g.font=fnt(900,fs); g.fillStyle=P.accent; g.textAlign='center'; g.textBaseline='middle'; g.fillText(txt,W/2,py+ph/2+fs*.04); g.textAlign='left'; }); } }
        else if(hd.center){ let fs=3.6*U*s; const lgW=(arch!=='bold'&&logo&&logo.naturalWidth)?h*.42*((darkHead&&wl)?wl:logo).naturalWidth/((darkHead&&wl)?wl:logo).naturalHeight+2*U:0; g.font=fnt(600,2.6*U*s); const lW=leftTxt?g.measureText(leftTxt).width+2*U:0;
          const avail=leftTxt?2*Math.min(W/2-(M+lW),(W-M-lgW)-W/2):W-2*M-lgW; g.font=fnt(900,fs); let tw=g.measureText(hd.center).width; if(tw>avail&&avail>0){ fs*=avail/tw; g.font=fnt(900,fs); tw=avail; }
          const tx0=leftTxt?W/2-tw/2:M; TX('header.center','header',tx0,midY-fs*.8,tw,fs*1.6,()=>{ g.font=fnt(900,fs); g.textBaseline='middle'; g.fillStyle=on?P.accent:P.primary; g.textAlign=leftTxt?'center':'left'; g.fillText(hd.center,leftTxt?W/2:M,midY); g.textAlign='left'; }); }
        MGend(); }}; }
    /* hero */
    { const al=L.align, hz=heroZ, hs=Math.min(hz,1.12); let fT=(land?7.2:9.4)*U*s*hz, fK=3.3*U*s*hs, fS=3.4*U*s*hs;
      let tL,kL=[],sL=[]; ({size:fT,lines:tL}=rtFit(g,z=>fnt(900,z),sp.title,colW,fT,.86)); if(sp.kicker)({size:fK,lines:kL}=rtFit(g,z=>fnt(600,z),sp.kicker,colW*.92,fK,.78)); if(sp.sub)({size:fS,lines:sL}=rtFit(g,z=>fnt(600,z),sp.sub,colW,fS,.74));
      const iconH=L.heroIcon?11*U*s*hz:0, padB=L.hero==='band'?5*U*s:0;
      const h=padB+(iconH?iconH+2*U*s*hz:0)+(kL.length?kL.length*fK*1.45+2.4*U*s*hz:0)+tL.length*fT*1.13+(sL.length?2.2*U*s*hz+sL.length*fS*1.5:0)+padB;
      secs.hero={h,nT:tL.length,draw:(x,y,w)=>{
        if(L.hero==='band'&&!land) elem('band',0,y,W,h,()=>{ g.fillStyle=(edits._bg&&edits._bg.panel)||P.primary; g.fillRect(0,y,W,h); });
        const cx=x, cw=(L.hero==='band'&&!land)?W-2*M:w;
        let yy=y+padB; g.textBaseline='alphabetic';
        if(iconH){ const s_=iconH, ix=al==='center'?cx+cw/2-s_/2:cx, iy=yy; UN('hero.icon'); elem('item',ix,iy,s_,s_,()=>{ g.save(); g.shadowColor='rgba(0,0,0,.2)'; g.shadowBlur=1.5*U; g.fillStyle='#fff'; g.beginPath(); g.arc(ix+s_/2,iy+s_/2,s_/2,0,7); g.fill(); g.restore(); drawIcon(g,ic.d,ix+s_*.2,iy+s_*.2,s_*.6,P.dark,2); }); yy+=iconH+2*U*s*hz; }
        if(kL.length){ const kh=kL.length*fK*1.45+1.2*U*s, y0=yy;
          if(arch==='event'){ g.font=fnt(600,fK); const lw=Math.min(cw,Math.max(...kL.map(r=>rtW(g,r)))+6*U); const lx=al==='center'?cx+(cw-lw)/2:cx;
            SH('hero.kband','band',lx,y0-.2*U,lw,kh+.4*U,(X,Y,Wd,Hd)=>{ g.strokeStyle='rgba(255,255,255,.55)'; g.lineWidth=.18*U; g.beginPath(); g.moveTo(X,Y+.2*U); g.lineTo(X+Wd,Y+.2*U); g.moveTo(X,Y+Hd-.2*U); g.lineTo(X+Wd,Y+Hd-.2*U); g.stroke(); }); }
          kL.forEach((r,i)=>{ const by=yy+(i+.95)*fK*1.45-fK*.2+.6*U*s; UN('hero.kicker'+i); elem('kicker',cx,by-fK*1.05,cw,fK*1.4,()=>{ g.font=fnt(700,fK); g.textBaseline='alphabetic'; rtDraw(g,r,cx,by,cw,al,L.c.hero.fg2,L.c.hero.hl2); },{p:r.p}); });
          yy+=kL.length*fK*1.45+2.4*U*s*hz; }
        const fx=L.hero==='outline'?{outline:P.dark}:L.hero==='block'?{block:P.accent,blockText:P.dark}:null;
        let bi=0; tL.forEach((r,i)=>{ const by=yy+(i+.86)*fT*1.13; g.font=fnt(900,fT); const lw=rtW(g,r), lx=al==='center'?cx+(cw-lw)/2:cx, nn=r.reduce((a,q)=>a+[...q.t].length,0); MG();
          if(fx&&fx.block){ rtSegs(g,r,cx,cw,al).forEach(sg=>{ if(!sg.hl)return; const fs=fT; SH('hero.tband'+(bi++),'title',sg.x+fs*.04,by-fs*.84,sg.w-fs*.08,fs*1.02,(X,Y,Wd,Hd)=>{ g.fillStyle=fx.block; rr(g,X,Y,Wd,Hd,fs*.14); g.fill(); },{tx:lx,tw:lw,n:nn}); }); }
          UN('hero.title'+i); elem('title',cx,by-fT*.95,cw,fT*1.25,()=>{ g.font=fnt(900,fT); g.textBaseline='alphabetic'; rtDraw(g,r,cx,by,cw,al,L.c.hero.fg,L.c.hero.hl,fx&&fx.block?{...fx,noBg:true}:fx); },{tx:lx,tw:lw,n:nn,p:r.p}); MGend(); });
        yy+=tL.length*fT*1.13;
        if(sL.length){ yy+=2.2*U*s*hz; sL.forEach((r,i)=>{ const by=yy+(i+.8)*fS*1.5; UN('hero.sub'+i); elem('text',cx,by-fS*1.05,cw,fS*1.45,()=>{ g.font=fnt(700,fS); g.textBaseline='alphabetic'; rtDraw(g,r,cx,by,cw,al,L.c.hero.fg2,L.c.hero.hl2); },{p:r.p}); }); }
      }}; }
    /* big number callout (always on a white card) */
    if(sp.callout&&sp.callout.num){ const co=sp.callout; let f=1; let fTop=3.6*U*s, fNum=(land?8.5:11)*U*s, fTail=3.2*U*s;
      const meas=()=>{ g.font=fnt(900,fNum*f); const nw=g.measureText(co.num).width; g.font=fnt(700,fTail*f); const tw=co.tail?g.measureText(co.tail).width+1*U*s:0; g.font=fnt(800,fTop*f); const topW=co.top?g.measureText(co.top).width:0; const dd=fNum*f*1.3; return {nw,tw,topW,dd,bw:dd+2.4*U*s+Math.max(topW,nw+tw)}; };
      let mm=meas(); if(mm.bw>colW-6*U*s){ f=(colW-6*U*s)/mm.bw; mm=meas(); }
      const pad=2.6*U*s, h=Math.max(mm.dd,(co.top?fTop*f*1.45:0)+fNum*f*1.05)+pad*2;
      secs.callout={h,draw:(x,y,w)=>{ const bw=mm.bw+pad*2, bx=x+(w-bw)/2;
        SH('callout.card','frame',x,y,w,h,(X,Y,Wd,Hd)=>{ g.save(); g.shadowColor='rgba(0,0,0,.18)'; g.shadowBlur=2*U; g.fillStyle='#fff'; rr(g,X,Y,Wd,Hd,2*U*s); g.fill(); g.restore(); });
        const ccx=bx+pad+mm.dd/2, ccy=y+h/2;
        UN('callout.icon'); elem('item',ccx-mm.dd/2,ccy-mm.dd/2,mm.dd,mm.dd,()=>{ g.fillStyle=P.acl; g.beginPath(); g.arc(ccx,ccy,mm.dd/2,0,7); g.fill(); drawIcon(g,ICON.phone.d,ccx-mm.dd*.28,ccy-mm.dd*.28,mm.dd*.56,'#fff',2.2); });
        const tx=bx+pad+mm.dd+2.4*U*s; let ty=y+pad+(h-pad*2-((co.top?fTop*f*1.45:0)+fNum*f*1.05))/2;
        if(co.top){ const by=ty+fTop*f*1.1; UN('callout.top'); elem('kicker',tx,ty,mm.topW,fTop*f*1.4,()=>{ g.font=fnt(800,fTop*f); g.textBaseline='alphabetic'; rtDraw(g,rtParse(co.top),tx,by,mm.topW+4*U,'left',P.acl,P.acl); }); ty+=fTop*f*1.45; }
        const by=ty+fNum*f*.92; MG(); UN('callout.num'); elem('title',tx,ty-fNum*f*.05,mm.nw,fNum*f*1.1,()=>{ g.textBaseline='alphabetic'; g.font=fnt(900,fNum*f); g.fillStyle='#111'; g.fillText(co.num,tx,by); },{tx,tw:mm.nw+mm.tw,n:[...co.num].length+2});
        if(co.tail){ const tx2=tx+mm.nw+1*U*s; UN('callout.tail'); elem('title',tx2,ty-fNum*f*.05,mm.tw,fNum*f*1.1,()=>{ g.textBaseline='alphabetic'; g.font=fnt(700,fTail*f); g.fillStyle='#333'; g.fillText(co.tail,tx2,by); },{tx,tw:mm.nw+mm.tw,n:[...co.num].length+2}); } MGend();
      }}; }
    /* info rows */
    if(sp.rows.length){ const fR=3.4*U*s, fL=3.0*U*s, fLi=2.7*U*s, gap=1.5*U*s;
      const usePhoto=!!photo, useIcon=!photo&&sp.rows.length<=4&&(arch==='event'||arch==='notice'), sideW=usePhoto?colW*.36:useIcon?colW*.26:0, rw=colW-sideW-(sideW?2*U*s:0);
      const PANEL=L.rows==='panel', pp=PANEL?2.8*U*s:0; g.font=fnt(800,fL); const labW=Math.max(...sp.rows.map(r=>g.measureText(r.label).width))+((L.rows==='pill'||PANEL)?3.2*U*s:L.rows==='box'?0:1.6*U*s);
      const items=sp.rows.map(r=>{ g.font=fnt(700,fR); const tw=L.rows==='box'?rw-2*U*s:rw-labW-2*U*s-(L.rows==='card'?3.6*U*s:0)-2*pp; const lines=rtLines(g,(L.rows==='box'?r.label+'  |  ':'')+r.text,tw,false);
        g.font=fnt(500,fLi); const li=(r.list||[]).map((t,j)=>rtLines(g,'- '+t,tw,false).map(l=>(l.p=j,l))).flat(); const base=Math.max(fR*1.55,lines.length*fR*1.38); const listH=li.length?li.length*fLi*1.5+.6*U*s:0;
        const h=base+listH+(L.rows==='box'||L.rows==='card'?1.4*U*s:0); return {r,lines,li,base,h,tw}; });
      const rowsH=items.reduce((a,b)=>a+b.h,0)+(gap+(PANEL?.8*U*s:0))*(items.length-1)+2*pp, sideH=usePhoto?Math.max(rowsH,colW*.42):useIcon?Math.min(rowsH,sideW):0, h=Math.max(rowsH,sideH);
      secs.info={h,draw:(x,y,w)=>{
        let yy=y+(h-rowsH)/2+pp; const C=L.c.body;
        if(PANEL){ const py0=y+(h-rowsH)/2; SH('info.panel','frame',x,py0,rw,rowsH,(X,Y,Wd,Hd)=>{ g.save(); g.shadowColor='rgba(0,0,0,.18)'; g.shadowBlur=2*U; g.fillStyle='#fff'; rr(g,X,Y,Wd,Hd,2*U*s); g.fill(); g.restore(); }); }
        items.forEach((it,ii)=>{ const {r,lines,li}=it, ry=yy, last=ii===items.length-1; MG();
          if(L.rows==='box'){ g.font=fnt(800,fR); const tw=Math.max(...lines.map(l=>rtW(g,l)))+2.4*U*s, bx=L.align==='center'?x+(rw-tw)/2:x;
            SH('info.rowbg'+ii,'row',bx,ry,tw,it.h,(X,Y,Wd,Hd)=>{ g.fillStyle=P.dark; g.fillRect(X,Y,Wd,Hd); });
            lines.forEach((l,i)=>{ const ly=ry+.7*U*s+(i+.5)*fR*1.38; TX('info.text'+ii+'_'+i,'row',bx,ly-fR*.75,tw,fR*1.5,()=>{ g.textBaseline='middle'; g.font=fnt(800,fR); rtDraw(g,l,bx+1.2*U*s,ly,tw,'left','#fff',P.accent); }); }); }
          else { const midY=ry+it.base/2+(L.rows==='card'?.7*U*s:0);
            if(L.rows==='card') SH('info.rowbg'+ii,'row',x,ry,rw,it.h,(X,Y,Wd,Hd)=>{ g.fillStyle='rgba(255,255,255,.95)'; rr(g,X,Y,Wd,Hd,1.2*U*s); g.fill(); });
            const lx=x+(L.rows==='card'?1.6*U*s:0)+pp;
            if(L.rows==='pill'||PANEL){ const pw=labW, ph=fL*1.55; SH('info.pill'+ii,'row',lx,midY-ph/2,pw,ph,(X,Y,Wd,Hd)=>{ g.fillStyle=PANEL?P.dark:P.primary; rr(g,X,Y,Wd,Hd,Math.min(Wd,Hd)/2); g.fill(); });
              TX('info.label'+ii,'row',lx,midY-ph/2,pw,ph,()=>{ g.font=fnt(800,fL); g.textBaseline='middle'; g.fillStyle='#fff'; g.textAlign='center'; g.fillText(r.label,lx+pw/2,midY+fL*.04); g.textAlign='left'; }); }
            else if(L.rows==='bar'){ SH('info.bar'+ii,'row',lx,midY-fL*.7,.5*U*s,fL*1.4,(X,Y,Wd,Hd)=>{ g.fillStyle=P.primary; g.fillRect(X,Y,Wd,Hd); });
              TX('info.label'+ii,'row',lx+1.2*U*s,midY-fL*.8,labW,fL*1.6,()=>{ g.font=fnt(800,fL); g.textBaseline='middle'; g.fillStyle=P.primary; g.fillText(r.label,lx+1.2*U*s,midY+fL*.04); }); }
            else if(L.rows==='inline'||L.rows==='card'){ TX('info.label'+ii,'row',lx,midY-fL*.8,labW,fL*1.6,()=>{ g.font=fnt(800,fL); g.textBaseline='middle'; g.fillStyle=L.rows==='inline'?C.lab:P.primary; g.fillText(r.label,lx,midY+fL*.04); }); }
            const tx=lx+labW+1.8*U*s, tc=(L.rows==='card'||PANEL)?'#1F2937':C.fg, th=(L.rows==='card'||PANEL)?P.acl:C.hl;
            lines.forEach((l,i)=>{ const ly=midY-(lines.length-1)*fR*.69+i*fR*1.38+fR*.04; TX('info.text'+ii+'_'+i,'row',tx,ly-fR*.75,it.tw,fR*1.5,()=>{ g.font=fnt(700,fR); g.textBaseline='middle'; rtDraw(g,l,tx,ly,it.tw,'left',tc,th); }); });
            if(li.length){ const lc=(L.rows==='card'||PANEL)?'#4B5563':(C.fg2.startsWith('rgba')?C.fg2:(arch==='info'?'#fff':C.fg2)); li.forEach((l,i)=>{ const ly=ry+it.base+.6*U*s+(i+.5)*fLi*1.5; TX('info.list'+ii+'_'+i,'row',tx,ly-fLi*.75,it.tw,fLi*1.5,()=>{ g.font=fnt(500,fLi); g.textBaseline='middle'; rtDraw(g,l,tx,ly,it.tw,'left',lc,th); },{p:l.p}); }); }
            if(PANEL&&!last){ const sy=ry+it.h+(gap+.8*U*s)/2; curUnit=null; elem('row',x+pp,sy-.3*U,rw-2*pp,.6*U,()=>{ g.strokeStyle='rgba(0,0,0,.08)'; g.lineWidth=.18*U*s; g.beginPath(); g.moveTo(x+pp,sy); g.lineTo(x+rw-pp,sy); g.stroke(); }); } }
          MGend(); yy+=it.h+gap+(PANEL?.8*U*s:0); });
        if(usePhoto){ const pw=sideW, ph=sideH, px=x+w-pw, py=y+h-ph; const img=photo.img, ar=img.naturalWidth/img.naturalHeight;
          deferred.push({k:'photo',lay:{x:px,y,w:pw,h},fn:()=>elem('photo',px,y,pw,h,()=>{ if(photo.transparent){ let dw=pw, dh=pw/ar; if(dh>ph*1.15){dh=ph*1.15;dw=dh*ar;} g.drawImage(img,px+(pw-dw)/2,y+h-dh,dw,dh); }
            else { g.save(); rr(g,px,py,pw,ph,2*U*s); g.clip(); const r_=Math.max(pw/img.naturalWidth,ph/img.naturalHeight); g.drawImage(img,px+(pw-img.naturalWidth*r_)/2,py+(ph-img.naturalHeight*r_)/2,img.naturalWidth*r_,img.naturalHeight*r_); g.restore(); g.strokeStyle='#fff'; g.lineWidth=.6*U*s; rr(g,px,py,pw,ph,2*U*s); g.stroke(); } })}); }
        else if(useIcon){ const R=Math.min(sideW,h)*.46, cx=x+w-sideW/2, cy=y+h/2; UN('info.icon'); elem('item',cx-R*1.15,cy-R*1.15,R*2.3,R*2.3,()=>{ g.fillStyle=arch==='event'?P.paper:hexA(P.primary,.08); g.beginPath(); g.arc(cx,cy,R,0,7); g.fill(); g.strokeStyle=hexA(P.primary,.25); g.lineWidth=.3*U*s; g.beginPath(); g.arc(cx,cy,R*1.12,0,7); g.stroke(); drawIcon(g,ic.d,cx-R*.55,cy-R*.55,R*1.1,P.primary,1.6); }); }
      }}; }
    /* standalone photo (no info rows) */
    if(photo&&!sp.rows.length){ const img=photo.img, ar=img.naturalWidth/img.naturalHeight, ph=Math.min(land?colW*.62:colW*.5,(land?H*.42:H*.24)), pw=Math.min(colW,photo.transparent?ph*ar:Math.max(ph*ar,ph*.8));
      secs.photo={h:ph,draw:(x,y,w)=>{ const al=L.align==='center'||(L.hero==='band'&&!land); const px=al?x+(w-pw)/2:x;
        elem('photo',px,y,pw,ph,()=>{ if(photo.transparent){ let dw=pw, dh=pw/ar; if(dh>ph){dh=ph;dw=dh*ar;} g.drawImage(img,px+(pw-dw)/2,y+ph-dh,dw,dh); }
          else { g.save(); rr(g,px,y,pw,ph,2*U*s); g.clip(); const r_=Math.max(pw/img.naturalWidth,ph/img.naturalHeight); g.drawImage(img,px+(pw-img.naturalWidth*r_)/2,y+(ph-img.naturalHeight*r_)/2,img.naturalWidth*r_,img.naturalHeight*r_); g.restore(); g.strokeStyle='#fff'; g.lineWidth=.6*U*s; rr(g,px,y,pw,ph,2*U*s); g.stroke(); } }); }}; }
    /* box */
    if(sp.box&&(sp.box.title||sp.box.rows.length||sp.box.lines.length||sp.box.notes.length)){ const b=sp.box, pad=3.2*U*s, fB=(land?4:4.8)*U*s, fR=3.1*U*s, fN=2.5*U*s, iw=colW-2*pad, al=L.align==='center'?'center':'left';
      let fB_=fB, tL=[]; if(b.title)({size:fB_,lines:tL}=rtFit(g,z=>fnt(900,z),b.title,iw,fB_,.8)); const lab=b.rows.length?Math.max(...b.rows.map(r=>{g.font=fnt(800,fR*.92);return g.measureText(r.label).width;}))+3*U*s:0;
      const rws=b.rows.map(r=>{g.font=fnt(700,fR);return rtLines(g,r.text,iw-lab-1.6*U*s,false);}); const lns=b.lines.map((l,j)=>{g.font=fnt(600,fR);return rtLines(g,l,iw,false).map(x=>(x.p=j,x));}).flat(); g.font=fnt(500,fN); const nts=b.notes.map((n,j)=>rtLines(g,ptBul(n),iw,false).map(x=>(x.p=j,x))).flat();
      const h=pad*2+(tL.length?tL.length*fB_*1.25+1.6*U*s:0)+rws.reduce((a,l)=>a+Math.max(fR*1.6,l.length*fR*1.35)+1.1*U*s,0)+lns.length*fR*1.45+(nts.length?1*U*s+nts.length*fN*1.45:0);
      secs.box={h,draw:(x,y,w)=>{ const C=L.c.box;
        SH('box.frame','frame',x,y,w,h,(x,y,w,h)=>{
          if(L.box==='dashed'){ g.fillStyle='#fff'; rr(g,x,y,w,h,2*U*s); g.fill(); g.setLineDash([1.4*U*s,.9*U*s]); g.strokeStyle=P.dark; g.lineWidth=.35*U*s; rr(g,x,y,w,h,2*U*s); g.stroke(); g.setLineDash([]); }
          else if(L.box==='panel'){ g.fillStyle=hexA(P.primary,.12); rr(g,x,y,w,h,1.6*U*s); g.fill(); }
          else if(L.box==='outline'){ g.strokeStyle=P.primary; g.lineWidth=.4*U*s; rr(g,x,y,w,h,1.4*U*s); g.stroke(); g.fillStyle=hexA(P.primary,.05); g.fill(); }
          else if(L.box==='glass'){ g.fillStyle='rgba(255,255,255,.07)'; rr(g,x,y,w,h,1.6*U*s); g.fill(); g.strokeStyle='rgba(255,255,255,.22)'; g.lineWidth=.2*U*s; g.stroke(); }
          else { g.fillStyle='#fff'; rr(g,x,y,w,h,2*U*s); g.fill(); } });
        let yy=y+pad; const ix=x+pad;
        tL.forEach((l,i)=>{ const by=yy+(i+.85)*fB_*1.25; UN('box.title'+i); elem('text',ix,by-fB_,iw,fB_*1.3,()=>{ g.font=fnt(900,fB_); g.textBaseline='alphabetic'; rtDraw(g,l,ix,by,iw,al,C.title,C.hl); },{p:l.p}); }); if(tL.length)yy+=tL.length*fB_*1.25+1.6*U*s;
        b.rows.forEach((r,i)=>{ const ls=rws[i], rh=Math.max(fR*1.6,ls.length*fR*1.35), midY=yy+rh/2; g.font=fnt(700,fR); const rowW=lab+1.6*U*s+Math.max(...ls.map(l=>rtW(g,l))); const rx=al==='center'?ix+(iw-rowW)/2:ix;
          const ph=fR*1.45; MG();
          SH('box.pill'+i,'row',rx,midY-ph/2,lab,ph,(X,Y,Wd,Hd)=>{ g.fillStyle=L.box==='glass'?'rgba(255,255,255,.14)':'rgba(0,0,0,.08)'; rr(g,X,Y,Wd,Hd,Math.min(Wd,Hd)/2); g.fill(); });
          TX('box.label'+i,'row',rx,midY-ph/2,lab,ph,()=>{ g.textBaseline='middle'; g.font=fnt(800,fR*.92); g.fillStyle=L.box==='glass'?'#fff':P.dark; g.textAlign='center'; g.fillText(r.label,rx+lab/2,midY+fR*.03); g.textAlign='left'; });
          const tx0=rx+lab+1.6*U*s; ls.forEach((l,k)=>{ const ly=midY-(ls.length-1)*fR*.675+k*fR*1.35+fR*.03; TX('box.text'+i+'_'+k,'row',tx0,ly-fR*.75,Math.max(4,rowW-lab-1.6*U*s),fR*1.5,()=>{ g.textBaseline='middle'; g.font=fnt(700,fR); rtDraw(g,l,tx0,ly,iw,'left',C.fg,C.hl); }); }); MGend();
          yy+=rh+1.1*U*s; });
        lns.forEach((l,i)=>{ const by=yy+(i+.8)*fR*1.45; UN('box.line'+i); elem('text',ix,by-fR,iw,fR*1.4,()=>{ g.font=fnt(600,fR); g.textBaseline='alphabetic'; rtDraw(g,l,ix,by,iw,al,C.fg,C.hl); },{p:l.p}); }); yy+=lns.length*fR*1.45;
        if(nts.length){ yy+=1*U*s; nts.forEach((l,i)=>{ const by=yy+(i+.8)*fN*1.45; UN('box.note'+i); elem('note',ix,by-fN,iw,fN*1.4,()=>{ g.font=fnt(500,fN); g.textBaseline='alphabetic'; rtDraw(g,l,ix,by,iw,'left',C.fg2,C.hl); },{p:l.p}); }); }
      }}; }
    /* steps A -> B */
    if(sp.steps&&sp.steps.length>1){ const n=sp.steps.length, fS=3.4*U*s, aw=7*U*s, bw=Math.min(28*U*s,(colW-(n-1)*aw)/n), bh=fS*3.8, h=bh;
      secs.steps={h,draw:(x,y,w)=>{ const tot=n*bw+(n-1)*aw; let xx=x+(w-tot)/2;
        sp.steps.forEach((st_,i)=>{ const bx=xx, icK=ptGuessIcon(st_)==='cross'?['stetho','heart','calendar','smile'][i%4]:ptGuessIcon(st_);
          MG(); SH('steps.box'+i,'item',bx,y,bw,bh,(X,Y,Wd,Hd)=>{ g.save(); g.shadowColor='rgba(0,0,0,.25)'; g.shadowBlur=1.5*U; g.shadowOffsetY=.4*U; rr(g,X,Y,Wd,Hd,1.4*U*s); g.fillStyle=i===n-1?P.acl:lerpC(P.acl,'#ffffff',.18); g.fill(); g.restore(); });
          const is=fS*1.25; TX('steps.icon'+i,'item',bx+bw/2-is/2,y+bh*.14,is,is,()=>drawIcon(g,ICON[icK].d,bx+bw/2-is/2,y+bh*.14,is,'#fff',2));
          TX('steps.text'+i,'item',bx,y+bh*.45,bw,bh*.5,()=>{ g.font=fnt(900,fS); g.textBaseline='alphabetic'; g.fillStyle='#fff'; g.textAlign='center'; g.fillText(st_,bx+bw/2,y+bh*.82); g.textAlign='left'; }); MGend();
          xx+=bw; if(i<n-1){ const ax=xx, ay=y+bh/2; UN('steps.arrow'+i); elem('item',ax,ay-aw*.4,aw,aw*.8,()=>{ g.strokeStyle='#9CA3AF'; g.lineWidth=1.3*U*s; g.lineCap='round'; g.lineJoin='round'; g.beginPath(); g.moveTo(ax+aw*.2,ay); g.lineTo(ax+aw*.8,ay); g.moveTo(ax+aw*.55,ay-aw*.25); g.lineTo(ax+aw*.8,ay); g.lineTo(ax+aw*.55,ay+aw*.25); g.stroke(); }); xx+=aw; } });
      }}; }
    /* feature icon grid (white panel) */
    if(sp.features&&sp.features.length){ const fs=sp.features, n=fs.length, cols=n<=3?n:(n===4?2:3), rowsN=Math.ceil(n/cols), pad=3*U*s, cw=(colW-2*pad)/cols, dd=Math.min(cw*.5,(land?11:14)*U*s); let fF=2.9*U*s;
      const wrapC=()=>fs.map(f=>{ g.font=fnt(700,fF); return rtLines(g,f.text,cw*.92,false); }); let cells=wrapC(); for(let k=0;k<6&&cells.some(l=>l.length>3);k++){ fF*=.95; cells=wrapC(); } cells=cells.map(l=>l.slice(0,4));
      const rowH=[]; for(let r=0;r<rowsN;r++){ rowH.push(dd+1.6*U*s+Math.max(...cells.slice(r*cols,r*cols+cols).map(l=>l.length))*fF*1.4); }
      const h=pad*2+rowH.reduce((a,b)=>a+b,0)+(rowsN-1)*2.4*U*s;
      secs.features={h,draw:(x,y,w)=>{
        SH('features.frame','frame',x,y,w,h,(X,Y,Wd,Hd)=>{ g.fillStyle='#fff'; rr(g,X,Y,Wd,Hd,2.4*U*s); g.fill(); g.strokeStyle=hexA(P.primary,.45); g.lineWidth=.2*U*s; g.stroke(); });
        let yy=y+pad;
        for(let r=0;r<rowsN;r++){ const items=fs.slice(r*cols,r*cols+cols), off=(cols-items.length)*cw/2;
          items.forEach((f,j)=>{ const i=r*cols+j, cx=x+pad+off+cw*j+cw/2, ls=cells[i];
            MG(); TX('features.icon'+i,'item',cx-dd/2,yy,dd,dd,()=>{ const gr=g.createLinearGradient(cx-dd/2,yy,cx+dd/2,yy+dd); gr.addColorStop(0,P.light); gr.addColorStop(1,P.primary); g.fillStyle=gr; g.beginPath(); g.arc(cx,yy+dd/2,dd/2,0,7); g.fill();
              const ik=f.icon&&ICON[f.icon]?f.icon:ptGuessIcon(f.text); drawIcon(g,ICON[ik].d,cx-dd*.3,yy+dd*.2,dd*.6,'#fff',1.6); });
            ls.forEach((l,k)=>{ const by=yy+dd+1.6*U*s+(k+.8)*fF*1.4; TX('features.text'+i+'_'+k,'item',cx-cw/2,by-fF*1.0,cw,fF*1.4,()=>{ g.font=fnt(700,fF); g.textBaseline='alphabetic'; rtDraw(g,l,cx-cw/2,by,cw,'center','#1F2937',P.primary); }); }); MGend(); });
          yy+=rowH[r]+2.4*U*s; }
      }}; }
    /* table */
    if(sp.table&&sp.table.rows.length){ const t=sp.table, fT=3.1*U*s, fH=3.4*U*s, rowH=fT*2.1;
      const h=(t.title?fH*1.6+1.2*U*s:0)+rowH*t.rows.length+.4*U*s;
      secs.table={h,draw:(x,y,w)=>{ const C=L.c.table; let yy=y;
        if(t.title){ const ty=yy; UN('table.title'); elem('text',x,ty,w,fH*1.6,()=>{ g.textBaseline='middle'; g.font=fnt(900,fH); rtDraw(g,rtParse('| '+t.title+' |'),x,ty+fH*.8,w,'left',C.fg,C.hl); }); yy+=fH*1.6+1.2*U*s; }
        const y0=yy; elem('line',x,y0-.3*U,w,.6*U,()=>{ g.strokeStyle=C.line; g.lineWidth=.22*U*s; g.beginPath(); g.moveTo(x,y0); g.lineTo(x+w,y0); g.stroke(); });
        t.rows.forEach((r,i)=>{ const ry=yy, my=yy+rowH/2;
          let f=fT; g.font=fnt(700,f); const rw_=g.measureText(r[0]).width+g.measureText(r[1]).width; if(rw_>w*.94)f=fT*w*.94/rw_;
          g.font=fnt(800,f); const lW=rtW(g,rtParse(r[0])); g.font=fnt(700,f); const rW=rtW(g,rtParse(r[1])); MG();
          TX('table.left'+i,'row',x+1.2*U*s,ry,lW,rowH,()=>{ g.textBaseline='middle'; g.font=fnt(800,f); rtDraw(g,rtParse(r[0]),x+1.2*U*s,my,w,'left',C.fg,C.hl); });
          TX('table.right'+i,'row',x+w-1.2*U*s-rW,ry,rW,rowH,()=>{ g.textBaseline='middle'; g.font=fnt(700,f); rtDraw(g,rtParse(r[1]),x,my,w-1.2*U*s,'right',C.fg,C.hl); });
          curUnit=null; elem('row',x,ry+rowH-.3*U,w,.6*U,()=>{ g.strokeStyle=C.line; g.lineWidth=.22*U*s; g.setLineDash(i<t.rows.length-1?[.8*U*s,.6*U*s]:[]); g.beginPath(); g.moveTo(x,ry+rowH); g.lineTo(x+w,ry+rowH); g.stroke(); g.setLineDash([]); }); MGend();
          yy+=rowH; });
      }}; }
    /* notes */
    if(sp.notes.length){ const fN=2.6*U*s; g.font=fnt(500,fN); const nl=sp.notes.map((n,j)=>rtLines(g,ptBul(n),colW,false).map(x=>(x.p=j,x))).flat(); const h=nl.length*fN*1.5;
      secs.notes={h,draw:(x,y,w)=>{ const C=L.c.body, col=C.fg2==='rgba(255,255,255,.85)'?'rgba(255,255,255,.85)':(arch==='info'?P.dark:C.fg2);
        nl.forEach((l,i)=>{ const by=y+(i+.8)*fN*1.5; UN('notes.line'+i); elem('note',x,by-fN,w,fN*1.45,()=>{ g.font=fnt(500,fN); g.textBaseline='alphabetic'; rtDraw(g,l,x,by,w,L.align==='center'?'center':'left',col,C.hl); },{p:l.p}); }); }}; }
    /* live band */
    if(sp.live&&(sp.live.title||sp.live.text)){ const lv=sp.live, pad=2.4*U*s, fB=3.2*U*s, fT2=3.6*U*s, fX=2.7*U*s; g.font=fnt(500,fX); const xl=lv.text?rtLines(g,lv.text,colW-2*pad,false):[];
      const h=pad*2+fT2*1.5+xl.length*fX*1.45;
      secs.live={h,draw:(x,y,w)=>{
        SH('live.frame','frame',x,y,w,h,(X,Y,Wd,Hd)=>{ g.fillStyle='rgba(17,17,17,.88)'; rr(g,X,Y,Wd,Hd,1.6*U*s); g.fill(); });
        g.font=fnt(900,fB); const bw=g.measureText('LIVE').width+3*U*s; g.font=fnt(900,fT2); const tw=g.measureText(lv.title||'').width; const tot=bw+1.6*U*s+tw, sx=x+(w-tot)/2, cy=y+pad+fT2*.75;
        UN('live.badge'); elem('item',sx,cy-fB*.9,bw,fB*1.8,()=>{ g.fillStyle='#E11D2E'; g.save(); g.translate(sx+bw/2,cy); g.rotate(-.06); rr(g,-bw/2,-fB*.8,bw,fB*1.6,.5*U*s); g.fill(); g.font=fnt(900,fB); g.fillStyle='#fff'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('LIVE',0,fB*.05); g.restore(); });
        if(lv.title){ UN('live.title'); } if(lv.title) elem('text',sx+bw+1.6*U*s,cy-fT2*.8,tw,fT2*1.6,()=>{ g.font=fnt(900,fT2); g.textBaseline='middle'; g.fillStyle=P.accent; g.fillText(lv.title,sx+bw+1.6*U*s,cy); });
        xl.forEach((l,i)=>{ const by=y+pad+fT2*1.5+(i+.8)*fX*1.45; UN('live.text'+i); elem('text',x+pad,by-fX,w-2*pad,fX*1.4,()=>{ g.font=fnt(500,fX); g.textBaseline='alphabetic'; rtDraw(g,l,x+pad,by,w-2*pad,'center','#fff',P.accent); }); });
      }}; }
    /* footer */
    { const fF=2.5*U*s, qs=qr?(land?11.5:13)*U*s:0, lines=sp.footer; g.font=fnt(600,fF); const fl=lines.map((l,j)=>rtLines(g,l,W-2*M-(qs?qs+3*U*s:0),false).map(x=>(x.p=j,x))).flat();
      const logoH=(L.footer==='logo'&&logoFoot)?6*U*s:0; const h=Math.max(qs+(qr?fF*1.8:0), fl.length*fF*1.55)+(L.footer==='band'?4.4*U*s:L.footer==='logo'?logoH+(fl.length?4.2*U*s:0)+1.5*U*s:3*U*s);
      if(fl.length||qr||logoFoot){ const hh=Math.max(h,L.footer==='band'?(fl.length||qr?6:8)*U*s:0); secs.footer={band:true,h:hh,draw:(x,y,w)=>{ const C=L.c.foot; MG(); elem('footer',0,y,W,Math.max(hh,H-y),()=>{
        if(L.footer==='band'){ g.fillStyle=L.footerDark?lerpC(P.dark,'#000000',.4):'#6B6B6B'; g.fillRect(0,y,W,H-y); }
        if(L.footer==='line'){ g.strokeStyle=arch==='modern'?'rgba(255,255,255,.2)':'rgba(0,0,0,.15)'; g.lineWidth=.2*U*s; g.beginPath(); g.moveTo(M,y+.6*U*s); g.lineTo(W-M,y+.6*U*s); g.stroke(); }
        });
        const bandH=L.footer==='band'?H-y:hh, txtH=fl.length*fF*1.55; let yy=y+(L.footer==='band'?Math.max(2.2*U*s,(bandH-txtH)/2):L.footer==='line'?2*U*s:0); g.textBaseline='alphabetic';
        const logoAtBottom=L.footer==='logo'&&logoFoot&&logo&&logo.naturalWidth;
        fl.forEach((l,i)=>{ const by=yy+(i+.8)*fF*1.55, fw=W-2*M-(qs?qs+3*U*s:0); g.font=fnt(600,fF); const lw_=rtW(g,l), lx_=L.footer==='logo'?M+(fw-lw_)/2:M; TX('footer.line'+i,'footer',lx_,by-fF*1.05,lw_,fF*1.5,()=>{ g.font=fnt(600,fF); g.textBaseline='alphabetic'; rtDraw(g,l,M,by,fw,L.footer==='logo'?'center':'left',C.fg,C.hl); },{p:l.p}); });
        if(logoAtBottom){ const im=wl||logo, lh=logoH, lw=lh*im.naturalWidth/im.naturalHeight, lx=W/2-lw/2, ly=yy+fl.length*fF*1.55+(fl.length?4.2*U*s:0); TX('footer.logo','footer',lx-lh*.5,ly,lw+lh,lh*1.2,()=>{ if(!wl){ g.fillStyle='#fff'; rr(g,lx-lh*.5,ly,lw+lh,lh+lh*.2,lh*.6); g.fill(); } g.drawImage(im,lx,ly+lh*.1,lw,lh); }); }
        if(L.footer==='band'&&logoFoot&&logo&&logo.naturalWidth){ const im=wl||logo, lh=4.4*U*s, lw=lh*im.naturalWidth/im.naturalHeight, bandH=H-y; const lx=fl.length?W-M-(qs?qs+3*U*s:0)-lw-lh*.5:W/2-lw/2, ly=y+(bandH-lh*1.2)/2; TX('footer.logo','footer',lx-lh*.5,ly,lw+lh,lh*1.2,()=>{ if(!wl){ g.fillStyle='#fff'; rr(g,lx-lh*.5,ly,lw+lh,lh*1.2,lh*.6); g.fill(); } g.drawImage(im,lx,ly+lh*.1,lw,lh); }); }
        if(L.footer==='line'&&logoFoot&&logo&&logo.naturalWidth&&!qr){ const im=(arch==='modern'&&wl)?wl:logo, lh=3.6*U*s, lw=lh*im.naturalWidth/im.naturalHeight; TX('footer.logo','footer',W-M-lw-lh*.4,yy-lh*.2,lw+lh*.8,lh*1.4,()=>{ if(arch==='modern'&&!wl){g.fillStyle='#fff';rr(g,W-M-lw-lh*.4,yy-lh*.2,lw+lh*.8,lh*1.4,lh*.7);g.fill();} g.drawImage(im,W-M-lw,yy,lw,lh); }); }
        if(qr){ const qx=W-M-qs, qy=L.footer==='band'?y+Math.max(1.6*U*s,(H-y-qs-fF*1.6)/2):y+(L.footer==='logo'?0:2*U*s); TX('footer.qr','footer',qx,qy,qs,qs+fF*1.7,()=>{ ptDrawQR(g,qr,qx,qy,qs); g.font=fnt(800,fF*.9); g.textBaseline='alphabetic'; g.fillStyle=L.footer==='band'||arch==='modern'||arch==='bold'||arch==='info'?'#fff':P.dark; g.textAlign='center'; g.fillText(sp.qr.label||'QR',qx+qs/2,qy+qs+fF*1.3); g.textAlign='left'; }); }
        MGend(); }}; } }
    return secs;
  };
  /* fit scale */
  const order=['hero','photo','callout','info','box','steps','features','table','notes','live'];
  let colsPlan=land?[['hero','photo','callout'],['info','box','steps','features','table','notes','live']]:[order];
  let s=1; const gapU=3*U;
  const measure=(s)=>{ const colW=land?(W-2*M-5*U)/2:W-2*M; const S=mk(s,colW); const top=(S.header?S.header.h:0)+(land?4*U:M*.9), bot=(S.footer?S.footer.h:0)+M*.8; const avail=H-top-bot;
    const colH=colsPlan.map(col=>{const list=col.filter(k=>S[k]); return list.reduce((a,k)=>a+S[k].h,0)+gapU*s*Math.max(0,list.length-1);}); return {S,avail,need:Math.max(...colH,1),colW,top,bot,colH}; };
  let R=measure(1);
  if(land&&R.S.callout&&R.S.hero){ const alt=[['hero','photo'],['callout','info','box','steps','features','table','notes','live']], keep=colsPlan; colsPlan=alt; const R2=measure(1); const bal=r=>Math.abs(r.colH[0]-r.colH[1])/Math.max(...r.colH); if(R2.need<R.need*.97||(R2.need<=R.need*1.1&&bal(R2)<bal(R)-.2)) R=R2; else { colsPlan=keep; } }
  for(let i=0;i<10;i++){ const r=R.avail/R.need; if(Math.abs(r-1)<.015)break; s=Math.max(.2,Math.min(1.6,s*Math.pow(r,.85))); R=measure(s); }
  for(let i=0;i<30&&R.need>R.avail&&s>.15;i++){ s*=.95; R=measure(s); }
  /* landscape: grow the hero to fill its column */
  if(land&&R.S.hero){ const n0=R.S.hero.nT, h0=R.S.hero.h, oth=R.colH[0]-h0, budget=Math.min(R.avail*.66, R.avail-oth)-(R.S.callout?0:0);
    let best=R, z=1; for(let k=1;k<=16;k++){ heroZ=1+k*.05; const r2=measure(s); const hh=r2.S.hero; if(hh.h>budget||hh.h>R.avail*.66&&!R.S.callout||r2.colH[0]>r2.avail||hh.nT>Math.max(n0,2)) break; best=r2; z=heroZ; }
    heroZ=z; R=best; }
  const S=R.S;
  /* place sections */
  const pos={}; let y=0;
  if(S.header){ pos.header=y; y+=S.header.h; }
  const topY=R.top, botY=H-R.bot, avail=botY-topY;
  const colX=[M,land?M+R.colW+5*U:M];
  colsPlan.forEach((col,ci)=>{ const list=col.filter(k=>S[k]); const used=R.colH[ci]; const extra=Math.max(0,avail-used); const g_=list.length>1?Math.min(extra/(list.length+1),6*U):0; let yy=topY+(extra-g_*Math.max(0,list.length-1))/2;
    list.forEach(k=>{ pos[k]=yy; yy+=S[k].h+gapU*s+g_; }); });
  const occ=[]; if(S.header){ const hh=S.header.h; occ.push([0,0,W*.42,hh+1*U],[W*.6,0,W*.4,hh+1*U]); } colsPlan.forEach((col,ci)=>col.forEach(k=>{ if(S[k]) occ.push([colX[ci],pos[k],R.colW,S[k].h]); })); if(S.footer){ const fy=H-S.footer.h-(L.footer==='band'?0:M*.5); occ.push([0,fy,W,H-fy]); }
  const hitR=(x,y,w,h)=>occ.some(([a,b,c,d])=>x<a+c&&x+w>a&&y<b+d&&y+h>b);
  /* background */
  const BG=edits._bg||{}; const deco=BG.deco!==false;
  g.save();
  const vSeed=variant%3;
  if(arch==='info'){ g.fillStyle=BG.base||P.light; g.fillRect(0,0,W,H); if(deco){ g.fillStyle='rgba(255,255,255,.12)'; const sw=W/14; for(let i=0;i<14;i+=2)g.fillRect(i*sw,0,sw,H); }
    g.fillStyle='rgba(255,255,255,.85)'; const pl=(x,y,s_)=>{g.fillRect(x-s_/2,y-s_*.17,s_,s_*.34);g.fillRect(x-s_*.17,y-s_/2,s_*.34,s_);};
    let cnt=0; [[.1,.06,7],[.88,.1,4],[.06,.4,4],[.93,.36,6],[.04,.2,5],[.96,.55,5],[.5,.04,4],[.03,.62,4],[.97,.2,4]].forEach(([a,b,s_],i)=>{ if(!deco||cnt>=3||(i+vSeed)%4===3&&i<4)return; const r_=s_*U*.5+1.5*U; if(hitR(W*a-r_,H*b-r_,2*r_,2*r_))return; pl(W*a,H*b,s_*U); cnt++; }); }
  else if(arch==='event'){ g.fillStyle=BG.base||'#fff'; g.fillRect(0,0,W,H); }
  else if(arch==='notice'){ g.fillStyle=BG.base||P.paper; g.fillRect(0,0,W,H); g.fillStyle=hexA(P.primary,.06); if(!deco){} else if(vSeed!==1){g.beginPath();g.arc(W*1.02,H*.15,W*.32,0,7);g.fill();} else {g.fillRect(0,0,W*.035,H);} }
  else if(arch==='modern'){ const gr=g.createLinearGradient(0,0,W,H); gr.addColorStop(0,BG.base||P.dark); gr.addColorStop(1,'#000'); g.fillStyle=gr; g.fillRect(0,0,W,H); if(deco){ blob(g,W*.9,H*.1,Math.max(W,H)*.45,hexA(P.primary==='#1F2937'?'#38BDF8':P.primary,.35)); blob(g,W*.05,H*.95,Math.max(W,H)*.35,hexA(P.accent,.12)); g.strokeStyle='rgba(255,255,255,.07)'; g.lineWidth=.12*U; if(vSeed===0){for(let i=1;i<4;i++){g.beginPath();g.arc(W*.92,H*.08,W*.18*i,0,7);g.stroke();}} } }
  else { g.fillStyle=BG.base||P.primary; g.fillRect(0,0,W,H); g.fillStyle='rgba(255,255,255,.10)'; [[.9,.08,.3],[.05,.55,.22],[.85,.85,.26]].forEach(([a,b,r],i)=>{ if(deco&&i!==vSeed){g.beginPath();g.arc(W*a,H*b,Math.max(W,H)*r,0,7);g.fill();} }); }
  g.restore();
  let panel=null;
  if(arch==='info'){ const start0=S.box?pos.box+S.box.h*.55:S.table?pos.table-3*U*s:H; if(start0<H){ const start=BG.split!=null?BG.split:start0; g.fillStyle=BG.panel||P.dark; if(land&&S.hero&&colsPlan[0].includes('hero')){ const x1=colX[1]-2.5*U; g.fillRect(x1,start,W-x1,H-start); panel={dir:'h',x:x1,y:start,w:W-x1,h:H-start,min:H*.15,max:H*.95}; } else { g.fillRect(0,start,W,H-start); panel={dir:'h',x:0,y:start,w:W,h:H-start,min:H*.15,max:H*.95}; } } }
  if(arch==='event'&&S.hero&&land){ const top=(S.header?S.header.h:0), pw0=M+R.colW+2.5*U, pw=BG.split!=null?BG.split:pw0; g.fillStyle=BG.panel||P.primary; g.fillRect(0,top,pw,H-top-(S.footer?S.footer.h:0)); panel={dir:'v',x:0,y:top,w:pw,h:H-top-(S.footer?S.footer.h:0),min:W*.2,max:colX[1]-1*U}; }
  if(arch==='event'&&L.hero==='band'&&!land&&S.hero) panel={dir:null,x:0,y:pos.hero,w:W,h:S.hero.h};
  const bgC=document.createElement('canvas'); bgC.width=W; bgC.height=H; bgC.getContext('2d').drawImage(c,0,0);
  const deferred=[]; let spriteOut=null; const secOut=[]; const runSec=(k,fn,editable,lay)=>{ const e0=elems.length, ed=editable&&edits[k]; curSec=k;
    if(ed){ curT={ax:lay.x+lay.w/2,ay:lay.y+lay.h/2,sc:ed.sc||1,dx:ed.dx||0,dy:ed.dy||0}; const t=curT; g.save(); g.setTransform(t.sc,0,0,t.sc,t.ax+t.dx-t.ax*t.sc,t.ay+t.dy-t.ay*t.sc); }
    const hide=false, mainG=g;
    try{ fn(); } finally { if(hide){ g.restore(); g=mainG; } if(ed){ g.restore(); } curT=null; curSec=null; }
    const es=elems.slice(e0); if(!es.length)return; let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; es.forEach(e=>{ x0=Math.min(x0,e.x); y0=Math.min(y0,e.y); x1=Math.max(x1,e.x+e.w); y1=Math.max(y1,e.y+e.h); });
    if(k!=='footer'&&k!=='header'){ // tight box from pixels (1/4 scale)
      const q=4, cw_=Math.max(1,Math.ceil((x1-x0)/q)), ch_=Math.max(1,Math.ceil((y1-y0)/q)), tc=document.createElement('canvas'); tc.width=cw_; tc.height=ch_; const tg=tc.getContext('2d');
      es.forEach(e=>tg.drawImage(e.c,(e.x-x0)/q,(e.y-y0)/q,e.w/q,e.h/q)); const d=tg.getImageData(0,0,cw_,ch_).data; let a0=1e9,b0=1e9,a1=-1,b1=-1;
      for(let yy=0;yy<ch_;yy++)for(let xx=0;xx<cw_;xx++) if(d[(yy*cw_+xx)*4+3]>24){ if(xx<a0)a0=xx; if(xx>a1)a1=xx; if(yy<b0)b0=yy; if(yy>b1)b1=yy; }
      if(a1>=0){ const nx0=x0+a0*q, ny0=y0+b0*q; x1=x0+(a1+1)*q; y1=y0+(b1+1)*q; x0=nx0; y0=ny0; } }
    else { const pd=4*U; x0=Math.max(0,x0+pd); y0=y0+pd; x1=Math.min(W,x1-pd); y1=Math.min(H,y1-pd); }
    secOut.push({k,x:x0,y:y0,w:x1-x0,h:y1-y0,editable,edited:!!ed}); secAnchor[k]={ax:lay.x+lay.w/2,ay:lay.y+lay.h/2}; };
  const secAnchor={};
  const jobs=[]; if(S.header) jobs.push({k:'header',fn:()=>S.header.draw(0,pos.header,W),ed:false,lay:{x:0,y:pos.header,w:W,h:S.header.h}});
  colsPlan.forEach((col,ci)=>col.forEach(k=>{ if(!S[k])return; jobs.push({k,fn:()=>S[k].draw(colX[ci],pos[k],R.colW),ed:true,lay:{x:colX[ci],y:pos[k],w:R.colW,h:S[k].h}}); }));
  if(S.footer){ pos.footer=H-S.footer.h-(L.footer==='band'?0:M*.5); }
  { const ZO=edits._zo||{}; const nj=[]; jobs.forEach(j=>{ nj.push(j); }); // deferred photo jobs are produced while drawing info; run in two passes
    let secRank={}; const run=list=>list.forEach(j=>runSec(j.k,j.fn,j.ed,j.lay));
    run(jobs); deferred.forEach(d=>runSec(d.k,d.fn,true,d.lay)); if(S.footer) runSec('footer',()=>S.footer.draw(0,pos.footer,W),false,{x:0,y:pos.footer,w:W,h:S.footer.h}); }
  /* layer order + final composite */
  const ZO=edits._zo||{}, natSec=[]; elems.forEach(e=>{ if(e.sec&&!natSec.includes(e.sec)) natSec.push(e.sec); });
  const rootList=ZO._root?[...ZO._root.filter(k=>natSec.includes(k)),...natSec.filter(k=>!ZO._root.includes(k))]:natSec;
  const zRoot=rootList.slice(); const zSec={};
  natSec.forEach(sk=>{ const nat=[]; elems.forEach(e=>{ if(e.sec===sk&&e.unit&&!nat.includes(e.unit)) nat.push(e.unit); }); const st=ZO[sk]; zSec[sk]=st?[...st.filter(u=>nat.includes(u)),...nat.filter(u=>!st.includes(u))]:nat; });
  const rk=e=>{ const a=zRoot.indexOf(e.sec), b=e.unit?zSec[e.sec].indexOf(e.unit):-1; return [a,b,e.nat]; };
  elems.sort((x,y)=>{ const A=rk(x),B=rk(y); return A[0]-B[0]||A[1]-B[1]||A[2]-B[2]; });
  { const cg=c.getContext('2d'); cg.save(); cg.setTransform(1,0,0,1,0,0); elems.forEach(e=>{ if(!e.hid) cg.drawImage(e.c,e.x,e.y); }); cg.restore();
    if(elems.some(e=>e.hid)){ const sg=getSpriteG(); elems.forEach(e=>{ if(e.hid) sg.drawImage(e.c,e.x,e.y); }); } }
  /* chapters (portrait): split the body sections into thirds */
  let chapters=[[0,1]];
  if(!land){ const body=order.filter(k=>k!=='hero'&&S[k]); const cand=[]; if(body.length){ cand.push(pos[body[0]]-gapU*s*.5); if(body.length>2)cand.push(pos[body[Math.ceil(body.length/2)]]-gapU*s*.5); else if(S.footer)cand.push(pos.footer-1*U); }
    const ok=[]; let prev=0; cand.map(v=>v/H).sort((a,b)=>a-b).forEach(cv=>{ if(cv-prev>.12&&1-cv>.1){ok.push(cv);prev=cv;} }); const b=[0,...ok,1]; chapters=b.slice(0,-1).map((v,i)=>[v,b[i+1]]); }
  /* element timing */
  const STEP={header:.35,band:.22,item:.2,kicker:.35,title:.42,text:.3,row:.28,frame:.32,note:.16,photo:.3,footer:.35,line:.08};
  let tt=.45, pmg=null, pt=0; [...elems].sort((a,b)=>a.nat-b.nat).forEach(e=>{ if(e.mg!=null&&e.mg===pmg){ e.t=pt; return; } e.t=+tt.toFixed(3); pt=e.t; pmg=e.mg; tt+=STEP[e.kind]||.25; });
  c.naturalWidth=W; c.naturalHeight=H; bgC.naturalWidth=W; bgC.naturalHeight=H;
  /* units (fine-grained selection) */
  const units=[]; { const groups={}; elems.forEach(e=>{ if(!e.unit)return; (groups[e.unit]=groups[e.unit]||{sec:e.sec,es:[]}).es.push(e); });
    const frames={}; elems.forEach(e=>{ if(e.kind==='frame'&&e.sec){ const pd=4*U, r={x:e.x+pd,y:e.y+pd,w:e.w-2*pd,h:e.h-2*pd}; const f=frames[e.sec]; frames[e.sec]=f?{x:Math.min(f.x,r.x),y:Math.min(f.y,r.y),w:Math.max(f.x+f.w,r.x+r.w)-Math.min(f.x,r.x),h:Math.max(f.y+f.h,r.y+r.h)-Math.min(f.y,r.y)}:r; } });
    Object.entries(groups).forEach(([u,gr])=>{ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; gr.es.forEach(e=>{ x0=Math.min(x0,e.x); y0=Math.min(y0,e.y); x1=Math.max(x1,e.x+e.w); y1=Math.max(y1,e.y+e.h); });
      const q=3, cw_=Math.max(1,Math.ceil((x1-x0)/q)), ch_=Math.max(1,Math.ceil((y1-y0)/q)), tc=document.createElement('canvas'); tc.width=cw_; tc.height=ch_; const tg=tc.getContext('2d');
      gr.es.forEach(e=>tg.drawImage(e.c,(e.x-x0)/q,(e.y-y0)/q,e.w/q,e.h/q)); const dd=tg.getImageData(0,0,cw_,ch_).data; let a0=1e9,b0=1e9,a1=-1,b1=-1;
      for(let yy=0;yy<ch_;yy++)for(let xx=0;xx<cw_;xx++) if(dd[(yy*cw_+xx)*4+3]>24){ if(xx<a0)a0=xx; if(xx>a1)a1=xx; if(yy<b0)b0=yy; if(yy>b1)b1=yy; }
      const shp=gr.es.find(e=>e.geom); if(a1<0&&!shp)return; const r=shp?{u,sec:gr.sec,x:shp.geom.x,y:shp.geom.y,w:shp.geom.w,h:shp.geom.h,shape:true,edited:!!edits[u]}:{u,sec:gr.sec,x:x0+a0*q,y:y0+b0*q,w:(a1-a0+1)*q,h:(b1-b0+1)*q,edited:!!edits[u],anchor:unitAnchor[u],p:gr.es[0].p};
      const f=frames[gr.sec]; r.out=!!(f&&(r.x<f.x-3||r.y<f.y-3||r.x+r.w>f.x+f.w+3||r.y+r.h>f.y+f.h+3)); units.push(r); }); }
  const bgInfo={baseDark:arch==='modern'||arch==='bold',panel,panelDark:true,hasDeco:arch!=='event'};
  return {canvas:c,chapters,design:d,scale:s,elems,bg:bgC,secs:secOut,M,W,H,sprite:spriteOut||(spriteG&&spriteG.canvas),anchors:secAnchor,units,bgInfo,palette:P,zRoot,zSec};
}

/* ---- element motion renderer (video stage) ---- */
function ptAnimEl(g,e,d,fam){
  const U=e.U, cx=e.x+e.w/2, cy=e.y+e.h/2;
  if(e.kind==='title'){ const n=Math.max(3,Math.min(40,e.n||8)); if(d>=(n-1)*.045+.7){ g.drawImage(e.c,e.x,e.y); return; } }
  else if(d>=1.2){ g.drawImage(e.c,e.x,e.y); return; }
  g.save();
  switch(e.kind){
    case 'band':{ const p=eox(cl(d/.7)); g.beginPath(); g.rect(e.x,e.y,e.w*p,e.h); g.clip(); g.drawImage(e.c,e.x,e.y); break; }
    case 'line':{ const p=eox(cl(d/.6)); g.beginPath(); g.rect(e.x,e.y,e.w*p,e.h); g.clip(); g.drawImage(e.c,e.x,e.y); break; }
    case 'header':{ const p=eoc(cl(d/.6)); g.globalAlpha*=p; g.drawImage(e.c,e.x,e.y-(1-p)*e.h*.7); break; }
    case 'footer':{ const p=eoc(cl(d/.6)); g.globalAlpha*=p; g.drawImage(e.c,e.x,e.y+(1-p)*e.h*.4); break; }
    case 'frame':{ const p=cl(d/.55); g.globalAlpha*=eoc(p); const sc=.93+.07*eob(p); g.translate(cx,cy); g.scale(sc,sc); g.translate(-cx,-cy); g.drawImage(e.c,e.x,e.y); break; }
    case 'item': case 'photo':{ const p=cl(d/.6); g.globalAlpha*=Math.min(1,p*2.5); const sc=.25+.75*eob(p); g.translate(cx,cy); g.scale(sc,sc); g.translate(-cx,-cy); g.drawImage(e.c,e.x,e.y); break; }
    case 'title':{ const n=Math.max(3,Math.min(40,e.n||8)), a0=Math.max(e.x,(e.tx!=null?e.tx:e.x)-2*U), a1=Math.min(e.x+e.w,(e.tx!=null?e.tx+e.tw:e.x+e.w)+2*U), sw=(a1-a0)/n;
      for(let i=0;i<n;i++){ const di=d-i*.045; if(di<=0)continue; const p=cl(di/(fam==='sharp'?.4:.6)), sx=a0+i*sw, scx=sx+sw/2; g.save();
        if(fam==='pop'){ const sc=.3+.7*eob(p); g.globalAlpha*=Math.min(1,p*3); g.translate(scx,cy-(1-eob(p))*e.h*.35); g.scale(sc,sc); g.translate(-scx,-cy); }
        else if(fam==='sharp'){ const sc=1.7-.7*eoc(p); g.globalAlpha*=Math.min(1,p*2.2); g.translate(scx,cy); g.scale(sc,sc); g.translate(-scx,-cy); }
        else { const q=eoc(p); g.globalAlpha*=q; g.translate(0,(1-q)*e.h*.35); }
        g.drawImage(e.c,sx-e.x,0,sw+.5,e.h,sx,e.y,sw+.5,e.h); g.restore(); }
      break; }
    default:{
      if(fam==='sharp'){ const p=eox(cl(d/.55)); g.beginPath(); g.rect(e.x,e.y,e.w*p,e.h); g.clip(); g.drawImage(e.c,e.x,e.y); }
      else if(fam==='pop'){ const p=cl(d/.6); g.globalAlpha*=Math.min(1,p*2.5); g.drawImage(e.c,e.x-(1-eob(p))*8*U,e.y); }
      else { const p=eoc(cl(d/.7)); g.globalAlpha*=p; g.drawImage(e.c,e.x,e.y+(1-p)*3*U); } }
  }
  g.restore();
}
function drawPosterMotion(g,W,H,t,S,A,st,TL){
  const P=A.poster, pw=P.pw, ph=P.ph, isV=S.ratio==='916', cq=W/100, idle=S.status==='idle', els=P.elems;
  const tt=idle?TL.outT-.01:t;
  const fam=['bounce','pop','kinetic'].includes(st.motion)?'pop':['pulse','cut','wipe','slide','flicker'].includes(st.motion)?'sharp':'soft';
  const outA=(S.endFade!==false&&tt>=TL.outT)?1-cl((tt-TL.outT)/.8):1, bgA=eoc(cl(tt/.6));
  let k,ox,oy;
  g.fillStyle='#000'; g.fillRect(0,0,W,H);
  if(isV){
    k=W/pw; const PH=ph*k, fits=PH<=H, pad=fits?(H-PH)/2:0; let cam=0;
    if(!fits){ const maxS=PH-H, tg=e=>Math.min(maxS,Math.max(0,(e.y+e.h)*k-H*.72)); let c0=0; for(const e of els){ if(tt<e.t)break; const p=eio(cl((tt-e.t)/.8)); const target=Math.max(c0,tg(e)); c0=c0+(target-c0)*p; } cam=c0; }
    if(fits){ const comp=posterComp(P.static,W,H,H,true,0,PH); g.save(); g.globalAlpha=bgA*outA; const a=Math.ceil(pad)+1; g.drawImage(comp,0,0,W,a,0,0,W,a); const by=Math.floor(pad+PH)-1; if(H-by>0)g.drawImage(comp,0,by,W,H-by,0,by,W,H-by); g.restore(); }
    ox=0; oy=pad-cam;
  } else {
    const bc=posterBg(P.static,W,H); g.save(); g.globalAlpha=outA; g.drawImage(bc,0,0,W,H); g.fillStyle='rgba(6,12,24,.55)'; g.fillRect(0,0,W,H); g.restore();
    const native=Math.abs(pw/ph-W/H)<.03, m=native?0:W*.04, k0=Math.min((W-2*m)/pw,(H-2*m)/ph), zMax=native?1:Math.min(1.75,Math.max(1.1,(W*.78)/(pw*k0)));
    const first=els.length?els[0].t:0, zin=eio(cl((tt-first)/1.2)), zout=eio(cl((tt-(TL.outT-2.4))/1.6)), zf=zin*(1-zout), z=1+(zMax-1)*zf;
    const half=(H/2)/(k0*zMax), ft=e=>Math.min(ph-half,Math.max(half,e.y+e.h/2));
    let fy=els.length?ft(els[0]):ph/2, prev=fy; for(const e of els){ if(tt<e.t-.1)break; const p=eio(cl((tt-e.t+.1)/.9)); const target=ft(e); fy=prev+(target-prev)*p; prev=fy; }
    fy=ph/2+(fy-ph/2)*zf; k=k0*z; ox=W/2-pw/2*k; oy=H/2-fy*k;
    g.save(); g.globalAlpha=bgA*outA; g.shadowColor='rgba(0,0,0,.55)'; g.shadowBlur=3*cq; g.fillStyle='#fff'; g.fillRect(ox,oy,pw*k,ph*k); g.restore();
  }
  g.save(); g.translate(ox,oy); g.scale(k,k); g.globalAlpha=outA;
  g.save(); g.globalAlpha*=bgA; g.drawImage(P.bg,0,0); g.restore();
  for(const e of els){ const d=tt-e.t; if(d<=0)continue; ptAnimEl(g,e,d,fam); }
  g.restore();
}

async function ptClaude(raw,key,model){
  const prompt=`You are designing a Korean hospital notice poster (Barun Sesang Hospital, a spine and joint specialty hospital). Read the user's notice text and organize it for an automatic poster layout engine.
Return ONLY one JSON object (no markdown) with these keys. Keep every fact exactly as given; never invent dates, places, phone numbers or names. Write values in Korean.
{"header": {"left":"small label (department/clinic) or empty","center":"event/series name or empty"} or null,
 "kicker":"short line shown above the title, or empty",
 "title":"main headline; use ' / ' between two lines; wrap 1-2 key words in [square brackets] for highlight colour",
 "sub":"one supporting line under the title, may use [highlight]",
 "rows":[{"label":"2-6 char label such as 일시/장소/대상/강사/문의/접수","text":"value, may use [highlight]"}],
 "box":{"title":"boxed sub-section headline","rows":[{"label":"","text":""}],"lines":["plain lines"],"notes":["footnotes"]} or null,
 "table":{"title":"table title","rows":[["left","right"]]} or null,
 "notes":["footnotes without the leading *"],
 "footer":["bottom band lines such as 예약문의 / 접수 info"],
 "qr": {"url":"only if the user gave a URL","label":"short label"} or null,
 "callout": {"top":"small line above a big phone number","num":"the phone number","tail":"short trailing text"} or null (use for a hotline/phone number that should stand out),
 "steps": ["2-4 short step labels for a process flow"] or null,
 "features": [{"text":"short benefit, may use [highlight]","icon":"one of clock|bone|syringe|users|drop|heart|shield|star|award|run|spine|knee|stetho|pill|calendar or empty"}] or null (3-6 items),
 "live": {"title":"live stream name","text":"one line"} or null,
 for speaker career lines put them in the speaker row as "list":["..."],
 "group":"one of trust|campaign|urgent|modern|warm|event (mood)",
 "arch":"one of info|event|notice|modern|bold (info=table-heavy guide, event=lecture/event with speaker, notice=general notice, modern=sleek, bold=short campaign)"}
User text:
"""${raw}"""`;
  const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model,max_tokens:1500,messages:[{role:'user',content:prompt}]})});
  if(!r.ok){let m=r.status+'';try{const j=await r.json();m+=' '+(j.error&&j.error.message||'');}catch(e){} throw new Error(m);}
  const j=await r.json(); const txt=(j.content||[]).map(c=>c.text||'').join(''); const mm=txt.match(/\{[\s\S]*\}/); if(!mm)throw new Error('응답 형식 오류');
  const o=JSON.parse(mm[0]); const sp=ptEmptySpec();
  sp.header=o.header&&(o.header.left||o.header.center)?{left:o.header.left||'',center:o.header.center||''}:null; sp.kicker=o.kicker||''; sp.title=o.title||''; sp.sub=o.sub||'';
  sp.rows=(o.rows||[]).filter(r=>r&&r.text).map(r=>({label:r.label||'',text:r.text,list:Array.isArray(r.list)?r.list:undefined}));
  sp.callout=o.callout&&o.callout.num?{top:o.callout.top||'',num:o.callout.num,tail:o.callout.tail||''}:null; sp.steps=Array.isArray(o.steps)&&o.steps.length>1?o.steps:null; sp.features=Array.isArray(o.features)&&o.features.length?o.features.filter(f=>f&&f.text).map(f=>({text:f.text,icon:f.icon||null})):null; sp.live=o.live&&(o.live.title||o.live.text)?{title:o.live.title||'',text:o.live.text||''}:null;
  sp.box=o.box&&(o.box.title||(o.box.rows||[]).length||(o.box.lines||[]).length)?{title:o.box.title||'',rows:(o.box.rows||[]).filter(r=>r&&r.text).map(r=>({label:r.label||'',text:r.text})),lines:o.box.lines||[],notes:o.box.notes||[]}:null;
  sp.table=o.table&&(o.table.rows||[]).length?{title:o.table.title||'',rows:o.table.rows.map(r=>[String(r[0]||''),String(r[1]||'')])}:null;
  sp.notes=o.notes||[]; sp.footer=o.footer||[]; sp.qr=o.qr&&o.qr.url?{url:o.qr.url,label:o.qr.label||'QR'}:null;
  const design=(PT_PAL[o.group]&&PT_ARCH[o.arch])?o.group+'-'+o.arch:null;
  return {spec:sp,design};
}
/* spec <-> editor text helpers */
const ptRowsToText=rows=>rows.map(r=>`${r.label} | ${r.text}`).join('\n');
const ptTextToRows=t=>String(t||'').split(/\n/).map(l=>l.trim()).filter(Boolean).map(l=>{const p=l.split(/\s*[|｜]\s*/);return p.length>1?{label:p[0],text:p.slice(1).join(' ')}:{label:'',text:p[0]};});
function ptBoxToText(b){ if(!b)return ''; return [...b.rows.map(r=>`${r.label} | ${r.text}`),...b.lines,...b.notes.map(n=>'* '+n)].join('\n'); }
function ptTextToBox(title,t){ const rows=[],lines=[],notes=[]; String(t||'').split(/\n/).map(l=>l.trim()).filter(Boolean).forEach(l=>{ if(/^[*※]/.test(l))notes.push(l.replace(/^[*※]\s*/,'')); else if(/[|｜]/.test(l)){const p=l.split(/\s*[|｜]\s*/);rows.push({label:p[0],text:p.slice(1).join(' ')});} else lines.push(l); }); if(!title&&!rows.length&&!lines.length&&!notes.length)return null; return {title,rows,lines,notes}; }
const ptTableToText=t=>t?t.rows.map(r=>r.join(' | ')).join('\n'):'';
function ptTextToTable(title,t){ const rows=String(t||'').split(/\n/).map(l=>l.trim()).filter(Boolean).map(l=>{const p=l.split(/\s*[|｜]\s*/);return [p[0],p.slice(1).join(' ')];}); return rows.length?{title,rows}:null; }
