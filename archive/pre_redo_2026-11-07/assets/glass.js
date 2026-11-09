/* His glass block (Untitled-1.psd) in front of the lamp, the lamp's full height. WebGL refracts the lava through his bricks;
   no WebGL or reduced motion: his raster, screen-blended over the live SVG. Settings: LC_LOOK.glass in lc.js. */
(function(){
const L=window.LC_LOOK&&window.LC_LOOK.glass, B=document.getElementById('building');
if(!L||!L.on||!B) return;
const NS='http://www.w3.org/2000/svg', stage=B.parentNode, SH=document.getElementById('shaft'), FL=document.getElementById('flare');
const P=()=>window.LC_PANE();
const brickH=p=>p.w*1037/864;   /* his crop's ratio: bricks are never stretched */
function raster(){
  const old=document.getElementById('glass'); if(old) old.remove();
  const p=P(), d=document.createElementNS(NS,'defs');
  d.innerHTML=`<pattern id="gpat" patternUnits="userSpaceOnUse" x="${p.x}" y="0" width="${p.w}" height="${brickH(p)}"><image href="img/glass.webp" width="${p.w}" height="${brickH(p)}" preserveAspectRatio="none"/></pattern>`;
  B.appendChild(d);
  const r=document.createElementNS(NS,'rect');
  for(const[k,v]of[['x',p.x],['y',0],['width',p.w],['height',p.h],['fill','url(#gpat)'],['mask','url(#lfade)']]) r.setAttribute(k,v);
  r.style.mixBlendMode=L.blend;r.style.opacity=L.opacity;
  B.appendChild(r);
}
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cv=document.createElement('canvas'); cv.id='glass'; cv.style.mixBlendMode=L.blend;cv.style.opacity=L.opacity; cv.setAttribute('aria-hidden','true');
const gl=cv.getContext('webgl',{premultipliedAlpha:false,alpha:true});
if(!gl){raster();return;}
const VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0,1);}';
/* the lamp burns its whole length: the orange half of his glass and the lava fuse into one ember ramp, hero to flare */
const FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform sampler2D G,H;uniform float t,asp,rep,kr,pw,ph,hf,nb,tf;
float lava(vec2 q){float s=0.;for(int i=0;i<64;i++){float f=float(i);if(f>=nb)break;float y=fract(f*.618+t*(.008+.0025*mod(f,14.))*hf);float r=(.035+.012*sin(f*3.+t*.4))*kr;vec2 d=(q-vec2(.5,y))*vec2(asp,1.);s+=r*r/max(dot(d,d),1e-7);}return s;}
vec2 tile(vec2 q){return vec2(q.x,abs(mod(q.y*rep,2.)-1.));}
void main(){float e=.006;float h0=texture2D(H,tile(v)).r,hx=texture2D(H,tile(v+vec2(e,0))).r,hy=texture2D(H,tile(v+vec2(0,e/rep))).r;vec2 n=vec2(hx-h0,(hy-h0)/rep);
 float s=lava(v+n*.16),px=(v.x-.5)*pw,py=v.y*ph;vec4 g=texture2D(G,tile(v));
 float l=max(step(1.,s),smoothstep(11.,10.,abs(px+n.x*pw*.16)));
 vec3 lc=mix(vec3(.776,.361,.161),vec3(.969,.576,.118),clamp(.5+n.x*9.,0.,1.));
 vec3 col=mix(g.rgb*.8,lc*(.65+g.r*.7),l*.9);
 float hero=1.-smoothstep(hf*.84,hf,v.y);
 float fe=smoothstep(0.,.46,v.x)*smoothstep(1.,.54,v.x)*hero;
 float fl=.5+.27*sin(py*.021+t*.7+px*.05)+.23*sin(py*.047-t*1.1+px*.11);
 float w=(px>0.?mix(66.,118.,hero):mix(44.,40.,hero))*(.72+.56*fl);
 float heat=clamp(1.-abs(px+n.x*pw*.2)/w,0.,1.);
 heat=max(heat*(.72+.5*g.r),smoothstep(.5,2.2,s)*.92);
 vec3 em=mix(vec3(.047,.031,.02),vec3(.776,.361,.161),smoothstep(.03,.26,heat));
 em=mix(em,vec3(.945,.353,.141),smoothstep(.26,.5,heat));
 em=mix(em,vec3(.969,.576,.118),smoothstep(.5,.72,heat));
 em=mix(em,vec3(1.,.8,.5),smoothstep(.72,.95,heat));
 float top=smoothstep(0.,tf,v.y);fe*=top;
 float ea=smoothstep(0.,.2,heat)*(1.-smoothstep(.95,1.,v.y))*top;
 gl_FragColor=vec4(mix(col,em,ea),max(fe,ea));}`;
const sh=(ty,s)=>{const x=gl.createShader(ty);gl.shaderSource(x,s);gl.compileShader(x);return x;};
const pr=gl.createProgram();
gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){raster();return;}
gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
const a=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
const tex=(u,i,src)=>new Promise((ok,no)=>{const im=new Image();im.onerror=no;im.onload=()=>{
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.uniform1i(gl.getUniformLocation(pr,u),i);ok();};im.src=src;});
const U=n=>gl.getUniformLocation(pr,n);
function place(){
  const box=SH.getBoundingClientRect(), m=B.getScreenCTM(), p=P(); if(!m) return;
  const X=x=>m.a*x+m.e-box.left, Y=y=>m.d*y+m.f-box.top;
  const fm=FL&&FL.getScreenCTM(), end=fm?fm.d*350+fm.f-box.top:box.height;
  const l=X(p.x), t=Y(0), w=X(p.x+p.w)-l, h=end-t, ph=h/m.d;
  const dpr=Math.min(devicePixelRatio||1,1.5,gl.getParameter(gl.MAX_VIEWPORT_DIMS)[1]/h,8192/h);
  Object.assign(cv.style,{left:l+'px',top:t+'px',width:w+'px',height:h+'px'});
  cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
  gl.viewport(0,0,cv.width,cv.height);
  gl.uniform1f(U('asp'),p.w/ph);gl.uniform1f(U('rep'),ph/brickH(p));gl.uniform1f(U('kr'),346/ph);gl.uniform1f(U('pw'),p.w);
  gl.uniform1f(U('tf'),matchMedia('(max-width:1080px)').matches?60/h:1e-5);gl.uniform1f(U('ph'),ph);gl.uniform1f(U('hf'),p.h/ph);gl.uniform1f(U('nb'),Math.min(64,Math.ceil(ph/64)));
  if(still) draw(12000,true);
}
const ut=gl.getUniformLocation(pr,'t');
/* only the band on screen is drawn: the lamp is taller than the page fold */
function draw(ms,all){
  gl.uniform1f(ut,ms/1000);
  if(all) gl.disable(gl.SCISSOR_TEST);
  else{const r=cv.getBoundingClientRect(),s=cv.height/r.height,a=Math.max(0,-r.top-240),z=Math.min(r.height,innerHeight-r.top+240);
    if(z<=a) return;
    gl.enable(gl.SCISSOR_TEST);gl.scissor(0,Math.floor(cv.height-z*s),cv.width,Math.ceil((z-a)*s));}
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}
let seen=true, raf=0;
const frame=ms=>{draw(ms);raf=seen&&!document.hidden?requestAnimationFrame(frame):0;};
const wake=()=>{if(!still&&!raf&&seen&&!document.hidden) raf=requestAnimationFrame(frame);};
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);seen=false;raster();});
Promise.all([tex('G',0,'img/glass.jpg'),tex('H',1,'img/height.jpg')]).then(()=>{
  SH.appendChild(cv);place();
  new ResizeObserver(place).observe(SH);
  new IntersectionObserver(e=>{seen=e[0].isIntersecting;wake();}).observe(cv);
  document.addEventListener('visibilitychange',wake);
  wake();
}).catch(raster);
})();
