// Motore WebGL2: voxel istanziati (4 byte), solo 3 facce per cubo, scarto fuori campo, ombre a due livelli,
// occlusione ambientale, bagliore, esposizione da cinepresa. Coordinate relative alla camera.
import { sub, add, mul, dot, cross, norm, mm, viewRot, persp, ortho, PAL, PAL_COLORI, PAL_MAT } from './base.js';

const LUCI = 12;
const VS = `
layout(location=0)in vec3 c;layout(location=1)in uint d;
uniform mat4 vp;uniform mat3 R;uniform vec3 off,occhio,orig;uniform float v,ortogonale,focale;
out vec3 W,cq,loc;flat out vec3 sg,asX,asY,asZ;flat out uint pal;flat out float tono,px;
void main(){
 vec3 mn=vec3(float(d&63u),float((d>>6)&63u),float((d>>12)&63u))*v;
 vec3 centro=mn+.5*v;
 sg=ortogonale>.5?mix(vec3(-1),vec3(1),step(0.,occhio)):mix(vec3(-1),vec3(1),step(centro,occhio));
 vec3 p=mix(1.-c,c,step(0.,sg));
 W=R*(mn+p*v*1.004)+off;cq=c;loc=orig+mn+p*v;pal=(d>>18)&63u;tono=.7+float(d>>24)/255.*.6;
 asX=R[0]*sg.x;asY=R[1]*sg.y;asZ=R[2]*sg.z;
 gl_Position=vp*vec4(W,1);
 px=v*focale/max(gl_Position.w,1.);
}`;
const FS = `
in vec3 loc;uniform float dett;
in vec3 W,cq;flat in vec3 sg,asX,asY,asZ;flat in uint pal;flat in float tono,px;
uniform vec4 pc[64],pm[64];uniform vec3 sole,riempi;uniform mat4 lvp0,lvp1;uniform sampler2DShadow om0,om1;uniform float v;
uniform vec4 lp[${LUCI}],lc[${LUCI}];uniform int nl;uniform float soleK,muroK,muroS,cil,esente;uniform vec4 muro;uniform vec3 cilO,cilA,cilX;
float caso(vec2 p){p=fract(p*vec2(.3183,.3678)+.17);p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x*43.7);}
float raggioNave(float y){return y<105.?4.5:4.5*pow(clamp(1.-pow((y-105.)/15.2,2.),0.,1.),.72);}
out vec4 o;
float ombra(sampler2DShadow m,vec3 q,float tx){float s=0.;for(int i=-2;i<=1;i++)for(int j=-2;j<=1;j++)s+=texture(m,vec3(q.xy+(vec2(i,j)+.5)*tx,q.z));return s/16.;}
vec3 ambiente(vec3 r){
 vec3 c=mix(vec3(.010,.013,.022),vec3(.040,.052,.085),smoothstep(-.5,.8,r.y));
 c+=vec3(.10,.115,.15)*exp(-pow(dot(r,normalize(vec3(.15,.9,.4)))*3.2-.9,2.));
 c+=vec3(2.2,1.5,.85)*pow(max(dot(r,sole),0.),14.);
 c+=vec3(.20,.30,.52)*pow(max(dot(r,riempi),0.),5.);
 // fasce di cielo strette: danno all'inox le strisce di riflesso
 c+=vec3(.55,.62,.78)*exp(-pow((dot(r,normalize(vec3(.25,.55,.8)))-.35)*11.,2.))+vec3(.62,.38,.20)*exp(-pow((r.y+.42)*10.,2.))*.5;
 return c;}
void main(){
 vec3 N;vec2 e;
 if(cq.x>=cq.y&&cq.x>=cq.z){N=asX;e=cq.yz;}else if(cq.y>=cq.z){N=asY;e=cq.xz;}else{N=asZ;e=cq.xy;}
 // MOTIVAZIONE: i cubi hanno solo facce piane e l'acciaio risultava bianco opaco; sulla fusoliera la normale segue il cilindro e compaiono i riflessi del metallo.
 float fuso=0.;if(cil>.5){vec3 q=W-cilO;float yy=dot(q,cilA);vec3 rv=q-cilA*yy;float rr=length(rv);
  if(yy>0.&&yy<121.&&abs(rr-raggioNave(yy))<max(v*1.8,.25)){float pend=(raggioNave(yy+.15)-raggioNave(yy-.15))/.3;N=normalize(mix(N,normalize(rv/max(rr,.01)-cilA*pend),v<.1?.992:.93));fuso=1.;
   if(pc[pal].a==0.&&pm[pal].x>.9){float fy=fract(yy/1.83),n=floor(yy/1.83);vec3 lat=normalize(cross(cilA,rv));float an=atan(dot(rv,cross(cilA,vec3(.13,.31,.94))),dot(rv,vec3(.13,.31,.94)));
    float g1=sin(an*7.+n*2.4+sin(yy*1.9)*1.3),g2=sin(an*17.-yy*2.7+n*5.1);
    N=normalize(N+cilA*(cos(fy*3.14159)*-.020+g2*.006)+lat*(g1*.013+g2*.005));}}}
 vec4 col=pc[pal],mat=pm[pal];vec3 base=col.rgb*tono;
 // le fasce luminose grandi diventano vetrate con montanti
 if(col.a>0.){if(dett>0.){float aa=max(fwidth(loc.y),.001),p=dett*.16,f=abs(fract(loc.y/p)-.5)*p,l=abs(fract((loc.x+loc.z)/(p*1.7))-.5)*p*1.7,lontano=smoothstep(p*.12,p*.4,aa);
   float vetro=(1.-smoothstep(p*.36-aa,p*.36+aa,f))*(1.-smoothstep(p*.72-aa,p*.72+aa,l));base*=mix(.2+vetro*(.65+.5*caso(vec2(floor(loc.y/p),floor((loc.x+loc.z)/(p*1.7))))),.8,lontano);
   vec2 g=vec2(loc.z+loc.x,loc.y)/(dett*vec2(1.6,1.15)),e=(.5-abs(fract(g)-.5))*dett*vec2(1.6,1.15),w=fwidth(loc.zy)+.001;
   base*=1.-.45*(1.-smoothstep(.0,1.,min(e.x/(dett*.09+w.x),e.y/(dett*.09+w.y))));base*=.82+.36*caso(floor(g*.5)+31.);}
  o=vec4(base*col.a,0);return;}
 // MOTIVAZIONE: fughe larghe 4 cm non si possono costruire pulite con cubi da 5 cm; sullo scudo della fusoliera il reticolo esagonale si disegna per pixel.
 float scudo=0.;if(fuso>.5&&pal==${PAL.piastrellaFine}u){scudo=1.;vec3 q=W-cilO;float yy=dot(q,cilA);vec3 rv=q-cilA*yy;
  vec2 p=vec2(atan(dot(rv,cilX),dot(rv,cross(cilX,cilA)))*4.5,yy);float L=.36,h=L*.866025,r0=floor(p.y/h+.5),d1=9.,d2=9.;vec2 id=vec2(0);
  for(int i=-1;i<=1;i++){float r=r0+float(i),sf=mod(r,2.)*.5,c=floor(p.x/L-sf+.5);vec2 dv=p-vec2((c+sf)*L,r*h);float d=dot(dv,dv);if(d<d1){d2=d1;d1=d;id=vec2(c,r);}else if(d<d2)d2=d;}
  float bordo=(d2-d1)/(2.*L),aa=max(fwidth(p.y)*.8,.002),pieno=smoothstep(.016-aa,.016+aa,bordo),labbro=smoothstep(.016,.034,bordo)*(1.-smoothstep(.034,.062,bordo));
  float a=caso(id),b=caso(id+37.),lontano=smoothstep(.03,.12,aa);
  float t=.68+a*.7+(b>.985?.6:0.)+(caso(floor(id*.13))-.5)*.35;
  base=pc[pal].rgb*mix(mix(.16,t*(1.+labbro*.55*(1.-lontano)),pieno),t*.9,lontano);
  N=normalize(N+(cilA*(caso(id+5.)-.5)+normalize(cross(cilA,rv))*(caso(id+11.)-.5))*.09*pieno*(1.-lontano));
  mat.y=mix(.9,.34+b*.28,pieno);}
 // MOTIVAZIONE: le forme delle navi vengono da blocchi grandi; giunti, lastre e finestre per pixel danno scala senza moltiplicare i cubi.
 vec3 luciNave=vec3(0);
 if(dett>0.&&mat.x>.1&&mat.x<.9){
  vec2 u;float lato=1.;if(cq.x>=cq.y&&cq.x>=cq.z)u=loc.zy;else if(cq.y>=cq.z){u=loc.xz;lato=0.;}else u=loc.xy;
  vec2 fw=fwidth(loc.xy)+fwidth(loc.zz);float aa=max(max(fw.x,fw.y)*.6,.001);
  base*=.74;
  vec2 L=vec2(dett*2.3,dett*.82);float riga=floor(u.y/L.y);vec2 q=vec2(u.x+caso(vec2(riga,3.7))*L.x,u.y);vec2 id=floor(q/L),d=(.5-abs(fract(q/L)-.5))*L;
  float vicino=1.-smoothstep(dett*.12,dett*.5,aa),filo=1.-smoothstep(dett*.022-aa,dett*.022+aa,min(d.x,d.y));
  base*=1.+(caso(id)-.5)*.26*(1.-smoothstep(dett*.3,dett*.9,aa));base*=1.-.5*filo*vicino;
  vec2 L2=L/vec2(4.,2.),i2=floor(q/L2),d2=(.5-abs(fract(q/L2)-.5))*L2;float v2=1.-smoothstep(dett*.05,dett*.18,aa);
  if(caso(id+9.)>.45){base*=1.+(caso(i2)-.5)*.14*v2;base*=1.-.28*(1.-smoothstep(dett*.01-aa,dett*.01+aa,min(d2.x,d2.y)))*v2;}
  if(lato>.5){vec2 cella=vec2(dett*.26,dett*.41),w=u/cella,iw=floor(w),m=vec2(dett*.075,dett*.055),dw=abs(fract(w)-.5)*cella;
   float gruppo=step(.68,caso(floor(u/vec2(dett*3.1,dett*1.23))+21.))*step(.45,caso(floor(u/vec2(dett*9.,dett*.41))+4.));
   float netta=(1.-smoothstep(m.x-aa,m.x+aa,dw.x))*(1.-smoothstep(m.y-aa,m.y+aa,dw.y))*step(.42,caso(iw));
   float media=4.*m.x*m.y/(cella.x*cella.y)*.58,luce=mix(netta,media,smoothstep(m.y*.8,m.y*2.2,aa))*gruppo*step(.001,caso(iw+2.));
   luciNave=mix(vec3(2.3,1.25,.45),vec3(.9,1.35,2.1),step(.86,caso(floor(u/vec2(dett*3.1,dett*1.23))+8.)))*luce*(.65+.7*caso(iw+13.));}}
 // spigolo appena segnato: sparisce quando il cubo scende sotto pochi pixel
 float dd=min(min(e.x,1.-e.x),min(e.y,1.-e.y));
 float spigolo=1.-.17*smoothstep(1.6,6.,px)*(1.-smoothstep(0.,.16,dd));
 vec3 V=normalize(-W);
 vec4 q0=lvp0*vec4(W+N*v*.75+sole*v*.35,1),q1=lvp1*vec4(W+N*v*1.2+sole*v*.6,1);
 vec3 a=q0.xyz*.5+.5,b=q1.xyz*.5+.5;float s=1.;
 if(all(greaterThan(a.xy,vec2(.01)))&&all(lessThan(a.xy,vec2(.99))))s=ombra(om0,vec3(a.xy,a.z-.00025),1.1/4096.);
 else if(all(greaterThan(b.xy,vec2(0)))&&all(lessThan(b.xy,vec2(1))))s=ombra(om1,vec3(b.xy,b.z-.0004),1./2048.);
 // lo scudo è ceramica nera opaca: pochi riflessi, altrimenti la luce radente lo rende grigio
 float nero=pal==${PAL.piastrella}u||pal==${PAL.piastrellaFine}u?1.:0.;
 float ndl=max(dot(N,sole),0.),metal=mat.x,ruv=clamp(mat.y+(1.-tono)*2.2,.1,1.);
 // fronte d'ombra che avanza: la stazza di qualcosa fuori campo che copre il sole
 float coperto=muroK*(1.-esente)*(1.-smoothstep(-muroS,muroS,dot(W,muro.xyz)-muro.w));s*=1.-coperto;
 vec3 H=normalize(V+sole);float al=ruv*ruv,al2=al*al,nh=max(dot(N,H),0.),den=nh*nh*(al2-1.)+1.;
 float D=al2/(3.14159*den*den);vec3 F0=mix(vec3(.04),base,metal)*(1.-.62*nero);
 vec3 F=F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.);
 vec3 luceSole=vec3(3.7,3.0,2.25)*soleK;
 vec3 amb=mix(vec3(.022,.027,.042),vec3(.062,.074,.105),N.y*.5+.5)+vec3(.15,.20,.31)*max(dot(N,riempi),0.);
 vec3 c=base*(1.-metal*.72)*(amb+luceSole*ndl*s);
 c+=F*min(D,40.)*.22*luceSole*ndl*s;
 vec3 r=reflect(-V,N);float nv=max(dot(N,V),0.);
 c+=(F0+(max(vec3(1.-ruv),F0)-F0)*pow(1.-nv,5.)*(1.-.82*nero))*ambiente(r)*(1.-ruv*.55)*(1.-.35*nero);
 if(fuso>.5&&mat.x>.9){float cielo=exp(-pow((r.y-.5)*4.5,2.)),terra=exp(-pow((r.y+.38)*6.,2.)),filo=exp(-pow((r.y-.08)*22.,2.));
  c=c*.8+F0*(vec3(.30,.38,.55)*cielo+vec3(.34,.21,.12)*terra+vec3(.42,.44,.50)*filo+vec3(2.6,2.2,1.7)*pow(max(dot(r,sole),0.),60.)*s);}
 c*=1.-.62*coperto;
 for(int i=0;i<nl;i++){vec3 L=lp[i].xyz-W;float dist=length(L);float k=1.-dist/lp[i].w;if(k<=0.)continue;L/=dist;
  float diff=max(dot(N,L),0.);float spec=pow(max(dot(N,normalize(L+V)),0.),mix(90.,12.,ruv))*(.15+metal);
  c+=lc[i].rgb*k*k/(1.+dist*dist*lc[i].a)*(base*diff+F0*spec*diff);}
 // scudo: lucentezza radente che fa leggere ogni piastrella anche in ombra
 if(scudo>.5){float rad=pow(1.-nv,2.);c+=base*(vec3(.36,.43,.60)*(.27+rad*1.3)*max(dot(N,riempi)*.5+.5,0.))*(1.-.7*coperto)+vec3(.0045,.0058,.0095)*rad*(tono*tono)*step(.006,base.b)*(tono*tono)*(.4+mat.y);}
 c+=luciNave;
 // sull acciaio liscio gli scalini dei cubi non devono sporcare: spigoli e occlusione attenuati
 float liscia=fuso>.5&&v<.1?1.:0.;o=vec4(c*mix(spigolo,1.,liscia*.8),1.-.65*liscia);
}`;
const VS_OMBRA = VS, FS_OMBRA = 'in vec3 loc;in vec3 W,cq;flat in vec3 sg,asX,asY,asZ;flat in uint pal;flat in float tono,px;void main(){}';
const QUAD = 'out vec2 uv;void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=q;gl_Position=vec4(q*2.-1.,0,1);}';
const CIELO = `in vec2 uv;uniform vec3 f,r,u,sole;uniform vec2 t;out vec4 o;
float h(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 p){vec3 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),q.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),q.x),q.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),q.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),q.x),q.y),q.z);}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p*=2.03;a*=.5;}return s;}
void main(){vec2 q=uv*2.-1.;vec3 d=normalize(f+r*q.x*t.x+u*q.y*t.y);
 float n1=fb(d*3.4+fb(d*5.5)*1.3),n2=fb(d*9.+4.+fb(d*17.));
 float via=exp(-pow(dot(d,normalize(vec3(.28,.92,.16)))*6.5-.35,2.));
 vec3 col=vec3(.0008,.0011,.0022)+vec3(.007,.008,.014)*smoothstep(.45,.82,n1)*(.3+n2);
 col+=via*vec3(.012,.010,.012)*smoothstep(.35,.8,n2)*(.4+n1);
 for(int i=0;i<3;i++){float sc=i==0?900.:i==1?420.:170.;vec3 p=d*sc,c=floor(p);float s=h(c+float(i)*17.);
  if(s>(i==0?.990:i==1?.9955:.9985)){float k=smoothstep(.5,.12,length(fract(p)-.5));col+=mix(vec3(.65,.76,1.),vec3(1.,.8,.58),h(c+3.))*k*(pow(h(c+7.),4.)*(i==0?.35:i==1?1.:2.)+.03);}}
 o=vec4(col,0);}`;
