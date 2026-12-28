/* BizWrap REEL TEMPLATES (owner, 28 Dec 2026: "very good animated reels", no prices).
   A day file only supplies data; motion, timing, branding and the end card come from here.

   <script src="studio/studio.js"></script><script src="studio/reels.js"></script>
   <script> REELS.build('unbox', {...data}); </script>      // builds window.DEF + window.onSeek and mounts

   Common data: tone:'ivory'|'green' (green on Fridays), dm:'GIFT' (DM keyword), end:'Headline<br><i>accent</i>',
                story:{line:'...'} optional (story text; default uses the hook).
   Product object: {img:'../assets/cache/NE-xxxx.jpg', brand:'Bose', name:'QuietComfort Ultra', fit:0.82}
   NO PRICES anywhere (owner rule 28 Dec 2026).

   Types and their data:
   unbox  {hook, product, specs:[3 short strings], sub}                         R1  ~12 s  box opens, product rises, spec chips fly in
   hamper {hook, items:[3-5 products], title}                                   R2  ~14 s  items drop into an open hamper, lid closes with logo
   logo   {hook, product, logoPos:{x:50,y:45}, methods:['Printed','Engraved','Embossed']}   R3 ~11 s  stamp presses YOUR LOGO onto the product
   spec   {hook, product, stats:[{v:60,unit:'hrs',label:'battery life',dec:0},...max 3]} R4 ~12 s  numbers count up beside the product
   vs     {hook, a:{...product, points:[2]}, b:{...product, points:[2]}, question}  R5 ~12 s  split screen this-or-that
   desk   {hook, items:[3-5 products], line}                                    R6 ~13 s  empty desk fills item by item
*/
(function(){
const C=x=>Math.max(0,Math.min(1,x));
const EZ={lin:p=>p,out:p=>1-Math.pow(1-p,3),in:p=>p*p*p,io:p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2,
 back:p=>{const c1=1.7,c3=c1+1;return 1+c3*Math.pow(p-1,3)+c1*Math.pow(p-1,2)},
 bounce:p=>{const n=7.5625,d=2.75;if(p<1/d)return n*p*p;if(p<2/d)return n*(p-=1.5/d)*p+.75;if(p<2.5/d)return n*(p-=2.25/d)*p+.9375;return n*(p-=2.625/d)*p+.984375}};
const DEF0={x:0,y:0,s:1,r:0,o:1,ry:0};
/* K(el, t, keys): keys=[[time,{x,y,s,r,o,ry},ease], ...]; holds first/last values outside the range */
function K(el,t,keys){if(!el)return;let v;
 if(t<=keys[0][0])v={...DEF0,...keys[0][1]};
 else if(t>=keys[keys.length-1][0]){v={...DEF0};keys.forEach(k=>Object.assign(v,k[1]))}
 else{let acc={...DEF0};let i=0;for(;i<keys.length-1;i++){Object.assign(acc,keys[i][1]);if(t<keys[i+1][0])break}
  const a=acc,b={...acc,...keys[i+1][1]},p=(EZ[keys[i+1][2]||'io'])(C((t-keys[i][0])/(keys[i+1][0]-keys[i][0])));
  v={};for(const k in DEF0)v[k]=a[k]+(b[k]-a[k])*p}
 el.style.opacity=v.o.toFixed(3);
 el.style.transform=`translate(-50%,-50%) translate(${v.x.toFixed(1)}px,${v.y.toFixed(1)}px) perspective(1400px) rotateY(${v.ry.toFixed(2)}deg) rotate(${v.r.toFixed(2)}deg) scale(${v.s.toFixed(4)})`}
const IN=(t0,from={y:60,o:0},d=.55,e='out')=>[[t0,from],[t0+d,{x:0,y:0,s:1,r:0,o:1,ry:0},e]];
const OUT=(t0,to={o:0,y:-40},d=.4)=>[[t0,{}],[t0+d,to,'in']];
const seq=(...parts)=>parts.flat();

const CSS=`
.rb{position:absolute;inset:0;overflow:hidden}
.rb.iv{background:radial-gradient(120% 75% at 30% 22%,#FFFDF8 0%,#F5EEE1 50%,#E6D8BD 100%)}
.rb.gr{background:radial-gradient(110% 70% at 50% 30%,#17654B 0%,#0B4A36 52%,#052219 100%)}
.rb .floor{position:absolute;left:-40px;right:-40px;top:1330px;bottom:-40px}
.rb.iv .floor{background:linear-gradient(180deg,#E4D5B9,#D6C3A1)}.rb.gr .floor{background:linear-gradient(180deg,#0A3F2E,#041A13)}
.rb .sweep{position:absolute;top:-200px;bottom:-200px;width:420px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent);transform:skewX(-18deg)}
.rb.gr .sweep{background:linear-gradient(90deg,transparent,rgba(228,201,122,.12),transparent)}
.rb .spot{position:absolute;left:50%;top:860px;width:1000px;height:1000px;margin:-500px 0 0 -500px;border-radius:50%}
.rb.iv .spot{background:radial-gradient(circle,rgba(255,255,255,.95),rgba(255,255,255,0) 62%)}.rb.gr .spot{background:radial-gradient(circle,rgba(228,201,122,.26),rgba(228,201,122,0) 60%)}
.A{position:absolute;left:540px;top:960px;transform:translate(-50%,-50%);opacity:0}
.mk{position:absolute;left:0;right:0;top:120px;display:flex;justify-content:center;align-items:center;gap:14px;font:700 40px 'Fraunces',serif}
.iv .mk,.tiv .mk{color:#0A3F2E}.mk span{color:#B08A1C}.gr .mk,.tgr .mk{color:#FBF7EF}.tgr .mk span{color:#E4C97A}
.hk{width:940px;text-align:center;font:700 98px/1.03 'Fraunces',serif;letter-spacing:-.02em}
.tiv .hk{color:#0A3F2E}.tiv .hk i{color:#0E5C43}.tgr .hk{color:#FBF7EF}.tgr .hk i{color:#E4C97A}.hk i{font-weight:600}
.sb{width:900px;text-align:center;font:600 38px/1.35 'Plus Jakarta Sans',sans-serif}.tiv .sb{color:rgba(28,43,38,.82)}.tgr .sb{color:rgba(251,247,239,.88)}
.sb b{color:#B08A1C}.tgr .sb b{color:#E4C97A}
.pl{background:#fff;border-radius:44px;display:grid;place-items:center;box-shadow:0 40px 80px -30px rgba(10,40,30,.55),0 0 0 1px rgba(14,92,67,.08);overflow:hidden}
.pl img{max-width:84%;max-height:84%;object-fit:contain;display:block}
.nm{text-align:center;font-family:'Plus Jakarta Sans',sans-serif;width:900px}
.nm small{display:block;font-size:26px;font-weight:800;letter-spacing:.24em;text-transform:uppercase;color:#B08A1C;margin-bottom:8px}
.nm b{font:700 54px/1.1 'Fraunces',serif}.tiv .nm b{color:#0A3F2E}.tgr .nm b{color:#FBF7EF}.tgr .nm small{color:#E4C97A}
.chip{white-space:nowrap;font:700 36px 'Plus Jakarta Sans',sans-serif;padding:22px 36px;border-radius:999px;box-shadow:0 18px 40px -18px rgba(0,0,0,.45)}
.tiv .chip{background:#0E5C43;color:#FBF7EF}.tgr .chip{background:#FBF7EF;color:#0A3F2E}
.chip:before{content:"";display:inline-block;width:14px;height:14px;border-radius:3px;background:#E4C97A;transform:rotate(45deg);margin-right:18px;vertical-align:4px}
.gold{background:linear-gradient(135deg,#f0d78a,#C9A227 60%,#b08a1c)!important;color:#0A3F2E!important}
.bx{width:520px;height:400px}
.bx .bd{position:absolute;left:0;right:0;bottom:0;height:400px;border-radius:18px;background:linear-gradient(90deg,#0A3F2E,#1A8A66 45%,#0B4A36)}
.bx .bd:before{content:"";position:absolute;left:50%;top:0;bottom:0;width:80px;margin-left:-40px;background:linear-gradient(90deg,#9a7a14,#F0D78A 50%,#B08A1C)}
.bx .bd:after{content:"";position:absolute;left:0;right:0;top:46%;height:64px;background:linear-gradient(180deg,#9a7a14,#F0D78A 50%,#B08A1C)}
.bx .bd .lg{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);z-index:2;width:150px;height:150px;border-radius:50%;background:#FBF7EF;display:grid;place-items:center;box-shadow:0 8px 20px rgba(0,0,0,.3)}
.lid{width:560px;height:104px}
.lid .lb{position:absolute;inset:0;border-radius:14px;background:linear-gradient(90deg,#0B4A36,#1F9A72 45%,#0B4A36);box-shadow:0 10px 20px rgba(0,0,0,.25)}
.lid .lb:before{content:"";position:absolute;left:50%;top:0;bottom:0;width:86px;margin-left:-43px;background:linear-gradient(90deg,#9a7a14,#F0D78A 50%,#B08A1C)}
.lid .bw{position:absolute;left:50%;top:-74px;width:240px;height:90px;margin-left:-120px}
.glow{width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,rgba(255,236,180,.95),rgba(255,236,180,0) 62%)}
.endc{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 90px 300px;opacity:0;background:radial-gradient(110% 70% at 50% 30%,#17654B 0%,#0B4A36 52%,#052219 100%)}
.endc .w{font:700 76px 'Fraunces',serif;color:#FBF7EF;margin-top:20px}.endc .w span{color:#E4C97A}
.endc .tg{font:600 24px 'Plus Jakarta Sans',sans-serif;letter-spacing:.3em;color:#E4C97A;text-transform:uppercase;margin-top:10px}
.endc .h{font:700 86px/1.06 'Fraunces',serif;color:#FBF7EF;margin-top:80px}.endc .h i{color:#E4C97A}
.endc .cta{margin-top:56px;background:linear-gradient(135deg,#f0d78a,#C9A227 60%,#b08a1c);color:#0A3F2E;font:800 40px 'Plus Jakarta Sans',sans-serif;padding:26px 54px;border-radius:999px}
.endc .ct{margin-top:32px;font:600 34px 'Plus Jakarta Sans',sans-serif;color:rgba(251,247,239,.92);line-height:1.5}.endc .ct b{color:#E4C97A}
.stamp{width:300px;height:340px}
.stamp .hd{position:absolute;left:60px;right:60px;top:0;height:170px;border-radius:30px 30px 14px 14px;background:linear-gradient(90deg,#6b4a1c,#a8743a 45%,#6b4a1c)}
.stamp .bs{position:absolute;left:0;right:0;top:160px;height:120px;border-radius:14px;background:linear-gradient(90deg,#0A3F2E,#1A8A66 45%,#0B4A36)}
.stamp .ft{position:absolute;left:14px;right:14px;top:276px;height:40px;border-radius:0 0 10px 10px;background:#C9A227}
.lgb{display:flex;align-items:center;gap:12px;padding:16px 26px;border:4px solid #0A3F2E;border-radius:14px;font:800 30px 'Plus Jakarta Sans',sans-serif;letter-spacing:.14em;color:#0A3F2E;background:rgba(255,255,255,.65);white-space:nowrap}
.shine{position:absolute;top:0;bottom:0;width:120px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.9),transparent);transform:skewX(-20deg)}
.stat{display:flex;align-items:baseline;gap:14px;font-family:'Fraunces',serif;white-space:nowrap}
.stat .v{font-size:150px;font-weight:700;line-height:1}.stat .u{font-size:56px;font-weight:600}
.tiv .stat{color:#0A3F2E}.tgr .stat{color:#FBF7EF}.stat .u{color:#B08A1C}.tgr .stat .u{color:#E4C97A}
.stl{font:700 28px 'Plus Jakarta Sans',sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#9a7a14}.tgr .stl{color:#E4C97A}
.vsb{width:170px;height:170px;border-radius:50%;display:grid;place-items:center;font:800 62px 'Fraunces',serif;color:#0A3F2E;background:linear-gradient(135deg,#f0d78a,#C9A227 60%,#b08a1c);box-shadow:0 20px 50px rgba(0,0,0,.35)}
.pts{width:440px;text-align:left;font:600 30px/1.35 'Plus Jakarta Sans',sans-serif}.tiv .pts{color:#1C2B26}.tgr .pts{color:#FBF7EF}
.pts div{margin-top:10px;padding-left:28px;position:relative}.pts div:before{content:"";position:absolute;left:0;top:13px;width:12px;height:12px;border-radius:2px;background:#C9A227;transform:rotate(45deg)}
.pts b{display:block;font:700 40px/1.1 'Fraunces',serif;margin-bottom:6px}
.ab{font:800 34px 'Plus Jakarta Sans',sans-serif;width:72px;height:72px;border-radius:50%;display:grid;place-items:center;background:#0E5C43;color:#FBF7EF}
.desk{width:1180px;height:560px;border-radius:30px;background:linear-gradient(180deg,#B88A5A,#9A6E43);box-shadow:0 -6px 0 #CFA374 inset,0 40px 80px -30px rgba(0,0,0,.6)}
.desk:after{content:"";position:absolute;left:0;right:0;top:0;height:6px;background:rgba(255,255,255,.25);border-radius:30px 30px 0 0}
.lbl{white-space:nowrap;font:700 26px 'Plus Jakarta Sans',sans-serif;padding:12px 22px;border-radius:999px;background:#FBF7EF;color:#0A3F2E;box-shadow:0 10px 24px -10px rgba(0,0,0,.5)}
.hp{width:940px;height:400px}
.hp .back{position:absolute;left:30px;right:30px;top:0;height:120px;border-radius:20px 20px 0 0;background:linear-gradient(180deg,#0B4A36,#063325)}
.hp .front{position:absolute;left:0;right:0;top:90px;bottom:0;border-radius:22px;background:linear-gradient(90deg,#0A3F2E,#1A8A66 45%,#0B4A36);z-index:5}
.hp .front:before{content:"";position:absolute;left:0;right:0;top:0;height:26px;background:linear-gradient(180deg,#9a7a14,#F0D78A 50%,#B08A1C);border-radius:22px 22px 0 0}
.hp .front .lg{position:absolute;left:50%;top:56%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:14px;font:700 44px 'Fraunces',serif;color:#FBF7EF}.hp .front .lg span{color:#E4C97A}
.hlid{width:980px;height:110px}
.hlid .lb{position:absolute;inset:0;border-radius:18px;background:linear-gradient(90deg,#0B4A36,#1F9A72 45%,#0B4A36);box-shadow:0 12px 24px rgba(0,0,0,.3)}
.hlid .lb:after{content:"";position:absolute;left:0;right:0;bottom:0;height:22px;background:linear-gradient(180deg,#9a7a14,#F0D78A 50%,#B08A1C);border-radius:0 0 18px 18px}
.list2{width:880px;display:flex;flex-wrap:wrap;justify-content:center;gap:14px}
`;
const L=(s)=>studio.logoSvg(s);
const BOW=`<svg class="bw" viewBox="0 0 240 90"><defs><linearGradient id="bwg" x1="0" x2="1"><stop offset="0" stop-color="#9a7a14"/><stop offset=".5" stop-color="#F0D78A"/><stop offset="1" stop-color="#B08A1C"/></linearGradient></defs><path d="M120 86C96 30 20 8 26 56c4 26 60 30 94 30zM120 86c24-56 100-78 94-30-4 26-60 30-94 30z" fill="url(#bwg)"/><ellipse cx="120" cy="80" rx="22" ry="16" fill="#B08A1C"/></svg>`;
const plate=(p,w,h,id)=>`<div class="A pl" id="${id}" style="width:${w}px;height:${h}px"><img src="${p.img}" style="max-width:${Math.round((p.fit||.84)*100)}%;max-height:${Math.round((p.fit||.84)*100)}%"></div>`;
const at=(id,x,y,html,cls='',st='')=>`<div class="A ${cls}" id="${id}" style="left:${x}px;top:${y}px;${st}">${html}</div>`;
const nameTag=(p)=>`<small>${p.brand||''}</small><b>${p.name}</b>`;
const endCard=(d)=>`<div class="endc" id="endc"><div>${L(140)}</div><div class="w">BizWrap<span> India</span></div><div class="tg">Corporate gifting · Pan-India</div>
 <div class="h">${d.end||'Gifts your team<br><i>will actually use.</i>'}</div><div class="cta">DM “${d.dm||'GIFT'}” for special bulk rates</div>
 <div class="ct">WhatsApp <b>+91 91155 13330</b><br>bizwrapindia.com</div></div>`;
const endAnim=(t,t0)=>{const e=document.getElementById('endc');if(!e)return;const p=C((t-t0)/.6);e.style.opacity=p;e.style.transform=`scale(${1.04-.04*EZ.out(p)})`};
const sweep=(t,el,dur)=>{if(el)el.style.left=(-500+((t%dur)/dur)*2100)+'px'};
const $=id=>document.getElementById(id);

const T={};
/* R1 UNBOX */
T.unbox={dur:12,html:d=>`
 ${at('hk',540,420,`<div class="hk">${d.hook}</div>`)}
 <div class="A glow" id="glow" style="left:540px;top:1050px"></div>
 ${plate(d.product,620,620,'pr')}
 <div class="A bx" id="bx" style="left:540px;top:1180px"><div class="bd"><div class="lg">${L(96)}</div></div></div>
 <div class="A lid" id="lid" style="left:540px;top:928px"><div class="lb"></div>${BOW}</div>
 ${(d.specs||[]).slice(0,3).map((s,i)=>at('c'+i,i%2?760:320,1160+i*120,`<div class="chip ${i===1?'gold':''}">${s}</div>`)).join('')}
 ${at('nm',540,330,`<div class="nm">${nameTag(d.product)}</div>`)}
 ${at('sb',540,1530,`<div class="sb">${d.sub||'Your logo on every piece · <b>DM for special bulk rates</b>'}</div>`)}`,
 seek(t,d){
  K($('hk'),t,seq(IN(.15),OUT(2.3)));
  const sh=t>.9&&t<2.1?Math.sin(t*34)*(1+3*(t-.9)):0;
  K($('bx'),t,[[0,{y:420,o:0}],[.6,{y:0,o:1},'back'],[2.1,{r:0}],[2.2,{s:1.04}],[2.45,{s:1},'back'],[3.9,{y:0}],[4.5,{y:600,o:0},'in']]);
  $('bx').style.transform+=` rotate(${sh.toFixed(2)}deg)`;
  K($('lid'),t,[[0,{y:420,o:0}],[.6,{y:0,o:1},'back'],[2.15,{y:0,r:0}],[2.6,{y:-700,x:180,r:24,o:1},'out'],[3.1,{y:-1600,x:340,r:44,o:0},'in']]);
  $('lid').style.transform+=` rotate(${sh.toFixed(2)}deg)`;
  K($('glow'),t,[[2.1,{o:0,s:.4}],[2.5,{o:1,s:1},'out'],[4.2,{o:.55}],[5,{o:0}]]);
  K($('pr'),t,[[2.25,{y:260,s:.3,o:0}],[2.5,{o:1}],[3.6,{y:-120,s:1},'back'],[4.6,{y:-200,s:.92}],[9.0,{y:-200,s:.92}],[9.5,{o:0,s:.8},'in']]);
  (d.specs||[]).slice(0,3).forEach((s,i)=>K($('c'+i),t,seq(IN(4.6+i*.55,{x:i%2?320:-320,o:0},.6,'back'),[[9.0,{}],[9.4,{o:0},'in']])));
  K($('nm'),t,seq(IN(4.2,{y:-40,o:0}),[[9.0,{}],[9.4,{o:0},'in']]));
  K($('sb'),t,seq(IN(6.6),[[9.0,{}],[9.4,{o:0},'in']]));
  endAnim(t,9.4)}};

/* R2 HAMPER */
T.hamper={dur:14,html:d=>{const n=Math.min(5,d.items.length),W=n>4?170:n>3?200:250;const xs=[...Array(n)].map((_,i)=>540+(i-(n-1)/2)*(W+12));
 return `${at('hk',540,400,`<div class="hk">${d.hook}</div>`)}
 <div class="A hp" id="hp" style="left:540px;top:1330px;z-index:2"><div class="back"></div></div>
 ${d.items.slice(0,n).map((p,i)=>plate(p,W,W,'it'+i).replace('class="A pl"',`class="A pl" style="left:${xs[i]}px;top:1080px;z-index:3;width:${W}px;height:${W}px"`)).join('')}
 <div class="A hp" id="hpf" style="left:540px;top:1330px;z-index:5"><div class="front"><div class="lg">${L(64)}BizWrap<span> India</span></div></div></div>
 <div class="A hlid" id="hlid" style="left:540px;top:1170px;z-index:6"><div class="lb"></div></div>
 <div class="A" id="ls" style="left:540px;top:690px"><div class="list2">${d.items.slice(0,n).map((p,i)=>`<div class="chip" id="li${i}" style="opacity:0;font-size:30px;padding:16px 28px">${p.short||p.name}</div>`).join('')}</div></div>
 ${at('tt',540,600,`<div class="hk" style="font-size:84px">${d.title||'Your hamper,<br><i>your logo.</i>'}</div>`)}`},
 seek(t,d){const n=Math.min(5,d.items.length);
  K($('hk'),t,seq(IN(.15),[[.15+n*.9+.8,{}],[n*.9+1.4,{o:0,y:-40},'in']]));
  K($('hp'),t,[[0,{y:500,o:0}],[.7,{y:0,o:1},'back'],[10.2,{}],[10.6,{o:0},'in']]);K($('hpf'),t,[[0,{y:500,o:0}],[.7,{y:0,o:1},'back'],[10.2,{}],[10.6,{o:0},'in']]);
  K($('ls'),t,[[0,{o:1}]]);
  for(let i=0;i<n;i++){const t0=1.0+i*.9;K($('it'+i),t,[[t0,{y:-1400,o:0,r:(i%2?12:-12)}],[t0+.05,{y:-1300,o:1}],[t0+.8,{y:45,r:(i%2?3:-3)},'bounce'],[7.1,{}],[7.6,{y:200,s:.9},'in'],[10.2,{}],[10.6,{o:0},'in']]);
   const li=$('li'+i);if(li){const p=C((t-(t0+.5))/.4);li.style.opacity=(p*(1-C((t-6.8)/.4))).toFixed(2);li.style.transform=`translateY(${(1-EZ.out(p))*30}px)`}}
  K($('hlid'),t,[[7.0,{y:-900,o:0,r:-8}],[7.2,{o:1}],[7.9,{y:0,r:0},'bounce'],[10.2,{}],[10.6,{o:0},'in']]);
  K($('tt'),t,seq(IN(8.1),[[10.2,{}],[10.6,{o:0},'in']]));
  endAnim(t,10.6)}};

/* R3 LOGO ON IT */
T.logo={dur:11,html:d=>{const lp=d.logoPos||{x:50,y:46};const m=d.methods||['Printed','Engraved','Embossed'];
 return `${at('hk',540,400,`<div class="hk">${d.hook}</div>`)}
 <div class="A pl" id="pr" style="width:640px;height:640px;left:540px;top:1060px"><img src="${d.product.img}" style="max-width:${Math.round((d.product.fit||.84)*100)}%;max-height:${Math.round((d.product.fit||.84)*100)}%">
  <div id="lgb" style="position:absolute;left:${lp.x}%;top:${lp.y}%;transform:translate(-50%,-50%);opacity:0"><div class="lgb">${L(34)}YOUR LOGO</div></div><div class="shine" id="shn" style="left:-200px"></div></div>
 <div class="A stamp" id="stp" style="left:540px;top:600px;z-index:8"><div class="hd"></div><div class="bs"></div><div class="ft"></div></div>
 ${at('nm',540,330,`<div class="nm">${nameTag(d.product)}</div>`)}
 ${m.slice(0,3).map((s,i)=>at('m'+i,540+(i-1)*300,1520,`<div class="chip ${i===1?'gold':''}" style="font-size:30px;padding:18px 30px">${s}</div>`)).join('')}`},
 seek(t,d){
  K($('hk'),t,seq(IN(.15),OUT(2.2)));
  K($('pr'),t,[[0,{o:0,ry:-70,s:.8}],[1.0,{o:1,ry:0,s:1},'out'],[8.0,{}],[8.4,{o:0,s:.9},'in']]);
  K($('stp'),t,[[2.2,{y:-900,o:0}],[2.4,{o:1}],[3.1,{y:-40},'out'],[3.35,{y:250},'in'],[3.5,{y:240}],[4.3,{y:-1100,o:1},'in']]);
  const lg=$('lgb');if(lg){const p=C((t-3.4)/.25);lg.style.opacity=p;lg.style.transform=`translate(-50%,-50%) scale(${(p<1?1.4-.4*EZ.back(p):1).toFixed(3)})`}
  const sh=$('shn');if(sh)sh.style.left=(-200+C((t-4.2)/.9)*1000)+'px';
  const pr=$('pr');if(pr&&t>3.35&&t<3.6)pr.style.transform+=` scale(${(1-.03*Math.sin((t-3.35)/.25*Math.PI)).toFixed(3)})`;
  K($('nm'),t,seq(IN(4.6,{y:-40,o:0}),[[8.0,{}],[8.4,{o:0},'in']]));
  [0,1,2].forEach(i=>K($('m'+i),t,seq(IN(5.2+i*.35,{y:80,o:0},.5,'back'),[[8.0,{}],[8.4,{o:0},'in']])));
  endAnim(t,8.4)}};

/* R4 SPEC STACK */
T.spec={dur:12,html:d=>`${at('hk',540,400,`<div class="hk">${d.hook}</div>`)}
 ${plate(d.product,560,560,'pr')}
 ${(d.stats||[]).slice(0,3).map((s,i)=>at('s'+i,560,760+i*250,`<div><div class="stat"><span class="v" id="v${i}">0</span><span class="u">${s.unit||''}</span></div><div class="stl">${s.label}</div></div>`,'','text-align:left;transform-origin:0 50%')).join('')}
 ${at('nm',540,330,`<div class="nm">${nameTag(d.product)}</div>`)}
 ${at('sb',540,1540,`<div class="sb">${d.sub||'Your logo on every piece · <b>DM for special bulk rates</b>'}</div>`)}`,
 seek(t,d){
  K($('hk'),t,seq(IN(.15),OUT(2.0)));
  K($('pr'),t,[[0,{o:0,s:.7,y:40}],[1.0,{o:1,s:1,y:40},'back'],[2.1,{}],[2.8,{x:-300,y:20,s:.78},'io'],[9.0,{}],[9.4,{o:0},'in']]);
  K($('nm'),t,seq(IN(2.6,{y:-40,o:0}),[[9.0,{}],[9.4,{o:0},'in']]));
  (d.stats||[]).slice(0,3).forEach((s,i)=>{const t0=3.0+i*1.4;const el=$('s'+i);
   if(el){el.style.left='600px'}K(el,t,seq(IN(t0,{x:200,o:0},.5,'out'),[[9.0,{}],[9.4,{o:0},'in']]));
   if(el)el.style.transform=el.style.transform.replace('translate(-50%,-50%)','translate(0,-50%)');
   const v=$('v'+i);if(v){const p=EZ.out(C((t-t0)/1.1));const val=s.v*p;v.textContent=(s.dec?val.toFixed(s.dec):Math.round(val).toLocaleString('en-IN'))}});
  K($('sb'),t,seq(IN(7.4),[[9.0,{}],[9.4,{o:0},'in']]));
  endAnim(t,9.4)}};

/* R5 THIS OR THAT */
T.vs={dur:12,html:d=>{const side=(p,k,x)=>`${plate(p,440,440,'p'+k).replace('class="A pl"',`class="A pl" style="left:${x}px;top:860px;width:440px;height:440px"`)}
 ${at('n'+k,x,1170,`<div class="pts"><b>${p.brand?`<span style="font:800 22px 'Plus Jakarta Sans';letter-spacing:.2em;color:#B08A1C;display:block;margin-bottom:6px">${p.brand.toUpperCase()}</span>`:''}${p.name}</b>${(p.points||[]).slice(0,2).map(x=>`<div>${x}</div>`).join('')}</div>`)}
 ${at('ab'+k,x-170,660,`<div class="ab">${k.toUpperCase()}</div>`)}`;
 return `${at('hk',540,400,`<div class="hk" style="font-size:90px">${d.hook||'This <i>or</i> that?'}</div>`)}
 ${side(d.a,'a',290)}${side(d.b,'b',790)}${at('vs',540,860,`<div class="vsb">VS</div>`)}
 ${at('q',540,1500,`<div class="sb" style="font-size:40px">${d.question||'Which would your team pick?<br><b>Comment A or B</b>'}</div>`)}`},
 seek(t,d){
  K($('hk'),t,seq(IN(.15)));K($('hk'),t,seq(IN(.15),[[8.8,{}],[9.2,{o:0},'in']]));
  K($('pa'),t,[[.6,{x:-700,o:1,r:-6}],[1.4,{x:0,r:0},'back'],[8.8,{}],[9.2,{o:0},'in']]);
  K($('pb'),t,[[1.0,{x:700,o:1,r:6}],[1.8,{x:0,r:0},'back'],[8.8,{}],[9.2,{o:0},'in']]);
  K($('vs'),t,[[1.8,{s:0,o:0,r:-90}],[2.3,{s:1,o:1,r:0},'back'],[3,{s:1.08}],[3.3,{s:1}],[8.8,{}],[9.2,{o:0},'in']]);
  K($('aba'),t,seq(IN(2.4,{s:0,o:0},.4,'back'),[[8.8,{}],[9.2,{o:0},'in']]));K($('abb'),t,seq(IN(2.6,{s:0,o:0},.4,'back'),[[8.8,{}],[9.2,{o:0},'in']]));
  K($('na'),t,seq(IN(3.0),[[8.8,{}],[9.2,{o:0},'in']]));K($('nb'),t,seq(IN(3.6),[[8.8,{}],[9.2,{o:0},'in']]));
  K($('q'),t,seq(IN(5.4,{y:60,o:0},.6,'back'),[[8.8,{}],[9.2,{o:0},'in']]));
  const q=$('q');if(q&&t>6&&t<8.8)q.style.transform+=` scale(${(1+.03*Math.sin((t-6)*5)).toFixed(3)})`;
  endAnim(t,9.2)}};

/* R6 DESK GLOW-UP */
T.desk={dur:13,html:d=>{const n=Math.min(5,d.items.length);const spots=[[290,1000,390],[790,990,380],[190,1300,280],[540,1260,320],[890,1300,290]];
 return `${at('hk',540,400,`<div class="hk">${d.hook||'Desk,<br><i>sorted.</i>'}</div>`)}
 <div class="A desk" id="dk" style="left:540px;top:1420px"></div>
 ${d.items.slice(0,n).map((p,i)=>{const [x,y,w]=spots[i];return plate(p,w,w,'d'+i).replace('class="A pl"',`class="A pl" style="left:${x}px;top:${y}px;width:${w}px;height:${w}px;border-radius:32px"`)+at('l'+i,x,i<2?y-w/2-6:y+w/2+10,`<div class="lbl">${p.short||p.name}</div>`,'','z-index:4')}).join('')}
 ${at('ln',540,660,`<div class="sb" style="font-size:42px">${d.line||'Your logo on every piece. <b>DM for special bulk rates.</b>'}</div>`)}`},
 seek(t,d){const n=Math.min(5,d.items.length);
  K($('hk'),t,seq(IN(.15),[[9.6,{}],[10,{o:0},'in']]));
  K($('dk'),t,[[0,{y:500,o:0}],[.8,{y:0,o:1},'out'],[9.6,{}],[10,{o:0},'in']]);
  for(let i=0;i<n;i++){const t0=1.3+i*1.1;K($('d'+i),t,[[t0,{s:0,o:0,y:-80,r:i%2?10:-10}],[t0+.55,{s:1,o:1,y:0,r:0},'back'],[9.6,{}],[10,{o:0},'in']]);
   K($('l'+i),t,seq(IN(t0+.45,{y:20,o:0},.35),[[9.6,{}],[10,{o:0},'in']]))}
  K($('ln'),t,seq(IN(1.3+n*1.1+.3),[[9.6,{}],[10,{o:0},'in']]));
  endAnim(t,10)}};

window.REELS={T,K,EZ,build(type,d){const tp=T[type];if(!tp)throw new Error('unknown reel type '+type);
 const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
 const tone=d.tone==='green'?'gr':'iv';const tcl=tone==='gr'?'tgr':'tiv';
 const dur=d.dur||tp.dur;
 const html=`<div class="rb ${tone}"><div class="spot"></div><div class="floor"></div><div class="sweep" id="swp"></div></div>
  <div class="${tcl}" style="position:absolute;inset:0"><div class="mk" id="mk">${L(56)}BizWrap<span> India</span></div>${tp.html(d)}</div>${endCard(d)}`;
 const p=d.product||d.a||(d.items||[])[0]||{};
 window.DEF={look:'b',tone:d.tone==='green'?'green':undefined,reel:{scenes:[{d:dur,hdr:false,foot:false,html}]},
  story:{html:`<div class="bsmid center"><div class="eyebrow" style="font-size:26px">New reel</div>
   <div class="disp" style="font-size:88px;margin-top:16px">${(d.story&&d.story.line)||d.hook||'New reel'}</div>
   ${p.img?`<div class="pl" style="width:620px;height:620px;margin-top:44px;position:relative"><img src="${p.img}"></div>`:''}
   <div class="ctaem" style="margin-top:44px;font-size:32px;padding:20px 46px">▶ Watch the reel · DM “${d.dm||'GIFT'}”</div></div>`}};
 window.onSeek=t=>{sweep(t,$('swp'),6);tp.seek(t,d)};
 studio.mount()}};
})();
