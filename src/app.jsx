const {useState,useEffect,useRef,useMemo,useLayoutEffect} = React;
const LOGO="data:image/png;base64,__LOGO__";
const LOGO_W="data:image/png;base64,__LOGOW__";
const LOGO_MARK="data:image/png;base64,__LOGOM__";
const VERSION='베타 버전_v0.1';
const LOOP=12.2, IDLE_T=6, END_PAD=0.4;

/* ================================================================ SOUND ENGINE */
const mtof=m=>440*Math.pow(2,(m-69)/12);
const MUSIC={
  piano:{bpm:72},pop:{bpm:116},tension:{bpm:96},ambient:{bpm:64},synth:{bpm:112},marimba:{bpm:100},beat:{bpm:124},
  lofi:{bpm:82},techno:{bpm:122},synthwave:{bpm:100},uke:{bpm:104},cinematic:{bpm:70},news:{bpm:128},
};
const CUSTOM_GAIN=.75;
class SoundEngine{
  constructor(){this.ctx=null;this.music='pop';this.bgmVol=.6;this.sfxVol=.8;this.sfxOn=true;this.playing=false;this.timer=null;this.step=0;this.nextTime=0;this.userPaused=false;}
  init(){
    if(this.ctx){ if(this.ctx.state==='suspended'&&!this.userPaused) this.ctx.resume(); return; }
    const AC=window.AudioContext||window.webkitAudioContext; const ctx=this.ctx=new AC();
    this.master=ctx.createGain(); this.master.gain.value=.9;
    this.comp=ctx.createDynamicsCompressor(); this.comp.threshold.value=-16; this.comp.ratio.value=4; this.comp.attack.value=.005; this.comp.release.value=.2;
    this.monitor=ctx.createGain(); this.recDest=ctx.createMediaStreamDestination();
    this.bgm=ctx.createGain(); this.bgm.gain.value=0; this.sfx=ctx.createGain(); this.sfx.gain.value=this.sfxVol;
    this.ui=ctx.createGain(); this.ui.gain.value=.9; this.ui.connect(ctx.destination);
    this.verb=ctx.createConvolver(); this.verb.buffer=this.impulse(2.4,2.6); this.send=ctx.createGain(); this.send.gain.value=.28;
    this.cbus=ctx.createGain(); this.cbus.gain.value=0; this.cbus.connect(this.master);
    this.bgm.connect(this.master); this.sfx.connect(this.master); this.bgm.connect(this.send); this.sfx.connect(this.send); this.send.connect(this.verb); this.verb.connect(this.master);
    this.master.connect(this.comp); this.comp.connect(this.monitor); this.comp.connect(this.recDest); this.monitor.connect(ctx.destination);
    this.out=this.sfx;
    const len=ctx.sampleRate*1.5; this.noise=ctx.createBuffer(1,len,ctx.sampleRate); const d=this.noise.getChannelData(0); for(let i=0;i<len;i++) d[i]=Math.random()*2-1;
  }
  impulse(dur,decay){const r=this.ctx.sampleRate,len=r*dur,b=this.ctx.createBuffer(2,len,r);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,decay);}return b;}
  g(dest){const g=this.ctx.createGain();g.connect(dest);return g;}
  env(g,t,a,peak,d){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(peak,.0002),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);}
  osc(type,f,t,dur,dest){const o=this.ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.connect(dest);o.start(t);o.stop(t+dur+.1);return o;}
  filt(type,f,dest,q=.7){const b=this.ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.connect(dest);return b;}
  noiseSrc(t,dur,dest){const s=this.ctx.createBufferSource();s.buffer=this.noise;s.connect(dest);s.start(t);s.stop(t+dur+.05);return s;}
  /* --- instruments (BGM bus) --- */
  piano(t,f,vol,dur){const lp=this.filt('lowpass',2800,this.bgm);const g=this.g(lp);this.env(g,t,.006,vol,dur);this.osc('triangle',f,t,dur,g);const g2=this.g(lp);this.env(g2,t,.004,vol*.35,dur*.5);this.osc('sine',f*2,t,dur,g2);}
  pluck(t,f,vol,dur=.25,type='square',cut=4200){const lp=this.filt('lowpass',cut,this.bgm,2);lp.frequency.setValueAtTime(cut,t);lp.frequency.exponentialRampToValueAtTime(400,t+dur);const g=this.g(lp);this.env(g,t,.002,vol,dur);this.osc(type,f,t,dur,g);}
  marimba(t,f,vol){const g=this.g(this.bgm);this.env(g,t,.002,vol,.5);this.osc('sine',f,t,.6,g);const g2=this.g(this.bgm);this.env(g2,t,.001,vol*.25,.08);this.osc('sine',f*4,t,.12,g2);}
  uke(t,f,vol){const lp=this.filt('lowpass',2600,this.bgm);const g=this.g(lp);this.env(g,t,.002,vol,.7);this.osc('triangle',f,t,.8,g);const g2=this.g(lp);this.env(g2,t,.001,vol*.3,.15);this.osc('sawtooth',f,t,.2,g2);}
  pad(t,freqs,dur,vol,type='sawtooth',cut=900){const lp=this.filt('lowpass',cut,this.bgm);const g=this.g(lp);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.6);g.gain.setValueAtTime(vol,t+Math.max(.7,dur-.3));g.gain.linearRampToValueAtTime(0,t+dur+.5);freqs.forEach(f=>[-7,7].forEach(dt=>{const o=this.osc(type,f,t,dur+.5,g);o.detune.value=dt;}));}
  bass(t,f,vol,dur,type='sawtooth',cut=420){const lp=this.filt('lowpass',cut,this.bgm,3);lp.frequency.setValueAtTime(cut*2.2,t);lp.frequency.exponentialRampToValueAtTime(cut,t+dur*.6);const g=this.g(lp);this.env(g,t,.004,vol,dur);this.osc(type,f,t,dur,g);}
  stab(t,ms,vol,dur=.18,type='sawtooth',cut=2200){ms.forEach(m=>this.pluck(t,mtof(m),vol,dur,type,cut));}
  kick(t,vol,dest){const g=this.g(dest||this.bgm);this.env(g,t,.002,vol,.32);const o=this.osc('sine',150,t,.4,g);o.frequency.exponentialRampToValueAtTime(42,t+.13);}
  hat(t,vol,dest){const hp=this.filt('highpass',7500,dest||this.bgm);const g=this.g(hp);this.env(g,t,.001,vol,.05);this.noiseSrc(t,.08,g);}
  clap(t,vol,dest,f=1700){const bp=this.filt('bandpass',f,dest||this.bgm,.9);const g=this.g(bp);this.env(g,t,.002,vol,.14);this.noiseSrc(t,.2,g);}
  tick(t,f,vol,dest){const g=this.g(dest||this.out);this.env(g,t,.001,vol,.06);this.osc('sine',f,t,.1,g);}
  /* --- sfx primitives (this.out) --- */
  bell(t,f,vol=.3,dec=1.6){[[1,1],[2.01,.42],[3,.22],[4.18,.11],[5.43,.05]].forEach(([r,a])=>{const g=this.g(this.out);this.env(g,t,.003,vol*a,dec/(r*.55+.45));this.osc('sine',f*r,t,dec+.2,g);});}
  glass(t,f,vol=.16){[[1,1],[2.76,.35],[5.4,.12]].forEach(([r,a])=>{const g=this.g(this.out);this.env(g,t,.002,vol*a,.9/(r*.4+.6));this.osc('sine',f*r,t,1,g);});}
  pop(t,p=1,vol=.5){const g=this.g(this.out);this.env(g,t,.002,vol,.13);const o=this.osc('sine',240*p,t,.2,g);o.frequency.exponentialRampToValueAtTime(950*p,t+.06);const g2=this.g(this.out);this.env(g2,t,.001,vol*.25,.04);this.osc('triangle',1800*p,t,.08,g2);}
  whoosh(t,vol=.5,rev=false,len=.62){const bp=this.filt('bandpass',rev?3200:350,this.out,.9);bp.frequency.setValueAtTime(rev?3200:350,t);bp.frequency.exponentialRampToValueAtTime(rev?300:4200,t+len*.8);const g=this.g(bp);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+len*.35);g.gain.linearRampToValueAtTime(0,t+len);this.noiseSrc(t,len+.1,g);}
  chimeTone(t,f,vol){[[1,1],[2,.28],[3,.12],[.5,.35]].forEach(([r,a])=>{const g=this.g(this.out);this.env(g,t,.004,vol*a,2/(r*.5+.5));this.osc(r===.5?'triangle':'sine',f*r,t,2.4,g);});}
  chime2(t){this.chimeTone(t,659.25,.42);this.chimeTone(t+.55,523.25,.42);}
  pulse(t,v=1){const g=this.g(this.out);this.env(g,t,.002,.55*v,.22);const o=this.osc('sine',120,t,.3,g);o.frequency.exponentialRampToValueAtTime(52,t+.18);this.tick(t,1760,.16*v);this.tick(t+.09,1760,.08*v);}
  impact(t){this.kick(t,.9,this.out);const lp=this.filt('lowpass',900,this.out);const g=this.g(lp);this.env(g,t,.002,.4,.5);this.noiseSrc(t,.6,g);this.bell(t+.02,523.25,.25,2.2);this.bell(t+.02,784,.12,2);}
  blip(t,f=700,vol=.18){const lp=this.filt('lowpass',3500,this.out);const g=this.g(lp);this.env(g,t,.002,vol,.09);const o=this.osc('square',f,t,.12,g);o.frequency.exponentialRampToValueAtTime(f*2.6,t+.07);}
  bubble(t,p=1,vol=.32){const g=this.g(this.out);this.env(g,t,.004,vol,.16);const o=this.osc('sine',300*p,t,.22,g);o.frequency.exponentialRampToValueAtTime(900*p,t+.12);}
  softclick(t,vol=.25){const g=this.g(this.out);this.env(g,t,.001,vol,.05);this.osc('triangle',900,t,.08,g);this.bubble(t+.01,1.2,vol*.6);}
  hit(t,vol=.6){this.kick(t,vol,this.out);this.clap(t,vol*.4,this.out);}
  flip(t,vol=.3){const bp=this.filt('bandpass',2600,this.out,1.2);const g=this.g(bp);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.05);g.gain.linearRampToValueAtTime(0,t+.22);this.noiseSrc(t,.3,g);}
  type(t,vol=.18){const hp=this.filt('highpass',3000,this.out);const g=this.g(hp);this.env(g,t,.001,vol,.03);this.noiseSrc(t,.05,g);this.tick(t,2600,vol*.5);}
  click(t,vol=.3){this.tick(t,2500,vol);const g=this.g(this.out);this.env(g,t,.001,vol*.8,.06);this.osc('sine',180,t,.1,g);}
  zap(t,vol=.22){const lp=this.filt('lowpass',3000,this.out,4);lp.frequency.setValueAtTime(3000,t);lp.frequency.exponentialRampToValueAtTime(300,t+.22);const g=this.g(lp);this.env(g,t,.002,vol,.22);const o=this.osc('sawtooth',1800,t,.3,g);o.frequency.exponentialRampToValueAtTime(160,t+.22);}
  riser(t,len=.8,vol=.3){const bp=this.filt('bandpass',300,this.out,1.5);bp.frequency.setValueAtTime(300,t);bp.frequency.exponentialRampToValueAtTime(6000,t+len);const g=this.g(bp);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+len*.9);g.gain.linearRampToValueAtTime(0,t+len+.05);this.noiseSrc(t,len+.1,g);}
  boom(t,vol=.9){this.kick(t,vol,this.out);const g=this.g(this.out);this.env(g,t,.01,vol*.6,2.2);this.osc('sine',44,t,2.4,g);const lp=this.filt('lowpass',500,this.out);const g2=this.g(lp);this.env(g2,t,.002,.3,.9);this.noiseSrc(t,1,g2);}
  brass(t,ms,vol=.12,dur=.35){const lp=this.filt('lowpass',2400,this.out,1);lp.frequency.setValueAtTime(900,t);lp.frequency.linearRampToValueAtTime(2400,t+.05);const g=this.g(lp);this.env(g,t,.01,vol,dur);ms.forEach(m=>[-6,6].forEach(dt=>{const o=this.osc('sawtooth',mtof(m),t,dur+.1,g);o.detune.value=dt;}));}
  ready(){return this.ctx&&this.sfxOn&&this.ctx.state==='running';}
  /* role: header kicker icon title sub1 sub2 foot chapter out */
  cue(role,fam){
    if(!this.ready())return; const t=this.ctx.currentTime+.005, r=role;
    const F={
      bell:()=>({header:()=>this.whoosh(t,.45),kicker:()=>this.bell(t,1568,.2),icon:()=>this.bell(t,1318.5,.32),title:()=>[1046.5,1318.5,1568,2093].forEach((f,i)=>this.bell(t+i*.08,f,.25)),sub1:()=>this.bell(t,1174.7,.28),sub2:()=>this.bell(t,1396.9,.26),foot:()=>{this.whoosh(t,.3);this.bell(t+.15,1760,.18)},chapter:()=>{this.whoosh(t,.35);this.bell(t+.1,1318.5,.26)},out:()=>this.whoosh(t,.4,true)}),
      pop:()=>({header:()=>this.whoosh(t,.6),kicker:()=>this.pop(t,1.2),icon:()=>{this.pop(t,.85);this.pop(t+.17,1.3)},title:()=>{this.pop(t,1);[1318.5,1568,2093,2637].forEach((f,i)=>this.bell(t+.06+i*.055,f,.14,.6))},sub1:()=>this.pop(t,1.1),sub2:()=>this.pop(t,1.4),foot:()=>{this.whoosh(t,.35);this.pop(t+.13,1.65)},chapter:()=>{this.whoosh(t,.4);this.pop(t+.12,1.2)},out:()=>this.whoosh(t,.5,true)}),
      pulse:()=>({header:()=>this.chime2(t),kicker:()=>this.pulse(t,.8),icon:()=>this.pulse(t),title:()=>this.impact(t),sub1:()=>this.pulse(t,.75),sub2:()=>this.pulse(t,.75),foot:()=>{this.whoosh(t,.3);this.tick(t+.1,2400,.22)},chapter:()=>{this.whoosh(t,.35);this.pulse(t+.08,.9)},out:()=>this.whoosh(t,.45,true)}),
      glass:()=>({header:()=>this.whoosh(t,.22,false,.9),kicker:()=>this.glass(t,1760,.12),icon:()=>this.glass(t,1568),title:()=>[1318.5,1760,2349].forEach((f,i)=>this.glass(t+i*.12,f,.14)),sub1:()=>this.glass(t,1975.5,.12),sub2:()=>this.glass(t,2217,.1),foot:()=>this.glass(t,2637,.1),chapter:()=>{this.whoosh(t,.2,false,.9);this.glass(t+.15,1760,.14)},out:()=>this.whoosh(t,.22,true,.9)}),
      digital:()=>({header:()=>this.whoosh(t,.5),kicker:()=>this.blip(t,800),icon:()=>this.blip(t,600,.22),title:()=>{this.whoosh(t,.35,false,.4);[600,800,1000].forEach((f,i)=>this.blip(t+i*.06,f,.16))},sub1:()=>this.blip(t,900),sub2:()=>this.blip(t,1100,.15),foot:()=>{this.blip(t,1300,.14);this.tick(t+.08,3000,.1)},chapter:()=>{this.whoosh(t,.4,false,.45);this.blip(t+.1,700)},out:()=>this.whoosh(t,.45,true)}),
      soft:()=>({header:()=>this.whoosh(t,.25,false,.8),kicker:()=>this.softclick(t),icon:()=>this.bubble(t,1,.3),title:()=>[60,64,67,72].forEach((m,i)=>{this.out===this.sfx;const g=this.g(this.out);this.env(g,t+i*.07,.002,.16,.5);this.osc('sine',mtof(m+12),t+i*.07,.6,g);}),sub1:()=>this.softclick(t),sub2:()=>this.softclick(t,.2),foot:()=>this.bubble(t,1.3,.25),chapter:()=>{this.whoosh(t,.22,false,.8);this.bubble(t+.12,1.1)},out:()=>this.whoosh(t,.25,true,.8)}),
      hit:()=>({header:()=>this.whoosh(t,.55,false,.35),kicker:()=>this.hit(t,.45),icon:()=>this.hit(t,.5),title:()=>{this.hit(t,.8);this.hit(t+.16,.6);this.hit(t+.32,.7)},sub1:()=>this.hit(t,.5),sub2:()=>this.hit(t,.45),foot:()=>{this.whoosh(t,.4,false,.3);this.hit(t+.1,.4)},chapter:()=>{this.whoosh(t,.5,false,.3);this.hit(t+.08,.7)},out:()=>this.whoosh(t,.5,true,.4)}),
      paper:()=>({header:()=>this.flip(t,.35),kicker:()=>this.type(t),icon:()=>this.type(t,.2),title:()=>{this.flip(t,.3);const g=this.g(this.out);this.env(g,t+.05,.006,.18,1.6);this.osc('triangle',mtof(74),t+.05,1.7,g);},sub1:()=>{this.type(t);this.type(t+.07,.14)},sub2:()=>this.type(t,.15),foot:()=>{this.type(t);this.type(t+.06);this.type(t+.12)},chapter:()=>this.flip(t,.4),out:()=>this.flip(t,.3)}),
      click:()=>({header:()=>this.click(t,.25),kicker:()=>this.click(t),icon:()=>this.click(t,.35),title:()=>{this.click(t,.35);this.click(t+.09,.3);const g=this.g(this.out);this.env(g,t,.002,.3,.25);this.osc('square',mtof(41),t,.3,g);},sub1:()=>this.click(t),sub2:()=>this.click(t,.25),foot:()=>{this.click(t);this.click(t+.07,.2)},chapter:()=>{this.click(t,.35);this.whoosh(t,.25,false,.3)},out:()=>this.click(t,.25)}),
      zap:()=>({header:()=>this.whoosh(t,.45),kicker:()=>this.zap(t,.16),icon:()=>this.zap(t),title:()=>{this.zap(t,.25);this.bell(t+.08,1760,.16,1.4)},sub1:()=>this.zap(t,.16),sub2:()=>this.zap(t,.14),foot:()=>{this.whoosh(t,.3);this.blip(t+.1,1200,.12)},chapter:()=>{this.whoosh(t,.4);this.zap(t+.1,.2)},out:()=>this.whoosh(t,.45,true)}),
      bubble:()=>({header:()=>this.whoosh(t,.3,false,.5),kicker:()=>this.bubble(t,1.1),icon:()=>{this.bubble(t,.9);this.bubble(t+.12,1.3)},title:()=>[1,1.25,1.5].forEach((p,i)=>this.bubble(t+i*.09,p,.3)),sub1:()=>this.bubble(t,1.2),sub2:()=>this.bubble(t,1.4,.26),foot:()=>{this.pop(t,1.4,.3)},chapter:()=>{this.whoosh(t,.3,false,.5);this.bubble(t+.1,1.1)},out:()=>this.whoosh(t,.3,true,.5)}),
      boom:()=>({header:()=>this.riser(t,.6,.25),kicker:()=>this.glass(t,1046.5,.1),icon:()=>this.glass(t,1318.5,.12),title:()=>this.boom(t),sub1:()=>this.glass(t,1568,.1),sub2:()=>this.glass(t,1760,.09),foot:()=>this.whoosh(t,.25,false,.9),chapter:()=>{this.whoosh(t,.3,false,.8);this.boom(t+.1,.6)},out:()=>this.whoosh(t,.3,true,1)}),
      stinger:()=>({header:()=>{this.brass(t,[62,65,69,74],.12,.5);this.kick(t,.8,this.out);this.whoosh(t,.35,false,.4)},kicker:()=>this.blip(t,1200,.14),icon:()=>this.blip(t,900,.16),title:()=>{this.brass(t,[62,66,69,74],.11,.3);this.kick(t,.6,this.out)},sub1:()=>this.blip(t,1000,.14),sub2:()=>this.blip(t,1150,.12),foot:()=>{this.tick(t,2200,.2);this.tick(t+.1,2200,.15)},chapter:()=>{this.brass(t,[62,65,69],.1,.25);this.whoosh(t,.3,false,.35)},out:()=>this.whoosh(t,.4,true)}),
    };
    const fam_=(F[fam]||F.bell)(); (fam_[r]||fam_.sub1)();
  }
  preview(fam){this.init();setTimeout(()=>{this.cue('header',fam);setTimeout(()=>this.cue('title',fam),420);},30);}
  onUI(fn){if(!this.ready())return;const p=this.out;this.out=this.ui;try{fn(this.ctx.currentTime+.005);}finally{this.out=p;}}
  ball(i){this.onUI(t=>{if(i<6){this.pop(t,.8+i*.13,.55);this.bell(t+.03,mtof(76+[0,2,4,5,7,9][i]),.16,.9);}else{this.bell(t,mtof(88),.22,1.6);this.bell(t+.07,mtof(91),.18,1.6);}});}
  fanfare(){this.onUI(t=>{[72,76,79,84].forEach((m,i)=>this.bell(t+i*.11,mtof(m),.26,1.4));[72,76,79,84,88].forEach(m=>this.bell(t+.5,mtof(m),.13,2.4));this.whoosh(t+.4,.3);});}
  /* --- BGM sequencer --- */
  playStep(s,t){
    const m=this.music, spb=60/MUSIC[m].bpm/4, bar=Math.floor(s/16)%4, st=s%16;
    const P=(arr)=>arr[bar];
    switch(m){
      case 'piano':{const C=P([[48,60,64,67,71,72],[45,57,60,64,67,69],[41,57,60,64,65,69],[43,55,59,62,65,67]]);
        if(st===0){this.pad(t,[C[1],C[2],C[3]].map(mtof),spb*16,.03,'triangle',1500);this.piano(t,mtof(C[0]),.2,2.8);this.piano(t,mtof(C[0]+12),.08,2.2);}
        if(st===8)this.piano(t,mtof(C[0]+7),.08,2); if(st%2===0){const pat=[1,2,3,4,5,4,3,2];this.piano(t,mtof(C[pat[st/2]]+12),st%8===0?.1:.065,1.5);} break;}
      case 'pop':{const C=P([[38,62,66,69],[45,61,64,69],[47,62,66,71],[43,62,67,71]]);
        if(st%4===0)this.kick(t,.5); if(st===4||st===12)this.clap(t,.2); if(st%4===2)this.hat(t,.11);else if(st%2===1)this.hat(t,.035);
        if([0,3,6,8,11,14].includes(st))this.bass(t,mtof(C[0]+(st===14?12:0)),.17,spb*1.7,'square',480);
        if(st%2===0){const q=[C[1],C[2],C[3],C[1]+12,C[3],C[2],C[1]+12,C[3]];this.pluck(t,mtof(q[st/2]+12),.05,.2);}
        if(st===0)this.pad(t,[C[1],C[2],C[3]].map(mtof),spb*16,.018,'sawtooth',1300); break;}
      case 'tension':{const C=P([[38,62,65,69],[34,58,62,65],[31,58,62,67],[33,57,61,64]]);
        if(st%2===0)this.bass(t,mtof(C[0]),.15,spb*1.6,'sawtooth',st%4===0?520:320);
        if(st===0){this.pad(t,[C[1],C[2],C[3]].map(mtof),spb*16,.028,'sawtooth',750);this.piano(t,mtof(C[3]+12),.06,3);}
        if(st%4===0)this.tick(t,st===0?2100:1800,.05,this.bgm); if(st===0||st===8)this.kick(t,.42); if(st===10)this.kick(t,.22); if(st===6||st===14)this.hat(t,.06); break;}
      case 'ambient':{const C=P([[41,60,64,67,72],[38,57,62,65,69],[43,59,62,67,71],[36,55,60,64,67]]);
        if(st===0){this.pad(t,[C[1],C[2],C[3],C[4]].map(mtof),spb*16,.022,'sine',2000);this.pad(t,[C[1],C[3]].map(mtof),spb*16,.014,'triangle',900);this.bass(t,mtof(C[0]),.12,spb*14,'sine',300);}
        if(st===4||st===10)this.piano(t,mtof(C[4]+12-(st===10?5:0)),.04,2.6); break;}
      case 'synth':{const C=P([[45,57,60,64],[41,57,60,65],[48,55,60,64],[43,55,59,62]]);
        if(st%4===0)this.kick(t,.5); if(st===4||st===12)this.clap(t,.15); if(st%4===2){this.hat(t,.1);this.bass(t,mtof(C[0]),.14,spb*1.6,'sawtooth',520);}
        const q=[C[1],C[2],C[3],C[2]]; this.pluck(t,mtof(q[st%4]+12),.04,.16,'sawtooth',3200);
        if(st===0)this.pad(t,[C[1],C[2],C[3]].map(mtof),spb*16,.016,'sawtooth',1100); break;}
      case 'marimba':{const C=P([[48,64,67,72],[43,62,67,71],[45,64,69,72],[41,60,65,69]]);
        if(st%2===0){const pat=[1,2,3,2,1,3,2,3];this.marimba(t,mtof(C[pat[st/2]]+12),.12);} if(st%4===0)this.marimba(t,mtof(C[0]),.12);
        if(st%2===1)this.hat(t,.03); if(st===0||st===8)this.kick(t,.28); if(st===0)this.pad(t,[C[1],C[2]].map(mtof),spb*16,.012,'triangle',1200); break;}
      case 'beat':{const C=P([[36,60,63,67],[32,60,63,68],[34,58,62,65],[31,58,62,67]]);
        if(st%4===0)this.kick(t,.7); if(st===4||st===12)this.clap(t,.26); if(st%4===2)this.hat(t,.12);
        if([0,3,6,10,13].includes(st))this.bass(t,mtof(C[0]),.2,spb*1.4,'square',600);
        if([0,6,10].includes(st))this.stab(t,[C[1],C[2],C[3]],.04,.14,'sawtooth',2600); break;}
      case 'lofi':{const C=P([[38,53,57,60,64],[43,53,59,64,65],[36,52,55,59,62],[33,55,58,61,64]]);const sw=(st%4===2)?spb*.33:0, tt=t+sw;
        if(st===0)[C[1],C[2],C[3],C[4]].forEach((n,i)=>this.piano(tt+i*.012,mtof(n),.045,2.4)); if(st===7)[C[2],C[3],C[4]].forEach((n,i)=>this.piano(tt+i*.01,mtof(n),.03,1.4));
        if(st===0||st===8)this.bass(tt,mtof(C[0]),.13,spb*5,'sine',260); if(st===0||st===10)this.kick(tt,.42); if(st===4||st===12)this.clap(tt,.1,null,1200);
        if(st%2===0)this.hat(tt,.035); if(Math.random()<.3)this.hat(t,.008); break;}
      case 'techno':{if(st%4===0)this.kick(t,.6); if(st%4===2)this.hat(t,.12); if(st===3||st===11||st===14)this.tick(t,1900,.06,this.bgm);
        if(st%2===1)this.bass(t,mtof(41+(bar===3&&st>8?3:0)),.09,spb*.9,'sawtooth',300+bar*120);
        if(st===0&&bar%2===0)this.pad(t,[mtof(65),mtof(68),mtof(72)],spb*32,.012,'sawtooth',600); break;}
      case 'synthwave':{const C=P([[45,57,60,64],[41,57,60,65],[48,55,60,64],[43,55,59,62]]);
        if(st===0||st===8)this.kick(t,.55); if(st===4||st===12)this.clap(t,.22); if(st%2===0)this.hat(t,.05);
        if(st%2===0)this.bass(t,mtof(C[0]),.14,spb*1.8,'sawtooth',500); if(st===0)this.pad(t,[C[1],C[2],C[3]].map(mtof),spb*16,.02,'sawtooth',1600);
        if(st%2===0){const q=[C[1],C[2],C[3],C[1]+12];this.pluck(t,mtof(q[(st/2)%4]+12),.035,.3,'sawtooth',2600);} break;}
      case 'uke':{const C=P([[48,60,64,67,72],[45,57,60,64,69],[41,57,60,65,69],[43,55,59,62,67]]);
        if([0,4,6,10,12,14].includes(st)){const up=st===6||st===14;const ns=[C[1],C[2],C[3],C[4]];(up?ns.slice().reverse():ns).forEach((n,i)=>this.uke(t+i*.012,mtof(n),up?.05:.07));}
        this.hat(t,st%2?.015:.03); if(st===0||st===8){this.kick(t,.25);this.bass(t,mtof(C[0]),.12,spb*3,'sine',300);} break;}
      case 'cinematic':{const C=P([[38,62,65,69],[34,58,62,65],[41,60,65,69],[36,60,64,67]]);
        if(st===0){this.pad(t,[C[1],C[2],C[3]].map(mtof),spb*16,.034,'sawtooth',520);this.bass(t,mtof(C[0]-12),.22,spb*15,'sine',200);if(bar===0)this.kick(t,.7);}
        if(st%2===0)this.piano(t,mtof((st%4===0?C[3]:C[2])+12),.03,.9); if(st===8)this.kick(t,.28); break;}
      case 'news':{const C=P([[38,62,65,69],[38,62,65,69],[34,62,65,70],[36,60,64,67]]);
        if((bar%2===0&&[0,3,6].includes(st))||(bar%2===1&&[0,10].includes(st)))this.stab(t,[C[1],C[2],C[3]],.05,.22,'sawtooth',2200);
        if(st%4===0)this.kick(t,.5); this.hat(t,st%2?.07:.035); if(st%2===0)this.bass(t,mtof(C[0]),.12,spb*1.6,'square',520); break;}
    }
  }
  seq(){const spb=60/MUSIC[this.music].bpm/4;while(this.nextTime<this.ctx.currentTime+.12){if(!this.custom)this.playStep(this.step,this.nextTime);this.nextTime+=spb;this.step++;}}
  /* --- user music: a chosen [start, start+len) window of an uploaded track, kept in sync with the video clock --- */
  setCustom(c){this.custom=c&&c.buf?c:null; if(!this.custom)this.stopCustom(.15);}
  stopCustom(fade=.08){const c=this.csrc; this.csrc=null; if(!c||!this.ctx)return; const n=this.ctx.currentTime; try{c.g.gain.cancelScheduledValues(n);c.g.gain.setValueAtTime(c.g.gain.value,n);c.g.gain.linearRampToValueAtTime(0,n+fade);c.s.stop(n+fade+.05);}catch(e){}}
  playCustom(t,len){ if(!this.ctx)return; this.stopCustom(); const c=this.custom; if(!c)return; const ctx=this.ctx, buf=c.buf, n=ctx.currentTime+.02;
    const s=ctx.createBufferSource(); s.buffer=buf; const g=ctx.createGain(); s.connect(g); g.connect(this.cbus);
    let off; if(buf.duration<len+.05){ s.loop=true; s.loopStart=0; s.loopEnd=buf.duration; off=t%buf.duration; } else off=Math.min(buf.duration-.01,c.start+t);
    const FI=.35, FO=Math.min(1.4,len*.15), left=len-t; g.gain.setValueAtTime(0,n);
    if(t<FI) g.gain.linearRampToValueAtTime(1,n+FI-t); else g.gain.linearRampToValueAtTime(1,n+.06);
    if(left>FO) g.gain.setValueAtTime(1,n+left-FO); g.gain.linearRampToValueAtTime(0,n+Math.max(.08,left));
    s.start(n,off); s.stop(n+Math.max(.1,left)+.1); this.csrc={s,g}; }
  /* fades: BGM fades in on start; master fades on pause / end so nothing cuts abruptly */
  ramp(param,to,dur){const n=this.ctx.currentTime;param.cancelScheduledValues(n);param.setValueAtTime(Math.max(param.value,.0001),n);param.linearRampToValueAtTime(Math.max(to,.0001),n+Math.max(.01,dur));}
  start(){this.init();clearTimeout(this.susT);this.userPaused=false;this.ctx.resume();clearInterval(this.timer);this.playing=true;this.fading=false;this.step=0;this.nextTime=this.ctx.currentTime+.06;
    this.ramp(this.master.gain,.9,.05);const g=this.bgm.gain,n=this.ctx.currentTime;g.cancelScheduledValues(n);g.setValueAtTime(.0001,n);g.linearRampToValueAtTime(this.bgmVol*.7,n+1.6);const cg=this.cbus.gain;cg.cancelScheduledValues(n);cg.setValueAtTime(this.bgmVol*CUSTOM_GAIN,n);this.timer=setInterval(()=>this.seq(),25);}
  stop(fade=.8){if(!this.ctx)return;clearInterval(this.timer);this.playing=false;this.ramp(this.bgm.gain,0,fade);this.stopCustom(fade);}
  fadeOutAll(dur){if(!this.ctx||this.fading)return;this.fading=true;this.ramp(this.master.gain,0,dur);}
  restoreMaster(dur=.3){if(!this.ctx)return;this.fading=false;this.ramp(this.master.gain,.9,dur);}
  endAndReset(){ // called when playback ended after fadeOutAll
    this.stop(.05); clearTimeout(this.rstT); this.rstT=setTimeout(()=>{if(!this.playing)this.restoreMaster(.05);},400); }
  pause(){if(!this.ctx)return;this.userPaused=true;this.ramp(this.master.gain,0,.22);clearTimeout(this.susT);this.susT=setTimeout(()=>{if(this.userPaused)this.ctx.suspend();},240);}
  resume(){if(!this.ctx)return;clearTimeout(this.susT);this.userPaused=false;this.ctx.resume();if(!this.fading)this.ramp(this.master.gain,.9,.35);}
  setMusic(m){this.music=m;if(this.playing&&this.ctx){this.step=0;this.nextTime=this.ctx.currentTime+.05;}}
  setBgmVol(v){this.bgmVol=v;if(this.bgm&&this.playing){this.bgm.gain.setTargetAtTime(v*.7,this.ctx.currentTime,.05);this.cbus.gain.setTargetAtTime(v*CUSTOM_GAIN,this.ctx.currentTime,.05);}}
  setSfxVol(v){this.sfxVol=v;if(this.sfx)this.sfx.gain.setTargetAtTime(v,this.ctx.currentTime,.03);}
  setMonitor(v){if(this.monitor)this.monitor.gain.setTargetAtTime(v,this.ctx.currentTime,.05);}
}

