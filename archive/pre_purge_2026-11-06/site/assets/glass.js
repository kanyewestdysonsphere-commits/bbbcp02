/* LegalConsult.md — the glass-block wall. Material language from his study Untitled-1.psd:
   a grid of glass bricks, silver on night to the left of the spine, orange to the right.
   No pixels from the study: each brick refracts the site's own blueprint (the stair lines),
   shifted a little per brick, the way a glass block breaks what is behind it.
   Built once per [data-glass] host; the right half is drawn, the left half is its mirror on the page axis. */
(function(){
const NS='http://www.w3.org/2000/svg';
const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p&&p.appendChild(e);return e;};
const seeded=s=>()=>(s=(s*16807)%2147483647)/2147483647;
let uid=0;
function build(host){
  const id='gl'+(++uid);
  const svg=el('svg',{class:'glass-bg','aria-hidden':'true',focusable:'false'}); host.prepend(svg);
  const draw=()=>{
    const W=Math.max(host.clientWidth,320), H=Math.max(host.clientHeight,200);
    const B=W<760?36:72, M=W<760?3:4;                 /* brick = 8u (4u on phones), mortar on the 9px grid's half */
    const cx=W/2, cols=Math.ceil(cx/B)+1, rows=Math.ceil(H/B)+1, y0=(H-rows*B)/2;
    svg.setAttribute('viewBox',`0 0 ${W} ${H}`); svg.innerHTML='';
    const d=el('defs',{},svg);
    d.innerHTML=`<linearGradient id="${id}-lens" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/>
        <stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>`;
    /* the imagery behind the glass: the blueprint stairs, drawn large */
    const src=el('g',{id:`${id}-src`},d);
    (window.LC_STAIRS||[]).forEach(([x,y,w,h])=>el('rect',{x,y,width:Math.max(w,2.4),height:Math.max(h,2.4),style:'fill:var(--g-line)'},src));
    const half=el('g',{id:`${id}-half`},d), rnd=seeded(29);
    for(let r=0;r<rows;r++) for(let k=0;k<cols;k++){
      const x=cx+k*B, y=y0+r*B, bw=B-M, bh=B-M, bx=x+M/2, by=y+M/2;
      const cp=el('clipPath',{id:`${id}-c${r}-${k}`},d); el('rect',{x:bx,y:by,width:bw,height:bh},cp);
      const g=el('g',{'clip-path':`url(#${id}-c${r}-${k})`},half);
      el('rect',{x:bx,y:by,width:bw,height:bh,style:'fill:var(--g-base)'},g);
      const dark=rnd(); if(dark>.55) el('rect',{x:bx,y:by,width:bw,height:bh,style:'fill:var(--g-deep)',opacity:((dark-.55)*1.9).toFixed(2)},g);
      /* refraction: each brick shows a different, slightly scaled piece of the drawing */
      const s=1.4+rnd()*1.2, sx=300+rnd()*820, sy=110+rnd()*760, dx=(bx-sx*s).toFixed(1), dy=(by-sy*s).toFixed(1);
      el('use',{href:`#${id}-src`,transform:`translate(${dx} ${dy}) scale(${s.toFixed(2)})`,opacity:(.35+rnd()*.45).toFixed(2)},g);
      el('rect',{x:bx,y:by,width:bw,height:bh,fill:`url(#${id}-lens)`},g);
      el('rect',{x:bx,y:by,width:bw,height:1.5,style:'fill:var(--g-hi)',opacity:.55},g);
      el('rect',{x:bx,y:by,width:1.5,height:bh,style:'fill:var(--g-hi)',opacity:.35},g);
    }
    el('rect',{x:0,y:0,width:W,height:H,style:'fill:var(--g-mortar)'},svg);
    el('use',{href:`#${id}-half`,class:'g-r'},svg);
    el('use',{href:`#${id}-half`,class:'g-l',transform:`translate(${W} 0) scale(-1 1)`},svg);
  };
  draw();
  let w=host.clientWidth, h=host.clientHeight;
  new ResizeObserver(()=>{if(Math.abs(host.clientWidth-w)>2||Math.abs(host.clientHeight-h)>2){w=host.clientWidth;h=host.clientHeight;draw();}}).observe(host);
}
document.querySelectorAll('[data-glass]').forEach(build);
})();