// occlusione ambientale a coppie opposte: un piano inclinato dà zero, fessure e angoli si scuriscono
const AO = `in vec2 uv;uniform sampler2D z;uniform vec2 pp;uniform float nf,ff,foc,raggio;out float o;
float lin(vec2 q){float d=texture(z,q).r;return d>=1.?1e6:2.*nf*ff/(ff+nf-(2.*d-1.)*(ff-nf));}
void main(){float zc=lin(uv);if(zc>9e5){o=1.;return;}
 float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.0058))))*6.2832;float occ=0.,n=0.;
 for(int s=0;s<3;s++){float R=raggio*(s==0?.35:s==1?1.:3.2);float rp=clamp(R*foc/zc,2.,160.);
  for(int i=0;i<6;i++){float an=a+float(i)*.5236+float(s);vec2 dv=vec2(cos(an),sin(an))*rp*(.45+.55*fract(a+float(i)*.37))*pp;
   float z1=lin(uv+dv),z2=lin(uv-dv);float d1=zc-z1,d2=zc-z2;
   if(abs(d1)>R*3.)d1=min(d2*-1.,0.);if(abs(d2)>R*3.)d2=min(d1*-1.,0.);
   occ+=clamp((d1+d2)/(R*1.1),0.,1.);n+=1.;}}
 o=clamp(1.-occ/n*2.3,.18,1.);}`;
