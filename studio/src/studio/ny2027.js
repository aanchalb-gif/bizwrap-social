/* New Year 2027 illustrated scene (owner, 28 Dec 2026: "festivals done properly, not just text").
   Night sky over an Indian city skyline, a BizWrap gift box on a rooftop terrace with string lights.
   NY.draw(ctx, t, opts) paints the whole 1080x1920 scene at time t (seconds), fully deterministic, so the
   renderer can grab any frame. Timeline (reel): 0.8-3.6 countdown + box shakes, 3.6 burst (lid flies,
   light rays, confetti), fireworks from 4.4, sky lanterns rise from the box 9.7-13, falling confetti after 13.4.
   opts: fw (firework list), lid (0 closed..1 gone), shake/rays/confetti/lanterns/endConfetti (false = off), dim (0-1). */
(function(){
const R=(i)=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const E=(p)=>1-Math.pow(1-p,3), C=(x)=>Math.max(0,Math.min(1,x));
const W=1080,H=1920,CX=540,BASE=1560,BW=460,BH=360,LH=92,LW=500,TOP=BASE-BH;
const GOLD='#E4C97A',IV='#FBF7EF';
const CF=['#E4C97A','#C9A227','#FBF7EF','#C06B4A','#2E9C74','#F4ECDD','#F0B27A'];
const FW=[{t:4.4,x:230,y:430,c:'#E4C97A'},{t:4.9,x:860,y:360,c:'#FBF7EF'},{t:5.5,x:540,y:230,c:'#F0B27A'},
 {t:6.2,x:150,y:1010,c:'#FBF7EF'},{t:6.8,x:930,y:980,c:'#E4C97A'},{t:7.5,x:300,y:270,c:'#C06B4A'},{t:8.2,x:790,y:300,c:'#E4C97A'},
 {t:9.0,x:180,y:420,c:'#FBF7EF'},{t:9.9,x:900,y:300,c:'#E4C97A'},{t:10.8,x:220,y:250,c:'#F0B27A'},{t:11.6,x:850,y:420,c:'#FBF7EF'},
 {t:12.5,x:540,y:200,c:'#E4C97A'},{t:13.8,x:200,y:300,c:'#E4C97A'},{t:14.8,x:880,y:260,c:'#FBF7EF'},{t:15.9,x:320,y:230,c:'#F0B27A'}];
const rr=(g,x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
const BLD=[];{let x=-20,i=0;while(x<W+20){const w=64+R(i+40)*110,h=130+R(i+80)*290;BLD.push({x,w,h,i});x+=w+3+R(i+120)*12;i++;}}

function sky(g){const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#021A12');gr.addColorStop(.45,'#05291D');gr.addColorStop(.72,'#0A3F2E');gr.addColorStop(1,'#0E5C43');
 g.fillStyle=gr;g.fillRect(0,0,W,H);const rg=g.createRadialGradient(CX,1420,40,CX,1420,760);rg.addColorStop(0,'rgba(228,201,122,.24)');rg.addColorStop(1,'rgba(228,201,122,0)');g.fillStyle=rg;g.fillRect(0,0,W,H)}
function stars(g,t){for(let i=0;i<160;i++){const x=R(i)*W,y=R(i+500)*1250,s=.8+R(i+900)*2.2;g.globalAlpha=(.35+.65*Math.abs(Math.sin(t*1.3+i*1.7)))*.9;g.fillStyle=i%7?IV:GOLD;g.beginPath();g.arc(x,y,s,0,7);g.fill()}g.globalAlpha=1}
function skyline(g){const by=BASE-30;
 for(const b of BLD){g.fillStyle='#032419';g.fillRect(b.x,by-b.h,b.w,b.h);
  for(let yy=by-b.h+18;yy<by-14;yy+=26)for(let xx=b.x+10;xx<b.x+b.w-14;xx+=20){const k=b.i*131+yy*7+xx;if(R(k)<.3){g.fillStyle=R(k+3)<.55?'rgba(228,201,122,.78)':'rgba(251,247,239,.5)';g.fillRect(xx,yy,8,12)}}}
 g.fillStyle='#03211A';g.beginPath();g.arc(150,by-150,92,Math.PI,0);g.fill();g.fillRect(58,by-150,184,150);g.fillRect(146,by-290,8,52);
 g.beginPath();g.arc(150,by-242,10,0,7);g.fill();
 g.fillRect(918,by-470,36,470);g.beginPath();g.moveTo(912,by-470);g.lineTo(936,by-530);g.lineTo(960,by-470);g.fill();g.fillRect(906,by-360,60,12);g.fillRect(906,by-250,60,12);
 const fg=g.createLinearGradient(0,BASE-40,0,H);fg.addColorStop(0,'#021C14');fg.addColorStop(1,'#010D09');g.fillStyle=fg;g.fillRect(0,BASE-40,W,H-BASE+40);
 g.fillStyle='rgba(228,201,122,.18)';g.fillRect(0,BASE-40,W,3)}
function lights(g,t){const y0=BASE-120;for(const [a,b] of [[0,540],[540,1080]]){g.strokeStyle='rgba(228,201,122,.4)';g.lineWidth=2;g.beginPath();
  for(let x=a;x<=b;x+=6){const u=(x-a)/(b-a);const y=y0+Math.sin(u*Math.PI)*46;x===a?g.moveTo(x,y):g.lineTo(x,y)}g.stroke();
  for(let j=1;j<12;j++){const u=j/12,x=a+u*(b-a),y=y0+Math.sin(u*Math.PI)*46+8;const on=.45+.55*Math.abs(Math.sin(t*2.4+j*1.9+a));
   const rg=g.createRadialGradient(x,y,0,x,y,22);rg.addColorStop(0,`rgba(255,226,160,${.75*on})`);rg.addColorStop(1,'rgba(255,226,160,0)');g.fillStyle=rg;g.fillRect(x-22,y-22,44,44);
   g.fillStyle=j%3?`rgba(255,232,170,${on})`:`rgba(251,247,239,${on})`;g.beginPath();g.arc(x,y,5,0,7);g.fill()}}}
function gold(g,x0,y0,x1,y1){const gr=g.createLinearGradient(x0,y0,x1,y1);gr.addColorStop(0,'#9a7a14');gr.addColorStop(.5,'#F0D78A');gr.addColorStop(1,'#B08A1C');return gr}
function bow(g){g.save();g.fillStyle=gold(g,-120,0,120,0);
 for(const s of [-1,1]){g.save();g.scale(s,1);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(40,-110,150,-90,120,-20);g.bezierCurveTo(100,10,40,6,0,0);g.fill();
  g.fillStyle='rgba(120,90,15,.45)';g.beginPath();g.moveTo(0,0);g.bezierCurveTo(30,-60,90,-70,104,-30);g.bezierCurveTo(70,-20,30,-6,0,0);g.fill();g.fillStyle=gold(g,-120,0,120,0);g.restore()}
 g.beginPath();g.ellipse(0,-6,26,22,0,0,7);g.fill();g.restore()}
function giftBox(g,o){g.save();g.translate(CX,BASE);g.rotate((o.shake||0)*Math.PI/180);
 g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.ellipse(0,4,BW*.64,24,0,0,7);g.fill();
 let gr=g.createLinearGradient(-BW/2,0,BW/2,0);gr.addColorStop(0,'#0A3F2E');gr.addColorStop(.45,'#1A8A66');gr.addColorStop(1,'#0B4A36');g.fillStyle=gr;rr(g,-BW/2,-BH,BW,BH,14);g.fill();
 g.fillStyle='rgba(255,255,255,.06)';g.fillRect(-BW/2+16,-BH+10,BW-32,18);
 g.fillStyle=gold(g,-36,0,36,0);g.fillRect(-36,-BH,72,BH);g.fillStyle=gold(g,0,-BH*.55-30,0,-BH*.55+30);g.fillRect(-BW/2,-BH*.55-30,BW,60);
 if(o.open>0){const rg=g.createRadialGradient(0,-BH,10,0,-BH,360);rg.addColorStop(0,`rgba(255,240,200,${.95*o.open})`);rg.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=rg;g.fillRect(-420,-BH-360,840,460)}
 const lp=o.lid||0;if(lp<1){g.save();g.translate(lp*280,-BH-E(lp)*1500);g.rotate(lp*.8);
  gr=g.createLinearGradient(-LW/2,0,LW/2,0);gr.addColorStop(0,'#0B4A36');gr.addColorStop(.45,'#1F9A72');gr.addColorStop(1,'#0B4A36');g.fillStyle=gr;rr(g,-LW/2,-LH,LW,LH,12);g.fill();
  g.fillStyle='rgba(0,0,0,.25)';g.fillRect(-LW/2+6,-6,LW-12,6);g.fillStyle=gold(g,-40,0,40,0);g.fillRect(-40,-LH,80,LH);g.translate(0,-LH);bow(g);g.restore()}
 g.restore()}
function rays(g,t,a){if(a<=0)return;g.save();g.globalCompositeOperation='lighter';g.translate(CX,TOP);
 for(let i=0;i<13;i++){const ang=-Math.PI/2+(i-6)*.16+Math.sin(t*.8+i)*.03,L=1300,w=.028;const gr=g.createLinearGradient(0,0,Math.cos(ang)*L,Math.sin(ang)*L);
  gr.addColorStop(0,`rgba(255,236,180,${.2*a})`);gr.addColorStop(1,'rgba(255,236,180,0)');g.fillStyle=gr;g.beginPath();g.moveTo(-24,0);
  g.lineTo(Math.cos(ang-w)*L,Math.sin(ang-w)*L);g.lineTo(Math.cos(ang+w)*L,Math.sin(ang+w)*L);g.lineTo(24,0);g.fill()}g.restore()}
function confetti(g,t,t0,n,seed){const tau=t-t0;if(tau<0)return;const k=1.4,G=1100,e=1-Math.exp(-k*tau);
 for(let i=0;i<n;i++){const s=seed+i*7,x0=CX+(R(s)-.5)*320,vx=(R(s+1)-.5)*1250,vy=-(650+R(s+2)*900);
  const x=x0+vx*e/k,y=TOP-20+(vy+G/k)*e/k-G*tau/k;if(y>H+40)continue;
  g.save();g.translate(x+Math.sin(tau*3+i)*12,y);g.rotate(tau*(R(s+4)-.5)*8);g.scale(Math.cos(tau*(4+R(s+3)*8)+i),1);g.fillStyle=CF[i%CF.length];
  if(i%3===0){g.beginPath();g.arc(0,0,7,0,7);g.fill()}else g.fillRect(-7,-12,14,24);g.restore()}}
function fallConf(g,t,t0){const tau=t-t0;if(tau<0)return;for(let i=0;i<90;i++){const s=3000+i*5,y=-60-R(s)*900+tau*(170+R(s+1)*160);if(y<-40||y>H)continue;
 g.save();g.translate(R(s+2)*W+Math.sin(tau*2+i)*30,y);g.rotate(tau*3+i);g.scale(Math.cos(tau*6+i),1);g.fillStyle=CF[i%CF.length];g.fillRect(-6,-10,12,20);g.restore()}}
function firework(g,t,f,seed){const tau=t-f.t;if(tau<-.7||tau>2.2)return;const sx=f.x+(R(seed)-.5)*90,sy=BASE-160;
 if(tau<0){const p=E(C((tau+.7)/.7)),x=sx+(f.x-sx)*p,y=sy+(f.y-sy)*p;g.strokeStyle='rgba(255,233,176,.45)';g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(x+(sx-f.x)*.1,y+70);g.stroke();
  g.fillStyle='#FFE9B0';g.beginPath();g.arc(x,y,5,0,7);g.fill();return}
 const N=84,k=1.7,G=260,life=2.2,a=Math.pow(1-tau/life,1.6);g.save();g.globalCompositeOperation='lighter';
 if(tau<.35){const r=g.createRadialGradient(f.x,f.y,0,f.x,f.y,210);r.addColorStop(0,`rgba(255,245,220,${.8*(1-tau/.35)})`);r.addColorStop(1,'rgba(255,245,220,0)');g.fillStyle=r;g.fillRect(f.x-210,f.y-210,420,420)}
 const pos=(i,tt)=>{const ang=i/N*Math.PI*2+R(seed+i)*.08,v=420+R(seed+i+50)*190,e=1-Math.exp(-k*tt);return[f.x+Math.cos(ang)*v*e/k,f.y+Math.sin(ang)*v*e/k+G*tt*tt*.3]};
 g.lineCap='round';for(let i=0;i<N;i++){const p1=pos(i,Math.max(0,tau-.12)),p2=pos(i,tau);g.strokeStyle=f.c;g.globalAlpha=a*(i%2?1:.75);g.lineWidth=6;
  g.beginPath();g.moveTo(p1[0],p1[1]);g.lineTo(p2[0],p2[1]);g.stroke();
  if(tau>.8&&i%3===0){g.globalAlpha=a*Math.abs(Math.sin(tau*24+i));g.fillStyle='#fff';g.beginPath();g.arc(p2[0],p2[1],2.6,0,7);g.fill()}}
 g.restore();g.globalAlpha=1}
function lanterns(g,t,t0,t1){for(let i=0;i<18;i++){const tau=t-(t0+i*.2);if(tau<0)continue;const sc=.75+R(i+700)*.7;
 const sd=(i%2?1:-1)*(.45+R(i+720)*.55);const x=CX+(R(i+710)-.5)*260+sd*430*Math.min(tau/2.2,1)+Math.sin(tau*1.4+i)*28,y=TOP-40-tau*(170+R(i+730)*140);if(y<-90)continue;
 const s=sc*(1-Math.min(tau*.08,.45));g.save();g.translate(x,y);g.scale(s,s);g.globalAlpha=C(tau/.5)*(t>t1?C(1-(t-t1)/.6):1);
 const rg=g.createRadialGradient(0,0,4,0,0,95);rg.addColorStop(0,'rgba(255,200,110,.55)');rg.addColorStop(1,'rgba(255,200,110,0)');g.fillStyle=rg;g.fillRect(-95,-95,190,190);
 const gr=g.createLinearGradient(0,-26,0,26);gr.addColorStop(0,'#FFE2A6');gr.addColorStop(1,'#E59A3C');g.fillStyle=gr;rr(g,-24,-22,48,44,6);g.fill();
 g.fillStyle='#B4541E';g.fillRect(-3,-22,6,44);g.fillRect(-24,-3,48,6);g.restore()}g.globalAlpha=1}

window.NY={W,H,TOP,BASE,draw(g,t,o={}){
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);sky(g);stars(g,t);
 (o.fw||FW).forEach((f,i)=>firework(g,t,f,i*97+13));
 skyline(g);lights(g,t);
 const TB=o.burst??3.6;
 rays(g,t,o.rays===false?0:C((t-TB)/.4)*C(1-(t-9.4)/.8));
 const amp=t<TB&&t>.8?.6+2.6*((t-.8)/(TB-.8)):0;
 giftBox(g,{shake:o.shake===false?0:amp*Math.sin(t*38),lid:o.lid??C((t-TB)/1.0),open:o.open??C((t-TB)/.3)});
 if(o.lanterns!==false)lanterns(g,t,9.7,13.0);
 if(o.confetti!==false)confetti(g,t,TB+.05,230,1000);
 if(o.endConfetti!==false)fallConf(g,t,13.4);
 const dim=o.dim??C((t-13.2)/.6)*.55;if(dim>0){g.fillStyle=`rgba(2,22,15,${dim})`;g.fillRect(0,0,W,H)}
}};
})();
