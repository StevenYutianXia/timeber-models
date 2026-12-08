/* Six individually authored Qinglian lower-temple figures. Photographic proportions,
   local clay partitions for study, not a scan or historic construction joints. */
(function(){'use strict';window.buildHallInterior=async function(R,P,M){
 const T=THREE,G=window.HallSculptureGeometry;if(!G)throw Error('sculpture-kernel.js missing');
 const C=P.interfaceContracts,start=R.parts.length,F=P.baseY||.60,altarY=F+.50,figures=[],contacts=[];
 const evidence='E-GOV-2024 / E-PHOTO-SCULPT：按下寺六尊现存彩塑照片解释形体、姿态与残彩；尺度和背侧细节非现场测绘。';
 function pigment(color){const c=document.createElement('canvas');c.width=c.height=256;const cx=c.getContext('2d');cx.fillStyle='#f6f4ef';cx.fillRect(0,0,256,256);let seed=1509;const rnd=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};for(let j=0;j<5000;j++){const v=145+Math.floor(rnd()*85);cx.fillStyle=`rgba(${v},${v},${v},${.025+rnd()*.07})`;cx.fillRect(rnd()*256,rnd()*256,1+rnd()*5,1+rnd()*11);}const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.wrapS=map.wrapT=T.RepeatWrapping;const m=new T.MeshStandardMaterial({color,map,roughness:.96,metalness:0});m.color.convertSRGBToLinear();return m;}
 for(const [k,c] of Object.entries({qlSkin:0xc6bda9,qlBuddhaSkin:0x987b62,qlClay:0xb8b1a0,qlAsh:0x938f82,qlBlue:0x7f8987,qlGreen:0x747c6c,qlRed:0x89766a,qlOchre:0x918574,qlHair:0x665e4f,qlBroken:0x8e7b61,qlTrim:0xb6ab94}))M[k]=pigment(c);
 const V=a=>new T.Vector3(...a),Q=a=>new T.Quaternion().setFromEuler(new T.Euler(...a));
 function add(n,g,pos,m,c='cabinets',layer='case'){const p=R.part({name:n,geometry:g,position:pos,material:m,category:c,level:4,description:evidence,evidenceIds:['E-GOV-2024','E-PHOTO-SCULPT']});p.interiorAssembly={layer,anchor:[0,F,0]};return p;}
 const box=(n,w,h,d,x,y,z,m,c='cabinets',layer='case')=>add(n,R.box(w,h,d,.003),[x,y,z],m,c,layer);
 const touch=(a,b,axis='y',gap=0)=>{const c={a:a.name,b:b.name,axis,expectedGap:gap,tolerance:.003,kind:'declared interior bearing'};C.push(c);contacts.push(c);};
 const floorTop=F+.025;
 for(let j=0;j<18;j++)for(let i=0;i<20;i++)box(`室内·灰砖地 ${j+1}-${i+1}`,.502,.025,.462,-5.04+(i+.5)*.504,F+.0125,-4.18+(j+.5)*.464,'floorStone','base','base');
 const base=box('佛坛·大坛底座',8.5,.12,5.70,0,floorTop+.06,-.95,'stone','cabinets','base');
 const waist=box('佛坛·束腰砖芯',8.24,.235,5.44,0,floorTop+.12+.1175,-.95,'grayBrick','cabinets','base');touch(base,waist);
 const cap=box('佛坛·通长石压顶',8.5,altarY-(floorTop+.355),5.70,0,(altarY+floorTop+.355)/2,-.95,'floorStone','cabinets','base');touch(waist,cap);
 for(let i=0;i<17;i++)box(`佛坛·前脸束腰压边 ${i+1}`,8.5/17-.004,.18,.075,-4.25+(i+.5)*.5,F+.27,1.895,'stone');
 // Modern low viewing rail and red offering table visible in the reference group.
 const tableTop=box('供案·深朱案面',2.90,.11,.65,0,F+.87,2.33,'redWood');
 for(const x of [-1.30,1.30])for(const z of [2.10,2.56]){const leg=box(`供案·案腿 ${x}/${z}`,.10,.79,.10,x,F+.420,z,'redWood');touch(leg,tableTop);}
 box('供案·前牙板',2.60,.25,.08,0,F+.69,2.60,'redWood');
 for(let i=0;i<5;i++)box(`供案·分格牙板 ${i+1}`,.43,.19,.018,(i-2)*.50,F+.69,2.65,'cabinet');
 for(const x of [-4.42,4.42])box('观察栏·端柱 '+x,.075,.94,.075,x,F+.47,2.96,'darkWood');
 box('观察栏·扶手',8.91,.075,.075,0,F+.90,2.96,'darkWood');
 for(let i=0;i<28;i++)box('观察栏·直棂 '+i,.032,.87,.035,-4.32+i*.32,F+.435,2.96,'redWood');
 // Geometric details are stored centred for predictable independent manipulation.
 const centered=new Map();function center(g){if(centered.has(g))return centered.get(g);g.computeBoundingBox();const c=g.boundingBox.getCenter(new T.Vector3()),v={g:g.clone().translate(-c.x,-c.y,-c.z),c};centered.set(g,v);return v;}
 function fig(d){const anchor=[d.x,altarY,d.z],rot=Q([0,d.yaw||0,0]),s=d.scale||1,names=[],parts=[],front=V([0,0,1]).applyQuaternion(rot).toArray();
  const record={id:d.id,name:d.name,role:d.role,pose:d.pose,anchor,front,height:d.height,parts:names,evidence};figures.push(record);
  function p(n,g,material,component='body',at=[0,0,0],q=new T.Quaternion()) {const c=center(g),pos=c.c.clone().applyQuaternion(q).add(V(at)).multiplyScalar(s).applyQuaternion(rot).add(V(anchor));const r=R.part({name:d.name+'·'+n,category:'statues',level:4,geometry:c.g,position:pos.toArray(),scale:[s,s,s],material,description:evidence,evidenceIds:['E-GOV-2024','E-PHOTO-SCULPT']});r.quaternion.copy(rot).multiply(q);r.sculptureAssembly={figureId:d.id,figureName:d.name,role:d.role,component,anchor:[...anchor],front:[...front],pose:d.pose,evidence};r.interiorAssembly={layer:component,anchor:[...anchor]};names.push(r.name);parts.push(r);return r;}
  const curve=(n,points,r,mat='qlAsh',component='robe',opts={})=>p(n,G.sweep(points,r,{segments:12,steps:Math.max(16,points.length*5),safeRadius:true,...opts}),mat,component);
  const loft=(n,ss,mat='qlAsh',component='robe',fold=.025)=>p(n,G.loft(ss.map(a=>({y:a[0],rx:a[1],rz:a[2],cx:a[3]||0,cz:a[4]||0})),{segments:64,steps:4,folds:{count:20,amplitude:fold}}),mat,component);
  function face(y,w,h,dep,kind='bodhisattva',skin='qlSkin',age='young'){
   for(const a of G.face({width:w,height:h,depth:dep,variant:kind,age,segments:64,rings:52})){const r=p(a.suffix,a.geometry,a.material==='sculptSkin'?skin:a.material==='sculptHair'?'qlHair':a.material,'head',[0,y,0]);if(a.suffix==='头面塑形')record.headPart=r.name;}
   return [y,w,h,dep];
  }
  function hair(head,buddha=false){const [y,w,h,dep]=head;const hg=G.loft([{y:h*.15,rx:w*.48,rz:dep*.48},{y:h*.30,rx:w*.46,rz:dep*.48},{y:h*.44,rx:w*.33,rz:dep*.36},{y:h*.50,rx:0,rz:0}],{segments:56,steps:4,folds:{count:buddha?22:30,amplitude:.045}});p('贴头发纹',hg,'qlHair','crown',[0,y,0]);if(buddha){for(let row=0;row<4;row++){const ang=.24+row*.22,rad=w*.48*Math.cos(ang),yy=y+h*.16+h*.34*Math.sin(ang);for(let j=0;j<22;j++){const a=(j+(row%2)*.5)*Math.PI*2/22;p(`螺发 ${row+1}-${j+1}`,G.ellipsoid(.029,.026,.028,10,8),'qlHair','crown',[Math.sin(a)*rad,yy,Math.cos(a)*dep*.49*Math.cos(ang)]);}}}
   p(buddha?'低肉髻':'高束髻',G.loft([{y:0,rx:w*.18,rz:dep*.18},{y:h*.13,rx:w*.22,rz:dep*.22},{y:h*.30,rx:w*.12,rz:dep*.14},{y:h*.35,rx:0,rz:0}],{segments:32,steps:4,folds:{count:20,amplitude:.05}}),'qlHair','crown',[0,y+h*.43,0]);
   if(!buddha)for(const side of [-1,1])curve('耳后垂发 '+side,[[side*w*.42,y+h*.15,-.05],[side*w*.48,y-h*.25,-.02],[side*w*.39,y-h*.48,-.12]],.025,'qlHair','crown');
  }
  function hand(n,wrist,dir,palm,scale=.8,skin='qlSkin',gesture='relaxed',side=1){const yy=V(dir).normalize(),zz=V(palm).addScaledVector(yy,-V(palm).dot(yy)).normalize(),xx=new T.Vector3().crossVectors(yy,zz),q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(xx,yy,zz));return p(n,G.hand({width:.18*scale,length:.29*scale,thickness:.055*scale,gesture,side}),skin,'hand',V(wrist).addScaledVector(yy,-.015).toArray(),q);}
  function limb(n,points,r,mat='qlSkin'){return curve(n,points,r,mat,mat==='qlSkin'?'body':'robe',{segments:20,steps:40});}
  function sole(n,x,y,z,w=.19,sz=.34,mat='qlSkin'){return p(n,G.loft([{y:0,rx:w*.7,rz:sz*.65,cz:.06},{y:.03,rx:w,rz:sz,cz:.05},{y:.10,rx:w*.9,rz:sz*.87,cz:.03},{y:.17,rx:w*.55,rz:sz*.47,cz:-.08},{y:.21,rx:w*.48,rz:sz*.40,cz:-.09}],{segments:36,steps:3}),mat,'body',[x,y,z]);}
  function lotus(n,x,z,r,h=.22){const b=p(n+'·连续座体',G.revolve([[0,r*.83],[h*.15,r],[h*.32,r],[h*.75,r*.78],[h,r*.78]],48),'qlClay','base',[x,0,z]);touch(cap,b);const g=G.loft([{y:0,rx:.045,rz:.025},{y:.07,rx:r*.22,rz:.045},{y:.17,rx:r*.25,rz:.07},{y:h*.95,rx:0,rz:0}],{segments:20,steps:3});for(let i=0;i<12;i++){const a=i*Math.PI/6;p(n+'·莲瓣 '+(i+1),g,'qlClay','base',[x+Math.sin(a)*r*.78,0,z+Math.cos(a)*r*.78],Q([-.22,a,0]));}return b;}
  // Raised contour strips are sampled on the authored body surface, avoiding free-floating ornament.
  function frontFunction(body){const m=new T.Mesh(body.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));m.position.copy(body.position);m.quaternion.copy(body.quaternion);m.scale.copy(body.scale);m.updateMatrixWorld();return(x,y)=>{const world=V([x,y,4]).multiplyScalar(s).applyQuaternion(rot).add(V(anchor));const hit=new T.Raycaster(world,V([0,0,-1]).applyQuaternion(rot)).intersectObject(m)[0];if(!hit)return null;return hit.point.clone().sub(V(anchor)).applyQuaternion(rot.clone().invert()).divideScalar(s).z;};}
  function folds(body,n,y0,y1,xMax,material='qlAsh',sag=.17){const getZ=frontFunction(body);for(let j=0;j<n;j++){const ys=y0+(y1-y0)*j/Math.max(1,n-1),pts=[];for(let k=0;k<=24;k++){const x=xMax*(k/12-1),y=ys+sag*(Math.abs(x)/xMax)**1.6,z=getZ(x,y);if(z!==null)pts.push([x,y,z-.005]);}if(pts.length>3)curve('贴体弧垂衣褶 '+j,pts,.0075,material);}}
  function flatRibbon(n,points,width,mat,thick=.024){
   // A soft, closed cloth strip: elliptical thickness, rounded taper into the host.
   // The endpoint tips are single vertices, so no overlapping end-cap triangles.
   const cv=new T.CatmullRomCurve3(points.map(V)),vs=[],fs=[],rings=[],N=48,K=12;
   for(let j=0;j<=N;j++){const t=j/N,c=cv.getPoint(t),v=cv.getTangent(t),across=new T.Vector3(v.y,-v.x,0).normalize();
    const fac=Math.pow(Math.sin(Math.PI*t),.18),ring=[];
    if(j===0||j===N)ring.push(vs.push(c.toArray())-1);
    else for(let k=0;k<K;k++){const a=k*Math.PI*2/K;ring.push(vs.push(c.clone().addScaledVector(across,Math.cos(a)*width*.5*fac).add(new T.Vector3(0,0,Math.sin(a)*thick*.5*fac)).toArray())-1);}rings.push(ring);
   }
   for(let j=0;j<N;j++){const a=rings[j],b=rings[j+1];if(a.length===1)for(let k=0;k<K;k++)fs.push([a[0],b[(k+1)%K],b[k]]);else if(b.length===1)for(let k=0;k<K;k++)fs.push([a[k],a[(k+1)%K],b[0]]);else for(let k=0;k<K;k++)fs.push([a[k],a[(k+1)%K],b[(k+1)%K],b[k]]);}
   return p(n,G.mesh(vs,fs),mat,'robe');
  }
  // Closed paired skins bridge shoulder to sleeve. The front is sampled from
  // the actual torso, sleeve and skirt surfaces; the reverse sits 14 mm into
  // its host. Unsupported spans are explicitly cloth drapes, not floating trim.
  function clothPanel(n,inner,outer,hosts,mat,drape=false){
   const a=new T.CatmullRomCurve3(inner.map(V)),b=new T.CatmullRomCurve3(outer.map(V)),project=hosts.map(frontFunction),vs=[],fs=[],attachmentVertices=[],nx=18,ny=32,count=(nx+1)*(ny+1);
   for(const offset of [.007,-.014])for(let j=0;j<=ny;j++){const t=j/ny,l=a.getPoint(t),r=b.getPoint(t);for(let i=0;i<=nx;i++){const u=i/nx,c=l.clone().lerp(r,u),hits=project.map(fn=>fn(c.x,c.y)).filter(z=>z!==null);const innerHits=drape?project.map(fn=>fn(l.x,l.y)).filter(z=>z!==null):[];const z=drape?((innerHits.length?Math.max(...innerHits):l.z)*(1-u)+r.z*u+.018*Math.sin(Math.PI*u)):(hits.length?Math.max(...hits):c.z);const xyz=[c.x,c.y,z+offset];vs.push(xyz);if(i===0&&hits.length)attachmentVertices.push(xyz);}}
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*(nx+1)+i,d=k+nx+1;fs.push([k,k+1,d+1,d],[k+count,d+count,d+1+count,k+1+count]);}
   const edge=[];for(let i=0;i<=nx;i++)edge.push(i);for(let j=1;j<=ny;j++)edge.push(j*(nx+1)+nx);for(let i=nx-1;i>=0;i--)edge.push(ny*(nx+1)+i);for(let j=ny-1;j>0;j--)edge.push(j*(nx+1));for(let i=0;i<edge.length;i++){const k=edge[i],q=edge[(i+1)%edge.length];fs.push([q,k,k+count,q+count]);}
   const g=G.mesh(vs,fs).toNonIndexed();g.computeVertexNormals();const panel=p(n,g,mat,'robe');panel.clothHosts=hosts.map(h=>h.name);panel.clothThickness=.021;panel.clothAttachmentWitnesses=attachmentVertices.map(v=>V(v).multiplyScalar(s).applyQuaternion(rot).add(V(anchor)).toArray());panel.clothFront=front;return panel;
  }
  function chestDrape(body){
   const getZ=frontFunction(body),vs=[],fs=[],nx=32,ny=18,count=(nx+1)*(ny+1);
   for(const off of [.012,-.005])for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=-.56+1.12*i/nx,low=1.84,high=2.07+.60*Math.pow(Math.abs(x)/.56,1.6),y=low+(high-low)*j/ny,z=getZ(x,y);vs.push([x,y,(z===null?.32:z)+off]);}
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,d=a+nx+1;fs.push([a,b,d+1,d],[a+count,d+count,d+1+count,b+count]);}
   const edge=[];for(let i=0;i<=nx;i++)edge.push(i);for(let j=1;j<=ny;j++)edge.push(j*(nx+1)+nx);for(let i=nx-1;i>=0;i--)edge.push(ny*(nx+1)+i);for(let j=ny-1;j>0;j--)edge.push(j*(nx+1));for(let i=0;i<edge.length;i++){const a=edge[i],b=edge[(i+1)%edge.length];fs.push([b,a,a+count,b+count]);}
   const clothGeometry=G.mesh(vs,fs).toNonIndexed();clothGeometry.computeVertexNormals();const drape=p('胸前U形袈裟衣片',clothGeometry,'qlAsh','robe');
   for(let row=0;row<5;row++){const pts=[];for(let i=0;i<=32;i++){const x=-.54+1.08*i/32,y=2.065-row*.053+.60*Math.pow(Math.abs(x)/.56,1.6),z=getZ(x,y);if(z!==null)pts.push([x,y,z+.014]);}curve('胸前顺体褶线 '+row,pts,.0065,'qlClay');}return drape;
  }
  if(d.role==='principal'){
   const bs=p('方形连续座基',R.box(2.20,.25,1.55,.008),'qlClay','base',[0,.125,-.12]);touch(cap,bs);
   const chair=p('座后支承',R.box(1.74,1.20,.70,.008),'qlClay','base',[0,.85,-.36]);touch(bs,chair);
   const body=loft('垂足袈裟连续衣身',[[.25,.83,.43,0,.21],[.38,.90,.46,0,.18],[.78,.99,.47,0,.13],[1.32,1.02,.46,0,.05],[1.56,.81,.43,0,0],[1.83,.64,.39],[1.95,.63,.39]],'qlAsh');touch(bs,body);
   const torso=loft('袒胸至颈项连续塑形',[[1.82,.63,.38],[2.1,.62,.38],[2.47,.67,.35],[2.72,.60,.30],[2.85,.30,.23],[2.93,.21,.19],[3.05,.19,.18],[3.14,.17,.16]],'qlBuddhaSkin','body',0);chestDrape(torso);
   const head=face(3.29,.63,.77,.56,'buddha','qlBuddhaSkin');hair(head,true);
   for(const sign of [-1,1]){const ls=lotus('垂足莲台 '+sign,sign*.80,.70,.37,.25);const foot=sole('垂足脚掌 '+sign,sign*.80,.25,.65,.18,.32,'qlClay');touch(ls,foot);limb('垂足小腿 '+sign,[[sign*.80,.42,.47],[sign*.78,.82,.48],[sign*.77,1.24,.44]],[.17,.19,.23],'qlClay');p('膝头衣片 '+sign,G.ellipsoid(.29,.39,.24,36,24),'qlClay','robe',[sign*.77,1.27,.40]);}
   folds(body,15,.38,1.65,.73,'qlClay',.29);
   // The U-shaped closed cloth skin carries the shoulder folds; no detached thick straps.
   limb('右裸臂说法',[[ -.51,2.64,.03],[-.88,2.18,.15],[-1.10,2.33,.39],[-1.22,2.54,.48]],[.20,.16,.12,.08],'qlBuddhaSkin');
   hand('右手说法五指',[-1.22,2.54,.48],[-.65,.5,.10],[0,0,1],1.15,'qlBuddhaSkin','open',-1);
   limb('左搭膝袖臂',[[.51,2.63,0],[.78,2.18,.12],[.82,1.75,.39],[.79,1.57,.60]],[.21,.20,.15,.10],'qlAsh');hand('左手膝上五指',[.79,1.57,.60],[0,-1,.10],[0,0,1],1.08,'qlBuddhaSkin');
   record.height=3.90;record.reference='主尊含座通高3.90m见来源图注；模型轮廓近似，非测量';
  }else if(d.role==='bodhisattva'){
   const side=d.x<0?-1:1,seat=p('八角座底',new T.CylinderGeometry(.77,.84,.23,8,1,false),'qlClay','base',[0,.115,0]);touch(cap,seat);
   for(const x of [-.59,.59]){const leg=p('座侧承托 '+x,R.box(.19,.61,.66,.01),'qlClay','base',[x,.535,-.05]);touch(seat,leg);}
   const slab=p('座上承面',R.box(1.55,.18,1.12,.015),'qlClay','base',[0,.93,-.04]);
   const robe=loft('半跏游戏坐裙',[[1.02,.66,.47],[1.12,.78,.49],[1.29,.69,.46],[1.42,.43,.32],[1.62,.39,.29],[1.76,.37,.28]],d.x<0?'qlGreen':'qlRed');touch(slab,robe);
   const chest=loft('袒胸连续塑形',[[1.75,.37,.28],[1.99,.42,.29],[2.13,.38,.25],[2.23,.20,.17],[2.32,.16,.15],[2.40,.14,.13]],'qlSkin','body',0);
   const head=face(2.51,.46,.59,.43,'bodhisattva');hair(head,false);
   // One thigh lies across the seat; the other leg hangs down to its own foot pad.
   limb('横盘膝腿',[[side*.54,1.15,.14],[0,1.18,.42],[-side*.53,1.13,.42]],[.23,.20,.15],d.x<0?'qlGreen':'qlRed');
   const sg=G.loft([{y:0,rx:.075,rz:.15},{y:.04,rx:.10,rz:.18},{y:.10,rx:.085,rz:.15},{y:.15,rx:.05,rz:.09}],{segments:28,steps:3});p('横盘外露足掌',sg,'qlSkin','body',[-side*.57,1.08,.51],Q([0,0,side*.7]));
   limb('垂足腿身',[[side*.53,1.10,.45],[side*.58,.71,.49],[side*.59,.25,.58]],[.21,.18,.105],d.x<0?'qlBlue':'qlAsh');
   const fp=p('垂足石垫',R.box(.40,.075,.55,.015),'qlClay','base',[side*.59,.0375,.67]);touch(cap,fp);const foot=sole('垂足五趾足掌',side*.59,.075,.68,.13,.23);touch(fp,foot);
   // Draped narrow garments are closed, broad, cloth-like strips. No metal armor.

   for(let k=0;k<5;k++){const yy=1.05-k*.055,pts=[];for(let j=0;j<=20;j++){const x=-.65+j*.065;pts.push([x,yy-.12*(1-(x/.65)**2),.46+.03*Math.sin(j/20*Math.PI)]);}flatRibbon('前垂裙层 '+k,pts,.065,['qlRed','qlTrim','qlBlue','qlTrim','qlOchre'][k],.025);}
   folds(robe,5,1.28,1.75,.35,side<0?'qlOchre':'qlAsh');
   const wrist=[-.27,1.95,.52];const raisedArm=limb('右上举手臂',[[-.34,2.10,.05],[-.55,1.74,.20],[-.43,1.70,.37],wrist],[.12,.13,.085,.06],'qlOchre');hand('右手胸前五指',wrist,[.2,1,0],[0,0,1],.8,'qlSkin');
   let otherArm;if(side<0){otherArm=limb('左抚膝臂',[[.35,2.08,.04],[.53,1.65,.20],[.49,1.35,.45]],[.14,.13,.055],'qlOchre');hand('左手落膝',[.49,1.35,.45],[.2,-1,.25],[0,0,1],.85,'qlSkin');}else{otherArm=limb('左托掌臂',[[.34,2.10,.04],[.62,1.67,.15],[.22,1.52,.43]],[.14,.12,.06],'qlOchre');hand('左掌腹前',[.22,1.52,.43],[-1,0,0],[0,1,0],.85,'qlSkin');}
   for(const q of [-1,1]){
    const inner=[[q*.17,2.22,.12],[q*.28,2.10,.20],[q*.32,1.88,.23],[q*.34,1.60,.30],[q*.49,1.12,.43]];
    const outer=[[q*.39,2.13,.20],[q*.51,1.99,.31],[q*.57,1.76,.36],[q*.56,1.43,.43],[q*.69,1.09,.48]];
    clothPanel('连续肩袖衣片 '+q,inner,outer,[chest,robe],q===side?(side<0?'qlGreen':'qlRed'):'qlOchre',true);
    // Narrow edge below the seat hangs continuously from the full shoulder cloth.
    flatRibbon('肩衣垂缘 '+q,[[q*.60,1.14,.45],[q*.63,.87,.53],[q*.60,.59,.60],[q*.57,.34,.60]],.10,'qlOchre',.021);
   }
   // Restrained paired necklaces follow the exposed chest surface.
   const zAt=frontFunction(chest);for(let row=0;row<2;row++){const pts=[];for(let j=0;j<=24;j++){const x=.28*(j/12-1),y=2.15-(.16+row*.08)*Math.sin(j/24*Math.PI),z=zAt(x,y);if(z!==null)pts.push([x,y,z+.008]);}curve('胸前璎珞 '+row,pts,.009,'qlOchre','jewelry');}
   // Animal support appears as a small head under a throne; never a whole mount.
   if(side<0){p('座下白象头',G.ellipsoid(.23,.24,.25,32,24),'qlClay','base',[0,.46,.40]);for(const e of [-1,1])p('白象耳 '+e,G.ellipsoid(.15,.19,.05,24,18),'qlClay','base',[e*.23,.49,.48]);curve('白象鼻',[[0,.47,.60],[0,.31,.71],[.12,.24,.80],[.19,.30,.77]],[.085,.07,.05,.035],'qlClay','base');for(const e of [-1,1])curve('白象牙 '+e,[[e*.10,.38,.59],[e*.14,.35,.72],[e*.19,.39,.76]],[.025,.018,.002],'qlClay','base');}
   else {p('座下狮头',G.ellipsoid(.25,.25,.23,32,24),'qlOchre','base',[0,.47,.42]);p('狮口吻',G.ellipsoid(.18,.10,.11,24,16),'qlClay','base',[0,.40,.63]);for(const e of [-1,1]){p('狮目 '+e,G.ellipsoid(.035,.026,.016,16,10),'sculptEye','base',[e*.10,.52,.63]);p('狮耳 '+e,G.ellipsoid(.065,.07,.03,20,12),'qlOchre','base',[e*.19,.63,.48]);}curve('狮颌线',[[-.14,.37,.68],[0,.32,.70],[.14,.37,.68]],.018,'qlBroken','base');}
   record.height=side<0?2.98:2.83;
  }else if(d.role==='disciple'){
   const seat=lotus('足下圆座',0,0,.34,.10),foot=sole('僧履',0,.10,.03,.21,.20,'qlOchre');touch(seat,foot);
   const robe=loft('通体袈裟',[[.16,.31,.23],[.30,.33,.25],[.65,.28,.22],[1.0,.27,.22],[1.37,.34,.22],[1.58,.37,.23],[1.69,.21,.16],[1.79,.13,.12]],'qlRed');
   loft('颈项',[[1.72,.13,.12],[1.87,.13,.12]],'qlSkin','body',0);face(2.04,.35,.47,.33,'disciple','qlSkin',d.age);
   clothPanel('袈裟单向交领',[[-.22,1.68,.15],[-.18,1.42,.22],[.03,1.15,.24],[.17,.91,.20]],[[ -.32,1.63,.14],[-.29,1.37,.20],[-.06,1.10,.24],[.07,.85,.23]],[robe],'qlOchre');
   // Reference-visible patchwork is confined to one side, without an invented X.
   for(let row=0;row<4;row++){const yy=1.35-row*.245;clothPanel('袈裟田相拼块 '+row,[[.08,yy,.23],[.08,yy-.205,.23]],[[.25,yy,.17],[.24,yy-.205,.19]],[robe],row%2?'qlOchre':'qlGreen');}
   folds(robe,6,.35,1.31,.22,'qlOchre');
   const y=d.age==='elder'?1.38:1.12;limb('右袖弯臂',[[-.26,1.56,0],[-.42,1.28,.16],[-.12,y,.33]],[.15,.14,.06],'qlRed');limb('左袖弯臂',[[.26,1.56,0],[.42,1.27,.16],[.12,y+.035,.33]],[.15,.14,.06],'qlGreen');hand('右搭手',[-.12,y,.33],[1,.1,0],[0,1,0],.64);hand('左搭手',[.12,y+.035,.33],[-1,0,0],[0,1,0],.64);record.height=2.64;
  }else{
   const b=lotus('残供养莲台',0,0,.40,.28);
   const torso=loft('蹲式连续躯干',[[.28,.22,.18],[.44,.25,.20],[.65,.20,.15],[.83,.24,.16],[.93,.19,.13],[1.0,.095,.09]],'qlSkin','body');touch(b,torso);
   limb('右跪腿',[[-.12,.50,.02],[-.22,.31,.22],[-.20,.28,.38]],[.13,.14,.12],'qlClay');limb('左屈膝腿',[[.14,.49,.05],[.28,.69,.26],[.29,.34,.39]],[.13,.14,.10],'qlClay');
   loft('裙腰残彩',[[.37,.22,.18],[.48,.23,.18],[.55,.22,.17]],'qlRed');loft('腰束青带',[[.54,.22,.17],[.60,.215,.17]],'qlBlue');
   const headStart=parts.length;face(1.12,.24,.30,.23,'bodhisattva');hair([1.12,.24,.30,.23]);
   // Torso remains visible from the front; the face turns toward the principal.
   const headPivot=V([0,1.12,0]).multiplyScalar(s).applyQuaternion(rot).add(V(anchor)),headTurn=Q([0,.85,0]);
   for(const h of parts.slice(headStart)){h.position.sub(headPivot).applyQuaternion(headTurn).add(headPivot);h.quaternion.premultiply(headTurn);}
   record.headYawOffset=.85;
   // Existing damage retained: right arm absent at shoulder, left wrist stops blunt.
   p('右肩残断面',G.ellipsoid(.08,.10,.025,24,16),'qlBroken','body',[-.22,.85,.08],Q([0,-.8,0]));
   limb('左残臂',[[.20,.85,.01],[.29,.70,.14],[.20,.66,.27]],[.085,.075,.055],'qlSkin');p('左腕残断面',G.ellipsoid(.052,.050,.014,24,16),'qlBroken','body',[.20,.66,.28]);
   flatRibbon('胸前斜披带',[[-.12,.92,.12],[-.03,.72,.17],[.16,.49,.19]],.065,'qlOchre',.016);record.height=1.33;record.damage='右臂全缺、左手掌缺：保留现状，不补肢。';
  }
  const bounds=new T.Box3();for(const r of parts)bounds.union(r.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().compose(r.position,r.quaternion,r.scale)));record.modelBounds={min:bounds.min.toArray(),max:bounds.max.toArray()};record.actualModelHeight=bounds.max.y-bounds.min.y;
 }
 fig({id:'QL-01',name:'中央垂足弥勒主尊',role:'principal',pose:'pendant-feet teaching',x:0,z:-1.65,height:3.90});
 fig({id:'QL-02',name:'观者左普贤菩萨',role:'bodhisattva',pose:'half-seated inward',x:-2.85,z:-.10,yaw:.27,height:2.98});
 fig({id:'QL-03',name:'观者右文殊菩萨',role:'bodhisattva',pose:'half-seated inward',x:2.85,z:-.10,yaw:-.27,scale:.96,height:2.83});
 fig({id:'QL-04',name:'观者左阿难',role:'disciple',pose:'hands at abdomen',x:-1.71,z:-2.05,yaw:.12,scale:1.15,age:'young',height:2.64});
 fig({id:'QL-05',name:'观者右迦叶',role:'disciple',pose:'hands at chest',x:1.71,z:-2.05,yaw:-.12,scale:1.15,age:'elder',height:2.64});
 fig({id:'QL-06',name:'观者左供养菩萨残像',role:'donor',pose:'one knee crouched damaged arms',x:-1.38,z:-.15,yaw:.50,height:1.33});
 // Exposed framing belongs to the interior experience, without invented ceiling.
 for(const p of R.parts)if(['beams','brackets','rafters'].includes(p.category)&&!p.interiorAssembly)p.interiorAssembly={layer:p.category==='rafters'?'rib':'tie',anchor:[0,F,0]};
 P.sculptureDiagnostics={figures,figureCount:6,parts:R.parts.slice(start).filter(p=>p.category==='statues').length,knownLimits:'人物为照片参照的独立建模。面部、袈裟和饰纹非扫描；主尊通高3.90m、菩萨2.98/2.83m等图注为参考非测量，原像损伤保留而未推补。'};
 P.interiorDiagnostics={parts:R.parts.length-start,statues:6,ceiling:false,altarTop:altarY,contacts,sculptureDimensions:figures.map(f=>({name:f.name,referenceHeight:f.height,modelHeight:f.actualModelHeight})),limits:'无藻井，无背光；佛坛位置尺度、案几细纹及隐蔽接头为建模推定。衣纹与头面是照片支持下的程序化近似，残彩不是颜料检测值。'};
};})();
