'use strict';

// Edit this list to personalize the language collection.
const LANGUAGES = [
  ['English','I love you'],['Tamil','நான் உன்னை காதலிக்கிறேன்'],['Telugu','నేను నిన్ను ప్రేమిస్తున్నాను'],
  ['Hindi','मैं तुमसे प्यार करता हूँ'],['Malayalam','ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു'],['French','Je t’aime'],
  ['Spanish','Te amo'],['Portuguese','Eu te amo'],['Italian','Ti amo'],['German','Ich liebe dich'],
  ['Dutch','Ik hou van jou'],['Swedish','Jag älskar dig'],['Norwegian','Jeg elsker deg'],
  ['Danish','Jeg elsker dig'],['Finnish','Minä rakastan sinua'],['Icelandic','Ég elska þig'],
  ['Polish','Kocham cię'],['Czech','Miluji tě'],['Slovak','Ľúbim ťa'],['Hungarian','Szeretlek'],
  ['Romanian','Te iubesc'],['Bulgarian','Обичам те'],['Russian','Я тебя люблю'],
  ['Ukrainian','Я тебе кохаю'],['Belarusian','Я цябе кахаю'],['Serbian','Волим те'],
  ['Croatian','Volim te'],['Slovenian','Ljubim te'],['Macedonian','Те сакам'],
  ['Greek','Σ’ αγαπώ'],['Turkish','Seni seviyorum'],['Arabic','أحبك'],['Hebrew','אני אוהב אותך'],
  ['Persian','دوستت دارم'],['Urdu','میں تم سے محبت کرتا ہوں'],['Bengali','আমি তোমাকে ভালোবাসি'],
  ['Punjabi','ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ'],['Gujarati','હું તમને પ્રેમ કરું છું'],
  ['Marathi','मी तुझ्यावर प्रेम करतो'],['Kannada','ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ'],
  ['Odia','ମୁଁ ତୁମକୁ ଭଲ ପାଏ'],['Nepali','म तिमीलाई माया गर्छु'],
  ['Sinhala','මම ඔයාට ආදරෙයි'],['Mandarin','我爱你'],['Japanese','愛してる'],
  ['Korean','사랑해'],['Vietnamese','Anh yêu em'],['Thai','ฉันรักคุณ'],
  ['Lao','ຂ້ອຍຮັກເຈົ້າ'],['Khmer','ខ្ញុំស្រឡាញ់អ្នក'],['Burmese','မင်းကိုချစ်တယ်'],
  ['Indonesian','Aku cinta kamu'],['Malay','Saya cinta padamu'],['Filipino','Mahal kita'],
  ['Swahili','Nakupenda'],['Afrikaans','Ek is lief vir jou'],['Zulu','Ngiyakuthanda'],
  ['Xhosa','Ndiyakuthanda'],['Irish','Tá grá agam duit'],['Welsh','Rwy’n dy garu di'],
  ['Scottish Gaelic','Tha gaol agam ort'],['Catalan','T’estimo'],['Basque','Maite zaitut'],
  ['Esperanto','Mi amas vin'],['Latin','Te amo'],['Estonian','Ma armastan sind'],
  ['Latvian','Es tevi mīlu'],['Lithuanian','Aš tave myliu'],['Albanian','Të dua'],
  ['Georgian','მიყვარხარ'],['Armenian','Ես քեզ սիրում եմ'],['Kazakh','Мен сені жақсы көремін']
];

const TOTAL = 22000;
const canvas = document.querySelector('#flower');
const count = document.querySelector('#count');
const bar = document.querySelector('#bar');
document.querySelector('#languageCount').textContent = LANGUAGES.length;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gl = canvas.getContext('webgl', {alpha:true, antialias:true, preserveDrawingBuffer:true, premultipliedAlpha:false});
if(!gl){
  const e=document.querySelector('#error');e.style.display='block';
  e.textContent='This flower needs WebGL. Please open this file in a browser with hardware acceleration enabled.';
  throw new Error('WebGL unavailable');
}

