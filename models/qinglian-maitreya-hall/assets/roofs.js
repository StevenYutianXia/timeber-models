/* Gu Qinglian Maitreya Hall roof: shared curved surfaces, closed layered parts. */
(function(){'use strict';window.buildPagodaRoofs=function(R,P){
const T=THREE,rr=P.roof,W=rr.eaveHalfWidth,D=rr.eaveHalfDepth,G=rr.gableHalfWidth,S=rr.hipJoinZ,rise=rr.edgeLift,start=R.parts.length,cache=new Map(),contacts=[];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const yAt=z=>rr.eaveY+(rr.ridgeY-rr.eaveY)*Math.pow(Math.max(0,1-Math.abs(z)/D),1.45);
const hipZ=x=>S+(D-S)*clamp((Math.abs(x)-G)/(W-G),0,1),xLimit=z=>G+(W-G)*clamp((Math.abs(z)-S)/(D-S),0,1);
const lift=(x,z)=>rise*Math.pow(clamp((Math.abs(x)-(W-1.5))/1.5,0,1),2)*Math.pow(clamp((Math.abs(z)-(D-1.5))/1.5,0,1),2);
const front=(x,z)=>yAt(z)+lift(x,z),side=(x,z)=>yAt(hipZ(x))+lift(x,z),height=(x,z)=>Math.abs(x)<=G?front(x,z):(Math.abs(z)>=hipZ(x)?front(x,z):side(x,z));
function add(name,g,pos,mat='wood',layer='rafter',rotation=[0,0,0]){const p=R.part({name:'屋面·'+name,geometry:g,position:pos,material:mat,category:['rafter','hipRafter','sheathing','purlin','gable','fascia'].includes(layer)?'rafters':'roof',level:3,rotation,description:'三间六椽歇山；前檐飞椽后檐无飞有文献依据。各层尺度、曲线、暗接、瓦序均为图像参照推定。',evidenceIds:['E-ARCH','E-PHOTO']});p.roofAssembly={layer,face:Math.abs(pos[0])>G?'side':pos[2]>0?'front':'rear',outward:[Math.sign(pos[0]),0,Math.sign(pos[2])],anchor:pos.slice(),observationPartition:layer==='bedding'};return p;}
const box=(n,w,h,d,x,y,z,m='wood',l='purlin',b=.004)=>add(n,R.box(w,h,d,b),[x,y,z],m,l);
const touch=(a,b,gap=0)=>{const c={a:a.name,b:b.name,axis:'y',expectedGap:gap,tolerance:.003,kind:'declared roof bearing'};contacts.push(c);P.interfaceContracts.push(c);};
function beam(n,a,b,w,d,m='wood',layer='purlin'){const av=new T.Vector3(...a),bv=new T.Vector3(...b),dir=bv.clone().sub(av),mid=av.clone().add(bv).multiplyScalar(.5),p=add(n,R.box(w,dir.length(),d,0),mid.toArray(),m,layer);const yy=dir.normalize(),zz=new T.Vector3(0,1,0);if(Math.abs(yy.dot(zz))>.99)zz.set(0,0,1);zz.addScaledVector(yy,-zz.dot(yy)).normalize();const xx=new T.Vector3().crossVectors(yy,zz);p.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(xx,yy,zz));return p;}
 function shell(pointAt,nu,nv,bottom,top){const pts=[],pos=[],uv=[],idx=[],edges=new Map();for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)pts.push(pointAt(i/nu,j/nv));const n=pts.length;
  for(const off of [top,bottom])for(const p of pts){pos.push(p[0],p[1]+(typeof off==='function'?off(p):off),p[2]);uv.push(p[0],p[2]);}
  const tri=(a,b,c)=>{const pa=pts[a],pb=pts[b],pc=pts[c],ny=(pb[2]-pa[2])*(pc[0]-pa[0])-(pb[0]-pa[0])*(pc[2]-pa[2]);if(ny<0)[b,c]=[c,b];idx.push(a,b,c,c+n,b+n,a+n);for(const [u,v] of [[a,b],[b,c],[c,a]]){const k=Math.min(u,v)+':'+Math.max(u,v);if(edges.has(k))edges.delete(k);else edges.set(k,[u,v]);}};
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,d=a+nu+1;tri(a,b,d+1);tri(a,d+1,d);}for(const [a,b] of edges.values())idx.push(b,a,a+n,b,a+n,b+n);
  const bounds=new T.Box3();for(let i=0;i<pos.length;i+=3)bounds.expandByPoint(new T.Vector3(pos[i],pos[i+1],pos[i+2]));const center=bounds.getCenter(new T.Vector3());for(let i=0;i<pos.length;i+=3){pos[i]-=center.x;pos[i+1]-=center.y;pos[i+2]-=center.z;}
  const key=nu+':'+nv+':'+pos.map(v=>Math.round(v*1e5)).join(',');if(cache.has(key))return {geometry:cache.get(key),center:center.toArray()};
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g=g.toNonIndexed();g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();cache.set(key,g);return {geometry:g,center:center.toArray()};
 }
 function patch(n,pointAt,nu,nv,bottom,top,mat,layer){const s=shell(pointAt,nu,nv,bottom,top);return add(n,s.geometry,s.center,mat,layer);}