const GIU = `in vec2 uv;uniform sampler2D s;uniform vec2 px;uniform float soglia;out vec4 o;
void main(){vec3 c=vec3(0);float w=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){float k=exp(-float(i*i+j*j)/3.);c+=texture(s,uv+vec2(i,j)*px).rgb*k;w+=k;}
 c/=w;float m=max(c.r,max(c.g,c.b));c*=max(m-soglia,0.)/max(m,1e-4);o=vec4(c,1);}`;
const FINE = `in vec2 uv;uniform sampler2D s,ao,b0,b1,b2,b3,b4,b5;uniform vec2 px,pa;uniform float esp,grana,seme,lampo;uniform int ss;out vec4 o;
vec3 pixel(vec2 q){vec4 t=texture(s,q);float a=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++)a+=texture(ao,q+(vec2(i,j)+.5)*pa).r;a/=16.;
 vec3 c=t.rgb*mix(1.,a,t.a);
 c+=(texture(b0,q).rgb*.20+texture(b1,q).rgb*.18+texture(b2,q).rgb*.17+texture(b3,q).rgb*.16+texture(b4,q).rgb*.15+texture(b5,q).rgb*.14)*.52;
 c*=esp;return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
void main(){vec3 c=vec3(0);
 // media dei campioni dopo la curva tonale: bordi puliti anche sulle luci intense
 for(int i=0;i<ss;i++)for(int j=0;j<ss;j++)c+=pixel(uv+((vec2(i,j)+.5)/float(ss)-.5)*px);
 c/=float(ss*ss);c=pow(c,vec3(1./2.2));
 vec2 q=uv-.5;c*=1.-dot(q,q)*.42;
 float g=fract(sin(dot(gl_FragCoord.xy+seme,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*grana*(1.-.6*dot(c,vec3(.33)));
 c=mix(c,vec3(1.,.93,.82),lampo);o=vec4(c,1);}`;