/* ================================================================ DATA */
const C_=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`;
const ICONS=[
  {k:'cross',n:'의료',d:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'},
  {k:'snow',n:'빙판·겨울',d:'M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10M9 4l3 2 3-2M9 20l3-2 3 2M4.4 10.6l2.8-.6-1-2.6M19.6 13.4l-2.8.6 1 2.6M4.4 13.4l2.8.6-1 2.6M19.6 10.6l-2.8-.6 1-2.6'},
  {k:'walk',n:'보행·낙상',d:C_(13.5,4,2)+'M10 21l2.3-6.5 2.7 2.8V21M8.5 12.5l2.2-4.6 3.2 1 2 3.3 2.6.8M8 9.3l-1.5 3.2M7.5 21l2.8-5.5'},
  {k:'posture',n:'바른 자세',d:C_(12,4,2)+'M12 6.5v7.5M12 14l-3.5 7M12 14l3.5 7M4.5 9.2L12 11l7.5-1.8'},
  {k:'hand',n:'손위생',d:'M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15'},
  {k:'mega',n:'공지',d:'M3 10.5v3a1 1 0 0 0 1 1h2.5L12 19V5L6.5 9.5H4a1 1 0 0 0-1 1zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13'},
  {k:'heart',n:'건강',d:'M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z'},
  {k:'spine',n:'척추',d:'M9 2.5h6v3H9zM8.5 7.5h7v3h-7zM8 12.5h8v3H8zM8.5 17.5h7v3h-7zM12 5.5v2M12 10.5v2M12 15.5v2'},
  {k:'bone',n:'관절·뼈',d:'M8.5 8.5l7 7'+C_(6.3,7.6,1.9)+C_(7.6,6.3,1.9)+C_(17.7,16.4,1.9)+C_(16.4,17.7,1.9)},
  {k:'knee',n:'무릎',d:'M9 2v7c0 1.5.8 2.5 2 3l-1 10M15 2v6M15 22v-6c0-2-1-3-3-4'+C_(13.5,10,2.2)},
  {k:'stetho',n:'진료',d:'M6 3H5v5a5 5 0 0 0 10 0V3h-1M10 13v2a4 4 0 0 0 8 0v-3'+C_(18,10,2)},
  {k:'pill',n:'복약',d:'M10.5 20.5l10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7zM8.5 8.5l7 7'},
  {k:'syringe',n:'주사·접종',d:'M18 2l4 4M17 7l3-3M19 9L8.7 19.3a2.4 2.4 0 0 1-3.4 0l-.6-.6a2.4 2.4 0 0 1 0-3.4L15 5M9 11l4 4M5 19l-3 3M14 4l6 6'},
  {k:'hospital',n:'병원',d:'M3 21h18M5 21V7l7-4 7 4v14M10 21v-5h4v5M12 8v4M10 10h4'},
  {k:'calendar',n:'일정',d:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4'},
  {k:'clock',n:'시간',d:C_(12,12,9)+'M12 7v5l3 2'},
  {k:'pin',n:'위치',d:'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z'+C_(12,10,2.5)},
  {k:'phone',n:'전화 문의',d:'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z'},
  {k:'mask',n:'마스크',d:'M3 9c3-1 6-1.5 9-1.5S18 8 21 9v4c0 3-4 6-9 6s-9-3-9-6zM3 10.5L1 9.5M21 10.5l2-1M8 12h8M8 15h8'},
  {k:'shield',n:'안전·인증',d:'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4'},
  {k:'warning',n:'주의',d:'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01'},
  {k:'bell',n:'알림',d:'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0'},
  {k:'info',n:'안내',d:C_(12,12,10)+'M12 16v-4M12 8h.01'},
  {k:'wheelchair',n:'휠체어',d:C_(11,4,1.6)+'M11 7v6h5l3 5M11 10h5M8 10.5a6 6 0 1 0 8 6.5'},
  {k:'stairs',n:'계단',d:'M3 20h4v-4h4v-4h4V8h4V4h2'},
  {k:'drop',n:'수분·위생',d:'M12 2.7l5.7 5.6a8 8 0 1 1-11.3 0z'},
  {k:'thermo',n:'체온',d:'M14 4v10.5a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0z'},
  {k:'smile',n:'친절',d:C_(12,12,10)+'M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01'},
  {k:'users',n:'교육·모임',d:C_(9,7,4)+'M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M21 21v-2a4 4 0 0 0-3-3.9'},
  {k:'run',n:'운동·재활',d:C_(15,4,2)+'M6 21l3.5-6 3 2.5.8 3.5M7 11.5l3.5-3.5 4 1 2.5 3.5 2.5.5M13.5 9l-2 5.5'},
  {k:'chat',n:'상담·챗봇',d:'M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12zM8.5 12h.01M12 12h.01M15.5 12h.01'},
  {k:'eye',n:'눈·시력',d:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z'+C_(12,12,3)},
  {k:'tooth',n:'치아',d:'M7 3c-2.5 0-4 2-4 4.5 0 3 1.5 4.5 2 7.5.4 2.5 1 6 2.5 6s1.5-4 2.5-6c.5-1 1.5-1 2 0 1 2 1 6 2.5 6s2.1-3.5 2.5-6c.5-3 2-4.5 2-7.5C21 5 19.5 3 17 3c-2 0-3 1-5 1S9 3 7 3z'},
  {k:'lungs',n:'호흡기·폐',d:'M12 3v8M12 11c-1 1-2 1.5-3 1.5M12 11c1 1 2 1.5 3 1.5M8.5 7C6 7 3 10 3 15c0 3 1 5 3 5 2.5 0 3.5-2 3.5-5V8.5M15.5 7C18 7 21 10 21 15c0 3-1 5-3 5-2.5 0-3.5-2-3.5-5V8.5'},
  {k:'ambulance',n:'응급',d:'M3 6h11v10H3zM14 9h4l3 3v4h-7M8.5 8.5v5M6 11h5'+C_(7,17.5,1.8)+C_(17,17.5,1.8)},
  {k:'bed',n:'입원',d:'M3 6v13M3 14h18v5M21 14v-2a3 3 0 0 0-3-3h-8v5'+C_(6.8,11,1.8)},
  {k:'clipboard',n:'검진·문진',d:'M9 3.5h6v3H9zM8.5 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2.5M9 12h6M9 16h4'},
  {k:'xray',n:'영상검사',d:'M4 4h16v16H4zM12 7v10M9 9h6M9.5 12h5M10 15h4'},
  {k:'flask',n:'검사',d:'M9 3h6M10 3v6L4.5 18.5A1.5 1.5 0 0 0 5.8 21h12.4a1.5 1.5 0 0 0 1.3-2.5L14 9V3M7 15h10'},
  {k:'apple',n:'영양·식단',d:'M12 7c-1.5-1-5-1.5-6.5 1.5S5 16 7.5 19s3 2.5 4.5 1.5c1.5 1 3 1 4.5-1.5S20 11.5 18.5 8.5 13.5 6 12 7zM12 7c0-2 1-3.5 3-4'},
  {k:'moon',n:'수면·야간',d:'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'},
  {k:'sun',n:'여름·자외선',d:C_(12,12,4)+'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'},
  {k:'parking',n:'주차',d:'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM10 17V7h3.5a3 3 0 0 1 0 6H10'},
  {k:'gift',n:'이벤트·경품',d:'M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-1.5-3-5-3-5-1s3 1 5 1zM12 7c1.5-3 5-3 5-1s-3 1-5 1z'},
  {k:'star',n:'우수·추천',d:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z'},
  {k:'award',n:'수상·인증',d:C_(12,9,6)+'M8.5 14L7 22l5-3 5 3-1.5-8'},
  {k:'book',n:'교육자료',d:'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7'},
  {k:'qr',n:'QR 코드',d:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM16 16h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z'},
  {k:'doctor',n:'의료진',d:C_(12,7,4)+'M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1M12 15v4M10 17h4'},
  {k:'nosmoke',n:'금연',d:'M3 3l18 18M3 14h8M15 14h3v3h-3M3 14v3h11M18 8c0-1.5 1-2 1-3.5S18 2 18 2'},
];
const ICON=Object.fromEntries(ICONS.map(i=>[i.k,i]));
const VISIBLE_ICONS=7;

/* --- 13 design styles: layout + motion + deco + music + sfx --- */
const STYLES={
  trust:{name:'신뢰·진료 안내',group:'base',desc:'부드러운 페이드·줌인 · 피아노 코드 · 맑은 벨',acc:'#1E88E5',acc2:'#60A5FA',bg:'hospital',fg:'#fff',fg2:'#D7E3F4',layout:'left',header:'bar',motion:'fade',deco:'bokeh',music:'piano',sfx:'bell',tag:'진료 안내',hl:'marker',kicker:'pill',hero:'glow',sw:['#0d2d55','#1E88E5']},
  camp:{name:'활기찬 캠페인',group:'base',desc:'바운스·슬라이드 · 경쾌한 리듬 · 통통 팝',acc:'#10B981',acc2:'#F59E0B',bg:'hospital',fg:'#fff',fg2:'#D7E3F4',layout:'left',header:'bar',motion:'bounce',deco:'bubbles',music:'pop',sfx:'pop',tag:'건강 캠페인',hl:'marker',kicker:'pill',hero:'glow',sw:['#0d2d55','#10B981']},
  urg:{name:'긴급·중요 공지',group:'base',desc:'강조 펄스 · 텐션 톤 · 방송용 2단 차임',acc:'#EF4444',acc2:'#F59E0B',bg:'hospital',fg:'#fff',fg2:'#D7E3F4',layout:'left',header:'bar',motion:'pulse',deco:'alert',music:'tension',sfx:'pulse',tag:'중요 공지',hl:'marker',kicker:'solid',onAcc:'#fff',hero:'glow',sw:['#0d2d55','#EF4444']},
  minimal:{name:'미니멀 화이트',group:'modern',desc:'Apple 감성 · 여백과 대형 타이포 · 앰비언트 패드',acc:'#0071E3',acc2:'#86868B',bg:'minimal',light:true,fg:'#1D1D1F',fg2:'#6E6E73',layout:'center',header:'plain',motion:'rise',deco:'none',music:'ambient',sfx:'glass',tag:'안내',hl:'color',kicker:'label',tsz:1.12,tw:800,sw:['#F5F5F7','#0071E3']},
  gradient:{name:'크리에이티브 그라데이션',group:'modern',desc:'Adobe 감성 · 다크 & 비비드 그라데이션 · 일렉트로닉',acc:'#FF3D6E',acc2:'#8B5CFF',bg:'gradient',fg:'#fff',fg2:'#C3C3D3',layout:'left',header:'pill',motion:'slide',deco:'aurora',music:'synth',sfx:'digital',tag:'NOTICE',hl:'gradtext',kicker:'outline',hero:null,sw:['#FF3D6E','#8B5CFF']},
  fluent:{name:'플루언트 글래스',group:'modern',desc:'Microsoft 감성 · 아크릴 글래스 카드 · 마림바',acc:'#0F6CBD',acc2:'#8661C5',bg:'fluent',light:true,fg:'#1B1A1F',fg2:'#55535E',layout:'card',header:'plain',motion:'rise',deco:'none',music:'marimba',sfx:'soft',tag:'안내',hl:'pill',kicker:'solid',onAcc:'#fff',sw:['#CFE0FB','#B9A3E8']},
  kinetic:{name:'키네틱 타이포',group:'modern',desc:'블랙 & 옐로 · 단어 단위 임팩트 · 펀치 비트',acc:'#FFD60A',acc2:'#FFFFFF',bg:'kinetic',fg:'#fff',fg2:'#A8A8A8',layout:'center',header:'pill',motion:'kinetic',deco:'strobe',music:'beat',sfx:'hit',tag:'NOW',hl:'block',kicker:'solid',onAcc:'#111',tsz:1.28,tw:900,accentWord:true,sw:['#0A0A0A','#FFD60A']},
  editorial:{name:'매거진 에디토리얼',group:'modern',desc:'세리프 타이포 · 크림 페이퍼 · 로파이 재즈',acc:'#B4442E',acc2:'#1F1B16',bg:'paper',light:true,fg:'#1F1B16',fg2:'#5A5248',layout:'left',header:'plain',motion:'wipe',deco:'rules',music:'lofi',sfx:'paper',tag:'ISSUE',hl:'underline',kicker:'label',font:'serif',tsz:1.08,tw:800,hero:'num',sw:['#F2EDE4','#B4442E']},
  swiss:{name:'스위스 그리드',group:'modern',desc:'레드 블록 & 그리드 · 하드 컷 · 미니멀 테크노',acc:'#E30613',acc2:'#111111',bg:'swiss',light:true,fg:'#111',fg2:'#4A4A4A',layout:'split',header:'pill',motion:'cut',deco:'grid',music:'techno',sfx:'click',tag:'INFO',hl:'color',kicker:'label',tw:900,sw:['#F2F2EF','#E30613']},
  neon:{name:'네온 나이트',group:'modern',desc:'네온 글로우 · 퍼스펙티브 그리드 · 신스웨이브',acc:'#00E5FF',acc2:'#FF2E88',bg:'neon',fg:'#fff',fg2:'#EDE6FF',layout:'center',header:'pill',motion:'flicker',deco:'neongrid',music:'synthwave',sfx:'zap',tag:'NIGHT CARE',hl:'glow',kicker:'outline',tsz:1.05,sw:['#1a0b3a','#FF2E88']},
  pastel:{name:'파스텔 감성',group:'modern',desc:'부드러운 파스텔 · 통통 튀는 도형 · 우쿨렐레 팝',acc:'#FF6F91',acc2:'#3CC2A6',bg:'pastel',light:true,fg:'#3B2F4A',fg2:'#6B5E7B',layout:'center',header:'plain',motion:'pop',deco:'blobs',music:'uke',sfx:'bubble',tag:'함께해요',hl:'pill',kicker:'solid',onAcc:'#fff',sw:['#FFE3EC','#BFF0E4']},
  cinema:{name:'시네마틱',group:'modern',desc:'레터박스 · 필름 그레인 · 시네마틱 드론 & 붐',acc:'#D4AF6A',acc2:'#F5E6C8',bg:'cinema',fg:'#F5F1E8',fg2:'#BDB3A0',layout:'center',header:'pill',motion:'track',deco:'letterbox',music:'cinematic',sfx:'boom',tag:'THANK YOU',hl:'color',kicker:'label',font:'serif',tw:700,sw:['#0b0b0c','#D4AF6A']},
  medical:{name:'메디컬 클린',group:'modern',desc:'화이트 & 틸 · 좌우 분할 일러스트 · 클린 피아노',acc:'#0E9F9A',acc2:'#0B6E6A',bg:'medical',light:true,fg:'#0F2A3A',fg2:'#4B6474',layout:'medsplit',header:'plain',motion:'rise',deco:'none',music:'piano',sfx:'glass',tag:'진료 안내',hl:'color',kicker:'solid',onAcc:'#fff',tw:900,sw:['#F2FAFA','#0E9F9A']},
  news:{name:'뉴스 속보',group:'modern',desc:'방송 로워서드 · 하단 티커 · 뉴스 스팅어',acc:'#E11D2E',acc2:'#0B2A5B',bg:'news',fg:'#fff',fg2:'#E5E7EB',layout:'lower',header:'bar',motion:'wipe',deco:'none',music:'news',sfx:'stinger',tag:'속보',hl:'color',kicker:'solid',onAcc:'#fff',hero:'news',sw:['#0B2A5B','#E11D2E']},
};
const STYLE_KEYS=Object.keys(STYLES); const BASE_STYLES=STYLE_KEYS.filter(k=>STYLES[k].group==='base'); const MODERN_STYLES=STYLE_KEYS.filter(k=>STYLES[k].group==='modern');
const SFX_LABEL={bell:['우쉬','벨','벨 아르페지오'],pop:['우쉬','팝','팝+스파클'],pulse:['2단 차임벨','펄스','임팩트'],glass:['소프트 우쉬','글라스 핑','글라스 아르페지오'],digital:['우쉬','디지털 블립','블립 아르페지오'],soft:['소프트 우쉬','소프트 클릭','마림바 코드'],hit:['패스트 우쉬','히트','트리플 히트'],paper:['페이지 플립','타자','플립+피아노'],click:['클릭','클릭','더블 클릭+베이스'],zap:['우쉬','잽','잽+벨'],bubble:['우쉬','버블','버블 아르페지오'],boom:['라이저','글라스','시네마틱 붐'],stinger:['뉴스 스팅어','블립','브라스 스탭']};
const sfxName=(fam,role)=>{const L=SFX_LABEL[fam]||SFX_LABEL.bell; if(role==='header')return L[0]; if(role==='title')return L[2]; if(role==='out')return '리버스 우쉬'; if(role==='chapter')return '전환+'+L[1]; return L[1];};

const PRESETS=[
  {name:'겨울철 빙판길 낙상 예방 캠페인',style:'camp',icon:'snow',title:'겨울철 빙판길, 낙상 주의하세요!',sub1:'주머니에서 손을 빼고, 보폭은 좁고 천천히',sub2:'본관, 별관 이동 시 빙판길 주의하시길 바랍니다',when:'0000년 00월 00일 ~ 0000년 00월 00일 (예시)',where:'원내 및 병원 외부 전 구역'},
  {name:'시술 후 바른 자세 및 재활 운동 안내',style:'trust',icon:'posture',title:'시술 후 바른 자세 & 재활 운동',sub1:'허리는 곧게, 30분마다 가벼운 스트레칭',sub2:'담당 치료사와 함께하는 단계별 맞춤 재활 프로그램',when:'0000년 00월 00일 (예시)',where:'별관 3층 물리치료실'},
  {name:'원내 손위생 및 호흡기 예절 공지',style:'urg',icon:'hand',title:'손위생과 기침 예절, 모두의 안전입니다',sub1:'진료 전·후 흐르는 물에 30초 손 씻기',sub2:'기침할 땐 옷소매로 가리고, 원내에서는 마스크 착용',when:'상시 시행',where:'원내 전 구역 (각 층 손소독제 비치)'},
  {name:'비수술 우선 척추·관절 치료',style:'gradient',icon:'spine',title:'비수술 우선, 척추·관절 치료',sub1:'약물·주사·신경성형술 등 단계별 보존적 치료',sub2:'정확한 진단 후 꼭 필요한 경우에만 수술을 권합니다',when:'진료 문의 1577-3175',where:'척추센터 · 관절센터 · 수족부센터'},
  {name:'보건복지부 지정 관절전문병원',style:'minimal',icon:'shield',title:'00주기 연속 관절전문병원',sub1:'보건복지부 지정 관절전문병원',sub2:'여러 진료과 전문의 협진으로 진단부터 재활까지',when:'',where:'바른세상병원'},
  {name:'수족부센터 손·발 질환 진료',style:'fluent',icon:'hand',title:'손과 발의 통증, 수족부센터에서',sub1:'손목터널증후군 · 방아쇠수지 · 족저근막염 · 무지외반증',sub2:'수부·족부 전문의의 정밀 진단과 맞춤 치료',when:'진료 문의 1577-3175',where:'수족부센터'},
  {name:'양방향 척추내시경술 안내',style:'medical',icon:'stetho',title:'양방향 척추내시경술',sub1:'두 개의 작은 구멍으로 정밀하게',sub2:'부분마취 · 짧은 수술 시간 · 빠른 일상 복귀',when:'상담 예약 1577-3175',where:'척추센터'},
  {name:'인공관절 수술 설명회',style:'editorial',icon:'knee',title:'무릎 인공관절, 궁금증을 풀어드립니다',sub1:'무수혈·최소절개 인공관절 수술 설명회',sub2:'관절센터 전문의가 직접 설명하고 질문에 답합니다',when:'0000년 00월 00일 (예시)',where:'00실 (예시)'},
  {name:'관절 보존 재생 주사치료',style:'swiss',icon:'syringe',title:'관절을 지키는 재생 주사치료',sub1:'PRP · BMAC 주사치료',sub2:'중기 관절염, 관절 기능 저하를 늦추는 선택',when:'진료 문의 1577-3175',where:'관절센터'},
  {name:'스포츠 손상 재활 클리닉',style:'kinetic',icon:'run',title:'다시 뛰는 그날까지',sub1:'스포츠 손상 맞춤 재활 프로그램',sub2:'국가대표 주치의 경험의 스포츠재활 클리닉',when:'',where:'스포츠재활 클리닉'},
  {name:'AI 챗봇 바른이 안내',style:'neon',icon:'chat',title:"AI 챗봇 '바른이'에게 물어보세요",sub1:'진료과 찾기부터 진료 안내까지',sub2:'병원 홈페이지에서 언제든 이용하세요',when:'',where:'바른세상병원 홈페이지'},
  {name:'입원 병동 병문안 수칙',style:'pastel',icon:'users',title:'병문안 수칙을 지켜주세요',sub1:'면회는 정해진 시간에, 짧게 머물러 주세요',sub2:'발열·호흡기 증상이 있으면 방문을 미뤄 주세요',when:'0000년 00월 00일 (예시)',where:'입원 병동'},
  {name:'개원 00주년 감사 인사',style:'cinema',icon:'heart',title:'함께해 주셔서 감사합니다',sub1:'바른세상병원 개원 00주년',sub2:'앞으로도 바른 진료로 보답하겠습니다',when:'',where:''},
  {name:'연휴 기간 진료 일정 안내',style:'news',icon:'calendar',title:'연휴 기간 진료 일정 안내',sub1:'연휴 중 외래 진료 일정이 변경됩니다',sub2:'방문 전 대표번호로 꼭 확인해 주세요',when:'0000년 00월 00일 ~ 00일 (예시)',where:'대표번호 1577-3175'},
];
const VISIBLE_PRESETS=3, VISIBLE_STYLES=3;
const DEPT_SUGGEST=['외래간호팀','물리치료실','원무팀','감염관리실','총무팀','진료지원부','홍보팀','시설팀','영양팀','간호부','가정의학과','척추센터','관절센터','수족부센터'];
const CUES=[{t:.25,k:'header',label:'공식 로고 헤더'},{t:.95,k:'kicker',label:'부서·분류 태그'},{t:1.45,k:'icon',label:'벡터 아이콘'},{t:2.05,k:'title',label:'메인 타이틀'},{t:3.2,k:'sub1',label:'강조 문구 ①'},{t:3.9,k:'sub2',label:'강조 문구 ②'},{t:4.8,k:'foot',label:'일시·위치 안내'},{t:11,k:'out',label:'아웃트로 전환'}];
const CT=Object.fromEntries(CUES.map(c=>[c.k,c.t]));
const roleOf=k=>k.startsWith('ch')?(k==='ch0'?'title':'chapter'):k;
const ballColor=n=>n<=10?'#FBC400':n<=20?'#69C8F2':n<=30?'#FF7272':n<=40?'#AAAAAA':'#B0D840';
const drawNums=()=>{const p=Array.from({length:45},(_,i)=>i+1);for(let i=p.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[p[i],p[j]]=[p[j],p[i]];}return{main:p.slice(0,6).sort((a,b)=>a-b),bonus:p[6],id:Date.now()+Math.random()};};

/* timeline builder: template = fixed 12.2s, poster = chapter based */
function buildTL(posterOn,nCh,ratio,endFade=true,elems=null){
  const T=elems?buildTLel(elems):buildTL_(posterOn,nCh,ratio); if(!endFade) T.cues=T.cues.filter(c=>c.k!=='out'); T.endFade=endFade; return T;
}
const ELABEL={header:'머리띠',kicker:'윗문구',title:'제목',text:'문구',row:'정보 행',frame:'박스',item:'아이콘·요소',photo:'사진',footer:'하단'};
function buildTLel(elems){ const cues=[]; let last=-9, pk=null; const R={header:'header',kicker:'kicker',row:'sub1',frame:'foot',item:'icon',photo:'icon',footer:'foot',text:'sub2'};
  const ES=[...elems].sort((x,y)=>(x.nat!=null&&y.nat!=null)?x.nat-y.nat:0); ES.forEach((e,i)=>{ const r=e.kind==='title'?(pk!=='title'?'title':null):R[e.kind]; pk=e.kind; if(!r||e.t-last<.2)return; last=e.t; cues.push({t:+(e.t+.02).toFixed(2),k:'e'+i,label:ELABEL[e.kind]||'요소',role:r}); });
  const lastT=ES.length?Math.max(...ES.map(e=>e.t)):0, outT=lastT+3.2; cues.push({t:outT,k:'out',label:'아웃트로'}); return {dur:outT+.9,cues,poster:true,elements:true,outT}; }
function buildTL_(posterOn,nCh,ratio){
  if(!posterOn) return {dur:LOOP,cues:CUES,poster:false};
  const cues=[{t:.25,k:'header',label:'공식 로고 헤더'}];
  if(ratio==='169'){ const starts=[]; for(let i=0;i<nCh;i++){starts.push(.7+i*3.6); cues.push({t:.7+i*3.6+.02,k:'ch'+i,label:`챕터 ${i+1} 장면`});}
    const outT=.7+nCh*3.6; cues.push({t:outT,k:'out',label:'아웃트로'}); return {dur:outT+.9,cues,poster:true,starts,outT}; }
  const arrive=[],leave=[]; let tt=1.0;
  for(let i=0;i<nCh;i++){ if(i>0) tt+=1.0; arrive.push(tt); cues.push({t:tt,k:'ch'+i,label:`챕터 ${i+1} 등장`}); tt+= (i===nCh-1?3.2:2.2); leave.push(tt); }
  const outT=tt; cues.push({t:outT,k:'out',label:'아웃트로'}); return {dur:outT+.9,cues,poster:true,arrive,leave,outT};
}

/* ================================================================ CANVAS RENDERER */
const FS='Pretendard, "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const FSR='"Noto Serif KR", "Nanum Myeongjo", "Batang", "AppleMyungjo", serif';
const F=(w,s,serif)=>`${w} ${s}px ${serif?FSR:FS}`;
const cl=x=>x<0?0:x>1?1:x;
const eoc=p=>1-Math.pow(1-p,3), eox=p=>p>=1?1:1-Math.pow(2,-10*p), eio=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
const eob=p=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(p-1,3)+c1*Math.pow(p-1,2);};
const hash=n=>{const x=Math.sin(n*12.9898)*43758.5453;return x-Math.floor(x);};
const hexA=(h,a)=>{const n=parseInt(h.slice(1),16);return `rgba(${n>>16},${(n>>8)&255},${n&255},${a})`;};
const lerpC=(a,b,k)=>{const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16);const r=Math.round((A>>16)+((B>>16)-(A>>16))*k),g=Math.round(((A>>8)&255)+(((B>>8)&255)-((A>>8)&255))*k),bl=Math.round((A&255)+((B&255)-(A&255))*k);return `rgb(${r},${g},${bl})`;};
const P2D={}; const path=d=>P2D[d]||(P2D[d]=new Path2D(d));
function drawIcon(g,d,x,y,size,color,lw=2){g.save();g.translate(x,y);const k=size/24;g.scale(k,k);g.lineWidth=lw;g.lineCap='round';g.lineJoin='round';g.strokeStyle=color;g.stroke(path(d));g.restore();}
function rr(g,x,y,w,h,r){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);}
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const R1=rng(7), BUBS=Array.from({length:16},(_,i)=>({l:R1(),s:1+R1()*3.2,d:5+R1()*6,dl:R1()*10,c:['#10B981','#F59E0B','#60A5FA','#ffffff'][i%4]}));
const R2=rng(11), BOKEH=Array.from({length:5},()=>({l:R2()*.9,t:R2()*.8,s:8+R2()*14,ph:R2()*6}));
const R3=rng(23), BLOBS=Array.from({length:7},(_,i)=>({x:R3(),y:R3(),s:6+R3()*10,ph:R3()*6,sq:i%3===0,c:['#FFB3C6','#BDEFE3','#FFE3A3','#CDB8FF','#A8E0FF'][i%5]}));
const R4=rng(5), GRAIN=Array.from({length:260},()=>[R4(),R4(),R4()]);

/* fit: shrink to one line (down to minR), else balanced wrap at original size */
function fitWrap(g,fontAt,text,maxW,size,minR=.74){
  g.font=fontAt(size); if(!text||g.measureText(text).width<=maxW) return {size,lines:wrap(g,text,maxW)};
  const need=size*maxW/g.measureText(text).width*.995; if(need>=size*minR){ g.font=fontAt(need); return {size:need,lines:wrap(g,text,maxW)}; }
  g.font=fontAt(size); const base=wrap(g,text,maxW), n=base.length; let lo=maxW*.4, hi=maxW;
  for(let i=0;i<14;i++){ const mid=(lo+hi)/2; if(wrap(g,text,mid).length<=n) hi=mid; else lo=mid; }
  let lines=wrap(g,text,hi); const last=lines[lines.length-1]||'';
  if(lines.length>1&&g.measureText(last).width<maxW*.34){ // still orphan → try shrinking to fit one fewer line
    for(let k=1;k<=6;k++){ const sz=size*(1-k*.045); g.font=fontAt(sz); const l2=wrap(g,text,maxW); if(l2.length<n){ return {size:sz,lines:l2}; } }
    g.font=fontAt(size); }
  return {size,lines};
}
function wrap(g,text,maxW){
  const words=(text||'').split(/\s+/).filter(Boolean),lines=[];let cur='';
  const brk=w=>{let part='';for(const ch of w){if(g.measureText(part+ch).width>maxW&&part){lines.push(part);part=ch;}else part+=ch;}return part;};
  for(const w of words){const test=cur?cur+' '+w:w;
    if(g.measureText(test).width<=maxW) cur=test;
    else{ if(cur)lines.push(cur); cur=g.measureText(w).width>maxW?brk(w):w; }}
  if(cur)lines.push(cur); return lines.map(l=>l.replace(/^\s*[·•|]\s*/,'').replace(/\s*[·•|]\s*$/,'')).filter(Boolean);
}
/* element motion */
function anim(fam,kind,dt,cq){
  const o={a:1,tx:0,ty:0,s:1,rot:0,blur:0,bright:1,clip:1};
  if(dt<0){o.a=0;return o;}
  switch(fam){
    case 'fade':{const p=cl(dt/1.05),e=eoc(p);o.a=Math.min(1,p*1.6);o.s=1.07-.07*e;o.ty=(1-e)*1.2*cq;o.blur=(1-e)*cq*.9;break;}
    case 'bounce':{ if(kind==='icon'||kind==='hero'){const p=cl(dt/.95),e=eob(p);o.a=Math.min(1,p*2.5);o.ty=(1-e)*-22*cq;o.s=.5+.5*e;o.rot=(1-e)*-.44;} else {const p=cl(dt/.85),e=eob(p);o.a=Math.min(1,p*2.5);o.tx=(1-e)*14*cq*(kind==='sub2'?1:-1);o.s=.85+.15*e;} break;}
    case 'pulse':{const p=cl(dt/.55);o.a=Math.min(1,p/.3);o.s=p<.6?1.55+(.97-1.55)*eoc(p/.6):.97+.03*eoc((p-.6)/.4);o.bright=1+1.2*(1-p);break;}
    case 'rise':{const p=cl(dt/1.25),e=eoc(p);o.a=Math.min(1,p*1.5);o.ty=(1-e)*2.6*cq;o.blur=(1-e)*cq*.7;break;}
    case 'slide':{const p=cl(dt/.75),e=eox(p);o.a=Math.min(1,p*2.2);o.ty=(1-e)*5*cq;break;}
    case 'pop':{const p=cl(dt/.65),e=eob(p);o.a=Math.min(1,p*3);o.s=.3+.7*e;o.rot=(1-e)*.2*(kind==='sub2'?-1:1);break;}
    case 'kinetic':{const p=cl(dt/.35),e=eob(p);o.a=Math.min(1,p*4);o.s=1.6-.6*e;break;}
    case 'wipe':{const p=cl(dt/.6),e=eox(p);o.clip=e;break;}
    case 'cut':{const p=cl(dt/.32),e=eox(p);o.tx=(1-e)*8*cq;o.a=1;break;}
    case 'flicker':{o.a=dt<.45?(hash(Math.floor(dt*24)+kind.length*13)>.42?1:.15):1;break;}
    case 'track':{const p=cl(dt/1.3),e=eoc(p);o.a=e;o.blur=(1-e)*cq*.5;o.s=1.04-.04*e;break;}
  }
  return o;
}
function chAnim(fam,dt,i,wi,n){
  let d=dt-i*.045;
  switch(fam){
    case 'fade':{if(d<0)return null;const p=cl(d/.85),e=eoc(p);return{a:Math.min(1,p*1.5),ty:(1-e)*.55,s:1,dx:0};}
    case 'bounce':{if(d<0)return null;const p=cl(d/.7),e=eob(p);return{a:Math.min(1,p*3),ty:-(1-e),s:.4+.6*e,dx:0};}
    case 'pulse':{if(d<0)return null;const p=cl(d/.45),e=eob(p);return{a:Math.min(1,p*3),ty:0,s:2.4-1.4*e,dx:0};}
    case 'rise':{d=dt-i*.03;if(d<0)return null;const p=cl(d/1.1),e=eoc(p);return{a:Math.min(1,p*1.4),ty:(1-e)*.45,s:1,dx:0};}
    case 'slide':{d=dt-i*.022;if(d<0)return null;const p=cl(d/.7),e=eox(p);return{a:Math.min(1,p*2),ty:(1-e)*.9,s:1,dx:0};}
    case 'pop':{d=dt-i*.04;if(d<0)return null;const p=cl(d/.6),e=eob(p);return{a:Math.min(1,p*3),ty:0,s:.2+.8*e,dx:0};}
    case 'kinetic':{d=dt-wi*.16;if(d<0)return null;const p=cl(d/.35),e=eob(p);return{a:Math.min(1,p*4),ty:0,s:2.6-1.6*e,dx:0};}
    case 'cut':{d=dt-wi*.08;if(d<0)return null;const p=cl(d/.25),e=eox(p);return{a:1,ty:0,s:1,dx:(1-e)*.7};}
    case 'flicker':{d=dt-i*.03;if(d<0)return null;return{a:d<.5?(hash(i*7+Math.floor(d*24))>.45?1:.12):1,ty:0,s:1,dx:0};}
    case 'track':{if(dt<0)return null;const p=cl(dt/1.6),e=eoc(p);return{a:Math.min(1,p*1.2),ty:0,s:1,dx:(1-e)*.5*(i-(n-1)/2)};}
    default:{if(dt<0)return null;return{a:1,ty:0,s:1,dx:0};}
  }
}
function withAnim(g,o,cx,cy,baseA,fn,b){
  if(o.a<=0||baseA<=0||o.clip<=0)return; g.save(); g.globalAlpha*=o.a*baseA;
  if(o.clip<1&&b){g.beginPath();g.rect(b.x-b.p,b.y-b.p,(b.w+2*b.p)*o.clip,b.h+2*b.p);g.clip();}
  g.translate(cx+o.tx,cy+o.ty); if(o.rot)g.rotate(o.rot); if(o.s!==1)g.scale(o.s,o.s); g.translate(-cx,-cy);
  let f=''; if(o.blur>.4)f+=`blur(${o.blur.toFixed(1)}px) `; if(o.bright>1.02)f+=`brightness(${o.bright.toFixed(2)})`; if(f)g.filter=f;
  fn(); g.restore();
}
/* ---------- backgrounds ---------- */
function blob(g,x,y,r,c){const rg=g.createRadialGradient(x,y,0,x,y,r);rg.addColorStop(0,c);rg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=rg;g.fillRect(x-r,y-r,2*r,2*r);}
function drawBg(g,W,H,t,st,cq,u,isV){
  const full=()=>g.fillRect(-W*.1,-H*.1,W*1.2,H*1.2);
  switch(st.bg){
    case 'hospital':{const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#071426');gr.addColorStop(.42,'#0d2d55');gr.addColorStop(.78,'#1259a8');gr.addColorStop(1,'#1E88E5');g.fillStyle=gr;full();
      blob(g,W*.96-22*cq,H*1.18-22*cq,30*cq,'rgba(16,185,129,.38)');blob(g,W*.3+19*cq,-H*.12+19*cq,26*cq,'rgba(96,165,250,.35)');
      const ts=Math.max(10,Math.round(u*4.2)),tile=document.createElement('canvas');tile.width=tile.height=ts;const tg=tile.getContext('2d'),k=ts/40;tg.fillStyle='rgba(255,255,255,.06)';tg.fill(new Path2D(`M${18*k} ${13*k}h${4*k}v${5*k}h${5*k}v${4*k}h${-5*k}v${5*k}h${-4*k}v${-5*k}h${-5*k}v${-4*k}h${5*k}z`));g.fillStyle=g.createPattern(tile,'repeat');full();
      const R=isV?85*cq:47.5*cq,cx=isV?W-50*cq:W-17.5*cq,cy=(isV?H*.06:H*.14)+R;g.save();g.strokeStyle='#F28C28';g.lineWidth=u*1.7;g.lineCap='round';g.shadowColor='rgba(242,140,40,.55)';g.shadowBlur=2*cq;g.globalAlpha=.9;g.beginPath();g.arc(cx,cy,R,-140*Math.PI/180,-58*Math.PI/180);g.stroke();g.restore();break;}
    case 'minimal':{g.fillStyle='#F5F5F7';full();blob(g,W*.85,H*.15,40*cq,hexA(st.acc,.10));blob(g,W*.1,H*.95,35*cq,'rgba(134,134,139,.10)');break;}
    case 'gradient':{g.fillStyle='#09090D';full();const m=Math.sin(t*.18),m2=Math.cos(t*.14),R=Math.max(W,H);
      blob(g,W*(.92+.03*m),H*(.18+.02*m2),R*.42,'rgba(255,61,110,.38)');blob(g,W*(1.02-.03*m2),H*(.62+.03*m),R*.45,'rgba(139,92,255,.42)');blob(g,W*(.62+.04*m2),H*(1.08),R*.32,'rgba(255,140,80,.20)');
      const v=g.createLinearGradient(0,0,W,0);v.addColorStop(0,'rgba(9,9,13,.92)');v.addColorStop(.55,'rgba(9,9,13,.35)');v.addColorStop(1,'rgba(9,9,13,0)');g.fillStyle=v;full();break;}
    case 'fluent':{const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#E6EEFB');gr.addColorStop(1,'#F2EAF8');g.fillStyle=gr;full();const m=Math.sin(t*.3);
      blob(g,W*(.18+.03*m),H*.25,38*cq,'rgba(111,168,255,.55)');blob(g,W*(.85-.03*m),H*.3,34*cq,'rgba(180,140,242,.5)');blob(g,W*.6,H*(.95+.03*m),36*cq,'rgba(94,214,201,.4)');break;}
    case 'kinetic':{g.fillStyle='#0A0A0A';full();break;}
    case 'medical':{g.fillStyle='#F6FAFA';full();blob(g,W*.05,H*.95,40*cq,'rgba(14,159,154,.08)');break;}
    case 'paper':{g.fillStyle='#F2EDE4';full();const rg=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.75);rg.addColorStop(0,'rgba(0,0,0,0)');rg.addColorStop(1,'rgba(60,40,20,.12)');g.fillStyle=rg;full();break;}
    case 'swiss':{g.fillStyle='#F2F2EF';full();break;}
    case 'neon':{const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#0B0620');gr.addColorStop(.6,'#2B0B4D');gr.addColorStop(1,'#12062a');g.fillStyle=gr;full();
break;}
    case 'pastel':{const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#FFF0F5');gr.addColorStop(1,'#E8F8F3');g.fillStyle=gr;full();break;}
    case 'cinema':{g.fillStyle='#070707';full();const rg=g.createRadialGradient(W/2,H*.45,0,W/2,H*.45,Math.max(W,H)*.6);rg.addColorStop(0,'rgba(90,64,36,.55)');rg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=rg;full();break;}
    case 'news':{const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#081833');gr.addColorStop(1,'#123B7A');g.fillStyle=gr;full();g.save();g.globalAlpha=.07;g.strokeStyle='#fff';g.lineWidth=.12*cq;for(let i=-H;i<W;i+=3*cq){g.beginPath();g.moveTo(i,0);g.lineTo(i+H,H);g.stroke();}g.restore();
      g.save();g.globalAlpha=.10;g.fillStyle='#fff';for(let i=0;i<14;i++)for(let j=0;j<8;j++){if(hash(i*31+j*7)>.55){g.beginPath();g.arc(W*.52+i*2.6*cq,H*.12+j*2.6*cq,.5*cq,0,7);g.fill();}}g.restore();break;}
  }
}
const _sb={c:null};
function smallBg(W,H,t,st,cq,u,isV){const w=Math.max(8,Math.round(W/14)),h=Math.max(8,Math.round(H/14));if(!_sb.c)_sb.c=document.createElement('canvas');const c=_sb.c;if(c.width!==w||c.height!==h){c.width=w;c.height=h;}const g=c.getContext('2d');g.setTransform(w/W,0,0,h/H,0,0);drawBg(g,W,H,t,st,cq,u,isV);g.setTransform(1,0,0,1,0,0);return c;}
function drawDeco(g,W,H,t,st,cq,u,isV,idle){
  g.save();
  switch(st.deco){
    case 'bokeh':BOKEH.forEach(b=>{const r=b.s*cq/2,x=b.l*W+Math.sin(t*.35+b.ph)*4*cq,y=b.t*H-Math.sin(t*.3+b.ph)*3*cq;blob(g,x,y,r,'rgba(255,255,255,.2)');});
      {const ph=(((t-1)%7)+7)%7/7;if(ph<.6){const x=-30*cq+(ph/.6)*160*cq;g.save();g.translate(x,0);g.transform(1,0,-.364,1,0,0);const sg=g.createLinearGradient(0,0,18*cq,0);sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.5,'rgba(255,255,255,.08)');sg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=sg;g.fillRect(0,-H*.2,18*cq,H*1.4);g.restore();}}break;
    case 'bubbles':BUBS.forEach(b=>{const p=(((t+b.dl)/b.d)%1+1)%1,a=p<.15?p/.15*.6:.6*(1-(p-.15)/.85),s=(.6+.5*p)*b.s*cq/2;g.globalAlpha=a;g.fillStyle=b.c;g.beginPath();g.arc(b.l*W,H*1.1-p*H*1.35,s,0,7);g.fill();});break;
    case 'alert':{const a=.25+.75*(.5+.5*Math.cos(2*Math.PI*t/1.1)),lw=u*.5;g.globalAlpha=a;g.strokeStyle=st.acc;g.lineWidth=lw;g.shadowColor=st.acc;g.shadowBlur=5*cq;g.strokeRect(lw/2,lw/2,W-lw,H-lw);g.shadowBlur=0;g.globalAlpha=1;
      const sy=((t%3.2)/3.2)*1.3*H-.2*H,sh=.18*H,sg=g.createLinearGradient(0,sy,0,sy+sh);sg.addColorStop(0,'rgba(245,158,11,0)');sg.addColorStop(.5,'rgba(245,158,11,.12)');sg.addColorStop(1,'rgba(245,158,11,0)');g.fillStyle=sg;g.fillRect(0,sy,W,sh);
      const th=u*.7,ty=H-th-u*.6,per=2.4*cq,off=-((t/1.5)*3.4*cq)%per;g.save();g.beginPath();g.rect(0,ty,W,th);g.clip();g.fillStyle='#0B192C';g.fillRect(0,ty,W,th);g.fillStyle='#F59E0B';g.globalAlpha=.9;for(let x=off-per;x<W+per;x+=per){g.beginPath();g.moveTo(x,ty+th);g.lineTo(x+per/2,ty+th);g.lineTo(x+per/2+th,ty);g.lineTo(x+th,ty);g.closePath();g.fill();}g.restore();break;}
    case 'shapes':{const cx=isV?W*.8:W*.82,cy=isV?H*.26:H*.5,R=isV?22*cq:16*cq;g.translate(cx,cy);g.rotate(t*.25);const gr=g.createLinearGradient(-R,-R,R,R);gr.addColorStop(0,st.acc);gr.addColorStop(1,st.acc2);g.strokeStyle=gr;g.lineWidth=R*.12;g.globalAlpha=.85;g.setLineDash([R*.5,R*.18]);g.beginPath();g.arc(0,0,R,0,7);g.stroke();g.setLineDash([]);g.rotate(-t*.6);g.globalAlpha=.5;g.lineWidth=R*.02;g.strokeStyle='#fff';g.strokeRect(-R*.75,-R*.75,R*1.5,R*1.5);break;}
    case 'aurora':{ for(let k=0;k<3;k++){ const ph_=t*.35+k*1.7, y0=H*(.62+.09*k), y1=H*(.28+.1*k); const gr=g.createLinearGradient(isV?0:W*.42,0,W,0); gr.addColorStop(0,hexA(st.acc,0)); gr.addColorStop(.45,hexA(st.acc,.55-.12*k)); gr.addColorStop(1,hexA(st.acc2,.6-.12*k));
        g.strokeStyle=gr; g.lineWidth=(.18-.04*k)*cq*(isV?1.6:1); g.shadowColor=st.acc2; g.shadowBlur=1.2*cq; const x0=isV?-W*.05:W*.42, yy0=isV?H*(.86+.04*k):H*(.92+.05*k), yy1=isV?H*(.70+.05*k):H*(.38+.1*k); g.beginPath(); g.moveTo(x0,yy0+Math.sin(ph_)*2*cq); g.bezierCurveTo(x0+(W-x0)*.35,yy0-H*.04+Math.cos(ph_)*3*cq,x0+(W-x0)*.7,yy1+H*.08+Math.sin(ph_*1.3)*3*cq,W*1.05,yy1+Math.cos(ph_)*2*cq); g.stroke(); }
      g.shadowBlur=0; g.globalAlpha=.035; g.fillStyle='#fff'; GRAIN.forEach(([a,b,c])=>g.fillRect(a*W,b*H,c*.2*cq+.5,c*.2*cq+.5)); break;}
    case 'strobe':{const p=(t%2.4)/2.4;g.fillStyle=st.acc;g.globalAlpha=.28;g.save();g.translate(-W*.3+p*W*1.6,0);g.transform(1,0,-.4,1,0,0);g.fillRect(0,0,1.2*cq,H);g.restore();
      let fl=0;CUES.forEach(c=>{const d=t-c.t;if(d>=0&&d<.18&&!idle)fl=Math.max(fl,1-d/.18);});if(fl>0){g.globalAlpha=fl*.18;g.fillStyle='#fff';g.fillRect(0,0,W,H);}
      g.globalAlpha=.08;g.fillStyle='#fff';for(let i=0;i<W;i+=4*cq)for(let j=0;j<H;j+=4*cq){g.fillRect(i,j,.25*cq,.25*cq);}break;}
    case 'rules':{g.strokeStyle=hexA(st.fg,.35);g.lineWidth=.12*cq;const y1=u*7.4,y2=H-u*3.6;g.beginPath();g.moveTo(u*2.6,y1);g.lineTo(W-u*2.6,y1);g.moveTo(u*2.6,y2);g.lineTo(W-u*2.6,y2);g.stroke();
      g.fillStyle=hexA(st.fg,.6);g.font=F(600,u*1.1,true);g.textBaseline='middle';g.textAlign='center';g.fillText('— BARUNSESANG HOSPITAL —',W/2,H-u*2.2);g.textAlign='left';break;}
    case 'grid':{g.strokeStyle='rgba(0,0,0,.08)';g.lineWidth=.1*cq;for(let i=1;i<12;i++){const x=W*i/12;g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke();}for(let j=1;j<(isV?20:7);j++){const y=H*j/(isV?20:7);g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}break;}
    case 'neongrid':{const hy=isV?H*.8:H*.8;
      { // static retro sun: horizontal slices with widening gaps (no overlay boxes), half below the horizon
        const sr=isV?17*cq:10*cq, sx=isV?W*.5:W*.84, cy_=hy-sr*.62, pulse=.85+.15*Math.sin(t*.8);
        g.save(); const halo=g.createRadialGradient(sx,cy_,sr*.6,sx,cy_,sr*2.1); halo.addColorStop(0,`rgba(255,80,150,${.35*pulse})`); halo.addColorStop(1,'rgba(255,80,150,0)'); g.fillStyle=halo; g.fillRect(sx-sr*2.2,cy_-sr*2.2,sr*4.4,sr*4.4); g.restore();
        g.save(); g.beginPath(); g.rect(0,0,W,hy); g.clip(); g.beginPath(); g.arc(sx,cy_,sr,0,7); g.clip();
        const sg=g.createLinearGradient(0,cy_-sr,0,cy_+sr); sg.addColorStop(0,'#FFE36E'); sg.addColorStop(.45,'#FF9A5A'); sg.addColorStop(1,'#FF2E88'); g.fillStyle=sg;
        const top_=cy_-sr, splitY=cy_-sr*.08; g.fillRect(sx-sr,top_,sr*2,splitY-top_);
        let y=splitY, gap=sr*.03, band=sr*.13; while(y<cy_+sr){ y+=gap; g.fillRect(sx-sr,y,sr*2,band); y+=band; gap*=1.28; band*=.86; }
        g.restore(); }
g.save();g.beginPath();g.rect(0,hy,W,H-hy);g.clip();g.strokeStyle=st.acc2;g.lineWidth=.15*cq;g.shadowColor=st.acc2;g.shadowBlur=.8*cq;g.globalAlpha=.5;
      for(let i=-14;i<=14;i++){g.beginPath();g.moveTo(W/2+i*2*cq,hy);g.lineTo(W/2+i*14*cq,H);g.stroke();}
      const off=(t*.5)%1;for(let k=0;k<10;k++){const z=(k+off)/10,y=hy+(H-hy)*Math.pow(z,2.2);g.globalAlpha=.75*z;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}g.restore();
      const hg=g.createLinearGradient(0,hy-2*cq,0,hy+2*cq);hg.addColorStop(0,'rgba(255,46,136,0)');hg.addColorStop(.5,'rgba(255,46,136,.55)');hg.addColorStop(1,'rgba(255,46,136,0)');g.fillStyle=hg;g.fillRect(0,hy-2*cq,W,4*cq);break;}
    case 'blobs':BLOBS.forEach(b=>{const x=b.x*W+Math.sin(t*.5+b.ph)*3*cq,y=b.y*H+Math.cos(t*.4+b.ph)*2.5*cq,s=b.s*cq*(isV?1.6:1);g.save();g.translate(x,y);g.rotate(t*.2+b.ph);g.globalAlpha=.75;g.fillStyle=b.c;if(b.sq){rr(g,-s/2,-s/2,s,s,s*.3);g.fill();}else{g.beginPath();g.arc(0,0,s/2,0,7);g.fill();}g.restore();});break;
    case 'letterbox':{const p=idle?1:eoc(cl(t/1)),bh=H*(isV?.06:.1)*p;g.fillStyle='#000';g.fillRect(0,0,W,bh);g.fillRect(0,H-bh,W,bh);
      g.globalAlpha=.06;g.fillStyle='#fff';const fr=Math.floor(t*24);GRAIN.forEach(([a,b,c],i)=>{const x=((a+hash(fr+i))%1)*W,y=((b+hash(fr*3+i))%1)*H;g.fillRect(x,y,c*.25*cq+.5,c*.25*cq+.5);});
      g.globalAlpha=1;const rg=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.7);rg.addColorStop(0,'rgba(0,0,0,0)');rg.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=rg;g.fillRect(0,0,W,H);break;}
  }
  g.restore();
}
/* ---------- header ---------- */
function drawHeader(g,W,H,t,S,A,st,u,cq,live,forcePill){
  const solid=forcePill||!!(A.bg&&A.bg.naturalWidth);
  const dt=t-CT.header,p=cl(dt/.75),e=dt<0?0:eoc(p); if(e<=0)return;
  const mode=forcePill&&st.header==='plain'?'pill':st.header; const dept=(S.dept||'').trim(); const logo=A.logo&&A.logo.naturalWidth?A.logo:null;
  g.save(); g.globalAlpha=e;
  if(mode==='bar'){const hh=u*6;g.translate(0,-(1-e)*1.1*hh);g.save();g.shadowColor='rgba(0,0,0,.3)';g.shadowBlur=2*cq;g.shadowOffsetY=.4*cq;g.fillStyle='rgba(255,255,255,.97)';g.fillRect(0,0,W,hh);g.restore();
    const lg=g.createLinearGradient(0,0,W,0);lg.addColorStop(0,st.acc);lg.addColorStop(1,st.layout==='lower'?'#1e40af':st.acc2);g.fillStyle=lg;g.fillRect(0,hh,W,u*.45);
    if(logo){const lh=u*3.5;g.drawImage(logo,u*2.2,(hh-lh)/2,lh*logo.naturalWidth/logo.naturalHeight,lh);}
    let rx=W-u*2.2;
    if(dept){g.font=F(800,u*1.35);const tw=g.measureText(dept).width,bw=tw+u*2.2,bh=u*1.35*1.25+u*.9;rr(g,rx-bw,(hh-bh)/2,bw,bh,bh/2);g.fillStyle='#eef2f7';g.fill();g.fillStyle='#1e293b';g.textBaseline='middle';g.fillText(dept,rx-bw+u*1.1,hh/2+u*.05);rx-=bw+u*.9;}
    if(live){g.font=F(900,u*1.15);const tw=g.measureText('ON AIR').width,dot=u*.7,bw=u*1.8+dot+u*.5+tw,bh=u*1.15*1.2+u*.8,bx=rx-bw,by=(hh-bh)/2;rr(g,bx,by,bw,bh,u*.5);g.fillStyle='#EF4444';g.fill();g.fillStyle=`rgba(255,255,255,${(t%1)<.5?1:.3})`;g.beginPath();g.arc(bx+u*.9+dot/2,hh/2,dot/2,0,7);g.fill();g.fillStyle='#fff';g.textBaseline='middle';g.fillText('ON AIR',bx+u*.9+dot+u*.5,hh/2+u*.05);}
  } else {
    const y0=(st.deco==='letterbox'?H*.1:0)+u*1.7; g.translate(0,-(1-e)*2*cq);
    if(logo){const lh=u*(mode==='pill'?3:3.3),lw=lh*logo.naturalWidth/logo.naturalHeight;
      if(mode==='pill'){const ph=lh+u*1.6;g.save();g.shadowColor='rgba(0,0,0,.25)';g.shadowBlur=1.5*cq;rr(g,u*2.2,y0,lw+u*2.4,ph,ph/2);g.fillStyle='rgba(255,255,255,.96)';g.fill();g.restore();g.drawImage(logo,u*3.4,y0+u*.8,lw,lh);}
      else g.drawImage(logo,u*2.6,y0+u*.3,lw,lh);}
    if(dept){g.font=F(700,u*1.3);g.textBaseline='middle';const tw=g.measureText(dept).width,bh=u*3.2,cy=y0+(mode==='pill'?(u*3+u*1.6)/2:u*1.95);
      if(solid){ g.font=F(800,u*1.4); const tw2=g.measureText(dept).width, bh2=u*3+u*1.6, bw2=tw2+u*4.2, bx=W-u*2.2-bw2, by=cy-bh2/2;
        g.save(); g.shadowColor='rgba(0,0,0,.28)'; g.shadowBlur=1.5*cq; rr(g,bx,by,bw2,bh2,bh2/2); g.fillStyle='rgba(255,255,255,.96)'; g.fill(); g.restore();
        g.fillStyle=st.acc==='#FFD60A'?'#111':st.acc; g.beginPath(); g.arc(bx+u*1.6,cy,u*.45,0,7); g.fill();
        g.fillStyle='#1e293b'; g.fillText(dept,bx+u*2.6,cy+u*.05); }
      else if(st.light){g.fillStyle=st.fg2;g.textAlign='right';g.fillText(dept,W-u*2.6,cy);g.fillStyle=st.acc;g.fillRect(W-u*2.6-tw-u*1.6,cy-u*.12,u*.9,u*.24);g.textAlign='left';}
      else{rr(g,W-u*2.2-tw-u*2.2,cy-bh/2,tw+u*2.2,bh,bh/2);g.fillStyle='rgba(255,255,255,.12)';g.fill();g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=u*.1;g.stroke();g.fillStyle='#fff';g.fillText(dept,W-u*2.2-tw-u*1.1,cy+u*.05);}}
  }
  g.restore();
}
/* ---------- hero (left layouts, no bg image) ---------- */
function drawHero(g,W,H,t,S,st,cq,u,isV,idle,outA,ic){
  const hs=isV?44*cq:25*cq,hx=isV?W/2:W-7*cq-hs/2,hy=isV?16*cq+hs/2:H/2+2.5*cq;
  withAnim(g,anim(st.motion,'hero',t-CT.icon,cq),hx,hy,outA,()=>{
    const R=hs/2;
    if(st.hero==='glow'){const rg=g.createRadialGradient(hx,hy,0,hx,hy,R*1.4);rg.addColorStop(0,hexA(st.acc,.45));rg.addColorStop(.39,hexA(st.acc,.12));rg.addColorStop(.5,hexA(st.acc,0));g.fillStyle=rg;g.beginPath();g.arc(hx,hy,R*1.4,0,7);g.fill();
      [0,1.5].forEach(off=>{const p=idle?.5:((t+off)%3)/3,s=idle?1:.7+.6*p,a=idle?.5:.9*(1-p);g.save();g.globalAlpha*=a;g.strokeStyle=hexA(st.acc2,.75);g.lineWidth=.28*cq;g.beginPath();g.arc(hx,hy,R*.8*s,0,7);g.stroke();g.restore();});
      const is=hs*.44;g.shadowColor=st.acc;g.shadowBlur=1.6*cq;drawIcon(g,ic.d,hx-is/2,hy-is/2,is,'#fff',1.6);}
    else if(st.hero==='ring'){const gr=g.createLinearGradient(hx-R,hy-R,hx+R,hy+R);gr.addColorStop(0,st.acc);gr.addColorStop(1,st.acc2);g.fillStyle=gr;g.globalAlpha*=.95;g.beginPath();g.arc(hx,hy,R*.62,0,7);g.fill();const is=hs*.36;drawIcon(g,ic.d,hx-is/2,hy-is/2,is,'#fff',1.8);}
    else if(st.hero==='num'){g.font=F(800,hs*.9,true);g.textAlign='center';g.textBaseline='middle';g.fillStyle=hexA(st.acc,.12);g.fillText('01',hx,hy);g.textAlign='left';const is=hs*.3;drawIcon(g,ic.d,hx-is/2,hy-is/2,is,st.acc,1.4);}
  });
}
/* ---------- content column renderer (left / center / card / split) ---------- */
function drawColumn(g,W,H,t,S,st,cq,u,isV,idle,outA,ic,col){
  const fam=st.motion, serif=st.font==='serif', tw=st.tw||900, tz=st.tsz||1, center=col.align==='center';
  let fT=u*(isV?4.4:4.7)*tz, f1=u*2.5, f2=u*2.15, fF=u*1.65, fK=u*1.5;
  const x0=col.x0, cw=col.cw, AX=x=>center?x0+(cw-x)/2:x0; // x for block width
  let tLines; ({size:fT,lines:tLines}=fitWrap(g,z=>F(tw,z,serif),S.title,cw,fT)); g.font=F(tw,fT,serif); const lhT=fT*1.22;
  const boxy=st.hl==='pill'||st.hl==='block', hp=boxy?.75*f1:.3*f1; let s1; ({size:f1,lines:s1}=fitWrap(g,z=>F(800,z),S.sub1,cw-2*hp,f1)); g.font=F(800,f1); const lh1=f1*(boxy?2.0:1.38);
  g.font=F(500,f2); const s2=wrap(g,S.sub2,cw); const lh2=f2*1.42;
  const items=[[ICON.calendar.d,S.when],[ICON.pin.d,S.where]].filter(x=>x[1]&&x[1].trim());
  g.font=F(600,fF); const isz=u*2.1,igap=u*.6,padX=u*1.7,padY=u*1.1,bdr=u*.5,rowH=fF*1.3,rowGap=u*.6,colGap=u*2.4;
  const iw=items.map(([,s])=>isz+igap+g.measureText(s).width), sumW=iw.reduce((a,b)=>a+b,0)+colGap*Math.max(0,iw.length-1);
  const oneRow=sumW+padX*2+bdr<=cw, rows=items.length?(oneRow?1:items.length):0;
  const footW=items.length?Math.min(cw,(oneRow?sumW:Math.max(...iw))+padX*2+bdr):0, footH=rows?rows*rowH+(rows-1)*rowGap+padY*2:0;
  const blocks=[['top',u*6],['title',tLines.length*lhT]]; if(s1.length)blocks.push(['sub1',s1.length*lh1]); if(s2.length)blocks.push(['sub2',s2.length*lh2]); if(rows)blocks.push(['foot',u*1.3+footH]);
  const gap=u*1.25, total=blocks.reduce((a,b)=>a+b[1],0)+gap*(blocks.length-1);
  let y=col.top!=null?col.top:col.cy-total/2;
  if(col.onLayout) col.onLayout(y,total);
  const light=!!st.light;
  for(const [k,h] of blocks){
    if(k==='top'){
      const s=u*6; g.font=F(800,fK); const dept=(S.dept||'').trim(), tag=st.tag;
      let kw,kh=fK*1.25+u*1.1; const label=st.kicker==='label';
      const tagW=g.measureText(tag).width, depW=dept?g.measureText(dept).width:0;
      if(label){g.font=F(800,fK*.92);kw=u*3+g.measureText(tag).width+(dept?u*1.2+g.measureText(dept).width:0);}
      else kw=u*2.8+tagW+(dept?depW+fK*.6+g.measureText('·').width:0);
      const rowW=s+u*1.3+kw, rx=AX(rowW);
      withAnim(g,anim(fam,'icon',t-CT.icon,cq),rx+s/2,y+s/2,outA,()=>{
        if(light){rr(g,rx,y,s,s,u*1.5);g.fillStyle=hexA(st.acc,.12);g.fill();drawIcon(g,ic.d,rx+s*.21,y+s*.21,s*.58,st.acc,2);}
        else{g.save();g.shadowColor=hexA(st.acc,.7);g.shadowBlur=3*u;const gg=g.createLinearGradient(rx,y,rx+s,y+s);gg.addColorStop(0,st.acc);gg.addColorStop(1,st.acc2);g.fillStyle=gg;rr(g,rx,y,s,s,u*1.5);g.fill();g.restore();drawIcon(g,ic.d,rx+s*.21,y+s*.21,s*.58,st.onAcc&&st.acc==='#FFD60A'?'#111':'#fff',2);}
      });
      const kx=rx+s+u*1.3, ky=y+(s-kh)/2, b={x:kx,y:ky,w:kw,h:kh,p:u};
      withAnim(g,anim(fam,'kicker',t-CT.kicker,cq),kx+kw/2,ky+kh/2,outA,()=>{
        g.textBaseline='middle'; const cy=ky+kh/2+fK*.04;
        if(label){g.font=F(800,fK*.92);g.fillStyle=st.acc;g.fillRect(kx,cy-u*.12,u*2,u*.24);g.fillText(tag,kx+u*3,cy);if(dept){g.fillStyle=st.fg2;g.font=F(600,fK*.92);g.fillText(dept,kx+u*3+g.measureText(tag).width*1.0+u*1.4,cy);}return;}
        rr(g,kx,ky,kw,kh,kh/2);
        let c1,c2;
        if(st.kicker==='solid'){g.fillStyle=st.acc;g.fill();c1=st.onAcc||'#fff';c2=hexA(c1==='#111'?'#111111':'#ffffff',.8);}
        else if(st.kicker==='outline'){g.lineWidth=u*.2;g.strokeStyle=st.acc;g.stroke();c1=st.fg;c2=st.acc;}
        else{g.fillStyle=light?'rgba(0,0,0,.05)':'rgba(255,255,255,.12)';g.fill();g.lineWidth=u*.12;g.strokeStyle=light?'rgba(0,0,0,.12)':'rgba(255,255,255,.3)';g.stroke();c1=st.fg;c2=light?st.acc:st.acc2;}
        if(fam==='pulse'&&!idle&&t>CT.kicker+.6){const pp=.5-.5*Math.cos(2*Math.PI*(t-CT.kicker-.6)/1.1);g.save();g.globalAlpha*=.3*pp;g.lineWidth=u*1.6*pp;g.strokeStyle=st.acc;rr(g,kx,ky,kw,kh,kh/2);g.stroke();g.restore();}
        g.font=F(800,fK); let tx=kx+u*1.4; if(dept){g.fillStyle=c1;g.fillText(dept,tx,cy);tx+=depW+fK*.3;g.fillStyle=c2;g.fillText('·',tx,cy);tx+=g.measureText('·').width+fK*.3;} g.fillStyle=dept?c2:c1; g.fillText(tag,tx,cy);
      },b);
    } else if(k==='title'){
      g.font=F(tw,fT,serif); g.textBaseline='middle'; let ci=0, wi=0;
      const glowU=fam==='pulse'&&!idle&&t>CT.title+1.3?.5-.5*Math.cos(2*Math.PI*(t-CT.title-1.3)/1.3):0;
      const words=(S.title||'').split(/\s+/).filter(Boolean), lastWord=words[words.length-1];
      let clip=1; if(fam==='wipe'){const d=t-CT.title;clip=d<0?0:eox(cl(d/.7));}
      if(clip>0){ g.save(); if(clip<1){g.beginPath();g.rect(x0-u,y-u,(cw+2*u)*clip,h+2*u);g.clip();}
      tLines.forEach((ln,li)=>{
        const cy=y+li*lhT+lhT/2, chars=[...ln], lw=g.measureText(ln).width, lx=AX(lw); let inWord=false, wordStr='', wStart=0;
        const wordsInLine=ln.split(' '); let wcount=0; const charWord=[]; let wIdx=wi; chars.forEach((ch,i)=>{ if(ch===' '){wIdx++;charWord.push(-1);} else charWord.push(wIdx); });
        chars.forEach((ch,i)=>{
          const idx=ci++; if(ch===' ')return;
          const cx0=lx+g.measureText(chars.slice(0,i).join('')).width, cwid=g.measureText(ch).width;
          const a=chAnim(fam,t-CT.title,idx,charWord[i],chars.length); if(!a)return;
          g.save(); g.globalAlpha*=a.a*outA; g.translate(cx0+cwid/2+a.dx*fT,cy+a.ty*fT); g.scale(a.s,a.s);
          if(glowU>.02){g.shadowColor=`rgba(239,68,68,${.95*glowU})`;g.shadowBlur=2.2*cq*glowU;}
          else if(st.hl==='glow'||st.bg==='neon'){g.shadowColor=hexA(st.acc,.55);g.shadowBlur=.6*cq;}
          else if(!light){g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=1.8*cq;g.shadowOffsetY=.3*cq;}
          let col_=st.fg; if(st.accentWord&&words.length>1){const wordsArr=ln.split(' ');let acc=0,wn=-1;for(let q=0,pos=0;q<wordsArr.length;q++){if(i>=pos&&i<pos+wordsArr[q].length){wn=q;break;}pos+=wordsArr[q].length+1;} if(li===tLines.length-1&&wn===wordsArr.length-1)col_=st.acc;}
          g.fillStyle=col_; g.fillText(ch,-cwid/2,0); g.restore();
        });
        wi=charWord.length?Math.max(...charWord)+1:wi;
      });
      g.restore(); }
    } else if(k==='sub1'){
      g.font=F(800,f1); const bw=Math.max(...s1.map(l=>g.measureText(l).width))+2*hp, bx=center?AX(bw):(boxy?x0:x0-hp);
      withAnim(g,anim(fam,'sub1',t-CT.sub1,cq),bx+bw/2,y+h/2,outA,()=>{
        g.font=F(800,f1); g.textBaseline='middle';
        s1.forEach((ln,i)=>{const ly=y+i*lh1, w=g.measureText(ln).width, lx=center?AX(w+2*hp):(boxy?x0:x0-hp), tx=lx+hp, cy=ly+lh1/2;
          switch(st.hl){
            case 'marker':g.fillStyle=hexA(st.acc,.6);g.fillRect(lx,ly+lh1*.6,w+2*hp,lh1*.4);g.fillStyle=st.fg;break;
            case 'color':g.fillStyle=st.acc;break;
            case 'gradtext':{const gr=g.createLinearGradient(tx,0,tx+w,0);gr.addColorStop(0,st.acc);gr.addColorStop(1,st.acc2);g.fillStyle=gr;break;}
            case 'underline':g.fillStyle=st.acc;g.fillRect(tx,ly+lh1*.86,w,u*.22);g.fillStyle=st.fg;break;
            case 'glow':g.shadowColor=hexA(st.acc,.5);g.shadowBlur=.5*cq;g.fillStyle='#7DF9FF';break;
            case 'pill':rr(g,lx,ly+lh1*.11,w+2*hp,lh1*.78,lh1*.39);g.fillStyle=st.acc;g.fill();g.fillStyle=st.onAcc||'#fff';break;
            case 'block':g.fillStyle=st.acc;g.fillRect(lx,ly+lh1*.11,w+2*hp,lh1*.78);g.fillStyle=st.onAcc||'#111';break;
          }
          g.fillText(ln,tx,cy+f1*.03); g.shadowBlur=0;
        });
      },{x:bx,y,w:bw,h,p:u});
    } else if(k==='sub2'){
      g.font=F(500,f2); const bw=Math.max(...s2.map(l=>g.measureText(l).width)), bx=AX(bw);
      withAnim(g,anim(fam,'sub2',t-CT.sub2,cq),bx+bw/2,y+h/2,outA,()=>{g.font=F(500,f2);g.textBaseline='middle';g.fillStyle=st.fg2;s2.forEach((ln,i)=>{const w=g.measureText(ln).width;g.fillText(ln,AX(w),y+i*lh2+lh2/2);});},{x:bx,y,w:bw,h,p:u});
    } else if(k==='foot'){
      const fy=y+u*1.3, fx=AX(footW);
      withAnim(g,anim(fam,'foot',t-CT.foot,cq),fx+footW/2,fy+footH/2,outA,()=>{
        g.save(); rr(g,fx,fy,footW,footH,u*.8); g.fillStyle=light?'rgba(0,0,0,.05)':'rgba(255,255,255,.1)'; g.fill(); g.clip(); g.fillStyle=light?st.acc:st.acc2; g.fillRect(fx,fy,bdr,footH); g.restore();
        g.font=F(600,fF); g.textBaseline='middle'; let ix=fx+bdr+padX, iy=fy+padY;
        items.forEach(([d,s],i)=>{ if(!oneRow&&i>0){ix=fx+bdr+padX;iy+=rowH+rowGap;}
          drawIcon(g,d,ix,iy+(rowH-isz)/2,isz,light?st.acc:st.acc2,2); g.fillStyle=st.fg; g.save(); g.beginPath(); g.rect(fx,fy,footW-padX*.5,footH); g.clip(); g.fillText(s,ix+isz+igap,iy+rowH/2+fF*.04); g.restore(); ix+=iw[i]+colGap; });
      },{x:fx,y:fy,w:footW,h:footH,p:u});
    }
    y+=h+gap;
  }
}
/* ---------- news lower-third ---------- */
function drawNews(g,W,H,t,S,st,cq,u,isV,idle,outA,ic){
  const m=isV?5*cq:5*cq, cw=W-2*m, base=isV?H*.5:H*.5;
  // hero tile
  withAnim(g,anim('fade','hero',t-CT.icon,cq),0,0,outA,()=>{const s=isV?30*cq:16*cq,x=isV?W/2-s/2:W-m-s,y=isV?H*.16:H*.16;rr(g,x,y,s,s,s*.12);const gr=g.createLinearGradient(x,y,x+s,y+s);gr.addColorStop(0,'#1e3a8a');gr.addColorStop(1,'#0B2A5B');g.fillStyle=gr;g.fill();g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=.2*cq;g.stroke();drawIcon(g,ic.d,x+s*.25,y+s*.25,s*.5,'#fff',1.8);});
  const tagH=u*4, fK=u*1.7; let y=base;
  // tag + dept
  withAnim(g,anim('wipe','kicker',t-CT.kicker,cq),0,0,outA,()=>{g.font=F(900,fK);g.textBaseline='middle';const tg=st.tag,tw=g.measureText(tg).width,bw=tw+u*4.2;g.fillStyle=st.acc;g.fillRect(m,y,bw,tagH);g.fillStyle=`rgba(255,255,255,${(t%1)<.5?1:.35})`;g.beginPath();g.arc(m+u*1.4,y+tagH/2,u*.5,0,7);g.fill();g.fillStyle='#fff';g.fillText(tg,m+u*2.6,y+tagH/2);
    const dept=(S.dept||'').trim();if(dept){g.font=F(700,fK*.9);const dw=g.measureText(dept).width+u*2.4;g.fillStyle='#0B2A5B';g.fillRect(m+bw,y,dw,tagH);g.fillStyle='#fff';g.fillText(dept,m+bw+u*1.2,y+tagH/2);}},{x:m,y,w:cw,h:tagH,p:0});
  y+=tagH;
  let fT=u*(isV?3.9:4)*1, tl; ({size:fT,lines:tl}=fitWrap(g,z=>F(900,z),S.title,cw-u*4,fT)); g.font=F(900,fT); const lh=fT*1.3, th=tl.length*lh+u*1.6;
  withAnim(g,anim('wipe','title',t-CT.title,cq),0,0,outA,()=>{g.fillStyle='#fff';g.fillRect(m,y,cw,th);g.fillStyle=st.acc;g.fillRect(m,y,u*.6,th);g.font=F(900,fT);g.textBaseline='middle';g.fillStyle='#0B2A5B';tl.forEach((ln,i)=>g.fillText(ln,m+u*2,y+u*.8+i*lh+lh/2));},{x:m,y,w:cw,h:th,p:0});
  y+=th;
  let f1=u*2.2, s1; ({size:f1,lines:s1}=fitWrap(g,z=>F(700,z),S.sub1,cw-u*4,f1)); g.font=F(700,f1); const lh1=f1*1.4, h1=s1.length?s1.length*lh1+u*1.2:0;
  if(h1)withAnim(g,anim('wipe','sub1',t-CT.sub1,cq),0,0,outA,()=>{g.fillStyle='rgba(11,42,91,.92)';g.fillRect(m,y,cw*.86,h1);g.font=F(700,f1);g.textBaseline='middle';g.fillStyle='#fff';s1.forEach((ln,i)=>g.fillText(ln,m+u*2,y+u*.6+i*lh1+lh1/2));},{x:m,y,w:cw,h:h1,p:0});
  y+=h1+u*1.2;
  const f2=u*1.9; g.font=F(500,f2); const s2=wrap(g,S.sub2,cw-u*2);
  if(s2.length)withAnim(g,anim('slide','sub2',t-CT.sub2,cq),0,0,outA,()=>{g.font=F(500,f2);g.textBaseline='middle';g.fillStyle=st.fg2;s2.forEach((ln,i)=>g.fillText(ln,m+u*2,y+i*f2*1.4+f2*.7));});
  // ticker
  const kh=u*4, ky=H-kh; const dt=t-CT.foot;
  if(dt>=0){const a=cl(dt/.4)*outA; g.save(); g.globalAlpha=a; g.fillStyle='#0B2A5B'; g.fillRect(0,ky,W,kh); g.fillStyle=st.acc; g.font=F(900,u*1.5); g.textBaseline='middle'; const lb='안내', lw=g.measureText(lb).width+u*3; g.fillRect(0,ky,lw,kh); g.fillStyle='#fff'; g.fillText(lb,u*1.5,ky+kh/2);
    const msg=[S.when,S.where,S.sub2].filter(x=>x&&x.trim()).join('   ●   ')+'   ●   '; g.font=F(600,u*1.6); const mw=g.measureText(msg).width||1; const sp=10*cq; let off=W-((dt*sp)%(mw+W*0));
    g.beginPath(); g.rect(lw,ky,W-lw,kh); g.clip(); let x=lw+((-(dt*sp))%mw)+ (dt*sp<W-lw? (W-lw)-dt*sp + ((dt*sp)%mw):0); x=lw+(W-lw)-dt*sp; while(x<lw-mw)x+=mw; for(let xx=x;xx<W;xx+=mw)g.fillText(msg,xx,ky+kh/2); g.restore();}
}
/* ---------- template frame ---------- */
function drawTemplate(g,W,H,t,S,A,st){
  const isV=S.ratio==='916', cq=W/100, u=cq*(isV?1.85:1), idle=S.status==='idle', live=S.status==='playing'||S.status==='rendering';
  let ph=idle?.25:t/LOOP; if(!idle&&A.loopIdx%2===1)ph=1-ph; const ke=eio(cl(ph)), sc=1.02+.15*ke, ox=W*.62, oy=H*.42;
  g.save(); g.translate(ox-.026*W*ke,oy-.016*H*ke); g.scale(sc,sc); g.translate(-ox,-oy);
  const hasBg=A.bg&&A.bg.naturalWidth;
  if(hasBg){const iw=A.bg.naturalWidth,ih=A.bg.naturalHeight,r=Math.max(W/iw,H/ih);g.drawImage(A.bg,(W-iw*r)/2,(H-ih*r)/2,iw*r,ih*r);} else drawBg(g,W,H,t,st,cq,u,isV);
  g.restore();
  if(hasBg){const center=st.layout!=='left'&&st.layout!=='split';const sh=(isV||center)?g.createLinearGradient(0,0,0,H):g.createLinearGradient(0,0,W,0);const c=st.light?'245,245,247':'6,15,30';
    const stops=isV?[[0,.25],[.3,.4],[.45,.9],[1,.96]]:center?[[0,.55],[.5,.75],[1,.85]]:[[0,.94],[.42,.8],[.78,.25],[1,.1]];stops.forEach(([p,a])=>sh.addColorStop(p,`rgba(${c},${a})`));g.fillStyle=sh;g.fillRect(0,0,W,H);}
  else if(st.bg==='hospital'){const sh=isV?g.createLinearGradient(0,0,0,H):g.createLinearGradient(0,0,W,0);(isV?[[0,.25],[.25,.35],[.42,.88],[1,.96]]:[[0,.94],[.42,.78],[.78,.18],[1,.05]]).forEach(([p,a])=>sh.addColorStop(p,`rgba(6,15,30,${a})`));g.fillStyle=sh;g.fillRect(0,0,W,H);}
  drawDeco(g,W,H,t,st,cq,u,isV,idle);
  if(st.bg==='neon'){const cx=W/2,cy_=isV?H*.5:H*.46,rg=g.createRadialGradient(cx,cy_,0,cx,cy_,Math.max(W,H)*.55);rg.addColorStop(0,'rgba(8,3,26,.72)');rg.addColorStop(.6,'rgba(8,3,26,.45)');rg.addColorStop(1,'rgba(8,3,26,0)');g.fillStyle=rg;g.fillRect(0,0,W,H);}
  const outA=(S.endFade!==false&&t>=CT.out)?1-cl((t-CT.out)/.8):1, outY=-(1-outA)*1.5*cq, ic=ICON[S.icon]||ICON.cross;
  g.save(); g.translate(0,outY);
  const hh=u*6, safeTop=st.header==='bar'?hh:u*6.4;
  if(st.layout==='lower'){ drawNews(g,W,H,t,S,st,cq,u,isV,idle,outA,ic); }
  else if(st.layout==='left'){ if(st.hero&&!hasBg)drawHero(g,W,H,t,S,st,cq,u,isV,idle,outA,ic);
    drawColumn(g,W,H,t,S,st,cq,u,isV,idle,outA,ic,isV?((st.hero&&!hasBg)?{align:'left',x0:7*cq,cw:W-14*cq,top:68*cq}:{align:'left',x0:7*cq,cw:W-14*cq,cy:H*.54}):{align:'left',x0:6*cq,cw:58*cq,cy:safeTop+(H-safeTop-u*4)/2}); }
  else if(st.layout==='center'){ const top=st.deco==='letterbox'?H*.1:0; drawColumn(g,W,H,t,S,st,cq,u,isV,idle,outA,ic,{align:'center',x0:isV?7*cq:12*cq,cw:isV?W-14*cq:76*cq,cy:st.bg==='neon'?(isV?H*.47:H*.45):(isV?H*.55:safeTop+(H-safeTop-top)/2+top*.2)}); }
  else if(st.layout==='card'){ const cw=isV?W-20*cq:68*cq, x0=(W-cw)/2;
    drawColumn(g,W,H,t,S,st,cq,u,isV,idle,outA,ic,{align:'left',x0,cw,cy:isV?H*.56:safeTop+(H-safeTop)/2,onLayout:(y,total)=>{
      const pad=u*3, bx=x0-pad, by=y-pad, bw=cw+pad*2, bh=total+pad*2, o=anim('rise','card',t-(CT.kicker-.45),cq);
      withAnim(g,o,bx+bw/2,by+bh/2,outA,()=>{g.save();g.shadowColor='rgba(40,40,80,.18)';g.shadowBlur=4*cq;g.shadowOffsetY=1*cq;rr(g,bx,by,bw,bh,u*2);g.fillStyle='rgba(255,255,255,.5)';g.fill();g.restore();
        g.save();rr(g,bx,by,bw,bh,u*2);g.clip();const sc_=smallBg(W,H,t,st,cq,u,isV);g.imageSmoothingQuality='high';g.drawImage(sc_,0,0,W,H);g.fillStyle='rgba(255,255,255,.55)';g.fillRect(bx,by,bw,bh);g.restore();
        rr(g,bx,by,bw,bh,u*2);g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=.15*cq;g.stroke();});}}); }
  else if(st.layout==='medsplit'){
    const px=isV?5*cq:54*cq, py_=isV?u*6.6:safeTop+u*1.6, pw=isV?W-10*cq:W-px-5*cq, phh=isV?H*.4:H-py_-u*3.4;
    withAnim(g,anim('rise','card',t-(CT.kicker-.5),cq),px+pw/2,py_+phh/2,outA,()=>{
      const gr=g.createLinearGradient(px,py_,px+pw,py_+phh); gr.addColorStop(0,'#E3F6F5'); gr.addColorStop(1,'#C9ECEA'); rr(g,px,py_,pw,phh,u*2.4); g.fillStyle=gr; g.fill();
      g.save(); rr(g,px,py_,pw,phh,u*2.4); g.clip(); g.strokeStyle='rgba(14,159,154,.10)'; g.lineWidth=.12*cq; for(let i=1;i<10;i++){g.beginPath();g.moveTo(px+pw*i/10,py_);g.lineTo(px+pw*i/10,py_+phh);g.stroke();}
      g.fillStyle='rgba(14,159,154,.22)'; [[.15,.2],[.85,.18],[.12,.8],[.88,.78],[.5,.1]].forEach(([a,b])=>{const x=px+pw*a,y=py_+phh*b,s=1.1*cq*(isV?1.5:1);g.fillRect(x-s/2,y-s*.15,s,s*.3);g.fillRect(x-s*.15,y-s/2,s*.3,s);}); g.restore();
    });
    const cx=px+pw/2, cyy=py_+phh/2, R=Math.min(pw,phh)*.3;
    withAnim(g,anim('rise','hero',t-CT.icon,cq),cx,cyy,outA,()=>{
      [1.45,1.85].forEach((k,i)=>{const p=idle?.5:((t*.4+i*.5)%1); g.save(); rr(g,px,py_,pw,phh,u*2.4); g.clip(); g.globalAlpha*=idle?.35:.5*(1-p); g.strokeStyle=st.acc; g.lineWidth=.2*cq; g.beginPath(); g.arc(cx,cyy,R*(k-.25+.5*p),0,7); g.stroke(); g.restore();});
      g.save(); g.shadowColor='rgba(11,110,106,.25)'; g.shadowBlur=3*cq; g.shadowOffsetY=.8*cq; g.fillStyle='#fff'; g.beginPath(); g.arc(cx,cyy,R,0,7); g.fill(); g.restore();
      const is=R*1.05; drawIcon(g,ic.d,cx-is/2,cyy-is/2,is,st.acc,1.6);
    });
    drawColumn(g,W,H,t,S,st,cq,u,isV,idle,outA,ic,isV?{align:'left',x0:7*cq,cw:W-14*cq,top:H*.5}:{align:'left',x0:6*cq,cw:44*cq,cy:safeTop+(H-safeTop)/2});
  }
  else if(st.layout==='split'){ const pd=t-CT.kicker+.5, pe=idle?1:eox(cl(pd/.45));
    if(isV){const ph_=H*.4*pe;g.fillStyle=st.acc;g.fillRect(0,0,W,ph_);if(pe>.6){const s=26*cq;drawIcon(g,ic.d,W-7*cq-s,H*.4-7*cq-s,s,'#fff',1.6);g.font=F(900,u*3.2);g.fillStyle='#fff';g.textBaseline='alphabetic';g.fillText(st.tag,7*cq,H*.4-7*cq);}}
    else{const pw=36*cq*pe;g.fillStyle=st.acc;g.fillRect(0,0,pw,H);if(pe>.6){const s=13*cq;drawIcon(g,ic.d,6*cq,H*.3,s,'#fff',1.6);g.font=F(900,u*4.4);g.fillStyle='#fff';g.textBaseline='alphabetic';g.fillText(st.tag,6*cq,H*.82);g.font=F(700,u*1.3);g.fillText('BARUNSESANG HOSPITAL',6*cq,H*.82+u*2.6);}}
    drawColumn(g,W,H,t,S,st,cq,u,isV,idle,outA,ic,isV?{align:'left',x0:7*cq,cw:W-14*cq,top:H*.45}:{align:'left',x0:42*cq,cw:52*cq,cy:safeTop+(H-safeTop)/2}); }
  g.restore();
  drawHeader(g,W,H,t,S,A,st,u,cq,live&&st.header==='bar',false);
}
/* ---------- poster chapter frame ---------- */
function edgeStrip(img,which){const key='_edge_'+which;if(img[key])return img[key];const c=document.createElement('canvas');c.width=96;c.height=24;const g=c.getContext('2d');const sh=Math.max(1,Math.round(img.naturalHeight*.005));const sy=which==='top'?0:img.naturalHeight-sh;g.imageSmoothingQuality='high';g.drawImage(img,0,sy,img.naturalWidth,sh,0,0,96,24);img[key]=c;return c;}
function posterComp(img,W,H,availH,fits,m,ph){
  const key=[W,H,fits,m].join('x'); if(img._comp&&img._comp.key===key)return img._comp.c;
  const iw=img.naturalWidth, ih=img.naturalHeight, c=document.createElement('canvas'); c.width=W; c.height=Math.round(fits?H:ph); const g=c.getContext('2d');
  const pad=fits?(H-ph)/2:0;
  if(fits){ // clean fill: robust (median) colour of the edge band in 3 zones, blended horizontally -> text/specks never streak
    const band=Math.max(3,Math.round(ih*.03));
    const zones=(sy)=>{const t=document.createElement('canvas');t.width=60;t.height=10;const tg=t.getContext('2d');tg.drawImage(img,0,sy,iw,band,0,0,60,10);const d=tg.getImageData(0,0,60,10).data;
      return [0,1,2].map(z=>{const R=[],G=[],B=[];for(let y=0;y<10;y++)for(let x=z*20;x<z*20+20;x++){const i=(y*60+x)*4;R.push(d[i]);G.push(d[i+1]);B.push(d[i+2]);}const md=a=>{a.sort((p,q)=>p-q);return a[a.length>>1];};return `rgb(${md(R)},${md(G)},${md(B)})`;});};
    const zt=zones(m), zb=zones(ih-m-band);
    const fillZ=(z,y,h)=>{const gr=g.createLinearGradient(0,0,W,0);gr.addColorStop(0,z[0]);gr.addColorStop(.5,z[1]);gr.addColorStop(1,z[2]);g.fillStyle=gr;g.fillRect(0,y,W,h);};
    fillZ(zt,0,pad+2); fillZ(zb,pad+ph-2,H-(pad+ph)+2);
    g.drawImage(img,0,m,iw,ih-2*m,0,pad,W,ph);
    // feather the seams with the same clean colour so no line shows
    const fz=Math.max(3,Math.round(H*.01));
    for(let j=0;j<fz;j++){ g.globalAlpha=1-(j+.5)/fz; fillZ(zt,pad+j,1); fillZ(zb,pad+ph-j-1,1); } g.globalAlpha=1;
  } else g.drawImage(img,0,m,iw,ih-2*m,0,pad,W,ph);
  img._comp={key,c}; return c;
}
function posterBg(img,W,H){
  const key=W+'x'+H; if(img._bg&&img._bg.key===key)return img._bg.c;
  const c=document.createElement('canvas'); c.width=Math.max(2,Math.round(W/6)); c.height=Math.max(2,Math.round(H/6)); const g=c.getContext('2d');
  const r=Math.max(c.width/img.naturalWidth,c.height/img.naturalHeight); g.filter='blur(6px)'; g.drawImage(img,(c.width-img.naturalWidth*r)/2,(c.height-img.naturalHeight*r)/2,img.naturalWidth*r,img.naturalHeight*r); g.filter='none';
  img._bg={key,c}; return c;
}
function drawPoster(g,W,H,t,S,A,st,TL){
  const P=A.poster, img=P.img, iw=img.naturalWidth, ih=img.naturalHeight, isV=S.ratio==='916', cq=W/100, u=cq*(isV?1.85:1), idle=S.status==='idle', live=S.status==='playing'||S.status==='rendering';
  const tt=idle?(isV?TL.arrive[0]+1:TL.starts[0]+1.6):t;
  const bc=posterBg(img,W,H), z=1.12+.04*Math.sin(tt*.2); g.save(); g.translate(W/2,H/2); g.scale(z,z); g.drawImage(bc,-W/2,-H/2,W,H); g.restore();
  g.fillStyle=st.light?'rgba(20,24,34,.38)':'rgba(6,12,24,.5)'; g.fillRect(0,0,W,H);
  const vg=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.75); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,.45)'); g.fillStyle=vg; g.fillRect(0,0,W,H);
  const hh=u*6, capOn=P.caption&&(S.title||'').trim(), capH=capOn?u*6.4:0, deptOn=!!(S.dept||'').trim();
  const top=isV?0:hh+u*4.2, bottom=isV?H-capH:H-u*4.2-capH, availH=bottom-top;
  const outA=(S.endFade!==false&&tt>=TL.outT)?1-cl((tt-TL.outT)/.8):1, n=P.chapters.length;
  /* card = shadow + white base + image. Fully opaque it is drawn directly; while fading it is first flattened into an
     offscreen layer and that layer is faded as one piece (otherwise the white base bleeds through the half-transparent image = white flicker) */
  const card=(sx,sy,sw,sh,dx,dy,dw,dh,alpha,radius)=>{ if(alpha<=0)return;
    const paint=(c,x,y,sh_)=>{ c.save(); if(sh_){c.shadowColor='rgba(0,0,0,.5)'; c.shadowBlur=3*cq; c.shadowOffsetY=1*cq;} const ins=1.5; rr(c,x+ins,y+ins,dw-2*ins,dh-2*ins,Math.max(0,radius-ins)); c.fillStyle='#fff'; c.fill(); c.shadowColor='transparent'; rr(c,x,y,dw,dh,radius); c.clip(); /* white base inset 1.5px so its anti-aliased rim stays hidden under the image (no shimmering white line while zooming) */ c.drawImage(img,sx,sy,sw,sh,x,y,dw,dh); c.restore(); };
    if(alpha>=.999){ paint(g,dx,dy,true); return; }
    const ks=Math.max(1,Math.abs(g.getTransform().a)), pd=6*cq, lw=Math.ceil((dw+2*pd)*ks), lh=Math.ceil((dh+2*pd)*ks); let L=drawPoster._layer; if(!L){L=drawPoster._layer=document.createElement('canvas');}
    if(L.width<lw||L.height<lh){L.width=Math.max(L.width,lw);L.height=Math.max(L.height,lh);} const lg=L.getContext('2d'); lg.setTransform(1,0,0,1,0,0); lg.clearRect(0,0,lw,lh); lg.setTransform(ks,0,0,ks,0,0);
    paint(lg,pd,pd,true); lg.setTransform(1,0,0,1,0,0); g.save(); g.globalAlpha=alpha; g.drawImage(L,0,0,lw,lh,dx-pd,dy-pd,lw/ks,lh/ks); g.restore(); };
  let active=0;
  if(!isV){
    const availW=W-24*cq;
    for(let i=0;i<n;i++){
      const si=TL.starts[i], nx=i<n-1?TL.starts[i+1]:Infinity; if(tt<si-.01||tt>nx+.7)continue; if(tt>=si)active=i;
      const [a0,a1]=P.chapters[i], sy=a0*ih, sh=Math.max(2,(a1-a0)*ih), k=Math.min(availW/iw,availH/sh), zoom=1+.035*cl((tt-si)/3.6), dw=iw*k*zoom, dh=sh*k*zoom;
      const p=cl((tt-si)/.75), q=tt>nx?cl((tt-nx)/.6):0; let e=eoc(p), ty=(1-e)*7*cq-eoc(q)*7*cq, tx=0, sc=1, al=Math.min(1,p*1.6)*(1-q)*outA;
      if(st.motion==='bounce'||st.motion==='pop'){sc=.85+.15*eob(p);} else if(st.motion==='cut'){tx=(1-eox(p))*10*cq-eox(q)*10*cq;ty=0;} else if(st.motion==='kinetic'||st.motion==='pulse'){sc=1.25-.25*eob(p);ty=0;}
      const cx=W/2+tx, cy=top+availH/2+ty; g.save(); g.translate(cx,cy); g.scale(sc,sc); card(0,sy,iw,sh,-dw/2,-dh/2,dw,dh,al,u*1.2); g.restore();
    }
    // chapter indicator
    const ia=cl((tt-TL.starts[0])/.6)*outA; if(ia>0){ g.save(); g.globalAlpha=ia; const dx=W-5*cq, gap=u*2.2, y0=top+availH/2-(n-1)*gap/2;
      for(let i=0;i<n;i++){const on=i===active;g.fillStyle=on?st.acc:'rgba(255,255,255,.45)';rr(g,dx-(on?.35:.25)*cq,y0+i*gap-(on?1.1:.25)*cq,(on?.7:.5)*cq,(on?2.2:.5)*cq,.35*cq);g.fill();}
      g.font=F(800,u*1.3); g.textBaseline='middle'; g.fillStyle='#fff'; g.textAlign='right'; g.fillText(`${String(active+1).padStart(2,'0')} / ${String(n).padStart(2,'0')}`,W-4.2*cq,H-u*2.2-capH); g.textAlign='left'; g.restore(); }
  } else {
    /* 9:16: full-bleed poster (outer border rows trimmed) + clean edge-colour fill, chapters fade in one by one */
    const m=Math.round(ih*.012), sh0=ih-2*m, k=W/iw, ph=sh0*k, fits=ph<=availH, maxS=Math.max(0,ph-availH);
    const cy=f=>Math.min(ph,Math.max(0,(f*ih-m)*k));                       // chapter fraction -> poster px
    const comp=posterComp(img,W,H,availH,fits,m,ph);                       // cached composite (fills + poster)
    const offY=fits?0:(top-0), padTop=fits?(H-ph)/2:0;
    // chapters fade in, in place, top -> bottom (crisp edges, no wipe); top fill rides with ch1, bottom fill with the last chapter
    const starts=P.chapters.map((c,i)=>i===0?0:padTop+cy(c[0])), ends=P.chapters.map((c,i)=>i===n-1?comp.height:padTop+cy(c[1]));
    const al_=P.chapters.map((c,i)=>eoc(cl((tt-(TL.arrive[i]-.5))/1.0)));
    for(let i=0;i<n;i++){ if(tt>=TL.arrive[i]-.5)active=i; }
    let cam=0; if(!fits){ const cs=ends.map(e=>Math.min(maxS,Math.max(0,e-availH))); cam=cs[0]; for(let i=1;i<n;i++){ const p=eio(cl((tt-(TL.arrive[i]-.6))/1.0)); cam=cam+(cs[i]-cam)*p; } }
    g.save(); g.globalAlpha=outA; const dy=fits?0:-cam;
    for(let i=0;i<n;i++){ const y0=Math.max(0,Math.round(starts[i])), y1=Math.min(comp.height,Math.round(ends[i])), hh_=y1-y0; if(al_[i]<=0||hh_<=0)continue;
      const off=(1-al_[i])*H*.03; g.save(); g.globalAlpha*=al_[i]; g.beginPath(); g.rect(0,y0+dy,W,hh_); g.clip(); g.drawImage(comp,0,y0,W,hh_,0,y0+dy-off,W,hh_); g.restore(); }
    g.restore();
  }
  if(capOn){ const d=tt-1.1; if(d>0){ const a=cl(d/.6)*outA, m=isV?5*cq:8*cq, y=H-capH-u*.6, w=W-2*m; g.save(); g.globalAlpha=a; g.translate(0,(1-eoc(cl(d/.6)))*2*cq);
    rr(g,m,y,w,capH-u*.6,u*.9); g.fillStyle='rgba(8,14,28,.72)'; g.fill(); g.fillStyle=st.acc; g.fillRect(m,y,u*.5,capH-u*.6);
    g.font=F(800,u*2); g.textBaseline='middle'; g.fillStyle='#fff'; const ln=wrap(g,S.title,w-u*4)[0]||''; g.fillText(ln,m+u*2,y+(capH-u*.6)/2); g.restore(); } }
  if(!isV) drawHeader(g,W,H,tt,S,A,st,u,cq,live&&st.header==='bar',true);
  else if(deptOn){ const dt=tt-CT.header, e=dt<0?0:eoc(cl(dt/.75)); if(e>0){ const dept=S.dept.trim(); g.save(); g.globalAlpha=e*outA; g.font=F(800,u*1.4); g.textBaseline='middle'; const tw=g.measureText(dept).width, bh=u*3.6, bw=tw+u*4.2, bx=W-u*2-bw, by=u*1.6-(1-e)*2*cq;
    g.save(); g.shadowColor='rgba(0,0,0,.28)'; g.shadowBlur=1.5*cq; rr(g,bx,by,bw,bh,bh/2); g.fillStyle='rgba(255,255,255,.96)'; g.fill(); g.restore();
    g.fillStyle=st.acc==='#FFD60A'?'#111':st.acc; g.beginPath(); g.arc(bx+u*1.6,by+bh/2,u*.45,0,7); g.fill(); g.fillStyle='#1e293b'; g.fillText(dept,bx+u*2.6,by+bh/2+u*.05); g.restore(); } }
  if(!idle&&tt<1){ g.fillStyle=`rgba(0,0,0,${(1-eoc(cl(tt/1))).toFixed(3)})`; g.fillRect(0,0,W,H); }
}
function drawFrame(g,W,H,t,S,A,TL){
  if(A.preview&&S.status!=='playing'&&S.status!=='rendering'){ const pv=A.preview; g.save(); g.setTransform(1,0,0,1,0,0); g.fillStyle='#1b1b1b'; g.fillRect(0,0,W,H);
    const pad=Math.min(W,H)*.05, k=Math.min((W-2*pad)/pv.width,(H-2*pad)/pv.height), dw=pv.width*k, dh=pv.height*k, x=(W-dw)/2, y=(H-dh)/2;
    g.shadowColor='rgba(0,0,0,.6)'; g.shadowBlur=Math.min(W,H)*.03; g.drawImage(pv,x,y,dw,dh); g.shadowColor='transparent';
    g.font=F(700,Math.max(10,Math.min(W,H)*.022)); g.fillStyle='rgba(255,255,255,.55)'; g.textAlign='right'; g.textBaseline='bottom'; g.fillText(`포스터 미리보기 · ${pv.width}×${pv.height}`,W-pad*.4,H-pad*.25); g.restore(); return; }
  const st=STYLES[S.style]||STYLES.trust;
  g.save(); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,W,H); g.fillStyle='#04101f'; g.fillRect(0,0,W,H);
  if(TL.elements&&A.poster&&A.poster.elems) drawPosterMotion(g,W,H,t,S,A,st,TL); else if(A.poster&&A.poster.img&&A.poster.img.naturalWidth&&TL.poster) drawPoster(g,W,H,t,S,A,st,TL); else drawTemplate(g,W,H,t,S,A,st);
  g.restore();
}

/* ================================================================ POSTER CHAPTER DETECTION */
function detectCuts(img,n){
  const w=120, h=Math.max(8,Math.round(img.naturalHeight*w/img.naturalWidth)); const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); g.drawImage(img,0,0,w,h);
  const d=g.getImageData(0,0,w,h).data, x0=Math.floor(w*.05), x1=Math.floor(w*.95), feat=[], std=[];
  for(let y=0;y<h;y++){ let r=0,gg=0,b=0,N=0; for(let x=x0;x<x1;x++){const i=(y*w+x)*4;r+=d[i];gg+=d[i+1];b+=d[i+2];N++;} r/=N*255;gg/=N*255;b/=N*255; let v=0; for(let x=x0;x<x1;x++){const i=(y*w+x)*4;v+=(Math.abs(d[i]/255-r)+Math.abs(d[i+1]/255-gg)+Math.abs(d[i+2]/255-b))/3;} feat.push([r,gg,b]); std.push(v/N*1.25); }
  const sm=feat.map((_,i)=>{let s=[0,0,0],m=0;for(let j=Math.max(0,i-3);j<=Math.min(h-1,i+3);j++){s[0]+=feat[j][0];s[1]+=feat[j][1];s[2]+=feat[j][2];m++;}return s.map(v=>v/m);});
  const P=[[0,0,0]],P2=[0]; sm.forEach((f,i)=>{P.push([P[i][0]+f[0],P[i][1]+f[1],P[i][2]+f[2]]);P2.push(P2[i]+f[0]*f[0]+f[1]*f[1]+f[2]*f[2]);});
  const cost=(i,j)=>{const m=j-i,s=[P[j][0]-P[i][0],P[j][1]-P[i][1],P[j][2]-P[i][2]];return (P2[j]-P2[i])-(s[0]*s[0]+s[1]*s[1]+s[2]*s[2])/m;};
  let minL=Math.max(2,Math.floor(h*.12)); if(n*minL>h)minL=Math.max(1,Math.floor(h/n));
  const INF=1e18, D=[], B=[]; for(let s=0;s<=n;s++){D.push(new Float64Array(h+1).fill(INF));B.push(new Int32Array(h+1));} D[0][0]=0;
  for(let s=1;s<=n;s++) for(let j=s*minL;j<=h;j++){ if(s<n&&j>h-minL)continue; const pen=j<h?10*std[j]:0; for(let i=(s-1)*minL;i<=j-minL;i++){const v=D[s-1][i]+cost(i,j)+pen; if(v<D[s][j]){D[s][j]=v;B[s][j]=i;}} }
  let cuts=[], j=h; for(let s=n;s>0;s--){const i=B[s][j];cuts.push(i);j=i;} cuts=cuts.sort((a,b)=>a-b).slice(1);
  const gap=std.map(v=>v<.02); const out=[]; let prev=0;
  for(const cu of cuts){ let y=cu; while(y>0&&gap[y-1])y--; const bandEnd=y; let y2=bandEnd; while(y2>0&&!gap[y2-1]&&bandEnd-y2<h*.07)y2--;
    let moved=cu;
    if(y2>0&&gap[y2-1]&&bandEnd-y2<h*.06&&y2-prev>minL){ const avg=(a,b)=>{let s=[0,0,0];for(let q=a;q<b;q++){s[0]+=feat[q][0];s[1]+=feat[q][1];s[2]+=feat[q][2];}return s.map(v=>v/Math.max(1,b-a));};
      const band=avg(y2,bandEnd), above=avg(prev,y2), dd=Math.max(...band.map((v,q)=>Math.abs(v-above[q]))); if(dd>.25){let gg2=y2;while(gg2>0&&gap[gg2-1])gg2--;moved=Math.floor((gg2+y2)/2);} }
    out.push(moved); prev=moved; }
  return out.map(v=>Math.round(v/h*1000)/1000);
}
const cutsToChapters=cuts=>{const b=[0,...cuts,1];return b.slice(0,-1).map((v,i)=>[v,b[i+1]]);};

/* ================================================================ UI */
const Svg=({d,sw=2,...p})=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" {...p}><path d={d}/></svg>;
const IC={loop:'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3',once:'M5 12h11M12 7l5 5-5 5M20 5v14',play:'M7 4.5v15l12-7.5z',pause:'M8 5v14M16 5v14',start:'M6 5v14M19 5L9 12l10 7z',fs:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',fsx:'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',film:'M4 4h16v16H4zM4 9h16M4 15h16M9 4v5M15 4v5M9 15v5M15 15v5',upload:'M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',dl:'M12 4v12M7 11l5 5 5-5M4 20h16',x:'M6 6l12 12M18 6L6 18',check:'M5 12.5l4.5 4.5L19 7.5',edit:'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',layers:'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5'};
function Group({title,right,children,open:o0=true}){const [o,setO]=useState(o0);return(<div className="grp" data-tour={title}><div className="grp-h" onClick={()=>setO(!o)}><svg className={`chev ${o?'o':''}`} viewBox="0 0 10 10"><path d="M3 1.5L7 5 3 8.5" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg>{title}{right&&<span className="grp-r">{right}</span>}</div>{o&&<div className="grp-b">{children}</div>}</div>);}

function Timeline({tl,onSeek,phRef,fillRef}){
  const ref=useRef(null); const pos=e=>{const r=ref.current.getBoundingClientRect();return cl((e.clientX-r.left)/r.width)*tl.dur;};
  const step=tl.dur>16?1:.5, ticks=[]; for(let s=0;s<=tl.dur+1e-6;s+=step)ticks.push(Math.round(s*10)/10);
  return(<div className="tl" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);onSeek(pos(e));}} onPointerMove={e=>{if(e.buttons&1)onSeek(pos(e));}}>
    <div className="tl-in" ref={ref}>
      <div className="ruler">{ticks.map(s=><div key={s} className={`tick ${s%1===0?'mj':''}`} style={{left:(s/tl.dur*100)+'%'}}>{s%(tl.dur>16?2:1)===0&&<span>{s}s</span>}</div>)}</div>
      <div className="track"><div className="fill" ref={fillRef}/>{tl.cues.map(c=><div key={c.k} className={`mk ${c.k==='out'?'out':''}`} style={{left:(c.t/tl.dur*100)+'%'}} title={`${c.t.toFixed(2)}s · ${c.label}`}><i/></div>)}</div>
      <div className="phd" ref={phRef}/>
    </div></div>);
}

function ApplyModal({img,url,name,init,onCancel,onApply}){
  const portrait=img.naturalHeight/img.naturalWidth>1.15;
  const [mode,setMode]=useState(init&&init.mode||(portrait?'poster':'bg'));
  const [cuts,setCuts]=useState(()=>init&&init.cuts||detectCuts(img,portrait?3:2));
  const [caption,setCaption]=useState(init?!!init.caption:false);
  const box=useRef(null), drag=useRef(-1);
  const move=e=>{ if(drag.current<0)return; const r=box.current.getBoundingClientRect(); let v=cl((e.clientY-r.top)/r.height); const i=drag.current, lo=(i>0?cuts[i-1]:0)+.04, hi=(i<cuts.length-1?cuts[i+1]:1)-.04; v=Math.min(hi,Math.max(lo,v)); setCuts(c=>c.map((x,j)=>j===i?Math.round(v*1000)/1000:x)); };
  const addCh=()=>{const b=[0,...cuts,1];let bi=0,bl=0;for(let i=0;i<b.length-1;i++){if(b[i+1]-b[i]>bl){bl=b[i+1]-b[i];bi=i;}}if(bl<.1||cuts.length>=7)return;setCuts([...cuts,Math.round((b[bi]+b[bi+1])/2*1000)/1000].sort((a,b)=>a-b));};
  const delCh=()=>{if(!cuts.length)return;const b=[0,...cuts,1];let bi=0,bl=9;for(let i=0;i<b.length-1;i++){if(b[i+1]-b[i]<bl){bl=b[i+1]-b[i];bi=i;}}const rm=Math.min(cuts.length-1,Math.max(0,bi===b.length-2?bi-1:bi));setCuts(cuts.filter((_,i)=>i!==rm));};
  const segs=cutsToChapters(cuts);
  return(<div className="modal amodal" onPointerMove={move} onPointerUp={()=>drag.current=-1}>
    <div className="mcard">
      <div className="mh"><img src={LOGO} style={{height:20,background:'#fff',borderRadius:4,padding:'2px 6px'}}/>이미지로 영상 제작<small>{name}</small></div>
      <div className="abody">
        <div className="aprev" ref={box}>
          <img src={url} draggable={false}/>
          {mode==='poster'&&segs.map(([a,b],i)=><div key={'s'+i} className={`aseg ${i%2?'odd':''}`} style={{top:(a*100)+'%',height:((b-a)*100)+'%'}}><span>{i+1}</span></div>)}
          {mode==='poster'&&cuts.map((c,i)=><div key={'c'+i} className="acut" style={{top:(c*100)+'%'}} onPointerDown={e=>{e.preventDefault();drag.current=i;}}><i>↕ 경계 {i+1}</i></div>)}
        </div>
        <div className="aside">
          <h3>이 이미지로 영상을 제작하시겠습니까?</h3>
          <p className="d">적용 방식을 고르고, 포스터라면 챕터 경계선을 드래그해서 조정하세요.</p>
          <div className="modes">
            <button className={`modec ${mode==='poster'?'on':''}`} onClick={()=>setMode('poster')}><span className="rd"/><span><b>포스터 챕터 모션</b><small>포스터를 위에서 아래로 챕터별로 보여줍니다. 가로형은 챕터마다 장면 전환, 세로형은 끊김 없이 연속 스크롤됩니다.</small></span></button>
            <button className={`modec ${mode==='bg'?'on':''}`} onClick={()=>setMode('bg')}><span className="rd"/><span><b>배경 이미지로 사용</b><small>이미지를 배경(카메라 줌인)으로 깔고, 입력한 텍스트를 그 위에 모션그래픽으로 얹습니다.</small></span></button>
          </div>
          {mode==='poster'&&<>
            <label className="f" style={{marginTop:0}}>챕터 구성 ({segs.length}개) · 자동 감지 결과</label>
            <div className="chlist">{segs.map(([a,b],i)=><div key={i}><span><b>챕터 {i+1}</b></span><span>{Math.round(a*100)}% ~ {Math.round(b*100)}%</span></div>)}</div>
            <div className="chtools">
              <button className="btn" onClick={()=>setCuts(detectCuts(img,Math.max(2,segs.length)))}>자동 감지</button>
              <button className="btn" onClick={addCh}>+ 챕터 추가</button>
              <button className="btn" onClick={delCh} disabled={!cuts.length}>− 챕터 삭제</button>
            </div>
            <label className="chk-row" style={{marginTop:12}}><input type="checkbox" checked={caption} onChange={e=>setCaption(e.target.checked)}/>하단 자막 표시 (메인 타이틀 문구 사용)</label>
            <div className="howto"><b>가로형</b> 챕터 1 → 2 → 3 순서로 한 장면씩 확대해서 전환<br/><b>세로형</b> 장면 전환 없이 위에서 아래로 연속 스크롤 (챕터마다 잠시 멈춤)<br/>러닝타임은 챕터 수에 맞춰 자동으로 정해집니다.</div>
          </>}
        </div>
      </div>
      <div className="mf"><span className="fn">취소하면 기존 화면이 그대로 유지됩니다.</span><button className="btn" onClick={onCancel}>취소</button><button className="btn cta" onClick={()=>onApply({mode,cuts,caption})}><Svg d={IC.check}/>적용</button></div>
    </div></div>);
}

function RenderModal({r,recCanvas,progRef,pctRef,onCancel,onClose,onDownload,eng}){
  const host=useRef(null); const [lotto,setLotto]=useState(()=>drawNums()); const [shown,setShown]=useState(0);
  useEffect(()=>{ if(r.phase==='rendering'&&host.current&&recCanvas&&!host.current.contains(recCanvas)){while(host.current.firstChild)host.current.removeChild(host.current.firstChild);host.current.appendChild(recCanvas);} },[r.phase,recCanvas]);
  useEffect(()=>{ setShown(0); const ts=[]; for(let i=0;i<7;i++) ts.push(setTimeout(()=>{setShown(i+1);eng.ball(i);},800+i*300)); ts.push(setTimeout(()=>eng.fanfare(),800+7*300+150)); return()=>ts.forEach(clearTimeout); },[lotto.id]);
  const conf=useMemo(()=>Array.from({length:44},(_,i)=>({l:(i%2?84:0)+Math.random()*16,d:2.5+Math.random()*3,dl:-Math.random()*5,c:['#FBC400','#69C8F2','#FF7272','#B0D840','#10B981','#60A5FA'][i%6]})),[]);
  const isV=r.H>r.W, done=r.phase==='done';
  return(<div className="modal"><div className="mcard">
    <div className="mh"><img src={LOGO} style={{height:20,background:'#fff',borderRadius:4,padding:'2px 6px'}}/>비디오 파일로 만들기<small>Media Export</small></div>
    <div className="mb">
      <div className={`mrow ${isV?'v':''}`}>
        <div className="recbox">{done?<video src={r.purl||r.url} controls autoPlay muted loop playsInline/>:<div className="rechost" ref={host}/>}{!done&&<span className="recbadge"><i/>REC</span>}</div>
        <div className="minfo">{r.phase==='error'?<div className="mwarn">{r.msg}</div>:<>
          <div className="pct"><span ref={pctRef}>{done?'100%':'0%'}</span><small>{done?'완료':'영상 제작 중…'}</small></div>
          <div className="pbar"><i ref={progRef} style={done?{width:'100%'}:null}/></div>
          <dl className="kv" style={{marginTop:6}}><dt>형식</dt><dd>{r.fmt}</dd><dt>해상도</dt><dd>{r.W} × {r.H}</dd><dt>프레임</dt><dd>30 fps</dd><dt>길이</dt><dd>{r.dur.toFixed(1)}초</dd>{done&&<><dt>파일 크기</dt><dd>{(r.size/1048576).toFixed(1)} MB</dd></>}</dl>
          {r.ext!=='mp4'&&<div className="mwarn">이 브라우저는 MP4 녹화를 지원하지 않아 WebM으로 저장됩니다. 최신 Chrome을 사용하면 MP4로 저장됩니다.</div>}
          {!done&&<div style={{fontSize:10.5,color:'var(--dim)',lineHeight:1.45}}>실시간으로 녹화하므로 영상 길이만큼 걸립니다. 창을 다른 탭으로 전환하지 마세요.</div>}</>}
        </div>
      </div>
      <div className="lotto">
        {done&&conf.map((c,i)=><span key={i} className="cf" style={{left:c.l+'%',background:c.c,animationDuration:c.d+'s',animationDelay:c.dl+'s'}}/>)}
        {done?<div className="done"><h2>기다리시는 동안 <em>오늘의 추천 번호</em>를 드립니다</h2><p>오늘 하루도 행복한 하루 되세요</p></div>
             :<div><span className="ltag">⏳ 잠시만 기다려 주세요 · 영상을 만드는 중입니다</span><div className="lmsg">그동안 오늘의 추천 번호를 뽑아 드릴게요</div></div>}
        <div className="balls">{lotto.main.map((n,i)=>i<shown?<div key={'m'+i+lotto.id} className="ball" style={{'--bc':ballColor(n)}}>{n}</div>:<div key={'e'+i} className="ball empty"/>)}
          <span className={`plus ${shown>=7?'':'hide'}`}>+</span>{shown>=7?<div key={'b'+lotto.id} className="ball bonus" style={{'--bc':ballColor(lotto.bonus)}}>{lotto.bonus}</div>:<div className="ball empty"/>}</div>
        <button className="btn" onClick={()=>setLotto(drawNums())}>🔄 다시 추첨</button>
        <div className="disc">※ 재미를 위한 비매품 이벤트이며 실제 복권과는 무관합니다.</div>
      </div>
    </div>
    <div className="mf"><span className="fn">{done?r.name:r.phase==='error'?'':'저장 파일명: '+r.name}</span>
      {r.phase==='rendering'&&<button className="btn" onClick={onCancel}>제작 취소</button>}
      {done&&<button className="btn cta" onClick={onDownload}><Svg d={IC.dl}/>다시 다운로드</button>}
      {r.phase!=='rendering'&&<button className="btn" onClick={onClose}>닫기</button>}</div>
  </div></div>);
}


/* ================================================================ PROMPT PANEL */

/* ================================================================ USER MUSIC (upload + window picker) */
const fmtT=v=>{v=Math.max(0,v);const m=Math.floor(v/60),x=Math.floor(v%60);return `${m}:${String(x).padStart(2,'0')}`;};
function analyzeTrack(buf){
  const ch=[buf.getChannelData(0)].concat(buf.numberOfChannels>1?[buf.getChannelData(1)]:[]), N=buf.length, B=480, peaks=new Float32Array(B);
  for(let b=0;b<B;b++){let mx=0;const a=Math.floor(b*N/B),z=Math.floor((b+1)*N/B),st=Math.max(1,Math.floor((z-a)/400));for(let i=a;i<z;i+=st){for(const c of ch){const v=Math.abs(c[i]);if(v>mx)mx=v;}}peaks[b]=mx;}
  const hop=Math.round(buf.sampleRate*.1), R=Math.ceil(N/hop), rms=new Float32Array(R);
  for(let r=0;r<R;r++){let s=0,n=0;const a=r*hop,z=Math.min(N,a+hop);for(let i=a;i<z;i+=4){const v=ch[0][i];s+=v*v;n++;}rms[r]=Math.sqrt(s/Math.max(1,n));}
  const pm=Math.max(...peaks)||1; for(let b=0;b<B;b++)peaks[b]/=pm;
  return {peaks,rms};
}
function findHighlight(m,len){ // window (len s) with the most sustained energy; small bias to start on a rise
  const r=m.rms, w=Math.max(1,Math.round(len/.1)), maxS=Math.max(0,r.length-w); if(maxS<=0)return 0;
  let s=0; for(let i=0;i<w;i++)s+=r[i]; let best=-1,bi=0;
  for(let i=0;i<=maxS;i++){ if(i>0)s+=r[i+w-1]-r[i-1]; const rise=(r[i+2]||0)-(r[Math.max(0,i-3)]||0); const sc=s/w+rise*.6; if(sc>best){best=sc;bi=i;} }
  return Math.min(m.dur-len,bi*.1);
}
function MusicPicker({music,setMusic,start,setStart,len,eng,onBusy}){
  const fRef=useRef(null), cvRef=useRef(null), wrapRef=useRef(null), headRef=useRef(null), pv=useRef(null), drag=useRef(null);
  const [err,setErr]=useState(''),[loading,setLoading]=useState(false),[prev,setPrev]=useState(false);
  const maxS=music?Math.max(0,music.dur-len):0, short=music&&music.dur<len+.05;
  const load=async f=>{ setErr(''); if(!f)return; if(!/^audio\//.test(f.type)&&!/\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(f.name||'')){setErr('MP3·WAV·M4A 음악 파일만 넣을 수 있습니다.');return;}
    setLoading(true); try{ const e=eng.current; e.init(); const ab=await f.arrayBuffer(); const buf=await new Promise((ok,no)=>{const pr=e.ctx.decodeAudioData(ab,ok,no); if(pr&&pr.then)pr.then(ok,no);});
      const an=analyzeTrack(buf); stopPrev(); setMusic({name:f.name,buf,dur:buf.duration,...an}); setStart(0); }
    catch(x){ setErr('이 음악 파일은 열 수 없습니다. MP3나 WAV로 저장해서 다시 넣어 주세요.'); } setLoading(false); };
  useEffect(()=>{ const c=cvRef.current; if(!c||!music)return; const dpr=Math.min(2,window.devicePixelRatio||1), W=c.clientWidth, H=c.clientHeight; c.width=W*dpr; c.height=H*dpr; const g=c.getContext('2d'); g.scale(dpr,dpr); g.clearRect(0,0,W,H);
    const P=music.peaks, n=P.length, bw=W/n; g.fillStyle='rgba(150,170,200,.55)'; for(let i=0;i<n;i++){const h=Math.max(1,P[i]*(H-4)); g.fillRect(i*bw,(H-h)/2,Math.max(1,bw-.6),h);} },[music]);
  const stopPrev=()=>{ const p=pv.current; pv.current=null; setPrev(false); if(p){ cancelAnimationFrame(p.raf); try{const n=p.ctx.currentTime;p.g.gain.cancelScheduledValues(n);p.g.gain.setValueAtTime(p.g.gain.value,n);p.g.gain.linearRampToValueAtTime(0,n+.12);p.s.stop(n+.15);}catch(e){} } if(headRef.current)headRef.current.style.display='none'; };
  useEffect(()=>()=>stopPrev(),[]);
  useEffect(()=>{ if(pv.current)stopPrev(); },[start,len,music]);
  const preview=()=>{ if(pv.current){stopPrev();return;} if(!music)return; onBusy&&onBusy(); const e=eng.current; e.init(); const ctx=e.ctx; if(ctx.state==='suspended'){e.userPaused=false;ctx.resume();}
    const s=ctx.createBufferSource(); s.buffer=music.buf; const g=ctx.createGain(); s.connect(g); g.connect(e.ui); const n=ctx.currentTime+.03, L=short?Math.min(len,music.dur):len, off=short?0:start;
    g.gain.setValueAtTime(0,n); g.gain.linearRampToValueAtTime(.8,n+.3); g.gain.setValueAtTime(.8,n+Math.max(.3,L-1)); g.gain.linearRampToValueAtTime(0,n+L); s.start(n,off); s.stop(n+L+.05);
    const p={s,g,ctx,t0:n,raf:0}; pv.current=p; setPrev(true); s.onended=()=>{ if(pv.current===p)stopPrev(); };
    const tick=()=>{ if(pv.current!==p)return; const el=headRef.current; if(el&&music){ const x=(off+Math.max(0,ctx.currentTime-n))/music.dur*100; el.style.display='block'; el.style.left=x+'%'; } p.raf=requestAnimationFrame(tick); }; p.raf=requestAnimationFrame(tick); };
  const toSec=ev=>{ const r=wrapRef.current.getBoundingClientRect(); return cl((ev.clientX-r.left)/r.width)*music.dur; };
  const down=ev=>{ if(!music||short)return; ev.preventDefault(); const t=toSec(ev); let s0=start;
    if(t<start||t>start+len){ s0=Math.max(0,Math.min(maxS,t-len/2)); setStart(s0); }
    drag.current={dx:t-s0}; wrapRef.current.setPointerCapture&&wrapRef.current.setPointerCapture(ev.pointerId); };
  const move=ev=>{ if(!drag.current)return; const t=toSec(ev); setStart(Math.round(Math.max(0,Math.min(maxS,t-drag.current.dx))*10)/10); };
  const up=()=>{ drag.current=null; };
  const left=music?(short?0:start/music.dur*100):0, width=music?Math.min(100,len/music.dur*100):0;
  return(<div className="mus">
    <input ref={fRef} type="file" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac" style={{display:'none'}} onChange={e=>{load(e.target.files[0]);e.target.value='';}}/>
    {!music?<button className="btn mus-add" disabled={loading} onClick={()=>fRef.current.click()}>{loading?'음악 불러오는 중…':'🎵 내 음악 넣기'}<small>MP3 · WAV · M4A</small></button>:<>
      <div className="mus-h"><b title={music.name}>🎵 {music.name}</b><span>{fmtT(music.dur)}</span></div>
      <div className={`mus-w ${short?'short':''}`} ref={wrapRef} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <canvas ref={cvRef}/>
        <div className="mus-sel" style={{left:left+'%',width:width+'%'}}/>
        <div className="mus-head" ref={headRef}/>
      </div>
      <div className="mus-t">{short?<span>곡이 영상({len.toFixed(1)}초)보다 짧아 처음부터 반복됩니다</span>:<span>사용 구간 <b>{fmtT(start)} ~ {fmtT(start+len)}</b> · 파란 창을 좌우로 끌어서 고르세요</span>}</div>
      <div className="mus-b">
        <button className="btn" onClick={preview}><Svg d={prev?IC.pause:IC.play}/>{prev?'멈춤':'구간 미리 듣기'}</button>
        {!short&&<button className="btn" onClick={()=>setStart(Math.round(findHighlight(music,len)*10)/10)}>✨ 하이라이트 자동 찾기</button>}
        <button className="btn" onClick={()=>fRef.current.click()}>다른 곡</button>
        <button className="btn" onClick={()=>{stopPrev();setMusic(null);}}>해제</button>
      </div>
      <div className="mus-n">자동 배경음악 대신 이 곡이 깔립니다 (효과음은 그대로). 유튜브 등 외부 게시 시 음원 저작권을 꼭 확인하세요.</div>
    </>}
    {err&&<div className="mus-e">{err}</div>}
  </div>);
}

/* ================================================================ PHOTO CROPPER (expert mode photo) */
const CROP_RATIOS=[['자유',0],['원본',-1],['1:1',1],['3:4 세로',3/4],['4:3 가로',4/3],['16:9',16/9]];
function PhotoCropper({img,init,onApply,onFull,onCancel}){
  const NW=img.naturalWidth, NH=img.naturalHeight, BW=Math.min(680,window.innerWidth*.86), BH=Math.min(440,window.innerHeight*.56), k=Math.min(BW/NW,BH/NH), DW=NW*k, DH=NH*k;
  const [rk,setRk]=useState(0), [c,setC]=useState(()=>init?{x:init.x*k,y:init.y*k,w:init.w*k,h:init.h*k}:{x:0,y:0,w:DW,h:DH});
  const drag=useRef(null), boxRef=useRef(null), MIN=24;
  const ratioOf=i=>{const r=CROP_RATIOS[i][1]; return r===-1?NW/NH:r;};
  const fitRatio=(i)=>{ const r=ratioOf(i); setRk(i); if(!r)return; setC(o=>{ const cx=o.x+o.w/2, cy=o.y+o.h/2; let w=o.w, h=w/r; if(h>DH){h=DH;w=h*r;} if(w>DW){w=DW;h=w/r;} if(h<MIN){h=MIN;w=h*r;} let x=cx-w/2, y=cy-h/2; x=Math.max(0,Math.min(DW-w,x)); y=Math.max(0,Math.min(DH-h,y)); return {x,y,w,h}; }); };
  const pt=e=>{const r=boxRef.current.getBoundingClientRect(); return {x:e.clientX-r.left,y:e.clientY-r.top};};
  const down=(e,mode)=>{ e.preventDefault(); e.stopPropagation(); drag.current={mode,p:pt(e),c0:{...c}}; boxRef.current.setPointerCapture&&boxRef.current.setPointerCapture(e.pointerId); };
  const move=e=>{ const d=drag.current; if(!d)return; const p=pt(e), dx=p.x-d.p.x, dy=p.y-d.p.y, o=d.c0, r=ratioOf(rk);
    if(d.mode==='move'){ setC({...o,x:Math.max(0,Math.min(DW-o.w,o.x+dx)),y:Math.max(0,Math.min(DH-o.h,o.y+dy))}); return; }
    // corner resize: opposite corner is the anchor
    const L=d.mode.includes('w'), T=d.mode.includes('n'); const ax=L?o.x+o.w:o.x, ay=T?o.y+o.h:o.y;
    let px=Math.max(0,Math.min(DW,p.x)), py=Math.max(0,Math.min(DH,p.y)); let w=Math.max(MIN,Math.abs(px-ax)), h=Math.max(MIN,Math.abs(py-ay));
    if(r){ if(w/h>r) w=h*r; else h=w/r; const mw=L?ax:DW-ax, mh=T?ay:DH-ay; if(w>mw){w=mw;h=w/r;} if(h>mh){h=mh;w=h*r;} }
    else { w=Math.min(w,L?ax:DW-ax); h=Math.min(h,T?ay:DH-ay); }
    setC({x:L?ax-w:ax,y:T?ay-h:ay,w,h}); };
  const up=()=>{drag.current=null;};
  const apply=()=>onApply({x:Math.round(c.x/k),y:Math.round(c.y/k),w:Math.max(1,Math.round(c.w/k)),h:Math.max(1,Math.round(c.h/k))});
  const reset=()=>{ setRk(0); setC({x:0,y:0,w:DW,h:DH}); };
  useEffect(()=>{ const h=e=>{ if(e.key==='Escape'){e.preventDefault();onCancel();} else if(e.key==='Enter'){e.preventDefault();apply();} }; window.addEventListener('keydown',h); return()=>window.removeEventListener('keydown',h); });
  return(<div className="modal" onClick={e=>{if(e.target===e.currentTarget)onCancel();}}><div className="mcard crop-card">
    <div className="mh">✂ 사진 자르기 <small style={{fontWeight:500,opacity:.6}}>상자를 끌어서 옮기고, 모서리를 끌어서 크기를 조절하세요</small></div>
    <div className="mb">
      <div className="crop-r">{CROP_RATIOS.map((r,i)=><button key={i} className={`btn ${rk===i?'on':''}`} onClick={()=>fitRatio(i)}>{r[0]}</button>)}<button className="btn" onClick={reset} style={{marginLeft:'auto'}}>전체 선택</button></div>
      <div className="crop-box" ref={boxRef} style={{width:DW,height:DH}} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <img src={img.src} draggable={false} style={{width:DW,height:DH}}/>
        <div className="crop-sel" style={{left:c.x,top:c.y,width:c.w,height:c.h}} onPointerDown={e=>down(e,'move')}>
          <i className="g1"/><i className="g2"/><i className="g3"/><i className="g4"/>
          {['nw','ne','sw','se'].map(m=><b key={m} className={`ch ${m}`} onPointerDown={e=>down(e,m)}/>)}
        </div>
      </div>
      <div className="crop-info">잘라낼 크기 {Math.round(c.w/k)} × {Math.round(c.h/k)} px</div>
    </div>
    <div className="mf"><button className="btn" onClick={onCancel}>취소</button><button className="btn" onClick={onFull}>자르지 않고 사용</button><button className="btn cta" onClick={apply}>✓ 적용</button></div>
  </div></div>);
}

function PromptPanel(p){
  const {dept,setDept,text,setText,spec,setSpec,design,setDesign,usedDesign,photo,setPhoto,engine,setEngine,apiKey,setApiKey,model,setModel,busy,msg,result,onGenerate,onRegen,onSave,ratio}=p;
  const [help,setHelp]=useState(false), [allDesigns,setAllDesigns]=useState(false), [editOpen,setEditOpen]=useState(true);
  const photoRef=useRef(null);
  const upd=(k,v)=>setSpec(s=>({...s,[k]:v}));
  const [cropSrc,setCropSrc]=useState(null); // {img,url,name,transparent,crop?}
  const loadPhoto=f=>{ if(!f)return; const rd=new FileReader(); rd.onload=()=>{ const url=String(rd.result), im=new Image(); im.onload=()=>{ let transparent=false; try{ const c=document.createElement('canvas'); c.width=40; c.height=40; const g=c.getContext('2d'); g.drawImage(im,0,0,40,40); const d=g.getImageData(0,0,40,40).data; for(let i=3;i<d.length;i+=4){ if(d[i]<200){transparent=true;break;} } }catch(e){} setCropSrc({img:im,url,name:f.name,transparent,crop:null}); }; im.src=url; }; rd.readAsDataURL(f); };
  const useFull=o=>{ setPhoto({img:o.img,url:o.url,name:o.name,transparent:o.transparent,orig:o,crop:null}); setCropSrc(null); };
  const useCrop=(o,cr)=>{ if(cr.x<=1&&cr.y<=1&&cr.w>=o.img.naturalWidth-2&&cr.h>=o.img.naturalHeight-2){ useFull(o); return; }
    const sc=Math.min(1,2400/Math.max(cr.w,cr.h)), cv=document.createElement('canvas'); cv.width=Math.max(1,Math.round(cr.w*sc)); cv.height=Math.max(1,Math.round(cr.h*sc)); cv.getContext('2d').drawImage(o.img,cr.x,cr.y,cr.w,cr.h,0,0,cv.width,cv.height);
    const url=o.transparent?cv.toDataURL('image/png'):cv.toDataURL('image/jpeg',.93), im=new Image(); im.onload=()=>{ setPhoto({img:im,url,name:o.name,transparent:o.transparent,orig:o,crop:cr}); setCropSrc(null); }; im.src=url; };
  const curGroup=(usedDesign||'trust-notice').split('-')[0];
  const sw=d=>{const P=PT_PAL[d.group];const bg=d.arch==='modern'?`linear-gradient(135deg,${P.dark},#000)`:d.arch==='event'?`linear-gradient(180deg,${P.dark} 0 18%,${P.primary} 18% 55%,#fff 55%)`:d.arch==='info'?`linear-gradient(180deg,${P.light} 0 60%,${P.dark} 60%)`:d.arch==='bold'?P.primary:P.paper;return bg;};
  const dBtn=d=>(<button key={d.id} className={`ptd ${design===d.id?'on':''} ${design==='auto'&&usedDesign===d.id?'auto':''}`} title={d.name} onClick={()=>setDesign(d.id)}><span className="ptd-sw" style={{background:sw(d)}}><i style={{background:PT_PAL[d.group].accent}}/></span><span className="ptd-n">{PT_ARCH[d.arch]}</span></button>);
  return(<>
    <Group title="부서 입력"><input type="text" className="dept-input" value={dept} onChange={e=>setDept(e.target.value)} placeholder="부서명을 직접 입력하세요" autoComplete="off" spellCheck={false}/></Group>
    <Group title="내용 입력" right={<span className="lnk" onClick={e=>{e.stopPropagation();setHelp(h=>!h);}}>작성 규칙 {help?'▴':'▾'}</span>}>
      {help&&<pre className="pthelp">{PT_HELP}</pre>}
      <textarea className="ptarea" value={text} onChange={e=>setText(e.target.value)} placeholder={'포스터에 들어갈 내용을 자유롭게 입력하세요.\n예) 12월 17일 오후 2시 별관 지하 1층에서 무릎 관절염 공개건강강좌를 엽니다…'} spellCheck={false}/>
      <div className="ptex"><div className="ptex-h">📄 예시 불러오기 <small>눌러서 내용을 채워 보세요</small></div><div className="ptex-g">{PT_EX.map(x=><button key={x.k} className="btn" onClick={()=>{setText(x.text); setDesign(x.design);}}>{x.n}</button>)}</div></div>
    </Group>
    <div className="ptactions">
      {msg&&<div className={`ana ${msg.state}`}>{msg.text}</div>}
      {result&&result.scale<.62&&<div className="ana warn">내용이 많아 글자가 작아졌습니다. 대기실 모니터에서 읽기 쉽도록 내용을 조금 줄이는 것을 권장합니다.</div>}
      <button className="xbtn" onClick={onGenerate} disabled={busy||!text.trim()}><Svg d={IC.layers}/>{busy?'포스터 만드는 중…':result?'위 내용으로 영상 제작':'포스터 + 영상 만들기'}</button>
      <div className="ptrow">
        <button className="btn" onClick={onRegen} disabled={!result||busy}>🔀 다른 디자인</button>
        <span className="ptsz">{ratio==='169'?'가로형 · 1920×1080':'세로형 · 1080×1920'}</span>
      </div>
      <div className="ptrow" data-tour="save"><button className="btn" onClick={()=>onSave('169')} disabled={!result}><Svg d={IC.dl}/>포스터 저장 가로형</button><button className="btn" onClick={()=>onSave('916')} disabled={!result}><Svg d={IC.dl}/>포스터 저장 세로형</button></div>
      <div className="capnote">포스터 크기는 위쪽 [가로형 / 세로형] 버튼을 따릅니다. 비율을 바꾸면 같은 내용으로 다시 배치됩니다.</div>
    </div>
    <Group title="AI 엔진" right={engine==='claude'?'Claude AI':'기본 자동 디자인'}>
      <div className="seg"><button className={engine==='auto'?'on':''} onClick={()=>setEngine('auto')}>기본 자동 디자인</button><button className={engine==='claude'?'on':''} onClick={()=>setEngine('claude')}>Claude AI (API 키)</button></div>
      {engine==='claude'&&<div className="keybox">
        <input type="password" value={apiKey} onChange={e=>setApiKey(e.target.value)} placeholder="Anthropic API 키 (sk-ant-…)" autoComplete="off"/>
        <select value={model} onChange={e=>setModel(e.target.value)} style={{marginTop:6}}><option value="claude-sonnet-5-5">Claude Sonnet 5.5 (품질 우선)</option><option value="claude-haiku-5-5">Claude Haiku 5.5 (속도 우선)</option></select>
        <div className="warnline">입력한 내용이 Anthropic API로 전송됩니다. 공개 가능한 공지 내용에만 사용하세요. 키가 없거나 실패하면 기본 자동 디자인으로 바뀝니다.</div>
      </div>}
      {engine==='auto'&&<div className="capnote" style={{marginTop:6}}>인터넷 없이 동작합니다. 작성 규칙을 따르면 더 정확하게 나뉩니다.</div>}
    </Group>
    <Group title="사진 (선택)" right="없어도 됩니다">
      {photo?<div className="thumb"><img src={photo.url}/><span className="nm">{photo.name}<br/><small style={{color:'var(--dim)'}}>{photo.transparent?'배경 투명 PNG · 인물 합성':'일반 사진 · 둥근 액자'}{photo.crop?' · 잘라냄':''}</small></span><button className="btn" style={{height:24,padding:'0 8px'}} title="사진 자르기" onClick={()=>{const o=photo.orig||photo; setCropSrc({...o,crop:photo.crop||null});}}>✂ 자르기</button><button className="btn" style={{height:24,padding:'0 8px'}} onClick={()=>setPhoto(null)}><Svg d={IC.x}/></button></div>
        :<button className="morebtn" style={{marginTop:0}} onClick={()=>photoRef.current.click()}>+ 강사·원장님 사진 넣기 (배경 투명 PNG 권장)</button>}
      <input ref={photoRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e=>{loadPhoto(e.target.files[0]);e.target.value='';}}/>
      {cropSrc&&<PhotoCropper img={cropSrc.img} init={cropSrc.crop} onCancel={()=>setCropSrc(null)} onFull={()=>useFull(cropSrc)} onApply={cr=>useCrop(cropSrc,cr)}/>}
    </Group>
    <Group title="포스터 디자인" right={`${PT_DESIGNS.length}종`}>
      <button className={`ptauto ${design==='auto'?'on':''}`} onClick={()=>setDesign('auto')}>✨ 자동 추천{design==='auto'&&usedDesign?<small> · {PT_DESIGN[usedDesign].name}</small>:<small> · 내용에 맞는 디자인을 골라 드립니다</small>}</button>
      {!allDesigns&&<div className="ptgrid">{PT_DESIGNS.filter(d=>d.group===curGroup).map(dBtn)}</div>}
      {allDesigns&&PT_GROUP_KEYS.map(gk=><div key={gk}><div className="grp-label">{PT_PAL[gk].n}</div><div className="ptgrid">{PT_DESIGNS.filter(d=>d.group===gk).map(dBtn)}</div></div>)}
      <button className="morebtn" onClick={()=>setAllDesigns(o=>!o)}>{allDesigns?'접기 ▴':`더보기 ▾ (전체 ${PT_DESIGNS.length}종)`}</button>
    </Group>
    {spec&&<Group title="구역별 편집" right="수정하면 바로 반영" open={editOpen}>
      <label className="f" style={{marginTop:0}}>머리띠 (왼쪽 | 가운데)</label>
      <div className="ptwh2"><input type="text" value={spec.header?spec.header.left:''} onChange={e=>upd('header',{left:e.target.value,center:spec.header?spec.header.center:''})} placeholder="왼쪽 (예: 가정의학과)"/><input type="text" value={spec.header?spec.header.center:''} onChange={e=>upd('header',{left:spec.header?spec.header.left:'',center:e.target.value})} placeholder="가운데 (예: 공개건강강좌)"/></div>
      <label className="f">윗문구</label><input type="text" value={spec.kicker} onChange={e=>upd('kicker',e.target.value)}/>
      <label className="f">제목 <span className="dimx">( / 로 줄바꿈, [ ]로 강조)</span></label><input type="text" value={spec.title} onChange={e=>upd('title',e.target.value)}/>
      <label className="f">아랫문구</label><input type="text" value={spec.sub} onChange={e=>upd('sub',e.target.value)}/>
      <label className="f">정보 행 <span className="dimx">(라벨 | 내용)</span></label><textarea className="ptarea sm" value={ptRowsToText(spec.rows)} onChange={e=>upd('rows',ptTextToRows(e.target.value))}/>
      <label className="f">박스 제목</label><input type="text" value={spec.box?spec.box.title:''} onChange={e=>upd('box',ptTextToBox(e.target.value,ptBoxToText(spec.box)))}/>
      <label className="f">박스 내용 <span className="dimx">(라벨 | 내용, * 주석)</span></label><textarea className="ptarea sm" value={ptBoxToText(spec.box)} onChange={e=>upd('box',ptTextToBox(spec.box?spec.box.title:'',e.target.value))}/>
      <label className="f">표 제목</label><input type="text" value={spec.table?spec.table.title:''} onChange={e=>upd('table',ptTextToTable(e.target.value,ptTableToText(spec.table))||(e.target.value?{title:e.target.value,rows:spec.table?spec.table.rows:[]}:null))}/>
      <label className="f">표 내용 <span className="dimx">(왼쪽 | 오른쪽)</span></label><textarea className="ptarea sm" value={ptTableToText(spec.table)} onChange={e=>upd('table',ptTextToTable(spec.table?spec.table.title:'',e.target.value))}/>
      <label className="f">주석 <span className="dimx">(한 줄에 하나)</span></label><textarea className="ptarea sm" value={spec.notes.join('\n')} onChange={e=>upd('notes',e.target.value.split('\n').map(x=>x.trim()).filter(Boolean))}/>
      <label className="f">하단 문구 <span className="dimx">(한 줄에 하나)</span></label><textarea className="ptarea sm" value={spec.footer.join('\n')} onChange={e=>upd('footer',e.target.value.split('\n').map(x=>x.trim()).filter(Boolean))}/>
      <label className="f">QR 코드 <span className="dimx">(링크 · 설명)</span></label>
      <div className="ptwh2"><input type="text" value={spec.qr?spec.qr.url:''} onChange={e=>upd('qr',e.target.value?{url:e.target.value,label:spec.qr?spec.qr.label:'QR 바로가기'}:null)} placeholder="https://"/><input type="text" value={spec.qr?spec.qr.label:''} onChange={e=>upd('qr',spec.qr?{...spec.qr,label:e.target.value}:null)} placeholder="온라인 신청"/></div>
    </Group>}
  </>);
}