// Seven purlin stations express six rafter bays. All kingposts use their actual bearing levels.
const stations=[-4.5,-3,-1.5,0,1.5,3,4.5],purlins=[];
for(const z of stations){const top=yAt(z)-.20,p=add('圆檩 z='+z,R.cylinder(.15,.15,Math.abs(z)>3?11.25:7.68,24),[0,top-.15,z],'darkWood','purlin',[0,0,Math.PI/2]);purlins.push(p);}
const purlin=z=>purlins.find(p=>p.position.z===z),fourTop=yAt(3)-.50,twoTop=yAt(1.5)-.50;
for(const x of P.columnXs){const main=R.parts.find(p=>p.name==='梁架·六椽栿 '+x);
const four=box('四椽栿 '+x,.34,.36,6.3,x,fourTop-.18,0);
for(const z of [-3,3]){const h=fourTop-.36-5.95,post=box('四椽栿下短柱 '+x+'/'+z,.28,h,.30,x,5.95+h/2,z);touch(main,post);touch(post,four);touch(four,purlin(z));}
const two=box('平梁 '+x,.30,.32,3.3,x,twoTop-.16,0);
for(const z of [-1.5,1.5]){const h=twoTop-.32-fourTop,post=box('平梁下短柱 '+x+'/'+z,.25,h,.26,x,fourTop+h/2,z);touch(four,post);touch(post,two);touch(two,purlin(z));}
const top=rr.ridgeY-.50,camel=add('脊下驼峰 '+x,R.extrude([[-.42,0],[.42,0],[.40,.06],[.28,.10],[.20,.24],[-.20,.24],[-.28,.10],[-.40,.06]],.30,0),[x,twoTop,0],'wood','purlin',[0,Math.PI/2,0]);touch(two,camel);
const h=top-.10-(twoTop+.24),post=box('脊下蜀柱 '+x,.25,h,.27,x,twoTop+.24+h/2,0);touch(camel,post);const cap=box('脊檩替木 '+x,.76,.10,.30,x,top-.05,0);touch(post,cap);touch(cap,purlin(0));
for(const s of [-1,1])beam('脊下叉手 '+x+'/'+s,[x,twoTop+.03,s*1.34],[x,top-.15,s*.14],.12,.12);
}
for(const z of [-4.5,4.5])for(const x of [-5.4,-1.9,1.9,5.4]){const h=yAt(z)-.50-5.95,pad=box('檐檩承托 '+x+'/'+z,.46,h,.32,x,5.95+h/2,z);const tie=R.parts.find(p=>p.name==='梁架·柱头通枋 '+z);touch(tie,pad);touch(pad,purlin(z));}
for(const sign of [-1,1]){const x=sign*5.4,top=side(x,0)-.20,bottom=top-.30,p=add('山面横檩 '+sign,R.cylinder(.15,.15,8.92,24),[x,top-.15,0],'darkWood','purlin',[Math.PI/2,0,0]);for(const z of [-3,0,3]){const pad=box('山面横檩短柱 '+sign+'/'+z,.29,bottom-5.95,.30,x,(bottom+5.95)/2,z);const tie=R.parts.find(p=>p.name==='梁架·山面通枋 '+x);touch(tie,pad);touch(pad,p);}}
// Continuous curves form each part; closed edge strips eliminate roof daylight seams.
let boards=0,bedding=0,pans=0,caps=0,rafters=0;
for(const sign of [-1,1])for(const layer of ['sheathing','bedding']){const nx=layer==='sheathing'?12:6,nv=layer==='sheathing'?22:11;
for(let j=0;j<nv;j++)for(let i=0;i<nx;i++){const a=D*j/nv,b=D*(j+1)/nv;patch((sign>0?'南':'北')+`坡${layer==='sheathing'?'望板':'灰背分区'} ${j}-${i}`,(u,v)=>{const z=sign*lerp(a,b,v),x=lerp(-xLimit(z),xLimit(z),(i+u)/nx);return[x,front(x,z),z];},layer==='sheathing'?8:16,layer==='sheathing'?6:12,layer==='sheathing'?0:.045,layer==='sheathing'?.045:.08,layer==='sheathing'?'wood':'tile',layer);layer==='sheathing'?boards++:bedding++;}
for(let j=0;j<10;j++)for(let i=0;i<16;i++){const a=lerp(G,W,j/10),b=lerp(G,W,(j+1)/10);patch((sign>0?'东':'西')+`山${layer==='sheathing'?'望板':'灰背分区'} ${j}-${i}`,(u,v)=>{const x=sign*lerp(a,b,v),z=lerp(-hipZ(x),hipZ(x),(i+u)/16);return[x,side(x,z),z];},8,8,layer==='sheathing'?0:.045,layer==='sheathing'?.045:.08,layer==='sheathing'?'wood':'tile',layer);layer==='sheathing'?boards++:bedding++;}}
for(const sign of [-1,1])for(let i=0;i<48;i++){const x=-W+(i+.5)*2*W/48,begin=Math.abs(x)<=G?0:hipZ(x);for(let j=0;j<6;j++){const a=Math.max(begin,j*D/6),b=Math.min((j+1)*D/6,sign>0?D-.72:D);if(b-a<.03)continue;patch((sign>0?'南':'北')+'坡椽 '+i+'/'+j,(u,v)=>{const xx=x+(u-.5)*.12,z=sign*lerp(a,b,v);return[xx,front(xx,z),z];},1,8,-.20,0,'wood','rafter');rafters++;}}
for(const sign of [-1,1])for(let i=0;i<42;i++){const z=-D+(i+.5)*2*D/42,begin=Math.abs(z)<=S?G:xLimit(z);for(let j=0;j<3;j++){const a=Math.max(begin,lerp(G,W,j/3)),b=lerp(G,W,(j+1)/3);if(b-a<.03)continue;patch((sign>0?'东':'西')+'山椽 '+i+'/'+j,(u,v)=>{const x=sign*lerp(a,b,v),zz=z+(u-.5)*.12;return[x,side(x,zz),zz];},1,8,-.20,0,'wood','rafter');rafters++;}}
// Four diagonal hip bearers are closed curved timber segments. Their upper
// face is the same underside datum as the ordinary rafters, including outer corners.
for(const sx of [-1,1])for(const sz of [-1,1])for(let j=0;j<12;j++){
 const a=j/12,b=(j+1)/12,dx=W-G,dz=D-S,len=Math.hypot(dx,dz);
 patch(`角梁 ${sx}/${sz}/${j}`,(u,v)=>{const t=lerp(a,b,v),cross=(u-.5)*.24,x=sx*(lerp(G,W,t)+cross*dz/len),z=sz*(lerp(S,D,t)-cross*dx/len);return[x,height(x,z),z];},1,6,-.48,-.20,'darkWood','hipRafter');
}
// Documented front flying rafters, seated under the same eave surface; no rear flight.
for(let i=0;i<48;i++){const x=-W+(i+.5)*2*W/48;patch('南檐飞椽 '+i,(u,v)=>{const z=lerp(D-.72,D,v),xx=x+(u-.5)*.11;return[xx,front(xx,z),z];},1,8,-.20,0,'wood','rafter');}
for(const sign of [-1,1])for(const axis of ['x','z']){const half=axis==='x'?W:D;for(let j=0;j<24;j++){const a=-half+2*half*j/24,b=-half+2*half*(j+1)/24;patch((axis==='x'?(sign>0?'南':'北'):(sign>0?'东':'西'))+'连檐 '+j,(u,v)=>{const cross=lerp(a,b,v),x=axis==='x'?cross:sign*(W-.04+(u-.5)*.13),z=axis==='x'?sign*(D-.04+(u-.5)*.13):cross;return[x,height(x,z),z];},1,3,-.16,0,'darkWood','fascia');}}
// Outer eave beam underside shares the bracket-top datum; the front/rear
// beams retain their curved upper surface without swallowing the replacement timber.
for(const sign of [-1,1]){
patch('出跳承檐枋 前后 '+sign,(u,v)=>{const x=lerp(-6.275,6.275,u),z=sign*(5.45+(v-.5)*.24);return[x,height(x,z),z];},24,1,p=>P.bracketTop-p[1],-.20,'darkWood','purlin');
patch('出跳承檐枋 山面 '+sign,(u,v)=>{const x=sign*(6.35+(u-.5)*.24),z=lerp(-5.30,5.30,v);return[x,height(x,z),z];},1,20,-.43,-.20,'darkWood','purlin');}
for(const sign of [-1,1])for(const z of [-4.5,-1.5,1.5,4.5]){const x=sign*6.35,top=height(x,z)-.43;if(top>6.06)box('山面出跳檐枋垫木 '+sign+'/'+z,.34,top-6.06,.35,x,(top+6.06)/2,z,'darkWood','purlin');}
const sill=yAt(S)-.20;
for(const sign of [-1,1]){const label=sign>0?'东':'西';for(let i=0;i<24;i++){const z0=-S+i*2*S/24,z1=z0+2*S/24,zc=(z0+z1)/2;add(label+'山花板 '+i,R.extrude([[-S/24,0],[S/24,0],[S/24,yAt(z0)-.02-sill],[-S/24,yAt(z1)-.02-sill]],.075,0),[sign*G,sill,zc],'darkWood','gable',[0,Math.PI/2,0]);}
beam(label+'山花下枋',[sign*G,sill-.08,-S],[sign*G,sill-.08,S],.18,.16,'darkWood','gable');for(const sz of [-1,1]){const poly=[];for(let i=0;i<=16;i++){const z=sz*S*i/16;poly.push([-z,yAt(z)+.015]);}for(let i=16;i>=0;i--){const z=sz*S*i/16;poly.push([-z,yAt(z)-.23]);}add(label+'博风板 '+sz,R.extrude(poly,.12,0),[sign*(G+.035),0,0],'darkWood','gable',[0,Math.PI/2,0]);}}
const nc=48,pitch=2*W/nc,nrows=23,course=D/nrows,panRadius=pitch*.505,capRadius=.082;
 function tileStrip(fn,axis,sign,cross,a,b,kind,name){const isPan=kind==='pan',localPitch=axis==='z'?pitch:2*D/42,localPanRadius=localPitch*.505,half=isPan?localPanRadius:capRadius,base=.091,span=b-a; if(!isPan){const outer=Math.abs(cross)+half,edge=axis==='z'?(outer<=G?0:hipZ(outer)):(outer<=S?G:xLimit(outer));if(b<edge+.001)return null;}let gpos=[],norm=[],uv=[],indices=[];const nu=12,nv=3,pts=[];
  const foot=v=>{const q=(Math.abs(v)-localPitch/2)/localPanRadius;return base+.034*q*q;};
  function profile(u,lower){const q=2*u-1,x=q*half;if(isPan)return [x,base+.034*q*q-(lower?.016:0)];const radius=lower?capRadius-.018:capRadius,xx=q*radius;return[xx,foot(xx)+Math.sqrt(Math.max(0,radius*radius-xx*xx))];}
  for(const lower of [false,true])for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const [across,up]=profile(i/nu,lower),edgeStart=axis==='z'?(Math.abs(cross+across)<=G?0:hipZ(cross+across)):(Math.abs(cross+across)<=S?G:xLimit(cross+across)),along=lerp(Math.min(b-.0001,Math.max(a,edgeStart)),b,j/nv),x=axis==='z'?cross+across:sign*along,z=axis==='z'?sign*along:cross+across;pts.push([x,fn(x,z)+up,z]);}
  const n=(nu+1)*(nv+1),edges=new Map();const tri=(a,b,c)=>{const A=pts[a],B=pts[b],C=pts[c];if((B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2])<0)[b,c]=[c,b];indices.push(a,b,c,c+n,b+n,a+n);for(const [u,v] of [[a,b],[b,c],[c,a]]){const k=Math.min(u,v)+':'+Math.max(u,v);if(edges.has(k))edges.delete(k);else edges.set(k,[u,v]);}};
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;tri(a,a+1,a+nu+2);tri(a,a+nu+2,a+nu+1);}for(const [a,b] of edges.values())indices.push(b,a,a+n,b,a+n,b+n);
  const bounds=new T.Box3();for(const p of pts)bounds.expandByPoint(new T.Vector3(...p));const center=bounds.getCenter(new T.Vector3());for(const p of pts){gpos.push(p[0]-center.x,p[1]-center.y,p[2]-center.z);uv.push(p[0],p[2]);}
  const key=kind+':'+gpos.map(v=>Math.round(v*1e5)).join(',');let g=cache.get(key);if(!g){g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(gpos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g=g.toNonIndexed();g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();cache.set(key,g);}const p=add(name,g,center.toArray(),'tile',isPan?'panTile':'capTile');p.roofAssembly.course=span;p.roofAssembly.layerThickness=isPan?.016:.018;isPan?pans++:caps++;return p;
 }