// Deterministic randomness makes each bloom reproducible.
let seed = 341281;
function rand(){seed = (Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const mix=(a,b,t)=>a+(b-a)*t;
const TAU=2*Math.PI;
const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};

// Each particle stores a 3D location, color, atlas cell, font size,
// animation delay, and angle. No images of flowers are used.
let particles=[];
function add(x,y,z,c,delay,size,angle){
  particles.push({x,y,z,c,delay:clamp(delay,0,.995),size,angle,
    lang:particles.length%LANGUAGES.length});
}
function pink(t,u,ring){
  const shadow=.21+.43*t+.11*Math.pow(Math.abs(u),3)+.10*ring/5+.07*rand();
  return [clamp(shadow+.30,0,1),clamp(shadow*.48+.075,0,1),clamp(shadow*.73+.15,0,1)];
}

// Six overlapping rings form curved, individually sculpted rose petals.
// The outer ring is wide and open, while the center curls into a bud.
const rings=[
 {n:8,r:1.70,base:.74,tip:1.14,arch:.58,width:.69,phase:.12},
 {n:9,r:1.36,base:.82,tip:1.39,arch:.57,width:.56,phase:.43},
 {n:8,r:1.04,base:.89,tip:1.65,arch:.43,width:.47,phase:.18},
 {n:6,r:.76,base:.95,tip:1.85,arch:.30,width:.40,phase:.57},
 {n:5,r:.49,base:1.02,tip:1.99,arch:.19,width:.30,phase:.32},
 {n:4,r:.27,base:1.12,tip:1.89,arch:.13,width:.22,phase:.70}
];
const petalTotal=18700;
const weights=rings.map(r=>r.n*r.r);
let cumulative=0;
let made=0;
function petalPosition(p,theta,t,u){
  const width=p.width*Math.pow(Math.sin(Math.PI*t*.87),.68);
  const edge=u*u;
  const twist=.10*Math.sin(t*3+theta*2)+.11*t*t*u;
  const radial=.08+(p.r-.08)*t*(1+.075*Math.sin(theta*3+1.4)) - .20*p.r*edge*Math.pow(t,4);
  const lateral=u*width;
  const y=mix(p.base,p.tip,t)+p.arch*Math.sin(Math.PI*t)
    +.11*edge*Math.sin(Math.PI*t*.85)+.04*Math.cos(u*9+theta*3)*Math.pow(t,5)
    +.036*Math.sin(t*11+theta*6)+.135*Math.sin(theta*2+1.1)*Math.pow(t,2);
  const a=theta+twist;
  return [Math.cos(a)*radial-Math.sin(a)*lateral,y,Math.sin(a)*radial+Math.cos(a)*lateral];
}
for(let ri=0;ri<rings.length;ri++){
  const p=rings[ri];
  cumulative+=weights[ri];
  const target=Math.round(petalTotal*cumulative/weights.reduce((a,b)=>a+b,0));
  const ringCount=target-made;
  for(let j=0;j<p.n;j++){
    const n=Math.floor(ringCount/p.n)+(j<ringCount%p.n?1:0);
    const theta=TAU*(j+p.phase)/p.n;
    const rows=Math.ceil(Math.sqrt(n*1.3));
    const cols=Math.ceil(n/rows);
    for(let k=0;k<n;k++){
      const t=clamp((Math.floor(k/cols)+.23+rand()*.54)/rows,.008,.997);
      const u=clamp(((k%cols)+.23+rand()*.54)/cols*2-1,-.995,.995);
      const v=petalPosition(p,theta,t,u);
      const delay=.28+.54*(1-ri/5)*.72+.115*t+.065*rand();
      add(...v,pink(t,u,ri),delay,.039+rand()*.018, .26*u+.18*Math.sin(theta+t*2));
    }
  }
  made=target;
}

// Stem — a subtly curved green cylinder.
for(let i=0;i<1450;i++){
  const t=i/1449, a=i*2.39996323, rad=.045+.018*(1-t);
  const y=mix(-1.66,.87,t);
  add(.12*Math.sin((t-.18)*Math.PI*1.1)+Math.cos(a)*rad,y,
      .11*Math.cos(t*3)+Math.sin(a)*rad,
      [.19+rand()*.13,.42+rand()*.25,.37+rand()*.13],
      .035+.25*t,.034+rand()*.009,.8*Math.sin(a));
}

// Two pointed leaves, curved in 3D with a central vein.
function leaf(i,n,side,baseY,length){
  const rows=Math.ceil(Math.sqrt(n*1.9)),cols=Math.ceil(n/rows);
  for(let k=0;k<n;k++){
    const t=(Math.floor(k/cols)+.15+rand()*.7)/rows;
    const u=((k%cols)+.15+rand()*.7)/cols*2-1;
    const w=.28*Math.pow(Math.sin(Math.PI*t),.82);
    const x=.09+side*length*t;
    const y=baseY+.68*t+.15*Math.sin(Math.PI*t)+u*w*.83;
    const z=.14+u*w*.66-.28*t+.11*(1-Math.abs(u))*Math.sin(Math.PI*t);
    const vein=Math.max(0,1-Math.abs(u)*5);
    add(x,y,z,[.12+.11*rand()+.08*vein,.33+.22*rand()+.12*vein,.30+.16*rand()+.05*vein],
        .15+.19*t,.037+rand()*.012,side*.35);
  }
}
leaf(0,950,-1,-.72,1.04);
leaf(1,900,1,-.35,.93);
if(particles.length!==TOTAL)throw new Error('Particle count mismatch: '+particles.length);

// Sort by reveal time, so count always equals the number of visible phrases.
particles.sort((a,b)=>a.delay-b.delay);

// Build a reusable texture atlas. Every instance uses one of the actual phrases.
// Browser font fallback is used for scripts other than Latin.
const atlas=document.createElement('canvas');
const tileW=256,tileH=64,cols=8,rows=Math.ceil(LANGUAGES.length/cols);
atlas.width=tileW*cols;atlas.height=tileH*rows;
const ac=atlas.getContext('2d');
ac.textAlign='center';ac.textBaseline='middle';ac.fillStyle='white';
LANGUAGES.forEach(([lang,phrase],i)=>{
  const x=(i%cols)*tileW, y=Math.floor(i/cols)*tileH;
  ac.font='600 34px "Noto Sans", "Noto Sans Tamil", "Segoe UI", Arial, sans-serif';
  const m=ac.measureText(phrase).width;
  if(m>tileW-12)ac.font='600 '+Math.max(12,34*(tileW-12)/m)+'px "Noto Sans", "Segoe UI", Arial, sans-serif';
  ac.fillText(phrase,x+tileW/2,y+tileH/2);
});
const texture=gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D,texture);
gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);