/* ================================================================ POSTER DIRECT EDITOR (expert mode) */
const PE_LABEL={photo:'사진',hero:'제목 영역',callout:'전화번호 카드',info:'정보 행',box:'박스',steps:'단계',features:'특징',table:'표',notes:'주석',live:'LIVE 안내',header:'머리띠',footer:'하단'};
function peAtoms(k,sp){ // strings that also appear in the source text
  const A=[]; const add=v=>{ if(v&&String(v).trim())A.push(String(v)); };
  if(k==='hero'){ add(sp.kicker); add(sp.title); add(sp.sub); }
  else if(k==='callout'&&sp.callout){ add(sp.callout.top); add(sp.callout.num); add(sp.callout.tail); }
  else if(k==='info') sp.rows.forEach(r=>{ add(r.label); add(r.text); (r.list||[]).forEach(add); });
  else if(k==='box'&&sp.box){ add(sp.box.title); sp.box.rows.forEach(r=>{add(r.label);add(r.text);}); sp.box.lines.forEach(add); sp.box.notes.forEach(add); }
  else if(k==='steps'&&sp.steps) sp.steps.forEach(add);
  else if(k==='features'&&sp.features) sp.features.forEach(f=>add(f.text));
  else if(k==='table'&&sp.table){ add(sp.table.title); sp.table.rows.forEach(r=>{add(r[0]);add(r[1]);}); }
  else if(k==='notes') sp.notes.forEach(add);
  else if(k==='live'&&sp.live){ add(sp.live.title); add(sp.live.text); }
  else if(k==='header'&&sp.header){ add(sp.header.left); add(sp.header.center); }
  else if(k==='footer') sp.footer.forEach(add);
  return A; }