for(const sign of [-1,1])for(let i=0;i<nc;i++)for(const kind of ['pan','cap']){if(kind==='cap'&&i===nc-1)continue;const x=-W+(i+(kind==='pan'?.5:1))*pitch,begin=Math.abs(x)<=G?0:hipZ(x);for(let j=0;j<nrows;j++){const a=Math.max(j*course,begin),b=(j+1)*course;if(b-a<.025)continue;tileStrip(front,'z',sign,x,a,b,kind,(sign>0?'南':'北')+`坡${kind==='pan'?'板瓦':'筒瓦'} ${i}-${j}`);}}
const sideCols=42,sidePitch=2*D/sideCols,sideRows=13;
for(const sign of [-1,1])for(let i=0;i<sideCols;i++)for(const kind of ['pan','cap']){if(kind==='cap'&&i===sideCols-1)continue;const z=-D+(i+(kind==='pan'?.5:1))*sidePitch,begin=Math.abs(z)<=S?G:xLimit(z);for(let j=0;j<sideRows;j++){const a=Math.max(lerp(G,W,j/sideRows),begin),b=lerp(G,W,(j+1)/sideRows);if(b-a<.025)continue;tileStrip(side,'x',sign,z,a,b,kind,(sign>0?'东':'西')+`山${kind==='pan'?'板瓦':'筒瓦'} ${i}-${j}`);}}
for(const sign of [-1,1])for(const axis of ['x','z']){const half=axis==='z'?W:D,count=axis==='z'?nc:sideCols,spacing=2*half/count,dir=new T.Vector3(axis==='x'?sign:0,0,axis==='z'?sign:0),yaw=axis==='z'?(sign>0?0:Math.PI):(sign>0?Math.PI/2:-Math.PI/2);for(let i=0;i<count-1;i++){const cross=-half+(i+1)*spacing,x=axis==='z'?cross:sign*W,z=axis==='z'?sign*D:cross,y=height(x,z)+.135,p=add('檐圆瓦当 '+axis+sign+'/'+i,R.cylinder(.084,.084,.035,24),[x+dir.x*.015,y,z+dir.z*.015],'tile','eaveTile');p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);add('瓦当圈纹 '+axis+sign+'/'+i,new T.TorusGeometry(.047,.008,6,18),[x+dir.x*.037,y,z+dir.z*.037],'ridgeStone','eaveTile',[0,yaw,0]);}}
 function ridgeRun(name,fn,n=20,width=.25){for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n;patch(name+'脊座 '+i,(u,v)=>{const p=fn(lerp(a,b,v)),p0=fn(Math.max(0,lerp(a,b,v)-.001)),p1=fn(Math.min(1,lerp(a,b,v)+.001)),dx=p1[0]-p0[0],dz=p1[2]-p0[2],len=Math.hypot(dx,dz),x=p[0]+dz/len*(u-.5)*width,z=p[2]-dx/len*(u-.5)*width;return[x,p[1],z];},1,3,.06,.30,'ridgeStone','ridge');
  const A=fn(a),B=fn(b);A[1]+=.33;B[1]+=.33;beam(name+'压顶 '+i,A,B,.28,.08,'ridgeStone','ridge');
 }}