// getti: strisce rivolte alla camera, sommate alla scena (leggono la profondità, non la scrivono)
const VS_GETTO = `layout(location=0)in vec3 c;layout(location=1)in vec3 a;layout(location=2)in float rg;layout(location=3)in vec3 col;
uniform mat4 vp;uniform mat3 R;uniform vec3 off;uniform float forza,focale;out vec2 q;out vec3 k;
void main(){vec2 v=vec2((gl_VertexID&1)*2-1,(gl_VertexID&2)-1);vec3 p=R*c+off,A=R*a;float L=length(A);vec3 d=L>0.?A/L:vec3(1,0,0);
 vec3 s=normalize(cross(d,p));vec3 w=normalize(cross(s,p));float z=max(-(vp*vec4(p,1)).w,(vp*vec4(p,1)).w);
 // sotto il pixel il getto si allarga e si attenua: niente sfarfallio
 float rm=max(rg,z*.9/focale),att=rg/rm;
 vec3 pos=p+s*v.y*rm*2.+(d*(L+rm*2.))*v.x+w*0.;q=vec2(v.x*(L+rm*2.)/(rm*2.),v.y);k=col*forza*att;gl_Position=vp*vec4(pos,1);
 float t=L/(rm*2.);q=vec2(max(abs(v.x*(t+1.))-t,0.),v.y);if(t>0.)q=vec2(v.x*(t+1.),v.y);k*=1.;}`;