function peSyncText(text,k,oldSp,newSp){ const a=peAtoms(k,oldSp), b=peAtoms(k,newSp); if(a.length!==b.length) return text; let t=text, from=0;
  for(let i=0;i<a.length;i++){ if(a[i]===b[i]){ const j=t.indexOf(a[i],from); if(j>=0)from=j+a[i].length; continue; } const j=t.indexOf(a[i],from); if(j<0) continue; t=t.slice(0,j)+b[i]+t.slice(j+a[i].length); from=j+b[i].length; }
  return t; }
function peFields(k,sp){ // [label, value, setter(spec,v), multiline]
  const F=[];
  if(k==='hero'){ F.push(['윗문구',sp.kicker,(s,v)=>({...s,kicker:v})],['제목 ( / 줄바꿈, [ ] 강조)',sp.title,(s,v)=>({...s,title:v})],['아랫문구',sp.sub,(s,v)=>({...s,sub:v})]); }
  else if(k==='callout'&&sp.callout){ const c=sp.callout; F.push(['윗줄',c.top,(s,v)=>({...s,callout:{...s.callout,top:v}})],['번호',c.num,(s,v)=>({...s,callout:{...s.callout,num:v}})],['뒷글',c.tail,(s,v)=>({...s,callout:{...s.callout,tail:v}})]); }
  else if(k==='info') F.push(['정보 행 (라벨 | 내용)',ptRowsToText(sp.rows),(s,v)=>({...s,rows:ptTextToRows(v)}),1]);
  else if(k==='box'&&sp.box) F.push(['박스 제목',sp.box.title,(s,v)=>({...s,box:ptTextToBox(v,ptBoxToText(s.box))})],['박스 내용 (라벨 | 내용, * 주석)',ptBoxToText(sp.box),(s,v)=>({...s,box:ptTextToBox(s.box?s.box.title:'',v)}),1]);
  else if(k==='steps'&&sp.steps) F.push(['단계 ( > 로 구분)',sp.steps.join(' > '),(s,v)=>({...s,steps:v.split(/\s*>\s*/).map(x=>x.trim()).filter(Boolean)})]);
  else if(k==='features'&&sp.features) F.push(['특징 (한 줄에 하나)',sp.features.map(f=>f.text).join('\n'),(s,v)=>{ const ls=v.split('\n').map(x=>x.trim()).filter(Boolean); return {...s,features:ls.map((t,i)=>({...(s.features[i]||{}),text:t}))}; },1]);
  else if(k==='table'&&sp.table) F.push(['표 제목',sp.table.title,(s,v)=>({...s,table:{...s.table,title:v}})],['표 내용 (왼쪽 | 오른쪽)',ptTableToText(sp.table),(s,v)=>({...s,table:ptTextToTable(s.table.title,v)||s.table}),1]);
  else if(k==='notes') F.push(['주석 (한 줄에 하나)',sp.notes.join('\n'),(s,v)=>({...s,notes:v.split('\n').map(x=>x.trim()).filter(Boolean)}),1]);
  else if(k==='live'&&sp.live) F.push(['LIVE 제목',sp.live.title,(s,v)=>({...s,live:{...s.live,title:v}})],['LIVE 설명',sp.live.text,(s,v)=>({...s,live:{...s.live,text:v}})]);
  else if(k==='header') F.push(['머리띠 왼쪽',sp.header?sp.header.left:'',(s,v)=>({...s,header:{left:v,center:s.header?s.header.center:''}})],['머리띠 가운데',sp.header?sp.header.center:'',(s,v)=>({...s,header:{left:s.header?s.header.left:'',center:v}})]);
  else if(k==='footer') F.push(['하단 문구 (한 줄에 하나)',sp.footer.join('\n'),(s,v)=>({...s,footer:v.split('\n').map(x=>x.trim()).filter(Boolean)}),1]);
  return F; }