for(const sx of [-1,1])for(const sz of [-1,1]){const label=(sx>0?'东':'西')+(sz>0?'南':'北');ridgeRun(label+'垂脊',t=>[sx*G,yAt(sz*S*t),sz*S*t],14,.28);ridgeRun(label+'戗脊',t=>{const x=sx*lerp(G,W,t),z=sz*lerp(S,D,t);return[x,height(x,z),z];},18,.28);}
for(const sign of [-1,1])patch('正脊合缝灰背 '+sign,(u,v)=>{const x=lerp(-G,G,u),z=sign*.20*v;return[x,front(x,z),z];},1,4,.04,p=>rr.ridgeY+.10-front(p[0],p[2]),'tile','bedding');
for(let row=0;row<4;row++)for(let i=0;i<24;i++)box('正脊灰陶脊条 '+row+'/'+i,2*G/24+.001,.075,.37-row*.018,-G+(i+.5)*2*G/24,rr.ridgeY+.1375+row*.075,0,'ridgeStone','ridge',.003);
// Modest grey ridge end silhouettes; obscured micro-ornament is not fabricated.
const wen=R.extrude([[-.22,-.15],[.23,-.15],[.22,.10],[.35,.22],[.38,.42],[.31,.48],[.22,.38],[.13,.42],[.06,.66],[-.08,.79],[-.21,.72],[-.13,.49],[-.18,.27]],.32,.01);
for(const s of [-1,1]){const p=add('正脊端吻·轮廓推定 '+s,wen,[s*G,rr.ridgeY+.20,0],'ridgeStone','ridge',[0,s>0?Math.PI:0,0]);}
let seam=0;for(let i=0;i<=100;i++){const x=lerp(G,W,i/100),z=lerp(S,D,i/100);seam=Math.max(seam,Math.abs(front(x,z)-side(x,z)));}
P.roofDiagnostics={parts:R.parts.length-start,boards,bedding,pans,caps,rafters,contacts,checks:[{name:'hip surface seam',value:seam,pass:seam<1e-9}],profile:{eaveY:rr.eaveY,ridgeY:rr.ridgeY,halfWidth:W,halfDepth:D,gableHalfWidth:G,shoulderZ:S,cornerRise:rise},scope:'闭合独立屋面层、七檩六椽及声明支承；瓦件无实测压茬和榫卯，正脊部分被树遮挡，采用简化灰陶端吻。'};P.roofSurface=height;window.QINGLIAN_ROOF={height,front,side,yAt,hipZ,xLimit,diagnostics:P.roofDiagnostics};
};})();
