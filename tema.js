/* Interruttore chiaro / scuro: una luna che scorre davanti al sole (WebGL 2).
   Versione ridotta di «Bouton éclipse», senza cielo stellato.
   Si disegna solo mentre si muove: da fermo non consuma nulla. */
(()=>{
'use strict';
const root=document.documentElement,box=document.getElementById('tema'),btn=box.querySelector('button'),cv=box.querySelector('canvas');
const calm=matchMedia('(prefers-reduced-motion: reduce)'),sysDark=matchMedia('(prefers-color-scheme: dark)');
const saved=()=>{try{const s=localStorage.getItem('ualg-tema');return s==='dark'||s==='light'?s:null}catch(e){return null}};
const isDark=()=>root.dataset.theme==='dark';

/* ---------- tema della pagina ---------- */
let page=isDark(),animT=0;
function applyPage(d){if(d===page)return;page=d;
  if(!calm.matches){root.classList.add('tema-anim');clearTimeout(animT);animT=setTimeout(()=>root.classList.remove('tema-anim'),900)}
  root.dataset.theme=d?'dark':'light'}
function choose(g){st.goal=g;btn.setAttribute('aria-checked',String(!!g));
  try{localStorage.setItem('ualg-tema',g?'dark':'light')}catch(e){}
  if(!gl||calm.matches){applyPage(!!g);settle()}else wake()}

/* ---------- geometria: unità del disegno originale, y verso il basso ---------- */
const SX=694.6,SY=379,MX0=351.4,TR=343.2,RS=126.9,RM=134,PR=152.5,CX=522.9,ROLL=TR/RM;
const N=520,EXT=820;                       /* scintille; metà lato della tela */
let gl=null;
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const ramp=(s,x)=>{let i=1;while(i<s.length-1&&x>s[i][0])i++;const a=s[i-1],b=s[i],k=cl((x-a[0])/(b[0]-a[0]));
  return Array.isArray(a[1])?a[1].map((v,j)=>v+(b[1][j]-v)*k):a[1]+(b[1]-a[1])*k};
let sd=7;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};
const C=a=>a.map(([k,h])=>[k,hex(h)]);
const LEFT=C([[0,'#e2e2e2'],[.2,'#c5c7d0'],[.35,'#a9aec2'],[.5,'#7f88a4'],[.65,'#4b546f'],[.78,'#292e3f'],[.9,'#15171e'],[1,'#20232d']]);
const RIGHT=C([[0,'#f8f1ea'],[.2,'#e5dfd9'],[.35,'#d8cdcd'],[.5,'#c7b3b3'],[.65,'#b1897f'],[.78,'#875f4f'],[.9,'#513a2d'],[1,'#22252e']]);
const RIGHT2=C([[0,'#f8f1ea'],[.16,'#ebddd3'],[.28,'#d9d2d4'],[.39,'#c9bec4'],[.48,'#b9acb4'],[.54,'#ad9a9f'],[.62,'#9d8488'],[.69,'#8d6c6c'],[.765,'#75564d'],[.87,'#634631'],[.92,'#4a3326'],[.98,'#201919'],[1,'#22252e']]);
const SUNC=C([[0,'#fffef3'],[.39,'#fff8cf'],[.54,'#fbecb0'],[.69,'#fae28a'],[.765,'#f9cf75'],[.88,'#dfa85f'],[.92,'#c5854a'],[1,'#a5562c']]);
const SUNE=C([[0,'#fbf09c'],[.39,'#f8e595'],[.54,'#f3d980'],[.69,'#efc661'],[.765,'#eeb455'],[.88,'#d2954c'],[.92,'#b8753c'],[1,'#974b25']]);
const DARK=[[0,0],[.33,.03],[.425,.1],[.51,.2],[.59,.35],[.69,.43],[.74,.5],[.81,.58],[.87,.65],[.91,.72],[.947,.78],[.965,.9],[.985,1],[1,1]];

/* ---------- crateri (solo quelli visibili a questa misura) e mari ---------- */
const A=[[588,312,29],[550,331,13],[285,425,19],[360,445,13],[343,581,20],[420,640,31],[350,656,17],[652,418,13],[645,603,11],[165,433,11]];
const B=[[572,462,15],[481,552,14],[372,683,11],[405,675,10],[478,690,18],[695,590,24],[487,216,13],[635,207,24]];
const TA=[[.3,-.62,.3,1],[-.12,-.33,.3,.8],[.27,.12,.22,1],[.16,.36,.26,1],[.2,.72,.36,1],[-.55,-.62,.2,.7],[-.62,.45,.25,.5]];
const TB=[[-.12,.02,.42,.9],[.5,-.05,.36,1],[.35,.6,.3,.6],[-.5,-.35,.25,.5]],TM=[[-.37,-.17,.34,1.1],[.45,.55,.36,1],[-.1,-.72,.24,.8],[-.62,.4,.2,.8]];
const obj=(x,y,a)=>{const z=Math.sqrt(Math.max(0,1-x*x-y*y));return[x*Math.cos(a)-z*Math.sin(a),y,x*Math.sin(a)+z*Math.cos(a)]};
const cr=[],mr=[];
A.forEach(([x,y,r])=>cr.push(...obj((x-439)/297,(y-415)/297,0),r/297));
B.forEach(([x,y,r])=>cr.push(...obj((x-505)/335,(y-466)/335,ROLL),r/335));
[[TA,0],[TB,ROLL],[TM,.51*ROLL]].forEach(([L,a])=>L.forEach(([x,y,r,k])=>mr.push([...obj(x,y,a),r,k])));
const NC=cr.length/4,NM=mr.length;

/* ---------- shader ---------- */
const H=`#version 300 es
precision highp float;
uniform vec2 uRes;uniform vec3 uView;uniform float uD,uP,uT;uniform vec2 uM;
const vec2 S=vec2(${SX},${SY}.);const float RS=${RS},RM=${RM}.;
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
`;
const VQ=H+`in vec2 a;out vec2 q;void main(){gl_Position=vec4(a,0,1);q=(vec2(a.x,-a.y)*.5+.5)*uRes/uView.z+uView.xy;}`;
const NOISE=`
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
/* incavo del pulsante e sole; fuori dal pulsante resta trasparente, tranne l'alone della corona */
const FS=H+NOISE+`in vec2 q;out vec4 o;
uniform vec3 uL,uR,uC,uE;uniform float uCor,uIn;
void main(){
  vec2 c=q-vec2(${CX},S.y);float bx=max(abs(c.x)-${(TR/2).toFixed(1)},0.)*sign(c.x);
  vec2 g=vec2(bx,c.y);float gl=length(g);float sd=gl-${PR};vec2 gn=g/max(gl,.001);
  float aa=.75/uView.z;float in_=ss(aa,-aa,sd);
  vec3 cor=vec3(0);
  if(uCor>.001){
    vec2 mv=q-uM;float rd=max(length(mv)-RM,0.);float an=atan(mv.y,mv.x);
    vec3 pa=vec3(cos(an),sin(an),0.);
    float ray=.55+.9*pow(fbm(pa*2.3+vec3(0,0,uT*.05)),1.5)+.5*pow(ns(pa*13.+vec3(3.,1.,uT*.12)),3.);
    float k=uCor;
    float w=exp(-rd/5.)*.50*min(k*1.7,1.)+exp(-rd/14.)*.56*k+exp(-rd/36.)*.34*ray*k*k+exp(-rd/95.)*.05*ray*k;
    cor=clamp(w*vec3(.95,.925,.89),0.,1.)*ss(${EXT}.,400.,length(mv));
  }
  vec3 col=vec3(0);
  if(in_>0.){
  vec2 v=q-S;float D=length(v);vec2 dir=v/max(D,.001);
  vec2 m=uM-S;float ml=length(m);vec2 mh=ml>.5?m/ml:vec2(-1,0);
  float hh=abs(dir.x*m.y-dir.y*m.x),s=dot(dir,m);
  float w=ss(RM*1.45,RM*.35,hh)*ss(0.,60.,s)*ss(s-60.,s+190.,D);
  float near=ss(.4,.86,uP)*ss(.04,.3,uD);
  float vis=mix(1.-.95*w,ss(-1.1,1.,dot(dir,-mh)),near);
  float f=min(exp(-(D-300.)/330.),mix(1.,1.42,max(uIn*ss(.1,.6,uD),.4*ss(.2,.6,uD))))*vis;
  col=mix(uL,uR,f);
  float day=1.-uD;
  col+=(vec3(.04,.052,.045)*exp(-max(D-RS,0.)/75.)+vec3(0.,.012,.006)*exp(-max(D-RS-60.,0.)/160.))*day*vis;
  float up=dot(gn,normalize(vec2(-.62,-.78))),dep=-sd;
  float wall=ss(-2.,6.,dep)*ss(32.,8.,dep),wallB=ss(26.,10.,dep);
  float dark=ss(.84,1.,uD),lee=ss(-.25,.85,up);
  col*=mix(1.,.86,dark);
  col*=1.-wall*lee*mix(mix(vec3(.33,.33,.34),vec3(.13,.17,.30),ss(420.,170.,D)),vec3(.28),ss(0.,.5,uD));
  col*=1.-.05*ss(70.,0.,dep)*lee;
  float lum=max(-up,0.);
  col+=wallB*ss(.1,.9,lum)*mix(uR,uL,.3)*mix(.07,.16,ss(.1,.6,uD))*(1.-.55*dark);
  float face=max(dot(gn,dir),0.)*ss(330.,130.,D);
  col+=wallB*face*uC*uR*.17*(.25+.75*ss(0.,.5,uD)+2.2*uIn*ss(.45,.75,uD))*(1.-ss(.97,1.,uD))*vis;
  /* bordo: a questa misura serve un filo che stacchi il pulsante dalla pagina */
  col=mix(col,mix(vec3(.66,.64,.60),vec3(.36,.34,.31),ss(.3,.9,uD)),ss(9.,0.,dep)*.75);
  float md=length(q-uM-vec2(1.,5.))-RM;
  col*=1.-mix(.2,.34,ss(.0,.4,uD))*exp(-max(md,0.)/15.)*(1.-.8*dark);
  col*=1.-.10*exp(-max(length(q-uM-vec2(6.,12.))-RM,0.)/36.)*(1.-dark);
  float r=D/RS,sa=ss(aa,-aa,D-RS);
  vec3 sun=mix(uC,uE,pow(min(r,1.),5.5)*.92);
  sun*=1.-.05*ss(.975,1.,r);
  col=mix(col,sun,sa);
  col=1.-(1.-col)*(1.-cor);
  }
  o=vec4(clamp(col,0.,1.)*in_+cor*.8*(1.-in_),in_);
}`;
const FM=H+NOISE+`in vec2 q;out vec4 o;
uniform vec3 uL,uR,uC;uniform float uEs,uFl,uCor;uniform vec4 uCr[${NC}];uniform vec4 uMr[${NM}];uniform float uMk[${NM}];
void main(){
  vec2 v=(q-uM)/RM;float r=length(v);float aa=.9/(uView.z*RM);
  float a=ss(1.+aa,1.-aa,r);vec3 col=vec3(0);
  if(a>0.){
    vec2 vv=r>.999?v/r*.999:v;
    vec3 n=vec3(vv,sqrt(1.-dot(vv,vv)));
    float an=uP*${ROLL.toFixed(4)},ca=cos(an),sa=sin(an);
    vec3 b=vec3(n.x*ca-n.z*sa,n.y,n.x*sa+n.z*ca);
    vec3 wob=vec3(fbm(b*2.6),fbm(b*2.6+11.),fbm(b*2.6+23.))-.47;
    float mare=0.;for(int i=0;i<${NM};i++){float t=length(b+wob*.55-uMr[i].xyz)/uMr[i].w;mare=max(mare,uMk[i]*ss(1.55,.35,t));}
    float alb=.90-.25*min(mare,1.)-.24*(fbm(b*3.2+4.)-.45);
    vec3 bn=b;float ao=0.;
    for(int i=0;i<${NC};i++){
      vec3 e=b-uCr[i].xyz;float t=length(e)/uCr[i].w;
      if(t<1.7){vec3 tg=normalize(e-b*dot(e,b)+1e-5);
        float sl=ss(.15,.75,t)*ss(1.02,.8,t)*.62-ss(.98,1.12,t)*ss(1.65,1.15,t)*.2;
        bn-=tg*sl*.75;ao+=ss(1.,.3,t)*.05;}
    }
    bn=normalize(bn);
    vec3 N=vec3(bn.x*ca+bn.z*sa,bn.y,-bn.x*sa+bn.z*ca);
    alb-=ao;
    float am=dot(N,normalize(vec3(-.28,-.72,.62)));
    float amb=.69+.31*am;amb*=mix(.72,1.,ss(0.,.45,n.z));
    float dim=mix(1.,.74,ss(.12,.45,uD))*(1.-.92*ss(.70,.985,uD));
    vec3 base=mix(uL,vec3(dot(uL,vec3(.33))),.15);
    col=base*alb*amb*dim*1.06;
    vec2 ts=S-uM;float dist=max(length(ts),1.);
    float k=.36*pow(${TR}/max(dist,40.),2.2);
    vec3 l=normalize(vec3(ts/dist,-k));
    float dl=dot(N,l);
    float lit=ss(-.12,.85,dl)*ss(4.,60.,dist);
    float str=mix(1.,.92,ss(0.,.6,uD))*(1.-.75*ss(.86,1.,uD));
    col+=lit*uC*(alb*1.05-.10)*str*mix(.42,1.25,ss(0.,.8,dl))*mix(.72,1.15,ss(.1,.6,uD));
    float es=clamp(dot(N,normalize(vec3(-.55,-.5,.68))),0.,1.);
    col+=uEs*vec3(.36,.38,.43)*(alb*1.25-.12)*pow(es,1.15);
    col+=uCor*.16*pow(clamp(r,0.,1.),26.)*vec3(.95,.93,.9);
    col=min(col,1.);
  }
  vec2 td=S-uM;vec2 th=length(td)>.5?normalize(td):vec2(1,0);
  vec2 fp=q-(uM+th*(RM-2.));float fd=length(fp);
  vec3 fx=uFl*(vec3(1.,.97,.9)*exp(-fd*fd/160.)*1.3+vec3(1.,.86,.66)*exp(-fd/22.)*.75+vec3(1.,.72,.52)*exp(-fd/75.)*.24);
  o=vec4(col*a+fx,a);
}`;
/* scintille: posizione calcolata; la scia unisce la posizione di 65 ms prima */
const VP=H+`in vec2 a;in vec4 i0;in vec4 i1;out vec2 e;out vec4 k;
uniform vec4 uO,uI;uniform float uW;
vec2 outp(float t,out float r){
  float th1=i0.x,fr=sqrt((i0.y-150.)/830.);
  float lobe=.5+.5*cos(3.*th1-2.75+.45*sin(th1*2.+1.));lobe=lobe*lobe*(3.-2.*lobe);
  float tt=max(t-(1.-lobe)*.12-i0.z*.09,0.);
  float x=min(tt/2.75,1.);
  float te=2.75*(1.-pow(1.-x,1.7))/1.7;
  float R=215.*(1.-exp(-tt/.085))+250.*te+60.*te*te;
  r=108.+R*fr*mix(mix(.70,1.,lobe),1.,ss(.10,.55,x));
  float th=th1+5.2*(x-pow(x,2.7)/2.7);
  return S+r*vec2(cos(th),-sin(th));
}
vec2 inp(float u,out float r){
  float th1=i0.x+2.4,r1=i0.y*.78*(.90+.10*cos(3.*i0.x-1.2));
  float x=clamp(u*(1.02+.22*i0.z)-.03*i0.w,0.,1.);
  float E=pow(x,2.15);r=mix(r1,96.,E);
  float th=th1+x*2.1+x*x*x*.5;
  return S+r*vec2(cos(th),-sin(th));
}
vec3 rp(float x,vec3 a,vec3 b,vec3 c,vec3 d,vec3 e,vec3 f){x=clamp(x,0.,1.)*5.;
  return x<1.?mix(a,b,x):x<2.?mix(b,c,x-1.):x<3.?mix(c,d,x-2.):x<4.?mix(d,e,x-3.):mix(e,f,x-4.);}
void main(){
  bool inn=i1.w>.5;float r,r0;vec2 h,t;vec3 col;float al;
  float jt=i1.x-.5;
  if(!inn){
    h=outp(uO.x,r);t=outp(max(uO.x-.062,0.),r0);
    float x=uO.x/2.75;
    col=rp(x*1.22+jt*mix(.2,.62,ss(.2,.4,x)),vec3(1.,.90,.60),vec3(1.,.74,.42),vec3(.96,.52,.42),vec3(.92,.47,.56),vec3(.55,.50,.96),vec3(.78,.79,.88));
    al=ss(100.,132.,r)*mix(1.05,.95,ss(.1,.5,x));
    float life=.66+.36*i1.y;al*=1.-ss(life-.3,life,x);
    al*=uO.y;
  }else{
    h=inp(uI.x,r);t=inp(uI.y,r0);
    float x=uI.x;float nr=ss(560.,130.,r);
    vec3 dk=rp(x*1.55+jt*.38+nr*.42*ss(.1,.5,x),vec3(.78,.78,.90),vec3(.50,.45,1.),vec3(.66,.46,.98),vec3(1.,.50,.52),vec3(1.,.66,.40),vec3(1.,.84,.45));
    vec3 lt=rp(nr*.62+x*.32-.10+jt*.42,vec3(.66,.28,.66),vec3(.86,.22,.38),vec3(.90,.27,.28),vec3(.93,.42,.16),vec3(.95,.56,.20),vec3(.97,.74,.32));
    col=mix(dk,lt,ss(.50,.26,uD));
    al=ss(100.,134.,r)*ss(.0,.12,x-.03*i1.y)*uI.z*mix(.8,.92,ss(.5,.3,uD));
    if(i1.z>mix(.8,.5,ss(.5,.25,uD)))al=0.;al*=1.15;
  }
  al*=ss(${EXT-20}.,${EXT-300}.,r);
  vec2 d=h-t;float L=length(d);vec2 u=L>.01?d/L:vec2(1,0);vec2 nn=vec2(-u.y,u.x);
  float W=(1.5+1.1*i1.y)*uW;
  float len=max(L,W);
  vec2 q=h+u*(W-(1.-a.x)*(len+2.*W))+nn*a.y*W;
  e=vec2(a.x,a.y);
  k=vec4(col,al*(.55+.75*i1.z));
  vec2 s=(q-uView.xy)*uView.z/uRes*2.-1.;gl_Position=vec4(s.x,-s.y,0,1);
}`;
const FP=H+`in vec2 e;in vec4 k;out vec4 o;
void main(){float w=mix(.12,1.,pow(e.x,.8));float a=ss(w,w*.35,abs(e.y))*pow(e.x,1.25)*ss(1.,.955,e.x);
  a*=k.a;float solid=ss(.75,.3,uD);
  a=min(a,1.6);float aa=min(a,1.);o=vec4(k.rgb*mix(a,aa,solid),aa*mix(.25,1.,solid));}`;

const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);
  if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));gl.attachShader(p,x)}
  gl.bindAttribLocation(p,0,'a');gl.bindAttribLocation(p,1,'i0');gl.bindAttribLocation(p,2,'i1');gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const k=gl.getActiveUniform(p,i).name.replace('[0]','');u[k]=gl.getUniformLocation(p,k)}return{p,u}};
const vao=(quad,inst)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(quad),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  if(inst){gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(inst),gl.STATIC_DRAW);
    for(const i of[1,2]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,(i-1)*16);gl.vertexAttribDivisor(i,1)}}return v};
let P1,P2,P3,V1,V3o,V3i;
function init(){
  P1=prog(VQ,FS);P2=prog(VQ,FM);P3=prog(VP,FP);
  V1=vao([-1,-1,1,-1,-1,1,1,1]);sd=7;
  const K=[0,-1,1,-1,0,1,1,1],mk=f=>{const a=[];for(let i=0;i<N;i++){const r=Math.sqrt(rnd()*(980*980-150*150)+150*150);a.push(rnd()*6.28319,r,rnd(),rnd(),rnd(),rnd(),rnd(),f)}return a};
  V3o=vao(K,mk(0));V3i=vao(K,mk(1));
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0)}

/* ---------- stato ---------- */
const zero=()=>({p:0,v:0,y:0,dy:0,goal:0,drag:null,d:0,dh:0,es:0,cor:0,tot:-1,out:-1,outA:1,inn:-1,innA:0,hist:[],t:0,fl:0});
const st=zero();
function step(dt){
  st.t+=dt;
  const free=st.drag==null,to=free?st.goal:st.drag,om=free?(st.goal?10.8:9.6):34;
  const n=Math.max(1,Math.ceil(dt/.004)),h=dt/n;
  for(let i=0;i<n;i++){st.v+=((to-st.p)*om*om-2*om*st.v)*h;st.p+=st.v*h}
  if(free&&Math.abs(to-st.p)<1e-4&&Math.abs(st.v)<1e-3){st.p=to;st.v=0}
  st.p=cl(st.p,-.012,1.012);
  st.y+=((free?0:st.dy)-st.y)*(1-Math.exp(-dt*14));
  const p=cl(st.p);
  /* il buio arriva con l'eclissi e se ne va più lentamente */
  const F=ramp(DARK,p);
  if(F>=st.d)st.d+=(F-st.d)*(1-Math.exp(-dt*60));
  else{const op=sm(1,.7,p),rate=(free&&st.goal===0?.98:.20*op)*Math.min(1,.4+st.d*3);st.d=Math.max(F,st.d-rate*dt)}
  if(F>=1&&st.d>.995)st.d=1;
  if(st.d<.002&&F<.002)st.d=0;
  if(st.d>=.99)st.dh=1;else st.dh=Math.min(st.dh,st.d);
  if(p>.972&&st.d>.93)st.tot=st.tot<0?0:st.tot+dt;else if(p<.93)st.tot=-1;
  const pre=.30*sm(.87,.965,p)*(st.dh<.5?1:0);
  const corT=st.tot<0?pre:.55+.45*Math.exp(-Math.max(st.tot-.55,0)/.95)*sm(-.05,.12,st.tot);
  st.cor+=(corT-st.cor)*(1-Math.exp(-dt*(st.tot<0?11:18)));
  const c2=st.tot<0?0:sm(.3,1.7,st.tot);st.es+=(c2-st.es)*(1-Math.exp(-dt*(c2<st.es?12:9)));
  st.fl=sm(.86,.945,p)*(1-sm(.966,.99,p))*(st.dh<.5?1:0);
  if(st.out<0&&st.dh<.5&&((free&&st.goal===1&&p>.53)||p>.93)){st.out=0;st.outA=1}
  if(st.out>=0){st.out+=dt;if(st.goal===0&&free||p<.8&&st.dh>=.5)st.outA=Math.max(0,st.outA-dt*3.5);if(st.out>3||st.outA<=0)st.out=-1}
  if(st.inn<0&&st.dh>.6&&p<.86){st.inn=0;st.innA=1;st.hist=[]}
  if(st.inn>=0){
    if(free&&st.goal===1)st.innA=Math.max(0,st.innA-dt*2.6);else st.innA=Math.min(1,st.innA+dt*4);
    st.inn+=dt*(free&&st.goal===0?.60*(.75+.25*sm(0,.3,st.inn)):.30*sm(.93,.76,p)+.02);
    st.hist.push([st.t,st.inn]);while(st.hist.length>2&&st.t-st.hist[1][0]>.062)st.hist.shift();
    if(st.inn>1.12||st.innA<=0)st.inn=-1}
}
const still=()=>st.drag==null&&st.p===st.goal&&st.d===st.goal&&st.out<0&&st.inn<0&&(st.goal?st.tot>5.5:st.cor<.002&&st.es<.002);
/* porta subito il disegno allo stato finale, senza animazione */
function settle(){const g=st.goal;Object.assign(st,zero(),{goal:g,p:g});for(let i=0;i<450;i++)step(1/60);if(gl)draw()}

let W=0,view=[0,0,1],kx=1;
function size(){
  kx=btn.offsetHeight/(2*PR);if(!kx)return;                /* pixel CSS per unità */
  const css=2*EXT*kx,r=cl(devicePixelRatio||1,2,3);
  cv.style.width=cv.style.height=css+'px';W=cv.width=cv.height=Math.round(css*r);
  const z=W/(2*EXT);view=[CX-EXT,SY-EXT,z]}
function draw(){
  if(!gl||gl.isContextLost()||!W)return;
  gl.viewport(0,0,W,W);gl.clear(gl.COLOR_BUFFER_BIT);
  const p=cl(st.p,-.02,1.02),mx=MX0+TR*p,my=SY+st.y;
  const L=ramp(LEFT,st.d),R=ramp(st.dh>.02?RIGHT2:RIGHT,st.d),Cc=ramp(SUNC,st.dh),E=ramp(SUNE,st.dh);
  const base=({p:pr,u})=>{gl.useProgram(pr);gl.uniform2f(u.uRes,W,W);gl.uniform3f(u.uView,...view);
    const f=(k,v)=>u[k]&&gl.uniform1f(u[k],v),f3=(k,v)=>u[k]&&gl.uniform3f(u[k],...v);
    f('uD',st.d);f('uP',p);f('uT',st.t);if(u.uM)gl.uniform2f(u.uM,mx,my);
    f3('uL',L);f3('uR',R);f3('uC',Cc);f3('uE',E);f('uCor',st.cor);f('uFl',st.fl);f('uIn',st.dh>.02?1:0);return u};
  base(P1);gl.bindVertexArray(V1);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  if(!calm.matches&&(st.out>=0||st.inn>=0)){const u=base(P3);
    gl.uniform1f(u.uW,.42/kx);
    gl.uniform4f(u.uO,Math.max(st.out,0),st.outA,0,0);gl.uniform4f(u.uI,Math.max(st.inn,0),st.hist.length?st.hist[0][1]:0,st.innA,0);
    if(st.out>=0){gl.bindVertexArray(V3o);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,N)}
    if(st.inn>=0){gl.bindVertexArray(V3i);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,N)}}
  const u=base(P2);gl.uniform1f(u.uEs,st.es);gl.uniform4fv(u.uCr,cr);gl.uniform4fv(u.uMr,mr.flatMap(m=>m.slice(0,4)));gl.uniform1fv(u.uMk,mr.map(m=>m[4]));
  gl.bindVertexArray(V1);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}

let raf=0,last=0;
function wake(){if(!raf&&gl){last=0;raf=requestAnimationFrame(loop)}}
function loop(t){
  const dt=Math.min((t-(last||t-16))/1000,.05);last=t;step(dt);son(dt);
  /* la pagina si scurisce a metà eclissi, e si schiarisce mentre il sole riappare */
  if(st.d>.5&&!page)applyPage(true);else if(st.d<.45&&page&&st.p<.9)applyPage(false);
  draw();
  if(still()){raf=0;sonOff();applyPage(!!st.goal)}else raf=requestAnimationFrame(loop)}

/* ---------- suono, tutto sintetizzato: rotolio, rintocco dell'eclissi, scintille, scatto finale ---------- */
const snd={c:null,p:0,v:0,inn:-1,tot:-1,seat:1,acc:0,off:0};
function sonOn(){
  if(calm.matches||!gl)return;clearTimeout(snd.off);
  if(!raf){snd.p=st.p;snd.v=0;snd.tot=st.tot;snd.inn=st.inn}
  if(snd.c){if(snd.c.state!=='running')snd.c.resume().catch(()=>{});return}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  try{
    const c=new AC();if(c.state==='suspended')c.resume().catch(()=>{});
    const m=c.createGain();m.gain.value=.5;                 /* volume generale */
    const soft=c.createBiquadFilter();soft.type='lowpass';soft.frequency.value=1500;soft.Q.value=.3;   /* smorza gli acuti: suono più soffuso */
    const lim=c.createDynamicsCompressor();lim.threshold.value=-10;lim.ratio.value=8;m.connect(soft);soft.connect(lim);lim.connect(c.destination);
    const L=c.sampleRate*3,b=c.createBuffer(1,L,c.sampleRate),d=b.getChannelData(0);for(let i=0,l=0;i<L;i++){l=.72*l+.28*(Math.random()*2-1);d[i]=l*1.6}
    const s=c.createBufferSource();s.buffer=b;s.loop=true;
    const r=c.createGain();r.gain.value=0;r.connect(m);
    const f=[[62,.9,1.5],[118,2.4,1.1],[238,4,.85],[560,3.4,.55],[1300,2.6,.38]].map(([f,q,a])=>{const x=c.createBiquadFilter(),k=c.createGain();x.type='bandpass';x.frequency.value=f;x.Q.value=q;k.gain.value=a;s.connect(x);x.connect(k);k.connect(r);return[x,f]});
    s.start();Object.assign(snd,{c,m,b,r,f})}catch(e){}}
function note(f,a,at,de,t=snd.c.currentTime){const c=snd.c,o=c.createOscillator(),k=c.createGain();o.frequency.value=f;k.gain.setValueAtTime(0,t);k.gain.linearRampToValueAtTime(a,t+at);k.gain.exponentialRampToValueAtTime(1e-4,t+at+de);o.connect(k);k.connect(snd.m);o.start(t);o.stop(t+at+de+.02)}
function clack(a){const c=snd.c,t=c.currentTime,s=c.createBufferSource(),k=c.createGain(),h=c.createBiquadFilter();s.buffer=snd.b;h.type='bandpass';h.frequency.value=1500;h.Q.value=.5;k.gain.setValueAtTime(a*.9,t);k.gain.exponentialRampToValueAtTime(1e-4,t+.022);s.connect(h);h.connect(k);k.connect(snd.m);s.start(t,Math.random()*2);s.stop(t+.04);
  note(141,a*.55,.002,.20);note(296,a*.20,.002,.09);note(745,a*.12,.001,.05)}
function son(dt){
  if(!snd.c)return;const t=snd.c.currentTime;
  const v=Math.abs(st.p-snd.p)/Math.max(dt,.001);snd.p=st.p;snd.v+=(v-snd.v)*(1-Math.exp(-dt*22));
  const n=cl(snd.v/3.2);snd.r.gain.setTargetAtTime(Math.pow(n,.7)*.55,t,.02);for(const[x,f]of snd.f)x.frequency.setTargetAtTime(f*(1+.42*n),t,.03);
  if(st.tot>=0&&snd.tot<0)[[104,.30,4.2],[156,.20,3],[208,.13,2.3],[312,.045,1.3],[466,.018,.9]].forEach(([f,a,d])=>note(f,a,.14,d));
  if(st.inn>=0&&snd.inn<0)[[208,.09,.75],[312,.06,.75],[416,.045,.6],[832,.014,.4]].forEach(([f,a,d])=>note(f,a,.09,d));
  snd.tot=st.tot;snd.inn=st.inn;
  let R=0,F=0,a=0;
  if(st.out>=0&&st.outA>.5){const x=st.out;if(x>.1&&x<2.3){R=85*sm(.08,.2,x)*(1-.45*sm(1,2.3,x));F=4900*Math.exp(-.33*x);a=.030*(1-.45*sm(.6,2.3,x))}}
  else if(st.inn>.3&&st.innA>.5&&st.inn<1.04){R=90*sm(.28,.55,st.inn);F=2350*Math.exp(.95*(st.inn-.3));a=.012+.020*sm(.4,1,st.inn)}
  snd.acc=Math.min(snd.acc+R*dt,6);while(snd.acc>=1){snd.acc--;const f=F*Math.pow(2,(Math.random()-.5)*.95),g=a*(.4+.6*Math.random()),tt=t+Math.random()*.016;note(f,g,.002,.035+.05*Math.random(),tt);if(Math.random()<.6)note(f*2.63,g*.28,.001,.025,tt)}
  const far=Math.abs(st.p-st.goal);
  if(far>.03)snd.seat=0;else if(!snd.seat&&far<.0022&&st.drag==null){snd.seat=1;clack(.3)}}
/* a disegno fermo si spegne anche l'audio */
function sonOff(){if(!snd.c)return;snd.r.gain.setTargetAtTime(0,snd.c.currentTime,.02);clearTimeout(snd.off);snd.off=setTimeout(()=>snd.c.suspend().catch(()=>{}),1200)}
document.addEventListener('visibilitychange',()=>{if(snd.c)document.hidden?snd.c.suspend().catch(()=>{}):raf&&snd.c.resume().catch(()=>{})});

/* ---------- tocco, mouse, tastiera ---------- */
let g=null;
btn.addEventListener('pointerdown',e=>{e.stopPropagation();if(e.button)return;try{btn.setPointerCapture(e.pointerId)}catch(_){}
  sonOn();g={x:e.clientX,y:e.clientY,p:cl(st.p),mv:0,lx:e.clientX,lt:e.timeStamp,v:0}});
btn.addEventListener('pointermove',e=>{if(!g||!gl||calm.matches)return;const k=TR*kx,dx=e.clientX-g.x,dy=e.clientY-g.y;
  g.mv=Math.max(g.mv,Math.hypot(dx,dy));const q=Math.max(e.timeStamp-g.lt,1);g.v=g.v*.6+.4*(e.clientX-g.lx)/q/k*1000;g.lx=e.clientX;g.lt=e.timeStamp;
  if(g.mv>5){st.drag=cl(g.p+dx/k);st.dy=cl(dy*.06,-7,7);wake()}});
const end=e=>{if(!g)return;const q=g;g=null;st.drag=null;
  if(q.mv<=5){if(e.type==='pointerup')choose(st.goal?0:1)}else choose(cl(st.p)+cl(q.v,-4,4)*.12>.5?1:0)};
btn.addEventListener('pointerup',e=>{sonOn();end(e)});btn.addEventListener('pointercancel',end);
btn.addEventListener('click',e=>{e.stopPropagation();if(e.detail===0){sonOn();choose(st.goal?0:1)}});

/* ---------- avvio ---------- */
st.goal=page?1:0;btn.setAttribute('aria-checked',String(page));
/* finché non si sceglie, il sito segue l'impostazione del telefono o del computer */
sysDark.addEventListener('change',()=>{if(saved())return;page=sysDark.matches;root.dataset.theme=page?'dark':'light';st.goal=page?1:0;btn.setAttribute('aria-checked',String(page));settle()});
function start(){
  gl=cv.getContext('webgl2',{antialias:false,alpha:true,premultipliedAlpha:true});if(!gl)return;
  try{init()}catch(e){gl=null;return}
  size();settle();box.classList.add('gl');
  let k=btn.offsetHeight;
  addEventListener('resize',()=>{if(btn.offsetHeight!==k||W!==Math.round(2*EXT*kx*cl(devicePixelRatio||1,2,3))){k=btn.offsetHeight;size();draw()}});
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);raf=0;box.classList.remove('gl');applyPage(!!st.goal)});
  cv.addEventListener('webglcontextrestored',()=>{init();settle();box.classList.add('gl')})}
setTimeout(start,60);
})();