/* ---- unit-level (fine) fields ---- */
const PE_RX=/^([a-z]+)\.([a-z]+)(\d*)(?:_(\d+))?$/;
const PE_LINEK={'hero.title':1,'hero.kicker':1,'hero.sub':1,'box.title':1,'box.line':1,'box.note':1,'notes.line':1,'live.text':1,'footer.line':1};
const PE_ULABEL=u=>{ const m=u.match(PE_RX); if(!m)return u; const [,sc,k,i,j]=m;
  const T={'hero.title':'제목','hero.kicker':'윗문구','hero.kband':'윗문구 선','hero.tband':'제목 강조 띠','hero.sub':'아랫문구','hero.icon':'아이콘','callout.card':'카드 배경','callout.icon':'전화 아이콘','callout.top':'윗줄','callout.num':'전화번호','callout.tail':'뒷글',
   'info.panel':'정보 배경','info.rowbg':'행 배경','info.pill':'라벨 도형','info.bar':'라벨 막대','info.label':'라벨','info.text':'내용','info.list':'아래 목록','info.icon':'아이콘',
   'box.frame':'박스 배경','box.title':'박스 제목','box.pill':'라벨 도형','box.label':'라벨','box.text':'내용','box.line':'박스 문장','box.note':'박스 주석',
   'steps.box':'단계 상자','steps.icon':'단계 아이콘','steps.text':'단계 글자','steps.arrow':'화살표','features.frame':'특징 배경','features.icon':'특징 아이콘','features.text':'특징 글자',
   'table.title':'표 제목','table.left':'표 왼쪽','table.right':'표 오른쪽','notes.line':'주석','live.frame':'LIVE 배경','live.badge':'LIVE 배지','live.title':'LIVE 제목','live.text':'LIVE 설명',
   'header.logo':'머리띠 로고','header.left':'머리띠 왼쪽','header.center':'머리띠 문구','header.pill':'머리띠 도형','footer.line':'하단 문구','footer.logo':'하단 로고','footer.qr':'QR 코드'};
  const base=T[sc+'.'+k]||u, key=sc+'.'+k; if(i==='')return base; if(PE_LINEK[key]) return `${base} ${+i+1}줄`; return base+` ${+i+1}`+(j!=null?` · ${+j+1}줄`:''); };
