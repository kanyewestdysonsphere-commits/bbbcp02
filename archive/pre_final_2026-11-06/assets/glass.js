/* His glass block (Untitled-1.psd) in front of the lamp, the lamp's full height. WebGL refracts the lava through his bricks;
   no WebGL or reduced motion: his raster, screen-blended over the live SVG. Settings: LC_LOOK.glass in lc.js. */
(function(){
const L=window.LC_LOOK&&window.LC_LOOK.glass, B=document.getElementById('building');
if(!L||!L.on||!B) return;
const NS='http://www.w3.org/2000/svg', stage=B.parentNode;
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
if(matchMedia('(prefers-reduced-motion:reduce)').matches){raster();return;}
const cv=document.createElement('canvas'); cv.id='glass'; cv.style.mixBlendMode=L.blend;cv.style.opacity=L.opacity; cv.setAttribute('aria-hidden','true');
const gl=cv.getContext('webgl',{premultipliedAlpha:false,alpha:true});
if(!gl){raster();return;}
const VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0,1);}';
const FS=`precision mediump float;varying vec2 v;uniform sampler2D G,H;uniform float t,asp,rep,kr,pw;
float lava(vec2 q){float s=0.;for(int i=0;i<14;i++){float f=float(i);float y=fract(f*.137+t*(.008+.0025*f));float r=(.035+.012*sin(f*3.+t*.4))*kr;vec2 c=vec2(.5,y);vec2 d=(q-c)*vec2(asp,1.);s+=r*r/max(dot(d,d),1e-5);}
 float core=smoothstep(11.,10.,abs(q.x-.5)*pw);return max(step(1.,s),core);}
vec2 tile(vec2 q){return vec2(q.x,abs(mod(q.y*rep,2.)-1.));}
void main(){float e=.006;float h0=texture2D(H,tile(v)).r,hx=texture2D(H,tile(v+vec2(e,0))).r,hy=texture2D(H,tile(v+vec2(0,e/rep))).r;vec2 n=vec2(hx-h0,(hy-h0)/rep);
 float l=lava(v+n*.5);vec4 g=texture2D(G,tile(v));vec3 lc=mix(vec3(.776,.361,.161),vec3(.969,.576,.118),clamp(.5+n.x*9.,0.,1.));
 vec3 col=mix(g.rgb*.8,lc*(.65+g.r*.7),l*.9);float fe=smoothstep(0.,.46,v.x)*smoothstep(1.,.54,v.x);gl_FragColor=vec4(col,fe);}`;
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
  const box=stage.getBoundingClientRect(), m=B.getScreenCTM(), p=P(); if(!m) return;
  const X=x=>m.a*x+m.e-box.left, Y=y=>m.d*y+m.f-box.top;
  const l=X(p.x), t=Y(0), w=X(p.x+p.w)-l, h=Y(p.h)-t, dpr=Math.min(devicePixelRatio||1,1.5);
  Object.assign(cv.style,{left:l+'px',top:t+'px',width:w+'px',height:h+'px'});
  cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
  gl.viewport(0,0,cv.width,cv.height);
  gl.uniform1f(U('asp'),p.w/p.h);gl.uniform1f(U('rep'),p.h/brickH(p));gl.uniform1f(U('kr'),346/p.h);gl.uniform1f(U('pw'),p.w);
}
let seen=true, raf=0;
const ut=gl.getUniformLocation(pr,'t');
const frame=ms=>{gl.uniform1f(ut,ms/1000);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);raf=seen&&!document.hidden?requestAnimationFrame(frame):0;};
const wake=()=>{if(!raf&&seen&&!document.hidden) raf=requestAnimationFrame(frame);};
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);seen=false;raster();});
Promise.all([tex('G',0,'img/glass.jpg'),tex('H',1,'img/height.jpg')]).then(()=>{
  stage.insertBefore(cv,document.getElementById('over'));place();
  new ResizeObserver(place).observe(stage);
  new IntersectionObserver(e=>{seen=e[0].isIntersecting;wake();}).observe(stage);
  document.addEventListener('visibilitychange',wake);
  wake();
}).catch(raster);
})();
