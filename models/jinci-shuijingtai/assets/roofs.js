/* 晋祠水镜台 · 1.0.0. Metres, Y up, +Z west, +X south.
 * Three separately authored roof systems: west rolled xieshan, east lower skirt,
 * east upper xieshan. Every board / bedding observation cell / tile has an ID.
 * Inferred geometry, not measured carpentry. Continuous bedding is digitally partitioned.
 */
(function(){'use strict';
window.buildShuijingRoofs=function(R,P=window.PAGODA_PLAN){
 const T=THREE,start=R.parts.length,cache=new Map(),audits=[];
 const report={modules:[],templateAudits:audits,failures:[],limitations:['Roof profiles and member sections are photograph-informed approximations.','Bedding cells are digital observation partitions, not historical removable blocks.','Tile overlaps and embedded timber joints are intentional; no mechanical disassembly constraints.','Roof ornament is an abstract silhouette, not an archaeological carving copy.']};
 const V=p=>new T.Vector3(...p),lerp=(a,b,t)=>a+(b-a)*t,rect=(w,h)=>[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];
 function mesh(points,faces,label){
  let vol=0;const em=new Map();let degenerate=0;
  for(const f of faces){const a=V(points[f[0]]),b=V(points[f[1]]),c=V(points[f[2]]);vol+=a.dot(b.clone().cross(c))/6;if(b.clone().sub(a).cross(c.clone().sub(a)).lengthSq()<1e-18)degenerate++;}
  if(vol<0){faces=faces.map(f=>[f[0],f[2],f[1]]);vol=-vol;}
  for(const f of faces)for(let k=0;k<3;k++){const a=f[k],b=f[(k+1)%3],key=Math.min(a,b)+':'+Math.max(a,b),v=em.get(key)||[0,0];v[0]++;v[1]+=a<b?1:-1;em.set(key,v);}
  const bad=[...em.values()].filter(v=>v[0]!==2||v[1]!==0).length,finite=points.every(p=>p.every(Number.isFinite));
  const audit={label,vertices:points.length,triangles:faces.length,volume:vol,degenerate,badEdges:bad,finite,passed:!bad&&!degenerate&&finite&&vol>1e-10};audits.push(audit);if(!audit.passed)report.failures.push(audit);
  const ns=faces.map(f=>V(points[f[1]]).sub(V(points[f[0]])).cross(V(points[f[2]]).sub(V(points[f[0]]))).normalize()),adj=points.map(()=>[]),positions=[],normals=[],uv=[];
  faces.forEach((f,i)=>f.forEach(v=>adj[v].push(i)));
  faces.forEach((f,i)=>f.forEach(v=>{positions.push(...points[v]);const n=new T.Vector3();for(const j of adj[v])if(ns[i].dot(ns[j])>Math.cos(Math.PI*38/180))n.add(ns[j]);n.normalize();normals.push(n.x,n.y,n.z);uv.push(points[v][0],points[v][2]);}));
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();g.userData.roofAudit=audit;return g;
 }
 function centered(points,faces,label){const bb=new T.Box3().setFromPoints(points.map(V)),c=bb.getCenter(new T.Vector3());const local=points.map(p=>[p[0]-c.x,p[1]-c.y,p[2]-c.z]),key=local.flatMap(p=>p.map(n=>Math.round(n*1e5))).join(',')+'|'+faces.length;let g=cache.get(key);if(!g){g=mesh(local,faces,label);cache.set(key,g);}return {geometry:g,position:c.toArray()};}
 function shell(fn,ns,nt,thickness,label){const pts=[],f=[],n=(ns+1)*(nt+1);for(let k=0;k<2;k++)for(let j=0;j<=nt;j++)for(let i=0;i<=ns;i++){const p=fn(j/nt,i/ns);pts.push([p[0],p[1]-k*thickness,p[2]]);}for(let j=0;j<nt;j++)for(let i=0;i<ns;i++){const a=j*(ns+1)+i,b=a+1,c=a+ns+1,d=c+1;f.push([a,c,b],[b,c,d],[a+n,b+n,c+n],[b+n,d+n,c+n]);}const border=[];for(let i=0;i<=ns;i++)border.push(i);for(let j=1;j<=nt;j++)border.push(j*(ns+1)+ns);for(let i=ns-1;i>=0;i--)border.push(nt*(ns+1)+i);for(let j=nt-1;j>0;j--)border.push(j*(ns+1));for(let i=0;i<border.length;i++){const a=border[i],b=border[(i+1)%border.length];f.push([a,b,a+n],[b,b+n,a+n]);}return centered(pts,f,label);}
 function sweep(fn,section,steps,label){
  let area=0;for(let i=0;i<section.length;i++){const a=section[i],b=section[(i+1)%section.length];area+=a[0]*b[1]-b[0]*a[1];}if(area<0)section=section.slice().reverse();
  const pts=[],f=[],n=section.length;for(let j=0;j<=steps;j++){const t=j/steps,c=V(fn(t)),tangent=V(fn(Math.min(1,t+.0001))).sub(V(fn(Math.max(0,t-.0001)))).normalize(),right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),tangent).normalize(),up=new T.Vector3().crossVectors(tangent,right).normalize();for(const s of section)pts.push(c.clone().addScaledVector(right,s[0]).addScaledVector(up,s[1]).toArray());}
  for(let j=0;j<steps;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=(j+1)*n+(i+1)%n,d=(j+1)*n+i;f.push([a,b,c],[a,c,d]);}
  for(const q of T.ShapeUtils.triangulateShape(section.map(p=>new T.Vector2(...p)),[]))f.push([q[2],q[1],q[0]],[q[0]+steps*n,q[1]+steps*n,q[2]+steps*n]);return centered(pts,f,label);
 }
 const pan=[];for(let i=0;i<=8;i++){const x=-.5+i/8;pan.push([x,.028+.045*4*x*x]);}for(let i=8;i>=0;i--){const x=-.5+i/8;pan.push([x,.045*4*x*x]);}
 const cap=[];for(let i=0;i<=10;i++){const a=i*Math.PI/10;cap.push([.5*Math.cos(a),.035+.105*Math.sin(a)]);}for(let i=10;i>=0;i--){const a=i*Math.PI/10;cap.push([.36*Math.cos(a),.035+.074*Math.sin(a)]);}
 function tileGeometry(section,label){const data=sweep(t=>[0,0,t-.5],section,1,label);data.geometry.translate(...data.position);return data.geometry;}
 const panGeo=tileGeometry(pan,'闭合凹板瓦'),capGeo=tileGeometry(cap,'闭合筒瓦'),endGeo=R.cylinder(.095,.095,.055,16);
 const params=P.roofs||[];
 for(const r of params){const initial=R.parts.length;const m=r.id,mod={id:m,type:r.type,parameters:r,patches:[],purlins:[]};report.modules.push(mod);
  function add(id,name,layer,data,material='wood',category='roof',extra={}){
   const p=R.part({semanticId:`roof.${m}.${id}`,name:`${r.name} · ${name}`,system:'roof',module:m,layer,level:3,category,geometry:data.geometry,position:data.position||[0,0,0],rotation:data.rotation||[0,0,0],scale:data.scale||[1,1,1],material,evidenceIds:['photo-side','assumption-roof'],supportedBy:extra.supportedBy||[],description:layer==='bedding'?'灰背数字观察分区；不代表真实独立块体。':'据照片形制推定的闭合构件；可独立拆解，非测绘或真实榫卯加工件。',...extra});p.roofAssembly={face:extra.face||m,layer,outward:extra.outward||[0,0,0],...extra.roofAssembly};return p;
  }
  function world(p,angle){const v=V(p).applyAxisAngle(new T.Vector3(0,1,0),angle);v.x+=(r.cx||0);v.z+=r.cz;return v.toArray();}
  const outerH=(t,s)=>lerp(r.type==='skirt'?r.innerY:r.breakY,r.eaveY,1-Math.pow(1-t,1.6))+r.cornerLift*t*t*t*Math.pow(Math.abs(s),8);
  const upperH=t=>r.type==='juanpeng'?r.ridgeY-(r.ridgeY-r.breakY)*(1-Math.cos(t*Math.PI/2)):r.ridgeY-(r.ridgeY-r.breakY)*(1-Math.pow(1-t,1.18));
  const patches=[];
  for(let face=0;face<2;face++){
   const ang=face*Math.PI,name=face?'东坡':'西坡',faceId=face?'east':'west',out=world([0,0,1],ang).map((v,i)=>i===0?v-(r.cx||0):i===2?v-r.cz:0);
   const iw=r.type==='skirt'?r.innerHalfWidth:r.gableHalfWidth,id=r.type==='skirt'?r.innerHalfDepth:r.breakDepth;
   let depth=r.halfDepth;if(r.type==='skirt'&&face===0)depth=Math.min(depth,.22-r.cz);
   const lower=(t,s)=>world([lerp(iw,r.halfWidth,t)*s,outerH(t,s),lerp(id,depth,t)],ang);
   patches.push({id:faceId+'-lower',name:name+'檐坡',fn:lower,hw:t=>lerp(iw,r.halfWidth,t),rows:Math.max(4,Math.ceil((depth-id)/.43)),out,kind:'lower',angle:ang});
   if(r.type!=='skirt')patches.push({id:faceId+'-upper',name:name+'上坡',fn:(t,s)=>world([r.gableHalfWidth*s,upperH(t),r.breakDepth*t],ang),hw:()=>r.gableHalfWidth,rows:Math.max(5,Math.ceil(Math.hypot(r.breakDepth,r.ridgeY-r.breakY)/.43)),out,kind:'upper',angle:ang});
  }
  for(let side=0;side<2;side++){
   const ang=Math.PI/2+side*Math.PI,iw=r.type==='skirt'?r.innerHalfWidth:r.gableHalfWidth,id=r.type==='skirt'?r.innerHalfDepth:r.breakDepth;
   const sidefn=(t,s)=>{const h=lerp(id,r.halfDepth,t),west=r.type==='skirt'?Math.min(h,lerp(id,.22-r.cz,t)):h;return [(r.cx||0)+(side?-1:1)*lerp(iw,r.halfWidth,t),outerH(t,s),r.cz+lerp(-h,west,(s+1)/2)];};
   patches.push({id:side?'north':'south',name:side?'北山檐坡':'南山檐坡',fn:sidefn,hw:t=>lerp(id,r.halfDepth,t),rows:Math.max(5,Math.ceil((r.halfWidth-iw)/.43)),out:[side?-1:1,0,0],kind:'side',angle:ang});
  }
  for(const pa of patches){const fn=pa.fn,n=Math.max(8,Math.round(2*pa.hw(1)/.42)),bRows=pa.kind==='upper'?4:3;
   mod.patches.push({id:pa.id,rows:pa.rows,columns:n});
   for(const layer of ['sheathing','bedding']){
    const br=layer==='sheathing'?bRows:2,bc=layer==='sheathing'?Math.ceil(2*pa.hw(1)/.7):Math.ceil(2*pa.hw(1)/2.6),thickness=layer==='sheathing'?.10:.04,raise=layer==='sheathing'?0:.045;
    for(let j=0;j<br;j++)for(let i=0;i<bc;i++){
     const ga=.00035,ta=j/br+(j?ga:0),tb=(j+1)/br-(j<br-1?ga:0),sa=-1+2*i/bc+(i?ga:0),sb=-1+2*(i+1)/bc-(i<bc-1?ga:0);
     const data=shell((t,s)=>{const p=fn(lerp(ta,tb,t),lerp(sa,sb,s));p[1]+=raise;return p;},2,4,thickness,`${m}.${pa.id}.${layer}.${j}.${i}`);
     add(`${pa.id}.${layer}.r${j}.c${i}`,`${pa.name} ${layer==='sheathing'?'望板':'灰背分区'} ${j+1}-${i+1}`,layer,data,layer==='sheathing'?'darkWood':'tile','roof',{face:pa.id,outward:pa.out,roofAssembly:{row:j,col:i,rows:br,cols:bc,thickness,observationPartition:layer==='bedding'}});
    }
   }
   function tile(t,s,g,w,len,layer,id,name,material){
    const e=.0001,p=V(fn(t,s)),z=V(fn(Math.min(1,t+e),s)).sub(V(fn(Math.max(0,t-e),s))).normalize(),x=V(fn(t,Math.min(1,s+e))).sub(V(fn(t,Math.max(-1,s-e)))).normalize();let y=new T.Vector3().crossVectors(z,x).normalize();if(y.y<0){x.negate();y.negate();}x.crossVectors(y,z).normalize();const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));p.y+=.052;const part=add(`${pa.id}.${id}`,`${pa.name} ${name}`,layer,{geometry:g,position:p.toArray(),scale:[w,1,len]},material,'roof',{face:pa.id,outward:pa.out});part.quaternion.copy(q);return part;
   }
   for(let j=0;j<pa.rows;j++){
    const t=(j+.5)/pa.rows;for(let i=0;i<n;i++){
     const s=-1+(2*i+1)/n,a=V(fn(j/pa.rows,s)),b=V(fn((j+1)/pa.rows,s)),len=a.distanceTo(b)*1.015,w=2*pa.hw(t)/n*.985,edge=pa.kind!=='upper'&&j===pa.rows-1;
     tile(t,s,panGeo,w,len,'panTile',`pan.r${j}.c${i}`,`板瓦 ${j+1}-${i+1}`,edge?'greenTile':'tile');
     if(i<n-1)tile(t,-1+2*(i+1)/n,capGeo,.17,len*1.02,'capTile',`cap.r${j}.c${i}`,`筒瓦 ${j+1}-${i+1}`,edge?'greenTile':'tile');
    }
    if(j===pa.rows-1&&pa.kind!=='upper')for(let i=1;i<n;i++){
     const s=-1+2*i/n,p=V(fn(1,s));p.y+=.11;const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),V(pa.out));const part=add(`${pa.id}.eave.c${i}`,`${pa.name} 圆瓦当 ${i}`,'eaveTile',{geometry:endGeo,position:p.toArray()},'ochreTile','roof',{face:pa.id,outward:pa.out});part.quaternion.copy(q);
    }
   }
   // Each rafter has a closed swept rectangle. Edge members belong only to the hip registry.
   const nr=Math.max(6,Math.round(2*pa.hw(1)/.53));for(let i=0;i<nr;i++){const s=-1+(2*i+1)/nr;add(`${pa.id}.rafter.${i}`,`${pa.name} 独立椽 ${i+1}`,'rafter',sweep(t=>{const p=fn(t,s);p[1]-=.20;return p;},rect(.14,.18),pa.kind==='upper'?20:12,'curved roof rafter'),'wood','rafters',{face:pa.id,outward:pa.out});}
   if(pa.kind!=='upper')add(`${pa.id}.fascia`,`${pa.name} 联檐木`,'fascia',sweep(t=>{const p=fn(1,-1+2*t);p[1]-=.10;return p;},rect(.16,.20),28,'eave fascia'),'redWood','rafters',{face:pa.id,outward:pa.out});
  }
  // Four unique hip lines, owned by the two long-face patches. Side patches do not duplicate them.
  for(const pa of patches.filter(p=>p.kind==='lower'))for(const sx of [-1,1]){
   const fn=t=>pa.fn(t,sx);add(`${pa.id}.hip.${sx}`,`${pa.name} ${sx>0?'右':'左'}角梁`,'hipRafter',sweep(t=>{const p=fn(t);p[1]-=.26;return p;},rect(.24,.30),20,'hip rafter'),'darkWood','rafters',{face:pa.id,outward:pa.out});
   add(`${pa.id}.ridge.${sx}`,`${pa.name} ${sx>0?'右':'左'}戗脊`,'ridge',sweep(t=>{const p=fn(t);p[1]+=.13;return p;},[[-.10,-.03],[.10,-.03],[.10,.08],[.065,.15],[-.065,.15],[-.10,.08]],20,'hip ceramic ridge'),'greenTile','roof',{face:pa.id,outward:pa.out});
  }
  function purlin(id,name,a,b){const data=sweep(t=>a.map((v,k)=>lerp(v,b[k],t)),rect(.28,.28),1,'purlin');const p=add(id,name,'purlin',data,'darkWood','rafters');mod.purlins.push({id:p.semanticId,a,b,bearingTop:a[1]-.14});return p;}
  if(r.type!=='skirt'){
   const zs=r.type==='juanpeng'?[-3.65,-r.breakDepth,-.8,.8,r.breakDepth,3.65]:[-3.1,-r.breakDepth,0,r.breakDepth,3.1];
   for(let i=0;i<zs.length;i++){const z=zs[i],t=Math.abs(z)/r.breakDepth,h=Math.abs(z)<=r.breakDepth?upperH(t):outerH((Math.abs(z)-r.breakDepth)/(r.halfDepth-r.breakDepth),0),hw=Math.abs(z)<=r.breakDepth?r.gableHalfWidth:lerp(r.gableHalfWidth,r.halfWidth,(Math.abs(z)-r.breakDepth)/(r.halfDepth-r.breakDepth))-.22;purlin(`purlin.${i}`,`通长檩 ${i+1}`,[-hw,h-.43,r.cz+z],[hw,h-.43,r.cz+z]);}
   // Exposed gable carpentry and curved bargeboards preserve the rolled silhouette.
   for(const sx of [-1,1]){
    const x=sx*r.gableHalfWidth;for(const raise of [-.12,.10])add(`gable.${sx}.barge.${raise}`,`${sx>0?'南':'北'}山 弧形搏风 ${raise}`,'gable',sweep(t=>{const z=-r.breakDepth+2*r.breakDepth*t;return [x+sx*.07,upperH(Math.abs(z)/r.breakDepth)+raise,r.cz+z];},rect(.15,.18),40,'curved gable bargeboard'),raise>0?'greenTile':'redWood','roof',{outward:[sx,0,0]});
    const bottom=r.breakY-.30;purlin(`gable.${sx}.tie`,`${sx>0?'南':'北'}山 横枋`,[x,bottom,r.cz-r.breakDepth],[x,bottom,r.cz+r.breakDepth]);
    for(let j=-2;j<=2;j++){const z=j*r.breakDepth/3,top=upperH(Math.abs(z)/r.breakDepth)-.24;if(top>bottom+.1){/* Use axis geometry for vertical members. */add(`gable.${sx}.post.${j}`,`${sx>0?'南':'北'}山 露明竖撑 ${j+3}`,'gable',{geometry:R.box(.16,top-bottom-.14,.16,.008),position:[x,(top+bottom+.14)/2,r.cz+z]},'darkWood','roof',{outward:[sx,0,0]});}}
   }
   if(r.type==='xieshan'){
    const gy=r.ridgeY+.11;add('main-ridge',`正脊脊身`,'ridge',sweep(t=>[-r.gableHalfWidth-.08+(2*r.gableHalfWidth+.16)*t,gy,r.cz],[[-.19,0],[.19,0],[.19,.20],[.12,.33],[-.12,.33],[-.19,.20]],1,'main ridge'),'greenTile');
    const prof=[[-.33,0],[.32,0],[.38,.24],[.21,.47],[.05,.75],[.13,1.02],[.29,1.30],[.23,1.46],[.10,1.50],[.02,1.25],[-.11,1.05],[-.36,.83],[-.43,.55],[-.34,.36],[-.48,.20]];
    const geo=R.extrude(prof,.30,.015);for(const sx of [-1,1])add(`chiwen.${sx}`,`${sx>0?'南':'北'}端正吻（形制概括）`,'ridge',{geometry:geo,position:[sx*(r.gableHalfWidth-.08),gy+.10,r.cz],rotation:[0,sx>0?0:Math.PI,0]},'greenTile');
   }
  }else{
   for(let side=0;side<2;side++){const z=side? -3.8:3.8,t=(Math.abs(z)-r.innerHalfDepth)/(r.halfDepth-r.innerHalfDepth),h=outerH(t,0);purlin(`purlin.long.${side}`,`下檐${side?'东':'西'}檩`,[-7.3,h-.43,r.cz+z],[7.3,h-.43,r.cz+z]);}
   for(const sx of [-1,1]){const t=(7.7-r.innerHalfWidth)/(r.halfWidth-r.innerHalfWidth),h=outerH(t,0);purlin(`purlin.side.${sx}`,`下檐${sx>0?'南':'北'}檩`,[sx*7.7,h-.43,r.cz-3.9],[sx*7.7,h-.43,r.cz+3.9]);}
  }
  mod.parts=R.parts.length-initial;
 }
 report.parts=R.parts.length-start;report.uniqueGeometry=new Set(R.parts.slice(start).map(p=>p.geometry.uuid)).size;report.triangles=R.parts.slice(start).reduce((n,p)=>n+(p.geometry.index?p.geometry.index.count:p.geometry.attributes.position.count)/3,0);report.passed=report.failures.length===0;P.roofDiagnostics=report;return report;
};
})();
