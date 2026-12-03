/* BizWrap India content studio runtime.
   A day's HTML file defines  window.DEF = { slides:[{theme, html}], story:{theme, html}, reel:{scenes:[{d, theme, html}]} }
   then calls  studio.mount().  URL params:
     ?k=slide&i=1   carousel / feed slide i (1-based), 1080x1350
     ?k=story       story, 1080x1920
     ?k=reel        reel, 1080x1920 — exposes window.seek(t) and window.REEL_DUR for the renderer
     ?k=reel&t=4.2  reel frozen at 4.2 s (for checking a frame by eye)
   Reel animation hooks (inside a scene's html):
     data-in="0.3" data-a="up|down|left|right|fade|zoom|pop"   element enters 0.3 s after its scene starts
     class="kb" data-kb="in|out|left|right"                     slow Ken Burns move across the scene
*/
(function(){
const C={wa:'+91 91155 13330',web:'bizwrapindia.com'};
const logoSvg=(s)=>`<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none"><rect x="6" y="18" width="36" height="24" rx="3" fill="#0E5C43" stroke="#C9A227" stroke-width="1.6"/><rect x="6" y="18" width="36" height="7" rx="2" fill="#C9A227"/><rect x="21.5" y="11" width="5" height="31" fill="#C9A227"/><path d="M24 11c-4-6-12-3-9 2 2 3 9-2 9-2Z" fill="#E4C97A"/><path d="M24 11c4-6 12-3 9 2-2 3-9-2-9-2Z" fill="#E4C97A"/><circle cx="24" cy="11" r="2.3" fill="#0A3F2E" stroke="#C9A227" stroke-width="1.2"/></svg>`;
const logo=(s)=>`<div class="logo">${logoSvg(s)}<span class="lt" style="font-size:${s*.6}px">BizWrap<span style="color:#C9A227"> India</span></span></div>`;
const foot=(bottom=66,s=54)=>`<div class="foot" style="bottom:${bottom}px">${logo(s)}<div class="ct"><b>${C.web}</b><br>WhatsApp ${C.wa}</div></div>`;
function sparkles(n,W,H,top=0,seed=1){let s='';for(let i=0;i<n;i++){const j=i+seed*97;const x=(Math.sin(j*12.9898)*43758.5453%1+1)%1*W,y=top+(Math.sin(j*78.233)*12345.678%1+1)%1*H,r=1+((j*7)%3);s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="#f3dc96" opacity="${.2+((j*13)%5)/10}"/>`}return `<svg style="position:absolute;left:0;top:0;z-index:2;pointer-events:none" width="${W}" height="${top+H}">${s}</svg>`}


/* FESTIVE decorations (owner, 2 Dec 2026): window.DEF.festive = 'xmas' (18–25 Dec) or 'newyear' (26–31 Dec).
   Drawn only in the side margins and just under the header band, so content stays clear.
   In reels, ornaments/bells swing and confetti/snow drifts (driven by seek). */
const RED='#B0392E', GOLD='#C9A227', GOLDS='#E4C97A';
const rnd=(j)=>((Math.sin(j*12.9898)*43758.5453)%1+1)%1;
function bauble(x,top,len,r,col,ph){return `<g class="fsw" data-ph="${ph}" style="transform-origin:${x}px ${top}px"><line x1="${x}" y1="${top}" x2="${x}" y2="${top+len}" stroke="${GOLD}" stroke-width="2"/><rect x="${x-r*.35}" y="${top+len-2}" width="${r*.7}" height="${r*.45}" rx="2" fill="${GOLD}"/><circle cx="${x}" cy="${top+len+r*.4+r}" r="${r}" fill="${col}"/><circle cx="${x-r*.35}" cy="${top+len+r*.4+r*.65}" r="${r*.28}" fill="#fff" opacity=".45"/><path d="M${x-r} ${top+len+r*1.4} Q${x} ${top+len+r*1.9} ${x+r} ${top+len+r*1.4}" stroke="${GOLDS}" stroke-width="2" fill="none" opacity=".8"/></g>`}
function bell(cx,cy,sc,rot){return `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${sc})"><path d="M-20 16 C-20 -6 -13 -24 0 -24 C13 -24 20 -6 20 16 L26 22 L-26 22 Z" fill="${GOLD}" stroke="#9a7a14" stroke-width="1.5"/><path d="M-12 12 C-12 -4 -7 -16 0 -18" stroke="${GOLDS}" stroke-width="4" fill="none" opacity=".7"/><circle cx="0" cy="27" r="5" fill="#9a7a14"/></g>`}
function bells(cx,cy,s){return `<g class="fsw" data-ph="1.3" style="transform-origin:${cx}px ${cy-30*s}px">${bell(cx-17*s,cy,s,-16)}${bell(cx+17*s,cy,s,16)}<path d="M${cx} ${cy-26*s} c-14 -16 -34 -10 -26 2 c6 8 26 -2 26 -2 z M${cx} ${cy-26*s} c14 -16 34 -10 26 2 c-6 8 -26 -2 -26 -2 z" fill="${RED}"/><path d="M${cx-3} ${cy-24*s} l-10 30 M${cx+3} ${cy-24*s} l10 30" stroke="${RED}" stroke-width="6" stroke-linecap="round"/><circle cx="${cx}" cy="${cy-26*s}" r="6" fill="#8a2a22"/></g>`}
function flake(x,y,r,o,cls){let p='';for(let a=0;a<6;a++){const t=a*Math.PI/3,dx=Math.cos(t)*r,dy=Math.sin(t)*r;p+=`M${x} ${y} L${(x+dx).toFixed(1)} ${(y+dy).toFixed(1)} `;}return `<path class="${cls}" d="${p}" stroke="${GOLDS}" stroke-width="2" stroke-linecap="round" opacity="${o}"/>`}
function star(x,y,r,col,o,cls){let p='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.42:r;p+=(i?'L':'M')+(x+Math.cos(a)*rr).toFixed(1)+' '+(y+Math.sin(a)*rr).toFixed(1);}return `<path class="${cls}" d="${p}Z" fill="${col}" opacity="${o}"/>`}
function holly(x,y,s){const leaf=(r)=>`<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 0 C10 -8 22 -8 34 -2 C30 2 32 6 26 8 C22 4 18 10 12 8 C10 4 4 6 0 0 Z" fill="#0E5C43" stroke="#0A3F2E" stroke-width="1"/>`;return leaf(-160)+leaf(-20)+`<circle cx="${x-4*s}" cy="${y+4*s}" r="${7*s}" fill="${RED}"/><circle cx="${x+6*s}" cy="${y+6*s}" r="${7*s}" fill="${RED}"/><circle cx="${x+1*s}" cy="${y-4*s}" r="${7*s}" fill="${RED}"/>`}
function confetti(x,y,j){const cols=[GOLD,GOLDS,RED,'#15795A','#FBF7EF'];const c=cols[j%cols.length];const w=8+rnd(j)*8,h=4+rnd(j+3)*6;return `<rect class="fcf" data-ph="${(rnd(j+9)*6).toFixed(2)}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="${c}" opacity=".85" transform="rotate(${(rnd(j+5)*180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`}
function streamer(x,top,len,col,dir){let d=`M${x} ${top}`;for(let i=1;i<=6;i++){d+=` Q${x+dir*18*(i%2?1:-1)} ${top+len*(i-.5)/6} ${x} ${top+len*i/6}`;}return `<path class="fsw" data-ph="${x%7}" style="transform-origin:${x}px ${top}px" d="${d}" stroke="${col}" stroke-width="5" fill="none" stroke-linecap="round"/>`}
function burst(cx,cy,r,txt){let p='';for(let i=0;i<24;i++){const a=i*Math.PI/12,rr=i%2?r*.8:r;p+=(i?'L':'M')+(cx+Math.cos(a)*rr).toFixed(1)+' '+(cy+Math.sin(a)*rr).toFixed(1);}return `<g class="ftw" data-ph="2"><path d="${p}Z" fill="${GOLD}"/><circle cx="${cx}" cy="${cy}" r="${r*.68}" fill="#0A3F2E"/><text x="${cx}" y="${cy+r*.1}" text-anchor="middle" font-family="Fraunces,serif" font-weight="700" font-size="${r*.42}" fill="${GOLDS}">${txt}</text><text x="${cx}" y="${cy+r*.42}" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="700" font-size="${r*.16}" letter-spacing="2" fill="${GOLDS}">HELLO</text></g>`}

function garland(W,top,kind){
  /* draped swag along the bottom of the header band: 4 loops, sag 46px */
  const n=4, seg=W/n, sag=46; let path='', beads='', hang='';
  for(let i=0;i<n;i++){const x0=i*seg,x1=(i+1)*seg,xm=(x0+x1)/2;path+=`M${x0} ${top+4} Q${xm} ${top+sag*2} ${x1} ${top+4} `;
    for(let k=1;k<12;k++){const u=k/12,x=(1-u)*(1-u)*x0+2*(1-u)*u*xm+u*u*x1,y=(1-u)*(1-u)*(top+4)+2*(1-u)*u*(top+sag*2)+u*u*(top+4);
      beads+= kind==='xmas' ? `<circle class="ftw" cx="${x.toFixed(1)}" cy="${(y+2).toFixed(1)}" r="${k%3?3.2:5}" fill="${k%2?'#F3DC96':RED}"/>` : `<circle cx="${x.toFixed(1)}" cy="${(y+1).toFixed(1)}" r="${k%3?3:4.5}" fill="${k%2?GOLDS:GOLD}"/>`;}
    if(i>0) hang+= kind==='xmas' ? bauble(x0,top+4,14,12,i%2?RED:GOLD,i) : star(x0,top+28,14,GOLD,1,'ftw');
  }
  const stroke= kind==='xmas' ? `<path d="${path}" stroke="#0A3F2E" stroke-width="15" fill="none" stroke-linecap="round"/><path d="${path}" stroke="#15795A" stroke-width="9" fill="none" stroke-dasharray="3 5" stroke-linecap="round"/>`
                               : `<path d="${path}" stroke="${GOLD}" stroke-width="3" fill="none"/>`;
  return stroke+beads+hang;
}
function festLayer(kind,W,H,top){
  if(!kind) return '';
  let g='';
  const side=(n,seed,fn)=>{for(let i=0;i<n;i++){const j=i+seed;const left=i%2===0;const x=left?14+rnd(j)*42:W-56+rnd(j)*42;const y=top+150+rnd(j+1)*(H-top-330);g+=fn(x,y,j)}};
  if(kind==='xmas'){
    g+=garland(W,top,'xmas');
    g+=bells(W-74,top+118,1.25);
    side(16,3,(x,y,j)=>j%3?flake(x,y,10+rnd(j)*7,.8,'fsn'):star(x,y,11,GOLD,.9,'ftw'));
    g+=holly(70,H-112,1.5);
    g+=holly(W-70,H-112,1.5);
  } else if(kind==='newyear'){
    g+=garland(W,top,'newyear');
    g+=streamer(26,top+10,190,GOLD,1)+streamer(W-26,top+10,170,RED,-1);
    g+=burst(W-104,top+128,62,'2027');
    for(let i=0;i<34;i++){const j=i+40;const left=i%2===0;const x=left?8+rnd(j)*64:W-72+rnd(j)*64;const y=top+210+rnd(j+1)*(H-top-380);g+=confetti(x,y,j).replace(/width="[\d.]+"/,m=>'width="'+(parseFloat(m.slice(7))*1.5).toFixed(1)+'"')}
    side(8,70,(x,y,j)=>star(x,y,10,GOLD,.95,'ftw'));
  }
  return `<svg class="fest" width="${W}" height="${H}" style="position:absolute;left:0;top:0;z-index:5;pointer-events:none;overflow:visible">${g}</svg>`;
}

/* Look B chrome: emerald header band with big logo + bottom contact strip */
const lockB=(s)=>`<div class="lock">${logoSvg(s)}<div class="w" style="font-size:${s*.62}px">BizWrap<span> India</span></div></div>`;
const hdrB=(h,s,top=0,cnt='')=>`<div class="hdr" style="top:${top}px;height:${h}px">${lockB(s)}<div class="tg" style="font-size:${Math.round(s*.18)}px">Corporate Gifting · Pan-India</div>${cnt?`<div class="cnt">${cnt}</div>`:''}</div>`;
const stripB=(b)=>`<div class="fstrip" style="bottom:${b}px"><b>${C.web}</b><i>◆</i><span>WhatsApp ${C.wa}</span></div>`;
const inr=(n)=>'₹'+Number(n).toLocaleString('en-IN');
const off=(p,m)=>m>p?Math.round((1-p/m)*100):0;

const q=new URLSearchParams(location.search);
const k=q.get('k')||'slide';
const ease=(p)=>1-Math.pow(1-p,3);
const back=(p)=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(p-1,3)+c1*Math.pow(p-1,2)};
const clamp=(x)=>Math.max(0,Math.min(1,x));

function mount(){
  const D=window.DEF, root=document.getElementById('root');
  if(D.look==='b'){ return mountB(D,root); }
  if(k==='slide'){
    const i=+(q.get('i')||1), n=D.slides.length, s=D.slides[i-1];
    const showCounter=n>1 && s.counter!==false;
    root.innerHTML=`<div class="cv grain ${s.theme||'dark'}" style="height:1350px"><div class="frame"></div>${s.html}
      ${showCounter?`<div class="counter">${String(i).padStart(2,'0')} / ${String(n).padStart(2,'0')}</div>`:''}
      ${s.foot===false?'':foot(s.footBottom||66)}</div>`;
  } else if(k==='story'){
    const s=D.story;
    root.innerHTML=`<div class="cv grain ${s.theme||'dark'}" style="height:1920px"><div class="frame"></div>${s.html}${s.foot===false?'':foot(s.footBottom||290,58)}</div>`;
  } else if(k==='reel'){
    let t0=0;const sc=D.reel.scenes.map((s,idx)=>{const a=t0;t0+=s.d;return `<div class="scene grain ${s.theme||'dark'}" data-s="${a}" data-e="${t0}" style="z-index:${idx+1}"><div class="frame"></div>${s.html}${s.foot===false?'':foot(s.footBottom||400,58)}</div>`});
    window.REEL_DUR=t0;
    root.innerHTML=`<div class="cv" data-reel-dur="${t0}" style="height:1920px">${sc.join('')}<div class="bar" id="bar"></div></div>`;
    window.seek=seek;
    seek(q.has('t')?+q.get('t'):0);
  }
}

function mountB(D,root){
  /* tone: 'ivory' (default) or 'green' (owner's 3-day cycle: ivory, ivory, green). Green = rich emerald page,
     ivory header band so the logo pops, gold accents. Component colours flip via the .dark theme + .atl-g. */
  const g=D.tone==='green', cls=g?'dark atl atl-g':'light atl';
  if(k==='slide'){
    const i=+(q.get('i')||1), n=D.slides.length, s=D.slides[i-1];
    const cnt=n>1&&s.counter!==false?`${String(i).padStart(2,'0')} / ${String(n).padStart(2,'0')}`:'';
    root.innerHTML=`<div class="cv grain ${cls}" style="height:1350px">${s.hdr===false?'':hdrB(200,84,0,cnt)}${festLayer(D.festive,1080,1350,200)}${s.html}${s.foot===false?'':stripB(58)}</div>`;
  } else if(k==='story'){
    const s=D.story;
    root.innerHTML=`<div class="cv grain ${cls}" style="height:1920px">${hdrB(420,92)}<div class="hdrcap"></div>${festLayer(D.festive,1080,1920,420)}${s.html}${s.foot===false?'':stripB(300)}</div>`;
  } else if(k==='reel'){
    let t0=0;const sc=D.reel.scenes.map((s,idx)=>{const a=t0;t0+=s.d;return `<div class="scene grain ${cls}" data-s="${a}" data-e="${t0}" style="z-index:${idx+1}">${s.hdr===false?'':hdrB(420,92)}${festLayer(D.festive,1080,1920,420)}${s.html}${s.foot===false?'':stripB(s.footBottom||400)}</div>`});
    window.REEL_DUR=t0;
    root.innerHTML=`<div class="cv" data-reel-dur="${t0}" style="height:1920px">${sc.join('')}<div class="bar" id="bar"></div></div>`;
    window.seek=seek; seek(q.has('t')?+q.get('t'):0);
  }
}
function seek(t){
  const X=.4, dur=window.REEL_DUR;
  document.querySelectorAll('.scene').forEach((sc,idx,all)=>{
    const s=+sc.dataset.s,e=+sc.dataset.e,last=idx===all.length-1;
    let o = idx===0? (t<e?1:0) : (t<s-X?0:(t<e||last?ease(clamp((t-(s-X))/X)):0));
    sc.style.opacity=o; sc.style.visibility=o>0?'visible':'hidden';
    const lt=t-(idx===0?0:s-X); // local time, starting when the scene begins to fade in
    sc.querySelectorAll('[data-in]').forEach(el=>{
      const p=clamp((lt-(+el.dataset.in))/.65), e2=ease(p), a=el.dataset.a||'up';
      let tf='';
      if(a==='up')tf=`translateY(${(1-e2)*70}px)`; else if(a==='down')tf=`translateY(${-(1-e2)*70}px)`;
      else if(a==='left')tf=`translateX(${-(1-e2)*110}px)`; else if(a==='right')tf=`translateX(${(1-e2)*110}px)`;
      else if(a==='zoom')tf=`scale(${.86+.14*e2})`; else if(a==='pop')tf=`scale(${p<=0?.6:.6+.4*back(p)})`;
      el.style.opacity=a==='pop'?clamp(p*2.2):e2; el.style.transform=tf;
    });
    sc.querySelectorAll('.kb').forEach(el=>{
      const p=clamp(lt/(e-s+X)), m=el.dataset.kb||'in';
      const tf= m==='in'?`scale(${1+.09*p})`: m==='out'?`scale(${1.09-.09*p})`: m==='left'?`scale(1.08) translateX(${(.5-p)*40}px)`:`scale(1.08) translateX(${(p-.5)*40}px)`;
      el.style.transform=tf;
    });
  });
  document.querySelectorAll('.fsw').forEach(el=>{el.style.transform=`rotate(${(Math.sin(t*2.2+(+el.dataset.ph||0))*5).toFixed(2)}deg)`});
  document.querySelectorAll('.ftw').forEach((el,i)=>{el.style.opacity=(.55+.45*Math.abs(Math.sin(t*2+i))).toFixed(2)});
  document.querySelectorAll('.fsn,.fcf').forEach((el,i)=>{el.style.transform=`translateY(${((t*26+i*13)%60).toFixed(1)}px)`});
  const b=document.getElementById('bar'); if(b) b.style.width=(clamp(t/dur)*1080)+'px';
  if(typeof window.onSeek==='function') window.onSeek(t);  /* per-page custom motion (light sweeps, drains, parallax) */
}
window.studio={C,logo,logoSvg,foot,sparkles,inr,off,mount,k,hdrB,stripB,lockB};
})();
/* crop(src, size%, posX%, posY%) -> a div style showing part of an image (to leave out a photo's own printed text) */
studio.crop=(src,size,x,y)=>`background-image:url('${src}');background-size:${size}%;background-position:${x}% ${y}%`;
