/* The lamp burns its whole length. One shader draws his glass (Untitled-1.psd), the MVP v1 lava and the fire between them, hero to flare;
   a second, viewport-sized one carries the same fire through the flood and the orange field.
   Off screen: nothing renders. Reduced motion: one frame, redrawn only on scroll. No WebGL: baked stills, the SVG flood and the field's own tile. Settings: LC_LOOK.glass in lc.js. */
(function(){
const L=window.LC_LOOK&&window.LC_LOOK.glass, B=document.getElementById('building');
if(!L||!L.on||!B) return;
const SH=document.getElementById('shaft'), FL=document.getElementById('flare'), RT=document.getElementById('runTube'), PF=document.querySelector('.platform');
const P=()=>window.LC_PANE(), narrow=()=>matchMedia('(max-width:1080px)').matches;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const brickH=p=>p.w*1037/864;   /* his crop's ratio: bricks are never stretched */
const FPS=33;                   /* ms a frame: slow liquid, 30 fps is enough */
/* where the lamp sits, in page px and in the hero's viewBox units */
function geo(){
  const box=SH.getBoundingClientRect(), m=B.getScreenCTM(), p=P(); if(!m) return null;
  const k=m.d, X=x=>m.a*x+m.e-box.left, top=m.f-box.top;
  const fm=FL&&FL.getScreenCTM(), end=(fm?fm.d*470+fm.f-box.top:box.height);
  const l=X(p.x), w=X(p.x+p.w)-l, h=end-top;
  return {k,l,w,h,top,len:h/k,p,run:Math.min(p.w/2,(narrow()?170:140)/2/k+6)};
}
/* no WebGL: his glass, the lava and the fire, baked by this shader into two stills */
function fallback(){
  const old=document.getElementById('glass'); if(old) old.remove();
  const d=document.createElement('div'); d.id='glass'; d.className='lamp-still'; d.setAttribute('aria-hidden','true'); SH.appendChild(d);
  const fit=()=>{const g=geo(); if(!g) return;
    Object.assign(d.style,{left:g.l+'px',top:g.top+'px',width:g.w+'px',height:g.h+'px'});
    d.style.setProperty('--hero',g.w*3.125+'px');d.style.setProperty('--rw',g.w*240/432+'px');d.style.setProperty('--rh',brickH(g.p)*2*g.k+'px');};
  fit(); new ResizeObserver(fit).observe(SH);
  [B,RT,FL].forEach(s=>s&&s.pauseAnimations&&s.pauseAnimations());
}
const LIB=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
const vec3 K0=vec3(.047,.031,.020),K1=vec3(.776,.361,.161),K2=vec3(.945,.353,.141),K3=vec3(.969,.576,.118);
float hs(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
/* domain-warped: slow heat rising, never a flame shape */
float fire(vec2 p,float t){vec2 q=p/95.;vec2 w=vec2(fbm(q+vec2(0.,t*.09)),fbm(q+vec2(5.2,1.3+t*.07)));return fbm(q+2.4*w+vec2(0.,t*.16));}
vec3 ramp(float h){vec3 c=mix(K0,K1,smoothstep(.04,.34,h));c=mix(c,K2,smoothstep(.34,.6,h));c=mix(c,K3,smoothstep(.6,.86,h));return mix(c,vec3(1.),smoothstep(.98,1.25,h)*.5);}
`;
const LAMP=LIB+`varying vec2 v;uniform sampler2D G,H;uniform float t,pw,len,hf,bh,rw,tf;
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
/* MVP v1 lava: column 18 wide, blobs r 6-15 pulsing x1.35, centres within 7 of the axis, 9-23 s up and back; goo = smooth union */
float cell(vec2 q,float c,float d){for(int i=0;i<9;i++){float f=float(i)+c*9.;
  float r0=hs(vec2(f,1.)),a=hs(vec2(f,2.)),b=hs(vec2(f,3.)),T=9.+14.*hs(vec2(f,4.)),S=5.+6.*hs(vec2(f,5.));
  float cy=(c+mix(a,b,.5-.5*cos(6.2832*t/T))*1.3-.15)*650.,r=(6.+9.*r0)*(1.175-.175*cos(6.2832*t/S));
  d=sm(d,length(q-vec2(-7.+14.*hs(vec2(f,6.)),cy))-r,10.);}return d;}
float lava(vec2 q){float c=floor(q.y/650.),d=abs(q.x)-9.;d=cell(q,c-1.,d);d=cell(q,c,d);return cell(q,c+1.,d);}
vec2 tile(vec2 q){return vec2(q.x,abs(mod(q.y,2.)-1.));}
void main(){float x=(v.x-.5)*pw,y=v.y*len;vec2 u=vec2(v.x,y/bh);
 float e=.006,h0=texture2D(H,tile(u)).r;vec2 n=vec2(texture2D(H,tile(u+vec2(e,0.))).r-h0,texture2D(H,tile(u+vec2(0.,e))).r-h0);
 vec3 g=texture2D(G,tile(u)).rgb;float lum=max(g.r,max(g.g,g.b));
 /* the pane: full width in the hero, the width of the gap below it, the neck at the flood; every edge soft */
 float hw=mix(pw*.5,rw,smoothstep(hf*.66,hf*1.04,y));hw=mix(hw,34.,smoothstep(len-420.,len-120.,y));
 float wob=fbm(vec2(y/150.,x>0.?3.:9.)+t*.015)-.5;
 float d=abs(x)/(hw*(1.+.34*wob));
 float a=1.-smoothstep(.26,1.,d);a=a*a*(3.-2.*a);
 /* refraction: the bricks bend the fire and the liquid's light */
 vec2 r=vec2(x,y)+n*90.;float f=fire(r,t);
 float lv=abs(x)<130.?lava(r):60.;
 float side=x>0.?78.:40.;
 float h=exp(-abs(r.x)/side)*(.2+1.25*f)+.62*exp(-max(lv,0.)/15.);
 h*=.62+.8*lum;
 vec3 lit=ramp(h)*min(1.,.5+1.05*lum);
 vec3 col=max(g*mix(vec3(1.),vec3(.97,.58,.3),smoothstep(.08,.4,h)),mix(g,lit,smoothstep(.1,.42,h)));   /* fire warms his bricks, never blacks them out */
 /* the tube: ember inside, liquid hottest at its core */
 float ax=abs(x),inn=1.-smoothstep(21.5,23.,ax);
 float l0=lava(vec2(x,y)),f0=fire(vec2(x,y*.7),t*1.4);
 col=mix(col,ramp(.03+.2*f0),inn*.96);
 col=mix(col,ramp(.46+.46*smoothstep(-1.,-10.,l0)+.16*(f0-.5)),1.-smoothstep(-.7,.7,l0));
 float ln=(1.-smoothstep(1.,1.6,abs(ax-22.5)))*.95,lg=(1.-smoothstep(.45,.95,abs(ax-15.)))*.4;
 col=mix(col,K0,max(ln,lg));
 float end=1.-smoothstep(len-170.,len-20.,y),top=smoothstep(0.,tf,y);
 gl_FragColor=vec4(col,max(a,max(inn,ln))*end*top);}`;
const FORGE=LIB+`varying vec2 v;uniform sampler2D M;uniform float t,k,oy,vw,vh,fy,fh,tail,ny;
void main(){float px=v.x*vw,py=oy+v.y*vh;           /* css px from the flare's top */
 vec2 p=vec2((px-vw*.5)/k,(py+fy)/k);
 float my=py/fh,m=my<1.?texture2D(M,vec2(v.x,my)).r:1.;
 
 m=smoothstep(.15,1.,m);
 float dn=py/fh,cx=length(vec2(p.x*.42,(py-ny)/k));   /* distance from the mouth of the neck */
 float core=exp(-cx/300.);
 float f=fire(p*vec2(.85,.36),t);                      /* stretched: heat rises, it does not swirl */
 float c=pow(1.-abs(2.*fbm(p*vec2(1.,.45)/120.+f*.7)-1.),8.);
 float h=mix(.37,.84,core)+.3*(f-.45)*(1.-.4*core)+.1*c*(1.-core);
 h-=.2*smoothstep(.62,1.,dn);                          /* it cools towards the halftone */
 h+=(hs(gl_FragCoord.xy)-.5)*.03;                      /* foundry grain */
 float field=smoothstep(fh*.98,fh*1.5,py);
 h=clamp(h,mix(.34,0.,smoothstep(.6,1.,field)),mix(1.1,.5,field));   /* the flood cools to his orange, never to soot */
 float top=smoothstep(ny-135.*k,ny+9.*k,py);
 float al=m*top*mix(1.,.55*smoothstep(.3,.62,f+.2*c),field)*(1.-smoothstep(tail-1000.,tail-200.,py));
 gl_FragColor=vec4(ramp(h),al);}`;
const VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0,1);}';
function ctx(cv){
  const gl=cv.getContext('webgl',{premultipliedAlpha:false,alpha:true,antialias:false,powerPreference:'low-power'}); if(!gl) return null;
  return gl;
}
function prog(gl,fs){
  const sh=(ty,s)=>{const x=gl.createShader(ty);gl.shaderSource(x,s);gl.compileShader(x);return x;};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS)) return null;
  gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  const c={};return n=>c[n]||(c[n]=gl.getUniformLocation(pr,n));
}
function texture(gl,U,name,i,src){
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.uniform1i(U(name),i);
}
const load=src=>new Promise((ok,no)=>{const im=new Image();im.onerror=no;im.onload=()=>ok(im);im.src=src;});
/* one clock for both canvases; each stops on its own when it leaves the screen or the tab hides */
function loop(draw,target){
  let seen=false,raf=0,last=0;
  const frame=ms=>{raf=0;if(!seen||document.hidden) return;if(ms-last>=FPS){last=ms;draw(ms);}raf=requestAnimationFrame(frame);};
  const wake=()=>{if(!raf&&seen&&!document.hidden) raf=requestAnimationFrame(frame);};
  const once=()=>{if(!raf) raf=requestAnimationFrame(()=>{raf=0;if(seen) draw(12000);});};
  new IntersectionObserver(e=>{seen=e[0].isIntersecting;still?once():wake();},{rootMargin:'120px'}).observe(target);
  if(still) addEventListener('scroll',once,{passive:true}); else document.addEventListener('visibilitychange',wake);
  return ()=>{seen=false;cancelAnimationFrame(raf);raf=0;};
}
function lamp(imgs){
  const cv=document.createElement('canvas'); cv.id='glass'; cv.setAttribute('aria-hidden','true');
  const gl=ctx(cv); if(!gl) return false;
  const U=prog(gl,LAMP); if(!U) return false;
  texture(gl,U,'G',0,imgs[0]);texture(gl,U,'H',1,imgs[1]);
  const place=()=>{const g=geo(); if(!g) return;
    const dpr=Math.min(devicePixelRatio||1,1.5,8192/g.h);
    Object.assign(cv.style,{left:g.l+'px',top:g.top+'px',width:g.w+'px',height:g.h+'px'});
    cv.width=Math.round(g.w*dpr);cv.height=Math.round(g.h*dpr);gl.viewport(0,0,cv.width,cv.height);
    gl.uniform1f(U('pw'),g.p.w);gl.uniform1f(U('len'),g.len);gl.uniform1f(U('hf'),g.p.h);gl.uniform1f(U('bh'),brickH(g.p));gl.uniform1f(U('rw'),g.run);
    gl.uniform1f(U('tf'),narrow()?60:1e-3);
    if(still) draw(12000,true);};
  /* only the band on screen is drawn: the lamp is taller than the fold */
  const draw=(ms,all)=>{gl.uniform1f(U('t'),ms/1000);
    if(all) gl.disable(gl.SCISSOR_TEST);
    else{const r=cv.getBoundingClientRect(),s=cv.height/r.height,a=Math.max(0,-r.top-120),z=Math.min(r.height,innerHeight-r.top+120);
      if(z<=a) return;
      gl.enable(gl.SCISSOR_TEST);gl.scissor(0,Math.floor(cv.height-z*s),cv.width,Math.ceil((z-a)*s));}
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);};
  SH.appendChild(cv);place();new ResizeObserver(place).observe(SH);
  const stop=loop(draw,cv);
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();cv.remove();fallback();});
  [B,RT,FL].forEach(s=>s&&s.pauseAnimations&&s.pauseAnimations());   /* the shader is the lava now */
  return true;
}
/* flood and field: a viewport-sized canvas stuck inside a layer behind the clouds, so the cost never grows with the page */
function forge(){
  if(!PF||!FL) return;
  const w=document.createElement('div'); w.className='forge'; w.setAttribute('aria-hidden','true');
  const cv=document.createElement('canvas'); w.appendChild(cv);
  const gl=ctx(cv); if(!gl) return;
  const U=prog(gl,FORGE); if(!U) return;
  PF.prepend(w);
  /* the flood's outline with a feathered inside edge: the fire melts into the SVG flood, never cuts against the white */
  const mask=()=>{const f=FL.parentNode.getBoundingClientRect(),m=FL.getScreenCTM(); if(!m) return;
    const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');
    const sx=1024/f.width,sy=512/f.height,d=new Path2D(FL.querySelector('path').getAttribute('d'));x.setTransform(m.a*sx,0,0,m.d*sy,(m.e-f.left)*sx,(m.f-f.top)*sy);
    x.fillStyle='#fff';x.fill(d);x.strokeStyle='#000';x.globalAlpha=.3;[34,24,15,7].forEach(w=>{x.lineWidth=w;x.stroke(d);});
    texture(gl,U,'M',0,c);};
  const place=()=>{const f=FL.parentNode,m=B.getScreenCTM(),fh=f.offsetHeight; if(!m) return;
    w.style.top=-fh+'px';
    const dpr=narrow()?.6:.75;cv.width=Math.round(innerWidth*dpr);cv.height=Math.round(cv.clientHeight*dpr);gl.viewport(0,0,cv.width,cv.height);
    mask();
    gl.uniform1f(U('k'),m.d);gl.uniform1f(U('fh'),fh);gl.uniform1f(U('tail'),w.offsetHeight);
    gl.uniform1f(U('fy'),f.getBoundingClientRect().top-m.f);
    const fm=FL.getScreenCTM();gl.uniform1f(U('ny'),fm.d*340+fm.f-f.getBoundingClientRect().top);   /* the neck, whatever the flare's crop */
    gl.uniform1f(U('vw'),innerWidth);gl.uniform1f(U('vh'),cv.clientHeight);
    if(still) draw(12000);};
  const draw=ms=>{gl.uniform1f(U('t'),ms/1000);gl.uniform1f(U('oy'),cv.getBoundingClientRect().top-w.getBoundingClientRect().top);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);};
  place();new ResizeObserver(place).observe(PF);
  const stop=loop(draw,w);
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();w.remove();});
}
Promise.all([load('img/glass.jpg'),load('img/height.jpg')]).then(i=>{if(!lamp(i)) fallback(); else forge();}).catch(fallback);
})();