const pePar=t=>String(t||'').split(/\s+\/\s+|\n/), pePj=(t,p,v)=>{ const a=pePar(t); a[p]=v; return a.join(' / '); };
function peUnitFields(uo,sp){ const u=uo.u||uo, m=u.match(PE_RX); if(!m)return []; const [,sc,k,is]=m, i=is===''?-1:+is, p=uo.p!=null?uo.p:0; const F=[]; const L_=a=>v=>v;
  const rowSet=(arr,i,patch)=>arr.map((r,j)=>j===i?{...r,...patch}:r);
  if(sc==='hero'&&['title','kicker','sub'].includes(k)){ const lb={title:'제목',kicker:'윗문구',sub:'아랫문구'}[k]; const n=pePar(sp[k]).length; F.push([n>1?`${lb} (${p+1}번째 줄)`:lb+' ([ ] 강조)',pePar(sp[k])[p]||'',(x,v)=>({...x,[k]:pePj(x[k],p,v)})]); }
  else if(sc==='callout'&&sp.callout){ if(k==='top')F.push(['윗줄',sp.callout.top,(x,v)=>({...x,callout:{...x.callout,top:v}})]); if(k==='num')F.push(['전화번호',sp.callout.num,(x,v)=>({...x,callout:{...x.callout,num:v}})]); if(k==='tail')F.push(['뒷글',sp.callout.tail,(x,v)=>({...x,callout:{...x.callout,tail:v}})]); }
  else if(sc==='info'&&sp.rows[i]){ const r=sp.rows[i]; if(k==='label')F.push(['라벨',r.label,(x,v)=>({...x,rows:rowSet(x.rows,i,{label:v})})]); if(k==='text')F.push(['내용',r.text,(x,v)=>({...x,rows:rowSet(x.rows,i,{text:v})})]);
    if(k==='list'&&(r.list||[])[p]!=null)F.push(['아래 목록',r.list[p],(x,v)=>({...x,rows:rowSet(x.rows,i,{list:x.rows[i].list.map((t,q)=>q===p?v:t)})})]); }
  else if(sc==='box'&&sp.box){ const b=sp.box; if(k==='title'){ const n=pePar(b.title).length; F.push([n>1?`박스 제목 (${p+1}번째 줄)`:'박스 제목',pePar(b.title)[p]||'',(x,v)=>({...x,box:{...x.box,title:pePj(x.box.title,p,v)}})]); }
    if(k==='label'&&b.rows[i])F.push(['라벨',b.rows[i].label,(x,v)=>({...x,box:{...x.box,rows:rowSet(x.box.rows,i,{label:v})}})]); if(k==='text'&&b.rows[i])F.push(['내용',b.rows[i].text,(x,v)=>({...x,box:{...x.box,rows:rowSet(x.box.rows,i,{text:v})}})]);
    if(k==='line'&&b.lines[p]!=null)F.push(['박스 문장',b.lines[p],(x,v)=>({...x,box:{...x.box,lines:x.box.lines.map((t,q)=>q===p?v:t)}})]); if(k==='note'&&b.notes[p]!=null)F.push(['박스 주석',b.notes[p],(x,v)=>({...x,box:{...x.box,notes:x.box.notes.map((t,q)=>q===p?v:t)}})]); }
  else if(sc==='steps'&&k==='text'&&sp.steps&&sp.steps[i]!=null) F.push([`단계 ${i+1}`,sp.steps[i],(x,v)=>({...x,steps:x.steps.map((t,j)=>j===i?v:t)})]);
  else if(sc==='features'&&k==='text'&&sp.features&&sp.features[i]) F.push([`특징 ${i+1} ([ ] 강조)`,sp.features[i].text,(x,v)=>({...x,features:x.features.map((f,j)=>j===i?{...f,text:v}:f)})]);
  else if(sc==='table'&&sp.table){ if(k==='title')F.push(['표 제목',sp.table.title,(x,v)=>({...x,table:{...x.table,title:v}})]); if(k==='left'&&sp.table.rows[i])F.push(['왼쪽',sp.table.rows[i][0],(x,v)=>({...x,table:{...x.table,rows:x.table.rows.map((r,j)=>j===i?[v,r[1]]:r)}})]); if(k==='right'&&sp.table.rows[i])F.push(['오른쪽',sp.table.rows[i][1],(x,v)=>({...x,table:{...x.table,rows:x.table.rows.map((r,j)=>j===i?[r[0],v]:r)}})]); }
  else if(sc==='notes'&&sp.notes[p]!=null) F.push(['주석',sp.notes[p],(x,v)=>({...x,notes:x.notes.map((t,q)=>q===p?v:t)})]);
  else if(sc==='live'&&sp.live){ if(k==='title')F.push(['LIVE 제목',sp.live.title,(x,v)=>({...x,live:{...x.live,title:v}})]); if(k==='text')F.push(['LIVE 설명',sp.live.text,(x,v)=>({...x,live:{...x.live,text:v}})]); }
  else if(sc==='header'){ const hd=sp.header||{left:'',center:''}; if(k==='left')F.push(['머리띠 왼쪽',hd.left,(x,v)=>({...x,header:{left:v,center:x.header?x.header.center:''}})]); if(k==='center')F.push(['머리띠 문구',hd.center,(x,v)=>({...x,header:{left:x.header?x.header.left:'',center:v}})]); }
  else if(sc==='footer'&&k==='line'&&sp.footer[p]!=null) F.push(['하단 문구',sp.footer[p],(x,v)=>({...x,footer:x.footer.map((t,q)=>q===p?v:t)})]);
  return F; }
const peMix=(a,b,t)=>{ const h=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)); const A=h(a),B=h(b); return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join(''); };
function peSwatches(dark){ const L=[]; PT_GROUP_KEYS.forEach(k=>{ const P=PT_PAL[k]; if(dark) L.push(P.primary,P.dark); else L.push(P.paper,peMix(P.primary,'#FFFFFF',.82)); }); L.push(dark?'#111827':'#FFFFFF'); return [...new Set(L)]; }

let PE_BAR={x:null,y:null,min:false}; let PE_HELP_SEEN=false; const PE_MAC=/Mac|iPhone|iPad/.test(navigator.platform||''); const PE_K=PE_MAC?'⌘':'Ctrl';
function PosterEditor({result,spec,edits,setEdits,applyText,pushHist,undo,resetLayout,canUndo,onDone,renderHidden,ratioName}){
  const wrapRef=useRef(null), cvRef=useRef(null); const [sel,setSel]=useState([]); const [bgSel,setBgSel]=useState(false); const [focus,setFocus]=useState(null); const [pop,setPop]=useState(null); const [guides,setGuides]=useState([]); const [box,setBox]=useState(null); const [split,setSplit]=useState(null); const [marq,setMarq]=useState(null); const [ctx,setCtx]=useState(null); const [help,setHelp]=useState(!PE_HELP_SEEN);
  const dragRef=useRef(null); const [scale,setScale]=useState(1); const [dragging,setDragging]=useState(false); const [bar,setBar]=useState(PE_BAR); const barRef=useRef(null);
  useEffect(()=>{ PE_HELP_SEEN=true; },[]);
  const W=result.W, H=result.H, secs=result.secs||[], units=result.units||[], bgI=result.bgInfo||{}, ANC=result.anchors||{};
  const measure=()=>{ const el=wrapRef.current; if(el) setScale(el.clientWidth/W); };
  useEffect(()=>{ measure(); const ro=new ResizeObserver(measure); if(wrapRef.current)ro.observe(wrapRef.current); return()=>ro.disconnect(); },[W]);
  const itemOf=(t,k)=>t==='sec'?(()=>{ const s=secs.find(x=>x.k===k); return s?{t,k,b:s,sec:k,lock:!s.editable}:null; })():(()=>{ const u=units.find(x=>x.u===k); return u?{t,k,b:u,sec:u.sec,shape:!!u.shape,anchor:u.anchor,p:u.p}:null; })();
  const items=sel.map(s=>itemOf(s.t,s.k)).filter(Boolean);
  const one=items.length===1?items[0]:null;
  const union=its=>{ if(!its.length)return null; let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; its.forEach(i=>{ x0=Math.min(x0,i.b.x); y0=Math.min(y0,i.b.y); x1=Math.max(x1,i.b.x+i.b.w); y1=Math.max(y1,i.b.y+i.b.h); }); return {x:x0,y:y0,w:x1-x0,h:y1-y0}; };
  const ZI=new Set((edits._zi)||[]);
  const doOrder=dir=>{ const its=items.filter(Boolean); if(!its.length)return; const lvl=its[0].t==='sec'?'_root':its[0].sec; const L0=(lvl==='_root'?result.zRoot:(result.zSec||{})[lvl])||[]; const keys=new Set(its.filter(i=>(i.t==='sec'?'_root':i.sec)===lvl).map(i=>i.k)); if(!keys.size)return;
    let L=L0.slice(); if(dir==='front') L=[...L.filter(k=>!keys.has(k)),...L.filter(k=>keys.has(k))]; else if(dir==='back') L=[...L.filter(k=>keys.has(k)),...L.filter(k=>!keys.has(k))];
    else if(dir==='fwd'){ for(let i=L.length-2;i>=0;i--) if(keys.has(L[i])&&!keys.has(L[i+1])){ [L[i],L[i+1]]=[L[i+1],L[i]]; } }
    else { for(let i=1;i<L.length;i++) if(keys.has(L[i])&&!keys.has(L[i-1])){ [L[i],L[i-1]]=[L[i-1],L[i]]; } }
    if(L.join('|')===L0.join('|'))return; pushHist(); setEdits(o=>({...o,_zo:{...(o._zo||{}),[lvl]:L},_zi:[...new Set([...(o._zi||[]),...keys])]})); };
  const paint=(dr)=>{ const c=cvRef.current; if(!c)return; if(c.width!==W||c.height!==H){c.width=W;c.height=H;} const g=c.getContext('2d'); g.setTransform(1,0,0,1,0,0);
    if(!dr){ g.drawImage(result.canvas,0,0); return; }
    g.drawImage(dr.base,0,0); g.save();
    if(dr.mode==='move') g.translate(dr.ddx,dr.ddy);
    else if(dr.mode==='shape'){ const r=dr.nr, b=dr.b0; g.translate(r.x,r.y); g.scale(r.w/b.w,r.h/b.h); g.translate(-b.x,-b.y); }
    else { const A=dr.A, r=dr.r; g.translate(A.x,A.y); g.scale(r,r); g.translate(-A.x,-A.y); }
    g.drawImage(dr.sprite,0,0); g.restore(); };
  useEffect(()=>{ if(!dragRef.current) paint(null); },[result]);
  useEffect(()=>{ const ok=sel.filter(s=>itemOf(s.t,s.k)); if(ok.length!==sel.length) setSel(ok); if(focus&&!secs.find(s=>s.k===focus)) setFocus(null); },[result]);
  const toP=e=>{ const r=wrapRef.current.getBoundingClientRect(); return {x:(e.clientX-r.left)/scale, y:(e.clientY-r.top)/scale}; };
  const inter=(a,b,t=2)=>a.x+t<b.x+b.w&&a.x+a.w>b.x+t&&a.y+t<b.y+b.h&&a.y+a.h>b.y+t;
  const overlaps=useMemo(()=>{ const bad=new Set(); for(let i=0;i<secs.length;i++)for(let j=i+1;j<secs.length;j++){ const a=secs[i],b=secs[j]; if(!(a.edited||b.edited)||ZI.has(a.k)||ZI.has(b.k))continue; if(inter(a,b)){ if(a.edited)bad.add(a.k); if(b.edited)bad.add(b.k); } } return bad; },[result]);
  const uBad=useMemo(()=>{ const bad={}; units.forEach(u=>{ if(u.out&&u.edited&&!ZI.has(u.u)) bad[u.u]='박스 밖'; }); units.forEach((a,i)=>units.forEach((b,j)=>{ if(j<=i||a.sec!==b.sec||a.shape||b.shape||!(a.edited||b.edited)||ZI.has(a.u)||ZI.has(b.u))return; if(inter(a,b,3)){ if(a.edited&&!bad[a.u])bad[a.u]='겹침'; if(b.edited&&!bad[b.u])bad[b.u]='겹침'; } })); return bad; },[result]);
  const ssOf=k=>(edits[k]&&edits[k].sc)||1;
  const snapMove=(b,ddx,ddy,cand,ax=true,ay=true)=>{ const thr=5/scale, M=result.M, xs=[M,W/2,W-M], ys=[M,H/2,H-M]; cand.forEach(s=>{ xs.push(s.x,s.x+s.w,s.x+s.w/2); ys.push(s.y,s.y+s.h,s.y+s.h/2); });
    const G=[]; let bx=null,by=null; if(ax)[b.x,b.x+b.w/2,b.x+b.w].forEach(v=>xs.forEach(c=>{ const d=c-(v+ddx); if(Math.abs(d)<thr&&(bx===null||Math.abs(d)<Math.abs(bx.d)))bx={d,c}; }));
    if(ay)[b.y,b.y+b.h/2,b.y+b.h].forEach(v=>ys.forEach(c=>{ const d=c-(v+ddy); if(Math.abs(d)<thr&&(by===null||Math.abs(d)<Math.abs(by.d)))by={d,c}; }));
    if(bx){ ddx+=bx.d; G.push({x:bx.c}); } if(by){ ddy+=by.d; G.push({y:by.c}); } return {ddx,ddy,G}; };
  // ---- edit math
  const moveEdit=(it,ddx,ddy,E)=>{ const ed=E[it.k]||{}; if(it.t==='sec') return {...ed,dx:(ed.dx||0)+ddx,dy:(ed.dy||0)+ddy}; const ss=ssOf(it.sec); return {...ed,dx:(ed.dx||0)+ddx/ss,dy:(ed.dy||0)+ddy/ss}; };
  const scaleEdit=(it,A,r,E)=>{ const ed=E[it.k]||{}, b=it.b, Cb={x:b.x+b.w/2,y:b.y+b.h/2}, Cn={x:A.x+(Cb.x-A.x)*r,y:A.y+(Cb.y-A.y)*r}, mvx=Cn.x-Cb.x, mvy=Cn.y-Cb.y;
    if(it.t==='sec'){ const As=ANC[it.k]||{ax:Cb.x,ay:Cb.y}, s0=ed.sc||1, s1=Math.max(.3,Math.min(3,s0*r)), rr_=s1/s0, d={x:ed.dx||0,y:ed.dy||0}; return {sc:s1,dx:Cb.x-As.ax-(Cb.x-As.ax-d.x)*rr_+mvx,dy:Cb.y-As.ay-(Cb.y-As.ay-d.y)*rr_+mvy}; }
    const se=E[it.sec]||{}, ss=se.sc||1;
    if(it.shape){ const nx=A.x+(b.x-A.x)*r, ny=A.y+(b.y-A.y)*r; return {dx:(ed.dx||0)+(nx-b.x)/ss,dy:(ed.dy||0)+(ny-b.y)/ss,dw:(ed.dw||0)+(b.w*r-b.w)/ss,dh:(ed.dh||0)+(b.h*r-b.h)/ss}; }
    const As=ANC[it.sec]||{ax:0,ay:0}, C1={x:As.ax+(Cb.x-(se.dx||0)-As.ax)/ss, y:As.ay+(Cb.y-(se.dy||0)-As.ay)/ss}, Au=it.anchor||{x:C1.x,y:C1.y}, s0=ed.sc||1, s1=Math.max(.3,Math.min(3,s0*r)), rr_=s1/s0, d={x:ed.dx||0,y:ed.dy||0};
    return {sc:s1,dx:C1.x-Au.x-(C1.x-Au.x-d.x)*rr_+mvx/ss,dy:C1.y-Au.y-(C1.y-Au.y-d.y)*rr_+mvy/ss}; };
  // ---- selection helpers
  const isSel=(t,k)=>sel.some(s=>s.t===t&&s.k===k);
  const pick=(t,k,add)=>{ setBgSel(false); setPop(null); if(add){ setSel(o=>{ const has=o.some(s=>s.t===t&&s.k===k); const base=o.filter(s=>s.t===t); return has?base.filter(s=>s.k!==k):[...base,{t,k}]; }); } else setSel([{t,k}]); };
  const unitAt=(p,sec)=>{ const c=units.filter(u=>u.sec===sec&&p.x>=u.x-4&&p.x<=u.x+u.w+4&&p.y>=u.y-4&&p.y<=u.y+u.h+4).sort((a,b)=>a.w*a.h-b.w*b.h); return c[0]||null; };
  const secAt=p=>{ const c=secs.filter(s=>p.x>=s.x&&p.x<=s.x+s.w&&p.y>=s.y&&p.y<=s.y+s.h).sort((a,b)=>a.w*a.h-b.w*b.h); return c[0]||null; };
  // click on an object box
  const onObjDown=(e,t,k)=>{ if(e.button!==0)return; setCtx(null); e.preventDefault(); e.stopPropagation(); setPop(null); setBgSel(false); const p=toP(e);
    const wasOnly=sel.length===1&&isSel(t,k), inSel=isSel(t,k);
    if(e.shiftKey&&!inSel){ startMarq(e,()=>pick(t,k,true),true); return; }
    const shiftSel=e.shiftKey&&inSel;
    if(t==='unit'&&PE_BGSHAPE.test(k)&&!inSel){ startMarq(e,()=>{ setSel([{t,k}]); }); return; }
    if(!inSel) setSel([{t,k}]);
    const it=itemOf(t,k); const doDrag=!(it&&it.t==='sec'&&it.lock);
    // when not already selected, selection state updates next render: drag must use the new selection
    if(!inSel){ dragSel.current=[{t,k}]; } else dragSel.current=null;
    const start=()=>{ if(!doDrag)return; startDragWith(e,dragSel.current||sel); };
    pendRef.current={p,t,k,wasOnly,moved:false};
    const mv=ev=>{ const q=toP(ev); if(!pendRef.current)return; if(Math.abs(q.x-p.x)+Math.abs(q.y-p.y)>2){ window.removeEventListener('mousemove',mv); window.removeEventListener('mouseup',up); pendRef.current=null; if(doDrag) startDragWith(e,dragSel.current||sel,'move',null,ev); } };
    const up=()=>{ window.removeEventListener('mousemove',mv); window.removeEventListener('mouseup',up); const pd=pendRef.current; pendRef.current=null; if(!pd)return;
      if(shiftSel){ pick(t,k,true); return; }
      if(t==='sec'&&pd.wasOnly){ const u=unitAt(p,k); if(u){ setFocus(k); setSel([{t:'unit',k:u.u}]); } } };
    window.addEventListener('mousemove',mv); window.addEventListener('mouseup',up); };
  const dragSel=useRef(null), pendRef=useRef(null);
  const selRef=useRef(sel); selRef.current=sel;
  const startDragWith=(e,selection,mode='move',hd=null,evNow=null)=>{ const prev=selRef.current; selRef.current=selection; const its=selection.map(s=>itemOf(s.t,s.k)).filter(x=>x&&!(x.t==='sec'&&x.lock)); if(!its.length)return;
    const hid=renderHidden(its.map(i=>i.k)); if(!hid||!hid.sprite)return; const p=toP(e), b0=union(its), selKeys=new Set(its.map(i=>i.k));
    const cand=its[0].t==='sec'?secs.filter(s=>!selKeys.has(s.k)&&s.editable):[...units.filter(u=>u.sec===its[0].sec&&!selKeys.has(u.u)),...secs.filter(s=>s.k===its[0].sec)];
    dragRef.current={mode,hd,its,p0:p,b0,base:hid.canvas,sprite:hid.sprite,ddx:0,ddy:0,r:1,A:null,nr:b0,moved:false,cand}; attachDrag(); if(evNow) dragMove(evNow); };
  const dragMove=ev=>{ const dr=dragRef.current; if(!dr)return; const q=toP(ev); const ctr=ev.ctrlKey||ev.altKey||ev.metaKey;
      if(dr.mode==='move'){ let ddx=q.x-dr.p0.x, ddy=q.y-dr.p0.y; dr.moved=true; setDragging(true); const lim=4/scale;
        if(ev.shiftKey){ if(!dr.axis&&Math.max(Math.abs(ddx),Math.abs(ddy))>lim) dr.axis=Math.abs(ddx)>=Math.abs(ddy)?'x':'y'; if(dr.axis==='x')ddy=0; else if(dr.axis==='y')ddx=0; else { ddx=0; ddy=0; } } else dr.axis=null;
        const allowX=!ctr&&dr.axis!=='y'&&Math.abs(ddx)>3/scale, allowY=!ctr&&dr.axis!=='x'&&Math.abs(ddy)>3/scale;
        const sn=snapMove(dr.b0,ddx,ddy,dr.cand,allowX,allowY); dr.ddx=dr.axis==='y'?0:sn.ddx; dr.ddy=dr.axis==='x'?0:sn.ddy;
        const G=sn.G.slice(); if(dr.axis==='x') G.push({y:dr.b0.y+dr.b0.h/2,lock:1}); if(dr.axis==='y') G.push({x:dr.b0.x+dr.b0.w/2,lock:1});
        setGuides(G); setBox({x:dr.b0.x+dr.ddx,y:dr.b0.y+dr.ddy,w:dr.b0.w,h:dr.b0.h}); }
      else if(dr.mode==='shape'){ const b=dr.b0, h=dr.hd, dx=q.x-dr.p0.x, dy=q.y-dr.p0.y; let x0=b.x,y0=b.y,x1=b.x+b.w,y1=b.y+b.h;
        if(h.includes('w')){ x0+=dx; if(ctr)x1-=dx; } if(h.includes('e')){ x1+=dx; if(ctr)x0-=dx; } if(h.includes('n')){ y0+=dy; if(ctr)y1-=dy; } if(h.includes('s')){ y1+=dy; if(ctr)y0-=dy; }
        if(ev.shiftKey&&h.length===2){ const ar=b.w/b.h, cx=(x0+x1)/2, cy=(y0+y1)/2; let nw=Math.abs(x1-x0), nh=Math.abs(y1-y0); if(nw/nh>ar) nh=nw/ar; else nw=nh*ar;
          if(ctr){ x0=cx-nw/2; x1=cx+nw/2; y0=cy-nh/2; y1=cy+nh/2; } else { if(h.includes('w'))x0=x1-nw; else x1=x0+nw; if(h.includes('n'))y0=y1-nh; else y1=y0+nh; } }
        const mn=6; if(x1-x0<mn){ if(h.includes('w'))x0=x1-mn; else x1=x0+mn; } if(y1-y0<mn){ if(h.includes('n'))y0=y1-mn; else y1=y0+mn; }
        dr.nr={x:x0,y:y0,w:x1-x0,h:y1-y0}; dr.moved=true; setDragging(true); setBox(dr.nr); setGuides([]); }
      else { const b=dr.b0, h=dr.hd, opp={x:h.includes('w')?b.x+b.w:b.x, y:h.includes('n')?b.y+b.h:b.y}, A=ctr?{x:b.x+b.w/2,y:b.y+b.h/2}:opp; const v0={x:dr.p0.x-A.x,y:dr.p0.y-A.y}, v1={x:q.x-A.x,y:q.y-A.y}; const d2=v0.x*v0.x+v0.y*v0.y||1; let r=(v0.x*v1.x+v0.y*v1.y)/d2; r=Math.max(.3,Math.min(3,r)); if(Math.abs(r-1)<.02)r=1;
        dr.A=A; dr.r=r; dr.moved=true; setDragging(true); setBox({x:A.x+(b.x-A.x)*r,y:A.y+(b.y-A.y)*r,w:b.w*r,h:b.h*r}); setGuides([]); }
      paint(dr); };
  const attachDrag=()=>{ const up=()=>{ window.removeEventListener('mousemove',dragMove); window.removeEventListener('mouseup',up); const dr=dragRef.current; dragRef.current=null; setGuides([]); setBox(null); setDragging(false);
      if(!dr||!dr.moved){ paint(null); return; } pushHist();
      setEdits(o=>{ const n={...o}; if(dr.mode==='move') dr.its.forEach(it=>{ n[it.k]=moveEdit(it,dr.ddx,dr.ddy,o); });
        else if(dr.mode==='shape'){ const it=dr.its[0], ss=ssOf(it.sec), r=dr.nr, b=it.b, ed=o[it.k]||{}; n[it.k]={dx:(ed.dx||0)+(r.x-b.x)/ss,dy:(ed.dy||0)+(r.y-b.y)/ss,dw:(ed.dw||0)+(r.w-b.w)/ss,dh:(ed.dh||0)+(r.h-b.h)/ss}; }
        else dr.its.forEach(it=>{ n[it.k]=scaleEdit(it,dr.A,dr.r,o); }); return n; }); };
    window.addEventListener('mousemove',dragMove); window.addEventListener('mouseup',up); };
  const onHandle=(e,mode,hd)=>{ if(e.button!==0)return; e.preventDefault(); e.stopPropagation(); setPop(null); startDragWith(e,sel,mode,hd); };
  // marquee / background
  const PE_BGSHAPE=/\.(frame|panel|card|rowbg)\d*$/;
  const onWrapDown=e=>{ setCtx(null); startMarq(e,null,false); };
  const startMarq=(e,onClick,additive)=>{ if(e.button!==0)return; setPop(null); const p=toP(e); let moved=false;
    const mv=ev=>{ const q=toP(ev); if(!moved&&Math.abs(q.x-p.x)+Math.abs(q.y-p.y)<4)return; moved=true; setMarq({x:Math.min(p.x,q.x),y:Math.min(p.y,q.y),w:Math.abs(q.x-p.x),h:Math.abs(q.y-p.y)}); };
    const up=ev=>{ window.removeEventListener('mousemove',mv); window.removeEventListener('mouseup',up); const q=toP(ev); setMarq(null);
      if(!moved){ if(onClick){ onClick(); return; } if(focus){ const s=secAt(p); setFocus(null); setSel(s&&s.k!==focus?[{t:'sec',k:s.k}]:[]); setBgSel(false); } else { setSel([]); setBgSel(true); } return; }
      const r={x:Math.min(p.x,q.x),y:Math.min(p.y,q.y),w:Math.abs(q.x-p.x),h:Math.abs(q.y-p.y)}, inside=b=>b.x>=r.x&&b.y>=r.y&&b.x+b.w<=r.x+r.w&&b.y+b.h<=r.y+r.h;
      setBgSel(false); const got=focus?units.filter(u=>u.sec===focus&&inside(u)&&!PE_BGSHAPE.test(u.u)).map(u=>({t:'unit',k:u.u})):secs.filter(s=>s.editable&&inside(s)).map(s=>({t:'sec',k:s.k}));
      if(additive) setSel(o=>{ const t=got.length?got[0].t:null; const base=o.filter(x=>x.t===t); const ks=new Set(base.map(x=>x.k)); return [...base,...got.filter(x=>!ks.has(x.k))]; }); else setSel(got); };
    window.addEventListener('mousemove',mv); window.addEventListener('mouseup',up); };
  const beginSplit=e=>{ e.preventDefault(); e.stopPropagation(); const P_=bgI.panel; if(!P_||!P_.dir)return; const v0=P_.dir==='v'?P_.x+P_.w:P_.y;
    const mv=ev=>{ const q=toP(ev); setSplit(Math.max(P_.min,Math.min(P_.max,P_.dir==='v'?q.x:q.y))); };
    const up=ev=>{ window.removeEventListener('mousemove',mv); window.removeEventListener('mouseup',up); const q=toP(ev); const v=Math.max(P_.min,Math.min(P_.max,P_.dir==='v'?q.x:q.y)); setSplit(null); if(Math.abs(v-v0)<1)return; pushHist(); setEdits(o=>({...o,_bg:{...(o._bg||{}),split:v}})); };
    window.addEventListener('mousemove',mv); window.addEventListener('mouseup',up); };
  const openUnitPop=u=>{ if(!peUnitFields(u,spec).length)return false; pushHist(); setPop({t:'unit',k:u.u,sec:u.sec}); return true; };
  const openSecPop=s=>{ if(!peFields(s.k,spec).length)return; pushHist(); setPop({t:'sec',k:s.k}); };
  const onSecDbl=(e,s)=>{ e.preventDefault(); e.stopPropagation(); const u=unitAt(toP(e),s.k); if(u){ setFocus(s.k); setSel([{t:'unit',k:u.u}]); openUnitPop(u); } else { setSel([{t:'sec',k:s.k}]); openSecPop(s); } };
  const onCtx=(e,t,k)=>{ e.preventDefault(); e.stopPropagation(); if(!isSel(t,k)) setSel([{t,k}]); setPop(null); setBgSel(false); const r=wrapRef.current.getBoundingClientRect(); setCtx({x:e.clientX-r.left,y:e.clientY-r.top,t,k}); };
  const onUnitDbl=(e,u)=>{ e.preventDefault(); e.stopPropagation(); setSel([{t:'unit',k:u.u}]); openUnitPop(u); };
  useEffect(()=>{ const h=e=>{ const tag=document.activeElement&&document.activeElement.tagName; if(/INPUT|TEXTAREA|SELECT/.test(tag))return;
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){ e.preventDefault(); e.stopPropagation(); undo(); return; }
      if(e.key==='Escape'){ e.stopPropagation(); if(pop)setPop(null); else if(focus){ setSel([{t:'sec',k:focus}]); setFocus(null); } else { setSel([]); setBgSel(false); } return; }
      if((e.ctrlKey||e.metaKey)&&(e.code==='BracketRight'||e.code==='BracketLeft')){ e.preventDefault(); e.stopPropagation(); doOrder(e.code==='BracketRight'?(e.shiftKey?'front':'fwd'):(e.shiftKey?'back':'bwd')); return; }
      if(e.key==='Escape'&&(ctx||help)){ e.stopPropagation(); setCtx(null); setHelp(false); return; }
      if(e.key==='Enter'&&one){ e.preventDefault(); if(one.t==='unit'){ const u=units.find(x=>x.u===one.k); if(u)openUnitPop(u); } else { const s=secs.find(x=>x.k===one.k); if(s)openSecPop(s); } return; }
      if(items.length&&/^Arrow/.test(e.key)){ e.preventDefault(); e.stopPropagation(); const st=e.shiftKey?20:2, dx=e.key==='ArrowLeft'?-st:e.key==='ArrowRight'?st:0, dy=e.key==='ArrowUp'?-st:e.key==='ArrowDown'?st:0; const its=items.filter(i=>!(i.t==='sec'&&i.lock)); if(!its.length)return;
        pushHist(); setEdits(o=>{ const n={...o}; its.forEach(it=>{ n[it.k]=moveEdit(it,dx,dy,o); }); return n; }); }
      if(e.key===' '||e.key==='Home'||e.key.toLowerCase()==='f') e.stopPropagation(); };
    window.addEventListener('keydown',h,true); return()=>window.removeEventListener('keydown',h,true); },[sel,pop,focus,undo,pushHist,result,spec,ctx,help,edits]);
  const S=s=>({left:s.x*scale,top:s.y*scale,width:s.w*scale,height:s.h*scale});
  const popUnit=pop&&pop.t==='unit'?(units.find(u=>u.u===pop.k)||{u:pop.k}):null;
  const popRect=pop?(pop.t==='unit'?popUnit:secs.find(s=>s.k===pop.k)):null;
  const popStyle=popRect&&popRect.x!=null?(()=>{ const pw=300, cw=W*scale, ch=H*scale; let left=popRect.x*scale+popRect.w*scale+10; if(left+pw>cw) left=Math.max(6,popRect.x*scale-pw-10); if(left<6||left+pw>cw) left=Math.max(6,Math.min(cw-pw-6,popRect.x*scale)); let top=Math.max(6,Math.min(ch-60,popRect.y*scale)); return {left,top,width:pw}; })():null;
  const fields=pop?(pop.t==='unit'?peUnitFields(popUnit,spec):peFields(pop.k,spec)):[];
  const BG=edits._bg||{}; const setBG=patch=>{ pushHist(); setEdits(o=>({...o,_bg:{...(o._bg||{}),...patch}})); }; const P_=bgI.panel;
  const multi=items.length>1, gb=union(items.filter(i=>!(i.t==='sec'&&i.lock)));
  const hint=focus?'요소 단계 · Shift+클릭/드래그: 여러 개 · 모서리: 반대쪽 고정(Ctrl/Alt: 가운데) · 더블클릭: 글자 수정 · Esc: 밖으로':'클릭: 구역 · 한 번 더 클릭: 안쪽 요소 · Shift+클릭/빈 곳 드래그: 여러 개 · 빈 곳 클릭: 배경';
  const handles=(list,mode)=>list.map(c=><i key={c} className={`pe-h ${c}`} onMouseDown={e=>onHandle(e,mode,c)}/>);
  return(<div className="pe" ref={wrapRef} onMouseDown={onWrapDown}>
    <canvas ref={cvRef} className="pe-cv"/>
    {!dragging&&!focus&&secs.map(s=>{ const on=isSel('sec',s.k); return <div key={s.k} className={`pe-box ${s.editable?'':'lock'} ${on?'on':''} ${overlaps.has(s.k)?'bad':''}`} style={S(s)} title={(PE_LABEL[s.k]||s.k)+' · 클릭 후 한 번 더 클릭: 안쪽 요소 · 더블클릭: 글자 수정'}
      onMouseDown={e=>onObjDown(e,'sec',s.k)} onDoubleClick={e=>onSecDbl(e,s)} onContextMenu={e=>onCtx(e,'sec',s.k)}>
      {on&&!multi&&<span className="pe-tag">{PE_LABEL[s.k]||s.k}{s.edited?' · 직접 배치':''}{!s.editable?' · 위치 고정':''}</span>}
      {on&&!multi&&s.editable&&handles(['nw','ne','sw','se'],'resize')}
      {overlaps.has(s.k)&&!on&&<span className="pe-warn">겹침</span>}
    </div>; })}
    {!dragging&&focus&&(()=>{ const fs=secs.find(s=>s.k===focus); return <>{fs&&<div className="pe-focus" style={S(fs)}><span className="pe-ftag">{PE_LABEL[focus]||focus} 안쪽</span></div>}
      {units.filter(u=>u.sec===focus).sort((a,b)=>b.w*b.h-a.w*a.h).map(u=>{ const on=isSel('unit',u.u), bad=uBad[u.u]; return <div key={u.u} className={`pe-box unit ${u.shape?'shape':''} ${on?'on':''} ${bad?'bad':''}`} style={S(u)} title={PE_ULABEL(u.u)+' · 드래그: 이동 · 더블클릭: 글자 수정'}
        onMouseDown={e=>onObjDown(e,'unit',u.u)} onDoubleClick={e=>onUnitDbl(e,u)} onContextMenu={e=>onCtx(e,'unit',u.u)}>
        {on&&!multi&&<span className="pe-tag">{PE_ULABEL(u.u)}{u.shape?' · 도형':''}{u.edited?' · 직접 배치':''}</span>}
        {on&&!multi&&(u.shape?handles(['nw','n','ne','e','se','s','sw','w'],'shape'):handles(['nw','ne','sw','se'],'resize'))}
        {bad&&!on&&<span className="pe-warn">{bad}</span>}</div>; })}</>; })()}
    {!dragging&&multi&&gb&&<div className="pe-group" style={S(gb)}><span className="pe-gtag">{items.length}개 선택</span>{handles(['nw','ne','sw','se'],'resize')}</div>}
    {box&&<div className="pe-box on drag" style={S(box)}/>}
    {marq&&<div className="pe-marq" style={S(marq)}/>}
    {guides.map((g,i)=>g.x!=null?<div key={i} className={`pe-gx ${g.lock?'lock':''}`} style={{left:g.x*scale}}/>:<div key={i} className={`pe-gy ${g.lock?'lock':''}`} style={{top:g.y*scale}}/>)}
    {bgSel&&P_&&<div className="pe-panel" style={S(P_)}/>}
    {bgSel&&P_&&P_.dir&&(()=>{ const v=split!=null?split:(P_.dir==='v'?P_.x+P_.w:P_.y); return P_.dir==='v'?<div className="pe-split v" style={{left:v*scale-5,top:P_.y*scale,height:P_.h*scale}} onMouseDown={beginSplit} title="드래그해서 패널 폭 조절"><i/></div>
      :<div className="pe-split h" style={{top:v*scale-5,left:P_.x*scale,width:P_.w*scale}} onMouseDown={beginSplit} title="드래그해서 패널 높이 조절"><i/></div>; })()}
    {bgSel&&<div className="pe-pop pe-bg" style={{left:10,top:10,width:286}} onMouseDown={e=>e.stopPropagation()}>
      <div className="pe-pop-h">배경<button onClick={()=>setBgSel(false)}>✕</button></div>
      <div className="pe-f"><span>바탕 색</span><div className="pe-sw">{peSwatches(!!bgI.baseDark).map(c=><b key={c} style={{background:c}} className={BG.base===c?'on':''} onClick={()=>setBG({base:c})}/>)}</div></div>
      {P_&&<div className="pe-f"><span>강조 패널 색{P_.dir?' · 경계선 드래그로 크기 조절':''}</span><div className="pe-sw">{peSwatches(true).map(c=><b key={c} style={{background:c}} className={BG.panel===c?'on':''} onClick={()=>setBG({panel:c})}/>)}</div></div>}
      {bgI.hasDeco&&<label className="pe-chk"><input type="checkbox" checked={BG.deco!==false} onChange={e=>setBG({deco:e.target.checked})}/> 배경 장식 표시</label>}
      <div className="pe-pop-n">글자가 잘 보이도록 디자인 밝기에 맞는 색만 보여 드립니다.</div>
      <button className="pe-mini" disabled={!edits._bg} onClick={()=>{ pushHist(); setEdits(o=>{ const n={...o}; delete n._bg; return n; }); }}>배경 원래대로</button>
    </div>}
    {pop&&popStyle&&<div className="pe-pop" style={popStyle} onMouseDown={e=>e.stopPropagation()} onDoubleClick={e=>e.stopPropagation()}>
      <div className="pe-pop-h">{pop.t==='unit'?PE_ULABEL(pop.k):(PE_LABEL[pop.k]||pop.k)} 글자 수정<button onClick={()=>setPop(null)}>✕</button></div>
      {fields.map(([lb,val,set,ml],i)=><label key={i} className="pe-f"><span>{lb}</span>{ml?<textarea rows={Math.min(6,Math.max(2,String(val||'').split('\n').length))} value={val||''} onChange={e=>applyText(pop.t==='unit'?pop.sec:pop.k,s=>set(s,e.target.value))}/>:<input type="text" autoFocus={i===0} value={val||''} onChange={e=>applyText(pop.t==='unit'?pop.sec:pop.k,s=>set(s,e.target.value))} onKeyDown={e=>{ if(e.key==='Enter'||e.key==='Escape'){ e.preventDefault(); setPop(null); } }}/>}</label>)}
      <div className="pe-pop-n">왼쪽 '내용 입력' 원문에도 함께 반영됩니다.</div>
    </div>}
    {ctx&&(()=>{ const it=itemOf(ctx.t,ctx.k); const canTxt=one&&(one.t==='unit'?peUnitFields(units.find(x=>x.u===one.k)||{u:one.k},spec).length:peFields(one.k,spec).length); const lockSec=it&&it.t==='sec'&&it.lock;
      const go=f=>()=>{ setCtx(null); f(); }; const cw=W*scale, left=Math.min(ctx.x,cw-230), top=Math.min(ctx.y,H*scale-260);
      return <div className="pe-ctx" style={{left,top}} onMouseDown={e=>e.stopPropagation()} onContextMenu={e=>e.preventDefault()}>
        <div className="pe-ctx-h">{items.length>1?`${items.length}개 선택`:(it?(it.t==='sec'?(PE_LABEL[it.k]||it.k):PE_ULABEL(it.k)):'')}</div>
        {canTxt?<button onClick={go(()=>{ if(one.t==='unit'){ const u=units.find(x=>x.u===one.k); if(u)openUnitPop(u); } else { const sc=secs.find(x=>x.k===one.k); if(sc)openSecPop(sc); } })}>✎ 글자 수정<kbd>Enter</kbd></button>:null}
        {it&&it.t==='sec'&&items.length===1&&units.some(x=>x.sec===it.k)?<button onClick={go(()=>{ const u=units.filter(x=>x.sec===it.k).sort((a,b)=>b.w*b.h-a.w*a.h)[0]; setFocus(it.k); setSel(u?[{t:'unit',k:u.u}]:[]); })}>⤵ 안쪽 요소 고르기<kbd>한 번 더 클릭</kbd></button>:null}
        <i/>
        <button onClick={go(()=>doOrder('front'))}>⤒ 맨 앞으로<kbd>{PE_K}+Shift+]</kbd></button>
        <button onClick={go(()=>doOrder('fwd'))}>↑ 앞으로<kbd>{PE_K}+]</kbd></button>
        <button onClick={go(()=>doOrder('bwd'))}>↓ 뒤로<kbd>{PE_K}+[</kbd></button>
        <button onClick={go(()=>doOrder('back'))}>⤓ 맨 뒤로<kbd>{PE_K}+Shift+[</kbd></button>
        <i/>
        {focus?<button onClick={go(()=>{ setSel([{t:'sec',k:focus}]); setFocus(null); })}>⤴ 구역으로 나가기<kbd>Esc</kbd></button>:null}
        <button onClick={go(()=>{ setSel([]); })}>선택 해제<kbd>Esc</kbd></button>
      </div>; })()}
    {help&&<div className="pe-help" onMouseDown={e=>e.stopPropagation()} onDoubleClick={e=>e.stopPropagation()}>
      <div className="pe-pop-h">직접 편집 사용법 · 단축키<button onClick={()=>setHelp(false)}>✕</button></div>
      <div className="pe-help-g"><div><h5>마우스</h5>
        <p><kbd>클릭</kbd>구역 선택 (제목 영역·박스 등)</p><p><kbd>한 번 더 클릭</kbd>그 안의 글자·도형 하나 선택</p><p><kbd>더블클릭</kbd>글자 수정</p><p><kbd>드래그</kbd>이동 (가까운 선에 자석처럼 붙음)</p><p><kbd>Shift+드래그</kbd>수평·수직으로만 이동</p><p><kbd>{PE_MAC?'⌥/⌘':'Ctrl/Alt'}+드래그</kbd>자석 끄고 자유 이동</p>
        <p><kbd>Shift+클릭</kbd>여러 개 선택 추가/해제</p><p><kbd>빈 곳 드래그</kbd>사각형으로 여러 개 선택</p><p><kbd>빈 곳 클릭</kbd>배경 (색·장식·패널 크기)</p><p><kbd>오른쪽 클릭</kbd>순서·수정 메뉴</p></div>
        <div><h5>크기 조절</h5><p><kbd>모서리 끌기</kbd>반대쪽 모서리 고정</p><p><kbd>{PE_MAC?'⌥/⌘':'Ctrl/Alt'}+끌기</kbd>가운데 기준</p><p><kbd>Shift+끌기</kbd>도형 비율 고정</p><p><kbd>도형 변 손잡이</kbd>가로·세로 한 방향</p>
        <h5>키보드</h5><p><kbd>화살표</kbd>2px 이동 · <kbd>Shift+화살표</kbd>20px</p><p><kbd>{PE_K}+Z</kbd>되돌리기</p><p><kbd>Enter</kbd>글자 수정 · <kbd>Esc</kbd>한 단계 밖으로</p><p><kbd>{PE_K}+]</kbd>앞으로 · <kbd>{PE_K}+[</kbd>뒤로</p><p><kbd>{PE_K}+Shift+] / [</kbd>맨 앞 / 맨 뒤</p></div></div>
      <div className="pe-pop-n">이 창은 아래 막대의 <b>? 단축키</b> 버튼으로 다시 열 수 있습니다.</div>
    </div>}
    <div ref={barRef} className={`pe-bar ${bar.min?'min':''} ${bar.x!=null?'placed':''}`} style={bar.x!=null?{left:bar.x,top:bar.y,bottom:'auto',transform:'none'}:null} onMouseDown={e=>e.stopPropagation()} onDoubleClick={e=>e.stopPropagation()}>
      <span className="pe-grip" title="끌어서 옮기기" onMouseDown={e=>{ e.preventDefault(); e.stopPropagation(); const wr=wrapRef.current.getBoundingClientRect(), br=barRef.current.getBoundingClientRect(), mon=wrapRef.current.closest('.monitor'), mr=mon?mon.getBoundingClientRect():wr; const ox=e.clientX-br.left, oy=e.clientY-br.top;
        const mv=ev=>{ let x=ev.clientX-ox-wr.left, y=ev.clientY-oy-wr.top; x=Math.max(mr.left-wr.left,Math.min(mr.right-wr.left-br.width,x)); y=Math.max(mr.top-wr.top,Math.min(mr.bottom-wr.top-br.height,y)); const nb={...PE_BAR,x,y}; PE_BAR=nb; setBar(nb); };
        const up=()=>{ window.removeEventListener('mousemove',mv); window.removeEventListener('mouseup',up); }; window.addEventListener('mousemove',mv); window.addEventListener('mouseup',up); }}>⋮⋮</span>
      {bar.min?<><b>✎</b><button onClick={()=>{ const nb={...PE_BAR,min:false}; PE_BAR=nb; setBar(nb); }} title="펼치기">▸</button><button className="pri" onClick={onDone}>✓ 저장</button></>
      :<><b className="pe-ttl">✎ 직접 편집<small>{items.length>1?`${items.length}개 선택`:one?(one.t==='sec'?(PE_LABEL[one.k]||one.k):PE_ULABEL(one.k)):focus?`${PE_LABEL[focus]||focus} 안쪽`:'선택 없음'}</small></b>
      <button onClick={undo} disabled={!canUndo} title="마지막 작업 되돌리기">↶ 되돌리기<kbd>{PE_K}+Z</kbd></button>
      {one&&(one.t==='unit'?peUnitFields(units.find(x=>x.u===one.k)||{u:one.k},spec).length:peFields(one.k,spec).length)?<button onClick={()=>{ if(one.t==='unit'){ const u=units.find(x=>x.u===one.k); if(u)openUnitPop(u); } else { const sc=secs.find(x=>x.k===one.k); if(sc)openSecPop(sc); } }} title="선택한 글자 수정">✎ 글자 수정<kbd>Enter</kbd></button>:null}
      {items.length?<span className="pe-grp"><button onClick={()=>doOrder('front')} title={`맨 앞으로 (${PE_K}+Shift+])`}>⤒ 맨 앞<kbd>{PE_K}⇧]</kbd></button><button onClick={()=>doOrder('fwd')} title={`앞으로 (${PE_K}+])`}>↑ 앞으로<kbd>{PE_K}]</kbd></button><button onClick={()=>doOrder('bwd')} title={`뒤로 (${PE_K}+[)`}>↓ 뒤로<kbd>{PE_K}[</kbd></button><button onClick={()=>doOrder('back')} title={`맨 뒤로 (${PE_K}+Shift+[)`}>⤓ 맨 뒤<kbd>{PE_K}⇧[</kbd></button></span>:null}
      {focus?<button onClick={()=>{ setSel([{t:'sec',k:focus}]); setFocus(null); }} title="구역 단계로 나가기">⤴ 밖으로<kbd>Esc</kbd></button>:items.length?<button onClick={()=>setSel([])} title="선택 해제">선택 해제<kbd>Esc</kbd></button>:null}
      <button onClick={resetLayout} disabled={!Object.keys(edits).length} title={`${ratioName||''} 영상에서 직접 바꾼 위치·크기·배경·순서를 처음으로`}>배치 초기화</button>
      <button className={help?'on':''} onClick={()=>setHelp(h=>!h)} title="사용법·단축키 보기">? 단축키</button>
      <button className="pri" onClick={onDone} title={`${ratioName||''} 편집 상태를 저장하고 편집을 마칩니다`}>✓ 편집 완료 · {ratioName||''} 저장</button>
      <button className="pe-min" title="접기" onClick={()=>{ const nb={...PE_BAR,min:true}; PE_BAR=nb; setBar(nb); }}>▾</button></>}
    </div>
  </div>);
}
/* ================================================================ TUTORIAL (first-run tour) */
const TOUR_KEY='barunAxTourSeen_v1';
const tourSeen=()=>{ try{ return !!localStorage.getItem(TOUR_KEY); }catch(e){ return false; } };
const tourMark=()=>{ try{ localStorage.setItem(TOUR_KEY,'1'); }catch(e){} };
const TOUR_STEPS=[
  {tab:'template',sec:'입문자용',sel:'.mtabs .ptab:nth-child(1)',t:'영상 제작(입문자용)',b:'템플릿을 고르고 문구만 바꾸면 병원 브랜드 모션 영상이 바로 만들어지는 모드입니다. 처음이라면 여기서 시작하세요.'},
  {tab:'template',sec:'입문자용',sel:'[data-tour="원클릭 샘플"]',t:'원클릭 샘플',b:'누르면 문구·디자인·배경음악이 한 번에 채워집니다. 만들려는 영상과 비슷한 샘플을 고른 뒤 고치면 가장 빠릅니다.'},
  {tab:'template',sec:'입문자용',sel:'[data-tour="디자인 샘플"]',t:'디자인 샘플',b:'색상·모션·배경음악 분위기를 함께 바꿉니다. 맨 위 \'자동 추천\'을 누르면 입력한 문구에 맞는 디자인을 골라 줍니다. 디자인을 눌러도 재생되지 않으니, 재생 버튼으로 확인하세요.'},
  {tab:'template',sec:'입문자용',sel:'[data-tour="텍스트 입력"]',t:'텍스트 입력',b:'제목·문구·안내를 바꾸면 영상에 바로 반영됩니다. 맨 위 \'부서 입력\'에 부서명을 넣으면 화면에 함께 표시돼요.'},
  {tab:'template',sec:'입문자용',sel:'[data-tour="원하는 이미지로 영상 제작"]',t:'이미지로 영상 만들기',b:'이미 만든 포스터나 AI 이미지를 끌어다 놓으면, 그 이미지가 장면별로 움직이는 영상이 됩니다.'},
  {tab:'template',sec:'입문자용',sel:'[data-tour="ratio"]',t:'가로형 / 세로형',b:'대기실 모니터용은 가로형, 휴대폰·숏폼용은 세로형을 고르세요.'},
  {tab:'template',sec:'입문자용',sel:'.transport .tbtns',t:'미리 보기',b:'모션과 사운드를 함께 재생해 봅니다. 키보드 Space로 재생/일시정지할 수 있어요.'},
  {tab:'template',sec:'입문자용',sel:'.export .xbtn, .railbtn.cta',t:'비디오 파일로 만들기',b:'MP4 영상 파일로 저장합니다. 효과음과 배경음악까지 함께 담겨요.'},
  {tab:'prompt',sec:'숙련자용',sel:'.mtabs .ptab:nth-child(2)',t:'영상 제작(숙련자용)',b:'안내문 내용을 글로 쓰면 포스터를 자동으로 디자인하고, 요소가 하나씩 등장하는 영상까지 만들어 주는 모드입니다.'},
  {tab:'prompt',sec:'숙련자용',sel:'[data-tour="내용 입력"]',t:'내용 입력',b:'\'제목:\', \'부제:\', \'[박스]\' 같은 규칙으로 쓰면 더 정확하게 배치돼요. 오른쪽 위 \'작성 규칙\'을 누르면 규칙과 예시가 나옵니다.'},
  {tab:'prompt',sec:'숙련자용',sel:'.ptex',t:'예시 불러오기',b:'처음에는 예시를 불러와서 내용만 고쳐 쓰는 게 가장 쉽습니다.'},
  {tab:'prompt',sec:'숙련자용',sel:'.ptactions .xbtn',t:'포스터 + 영상 만들기',b:'누르면 포스터와 영상이 만들어집니다. 내용이나 AI 엔진·사진을 바꾼 뒤에는 \'위 내용으로 영상 제작\'를 누르세요. 바로 아래에서 다른 디자인 보기와 포스터 저장도 할 수 있어요.',demo:true},
  {tab:'prompt',sec:'숙련자용',sel:'[data-tour="사진 (선택)"]',t:'사진 넣기',b:'강사·원장님 사진을 넣으면 포스터에 함께 배치됩니다. 배경이 투명한 PNG가 가장 깔끔해요.'},
  {tab:'prompt',sec:'숙련자용',sel:'[data-tour="포스터 디자인"]',t:'포스터 디자인',b:'30가지 디자인 중에서 고르거나 \'다른 디자인\'으로 바꿔 볼 수 있어요. 가로형·세로형 크기에 맞춰 자동으로 배치됩니다.'},
  {tab:'prompt',sec:'숙련자용',sel:'.pe-enter',t:'화면에서 직접 편집',b:'글자·도형·사진을 직접 옮기고 크기와 순서를 바꿀 수 있어요. 편집 중에는 \'? 단축키\' 버튼으로 자세한 사용법을 볼 수 있고, 가로형·세로형 편집은 따로 저장됩니다.'},
  {tab:'prompt',sec:'숙련자용',sel:'[data-tour="save"]',t:'저장하기',b:'포스터는 PNG 이미지로, 영상은 오른쪽 아래 \'비디오 파일로 만들기\'로 저장합니다.'},
];
function TourIntro({onYes,onNo}){
  useEffect(()=>{ const h=e=>{ if(e.key==='Escape'){ e.stopPropagation(); onNo(); } }; window.addEventListener('keydown',h,true); return()=>window.removeEventListener('keydown',h,true); },[]);
  return(<div className="modal tour-intro"><div className="mcard rcard tcard">
    <div className="tour-ico">👋</div>
    <div className="rq">처음이신가요?</div>
    <div className="rd">사용 방법을 익혀보시겠습니까?<br/>1~2분이면 <b>입문자용</b>과 <b>숙련자용</b> 기능을 차례로 둘러볼 수 있어요.</div>
    <div className="mf"><button className="btn" onClick={onNo}>아니오</button><button className="btn cta" autoFocus onClick={onYes}>예</button></div>
    <div className="tour-foot">나중에 상단의 <b>? 사용법</b> 버튼으로 언제든 다시 볼 수 있습니다.</div>
  </div></div>);
}
function Tour({step,setStep,onClose,goTab,prepare}){
  const [rect,setRect]=useState(null); const [vw,setVw]=useState([window.innerWidth,window.innerHeight]); const tipRef=useRef(null); const [tipH,setTipH]=useState(180); const [ready,setReady]=useState(-1); const tipPos=useRef(null);
  const S=TOUR_STEPS[step], N=TOUR_STEPS.length, done=step>=N;
  const secSteps=S?TOUR_STEPS.filter(x=>x.sec===S.sec):[], secIdx=S?secSteps.indexOf(S)+1:0;
  useEffect(()=>{ if(done){ setRect(null); return; } goTab(S.tab); if(S.demo) prepare(); let alive=true;
    /* 1) find the target  2) scroll it to the centre and WAIT until the scroll has settled (spotlight stays put meanwhile)
       3) move spotlight + tip once to the final spot  4) keep tracking every frame for later layout changes */
    const find=()=>{ const els=[...document.querySelectorAll(S.sel)].filter(el=>el.offsetParent!==null); return els[0]||null; };
    let raf=0, phase='find', still=0, last=null, t0=performance.now(), tS=0;
    const same=(a,b)=>a&&b&&Math.abs(a.x-b.x)<.5&&Math.abs(a.y-b.y)<.5&&Math.abs(a.w-b.w)<.5&&Math.abs(a.h-b.h)<.5;
    const tick=()=>{ if(!alive)return; const el=find(), now=performance.now();
      if(!el){ if(phase!=='find'||now-t0>1500) setRect(null); phase='find'; }
      else { const b=el.getBoundingClientRect(), r={x:b.x,y:b.y,w:b.width,h:b.height};
        if(phase==='find'){ phase='scroll'; tS=now; still=0; last=r; try{ el.scrollIntoView({block:'center',behavior:'smooth'}); }catch(e){} }
        else if(phase==='scroll'){ still=same(r,last)?still+1:0; last=r; if((still>=6&&now-tS>120)||now-tS>1400){ phase='track'; setRect(r); setReady(step); } }
        else setRect(o=>same(o,r)?o:r); }
      raf=requestAnimationFrame(tick); };
    raf=requestAnimationFrame(tick); return()=>{ alive=false; cancelAnimationFrame(raf); }; },[step]);
  useEffect(()=>{ const r=()=>setVw([window.innerWidth,window.innerHeight]); window.addEventListener('resize',r); return()=>window.removeEventListener('resize',r); },[]);
  useLayoutEffect(()=>{ if(tipRef.current){ const h=tipRef.current.offsetHeight; if(Math.abs(h-tipH)>1) setTipH(h); } });
  useEffect(()=>{ const h=e=>{ if(e.key==='Escape'){ e.stopPropagation(); e.preventDefault(); onClose(); } else if(e.key==='ArrowRight'||e.key==='Enter'){ e.stopPropagation(); e.preventDefault(); setStep(s=>s+1); } else if(e.key==='ArrowLeft'){ e.stopPropagation(); e.preventDefault(); setStep(s=>Math.max(0,s-1)); } else if(e.key===' '){ e.stopPropagation(); e.preventDefault(); } };
    window.addEventListener('keydown',h,true); return()=>window.removeEventListener('keydown',h,true); },[step]);
  const [W,H]=vw, pad=6, TW=330;
  let tip={left:W/2-TW/2,top:H/2-tipH/2}, arrow=null;
  if(rect&&!done){ const R={x:rect.x-pad,y:rect.y-pad,w:rect.w+2*pad,h:rect.h+2*pad}, g=14;
    if(R.x+R.w+g+TW<W-10){ tip={left:R.x+R.w+g,top:Math.max(10,Math.min(H-tipH-10,R.y+R.h/2-tipH/2))}; arrow='l'; }
    else if(R.x-g-TW>10){ tip={left:R.x-g-TW,top:Math.max(10,Math.min(H-tipH-10,R.y+R.h/2-tipH/2))}; arrow='r'; }
    else if(R.y+R.h+g+tipH<H-10){ tip={left:Math.max(10,Math.min(W-TW-10,R.x+R.w/2-TW/2)),top:R.y+R.h+g}; arrow='t'; }
    else { tip={left:Math.max(10,Math.min(W-TW-10,R.x+R.w/2-TW/2)),top:Math.max(10,R.y-g-tipH)}; arrow='b'; } }
  // while the panel is still scrolling to the next target, keep the tip where it was (no half-way jumps)
  if(ready!==step&&rect&&!done&&tipPos.current) { tip=tipPos.current.tip; arrow=tipPos.current.arrow; } else tipPos.current={tip,arrow};
  return(<div className="tour" onMouseDown={e=>e.stopPropagation()}>
    <div className="tour-block"/>
    {rect&&!done?<div className="tour-spot" style={{left:rect.x-pad,top:rect.y-pad,width:rect.w+2*pad,height:rect.h+2*pad}}/>:<div className="tour-dim"/>}
    <div ref={tipRef} className={`tour-tip ${arrow?'a-'+arrow:''}`} style={{left:tip.left,top:tip.top,width:TW}}>
      {done?<>
        <div className="tour-h"><span className="tour-sec">완료</span></div>
        <div className="tour-t">사용 방법 안내가 끝났습니다 🎉</div>
        <div className="tour-b">이제 직접 만들어 보세요. 다시 보고 싶으면 상단의 <b>? 사용법</b> 버튼을 누르면 됩니다.</div>
        <div className="tour-nav"><span/><button className="btn cta" autoFocus onClick={onClose}>시작하기</button></div>
      </>:<>
        <div className="tour-h"><span className="tour-sec">{S.sec}</span><span className="tour-n">{secIdx} / {secSteps.length}</span><button className="tour-x" onClick={onClose} title="안내 닫기 (Esc)">건너뛰기 ✕</button></div>
        <div className="tour-t">{S.t}</div>
        <div className="tour-b">{S.b}</div>
        <div className="tour-bar"><i style={{width:`${(step+1)/N*100}%`}}/></div>
        <div className="tour-nav"><button className="btn" disabled={step===0} onClick={()=>setStep(s=>Math.max(0,s-1))}>← 이전</button>
          <button className="btn cta" autoFocus onClick={()=>setStep(s=>s+1)}>{step===N-1?'마치기':TOUR_STEPS[step+1]&&TOUR_STEPS[step+1].sec!==S.sec?'숙련자용으로 →':'다음 →'}</button></div>
      </>}
    </div>
  </div>);
}
/* ---- design-sample auto recommendation (beginner mode) ---- */
const REC_RULES=[
  ['urg',/긴급|중요|주의|경고|경보|폐쇄|중단|점검|화재|대피|정전|감염|격리|빙판|낙상|미끄|금지|위험/g],
  ['news',/속보|소식|뉴스|발표|선정|수상|개원|오픈|도입|인증|최초/g],
  ['camp',/캠페인|이벤트|행사|축제|챌린지|걷기|운동|봉사|참여|모집|기부|헌혈|체험|함께/g],
  ['editorial',/강좌|강의|세미나|교육|특강|컨퍼런스|학회|아카데미|토크/g],
  ['pastel',/어린이|아이|가족|감사|축하|생일|어버이|명절|크리스마스|연말|새해|선물/g],
  ['cinema',/기념|주년|영상제|역사|비전|선포/g],
  ['medical',/진료|수술|치료|척추|관절|수족부|검사|재활|물리치료|외래|입원|비수술|센터/g],
  ['trust',/안내|예약|접수|시간|변경|휴진|운영|이용|방법|위치|주차/g],
];
function recStyle(text){ const t=String(text||''); let best='trust', bs=0; REC_RULES.forEach(([k,re],i)=>{ const n=(t.match(re)||[]).length; const sc=n*10-i*.1; if(n&&sc>bs){ bs=sc; best=k; } }); return best; }

