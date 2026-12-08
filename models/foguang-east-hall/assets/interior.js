/* Foguang East Hall: independent, closed-volume sculptural interpretation.
 * Photo sources and uncertainty are recorded in research/v2/interior-evidence.txt.
 * All iconographic forms here are authored approximations, not captured artefacts.
 */
(function(){'use strict';
window.buildInterior=function(K,P){
 const T=THREE,TAU=Math.PI*2;
 const evidence='依现状照片与五台山资料制作的彩塑/陈设解释模型；人物姿态、面貌、服饰纹样非逐像扫描复刻。';
 // Small non-directional mineral mottling: low bump amplitude avoids turning
 // fine pigment grain into the deep diagonal grooves of timber.
 const surface=document.createElement('canvas');surface.width=surface.height=256;
 const ctx=surface.getContext('2d'),pixels=ctx.createImageData(256,256);
 const hash=(x,y)=>{let h=Math.imul(x+617,374761393)^Math.imul(y+233,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
 const smooth=t=>t*t*(3-2*t),noise=(x,y,n)=>{const a=x/n,b=y/n,ix=Math.floor(a),iy=Math.floor(b),u=smooth(a-ix),v=smooth(b-iy),wrap=256/n;const h=(i,j)=>hash(i%wrap,j%wrap);return (h(ix,iy)*(1-u)+h(ix+1,iy)*u)*(1-v)+(h(ix,iy+1)*(1-u)+h(ix+1,iy+1)*u)*v;};
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){const v=242+12*(noise(x,y,32)-.5)+4*(noise(x,y,8)-.5)+3*(hash(x,y)-.5),i=(y*256+x)*4;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;pixels.data[i+3]=255;}
 ctx.putImageData(pixels,0,0);const mineral=new T.CanvasTexture(surface);mineral.wrapS=mineral.wrapT=T.RepeatWrapping;mineral.encoding=T.sRGBEncoding;mineral.anisotropy=8;const bump=mineral.clone();bump.encoding=T.LinearEncoding;bump.needsUpdate=true;
 const colors={bronze:0x81603b,ivory:0xd5bca2,white:0xd6cdbb,cinnabar:0x8e3a32,carmine:0x682e29,blue:0x2b4d72,cyan:0x5c9387,green:0x4d6c5d,ochre:0x9c793f,ink:0x282827,halo:0x947345,wallpaint:0x9c845e,pink:0xbc7d71,slate:0x68645a};
 for(const [key,color] of Object.entries(colors)){const m=new T.MeshStandardMaterial({color,roughness:key==='bronze'?.72:key==='halo'?.74:.92,metalness:key==='bronze'?.18:0,map:mineral,bumpMap:bump,bumpScale:.00045});m.name='彩塑与内装 · '+key;K.materials['int-'+key]=m;}
 const meta=(name,type,as,desc='',support='佛坛 / 承座 / 连续塑身')=>({name,layer:'interior',type,assembly:as,description:desc||'可独立观察与移出的实体构件；彩塑细节为参照现存形象制作的解释性建模。',evidence,support});
 const add=(g,mat,pos,rot,scale,name,type,as,desc,support)=>K.add(g,mat,pos,rot,scale,meta(name,type,as,desc,support));
 const box=(w,h,d,mat,pos,name,as,type='内装构件')=>add(K.box(w,h,d,.014),mat,pos,null,null,name,type,as);
 function emit(key,vs,faces){return K.geometry('int:'+key,()=>{
  let volume=0;for(const f of faces){const a=new T.Vector3(...vs[f[0]]),b=new T.Vector3(...vs[f[1]]),c=new T.Vector3(...vs[f[2]]);volume+=a.dot(b.cross(c))/6;}
  const inds=[];for(const f of faces){if(volume<0)inds.push(f[0],f[2],f[1]);else inds.push(...f);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs.flat(),3));g.setIndex(inds);g.computeVertexNormals();return g;
 });}
 function loft(key,rings,n=64,fold=.0){
  const vs=[],fs=[];
  rings.forEach((r,j)=>{for(let i=0;i<n;i++){const a=i/n*TAU;const wave=1+fold*Math.cos(a*14+j*.33)*Math.sin(Math.PI*j/(rings.length-1));vs.push([(r[3]||0)+r[1]*Math.cos(a)*wave,r[0],(r[4]||0)+r[2]*Math.sin(a)*wave]);}});
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){let a=j*n+i,b=j*n+(i+1)%n,c=(j+1)*n+(i+1)%n,d=(j+1)*n+i;fs.push([a,b,c],[a,c,d]);}
  for(const j of [0,rings.length-1]){const idx=vs.length,r=rings[j];vs.push([r[3]||0,r[0],r[4]||0]);for(let i=0;i<n;i++){let a=j*n+i,b=j*n+(i+1)%n;fs.push(j===0?[idx,b,a]:[idx,a,b]);}}
  return emit(key,vs,fs);
 }
 function ellipsoid(key,fn,n=48,m=32){const vs=[[0,-1,0]],fs=[];
  for(let j=1;j<m;j++){const y=-Math.cos(Math.PI*j/m),rr=Math.sin(Math.PI*j/m);for(let i=0;i<n;i++){const a=i/n*TAU;let p=[rr*Math.cos(a),y,rr*Math.sin(a)];vs.push(fn?fn(p):p);}}
  const top=vs.length;vs.push([0,1,0]);for(let i=0;i<n;i++)fs.push([0,1+(i+1)%n,1+i]);
  for(let j=0;j<m-2;j++)for(let i=0;i<n;i++){let a=1+j*n+i,b=1+j*n+(i+1)%n,c=1+(j+1)*n+(i+1)%n,d=1+(j+1)*n+i;fs.push([a,b,c],[a,c,d]);}
  for(let i=0;i<n;i++)fs.push([top,1+(m-2)*n+i,1+(m-2)*n+(i+1)%n]);return emit(key,vs,fs);
 }
 const egg=ellipsoid('egg',null,24,16),face=ellipsoid('face',([x,y,z])=>{
  if(z>0){const g=(cx,cy,sx,sy)=>Math.exp(-Math.pow((x-cx)/sx,2)-Math.pow((y-cy)/sy,2));
   // Unified forehead, cheeks, eyelids, nose bridge, philtrum and chin.
   z*=.80;z+=.27*g(0,-.02,.20,.41)+.20*g(0,-.16,.23,.13)+.048*(g(-.39,.15,.27,.12)+g(.39,.15,.27,.12))-.05*(g(-.35,.10,.25,.08)+g(.35,.10,.25,.08))+.07*(g(-.43,-.14,.28,.28)+g(.43,-.14,.28,.28))+.055*g(0,-.43,.39,.09)+.038*g(0,-.53,.32,.12);
  }return [x*(.95+.05*Math.max(y,0)),y,z];
 },64,40);
 const curl=ellipsoid('hair-curl',null,12,8);
 function tube(key,points,r=.02,n=10){return K.geometry('int:'+key,()=>{
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));const segs=Math.max(12,points.length*5),frames=curve.computeFrenetFrames(segs,false),vs=[],faces=[];
  for(let j=0;j<=segs;j++){const c=curve.getPointAt(j/segs);for(let i=0;i<n;i++){const a=i/n*TAU;vs.push(c.clone().addScaledVector(frames.normals[j],r*Math.cos(a)).addScaledVector(frames.binormals[j],r*Math.sin(a)).toArray());}}
  for(let j=0;j<segs;j++)for(let i=0;i<n;i++){let a=j*n+i,b=j*n+(i+1)%n,c=(j+1)*n+(i+1)%n,d=(j+1)*n+i;faces.push([a,b,c],[a,c,d]);}
  const b=vs.length;vs.push(curve.getPointAt(0).toArray());const e=vs.length;vs.push(curve.getPointAt(1).toArray());for(let i=0;i<n;i++)faces.push([b,(i+1)%n,i],[e,segs*n+i,segs*n+(i+1)%n]);
  // Inline emitter to avoid recursive caching.
  let vol=0;for(const f of faces){const a=new T.Vector3(...vs[f[0]]),bb=new T.Vector3(...vs[f[1]]),c=new T.Vector3(...vs[f[2]]);vol+=a.dot(bb.cross(c))/6;}
  if(vol<0)faces.forEach(f=>[f[1],f[2]]=[f[2],f[1]]);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs.flat(),3));g.setIndex(faces.flat());g.computeVertexNormals();return g;
 });}
 const seatedRings=[[0,.96,.57,0,.10],[.10,1.15,.65,0,.12],[.25,1.23,.66,0,.12],[.42,1.17,.61,0,.09],[.62,.88,.54,0,0],[.80,.67,.46,0,-.05],[1.1,.63,.44,0,-.08],[1.42,.68,.44,0,-.07],[1.70,.79,.43,0,-.08],[1.93,.87,.40,0,-.1],[2.06,.82,.36,0,-.10],[2.16,.65,.30,0,-.10],[2.24,.38,.25,0,-.10],[2.30,.24,.22,0,-.10]];
 const denseRings=[];for(let j=0;j<seatedRings.length-1;j++)for(let k=0;k<4;k++){const t=k/4;denseRings.push(seatedRings[j].map((v,i)=>v+(seatedRings[j+1][i]-v)*t));}denseRings.push(seatedRings[seatedRings.length-1]);const seated=loft('seated-continuous-drapery',denseRings,72,.055);
 const standing=loft('standing-continuous-robe',[[0,.45,.30],[.09,.47,.31],[.26,.43,.28],[.55,.37,.25],[.9,.30,.24],[1.2,.30,.24],[1.4,.35,.25],[1.57,.44,.25],[1.69,.47,.25],[1.78,.39,.22],[1.87,.19,.16]],56,.035);
 const lapCollar=tube('lap-collar',[[-.81,1.94,.14],[-.65,1.75,.33],[-.44,1.35,.43],[-.13,1.04,.49],[.15,.84,.53],[.57,.54,.62],[.93,.31,.51]],.035,10);
 const upperScarf=tube('upper-scarf',[[-.38,2.12,.20],[-.25,1.96,.38],[0,1.84,.45],[.30,1.95,.36],[.45,2.10,.12]],.046,12);
 const petal=loft('lotus-petal',[[0,.06,.025],[.055,.16,.05],[.14,.23,.06],[.26,.21,.075],[.38,.12,.055],[.45,.015,.018]],24,0);
 const haloRing=K.geometry('int:halo-ring',()=>new T.TorusGeometry(1,.023,8,100));
 const haloShape=loft('halo-disk',[[0,1,.035],[.04,1,.035]],96,0); // Unused: detailed rings are see-through and stay thin.
 const haloFlame=K.profile([[0,0],[-.09,.09],[-.13,.23],[-.08,.43],[0,.66],[.05,.45],[.12,.32],[.12,.17],[.08,.07]],.045,.005);
 const leaf=loft('leaf',[[0,.02,.01],[.08,.06,.02],[.24,.105,.027],[.38,.07,.025],[.46,.008,.008]],16,0);
 function local(O,p){return [O.x+p[0]*O.s,O.y+p[1]*O.s,O.z+p[2]*O.s];}
 function part(O,g,mat,p,scale,name,type,rot){return add(g,mat,local(O,p),rot,scale.map(v=>v*O.s),O.as+' · '+name,type,O.as);}
 function sphere(O,mat,p,sc,name,type='彩塑细部',rot){return part(O,egg,mat,p,sc,name,type,rot);}
 function curvePart(O,key,points,r,mat,name,type='衣褶'){return part(O,tube(key,points,r),mat,[0,0,0],[1,1,1],name,type);}
 function haloStem(O,a,b,name){const va=new T.Vector3(...a),vb=new T.Vector3(...b),direction=vb.clone().sub(va),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.clone().normalize());part(O,K.cylinder(1,1,1,8),'int-halo',va.add(vb).multiplyScalar(.5).toArray(),[.009,direction.length(),.009],name,'背光卷草连枝',q);}
 function halo(O,r,cy){
  for(let i=0;i<4;i++)part(O,haloRing,i===1?'int-cinnabar':'int-halo',[0,cy,-.52],[r*(1-i*.11),r*(1-i*.11),1],'背光圆环 '+i,'背光');
  for(let i=0;i<32;i++){const a=TAU*i/32;part(O,haloFlame,'int-cyan',[Math.sin(a)*r,cy+Math.cos(a)*r,-.52],[.25,.20,.8],'背光火焰 '+i,'背光火焰',[0,0,-a]);}
  for(let i=0;i<48;i++){const a=TAU*i/48;sphere(O,'int-ochre',[Math.cos(a)*r*.78,cy+Math.sin(a)*r*.78,-.505],[.037,.037,.027],'背光联珠 '+i,'背光纹饰');}
  if(r>1.3){
   const arch=[[-1.46,.12,-.59],[-1.66,1.62,-.59],[-1.42,2.80,-.59],[-.92,3.77,-.59],[0,4.82,-.59],[.92,3.77,-.59],[1.42,2.80,-.59],[1.66,1.62,-.59],[1.46,.12,-.59]];
   const archSamples=new T.CatmullRomCurve3(arch.map(p=>new T.Vector3(...p))).getPoints(240);
   curvePart(O,'pointed-gold-mandorla',arch,.032,'int-halo','尖拱形背光外缘','背光');
   for(let row=0;row<10;row++){const yy=.48+row*.41;const w=yy<2.3?1.37:1.37*(4.7-yy)/2.4;const num=Math.max(1,Math.floor(w/.21)*2+1);for(let j=0;j<num;j++){const xx=(j-(num-1)/2)*.25;if(yy<3.2&&Math.hypot(xx,yy-cy)<r*.91)continue;const pts=[];for(let k=0;k<=24;k++){const a=k/24*TAU*1.5,rad=.125*(1-k/28);pts.push([rad*Math.cos(a),rad*Math.sin(a),0]);}part(O,tube('mandorla-scroll',pts,.011),'int-halo',[xx,yy,-.58],[1,1,1],'尖拱卷草 '+row+'·'+j,'背光纹饰');const center=new T.Vector3(xx,yy,-.58),radial=new T.Vector3(xx,yy-cy,0).normalize().multiplyScalar(r);let target=new T.Vector3(radial.x,cy+radial.y,-.52);for(const sample of archSamples)if(sample.distanceToSquared(center)<target.distanceToSquared(center))target=sample;haloStem(O,center.toArray(),target.toArray(),'尖拱卷草连枝 '+row+'·'+j);}}
  }
  // Original photos show openwork spirals; keep their volume and supports visible.
  for(let i=0;i<16;i++){const a=TAU*i/16;const pts=[];for(let k=0;k<=25;k++){const t=k/25*TAU*1.35,rr=.13*(1-k/30);pts.push([rr*Math.cos(t),rr*Math.sin(t),0]);}part(O,tube('halo-scroll',pts,.012),'int-halo',[Math.cos(a)*r*.60,cy+Math.sin(a)*r*.60,-.51],[1,1,1],'背光卷草 '+i,'背光纹饰');haloStem(O,[Math.cos(a)*r*.60,cy+Math.sin(a)*r*.60,-.51],[Math.cos(a)*r*.78,cy+Math.sin(a)*r*.78,-.52],'背光卷草连枝 '+i);}
 }
 function lotus(O,r=.9){
  for(const [i,y,h,rr] of [[0,.05,.1,r*.9],[1,.16,.12,r],[2,.31,.18,r*.82],[3,.47,.14,r*.97]])part(O,K.cylinder(1,1,1,48),i%2?'int-blue':'int-carmine',[0,y,0],[rr,h,rr],'莲座圈层 '+i,'莲座');
  for(let tier=0;tier<2;tier++)for(let i=0;i<18;i++){const a=(i+.5*tier)*TAU/18;part(O,petal,tier?'int-white':'int-blue',[Math.sin(a)*r*.78,.12+tier*.16,Math.cos(a)*r*.78],[.94,.69,.95],'仰覆莲瓣 '+tier+'·'+i,'莲瓣',[tier?0:Math.PI, a,0]);}
 }
 function head(O,cy,buddha=true,headdress=false){
  part(O,face,buddha?'int-bronze':'int-white',[0,cy,-.07],[buddha?.40:.37,.48,.32],'面部连续塑形','面部');
  sphere(O,buddha?'int-bronze':'int-white',[0,cy-.46,-.08],[.18,.20,.18],'颈部','颈部');
  for(const s of [-1,1]){
   sphere(O,buddha?'int-bronze':'int-white',[s*(buddha?.40:.37),cy-.09,-.08],[.055,.22,.05],'长耳 '+s,'耳部');
   const eye=[[-.19,.06,.211],[-.12,.043,.240],[-.045,.05,.260]].map(p=>[s*p[0],cy+p[1],p[2]]);
   curvePart(O,'eye-'+s+'-'+cy,eye,.0055,'int-ink','低垂眼线 '+s,'面部彩绘');
   const brow=[[-.21,.16,.215],[-.13,.18,.243],[-.04,.15,.257]].map(p=>[s*p[0],cy+p[1],p[2]]);
   curvePart(O,'brow-'+s+'-'+cy,brow,.007,'int-ink','眉弓 '+s,'面部彩绘');
  }
  curvePart(O,'lip-'+cy,[[ -.085,cy-.215,.262],[0,cy-.208,.290],[.085,cy-.215,.262]],.007,'int-carmine','唇部','面部彩绘');
  sphere(O,'int-cinnabar',[0,cy+.22,.255],[.019,.019,.01],'眉间相','面部彩绘');
  if(buddha){
   sphere(O,'int-ink',[0,cy+.24,-.085],[.40,.31,.31],'发髻基体','发髻');
   for(let row=0;row<7;row++){const yy=.19+row*.050,rr=.40*Math.sqrt(Math.max(.08,1-Math.pow(yy/.57,2)));for(let i=0;i<28;i++){const a=(i+(row%2)*.5)*TAU/28;part(O,curl,'int-blue',[rr*Math.cos(a),cy+yy,-.085+rr*.85*Math.sin(a)],[.028,.028,.028],'螺发 '+row+'·'+i,'螺发');}}
   sphere(O,'int-blue',[0,cy+.51,-.085],[.16,.15,.16],'肉髻','发髻');
  }
  if(headdress){
   part(O,K.cylinder(.27,.35,.16,32),'int-ochre',[0,cy+.40,-.07],[1,1,1],'宝冠底圈','宝冠');
   for(let i=0;i<5;i++){const a=(i-2)*.40;part(O,leaf,'int-halo',[Math.sin(a)*.34,cy+.45,-.07+Math.cos(a)*.30],[1.1,1.2,1],'宝冠花叶 '+i,'宝冠',[0,a,-a*.4]);sphere(O,i%2?'int-cinnabar':'int-blue',[Math.sin(a)*.32,cy+.58,-.07+Math.cos(a)*.32],[.045,.06,.035],'冠饰宝珠 '+i,'宝冠');}
  }
 }
 function hand(O,p,raised,name){const skin=O.as.includes('佛形制')?'int-bronze':'int-white';
  sphere(O,skin,p,raised?[.10,.15,.055]:[.14,.06,.10],name+' 手掌','手部',raised?[0,0,-.1]:null);
  for(let f=0;f<4;f++){const dx=(f-1.5)*.044;const pp=[p[0]+dx,p[1]+(raised?.18:.012),p[2]+(raised?.004:.12)];sphere(O,skin,pp,raised?[.022,.12-(f%3)*.01,.022]:[.023,.025,.11-(f%3)*.01],name+' 手指 '+f,'手指');}
  sphere(O,skin,[p[0]+.11,p[1]-.025,p[2]+.02],[.033,.09,.032],name+' 拇指','手指',[0,0,-.55]);
 }
 function buddha(x,z,index){
  const names=['弥勒佛形制示意','释迦牟尼佛形制示意','阿弥陀佛形制示意'];const O={x,y:1.85,z,s:1.23,as:names[index]};lotus(O,1.12);const B={...O,y:O.y+.54*O.s};
  part(B,seated,'int-bronze',[0,0,0],[1,1,1],'通体袈裟与结跏身','彩塑身躯');
  part(B,loft('buddha-lower-robe',seatedRings.slice(0,7),72,.025),index===1?'int-cinnabar':'int-green',[0,-.002,.004],[1.008,1.008,1.008],'结跏衣裙','袈裟');
  part(B,lapCollar,'int-cyan',[0,0,0],[1,1,1],'袈裟领襟边','袈裟领襟');part(B,tube('diagonal-shawl',[[-.70,2.05,.13],[-.50,1.72,.40],[-.18,1.38,.47],[.25,1.01,.52],[.75,.65,.53]],.14,18),'int-cinnabar',[0,0,0],[1,1,1],'斜披袈裟','袈裟');
  part(B,upperScarf,'int-blue',[0,0,0],[1,1,1],'胸前衣领','衣领');
  for(let i=0;i<9;i++){const y=.15+i*.067,w=1.06-i*.045;curvePart(B,'buddha-lap-fold-'+i,[[-w,y,.30],[-w*.6,y-.03,.54],[0,y-.08,.67],[w*.6,y-.025,.54],[w,y,.30]],.010,index===1?'int-cinnabar':'int-green','膝部衣褶 '+i);}
  const leftSleeve=[[-.77,1.96,-.01],[-.99,1.60,.02],[-.87,1.19,.36],[-.44,.95,.64]];
  part(B,tube('left-broad-sleeve',leftSleeve,.19,16),'int-cinnabar',[0,0,0],[1,1,1],'左披袖','袈裟袖');
  const raised=index!==2;
  const rightSleeve=raised?[[.77,1.96,-.01],[.94,1.56,.02],[.74,1.35,.35],[.57,1.74,.48]]:[[.77,1.96,-.01],[.99,1.57,.02],[.9,1.11,.36],[.48,.94,.64]];
  part(B,tube('right-sleeve-'+raised,rightSleeve,.19,16),'int-cinnabar',[0,0,0],[1,1,1],'右披袖','袈裟袖');
  hand(B,[-.33,.96,.68],false,'左');hand(B,raised?[.56,1.94,.49]:[.33,.96,.68],raised,'右');
  head(B,2.72,true,false);halo(B,1.53,2.17);
 }
 // Character support geometry: standing robe and breast scarf remain continuous,
 // limbs use closed swept sections so the silhouette is shaped instead of stick-built.
 function attendant(x,z,idx,scale=.87,role='胁侍菩萨',y=1.85){
  const O={x,y,z,s:scale,as:role+' '+(idx+1)};part(O,standing,idx%3===0?'int-blue':idx%3===1?'int-cinnabar':'int-green',[0,.08,0],[1,1,1],'连续长裙与上身','彩塑身躯');
  part(O,K.cylinder(.48,.53,.08,32),'int-ochre',[0,.04,0],[1,1,1],'足下承座','承座');
  for(const s of [-1,1]){sphere(O,'int-white',[s*.15,.12,.15],[.13,.085,.20],'足部 '+s,'足部');const pts=[[s*.42,1.70,0],[s*.56,1.42,.06],[s*.48,1.16,.20],[s*.23,1.22,.31]];part(O,tube('attendant-arm-'+s,pts,.10,12),idx%3===0?'int-cinnabar':'int-cyan',[0,.08,0],[1,1,1],'披帛袖臂 '+s,'披帛');hand(O,[s*.13,1.29,.32],false,'合掌 '+s);}
  for(const s of [-1,1])curvePart(O,'ribbon-'+s,[[s*.28,1.89,.16],[s*.30,1.51,.31],[s*.42,.98,.32],[s*.48,.47,.31],[s*.33,.17,.31]],.045,'int-cyan','垂帛 '+s,'披帛');
  for(let f=0;f<6;f++){const a=(f/5-.5)*1.35;curvePart(O,'skirtfold-'+f,[[a*.29,.15,.28],[a*.28,.48,.25],[a*.23,.9,.23],[a*.21,1.22,.21]],.009,'int-carmine','裙褶线 '+f);}
  head(O,2.23,false,!role.includes('弟子')&&!role.includes('供养人'));
  for(let i=0;i<11;i++){const a=(i/10-.5)*Math.PI;sphere(O,'int-ochre',[.28*Math.sin(a),1.70-.17*Math.cos(a),.26],[.025,.028,.02],'璎珞珠 '+i,'璎珞');}
 }
 function animal(O,isElephant){
  sphere(O,isElephant?'int-white':'int-blue',[0,.63,0],[.77,.62,.52],isElephant?'象躯':'狮躯','骑兽');
  for(const sx of [-1,1])for(const sz of [-1,1]){sphere(O,isElephant?'int-white':'int-blue',[sx*.48,.30,sz*.29],[.17,.29,.17],'骑兽足 '+sx+'·'+sz,'骑兽');sphere(O,isElephant?'int-white':'int-blue',[sx*.48,.065,sz*.35],[.19,.065,.22],'骑兽趾 '+sx+'·'+sz,'骑兽');}
  sphere(O,isElephant?'int-white':'int-blue',[0,.82,.42],[.43,.45,.35],'骑兽头部','骑兽');
  for(const s of [-1,1]){sphere(O,'int-white',[s*.17,.94,.70],[.085,.07,.03],'骑兽眼白 '+s,'骑兽');sphere(O,'int-ink',[s*.17,.94,.729],[.032,.04,.015],'骑兽瞳孔 '+s,'骑兽');}
  if(isElephant){part(O,tube('elephant-trunk',[[0,.81,.68],[0,.54,.81],[0,.24,.80],[.1,.13,.98],[.18,.24,1.07]],.105,16),'int-white',[0,0,0],[1,1,1],'象鼻连续曲面','骑兽');for(const s of [-1,1]){sphere(O,'int-white',[s*.43,.78,.39],[.22,.36,.065],'象耳 '+s,'骑兽',[0,s*.25,0]);part(O,tube('tusk-'+s,[[s*.20,.61,.62],[s*.27,.5,.85],[s*.36,.55,1.02]],.042,10),'int-ivory',[0,0,0],[1,1,1],'象牙 '+s,'骑兽');}}
  else{sphere(O,'int-cinnabar',[0,.65,.71],[.26,.115,.045],'狮口','骑兽');for(let i=0;i<14;i++){const a=TAU*i/14;sphere(O,'int-cyan',[.43*Math.sin(a),.82+.42*Math.cos(a),.36],[.13,.15,.09],'狮鬃 '+i,'骑兽');}for(const s of [-1,1])sphere(O,'int-white',[s*.16,.64,.76],[.028,.07,.025],'獠牙 '+s,'骑兽');}
  part(O,egg,'int-cinnabar',[0,1.12,-.03],[.66,.08,.50],'骑兽鞍毯','鞍毯');
 }
 function rider(x,isElephant){const O={x,y:1.85,z:-1.70,s:.95,as:(isElephant?'普贤骑象':'文殊骑狮')+'形制示意'};animal(O,isElephant);const B={...O,y:O.y+1.16*O.s,s:O.s*.80};part(B,seated,'int-blue',[0,0,0],[.75,.82,.75],'骑坐菩萨袍身','彩塑身躯');head(B,2.18,false,true);halo(B,1.20,1.83);part(B,lapCollar,'int-cyan',[0,0,0],[.75,.82,.75],'菩萨披帛','披帛');for(const s of [-1,1]){part(B,tube('riderarm-'+s,[[s*.60,1.65,.02],[s*.76,1.28,.14],[s*.40,1.13,.46]],.13,12),'int-cinnabar',[0,0,0],[1,1,1],'臂袖 '+s,'袍袖');hand(B,[s*.29,1.13,.50],false,'持物手 '+s);}}
 // Existing altar is owned by base.js. Add architectural mouldings and seated
 // ornaments that meet its surface; leave the front ambulatory genuinely open.
 for(let i=0;i<17;i++){
  const x=-11.2+i*1.4,as='佛坛束腰 第'+(i+1)+'格';box(1.34,.32,.07,'int-carmine',[x,1.48,1.18],as+' 牙板',as,'佛坛牙板');
  for(const s of [-1,1])box(.045,.30,.095,'int-ochre',[x+s*.61,1.48,1.21],as+' 边框 '+s,as,'佛坛边框');
  for(let k=0;k<3;k++)add(leaf,'int-ochre',[x+(k-1)*.22,1.34,1.23],[0,0,(k-1)*-.35],[.7,.55,.5],as+' 花叶 '+k,'束腰纹饰',as);
 }
 // Five screens, not a full black interior shell. These stand on the altar and
 // sit behind the halo planes without overlapping rear columns.
 for(let i=0;i<5;i++){
  const x=(i-2)*5.04,as='内槽扇面墙 第'+(i+1)+'段';box(4.80,4.75,.18,'int-wallpaint',[x,4.225,-3.99],as+' 灰壁',as,'扇面墙');
  box(4.82,.16,.24,'int-carmine',[x,6.63,-3.97],as+' 压顶',as,'扇面墙压顶');
  for(const s of [-1,1])box(.12,4.75,.22,'int-carmine',[x+s*2.34,4.225,-3.98],as+' 端框 '+s,as,'扇面墙边框');
 }
 [-5.04,0,5.04].forEach((x,i)=>buddha(x,-1.55,i));rider(-10.08,true);rider(10.08,false);
 // Four attending figures per main Buddha; alternate rear tall and front low
 // figures to retain the original five-group visual hierarchy and sight lines.
 let count=0;
 for(const x of [-5.04,0,5.04])for(const s of [-1,1]){
  attendant(x+s*1.72,-1.16,count++,.98,'胁侍菩萨');attendant(x+s*1.50,.28,count++,.76,'供养菩萨');
 }
 for(const s of [-1,1]){attendant(s*1.05,.58,count++,.91,'佛前弟子');attendant(s*11.22,.25,count++,.98,'护法天王');}
 for(const x of [-10.08,10.08])for(const s of [-1,1])attendant(x+s*.95,-2.65,count++,.78,'骑兽胁侍');
 // Two seated donors/offerers modelled at the altar ends, with modest scale.
 for(const s of [-1,1]){const O={x:s*10.65,y:1.85,z:1.0,s:.43,as:s>0?'宁公遇供养人形制示意':'供养人形制示意'};part(O,seated,'int-carmine',[0,0,0],[1,1,1],'跪坐袍身','供养人彩塑');head(O,2.70,false,false);hand(O,[-.10,1.50,.40],true,'合掌');}
 // Present-day dark-red offering table and ritual set, clear of the circumambulation path.
 const table='殿内供案';box(4.8,.16,1.15,'int-carmine',[0,2.57,3.0],table+' 案面',table,'供案');
 for(const sx of [-1,1])for(const sz of [-1,1])box(.19,1.36,.19,'int-carmine',[sx*2.13,1.80,3+sz*.40],table+' 腿 '+sx+'·'+sz,table,'供案腿');
 box(4.5,.64,.10,'int-carmine',[0,2.10,3.49],table+' 前裙板',table,'供案裙板');
 for(let i=0;i<5;i++){const xx=(i-2)*.86;box(.75,.49,.045,'int-cinnabar',[xx,2.10,3.56],table+' 分格板 '+i,table,'供案分格板');}
 const bowl=loft('incense-bowl',[[0,.17,.17],[.03,.22,.22],[.12,.30,.30],[.28,.32,.32],[.32,.35,.35]],40,0);
 const O={x:0,y:2.65,z:3,s:1,as:'供案香炉'};part(O,bowl,'metal',[0,.12,0],[1,1,1],'炉身','香炉');
 for(let i=0;i<3;i++){const a=i*TAU/3;part(O,K.box(.075,.13,.075,.012),'metal',[.18*Math.cos(a),.065,.18*Math.sin(a)],[1,1,1],'炉足 '+i,'香炉');}
 for(const s of [-1,1])part(O,tube('burner-handle-'+s,[[s*.28,.22,0],[s*.47,.23,0],[s*.46,.50,0],[s*.29,.47,0]],.032,12),'metal',[0,0,0],[1,1,1],'炉耳 '+s,'香炉');
 for(const sx of [-1,1]){const O={x:sx*1.40,y:2.65,z:3,s:1,as:'供案烛台 '+sx};part(O,loft('candle-base',[[0,.18,.18],[.04,.19,.19],[.09,.12,.12],[.22,.05,.05],[.55,.05,.05],[.58,.16,.16],[.64,.16,.16]],32,0),'int-bronze',[0,0,0],[1,1,1],'烛台体','烛台');part(O,K.cylinder(.04,.04,.30,16),'int-cinnabar',[0,.79,0],[1,1,1],'烛身','烛');}
 // Inner decoration: real raised borders at supportable panels, deliberately
 // no invented narrative mural pasted over the documented Tang originals.
 for(let i=1;i<6;i++){
  const x=(P.xs[i]+P.xs[i+1])/2,as='前内槽栱眼壁 第'+i+'间';box(4.62,.72,.10,'int-wallpaint',[x,7.90,4.41],as+' 内装板',as,'栱眼壁');
  for(const y of [7.58,8.22])box(4.64,.045,.125,'int-cinnabar',[x,y,4.43],as+' 彩绘边线 '+y,as,'彩画边饰');
  for(let j=0;j<7;j++){const xx=x+(j-3)*.58;add(leaf,'int-green',[xx,7.63,4.48],[0,0,j%2?.7:-.7],[1,.9,.7],as+' 卷草叶 '+j,'卷草纹饰',as,'参照卷草装饰语汇的可识别体量；非原壁画临摹。');}
 }
 K.notes.push({module:'interior',status:'新增真实三维内装与彩塑解释模型',principalGroups:5,mainBuddhas:3,riders:2,attendants:count,donors:2,representedFigures:27,source:'五台山风景名胜区资料；2025中新社王小龙介绍；2025 China Daily 朱兴鑫内景照片；2019 Paul M.Grahn现场照片',limitations:'27个人物解释模型，不等同于现存34尊唐塑的逐像复刻。面貌、衣纹、胁侍数量配置与纹样简化；唐代壁画未用虚构人物图案替代。'});
};
})();