// GPU shaders draw 22,000 independent phrase sprites in a single draw call.
const vertex=`
attribute vec3 aPosition;
attribute vec3 aColor;
attribute vec4 aInfo; // delay, width, angle, language
uniform vec2 uResolution;
uniform float uYaw,uPitch,uScale,uProgress,uDpr,uCenterY,uTime;
varying vec3 vColor;
varying vec2 vCell;
varying float vAngle,vOpacity;
void main(){
  float growth=smoothstep(aInfo.x,min(aInfo.x+0.12,1.0),uProgress);
  vec3 p=aPosition;
  p.xz*=mix(.08,1.0,growth);
  p.y=mix(-.75,p.y,growth);
  p.x+=sin(uTime*.65+p.y*1.5)*.025*(p.y+1.7);
  float cy=cos(uYaw),sy=sin(uYaw),cp=cos(uPitch),sp=sin(uPitch);
  vec3 q=vec3(cy*p.x+sy*p.z,p.y,-sy*p.x+cy*p.z);
  vec3 r=vec3(q.x,cp*q.y-sp*q.z,sp*q.y+cp*q.z);
  float perspective=5.4/(5.4-r.z);
  vec2 screen=vec2(r.x,r.y)*uScale*perspective;
  screen.y+=uCenterY;
  gl_Position=vec4(screen/uResolution*2.,-r.z/5.0,1.);
  // Keep phrases legible in deep zoom while small at the normal scale.
  gl_PointSize=clamp(aInfo.y*uScale*perspective*2.15,2.0*uDpr,100.0*uDpr);
  vColor=aColor*(.77+.22*clamp((r.z+1.75)/3.5,0.,1.));
  vCell=vec2(mod(aInfo.w,${cols}.0),floor(aInfo.w/${cols}.0));
  vAngle=aInfo.z+.11*sin(uYaw+aPosition.x*1.6);
  vOpacity=growth;
}`;
const fragment=`
precision mediump float;
uniform sampler2D uAtlas;
varying vec3 vColor;
varying vec2 vCell;
varying float vAngle,vOpacity;
void main(){
  vec2 p=gl_PointCoord-.5;
  float c=cos(vAngle),s=sin(vAngle);
  p=mat2(c,-s,s,c)*p;
  vec2 uv=vec2(p.x+.5,p.y*4.0+.5);
  if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)discard;
  vec2 atlasUV=(vCell+uv)/vec2(${cols}.0,${rows}.0);
  float a=texture2D(uAtlas,atlasUV).a*vOpacity;
  if(a<.15)discard;
  gl_FragColor=vec4(vColor,min(1.,a*1.25));
}`;
function shader(type,source){
  const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
  return s;
}
const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
gl.useProgram(program);
const data=new Float32Array(TOTAL*10);
particles.forEach((p,i)=>data.set([p.x,p.y,p.z,...p.c,p.delay,p.size,p.angle,p.lang],i*10));
const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
function attribute(name,size,offset){const a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,40,offset*4);}
attribute('aPosition',3,0);attribute('aColor',3,3);attribute('aInfo',4,6);
const U={};for(const n of ['uResolution','uYaw','uPitch','uScale','uProgress','uDpr','uCenterY','uTime','uAtlas'])U[n]=gl.getUniformLocation(program,n);
gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(U.uAtlas,0);
gl.clearColor(0,0,0,0);
gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);

