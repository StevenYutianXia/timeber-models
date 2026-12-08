/* Tiantai An / 2024 visible roof. Independent solids; metre; +Z south. */
(function(){'use strict';window.buildPagodaRoofs=function(R,P){
 const T=THREE,rr=P.roof,W=rr.eaveHalfWidth,D=rr.eaveHalfDepth,G=1.75,S=rr.hipJoinZ,rise=.38,start=R.parts.length,cache=new Map(),contacts=[];
 rr.gableHalfWidth=G;rr.edgeLift=rise;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
 const yAt=z=>rr.eaveY+(rr.ridgeY-rr.eaveY)*Math.pow(Math.max(0,1-Math.abs(z)/D),1.35);
 const hipZ=x=>S+(D-S)*clamp((Math.abs(x)-G)/(W-G),0,1),xLimit=z=>G+(W-G)*clamp((Math.abs(z)-S)/(D-S),0,1);
 const lift=(x,z)=>rise*Math.pow(clamp((Math.abs(x)-(W-1.3))/1.3,0,1),2.3)*Math.pow(clamp((Math.abs(z)-(D-1.3))/1.3,0,1),2.3);
 const front=(x,z)=>yAt(z)+lift(x,z),side=(x,z)=>yAt(hipZ(x))+lift(x,z),height=(x,z)=>Math.abs(x)<=G?front(x,z):(Math.abs(z)>=hipZ(x)?front(x,z):side(x,z));
 const evidence='E-2024：天台庵实景灰褐瓦、短正脊、黄绿琉璃双吻与中央宝瓶脊刹；构件尺度、曲率、隐蔽座口为解释性推定。';
 function add(name,g,pos,mat='wood',layer='rafter',rotation=[0,0,0]){const p=R.part({name:'屋面·'+name,geometry:g,position:pos,material:mat,category:['rafter','hipRafter','sheathing','purlin','gable','fascia'].includes(layer)?'rafters':'roof',level:3,rotation,description:evidence,evidenceIds:['E-2024']});p.roofAssembly={layer,face:Math.abs(pos[0])>G?'side':pos[2]>0?'south':'north',outward:[Math.sign(pos[0]),0,Math.sign(pos[2])],anchor:pos.slice(),observationPartition:layer==='bedding'};return p;}
 const box=(n,w,h,d,x,y,z,m='wood',l='purlin',b=.004)=>add(n,R.box(w,h,d,b),[x,y,z],m,l);
 const touch=(a,b,axis='y',gap=0)=>{const c={a:a.name,b:b.name,axis,expectedGap:gap,tolerance:.003,kind:'declared roof bearing'};contacts.push(c);P.interfaceContracts.push(c);};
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
 // Upper beam frame: the curved roof and all supporting posts use shared datums.
 const supportStations=[-3.56,-1.78,0,1.78,3.56],purlins=[];
 for(const z of supportStations){const top=yAt(z)-.20,cy=top-.14,len=Math.abs(z)>3?7.55:3.90;const p=add('圆槫 z='+z,R.cylinder(.14,.14,len,24),[0,cy,z],'darkWood','purlin',[0,0,Math.PI/2]);purlins.push(p);}
 const middleBottom=yAt(1.78)-.48;
 for(const x of P.columnXs){
  const main=R.parts.find(p=>p.name==='梁架·四椽栿 '+x);
  const flat=box('平梁 '+x,.30,.32,3.79,x,middleBottom-.16,0,'wood');
  for(const z of [-1.78,1.78]){const h=middleBottom-.32-4.92,post=box('平梁下短柱 '+x+'/'+z,.26,h,.30,x,4.92+h/2,z,'wood');if(main)touch(main,post);touch(post,flat);}
  for(const z of [-1.78,1.78])touch(flat,purlins.find(p=>p.position.z===z));
  const camel=add('脊下驼峰 '+x,R.extrude([[-.49,0],[.49,0],[.48,.06],[.34,.08],[.28,.20],[.18,.25],[-.18,.25],[-.28,.20],[-.34,.08],[-.48,.06]],.32,0),[x,middleBottom,0],'wood','purlin',[0,Math.PI/2,0]);touch(flat,camel);
  const ridgeBottom=yAt(0)-.48,capY=ridgeBottom-.10,postBottom=middleBottom+.25,post=box('脊下蜀柱 '+x,.22,capY-postBottom,.24,x,(capY+postBottom)/2,0,'wood');touch(camel,post);
  const cap=box('脊槫替木 '+x,.72,.10,.32,x,ridgeBottom-.05,0,'darkWood');touch(post,cap);touch(cap,purlins[2]);
  // Toe braces make the purlin-to-beam relation readable when the roof is removed.
  for(const sign of [-1,1])beam('上部斜撑 '+x+'/'+sign,[x,middleBottom+.06,sign*1.48],[x,ridgeBottom-.12,sign*.12],.10,.12,'darkWood','purlin');
 }
 // Main eave purlins are slightly housed into the main-beam ends; short saddles
 // close the span above the column-head ties outside those two frames.
 for(const z of [-3.56,3.56])for(const x of [-3.575,0,3.575]){
  const bottom=4.795,top=yAt(z)-.48;if(top>bottom){const pad=box('檐槫垫木 '+x+'/'+z,.43,top-bottom,.28,x,(bottom+top)/2,z,'darkWood');const tie=R.parts.find(p=>p.name===`柱头枋·${z>0?'南':'北'}檐`);if(tie)touch(tie,pad);touch(pad,purlins.find(p=>p.position.z===z));}
 }
 // Side slope inner bearers rest above the side column-head ties.
 for(const sign of [-1,1]){const x=sign*3.575,top=5.075,p=add((sign>0?'东':'西')+'山横槫',R.cylinder(.14,.14,7.36,24),[x,top-.14,0],'darkWood','purlin',[Math.PI/2,0,0]);const tie=R.parts.find(p=>p.name===`柱头枋·${sign>0?'东':'西'}山`);if(tie)touch(tie,p);}
 // Roof sheathing and bedding are fitted closed shells, sharing exact surface cuts.
 let boards=0,bedding=0,pans=0,caps=0,rafters=0;
 for(const sign of [-1,1])for(const layer of ['sheathing','bedding']){
  const nx=layer==='sheathing'?8:4,nv=layer==='sheathing'?20:10;
  for(let j=0;j<nv;j++)for(let i=0;i<nx;i++){const a=D*j/nv,b=D*(j+1)/nv;patch((sign>0?'南':'北')+`坡${layer==='sheathing'?'望板':'灰背分区'} ${j+1}-${i+1}`,(u,v)=>{const z=sign*lerp(a,b,v),x=lerp(-xLimit(z),xLimit(z),(i+u)/nx);return[x,front(x,z),z];},layer==='sheathing'?12:24,layer==='sheathing'?4:8,layer==='sheathing'?0:.04,layer==='sheathing'?.04:.075,layer==='sheathing'?'wood':'tile',layer);layer==='sheathing'?boards++:bedding++;}
  const sx=layer==='sheathing'?10:5,sz=layer==='sheathing'?12:6;
  for(let j=0;j<sx;j++)for(let i=0;i<sz;i++){const a=lerp(G,W,j/sx),b=lerp(G,W,(j+1)/sx);patch((sign>0?'东':'西')+`山${layer==='sheathing'?'望板':'灰背分区'} ${j+1}-${i+1}`,(u,v)=>{const x=sign*lerp(a,b,v),z=lerp(-hipZ(x),hipZ(x),(i+u)/sz);return[x,side(x,z),z];},layer==='sheathing'?12:24,layer==='sheathing'?4:8,layer==='sheathing'?0:.04,layer==='sheathing'?.04:.075,layer==='sheathing'?'wood':'tile',layer);layer==='sheathing'?boards++:bedding++;}
 }
 // Rafters have real timber depth. Local bearing seats share the round purlin
 // crown; hidden housing is deliberate, not an unmeasured construction detail.

 const circle=Array.from({length:13},(_,i)=>({d:.14*Math.cos(i*Math.PI/12),h:.14*Math.sin(i*Math.PI/12)})).sort((a,b)=>a.d-b.d);
 function circularTop(q){if(Math.abs(q)>.14000001)return -Infinity;for(let i=0;i<circle.length-1;i++){const a=circle[i],b=circle[i+1];if(q>=a.d-1e-8&&q<=b.d+1e-8)return lerp(a.h,b.h,clamp((q-a.d)/(b.d-a.d),0,1));}return -Infinity;}
 function bearingUpper(axis,x,z){let h=-Infinity;if(axis==='z'){for(const st of supportStations){const len=Math.abs(st)>3?7.55:3.90;if(Math.abs(x)<=len/2)h=Math.max(h,yAt(st)-.34+circularTop(z-st));}if(Math.abs(x)<=4.45&&Math.abs(Math.abs(z)-4.39)<=.06)h=Math.max(h,4.915);}else{if(Math.abs(z)<=3.68)for(const sign of [-1,1])h=Math.max(h,4.935+circularTop(x-sign*3.575));if(Math.abs(z)<=4.45&&Math.abs(Math.abs(x)-4.405)<=.06)h=Math.max(h,4.915);}return h;}
 function seatSamples(a,b,axis){const out=[a,b];for(let u=a+.05;u<b;u+=.05)out.push(u);for(const st of (axis==='z'?[0,1.78,3.56]:[3.575]))for(const c of circle){const d=st+c.d;if(d>a&&d<b)out.push(d);}for(const d of (axis==='z'?[4.33,4.45]:[4.345,4.465]))if(d>a&&d<b)out.push(d);return out.sort((a,b)=>a-b).filter((v,i,ar)=>!i||v-ar[i-1]>1e-6);}
 const nraf=34;
 for(const sign of [-1,1])for(let i=0;i<nraf;i++){
  const x=-W+(i+.5)*2*W/nraf,begin=Math.abs(x)<=G?0:hipZ(x),stops=[begin,...[1.78,3.56,4.39,D].filter(v=>v>begin+.04)];
  for(let j=0;j<stops.length-1;j++){const a=stops[j],b=stops[j+1],zs=seatSamples(a,b,'z');patch((sign>0?'南':'北')+`坡独立椽 ${i+1}-${j+1}`,(u,v)=>{const xx=x+(u-.5)*.115,z=sign*zs[Math.round(v*(zs.length-1))];return[xx,front(xx,z),z];},1,zs.length-1,p=>Math.max(-.20,bearingUpper('z',p[0],p[2])-p[1]),0,'wood','rafter');rafters++;}
 }
 for(const sign of [-1,1])for(let i=0;i<34;i++){
  const z=-D+(i+.5)*2*D/34,begin=Math.abs(z)<=S?G:xLimit(z),stops=[begin,...[3.575,4.405,W].filter(v=>v>begin+.04)];
  for(let j=0;j<stops.length-1;j++){const a=stops[j],b=stops[j+1],xs=seatSamples(a,b,'x');patch((sign>0?'东':'西')+`山独立椽 ${i+1}-${j+1}`,(u,v)=>{const x=sign*xs[Math.round(v*(xs.length-1))],zz=z+(u-.5)*.115;return[x,side(x,zz),zz];},1,xs.length-1,p=>Math.max(-.20,bearingUpper('x',p[0],p[2])-p[1]),0,'wood','rafter');rafters++;}
 }
 // A continuous outer purlin is carried by the projecting bracket replacement
 // timbers at y=4.915; the rafter seats are expressed as small fitted pads.
 for(const sign of [-1,1])for(const axis of ['x','z']){const a=axis==='x'?[-4.45,4.85,sign*4.39]:[sign*4.405,4.85,-4.45],b=axis==='x'?[4.45,4.85,sign*4.39]:[sign*4.405,4.85,4.45];beam((axis==='x'?(sign>0?'南':'北'):(sign>0?'东':'西'))+'出跳承檐枋',a,b,.12,.13,'darkWood','purlin');}
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const label=(sx>0?'东':'西')+(sz>0?'南':'北');for(let j=0;j<8;j++){const a=j/8,b=(j+1)/8;const xa=sx*lerp(G,W,a),za=sz*lerp(S,D,a),xb=sx*lerp(G,W,b),zb=sz*lerp(S,D,b);beam(label+'角梁 '+(j+1),[xa,height(xa,za)-.19,za],[xb,height(xb,zb)-.19,zb],.24,.30,'darkWood','hipRafter');}
 }
 // Exact perimeter strips remain fitted through the rising corners.
 for(const sign of [-1,1])for(const axis of ['x','z']){const half=axis==='x'?W:D;for(let j=0;j<20;j++){const a=-half+2*half*j/20,b=-half+2*half*(j+1)/20;patch((axis==='x'?(sign>0?'南':'北'):(sign>0?'东':'西'))+'檐连檐 '+j,(u,v)=>{const cross=lerp(a,b,v),x=axis==='x'?cross:sign*(W-.04+(u-.5)*.12),z=axis==='x'?sign*(D-.04+(u-.5)*.12):cross;return[x,height(x,z),z];},1,3,-.13,0,'darkWood','fascia');}}
 // Gable panels, sill and bargeboards. Their triangular outline is explicit.
 const sill=yAt(S)-.20;
 for(const sign of [-1,1]){
  const label=sign>0?'东':'西',count=26,pitch=2*S/count;
  for(let i=0;i<count;i++){const z0=-S+i*pitch,z1=z0+pitch,zc=(z0+z1)/2,profile=[[-pitch/2,0],[pitch/2,0],[pitch/2,yAt(z0)-.06-sill],[-pitch/2,yAt(z1)-.06-sill]];add(label+'山花板 '+i,R.extrude(profile,.06,0),[sign*(G-.04),sill,zc],'darkWood','gable',[0,Math.PI/2,0]);}
  beam(label+'山花下枋',[sign*G,sill-.08,-S],[sign*G,sill-.08,S],.16,.16,'darkWood','gable');
  for(const sz of [-1,1]){const poly=[];for(let i=0;i<=16;i++){const z=sz*S*i/16;poly.push([-z,yAt(z)+.02]);}for(let i=16;i>=0;i--){const z=sz*S*i/16;poly.push([-z,yAt(z)-.22]);}add(label+`博风板 ${sz}`,R.extrude(poly,.10,0),[sign*(G+.025),0,0],'darkWood','gable',[0,Math.PI/2,0]);}
 }
 // Conforming pan and cap tiles: profiles have actual thickness and are warped
 // onto the same surface used by the bedding. No floating tangent planes.
 const nc=38,pitch=2*W/nc,nrows=19,course=D/nrows,panRadius=pitch*.505,capRadius=.078;
 function tileStrip(fn,axis,sign,cross,a,b,kind,name){const isPan=kind==='pan',half=isPan?panRadius:capRadius,base=.091,span=b-a;let gpos=[],norm=[],uv=[],indices=[];const nu=12,nv=3,pts=[];
  const foot=v=>{const q=(Math.abs(v)-pitch/2)/panRadius;return base+.034*q*q;};
  function profile(u,lower){const q=2*u-1,x=q*half;if(isPan)return [x,base+.034*q*q-(lower?.016:0)];const radius=lower?capRadius-.018:capRadius,xx=q*radius;return[xx,foot(xx)+Math.sqrt(Math.max(0,radius*radius-xx*xx))];}
  for(const lower of [false,true])for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const [across,up]=profile(i/nu,lower),along=lerp(a,b,j/nv),x=axis==='z'?cross+across:sign*along,z=axis==='z'?sign*along:cross+across;pts.push([x,fn(x,z)+up,z]);}
  const n=(nu+1)*(nv+1),edges=new Map();const tri=(a,b,c)=>{const A=pts[a],B=pts[b],C=pts[c];if((B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2])<0)[b,c]=[c,b];indices.push(a,b,c,c+n,b+n,a+n);for(const [u,v] of [[a,b],[b,c],[c,a]]){const k=Math.min(u,v)+':'+Math.max(u,v);if(edges.has(k))edges.delete(k);else edges.set(k,[u,v]);}};
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;tri(a,a+1,a+nu+2);tri(a,a+nu+2,a+nu+1);}for(const [a,b] of edges.values())indices.push(b,a,a+n,b,a+n,b+n);
  const bounds=new T.Box3();for(const p of pts)bounds.expandByPoint(new T.Vector3(...p));const center=bounds.getCenter(new T.Vector3());for(const p of pts){gpos.push(p[0]-center.x,p[1]-center.y,p[2]-center.z);uv.push(p[0],p[2]);}
  const key=kind+':'+gpos.map(v=>Math.round(v*1e5)).join(',');let g=cache.get(key);if(!g){g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(gpos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g=g.toNonIndexed();g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();cache.set(key,g);}const p=add(name,g,center.toArray(),'tile',isPan?'panTile':'capTile');p.roofAssembly.course=span;p.roofAssembly.layerThickness=isPan?.016:.018;isPan?pans++:caps++;return p;
 }
 for(const sign of [-1,1])for(let i=0;i<nc;i++)for(const kind of ['pan','cap']){if(kind==='cap'&&i===nc-1)continue;const x=-W+(i+(kind==='pan'?.5:1))*pitch,begin=Math.abs(x)<=G?0:hipZ(x);for(let j=0;j<nrows;j++){const a=Math.max(j*course,begin),b=(j+1)*course;if(b-a<.025)continue;tileStrip(front,'z',sign,x,a,b,kind,(sign>0?'南':'北')+`坡${kind==='pan'?'板瓦':'筒瓦'} ${i+1}-${j+1}`);}}
 const sideCols=38,sidePitch=2*D/sideCols,sideRows=13;
 for(const sign of [-1,1])for(let i=0;i<sideCols;i++)for(const kind of ['pan','cap']){if(kind==='cap'&&i===sideCols-1)continue;const z=-D+(i+(kind==='pan'?.5:1))*sidePitch,begin=Math.abs(z)<=S?G:xLimit(z);for(let j=0;j<sideRows;j++){const a=Math.max(lerp(G,W,j/sideRows),begin),b=lerp(G,W,(j+1)/sideRows);if(b-a<.025)continue;tileStrip(side,'x',sign,z,a,b,kind,(sign>0?'东':'西')+`山${kind==='pan'?'板瓦':'筒瓦'} ${i+1}-${j+1}`);}}
 // Eave ends: low-relief rosettes observed in the dated photograph, digital
 // approximation of the readable flower rhythm, not a traced historical carving.
 const rosette=new T.TorusGeometry(.044,.008,5,14),disc=R.cylinder(.082,.082,.035,24),drip=R.extrude([[-pitch*.47,.01],[pitch*.47,.01],[pitch*.43,-.025],[pitch*.25,-.072],[0,-.086],[-pitch*.25,-.072],[-pitch*.43,-.025]],.028,0);
 for(const sign of [-1,1])for(const axis of ['x','z']){const half=axis==='z'?W:D,spacing=2*half/38,yaw=axis==='z'?(sign>0?0:Math.PI):(sign>0?Math.PI/2:-Math.PI/2),label=axis==='z'?(sign>0?'南':'北'):(sign>0?'东':'西');for(let i=0;i<38;i++){
  const cross=-half+(i+.5)*spacing,x=axis==='z'?cross:sign*W,z=axis==='z'?sign*D:cross,h=height(x,z),dir=axis==='z'?new T.Vector3(0,0,sign):new T.Vector3(sign,0,0);add(label+'檐滴水 '+i,drip,[x+dir.x*.014,h+.105,z+dir.z*.014],'tile','eaveTile',[0,yaw,0]);
  if(i===37)continue;const cc=cross+spacing/2,xx=axis==='z'?cc:sign*W,zz=axis==='z'?sign*D:cc,hh=height(xx,zz)+.13,p=add(label+'檐圆瓦当 '+i,disc,[xx+dir.x*.014,hh,zz+dir.z*.014],'tile','eaveTile');p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);add(label+'瓦当花环 '+i,rosette,[xx+dir.x*.036,hh,zz+dir.z*.036],'ridgeStone','eaveTile',[0,yaw,0]);
 }}
 // Layered tile-bar ridges, all bases fitted to the roof below them.
 function ridgeRun(name,fn,n=20,width=.25){for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n;patch(name+'脊座 '+i,(u,v)=>{const p=fn(lerp(a,b,v)),p0=fn(Math.max(0,lerp(a,b,v)-.001)),p1=fn(Math.min(1,lerp(a,b,v)+.001)),dx=p1[0]-p0[0],dz=p1[2]-p0[2],len=Math.hypot(dx,dz),x=p[0]+dz/len*(u-.5)*width,z=p[2]-dx/len*(u-.5)*width;return[x,p[1],z];},1,3,.06,.30,'ridgeStone','ridge');
  const A=fn(a),B=fn(b);A[1]+=.33;B[1]+=.33;beam(name+'压顶 '+i,A,B,.28,.08,'ridgeStone','ridge');
 }}
 for(const sx of [-1,1])for(const sz of [-1,1]){const label=(sx>0?'东':'西')+(sz>0?'南':'北');ridgeRun(label+'垂脊',t=>[sx*G,yAt(sz*S*t),sz*S*t],12,.25);ridgeRun(label+'戗脊',t=>{const x=sx*lerp(G,W,t),z=sz*lerp(S,D,t);return[x,height(x,z),z];},18,.27);}
 // Short ridge: a filled saddle closes the meeting roof planes below the bars.
 for(const sign of [-1,1])patch('正脊合缝灰背 '+sign,(u,v)=>{const x=lerp(-G,G,u),z=sign*.20*v;return[x,front(x,z),z];},1,4,.04,p=>rr.ridgeY+.10-front(p[0],p[2]),'tile','bedding');
 for(let row=0;row<5;row++)for(let i=0;i<12;i++)box(`正脊瓦条 ${row+1}-${i+1}`,2*G/12+.001,.065,.34-row*.018,-G+(i+.5)*2*G/12,rr.ridgeY+.1325+row*.065,0,'ridgeStone','ridge',.002);
 // Large paired glazed chiwen: authored curved silhouettes, jaws, eye sockets,
 // scale rows and yellow back fins. Shape is photo-interpreted, not a scan.
 function roundedProfile(points,depth,chiwen=false){const sh=new T.Shape(),n=points.length;for(let i=0;i<n;i++){const a=points[(i+n-1)%n],b=points[i],c=points[(i+1)%n],enter=[lerp(b[0],a[0],.20),lerp(b[1],a[1],.20)],exit=[lerp(b[0],c[0],.20),lerp(b[1],c[1],.20)];if(i===0)sh.moveTo(...enter);else sh.lineTo(...enter);sh.quadraticCurveTo(b[0],b[1],exit[0],exit[1]);}sh.closePath();if(chiwen){const h=new T.Path();h.absellipse(.18,1.075,.115,.048,0,Math.PI*2,false);sh.holes.push(h);const mouth=new T.Path();mouth.absellipse(.57,.955,.12,.012,0,Math.PI*2,false);sh.holes.push(mouth);}const g=new T.ExtrudeGeometry(sh,{depth:depth-.024,steps:1,bevelEnabled:true,bevelThickness:chiwen?.003:.012,bevelSize:chiwen?.003:.012,bevelSegments:2,curveSegments:5});g.translate(0,0,-depth/2+.012);return g;}
 const body=[[-.20,-.30],[-.26,.02],[-.25,.33],[-.18,.65],[-.07,.92],[.09,1.12],[.32,1.21],[.51,1.18],[.55,1.08],[.43,1.02],[.59,1.01],[.66,1.05],[.76,1.02],[.76,.94],[.63,.89],[.46,.86],[.28,.78],[.22,.63],[.29,.45],[.44,.34],[.42,.14],[.23,.10],[.19,-.30]];
 const chin=[[-.03,-.19],[.09,.03],[.22,.09],[.33,.06],[.46,-.04],[.57,.03],[.65,.17],[.70,.14],[.69,-.04],[.59,-.16],[.38,-.19],[.27,-.33],[.08,-.33]];
 for(const sign of [-1,1]){const label=sign>0?'东':'西',yaw=sign>0?Math.PI:0,base=[sign*G,rr.ridgeY+.23,0],rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);const local=(n,g,p,m='greenTile')=>{const v=new T.Vector3(...p).applyQuaternion(rot).add(new T.Vector3(...base));return add(label+'吻·'+n,g,v.toArray(),m,'ridge',[0,yaw,0]);};
  local('龙尾主体',roundedProfile(body,.33,true),[0,0,0]);local('下颌卷尾',roundedProfile(chin,.39),[0,0,0],'greenTile');
  const fin=[[-.20,-.25],[-.30,.10],[-.31,.41],[-.22,.76],[-.09,1.01],[.11,1.18],[.18,1.15],[.02,.92],[-.11,.64],[-.16,.25],[-.12,-.23]];local('黄釉背鳍',roundedProfile(fin,.36),[0,0,0],'gilt');
  for(const face of [-1,1]){
   const cheek=local('侧颊圆塑 '+face,new T.SphereGeometry(1,20,14),[.23,.68,face*.145],'greenTile');cheek.scale.set(.17,.23,.095);
   const upper=local('上吻口圆塑 '+face,new T.SphereGeometry(1,20,14),[.57,1.025,face*.11],'greenTile');upper.scale.set(.19,.040,.092);
   const jaw=local('下吻唇 '+face,new T.SphereGeometry(1,20,14),[.57,.912,face*.115],'greenTile');jaw.scale.set(.18,.025,.09);
   const muzzle=local('鼻梁起伏 '+face,new T.SphereGeometry(1,16,12),[.70,1.025,face*.098],'greenTile');muzzle.scale.set(.065,.045,.085);
   const nostril=local('鼻孔 '+face,new T.SphereGeometry(1,12,8),[.714,1.036,face*.173],'darkWood');nostril.scale.set(.019,.013,.008);
   const brow=local('眉骨 '+face,roundedProfile([[.29,1.13],[.36,1.20],[.44,1.20],[.50,1.15],[.48,1.12],[.41,1.16],[.35,1.16]],.038),[0,0,face*.20],'greenTile');
   const curl=local('嘴角卷纹 '+face,new T.TorusGeometry(.056,.013,8,20),[.35,.925,face*.178],'gilt');
   // Lower dragon-mask relief, distinctly smaller than the tall back crest.
   const mask=local('座部龙面 '+face,new T.SphereGeometry(1,18,12),[.24,.02,face*.19],'greenTile');mask.scale.set(.16,.13,.095);
   const nose=local('座部龙鼻 '+face,new T.SphereGeometry(1,16,10),[.33,-.018,face*.247],'greenTile');nose.scale.set(.11,.05,.065);
   const eye=local('座部龙眼 '+face,new T.SphereGeometry(.022,12,8),[.23,.075,face*.28],'gilt');
   for(let k=0;k<7;k++){const yy=.08+k*.125,xx=-.23+Math.max(0,yy-.37)*.18;local(`背鳍起伏 ${face}/${k}`,roundedProfile([[xx-.038,yy-.025],[xx+.045,yy-.02],[xx+.06,yy+.015],[xx-.01,yy+.044]],.020),[0,0,face*.19],'gilt');}
  }
  for(const face of [-1,1]){for(let row=0;row<7;row++)for(let col=0;col<3;col++){const yy=.02+row*.125,xx=-.13+col*.08+Math.max(0,yy-.48)*.23;local(`鳞纹 ${face}/${row}/${col}`,new T.TorusGeometry(.038,.008,5,10),[xx,yy,face*.172],(col+row)%5===0?'gilt':'greenTile');}local('眼 '+face,new T.SphereGeometry(.042,12,8),[.40,1.106,face*.18],'darkWood');local('眼眶 '+face,new T.TorusGeometry(.061,.014,6,16),[.40,1.106,face*.178],'gilt');for(let k=0;k<3;k++)local(`吻须 ${face}/${k}`,R.extrude([[.18,-.12],[.23,-.08],[.31,-.11],[.39,-.03],[.41,.05],[.38,.09],[.35,.02],[.29,-.05],[.22,-.03]],.022,0),[0,k*.05,face*.21],'gilt');}
 }
 // Small ridge beasts are visible in the 2026 frontal photograph. Only their
 // compact silhouette, pointed ears and muzzle are interpreted here.
 const beast=roundedProfile([[-.14,0],[.14,0],[.13,.11],[.18,.17],[.14,.20],[.16,.30],[.08,.25],[.035,.24],[0,.31],[-.035,.24],[-.10,.25],[-.16,.30],[-.14,.20],[-.18,.17],[-.13,.11]],.16);
 for(const sx of [-1,1])for(const sz of [-1,1]){const x=sx*lerp(G,W,.53),z=sz*lerp(S,D,.53),y=height(x,z)+.37;add(`戗脊小兽 ${sx}/${sz}`,beast,[x,y,z],'ridgeStone','ridge',[0,sz>0?0:Math.PI,0]);const muzzle=add(`戗脊小兽口鼻 ${sx}/${sz}`,new T.SphereGeometry(1,14,10),[x,y+.12,z+sz*.09],'ridgeStone','ridge');muzzle.scale.set(.08,.045,.045);}
 for(const sx of [-1,1]){const p=add('正脊小坐兽 '+sx,roundedProfile([[-.08,0],[.09,0],[.12,.05],[.06,.09],[.04,.16],[.09,.22],[.02,.25],[-.03,.20],[-.03,.12],[-.09,.08]],.10),[sx*.63,rr.ridgeY+.425,0],'ridgeStone','ridge');}
 // Central glazed finial and slender metal ties seen in the 2024 ridge close-up.
 const finY=rr.ridgeY+.425;
 function clean(g){const pos=g.attributes.position,ids=g.index?Array.from(g.index.array):Array.from({length:pos.count},(_,i)=>i),out=[];for(let i=0;i<ids.length;i+=3){const a=new T.Vector3().fromBufferAttribute(pos,ids[i]),b=new T.Vector3().fromBufferAttribute(pos,ids[i+1]),c=new T.Vector3().fromBufferAttribute(pos,ids[i+2]);if(b.sub(a).cross(c.sub(a)).length()>1e-11)out.push(ids[i],ids[i+1],ids[i+2]);}g.setIndex(out);return g;}
 add('脊刹莲瓣座',clean(new T.LatheGeometry([new T.Vector2(0,0),new T.Vector2(.16,0),new T.Vector2(.27,.09),new T.Vector2(.17,.17),new T.Vector2(.12,.30),new T.Vector2(0,.30)],24)),[0,finY,0],'greenTile','ridge');
 for(let i=0;i<8;i++){const a=i*Math.PI/4,p=add('脊刹黄釉莲瓣 '+i,R.extrude([[-.04,0],[.04,0],[.065,.16],[.02,.29],[-.02,.29],[-.065,.16]],.025,0),[Math.cos(a)*.15,finY+.12,Math.sin(a)*.15],'gilt','ridge',[0,-a,0]);}
 add('脊刹金属立杆',R.cylinder(.016,.016,1.50,12),[0,finY+1.02,0],'bronze','ridge');
 for(const [yy,r] of [[.57,.092],[.82,.065],[1.27,.075],[1.46,.045]])add('脊刹宝珠 '+yy,new T.SphereGeometry(r,18,12),[0,finY+yy,0],'gilt','ridge');
 for(const sign of [-1,1]){const curve=new T.CatmullRomCurve3([new T.Vector3(0,finY+1.25,0),new T.Vector3(sign*.85,finY+.56,0),new T.Vector3(sign*1.68,finY+.14,0)]);for(let i=0;i<20;i++)beam('脊刹拉索 '+sign+'/'+i,curve.getPoint(i/20).toArray(),curve.getPoint((i+1)/20).toArray(),.009,.009,'bronze','ridge');}
 const checks=[];let seam=0;for(let i=0;i<=100;i++){const x=lerp(G,W,i/100),z=lerp(S,D,i/100);seam=Math.max(seam,Math.abs(front(x,z)-side(x,z)));}checks.push({name:'hip surface seam',value:seam,pass:seam<1e-9});
 const propX=4.65,propZ=hipZ(propX),propMeshes=R.parts.filter(p=>p.name.includes('东南角梁')).map(p=>{const m=new T.Mesh(p.geometry,new T.MeshBasicMaterial());m.position.copy(p.position);m.quaternion.copy(p.quaternion);m.scale.copy(p.scale);m.updateMatrixWorld(true);return m;}),propHits=new T.Raycaster(new T.Vector3(propX,0,propZ),new T.Vector3(0,1,0)).intersectObjects(propMeshes),propY=propHits.length?propHits[0].point.y:null;for(const m of propMeshes)m.material.dispose();
 P.roofDiagnostics={parts:R.parts.length-start,boards,bedding,pans,caps,rafters,checks,contacts,profile:{eaveY:rr.eaveY,ridgeY:rr.ridgeY,halfWidth:W,halfDepth:D,gableHalfWidth:G,shoulderZ:S,cornerRise:rise},purlinStations:supportStations.map(z=>({z,top:yAt(z)-.20,bottom:yAt(z)-.48})),outerProps:{x:propX,z:propZ,top:propY},scope:'屋面层面连续、独立实体及声明支承；瓦序用密合分件表达，非施工压茬测绘；彩釉龙吻为实景轮廓解释。'};
 window.TIANTAI_ROOF={height,front,side,yAt,hipZ,xLimit,cache,diagnostics:P.roofDiagnostics};P.roofSurface=height;
};})();