const FS_GETTO = `in vec2 q;in vec3 k;out vec4 o;void main(){float r=q.y*q.y+pow(max(abs(q.x)-.0,0.),2.)*.25;float g=exp(-r*4.5)*(1.-smoothstep(.8,1.,abs(q.y)));o=vec4(k*g,0.);}`;

export class Motore {
  constructor(canvas, W, H, ss = 2) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL2 non disponibile');
    gl.getExtension('EXT_color_buffer_float');
    canvas.width = W; canvas.height = H; this.W = W; this.H = H; this.ss = ss; this.w = W * ss; this.h = H * ss;
    this.byteIstanze = 0; this.oggetti = []; this.luci = [];
    const prog = (vs, fs) => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n' + s); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o);
      }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const cache = {}; return { p, u: n => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(p, n))) };
    };
    this.pVox = prog(VS, FS); this.pOmb = prog(VS_OMBRA, FS_OMBRA); this.pCielo = prog(QUAD, CIELO); this.pAO = prog(QUAD, AO); this.pGiu = prog(QUAD, GIU); this.pFine = prog(QUAD, FINE); this.pGetto = prog(VS_GETTO, FS_GETTO); this.getti = [];
    // le tre facce rivolte alla camera: 7 vertici, 18 indici
    this.angoli = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.angoli);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([1,0,0, 1,1,0, 1,1,1, 1,0,1, 0,1,0, 0,1,1, 0,0,1]), gl.STATIC_DRAW);
    this.idx = new Uint8Array([0,1,2, 0,2,3, 4,1,2, 4,2,5, 6,3,2, 6,2,5]);
    this.vuoto = gl.createVertexArray();
    const tex = (w, h, f, filtro = gl.LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h);
      for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, filtro], [gl.TEXTURE_MAG_FILTER, filtro], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val); return t; };
    const fbo = (c, d) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      if (c) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0);
      if (d) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('framebuffer incompleto'); return f; };
    this.ombre = [4096, 2048].map(n => { const t = tex(n, n, gl.DEPTH_COMPONENT24); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); return { n, t, f: fbo(null, t) }; });
    const col = tex(this.w, this.h, gl.RGBA16F), dep = tex(this.w, this.h, gl.DEPTH_COMPONENT24, gl.NEAREST);
    this.scena = { col, dep, f: fbo(col, dep) };
    const aw = this.w >> 1, ah = this.h >> 1, at = tex(aw, ah, gl.R8); this.ao = { t: at, f: fbo(at), w: aw, h: ah };
    this.bloom = []; let w = this.w, h = this.h;
    for (let i = 0; i < 6; i++) { w = Math.max(4, w >> 1); h = Math.max(4, h >> 1); const t = tex(w, h, gl.RGBA16F); this.bloom.push({ t, f: fbo(t), w, h }); }
  }
  // geometria: blocchi caricati sulla scheda, riusabili da più oggetti
  carica(blocchi, v) {
    const gl = this.gl;
    return blocchi.map(b => {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.angoli); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, b.dati, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1); gl.vertexAttribIPointer(1, 1, gl.UNSIGNED_INT, 4, 0); gl.vertexAttribDivisor(1, 1);
      const eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.idx, gl.STATIC_DRAW);
      gl.bindVertexArray(null); this.byteIstanze += b.n * 4;
      return { vao, n: b.n, origine: b.origine, v };
    });
  }
  // R: colonne = assi locali nel mondo; pos: origine locale in metri
  oggetto(geo, { pos = [0, 0, 0], assi = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], soloOmbra = false, sempre = false } = {}) {
    const o = { geo, pos, assi, soloOmbra, sempre }; this.oggetti.push(o); return o;
  }
  // dati: 10 numeri per particella (centro, semiasse, raggio, colore)
  caricaGetti(dati) {
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dati, gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 1, 24], [3, 3, 28]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); gl.vertexAttribDivisor(i, 1); });
    gl.bindVertexArray(null); return { vao, n: dati.length / 10 };
  }
  getto(geo, { pos = [0, 0, 0], assi = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], forza = 1 } = {}) { const o = { geo, pos, assi, forza }; this.getti.push(o); return o; }
  disegna(p, occhio, test, dirLocale) {
    const gl = this.gl; let voxel = 0, chiamate = 0;
    for (const o of this.oggetti) {
      if (o.nascosto || (dirLocale === null && o.soloOmbra)) continue;
      const [X, Y, Z] = o.assi;
      gl.uniformMatrix3fv(p.u('R'), false, [...X, ...Y, ...Z]);
      if (!dirLocale) { gl.uniform1f(p.u('dett'), o.dett || 0); gl.uniform1f(p.u('esente'), o.esente ? 1 : 0); gl.uniform1f(p.u('cil'), o.cil ? 1 : 0); if (o.cil) { gl.uniform3fv(p.u('cilO'), sub(o.pos, occhio)); gl.uniform3fv(p.u('cilA'), Y); gl.uniform3fv(p.u('cilX'), X); } }
      if (dirLocale) gl.uniform3f(p.u('occhio'), dot(dirLocale, X), dot(dirLocale, Y), dot(dirLocale, Z));
      for (const b of o.geo) {
        const L = b.origine, base = add(o.pos, add(add(mul(X, L[0]), mul(Y, L[1])), mul(Z, L[2])));
        const off = sub(base, occhio), m = 32 * b.v, centro = add(off, add(add(mul(X, m), mul(Y, m)), mul(Z, m)));
        if (!o.sempre && !test(centro, m * 1.733)) continue;
        gl.uniform3fv(p.u('off'), off); gl.uniform1f(p.u('v'), b.v); gl.uniform3fv(p.u('orig'), L);
        if (!dirLocale) { const e = mul(off, -1); gl.uniform3f(p.u('occhio'), dot(e, X), dot(e, Y), dot(e, Z)); }
        gl.bindVertexArray(b.vao); gl.drawElementsInstanced(gl.TRIANGLES, 18, gl.UNSIGNED_BYTE, 0, b.n);
        voxel += b.n; if (++chiamate % 200 === 0) gl.flush();
      }
    }
    return { voxel, chiamate };
  }
  fotogramma(cam, seme = 0) {
    const gl = this.gl, { eye, at, hfov } = cam, W = this.W, H = this.H;
    const f = norm(sub(at, eye)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    const tx = Math.tan(hfov * Math.PI / 360), ty = tx * H / W, near = cam.near || 5, far = cam.far || 40000;
    const proiezione = persp(ty, W / H, near, far);
    if (cam.scarto) { proiezione[8] += 2 * cam.scarto[0] / W; proiezione[9] += 2 * cam.scarto[1] / H; }
    const vp = mm(proiezione, viewRot(r, u, f));
    const sole = norm(cam.sole), riempi = norm(cam.riempi || [0.75, 0.05, 0.65]);
    // ombre: due livelli attorno al punto guardato
    const sr = norm(cross(sole, [0, 0, 1])), su = cross(sr, sole);
    const lvp = this.ombre.map((m, i) => {
      const R = cam.raggiOmbra[i], centro = sub(at, eye), view = viewRot(sr, su, mul(sole, -1));
      view[12] = -dot(sr, centro); view[13] = -dot(su, centro); view[14] = -dot(sole, centro) - R * 3;
      const mat = mm(ortho(R, 1, R * 6), view);
      gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); gl.viewport(0, 0, m.n, m.n); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.clear(gl.DEPTH_BUFFER_BIT);
      const p = this.pOmb; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u('vp'), false, mat); gl.uniform1f(p.u('ortogonale'), 1); gl.uniform1f(p.u('focale'), 1);
      this.disegna(p, eye, (c, rr) => { const d = sub(c, centro); return Math.abs(dot(d, sr)) < R + rr && Math.abs(dot(d, su)) < R + rr; }, sole);
      return mat;
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.scena.f); gl.viewport(0, 0, this.w, this.h); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
    const c = this.pCielo; gl.useProgram(c.p); gl.bindVertexArray(this.vuoto);
    gl.uniform3fv(c.u('f'), f); gl.uniform3fv(c.u('r'), r); gl.uniform3fv(c.u('u'), u); gl.uniform3fv(c.u('sole'), sole); gl.uniform2f(c.u('t'), tx, ty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    const p = this.pVox; gl.useProgram(p.p);
    gl.uniformMatrix4fv(p.u('vp'), false, vp); gl.uniform1f(p.u('ortogonale'), 0); gl.uniform1f(p.u('focale'), W / (2 * tx));
    gl.uniform4fv(p.u('pc'), PAL_COLORI); gl.uniform4fv(p.u('pm'), PAL_MAT); gl.uniform3fv(p.u('sole'), sole); gl.uniform3fv(p.u('riempi'), riempi);
    this.ombre.forEach((m, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, m.t); gl.uniform1i(p.u('om' + i), i); gl.uniformMatrix4fv(p.u('lvp' + i), false, lvp[i]); });
    const lp = new Float32Array(LUCI * 4), lc = new Float32Array(LUCI * 4);
    this.luci.slice(0, LUCI).forEach((l, i) => { lp.set([...sub(l.pos, eye), l.portata], i * 4); lc.set([...l.colore, l.caduta ?? 0.002], i * 4); });
    const mu = cam.muro || { n: [1, 0, 0], d: 0, k: 0, s: 1 };
    gl.uniform1f(p.u('soleK'), cam.soleK ?? 1); gl.uniform1f(p.u('muroK'), mu.k); gl.uniform1f(p.u('muroS'), mu.s); gl.uniform4f(p.u('muro'), ...mu.n, mu.d - dot(eye, mu.n));
    gl.uniform4fv(p.u('lp'), lp); gl.uniform4fv(p.u('lc'), lc); gl.uniform1i(p.u('nl'), Math.min(LUCI, this.luci.length));
    const conta = this.disegna(p, eye, (q, rr) => {
      const z = dot(q, f); if (z < -rr) return false;
      const x = dot(q, r), y = dot(q, u);
      return Math.abs(x) - z * tx < rr * Math.hypot(1, tx) && Math.abs(y) - z * ty < rr * Math.hypot(1, ty);
    }, null);
    const q = this.pGetto; gl.useProgram(q.p); gl.uniformMatrix4fv(q.u('vp'), false, vp); gl.uniform1f(q.u('focale'), W / (2 * tx));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    for (const o of this.getti) { if (o.nascosto || !o.forza) continue; gl.uniformMatrix3fv(q.u('R'), false, [...o.assi[0], ...o.assi[1], ...o.assi[2]]);
      gl.uniform3fv(q.u('off'), sub(o.pos, eye)); gl.uniform1f(q.u('forza'), o.forza); gl.bindVertexArray(o.geo.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.geo.n); }
    gl.disable(gl.BLEND); gl.depthMask(true);
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.vuoto);
    const lega = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); return i; };
    const a = this.pAO; gl.useProgram(a.p); gl.bindFramebuffer(gl.FRAMEBUFFER, this.ao.f); gl.viewport(0, 0, this.ao.w, this.ao.h);
    gl.uniform1i(a.u('z'), lega(0, this.scena.dep)); gl.uniform2f(a.u('pp'), 1 / this.ao.w, 1 / this.ao.h); gl.uniform1f(a.u('nf'), near); gl.uniform1f(a.u('ff'), far);
    gl.uniform1f(a.u('foc'), this.ao.w / (2 * tx)); gl.uniform1f(a.u('raggio'), cam.raggioAO || 3); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const g = this.pGiu; gl.useProgram(g.p);
    let src = this.scena.col, sw = this.w, sh = this.h;
    this.bloom.forEach((b, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); gl.uniform1i(g.u('s'), lega(0, src));
      gl.uniform2f(g.u('px'), 1.25 / sw, 1.25 / sh); gl.uniform1f(g.u('soglia'), i ? 0 : 1.05); gl.drawArrays(gl.TRIANGLES, 0, 3); src = b.t; sw = b.w; sh = b.h; });
    const z = this.pFine; gl.useProgram(z.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.uniform1i(z.u('s'), lega(0, this.scena.col)); gl.uniform1i(z.u('ao'), lega(1, this.ao.t));
    this.bloom.forEach((b, i) => gl.uniform1i(z.u('b' + i), lega(2 + i, b.t)));
    gl.uniform2f(z.u('px'), 1 / W, 1 / H); gl.uniform2f(z.u('pa'), 1 / this.ao.w, 1 / this.ao.h); gl.uniform1i(z.u('ss'), this.ss);
    gl.uniform1f(z.u('esp'), cam.esposizione || 1); gl.uniform1f(z.u('grana'), 0.012); gl.uniform1f(z.u('seme'), seme % 997); gl.uniform1f(z.u('lampo'), cam.lampo || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // MOTIVAZIONE: gl.finish in Chromium non aspetta davvero; leggere un pixel obbliga la scheda a chiudere il fotogramma (tempi onesti).
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const err = gl.getError(); if (err) throw new Error('errore GL ' + err);
    return conta;
  }
  scheda() { const e = this.gl.getExtension('WEBGL_debug_renderer_info'); return e ? this.gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; }
}