function App(){
  const eng=useRef(null); if(!eng.current) eng.current=new SoundEngine();
  const P0=PRESETS[0];
  const [dept,setDept]=useState('');
  const [title,setTitle]=useState(P0.title),[sub1,setSub1]=useState(P0.sub1),[sub2,setSub2]=useState(P0.sub2),[when,setWhen]=useState(P0.when),[where,setWhere]=useState(P0.where);
  const [style,setStyle]=useState(P0.style),[icon,setIcon]=useState(P0.icon),[styleAuto,setStyleAuto]=useState(false);
  const [pending,setPending]=useState(null);   // {img,url,name}
  const [applied,setApplied]=useState(null);   // {mode,cuts,caption,url,name,img}
  const [showApply,setShowApply]=useState(false);
  const [over,setOver]=useState(false);
  const [ratio,setRatio]=useState('169');
  const [endFade,setEndFade]=useState(true);
  const [loopOn,setLoopOn]=useState(true); const loopRef=useRef(true); loopRef.current=loopOn;
  const [reportOpen,setReportOpen]=useState(true); const [tourAsk,setTourAsk]=useState(()=>!tourSeen()); const [tourStep,setTourStep]=useState(null); const genRef=useRef(null);
  const [imgErr,setImgErr]=useState('');
  const [music,setMusic]=useState(null),[mStart,setMStart]=useState(0);
  const [bgmVol,setBgmVol]=useState(.6),[sfxVol,setSfxVol]=useState(.8),[sfxOn,setSfxOn]=useState(true);
  const [status,_setStatus]=useState('idle'); const statusRef=useRef('idle'); const setStatus=s=>{statusRef.current=s;_setStatus(s);};
  const [hasPlayed,setHasPlayed]=useState(false);
  const [curCue,setCurCue]=useState(-1); const curCueRef=useRef(-1);
  const [iconsOpen,setIconsOpen]=useState(false),[presetsOpen,setPresetsOpen]=useState(false),[stylesOpen,setStylesOpen]=useState(false);
  const [render,setRender]=useState(null);
  const [tab,setTab]=useState('template'); const [askReset,setAskReset]=useState(false); const [ptEditMode,setPtEditMode]=useState(false),[ptEditsBy,setPtEditsBy]=useState({'169':{},'916':{}}),[askEdit,setAskEdit]=useState(null),[canUndo,setCanUndo]=useState(false),[savedNote,setSavedNote]=useState(''); const pinRef=useRef(false); const histRef=useRef([]);
  const [ptText,setPtText]=useState(''),[ptSpec,setPtSpec]=useState(null),[ptDesign,setPtDesign]=useState('auto'),[ptUsed,setPtUsed]=useState(null),[ptSize,setPtSize]=useState({w:1080,h:1528}),[ptPhoto,setPtPhoto]=useState(null);
  const [ptEngine,setPtEngine]=useState('auto'),[ptKey,setPtKey]=useState(''),[ptModel,setPtModel]=useState('claude-sonnet-5-5'),[ptVariant,setPtVariant]=useState(0),[ptResult,setPtResult]=useState(null),[ptBusy,setPtBusy]=useState(false),[ptMsg,setPtMsg]=useState(null),[ptConverted,setPtConverted]=useState(false),[ptMotion,_setPtMotion]=useState('elements');
  const setPtMotion=m=>{_setPtMotion(m); setApplied(a=>a&&a.elems?{...a,motion:m}:a); tRef.current=0; loopIdx.current=0;};
  const previewRef=useRef(null), logoWRef=useRef(null), markRef=useRef(null);
  const [isFs,setIsFs]=useState(false);
  const tRef=useRef(0),loopIdx=useRef(0),Sref=useRef({}),cvRef=useRef(null),monRef=useRef(null),phRef=useRef(null),fillRef=useRef(null),tcRef=useRef(null);
  const recRef=useRef(null),recorderRef=useRef(null),progRef=useRef(null),pctRef=useRef(null),logoRef=useRef(null),fileRef=useRef(null),Aref=useRef({bg:null,poster:null});
  const ptApplied=useMemo(()=>ptResult?{mode:'poster',motion:'elements',cuts:[],caption:false,img:ptResult.canvas,url:'',name:'AI포스터_'+String((ptSpec&&ptSpec.title)||'').replace(/[\[\]\/]/g,'').slice(0,16),elems:ptResult.elems,bg:ptResult.bg,static:ptResult.canvas,pw:ptResult.canvas.width,ph:ptResult.canvas.height}:null,[ptResult]);
  const SRC=tab==='prompt'?ptApplied:applied;
  const posterOn=!!(SRC&&SRC.mode==='poster');
  const tl=useMemo(()=>buildTL(posterOn,posterOn?SRC.cuts.length+1:0,ratio,endFade,posterOn&&SRC.motion==='elements'&&SRC.elems?SRC.elems:null),[posterOn,SRC,ratio,endFade]);
  const TLref=useRef(tl); TLref.current=tl;
  const st=STYLES[style];
  Sref.current={dept,title,sub1,sub2,when,where,style,icon,ratio,status,endFade};
  Aref.current={bg:SRC&&SRC.mode==='bg'?SRC.img:null,poster:posterOn?{img:SRC.img,chapters:cutsToChapters(SRC.cuts),caption:SRC.caption,elems:SRC.motion==='elements'?SRC.elems:null,bg:SRC.bg,static:SRC.static,pw:SRC.pw,ph:SRC.ph}:null};
  useEffect(()=>{const im=new Image();im.src=LOGO;logoRef.current=im;const iw=new Image();iw.src=LOGO_W;logoWRef.current=iw;const im2=new Image();im2.src=LOGO_MARK;markRef.current=im2;},[]);
  useEffect(()=>{eng.current.setBgmVol(bgmVol);},[bgmVol]);
  useEffect(()=>{eng.current.setSfxVol(sfxVol);},[sfxVol]);
  useEffect(()=>{eng.current.sfxOn=sfxOn;},[sfxOn]);
  useEffect(()=>{ if(tRef.current>tl.dur) tRef.current=0; },[tl]);
  useEffect(()=>{ if(music&&mStart>Math.max(0,music.dur-tl.dur)) setMStart(Math.max(0,Math.round((music.dur-tl.dur)*10)/10)); },[music,tl.dur]);
  useEffect(()=>{ const e=eng.current; e.setCustom(music?{buf:music.buf,start:mStart}:null); if(music&&e.ctx&&e.playing&&statusRef.current!=='rendering') e.playCustom(tRef.current,TLref.current.dur); },[music,mStart,tl.dur]);

  /* master clock */
  useEffect(()=>{
    let raf,last=performance.now();
    const fire=(a,b)=>TLref.current.cues.forEach(c=>{if(c.t>a&&c.t<=b)eng.current.cue(c.role||roleOf(c.k),STYLES[Sref.current.style].sfx);});
    const loop=now=>{
      const st_=statusRef.current, TL=TLref.current; const dt=Math.min(st_==='rendering'?.5:.1,(now-last)/1000); last=now;
      if(st_==='playing'||st_==='rendering'){ const prev=tRef.current; let nt=prev+dt;
        if(st_==='playing'&&nt>=TL.dur){ if(loopRef.current){nt-=TL.dur;loopIdx.current++;fire(-1,nt);if(eng.current.custom)eng.current.playCustom(nt,TL.dur);} else {fire(prev,TL.dur);nt=TL.dur;eng.current.endAndReset();statusRef.current='paused';_setStatus('paused');} } else fire(prev,nt);
        tRef.current=nt;
        { const endsHere=st_==='rendering'||!loopRef.current, endT=st_==='rendering'?TL.dur+END_PAD:TL.dur, FL=1.6, e=eng.current;
          if(endsHere&&nt>=endT-FL&&nt<endT){ e.fadeOutAll(Math.max(.2,endT-nt)); }
          else if(e.fading&&(!endsHere||nt<endT-FL)){ e.restoreMaster(.3); } }
        if(st_==='rendering'&&nt>=TL.dur+END_PAD) finishRender(); }
      const S=Sref.current, t=S.status==='idle'?(TL.poster?0:IDLE_T):Math.min(tRef.current,TL.dur);
      const A={...Aref.current,logo:logoRef.current,loopIdx:loopIdx.current,preview:previewRef.current};
      const c=cvRef.current;
      if(c&&statusRef.current!=='rendering'){const dpr=Math.min(2,window.devicePixelRatio||1),w=Math.round(c.clientWidth*dpr),h=Math.round(c.clientHeight*dpr); if(w>0&&h>0){if(c.width!==w||c.height!==h){c.width=w;c.height=h;} drawFrame(c.getContext('2d'),w,h,t,S,A,TL);}}
      if(statusRef.current==='rendering'&&recRef.current){const rc=recRef.current; drawFrame(rc.getContext('2d'),rc.width,rc.height,t,{...S,status:'rendering'},{...A,loopIdx:0},TL);
        const p=cl(tRef.current/(TL.dur+END_PAD)); if(progRef.current)progRef.current.style.width=(p*100)+'%'; if(pctRef.current)pctRef.current.textContent=Math.round(p*100)+'%';}
      const pct=(S.status==='idle'?0:t/TL.dur*100)+'%'; if(phRef.current)phRef.current.style.left=pct; if(fillRef.current)fillRef.current.style.width=pct;
      if(tcRef.current)tcRef.current.firstChild.textContent=`00:${(S.status==='idle'?0:t).toFixed(2).padStart(5,'0')}`;
      let ci=-1; if(S.status!=='idle')TL.cues.forEach((q,i)=>{if(q.t<=t)ci=i;}); if(ci!==curCueRef.current){curCueRef.current=ci;setCurCue(ci);}
      raf=requestAnimationFrame(loop);
    };
    raf=requestAnimationFrame(loop); return()=>cancelAnimationFrame(raf);
  },[]);

  /* transport */
  const play=()=>{ setPtEditMode(false); const e=eng.current,s=statusRef.current; e.init(); e.sfxOn=sfxOn; e.setBgmVol(bgmVol); e.setSfxVol(sfxVol); e.setMusic(STYLES[Sref.current.style].music);
    if(s==='playing'||s==='rendering')return;
    if(s==='paused'){ let re=false; if(tRef.current>=TLref.current.dur-.01){tRef.current=0;re=true;} if(e.playing){e.resume(); if(re)syncMusic();} else {e.start(); syncMusic();} }
    else { tRef.current=0; loopIdx.current=0; e.start(); syncMusic(); }
    setStatus('playing'); setHasPlayed(true);};
  const pause=()=>{if(statusRef.current==='playing'){eng.current.pause();setStatus('paused');}};
  const togglePlay=()=>statusRef.current==='playing'?pause():play();
  const syncMusic=()=>{const e=eng.current; if(e.custom&&e.playing) e.playCustom(tRef.current,TLref.current.dur);};
  const toStart=()=>{tRef.current=0;loopIdx.current=0;if(statusRef.current==='idle')setStatus('paused'); syncMusic();};
  const seek=s=>{if(statusRef.current==='rendering')return; tRef.current=Math.min(s,TLref.current.dur-.001); syncMusic(); if(eng.current.fading&&statusRef.current==='playing')eng.current.restoreMaster(.3); if(statusRef.current==='idle')setStatus('paused');};
  const restartIfActive=()=>{const e=eng.current,s=statusRef.current; if(s==='idle')return false; tRef.current=0; loopIdx.current=0; if(s==='paused'){ if(e.playing)e.resume(); else e.start(); setStatus('playing'); setHasPlayed(true);} syncMusic(); return true;};
  const changeStyle=k=>{setStyle(k); Sref.current.style=k; const e=eng.current; e.init(); e.setMusic(STYLES[k].music); if(!restartIfActive()) e.preview(STYLES[k].sfx);};
  const showStill=()=>{ const T=TLref.current; const cs=(T.cues||[]).filter(c=>c.k!=='outro'&&!/아웃트로/.test(c.label||'')); const lc=cs.length?cs[cs.length-1].t:T.dur*.5; const t=Math.max(0,Math.min(T.dur-1.2,lc+1.2)); if(statusRef.current==='playing'){ eng.current.pause(); setStatus('paused'); } seek(t); };
  const setStyleStill=k=>{ setStyle(k); Sref.current.style=k; const e=eng.current; e.init(); e.setMusic(STYLES[k].music); showStill(); };
  const pickStyle=k=>{ setStyleAuto(false); setStyleStill(k); };
  const recText=[title,sub1,sub2,when,where].join(' '), recKey=recStyle(recText);
  const pickAuto=()=>{ setStyleAuto(true); setStyleStill(recKey); };
  const applyPreset=p=>{setTitle(p.title);setSub1(p.sub1);setSub2(p.sub2);setWhen(p.when);setWhere(p.where);setIcon(p.icon);setStyleAuto(false);changeStyle(p.style);};
  useEffect(()=>{ if(styleAuto&&recKey!==style) setStyleStill(recKey); },[recKey,styleAuto]);
  const toggleFs=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(monRef.current&&monRef.current.requestFullscreen)monRef.current.requestFullscreen();};
  useEffect(()=>{const f=()=>setIsFs(!!document.fullscreenElement);document.addEventListener('fullscreenchange',f);return()=>document.removeEventListener('fullscreenchange',f);},[]);
  const keyRef=useRef(); keyRef.current={togglePlay,toggleFs,toStart};
  useEffect(()=>{if(!askReset)return;const h=ev=>{if(ev.key==='Escape')setAskReset(false);};window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h);},[askReset]);
  useEffect(()=>{const h=ev=>{if(/INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)||statusRef.current==='rendering'||document.querySelector('.modal')||document.querySelector('.tour'))return; if(ev.code==='Space'){ev.preventDefault();keyRef.current.togglePlay();} else if(ev.key==='f'||ev.key==='F')keyRef.current.toggleFs(); else if(ev.key==='Home')keyRef.current.toStart();};window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h);},[]);

  /* image */
  const loadFile=f=>{
    setImgErr(''); if(!f)return;
    const okType=/^image\//.test(f.type)||/\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name||'');
    if(!okType){setImgErr('JPG 또는 PNG 이미지 파일만 넣을 수 있습니다.');return;}
    const rd=new FileReader();
    rd.onerror=()=>setImgErr('이미지 파일을 읽지 못했습니다. 다시 시도해 주세요.');
    rd.onload=()=>{ const url=String(rd.result); const im=new Image();
      im.onload=()=>{ setPending({img:im,url,name:f.name}); };
      im.onerror=()=>setImgErr('이 이미지 형식은 열 수 없습니다 (HEIC 등). JPG나 PNG로 저장해서 다시 넣어 주세요.');
      im.src=url; };
    rd.readAsDataURL(f);
  };
  useEffect(()=>{ const over_=e=>{ if(e.dataTransfer&&Array.from(e.dataTransfer.types||[]).includes('Files')) e.preventDefault(); };
    const drop_=e=>{ if(!e.dataTransfer||!e.dataTransfer.files||!e.dataTransfer.files.length)return; e.preventDefault(); if(document.querySelector('.modal'))return; loadFileRef.current(e.dataTransfer.files[0]); };
    window.addEventListener('dragover',over_); window.addEventListener('drop',drop_); return()=>{window.removeEventListener('dragover',over_);window.removeEventListener('drop',drop_);}; },[]);
  const loadFileRef=useRef(); loadFileRef.current=loadFile;
  const doApply=cfg=>{ const src=pending||applied; if(!src)return; setApplied({...cfg,img:src.img,url:src.url,name:src.name}); setPending(null); setShowApply(false); tRef.current=0; loopIdx.current=0; if(statusRef.current==='idle'&&cfg.mode==='poster'){} };
  const clearImage=()=>{ setApplied(null); setPending(null); tRef.current=0; };
  const doReset=()=>{ setAskReset(false); if(statusRef.current==='rendering')return; eng.current.stop(); setMusic(null); setMStart(0); tRef.current=0; loopIdx.current=0; curCueRef.current=-1; setCurCue(-1); setHasPlayed(false); setStatus('idle');
    if(tab==='prompt'){ setPtEditMode(false); setPtEditsBy({'169':{},'916':{}}); histRef.current=[]; setCanUndo(false); setPtText(''); setPtSpec(null); setPtDesign('auto'); setPtUsed(null); setPtPhoto(null); setPtResult(null); setPtMsg(null); setPtVariant(0); setPtConverted(false); setPtBusy(false); }
    else { setDept(''); setApplied(null); setPending(null); setShowApply(false); setImgErr(''); applyPreset(P0); } };

  /* export */
  const pickMime=()=>{const L=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.4D401F,mp4a.40.2','video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];if(!window.MediaRecorder)return null;return L.find(m=>MediaRecorder.isTypeSupported(m))||'';};
  const fileName=(S,ext)=>`바른세상병원_${(posterOn?(SRC.name||'포스터').replace(/\.[^.]+$/,''):(S.title||'영상')).replace(/[\\/:*?"<>|]+/g,'').replace(/\s+/g,'_').slice(0,24)}_${S.ratio==='169'?'16x9':'9x16'}.${ext}`;
  const download=(url,name)=>{const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();};
  const startRender=async()=>{
    const e=eng.current; e.init(); e.userPaused=false; try{await e.ctx.resume();}catch(err){}
    const S={...Sref.current}, TL=TLref.current, [W,H]=S.ratio==='169'?[1920,1080]:[1080,1920], mime=pickMime(), c=document.createElement('canvas'); c.width=W; c.height=H;
    if(mime===null||!c.captureStream){setRender({phase:'error',W,H,ext:'mp4',name:'',dur:TL.dur,fmt:'',msg:'이 브라우저는 영상 녹화를 지원하지 않습니다. 최신 Chrome에서 실행해 주세요.'});return;}
    drawFrame(c.getContext('2d'),W,H,0,{...S,status:'rendering'},{...Aref.current,logo:logoRef.current,loopIdx:0},TL);
    const vs=c.captureStream(30), stream=new MediaStream([...vs.getVideoTracks(),...e.recDest.stream.getAudioTracks()]);
    let rec; try{rec=new MediaRecorder(stream,mime?{mimeType:mime,videoBitsPerSecond:12000000,audioBitsPerSecond:192000}:{});}catch(err){rec=new MediaRecorder(stream);}
    const mt=rec.mimeType||mime||'', isMp4=mt.includes('mp4'), ext=isMp4?'mp4':'webm', name=fileName(S,ext), chunks=[];
    const cm=(mime||'')+' '+mt; const fmt=isMp4?(/mp4a/.test(cm)?'MP4 (H.264 · AAC)':/opus/.test(cm)?'MP4 (H.264 · Opus)':'MP4 (H.264)'):'WebM (VP9 · Opus)';
    rec.ondataavailable=ev=>{if(ev.data&&ev.data.size)chunks.push(ev.data);};
    rec.onstop=()=>{const blob=new Blob(chunks,{type:isMp4?'video/mp4':'video/webm'});const url=URL.createObjectURL(blob);download(url,name);const rd=new FileReader();rd.onload=()=>setRender(r=>r?{...r,phase:'done',url,purl:String(rd.result),size:blob.size}:r);rd.onerror=()=>setRender(r=>r?{...r,phase:'done',url,purl:url,size:blob.size}:r);rd.readAsDataURL(blob);};
    recRef.current=c; recorderRef.current=rec; tRef.current=0; loopIdx.current=0;
    setRender({phase:'rendering',W,H,ext,name,fmt,dur:TL.dur});
    e.setMonitor(.45); e.stop(); e.setMusic(STYLES[S.style].music); e.start(); if(e.custom)e.playCustom(0,TL.dur); setStatus('rendering'); setHasPlayed(true); rec.start(250);
  };
  function finishRender(){statusRef.current='idle';_setStatus('idle');const rec=recorderRef.current;try{if(rec&&rec.state!=='inactive'){rec.requestData&&rec.requestData();rec.stop();}}catch(e){}eng.current.endAndReset();eng.current.setMonitor(1);tRef.current=0;}
  const cancelRender=()=>{const rec=recorderRef.current;if(rec){rec.onstop=null;try{rec.stop();}catch(e){}}statusRef.current='idle';setStatus('idle');eng.current.stop();eng.current.setMonitor(1);tRef.current=0;recRef.current=null;setRender(null);};
  const closeRender=()=>{if(render&&render.url)URL.revokeObjectURL(render.url);recRef.current=null;setRender(null);};

  const pauseMain=()=>{ if(statusRef.current==='playing'){eng.current.pause();setStatus('paused');} };
  const soundGroup=<Group title="소리 조절">
            <div className="mix"><span>🎵 BGM</span><input type="range" min="0" max="1" step="0.01" value={bgmVol} onChange={e=>setBgmVol(+e.target.value)}/><span>{Math.round(bgmVol*100)}%</span></div>
            <div className="mix"><span>🔔 효과음</span><input type="range" min="0" max="1.5" step="0.01" value={sfxVol} onChange={e=>setSfxVol(+e.target.value)} disabled={!sfxOn}/><span>{Math.round(sfxVol/1.5*100)}%</span></div>
            <div className="toggle"><span>등장 효과음 (SFX) 사용</span><button className={`swt ${sfxOn?'on':''}`} onClick={()=>setSfxOn(s=>!s)} aria-label="효과음 토글"/></div>
            <MusicPicker music={music} setMusic={setMusic} start={mStart} setStart={setMStart} len={tl.dur} eng={eng} onBusy={pauseMain}/>
          </Group>;
  const fhd=ratio==='169'?19.2:10.8*1.85, px=v=>Math.round(v*fhd);
  const statusTxt={idle:'준비됨',playing:'재생 중',paused:'일시정지',rendering:'비디오 파일 생성 중'}[status];
  const presetList=presetsOpen?PRESETS:PRESETS.slice(0,VISIBLE_PRESETS);
  const styleRow=k=>{const m=STYLES[k];return(<button key={k} className={`mood ${style===k&&!styleAuto?'on':''} ${style===k&&styleAuto?'auto':''}`} onClick={()=>pickStyle(k)}><span className="thumb-sw" style={{background:`linear-gradient(135deg,${m.sw[0]},${m.sw[1]})`}}/><span><b>{m.name}</b><small>{m.desc}</small></span></button>);};
  const src=pending||applied;
  /* ---- prompt mode ---- */
  const ptEdits=ptEditsBy[ratio]||{};
  const setPtEdits=up=>setPtEditsBy(o=>{ const cur=o[ratio]||{}, nx=typeof up==='function'?up(cur):up, other=ratio==='169'?'916':'169', oc={...(o[other]||{})};
    ['_zo','_zi'].forEach(k=>{ if(nx[k]!==cur[k]){ if(nx[k]==null) delete oc[k]; else oc[k]=nx[k]; } });
    if(nx._bg!==cur._bg){ const b=nx._bg||{}, ob={...(oc._bg||{})}; ['base','panel','deco'].forEach(k=>{ if(b[k]===undefined) delete ob[k]; else ob[k]=b[k]; }); if(Object.keys(ob).length) oc._bg=ob; else delete oc._bg; }
    return {...o,[ratio]:nx,[other]:oc}; });
  const ptDraw=(spec,des,variant)=>{ if(!spec)return null; const id=des==='auto'?ptRecommend(spec,!!ptPhoto):des; const [w,h]=ratio==='169'?[1920,1080]:[1080,1920];
    const r=ptRender(spec,id,w,h,{logo:logoRef.current,logoW:logoWRef.current,mark:markRef.current,photo:ptPhoto,dept:dept.trim(),edits:ptEdits},variant); setPtUsed(id); setPtResult(r); setPtConverted(false); return r; };
  useEffect(()=>{ if(ptSpec&&ptResult) ptDraw(ptSpec,ptDesign,ptVariant); },[ptSpec,ptDesign,ratio,ptPhoto,ptVariant,dept,ptEdits]);
  useEffect(()=>{ if(pinRef.current){ pinRef.current=false; return; } setPtEditsBy({'169':{},'916':{}}); histRef.current=[]; setCanUndo(false); },[ptDesign,ptVariant]);
  useEffect(()=>{ histRef.current=[]; setCanUndo(false); },[ratio]);
  useEffect(()=>{ if(status==='rendering'||tab!=='prompt'||!ptResult) setPtEditMode(false); },[status,tab,ptResult]);
  const hasEdits=r=>Object.keys(ptEditsBy[r]||{}).length>0;
  const guardEdits=fn=>{ if(hasEdits('169')||hasEdits('916')) setAskEdit(()=>fn); else fn(); };
  const peDone=()=>{ setPtEditMode(false); const nm=ratio==='169'?'가로형':'세로형', ot=ratio==='169'?'세로형':'가로형'; setSavedNote(`${nm} 편집 상태를 저장했습니다 · ${ot} 영상은 따로 편집할 수 있어요`); clearTimeout(window.__svT); window.__svT=setTimeout(()=>setSavedNote(''),3500); };
  const pushHist=()=>{ histRef.current.push({edits:ptEdits,spec:ptSpec,text:ptText}); if(histRef.current.length>60)histRef.current.shift(); setCanUndo(true); };
  const peUndo=()=>{ const h=histRef.current.pop(); setCanUndo(histRef.current.length>0); if(!h)return; setPtEdits(h.edits); setPtSpec(h.spec); setPtText(h.text); };
  const peApplyText=(k,fn)=>{ if(!ptSpec)return; const ns=fn(ptSpec); setPtText(peSyncText(ptText,k,ptSpec,ns)); setPtSpec(ns); };
  const peRenderHidden=k=>{ if(!ptSpec||!ptUsed)return null; const [w,h]=ratio==='169'?[1920,1080]:[1080,1920]; return ptRender(ptSpec,ptUsed,w,h,{logo:logoRef.current,logoW:logoWRef.current,mark:markRef.current,photo:ptPhoto,dept:dept.trim(),edits:ptEdits,hide:k},ptVariant); };
  const enterEdit=()=>{ if(statusRef.current==='playing'){ eng.current.pause(); setStatus('paused'); } if(ptDesign==='auto'&&ptUsed){ pinRef.current=true; setPtDesign(ptUsed); } setPtEditMode(true); };
  previewRef.current=null;
  const tourPrepare=()=>{ if(ptResult)return; if(!ptText.trim()){ const ex=PT_EX[0]; setPtText(ex.text); setPtDesign(ex.design); setTimeout(()=>genRef.current&&genRef.current(),120); } else setTimeout(()=>genRef.current&&genRef.current(),60); };
  const ptGenerate=async()=>{ if(!ptText.trim())return; setPtBusy(true); let spec=null, des=ptDesign, via='기본 자동 디자인';
    if(ptEngine==='claude'&&ptKey.trim()){ try{ setPtMsg({state:'busy',text:'Claude AI가 내용을 읽고 포스터를 설계하는 중…'}); const r=await ptClaude(ptText,ptKey.trim(),ptModel); spec=r.spec; if(ptDesign==='auto'&&r.design)des=r.design; via='Claude AI'; }
      catch(err){ setPtMsg({state:'warn',text:`Claude 연결 실패(${String(err.message).slice(0,50)}) → 기본 자동 디자인으로 만듭니다.`}); } }
    if(!spec) spec=ptParse(ptText);
    tRef.current=0; loopIdx.current=0; if(statusRef.current!=='rendering'){ eng.current.stop(); setStatus('idle'); }
    setPtSpec(spec); const r=ptDraw(spec,des,ptVariant); if(des!==ptDesign&&ptDesign==='auto'&&via==='Claude AI'){ setPtDesign(des); }
    setPtBusy(false); setPtMsg(m=>m&&m.state==='warn'?m:{state:'ok',text:`${via}로 포스터를 만들었습니다 · ${r?PT_DESIGN[r.design.id].name:''}. 재생 버튼을 누르면 요소별 모션그래픽으로 재생됩니다. '구역별 편집'에서 고치면 영상에도 바로 반영됩니다.`}); };
  genRef.current=ptGenerate;
  const ptRegen=()=>{ if(!ptSpec)return; const cur=(ptDesign!=='auto'?ptDesign:null)||ptUsed||ptRecommend(ptSpec,!!ptPhoto); const [g0,a0]=cur.split('-');
    const pool=PT_DESIGNS.filter(d=>d.id!==cur&&(d.group===g0||d.arch===a0)); const idx=(ptVariant+1)%pool.length; setPtDesign(pool[(Math.floor(Math.random()*pool.length)+idx)%pool.length].id); setPtVariant(v=>v+1); tRef.current=0; loopIdx.current=0; if(statusRef.current!=='rendering'){ eng.current.stop(); setStatus('idle'); } };
  const ptSave=(rk)=>{ if(!ptSpec||!ptResult)return; const cur=ratio===rk; const id=ptUsed||ptRecommend(ptSpec,!!ptPhoto); const [w,h]=rk==='169'?[1920,1080]:[1080,1920];
    const cv=cur?ptResult.canvas:ptRender(ptSpec,id,w,h,{logo:logoRef.current,logoW:logoWRef.current,mark:markRef.current,photo:ptPhoto,dept:dept.trim(),edits:ptEditsBy[rk]||{}},ptVariant).canvas;
    cv.toBlob(b=>{ if(!b)return; const url=URL.createObjectURL(b); download(url,`바른세상병원_포스터_${(ptSpec.title||'포스터').replace(/[\[\]\/\\:*?"<>|]+/g,'').replace(/\s+/g,'_').slice(0,20)}_${w}x${h}.png`); setTimeout(()=>URL.revokeObjectURL(url),4000); },'image/png'); };

  return(
  <div className="app">
    <header className="hdr">
      <div className="logo-pill"><img src={LOGO} alt="바른세상병원"/></div>
      <h1>바른세상병원 AX 스튜디오</h1>
      <span className="ver">{VERSION}</span>
      <span className="hsub">모션그래픽 & 사운드 자동 제작 프로그램</span>
      <div className="hr"><button className="tour-btn" onClick={()=>{ setPtEditMode(false); setTourStep(0); }} title="사용 방법 안내 다시 보기">? 사용법</button><div className="badge-green"><i/>GREEN: 공개·원내 공지 데이터 전용</div></div>
    </header>

    <div className="main" style={{gridTemplateColumns:`clamp(290px,22vw,340px) minmax(0,1fr) ${reportOpen?"clamp(250px,19vw,310px)":"48px"}`}}>
      <aside className="panel">
        <div className="ptabs mtabs"><button className={`ptab ${tab==='template'?'':'off'}`} onClick={()=>setTab('template')}>영상 제작(입문자용)</button><button className={`ptab ${tab==='prompt'?'':'off'}`} onClick={()=>setTab('prompt')}>영상 제작(숙련자용)<b className="newb">AI</b></button><button className="rstbtn" title="현재 탭을 처음 상태로 되돌립니다" disabled={status==='rendering'} onClick={()=>setAskReset(true)}><svg viewBox="0 0 16 16"><path d="M2.5 8a5.5 5.5 0 1 0 1.7-4M2.5 2.5v3.3h3.3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>초기화</button></div>
        <div className="pscroll">
          {tab==='prompt'?<PromptPanel dept={dept} setDept={setDept} text={ptText} setText={setPtText} spec={ptSpec} setSpec={setPtSpec} design={ptDesign} setDesign={d=>guardEdits(()=>setPtDesign(d))} usedDesign={ptUsed} photo={ptPhoto} setPhoto={setPtPhoto} engine={ptEngine} setEngine={setPtEngine} apiKey={ptKey} setApiKey={setPtKey} model={ptModel} setModel={setPtModel} busy={ptBusy} msg={ptMsg} result={ptResult} onGenerate={ptGenerate} onRegen={()=>guardEdits(ptRegen)} onSave={ptSave} ratio={ratio}/>:<>
          <Group title="부서 입력">
            <input type="text" className="dept-input" value={dept} onChange={e=>setDept(e.target.value)} placeholder="부서명을 직접 입력하세요" autoComplete="off" spellCheck={false}/>
          </Group>

          <Group title="원클릭 샘플" right={`${PRESETS.length}종`}>
            <div className="presets">{presetList.map((p,i)=>(
              <button key={i} className="pbtn" onClick={()=>applyPreset(p)}>
                <span className="pi" style={{background:`linear-gradient(135deg,${STYLES[p.style].sw[0]},${STYLES[p.style].sw[1]})`}}><Svg d={ICON[p.icon].d} style={{color:STYLES[p.style].light?STYLES[p.style].acc:'#fff'}}/></span>
                <span>{p.name}<small>{STYLES[p.style].name}</small></span><span className="go">적용</span></button>))}</div>
            <button className="morebtn" onClick={()=>setPresetsOpen(o=>!o)}>{presetsOpen?'접기 ▴':`더보기 ▾ (+${PRESETS.length-VISIBLE_PRESETS})`}</button>
          </Group>

          <Group title="디자인 샘플" right={`${STYLE_KEYS.length}종`}>
            <button className={`ptauto ${styleAuto?'on':''}`} onClick={pickAuto}>✨ 자동 추천{styleAuto?<small> · {STYLES[style].name}</small>:<small> · 내용에 맞는 디자인을 골라 드립니다</small>}</button>
            <div className="moods">{BASE_STYLES.map(styleRow)}</div>
            {stylesOpen&&<><div className="moods">{MODERN_STYLES.map(styleRow)}</div></>}
            <button className="morebtn" onClick={()=>setStylesOpen(o=>!o)}>{stylesOpen?'접기 ▴':`더보기 ▾ (+${MODERN_STYLES.length} 모던 스타일)`}</button>
            {!stylesOpen&&!BASE_STYLES.includes(style)&&<div className="capnote">{styleAuto?'자동 추천':'현재 선택'}: <b style={{color:'var(--txt)'}}>{st.name}</b></div>}
          </Group>

          <Group title="텍스트 입력">
            {posterOn&&<div className="capnote" style={{marginTop:0,marginBottom:6}}>포스터 모드에서는 메인 타이틀이 하단 자막으로 쓰입니다 (적용 창에서 자막 표시를 켠 경우).</div>}
            <label className="f" style={{marginTop:0}}>메인 타이틀 (1줄)</label><input type="text" value={title} onChange={e=>setTitle(e.target.value)} maxLength={40}/>
            <label className="f">서브 강조 문구 ①</label><input type="text" value={sub1} onChange={e=>setSub1(e.target.value)} maxLength={48}/>
            <label className="f">서브 강조 문구 ②</label><input type="text" value={sub2} onChange={e=>setSub2(e.target.value)} maxLength={56}/>
            <label className="f">하단 안내 — 일시</label><input type="text" value={when} onChange={e=>setWhen(e.target.value)}/>
            <label className="f">하단 안내 — 위치</label><input type="text" value={where} onChange={e=>setWhere(e.target.value)}/>
            <label className="f">벡터 아이콘 <span style={{color:'var(--dim)'}}>· {ICONS.length}종</span></label>
            <div className="icons">{(iconsOpen?ICONS:ICONS.slice(0,VISIBLE_ICONS)).map(v=><button key={v.k} title={v.n} className={icon===v.k?'on':''} onClick={()=>setIcon(v.k)}><Svg d={v.d}/></button>)}<button className="more" onClick={()=>setIconsOpen(o=>!o)}>{iconsOpen?'접기':'더보기'}</button></div>
            <div className="icon-name">선택됨: <b style={{color:'var(--txt)'}}>{ICON[icon].n}</b></div>
          </Group>

          <Group title="원하는 이미지로 영상 제작" right="JPG · PNG">
            {src?<div className="thumb"><img src={src.url}/><span className="nm">{src.name}</span><button className="btn" style={{height:24,padding:'0 8px'}} title="이미지 제거" onClick={clearImage}><Svg d={IC.x}/></button></div>
              :<div className={`drop ${over?'over':''}`} onClick={()=>fileRef.current.click()} onDragOver={e=>{e.preventDefault();setOver(true);}} onDragLeave={()=>setOver(false)} onDrop={e=>{e.preventDefault();e.stopPropagation();setOver(false);loadFile(e.dataTransfer.files[0]);}}>
                <Svg d={IC.upload}/><strong>이미지를 끌어다 놓거나 클릭</strong>포스터·AI 이미지를 넣으면 모션 영상으로 만들어 드립니다<br/>업로드 전에는 디자인 템플릿 화면이 사용됩니다</div>}
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e=>{loadFile(e.target.files[0]);e.target.value='';}}/>
            {imgErr&&<div className="pending" style={{color:'#fca5a5'}}>{imgErr}</div>}
            {pending&&<div className="pending">새 이미지가 올라왔습니다. [적용]을 눌러 반영하세요.</div>}
            {applied&&!pending&&<div className="applied"><Svg d={IC.check} style={{width:14,height:14,flex:'none'}}/><span>적용됨 · <b>{applied.mode==='poster'?`포스터 챕터 모션 (${applied.cuts.length+1}챕터)`:'배경 이미지'}</b></span></div>}
            <div className="applybar">
              {src&&<button className="btn cta" onClick={()=>setShowApply(true)} disabled={!pending&&!applied}><Svg d={pending?IC.check:IC.edit}/>{pending?'적용':'챕터·방식 편집'}</button>}
              {src&&<button className="btn" onClick={()=>fileRef.current.click()}><Svg d={IC.upload}/>다른 이미지</button>}
              {applied&&<button className="btn" onClick={clearImage}>해제</button>}
            </div>
          </Group>

          </>}
          {soundGroup}
        </div>
      </aside>

      <section className="center">
        <div className="ctool">
          <div className="seg" data-tour="ratio"><button className={ratio==='169'?'on':''} onClick={()=>setRatio('169')}>가로형 영상{tab==='prompt'&&hasEdits('169')?<i className="svok" title="직접 편집 저장됨">✓</i>:null}</button><button className={ratio==='916'?'on':''} onClick={()=>setRatio('916')}>세로형 영상{tab==='prompt'&&hasEdits('916')?<i className="svok" title="직접 편집 저장됨">✓</i>:null}</button></div>
          <div className={`live ${status==='playing'||status==='rendering'?'on':''}`}><i/>{status==='playing'?'LIVE PREVIEW':status==='rendering'?'REC':status==='paused'?'일시정지':'대기 중'}</div>
          <div className="seg endseg" title="영상 마지막 처리"><button className={endFade?"on":""} onClick={()=>setEndFade(true)}>엔딩 페이드 아웃</button><button className={!endFade?"on":""} onClick={()=>setEndFade(false)}>마지막 화면 유지</button></div>
          <span className="specs">{posterOn?(SRC.motion==='elements'&&SRC.elems?'요소별 모션그래픽':'포스터 챕터 모션'):st.name} · {ratio==='169'?'1920×1080':'1080×1920'} · 30fps</span>
        </div>
        <div className="monitor" ref={monRef}><div className={`stage r${ratio}`}><canvas ref={cvRef}/>
          {tab==='prompt'&&ptEditMode&&ptResult&&ptResult.secs&&<PosterEditor result={ptResult} spec={ptSpec} edits={ptEdits} setEdits={setPtEdits} applyText={peApplyText} pushHist={pushHist} undo={peUndo} canUndo={canUndo} resetLayout={()=>{pushHist();setPtEditsBy(o=>({...o,[ratio]:{}}));}} onDone={peDone} ratioName={ratio==='169'?'가로형':'세로형'} renderHidden={peRenderHidden}/>}
          </div>
          {tab==='prompt'&&ptResult&&!ptEditMode&&status!=='rendering'&&<button className="pe-enter" onClick={enterEdit}>✎ 화면에서 직접 편집{hasEdits(ratio)?' · 저장됨 ✓':''}</button>}
          {savedNote&&<div className="pe-saved">✓ {savedNote}</div>}
        </div>
        <div className="transport">
          <div className="tc" ref={tcRef}><span>00:00.00</span><small>/ 00:{tl.dur.toFixed(2).padStart(5,'0')}</small></div>
          <div className="tbtns">
            <button className="tbtn" title="처음으로 (Home)" onClick={toStart}><Svg d={IC.start}/></button>
            <button className="tbtn big" onClick={togglePlay}>{status==='playing'?<><Svg d={IC.pause}/>일시정지</>:<><Svg d={IC.play}/><span className="lbl-l">모션 + 사운드 동시 재생</span><span className="lbl-s">재생</span></>}</button>
          </div>
          <div className="tright"><div className="seg loopseg" title="재생이 끝났을 때"><button className={loopOn?"on":""} onClick={()=>setLoopOn(true)}><Svg d={IC.loop}/>반복 재생</button><button className={!loopOn?"on":""} onClick={()=>setLoopOn(false)}><Svg d={IC.once}/>1회 재생</button></div><button className="btn" onClick={toggleFs}><Svg d={isFs?IC.fsx:IC.fs}/>{isFs?'전체화면 닫기':'전체화면으로 보기'}</button></div>
        </div>
        <Timeline tl={tl} onSeek={seek} phRef={phRef} fillRef={fillRef}/>
      </section>

      {!reportOpen?<aside className="panel rail">
        <button className="railbtn" title="제작 리포트 펼치기" onClick={()=>setReportOpen(true)}><Svg d="M15 6l-6 6 6 6"/></button>
        <span className="vtext" onClick={()=>setReportOpen(true)}>제작 리포트</span>
        <button className="railbtn cta" title="비디오 파일로 만들기" onClick={startRender} disabled={status==='rendering'}><Svg d={IC.film}/></button>
      </aside>:
      <aside className="panel">
        <div className="ptabs"><span className="ptab">제작 리포트</span><button className="pcollapse" title="제작 리포트 접기" onClick={()=>setReportOpen(false)}>접기 <Svg d="M9 6l6 6-6 6"/></button></div>
        <div className="pscroll">
          <Group title="자동 적용 디테일" right={hasPlayed?<span style={{color:'#6ee7b7'}}>적용 완료</span>:'재생 대기'}>
            <ul className="chk">{[
              ['병원 공식 컬러·여백 적용 완료',`공식 로고 헤더 · ${st.name} 팔레트 · 안전여백 6%`],
              ['고령 환자 가독성 폰트 크기 적용',posterOn?'포스터 챕터 확대 표시 · 챕터당 3초 이상 노출':`타이틀 ${px((ratio==='169'?4.7:4.4)*(st.tsz||1))}px · 본문 최소 ${px(1.65)}px (FHD 기준)`],
              ['등장 효과음 및 BGM 자동 믹싱 완료',`${music?`내 음악 ${fmtT(music.dur<tl.dur?0:mStart)}~${fmtT((music.dur<tl.dur?0:mStart)+tl.dur)} 구간`:`BGM ${MUSIC[st.music].bpm}BPM 루프`} · 효과음 ${tl.cues.length}개 큐 싱크 · 마스터 컴프레서`],
            ].map(([a,b],i)=><li key={i} className={hasPlayed?'on':''} style={{transitionDelay:hasPlayed?(.3+i*.45)+'s':'0s'}}>
              <span className="ck" style={{transitionDelay:hasPlayed?(.3+i*.45)+'s':'0s'}}><svg viewBox="0 0 24 24" style={{transitionDelay:hasPlayed?(.5+i*.45)+'s':'0s'}}><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
              <span>✅ {a}<small>{b}</small></span></li>)}</ul>
          </Group>
          <Group title="사운드 싱크 큐시트" right="클릭하면 해당 지점으로 이동">
            <div className="cues">{tl.cues.map((c,i)=><div key={c.k} className={`cue ${i<=curCue?'hit':''} ${i===curCue?'now':''}`} onClick={()=>seek(Math.max(0,c.t-.05))} style={{cursor:'pointer'}}>
              <span className="t">{c.t.toFixed(2)}s</span><span>{c.label}</span><span className="s">{sfxName(st.sfx,c.role||roleOf(c.k))}</span></div>)}</div>
          </Group>
          <Group title="제작 정보">
            <dl className="kv">
              <dt>부서</dt><dd>{dept||'—'}</dd>
              <dt>디자인 샘플</dt><dd style={{color:st.light?'#ddd':st.acc}}>{st.name}</dd>
              <dt>화면 비율</dt><dd>{ratio==='169'?'가로형 영상':'세로형 영상'}</dd>
              <dt>소스</dt><dd>{posterOn?(SRC.motion==='elements'&&SRC.elems?'포스터 · 요소별 모션':`포스터 · ${SRC.cuts.length+1}챕터`):applied?'배경 이미지 + 텍스트':'디자인 템플릿'}</dd>
              <dt>BGM</dt><dd title={music?music.name:''}>{music?'내 음악 · '+music.name.replace(/\.[^.]+$/,'').slice(0,14):st.desc.split(' · ').slice(-1)[0]}</dd>
              <dt>재생 방식</dt><dd>{loopOn?'반복 재생':'1회 재생'}</dd>
              <dt>엔딩</dt><dd>{endFade?'페이드 아웃':'마지막 화면 유지'}</dd>
              <dt>러닝타임</dt><dd>{tl.dur.toFixed(1)}초</dd>
            </dl>
          </Group>
        </div>
        <div className="export">
          <div className="lab"><span>Media Export</span><b>MP4 · {ratio==='169'?'1920×1080':'1080×1920'} · 30fps</b></div>
          <button className="xbtn" onClick={startRender} disabled={status==='rendering'}><Svg d={IC.film}/>비디오 파일로 만들기</button>
        </div>
      </aside>}
    </div>

    <footer className="sbar"><span><i className="dot" style={status==='rendering'?{background:'#EF4444'}:null}/>{statusTxt}</span><span>단축키 · Space 재생/일시정지 · Home 처음으로 · F 전체화면</span><span className="r">Program by <b>홍보부 영상팀</b> · 바른세상병원 AX 스튜디오 {VERSION}</span></footer>

    {tourAsk&&<TourIntro onNo={()=>{ tourMark(); setTourAsk(false); }} onYes={()=>{ tourMark(); setTourAsk(false); setPtEditMode(false); setTourStep(0); }}/>}
    {tourStep!=null&&<Tour step={tourStep} setStep={setTourStep} onClose={()=>setTourStep(null)} goTab={t=>{ if(t!==tab) setTab(t); if(!reportOpen) setReportOpen(true); }} prepare={tourPrepare}/>}
    {askEdit&&<div className="modal" onClick={e=>{if(e.target===e.currentTarget)setAskEdit(null);}}><div className="mcard rcard">
      <div className="mh">직접 배치 초기화</div>
      <div className="mb"><div className="rq">직접 배치한 내용이 초기화됩니다</div><div className="rd">포스터 디자인을 바꾸면 배치가 새로 잡히기 때문에, 가로형·세로형에서 직접 옮기거나 키운 위치·크기는 처음 상태로 돌아갑니다. (글자 수정 내용은 유지됩니다)</div></div>
      <div className="mf"><button className="btn" onClick={()=>setAskEdit(null)}>취소</button><button className="btn cta" autoFocus onClick={()=>{ const f=askEdit; setAskEdit(null); f(); }}>계속</button></div></div></div>}
    {askReset&&<div className="modal" onClick={e=>{if(e.target===e.currentTarget)setAskReset(false);}}><div className="mcard rcard">
      <div className="mh">초기화</div>
      <div className="mb"><div className="rq">초기화 하시겠습니까?</div><div className="rd">{tab==='prompt'?'숙련자용 탭의 입력 텍스트, 첨부 사진, 생성된 포스터와 영상이 모두 지워집니다. (API 키·모델 선택은 유지) 넣은 내 음악도 해제됩니다.':'입문자용 탭의 부서명, 업로드한 이미지, 텍스트 입력, 디자인 샘플·아이콘이 처음 상태로 돌아갑니다. 넣은 내 음악도 해제됩니다.'}</div></div>
      <div className="mf"><button className="btn" onClick={()=>setAskReset(false)}>취소</button><button className="btn cta" autoFocus onClick={doReset}>초기화</button></div></div></div>}
    {showApply&&src&&<ApplyModal img={src.img} url={src.url} name={src.name} init={pending?null:applied} onCancel={()=>setShowApply(false)} onApply={doApply}/>}
    {render&&<RenderModal r={render} recCanvas={recRef.current} progRef={progRef} pctRef={pctRef} eng={eng.current} onCancel={cancelRender} onClose={closeRender} onDownload={()=>download(render.url,render.name)}/>}
  </div>);
}
ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