let yaw=.3,pitch=.64,zoom=1,progress=reduceMotion?1:0,paused=reduceMotion,elapsed=0,previous=0,lastLang=-1,visible=0,dpr=1;
let dragging=false,lastX=0,lastY=0,pointers=new Map(),lastPinch=0;
function resize(){
  dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);
  gl.viewport(0,0,canvas.width,canvas.height);
}
window.addEventListener('resize',resize);resize();
function draw(time){
  let dt=previous?Math.min((time-previous)/1000,.06):0;previous=time;
  if(!paused){elapsed+=dt;progress=Math.min(1,progress+dt/8.2);if(!dragging)yaw+=dt*.19;}
  let wanted=progress>=1?TOTAL:0;
  if(progress<1){let lo=0,hi=TOTAL;while(lo<hi){let mid=(lo+hi)>>1;if(particles[mid].delay<progress)lo=mid+1;else hi=mid;}wanted=lo;}
  if(wanted!==visible){visible=wanted;count.textContent=visible.toLocaleString('en-US');}
  if(progress>=1&&visible===TOTAL)count.textContent=TOTAL.toLocaleString('en-US');
  bar.style.width=(progress*100).toFixed(2)+'%';
  const idx=Math.floor(elapsed/2.3)%LANGUAGES.length;
  if(idx!==lastLang){lastLang=idx;document.querySelector('#phrase').textContent=LANGUAGES[idx][1];document.querySelector('#language').textContent=LANGUAGES[idx][0];}
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform2f(U.uResolution,canvas.width,canvas.height);
  gl.uniform1f(U.uYaw,yaw);gl.uniform1f(U.uPitch,pitch);
  gl.uniform1f(U.uProgress,progress);gl.uniform1f(U.uDpr,dpr);
  const scale=Math.min(canvas.width/4.3,canvas.height/(innerWidth<650?5.65:5.8))*zoom;
  gl.uniform1f(U.uScale,scale);
  gl.uniform1f(U.uCenterY,canvas.height*.02);
  gl.uniform1f(U.uTime,elapsed);
  if(visible)gl.drawArrays(gl.POINTS,0,visible);
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

canvas.addEventListener('pointerdown',e=>{
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  canvas.setPointerCapture(e.pointerId);dragging=true;lastX=e.clientX;lastY=e.clientY;
  if(pointers.size===2){const a=[...pointers.values()];lastPinch=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);}
});
canvas.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2){const a=[...pointers.values()];const distance=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(lastPinch>0)zoom=clamp(zoom*distance/lastPinch,.65,4.0);lastPinch=distance;return;}
  yaw+=(e.clientX-lastX)*.008;pitch=clamp(pitch+(e.clientY-lastY)*.006,-.8,1.1);lastX=e.clientX;lastY=e.clientY;
});
function endPointer(e){pointers.delete(e.pointerId);dragging=pointers.size>0;lastPinch=0;if(dragging){const a=[...pointers.values()][0];lastX=a.x;lastY=a.y;}}
canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0013),.65,4.0);},{passive:false});
canvas.addEventListener('keydown',e=>{
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key)){
    e.preventDefault();
    if(e.key==='ArrowLeft')yaw-=.15;if(e.key==='ArrowRight')yaw+=.15;
    if(e.key==='ArrowUp')pitch=clamp(pitch-.1,-.8,1.1);if(e.key==='ArrowDown')pitch=clamp(pitch+.1,-.8,1.1);
    if(e.key==='+'||e.key==='=')zoom=clamp(zoom*1.1,.65,4.0);if(e.key==='-')zoom=clamp(zoom/1.1,.65,4.0);
  }
});
const pauseBtn=document.querySelector('#pause');
function setPause(v){paused=v;pauseBtn.textContent=v?'Play':'Pause';pauseBtn.setAttribute('aria-pressed',String(v));}
setPause(paused);
pauseBtn.addEventListener('click',()=>setPause(!paused));
document.querySelector('#replay').addEventListener('click',()=>{progress=0;elapsed=0;yaw=.3;pitch=.64;zoom=1;setPause(false);});
const zoomBtn=document.querySelector('#zoom');
zoomBtn.addEventListener('click',()=>{zoom=zoom<1.5?2.2:1;zoomBtn.textContent=zoom<1.5?'Zoom in':'Reset zoom';});
document.querySelector('#save').addEventListener('click',()=>{
  // Composite the transparent GPU drawing over the same dark backdrop.
  const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;
  const c=out.getContext('2d'),w=out.width,h=out.height;
  const bg=c.createRadialGradient(w*.5,h*.43,0,w*.5,h*.43,Math.max(w,h)*.7);
  bg.addColorStop(0,'#342036');bg.addColorStop(1,'#110b15');c.fillStyle=bg;c.fillRect(0,0,w,h);c.drawImage(canvas,0,0);
  c.textAlign='center';c.fillStyle='#f8e9ee';c.font=Math.round(30*dpr)+'px Georgia';c.fillText('Love in bloom.',w/2,h-dpr*55);
  c.fillStyle='#d99bb7';c.font=Math.round(14*dpr)+'px Georgia';c.fillText(visible.toLocaleString('en-US')+' words of love',w/2,h-dpr*30);
  out.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='love-in-bloom.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'image/png');
});
