/* Four-slope roof; every ceramic and timber unit retains independent identity.
   Metres, +Y up. Survey-sized banwa modules; curves and ornaments are interpretive. */
(function(){
'use strict';
function classifyRoof(parts,sides,P){
  const levels={圆椽:'椽',大角梁:'椽',子角梁:'椽',重唇檐瓦:'檐头',檐瓦珠纹:'珠纹',垂脊叠瓦:'脊瓦',正脊叠瓦:'脊瓦',脊筒瓦:'脊盖',鸱尾:'脊饰',鸱尾羽纹:'脊饰',鸱尾眼纹:'脊饰',火珠座:'脊饰',火珠:'脊饰',火焰:'脊饰'};
  for(const p of parts){
    if(p.meta.roof)continue;
    const side=sides.findIndex(side=>p.name.startsWith(side)||p.assembly.startsWith(side));
    const {x,z}=p.base;
    const u=side===0?x:side===1?-x:side===2?-z:side===3?z:x;
    const t=side===0?z/P.roofHalfDepth:side===1?-z/P.roofHalfDepth:P.roofProfile.hipRunAtWidth(Math.abs(x))/P.roofHalfDepth;
    const level=levels[p.type]||'脊饰';
    p.meta.roof={system:'屋面',level,side,slope:side<0?p.assembly:sides[side],u,t,kind:level==='珠纹'||p.type.includes('纹')?'纹饰的数字观察分件':'构件'};
    if(side>=0 && ['圆椽','檐瓦珠纹','重唇檐瓦'].includes(p.type)){
      const pitch=p.type==='圆椽'?.35:.525;
      p.meta.roof.column=Math.round(u/pitch);
      if(p.type==='圆椽'){const run=Number(p.name.match(/—([\d.]+)m/)?.[1]);p.meta.roof.row=P.roofProfile.purlinRuns.findIndex(z=>Math.abs(z-run)<.001)+1;}
    }
  }
}
const roofContexts=new WeakMap();
function context(parts){
  if(!roofContexts.has(parts)){
    const b=new THREE.Box3();for(const p of parts)b.expandByPoint(p.base);
    roofContexts.set(parts,{centre:b.getCenter(new THREE.Vector3()),whole:parts.length>1200});
  }
  return roofContexts.get(parts);
}
const stack={槫:0,椽:.35,望板:1.00,瓦泥:1.65,仰瓦:2.30,覆瓦:2.94,檐头:3.12,珠纹:3.38,脊瓦:4.4,脊盖:5.8,脊饰:7.0};
function lift(p,parts){
  const level=p.meta.roof?.level||'槫',{whole}=context(parts);
  const h=stack[level]||0;
  const course=p.type.endsWith('脊叠瓦')?Number(p.name.match(/叠瓦 (\d+)\//)?.[1]||0):0;
  return new THREE.Vector3(0,(whole?1.65:1)*h + course*.09,0);
}
function scatter(p,parts){
  const {centre,whole}=context(parts),v=p.base.clone().sub(centre);
  if(whole){
    // Enlarge row and lane pitch independently of each roof bed's vertical lift.
    // This opens a visible gap between adjacent .50 m tiles with their original lap intact at zero.
    v.multiply(new THREE.Vector3(.63,0,.72));
    const side=p.meta.roof?.side;
    if(side===0)v.z+=1.7;if(side===1)v.z-=1.7;if(side===2)v.x+=1.7;if(side===3)v.x-=1.7;
  }else v.multiply(new THREE.Vector3(.88,0,.85));
  return v;
}
window.FoguangRoofDetail={
  all:K=>K.parts.filter(p=>p.meta.roof||p.type==='槫'),
  sample:K=>K.parts.filter(p=>{
    if(p.type==='槫')return p.name.includes('前檐檐槫')&&Math.abs(p.base.x)<1;
    const r=p.meta.roof;if(!r||r.side!==0)return false;
    if(r.level==='檐头'||r.level==='珠纹')return r.column===0;
    if(r.level==='椽')return p.type==='圆椽'&&r.t>.86&&Math.abs(r.u)<=2.11;
    if(r.level==='望板'||r.level==='瓦泥')return r.row>=23&&Math.abs(r.u)<2.65;
    return (r.level==='仰瓦'||r.level==='覆瓦')&&r.row>=32&&Math.abs(r.u)<=2.11;
  }),
  lift,scatter,offset:(p,parts)=>lift(p,parts).add(scatter(p,parts))
};
window.buildRoof=function(K,P){
 const T=THREE,W=P.roofHalfWidth,D=P.roofHalfDepth,R=P.ridgeHalf;
 const note='依据梁思成《记五台山佛光寺建筑》；屋面曲线及纹饰为参数化近似';
 let serial=0; const counts={tile:0,rafter:0,board:0,ridge:0,ornament:0};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function H(t){return P.roofProfile.height(t*D);}
 function B(t){return P.roofProfile.hipHalfWidth(t*D);}
 function pnt(side,u,t){
   const v=clamp(t,0,1.025), b=side<2?B(v):Math.max(.01,D*v), lift=P.roofProfile.cornerLift(v)*Math.pow(Math.min(1.02,Math.abs(u)/b),8);
   if(side===0)return new T.Vector3(u,H(v)+lift,D*v);
   if(side===1)return new T.Vector3(-u,H(v)+lift,-D*v);
   if(side===2)return new T.Vector3(B(v),H(v)+lift,-u);
   return new T.Vector3(-B(v),H(v)+lift,u);
 }
 function frame(side,u,t){
   const pos=pnt(side,u,t), e=.0001;
   const x=pnt(side,u+e,t).sub(pnt(side,u-e,t)).normalize();
   const z=pnt(side,u,t+e).sub(pnt(side,u,t-e)).normalize();
   const y=z.clone().cross(x).normalize(); x.copy(y).cross(z).normalize();
   return {pos,x,y,z,q:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))};
 }
 const firstRoofPart=K.parts.length;
 const sides=['前檐西坡','后檐东坡','南山坡','北山坡'];
 function meta(name,layer,type,assembly,support,ex){return {name:name+' · '+(++serial),layer,type,assembly,description:note,evidence:'参数化近似',support:support||'椽望与槫架',explode:ex||[0,0,0]};}
 function put(g,mat,f,offset,scale,m){const p=f.pos.clone().addScaledVector(f.y,offset);return K.add(g,mat,p.toArray(),f.q,scale||[1,1,1],m);}
 // A thick closed profile extruded along local Z, with a 5.7 cm shingle lap ramp (35 mm ceramic clearance).
 function sectionTile(kind){return K.geometry('banwa-'+kind,()=>{
   const pts=[],n=12,w=.155,th=.035,L=.50;
   if(kind==='pan'){
     for(let i=0;i<=n;i++){const x=-w+2*w*i/n;pts.push(new T.Vector2(x,.055*(x/w)**2));}
     for(let i=n;i>=0;i--){const x=-w+2*w*i/n;pts.push(new T.Vector2(x,.055*(x/w)**2-th));}
   }else if(kind==='cover'){
     for(let i=0;i<=n;i++){const x=-w+2*w*i/n;pts.push(new T.Vector2(x,.145-.055*(x/w)**2));}
     for(let i=n;i>=0;i--){const x=-w+2*w*i/n;pts.push(new T.Vector2(x,.145-.055*(x/w)**2-th));}
   }else{
     for(let i=0;i<=n;i++){const a=Math.PI*i/n;pts.push(new T.Vector2(.17*Math.cos(a),.17*Math.sin(a)));}
     for(let i=n;i>=0;i--){const a=Math.PI*i/n;pts.push(new T.Vector2(.135*Math.cos(a),.135*Math.sin(a)));}
   }
   const s=new T.Shape(pts),g=new T.ExtrudeGeometry(s,{depth:L,bevelEnabled:true,bevelThickness:.002,bevelSize:.002,bevelSegments:1,steps:1,curveSegments:1});
   g.translate(0,0,-L/2);const a=g.attributes.position;
   for(let i=0;i<a.count;i++){const z=a.getZ(i);a.setY(i,a.getY(i)+(kind==='cap'?0:.057)*(z/L+.5));}
   a.needsUpdate=true;g.computeVertexNormals();return g;
 });}
 function panelSolid(footprint){
   const key='roof-panel:'+JSON.stringify(footprint);
   return K.geometry(key,()=>{
     const positions=[],uv=[];
     const vertex=(i,height)=>{const [u,v]=footprint[i];positions.push(u,height,v);uv.push(u+.5,v+.5);};
     // In X/Z plan the outline runs counterclockwise, so the top cap
     // reverses the winding. Side faces use the same boundary vertices.
     for(let k=1;k<footprint.length-1;k++){
       vertex(0,.5);vertex(k+1,.5);vertex(k,.5);
       vertex(0,-.5);vertex(k,-.5);vertex(k+1,-.5);
     }
     for(let i=0;i<footprint.length;i++){
       const j=(i+1)%footprint.length;
       vertex(i,-.5);vertex(i,.5);vertex(j,.5);
       vertex(i,-.5);vertex(j,.5);vertex(j,-.5);
     }
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
     g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
   });
 }
 const apexJobs=[];
 const pan=sectionTile('pan'),cover=sectionTile('cover'),cap=sectionTile('cap');
 const nr=35, pitch=.525;
 for(let side=0;side<4;side++){
   for(let row=0;row<nr;row++){
     const t=(row+.5)/nr, available=(side<2?B(t):D*t)-.17;
     if(available<.14)continue;
     const lo=Math.ceil(-available/pitch),hi=Math.floor(available/pitch);
     for(let col=lo;col<=hi;col++){
       const u=col*pitch, f=frame(side,u,t), mat=((row*13+col*7+side*11)%19===0)?'tileDark':'tile';
       const assembly=sides[side]+'·顺坡瓦陇 '+col;
       const lower=meta(sides[side]+' 仰瓪瓦 '+(row+1)+'/'+col,'roof','仰瓪瓦',assembly,'望板上瓦泥');
       lower.roof={system:'屋面',slope:sides[side],side,row:row+1,column:col,t,u,level:'仰瓦',kind:'瓦件'};
       put(pan,mat,f,0,null,lower);counts.tile++;
       if(u+pitch*.5<available){
         const upper=meta(sides[side]+' 覆瓪瓦 '+(row+1)+'/'+col,'roof','覆瓪瓦',assembly,'相邻仰瓪瓦搭接');
         upper.roof={...lower.roof,level:'覆瓦',u:u+pitch*.5};
         put(cover,mat,frame(side,upper.roof.u,t),0,null,upper);counts.tile++;
       }
     }
   }
   // Fit one full-width board course to both hip lines. Outer boards widen
   // down the roof. Their upper width is a multiple of the transverse run,
   // so all regular hip-cut boards can reuse the same normalized solid.
   for(let row=0;row<25;row++){
     const a=row/25,b=(row+1)/25,t=(a+b)/2;
     const halfTop=side<2?B(a):D*a, halfBottom=side<2?B(b):D*b;
     const flare=halfBottom-halfTop, divisions=Math.max(1,Math.ceil(2*halfTop/2.4));
     const edgeW=divisions===1?2*halfTop:divisions===2?halfTop:4*flare;
     const interiorW=divisions>2?(2*halfTop-2*edgeW)/(divisions-2):0;
     let left=-halfTop;
     for(let k=0;k<divisions;k++){
       const lowerLeft=k===0?-halfBottom:left;
       const width=k===0||k===divisions-1?edgeW:interiorW;
       const right=left+width,lowerRight=k===divisions-1?halfBottom:right;
       const u=(left+right+lowerLeft+lowerRight)/4;
       const f=frame(side,u,t),assembly=sides[side]+'·望板第'+(row+1)+'行';
       const run=pnt(side,u,b).distanceTo(pnt(side,u,a));
       // The apex of a short slope is one triangular plank. All boards use
       // their physical centres as pivots and have matching clay footprints.
       const footprint=halfTop<1e-8 ? [[0,-.5],[.5,.5],[-.5,.5]] :
         [[(left-u)/(lowerRight-lowerLeft),-.5],[(right-u)/(lowerRight-lowerLeft),-.5],
          [(lowerRight-u)/(lowerRight-lowerLeft),.5],[(lowerLeft-u)/(lowerRight-lowerLeft),.5]];
       const normalized=footprint.map(pt=>pt.map(v=>+v.toFixed(6)));
       const solid=panelSolid(normalized);
       const span=lowerRight-lowerLeft;
       const joints={system:'屋面',slope:sides[side],side,row:row+1,column:k+1,t,u,edge:k===0||k===divisions-1};
       const board=meta(sides[side]+' 望板 '+(row+1)+'/'+(k+1),'rafters','望板',assembly,'圆椽');
       const mud=meta(sides[side]+' 瓦泥垫层 '+(row+1)+'/'+(k+1),'roof','瓦泥',assembly,board.name);
       board.roof={...joints,level:'望板',kind:'板件'};
       mud.roof={...joints,level:'瓦泥',kind:'连续瓦泥的数字观察分区'};
       mud.description='按下方望板划分的连续瓦泥观察区；细拆时可单独移开。';
       const place=()=>{put(solid,'timberLight',f,-.137,[span,.055,run],board);put(solid,'tileDark',f,-.070,[span,.079,run],mud);};
       if(halfTop<1e-8){apexJobs.push(place);board.name=sides[side]+' 脊尖三角望板';mud.name=sides[side]+' 脊尖瓦泥分区';mud.support=board.name;serial-=2;}else place();
       left=right;counts.board+=2;
     }
   }
   // Circular 15 cm rafters, single eave layer. Survey: no flying rafters.
   const max=side<2?W:D, spacing=.35;
   for(let col=Math.ceil(-max/spacing);col<=Math.floor(max/spacing);col++){
     const u=col*spacing,start=side<2?Math.max(0,P.roofProfile.hipRunAtWidth(Math.abs(u)+.08)/D):Math.abs(u)<.01?0:Math.max(.015,(Math.abs(u)+.08)/D);
     const breaks=[start,...P.roofProfile.purlinRuns.slice(1).map(z=>z/D),1].filter((v,i,a)=>v>=start&&v<=1&&(i===0||v>start+.015)).sort((a,b)=>a-b);
     for(let j=0;j<breaks.length-1;j++){
       const a=breaks[j],b=breaks[j+1];if(b-a<.012)continue;
       const A=pnt(side,u,a),Z=pnt(side,u,b);A.y-=.2395;Z.y-=.2395;
       const extension=Z.clone().sub(A).normalize().multiplyScalar(.06);
       if(a>0)A.sub(extension);if(b<1)Z.add(extension);
       const delta=Z.clone().sub(A),len=delta.length(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
       K.add(K.cylinder(.075,.075,1,16),'timberLight',A.clone().add(Z).multiplyScalar(.5).toArray(),q,[1,len,1],meta(sides[side]+' 圆椽 '+col+' / '+(a*D).toFixed(3)+'—'+(b*D).toFixed(3)+'m','rafters','圆椽',sides[side]+'·椽列'+col,'圆槫',[(side===2?1:side===3?-1:0)*.2,0,side===0?.2:side===1?-.2:0]));counts.rafter++;
     }
   }
 }
 // Four double corner beams, each tapered closed sweep, tangent to the hip.
 function sweepGeometry(key,points,width,height){return K.geometry(key,()=>{
   const verts=[],indices=[],n=points.length;
   for(let i=0;i<n;i++){
     const prev=points[Math.max(0,i-1)],next=points[Math.min(n-1,i+1)],tan=next.clone().sub(prev).normalize();
     const x=new T.Vector3(0,1,0).cross(tan).normalize(),y=tan.clone().cross(x).normalize();
     const taper=1-.22*i/(n-1);
     for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]])verts.push(...points[i].clone().addScaledVector(x,sx*width*taper/2).addScaledVector(y,sy*height/2).toArray());
   }
   for(let i=0;i<n-1;i++)for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4,c=b+4,d=a+4;indices.push(a,b,c,a,c,d);}
   indices.push(0,2,1,0,3,2);const o=(n-1)*4;indices.push(o,o+1,o+2,o,o+2,o+3);
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();return g;
 });}
 for(const sx of [-1,1])for(const sz of [-1,1]){
   const hip=(sz>0?'西':'东')+(sx>0?'南':'北'),pts=[];
   for(let i=0;i<=20;i++){const t=.30+.70*i/20;pts.push(new T.Vector3(sx*B(t),H(t)+P.roofProfile.cornerLift(t)-.29,sz*D*t));}
   const center=pts[10].clone(),local=pts.map(p=>p.clone().sub(center));
   K.add(sweepGeometry('hip-beam-'+sx+':'+sz,local,.32,.34),'timber',center.toArray(),null,null,meta(hip+' 大角梁','rafters','大角梁',hip+'角梁','转角铺作及各层槫'));counts.rafter++;
   const upper=[];for(let i=0;i<=10;i++){const t=.80+.215*i/10;upper.push(new T.Vector3(sx*B(t),H(t)+P.roofProfile.cornerLift(t)-.055,sz*D*t));}
   const uc=upper[5].clone();K.add(sweepGeometry('child-hip-'+sx+':'+sz,upper.map(p=>p.clone().sub(uc)),.21,.20),'timberLight',uc.toArray(),null,null,meta(hip+' 子角梁','rafters','子角梁',hip+'角梁','大角梁'));counts.rafter++;
   // Nine visible stacked layers of ridge tiles, formed in short units.
   const segments=36;
   for(let j=0;j<segments;j++){
     const t=(j+.5)/segments, A=new T.Vector3(sx*B(t-.5/segments),H(t-.5/segments)+P.roofProfile.cornerLift(t-.5/segments),sz*D*(t-.5/segments));
     const Z=new T.Vector3(sx*B(t+.5/segments),H(t+.5/segments)+P.roofProfile.cornerLift(t+.5/segments),sz*D*(t+.5/segments));
     const z=Z.clone().sub(A).normalize(),x=new T.Vector3(0,1,0).cross(z).normalize(),y=z.clone().cross(x).normalize(),q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)),f={pos:A.clone().add(Z).multiplyScalar(.5),y,q},length=A.distanceTo(Z);
     for(let layer=0;layer<9;layer++){
       put(K.box(1,1,1,.006),layer>6?'glaze':'tile',f,.12+layer*.039,[.66-layer*.025,.035,length-.008],meta(hip+' 垂脊叠瓦 '+(layer+1)+'/'+(j+1),'roof','垂脊叠瓦',hip+'垂脊','屋面交脊'));counts.ridge++;
     }
     put(cap,'glaze',f,.46,[1,1,(length-.006)/.504],meta(hip+' 垂脊筒瓦 '+(j+1),'roof','脊筒瓦',hip+'垂脊','九层叠瓦'));counts.ridge++;
   }
 }
 // Main ridge: nineteen individually removable masonry courses.
 const nseg=Math.ceil(2*R/.50),seg=2*R/nseg;
 for(let i=0;i<nseg;i++){
   const x=-R+(i+.5)*seg;
   for(let k=0;k<19;k++){
     K.add(K.box(1,1,1,.005),k>14?'glaze':'tile',[x,P.ridgeY+.10+k*.039,0],[0,0,0],[seg-.006,.035,.79-k*.017],meta('正脊叠瓦 '+(k+1)+'/'+(i+1),'roof','正脊叠瓦','正脊第'+(k+1)+'层','下层叠瓦'));counts.ridge++;
   }
   K.add(cap,'glaze',[x,P.ridgeY+.84,0],[0,Math.PI/2,0],[1,1,(seg-.006)/.504],meta('正脊筒瓦 '+(i+1),'roof','脊筒瓦','正脊盖瓦','十九层叠瓦'));counts.ridge++;
 }
 // Survey-style double-lipped eave tiles with a real serrated profile.
 const lip=K.geometry('eave-double-lip',()=>{
   const s=new T.Shape(),n=16,w=.155;s.moveTo(-w,.03);
   for(let i=0;i<=n;i++){const x=-w+2*w*i/n;s.lineTo(x,.03-.045*(1-(x/w)**2));}
   for(let i=n;i>=0;i--){const x=-w+2*w*i/n;s.lineTo(x,-.075-.045*(1-(x/w)**2)-(i%2?.014:0));}
   s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.045,bevelEnabled:true,bevelThickness:.002,bevelSize:.002,bevelSegments:1,steps:1});g.translate(0,0,-.012);return g;
 });
 const bead=K.geometry('eave-bead',()=>new T.SphereGeometry(.009,8,5));
 for(let side=0;side<4;side++){
   const max=side<2?W:D;
   for(let col=Math.ceil((-max+.17)/pitch);col<=Math.floor((max-.17)/pitch);col++){
     const u=col*pitch,f=frame(side,u,1.005),ass=sides[side]+'·重唇檐瓦'+col;
     put(lip,'glaze',f,0,null,meta(sides[side]+' 重唇瓪瓦 '+col,'roof','重唇檐瓦',ass,'檐头仰瓦'));counts.tile++;
     for(let i=0;i<9;i++)for(let j=0;j<2;j++){
       const x=-.125+i*.03125,y=-.024-j*.027-.024*(1-(x/.155)**2),pos=f.pos.clone().addScaledVector(f.x,x).addScaledVector(f.y,y).addScaledVector(f.z,.039);
       K.add(bead,'glaze',pos.toArray(),f.q,null,meta('檐瓦连珠 '+col+'-'+j+'-'+i,'roof','檐瓦珠纹',ass,'重唇瓪瓦'));counts.ornament++;
     }
   }
 }
 // Chiwei silhouette follows the tall upright, inward-turning tail of the survey.
 // One closed sculpted profile owns each body; applied relief sits proud of it.
 const chiProfile=[[-.62,0],[-.74,.28],[-.88,.46],[-.82,.72],[-.59,.87],[-.43,1.12],[-.32,1.53],[-.21,2.10],[-.27,2.58],[-.51,2.88],[-.69,3.07],[-.20,2.99],[.14,2.82],[.37,2.46],[.45,1.95],[.47,1.35],[.58,.95],[.91,.67],[.88,.40],[.56,.34],[.39,.10]];
 const chi=K.profile(chiProfile,.62,.045);
 const relief=K.geometry('chiwei-relief',()=>new T.TorusGeometry(.105,.018,8,20));
 for(const sign of [-1,1]){
   const root=new T.Vector3(sign*(R-.12),P.ridgeY+.47,0),angle=sign>0?0:Math.PI,assembly=(sign>0?'南':'北')+'端鸱尾';
   K.add(chi,'glaze',root.toArray(),[0,angle,0],null,meta(assembly,'roof','鸱尾',assembly,'正脊及太平梁'));counts.ornament++;
   // Eyes and incised feather panels appear on both broad faces.
   for(const face of [-1,1]){
     for(let j=0;j<8;j++){
       const y=.74+j*.235,w=.25-.010*j,x=.10-.020*j;
       K.add(K.box(1,1,1,.009),'glaze',[root.x+sign*x,root.y+y,face*.327],[0,0,sign*.12],[w,.028,.026],meta(assembly+' 羽纹 '+face+'/'+j,'roof','鸱尾羽纹',assembly,'鸱尾主体'));counts.ornament++;
     }
     K.add(relief,'glaze',[root.x+sign*.47,root.y+.68,face*.329],[0,0,0],null,meta(assembly+' 眼眶 '+face,'roof','鸱尾眼纹',assembly,'鸱尾主体'));counts.ornament++;
   }
 }
 // Central flaming pearl: measured total 2.66 m including its stepped pedestal.
 const base=P.ridgeY+.84,assembly='正脊中央火珠';
 for(let k=0;k<5;k++){
   const w=[1.24,1.04,.88,.98,.72][k];K.add(K.box(w,.15,w*.68,.025),'glaze',[0,base+.075+k*.15,0],null,null,meta('火珠须弥座 '+(k+1),'roof','火珠座',assembly,'正脊'));counts.ornament++;
 }
 const pearl=K.geometry('ridge-pearl',()=>new T.SphereGeometry(.39,24,16));
 K.add(pearl,'glaze',[0,base+1.22,0],null,[1,1.1,1],meta('正脊火珠','roof','火珠',assembly,'须弥座'));counts.ornament++;
 const flame=K.profile([[-.27,0],[-.44,.43],[-.39,.71],[-.17,.51],[-.23,.98],[.02,1.49],[.11,1.09],[.33,.80],[.20,.42],[.30,.16],[.13,0]],.16,.026);
 K.add(flame,'glaze',[0,base+1.17,0],null,null,meta('火焰纹顶饰','roof','火焰',assembly,'火珠'));counts.ornament++;
 for(const place of apexJobs)place();
 classifyRoof(K.parts.slice(firstRoofPart),sides,P);
 K.notes.push('屋顶：四坡单檐庑殿顶；圆椽直径0.15m，单层出檐、不设飞椽。瓪瓦0.50×0.31×0.035m，仰覆瓦陇中心间距0.525m。正脊19层、垂脊9层叠瓦；鸱尾高3.07m、火珠连座2.66m。细部纹饰及屋面曲线为解释性重建。');
 K.notes.push('望板按斜脊线逐行放样，坡尖采用三角板；板件分缝和被瓦覆盖的基层厚度为展示近似。瓦泥分区是连续铺设层的观察单元。');
 K.notes.push('屋顶部件统计 '+JSON.stringify(counts));
 window.FOGUANG_ROOF_DIAGNOSTICS={counts,roofType:'single-eave hipped',tileDimensions:[.5,.31,.035],tileLanePitch:.525,rafterDiameter:.15,flyRafters:0,shape:'survey fold stations with straight rafters, terminal corner rise',profileAnchors:[[0,H(0)],[4.41,H(4.41/D)],[10.794,H(10.794/D)],[D,H(1)]],cornerRise:P.roofProfile.cornerRise,eaveY:P.eaveY,ridgeY:P.ridgeY,hipRidgeHalf:R};
};
})();
