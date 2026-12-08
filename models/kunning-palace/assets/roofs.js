/* 坤宁宫：四坡连续的重檐庑殿；独立瓦、望板、椽与数字灰背观察分区。
 * Metres, +X east, +Z south, +Y up. Roof sections/dimensions are interpretive.
 */
(function(){'use strict';
window.buildKunningRoofs=function(R,P=window.PAGODA_PLAN){
 const T=THREE,start=R.parts.length,cache=new Map(),audits=[];
 const report={modules:[],templateAudits:audits,failures:[],supportPoints:[],interfaces:[],limitations:['Roof dimensions and concealed framing are inferred, not a measured survey.','Bedding patches are digital observation partitions.','Decorative beasts and ridge end ornaments are silhouette interpretations; no iconographic precision is claimed.','Tile overlap and fitted timber embed are intentional; this is not a mechanical disassembly simulation.']};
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
 const defaults=[{id:'lower',name:'下檐',type:'skirt',halfWidth:19.2,halfDepth:8.1,eaveY:7.9,innerHalfWidth:15.4,innerHalfDepth:4.5,innerY:9.6,cornerLift:.45},{id:'upper',name:'上檐庑殿',type:'hip',halfWidth:17,halfDepth:6.2,eaveY:11.1,ridgeY:15.4,ridgeHalfWidth:10.8,cornerLift:.45}];
 const params=(P.roofs&&P.roofs.length===2?P.roofs:defaults).map((r,i)=>Object.assign({},defaults[i],r));
 report.parameters=params;
 for(const r of params){
  const initial=R.parts.length,m=r.id,skirt=r.type==='skirt',iw=skirt?r.innerHalfWidth:r.ridgeHalfWidth,id=skirt?r.innerHalfDepth:0,topY=skirt?r.innerY:r.ridgeY;
  const mod={id:m,type:skirt?'hip skirt':'continuous four-slope hip',parameters:r,patches:[],purlins:[]};report.modules.push(mod);
  const h=(t,s)=>lerp(topY,r.eaveY,1-Math.pow(1-t,1.65))+r.cornerLift*Math.pow(t,3)*Math.pow(Math.abs(s),8);
  function add(idName,name,layer,data,material='wood',category='roof',extra={}){
   const p=R.part({semanticId:`roof.${m}.${idName}`,name:`${r.name} · ${name}`,system:'roof',module:m,layer,level:3,category,geometry:data.geometry,position:data.position||[0,0,0],rotation:data.rotation||[0,0,0],scale:data.scale||[1,1,1],material,evidenceIds:['E-001','E-ASSUMED'],supportedBy:extra.supportedBy||[],description:layer==='bedding'?'连续灰背的数字观察分区，并非历史独立构件。':'依据清式重檐庑殿形制的参数化推定；尺寸、隐蔽节点与纹饰非测绘复刻。',...extra});
   p.roofAssembly={face:extra.face||m,layer,outward:extra.outward||[0,0,0],...extra.roofAssembly};return p;
  }
  const patches=[];
  for(const sign of [1,-1]){
   patches.push({id:sign>0?'south':'north',name:sign>0?'南坡':'北坡',kind:'long',fn:(t,s)=>[lerp(iw,r.halfWidth,t)*s,h(t,s),sign*lerp(id,r.halfDepth,t)],hw:t=>lerp(iw,r.halfWidth,t),out:[0,0,sign]});
   patches.push({id:sign>0?'east':'west',name:sign>0?'东坡':'西坡',kind:'side',fn:(t,s)=>[sign*lerp(iw,r.halfWidth,t),h(t,s),lerp(id,r.halfDepth,t)*s],hw:t=>lerp(id,r.halfDepth,t),out:[sign,0,0]});
  }
  const rows=skirt?7:15,minT=skirt?0:.012;
  for(const pa of patches){
   const fn=pa.fn,lo=pa.kind==='side'?minT:0;
   const rowT=j=>lerp(lo,1,j/rows);
   mod.patches.push({id:pa.id,rows,columnsAtEave:Math.round(2*pa.hw(1)/.48),bounds:[fn(lo,-1),fn(1,1)]});
   const boardRows=skirt?3:5,boardCols=Math.max(3,Math.ceil(2*pa.hw(1)/1.0)),bedRows=skirt?2:4,bedCols=Math.max(2,Math.ceil(2*pa.hw(1)/2.0));
   for(const layer of ['sheathing','bedding']){
    const nr=layer==='sheathing'?boardRows:bedRows,nc=layer==='sheathing'?boardCols:bedCols,thickness=layer==='sheathing'?.10:.055,raise=layer==='sheathing'?0:.055;
    for(let j=0;j<nr;j++)for(let i=0;i<nc;i++){
     const ta=lerp(lo,1,j/nr)+(j?.00015:0),tb=lerp(lo,1,(j+1)/nr)-(j<nr-1?.00015:0),sa=-1+2*i/nc+(i?.00010:0),sb=-1+2*(i+1)/nc-(i<nc-1?.00010:0);
     const data=shell((t,s)=>{const p=fn(lerp(ta,tb,t),lerp(sa,sb,s));p[1]+=raise;return p;},2,4,thickness,`${m}.${pa.id}.${layer}.r${j}.c${i}`);
     const support=layer==='bedding'?`roof.${m}.${pa.id}.sheathing.r${Math.min(boardRows-1,Math.floor((j+.5)/nr*boardRows))}.c${Math.min(boardCols-1,Math.floor((i+.5)/nc*boardCols))}`:`roof.${m}.${pa.id}.rafter.${Math.round((i+.5)/nc*(Math.max(4,Math.round(2*pa.hw(1)/.58))-1))}`;
     add(`${pa.id}.${layer}.r${j}.c${i}`,`${pa.name}${layer==='sheathing'?'望板':'灰背分区'} ${j+1}-${i+1}`,layer,data,layer==='sheathing'?'darkWood':'ochreTile','roof',{face:pa.id,outward:pa.out,supportedBy:[support],roofAssembly:{row:j,col:i,rows:nr,cols:nc,thickness,observationPartition:layer==='bedding'}});
    }
   }
   function tile(t,s,g,w,len,layer,identifier,name,bedID){
    const e=.0001,p=V(fn(t,s)),z=V(fn(Math.min(1,t+e),s)).sub(V(fn(Math.max(lo,t-e),s))).normalize(),across=V(fn(t,Math.min(1,s+e))).sub(V(fn(t,Math.max(-1,s-e)))).normalize();let y=new T.Vector3().crossVectors(z,across).normalize();if(y.y<0)y.negate();const x=new T.Vector3().crossVectors(y,z).normalize();const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));p.y+=.066;
    const part=add(`${pa.id}.${identifier}`,`${pa.name} ${name}`,layer,{geometry:g,position:p.toArray(),scale:[w,1,len]},'tile','roof',{face:pa.id,outward:pa.out,supportedBy:[bedID]});part.quaternion.copy(q);return part;
   }
   for(let j=0;j<rows;j++){
    const ta=rowT(j),tb=rowT(j+1),t=(ta+tb)/2,n=Math.max(1,Math.round(2*pa.hw(t)/.48)),width=2*pa.hw(t)/n;
    for(let i=0;i<n;i++){
     const s=-1+(2*i+1)/n,aa=V(fn(ta,s)),bb=V(fn(tb,s)),len=aa.distanceTo(bb)*1.025,bedID=`roof.${m}.${pa.id}.bedding.r${Math.min(bedRows-1,Math.floor((t-lo)/(1-lo)*bedRows))}.c${Math.min(bedCols-1,Math.floor((s+1)/2*bedCols))}`;
     tile(t,s,panGeo,width*.965,len,'panTile',`pan.r${j}.c${i}`,`黄琉璃板瓦 ${j+1}-${i+1}`,bedID);
     if(i<n-1)tile(t,-1+2*(i+1)/n,capGeo,.205,len*1.015,'capTile',`cap.r${j}.c${i}`,`黄琉璃筒瓦 ${j+1}-${i+1}`,bedID);
    }
    if(j===rows-1)for(let i=1;i<n;i++){
     const p=V(fn(1,-1+2*i/n));p.y+=.12;
     const part=add(`${pa.id}.eave.c${i}`,`${pa.name} 圆瓦当 ${i}`,'eaveTile',{geometry:endGeo,position:p.toArray()},'tile','roof',{face:pa.id,outward:pa.out,supportedBy:[`roof.${m}.${pa.id}.fascia`]});part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),V(pa.out));
    }
   }
   const nr=Math.max(4,Math.round(2*pa.hw(1)/.58));for(let i=0;i<nr;i++){
    const s=-1+(2*i+1)/nr;
    add(`${pa.id}.rafter.${i}`,`${pa.name} 独立椽 ${i+1}`,'rafter',sweep(t=>{const p=fn(lerp(lo,1,t),s);p[1]-=.195;return p;},rect(.15,.20),20,'closed curved rafter'),'wood','rafters',{face:pa.id,outward:pa.out,supportedBy:[`roof.${m}.purlin.${pa.id}.outer`]});
   }
   add(`${pa.id}.fascia`,`${pa.name} 连檐木`,'fascia',sweep(t=>{const p=fn(1,-1+2*t);p[1]-=.12;return p;},rect(.18,.23),36,'eave fascia'),'redWood','rafters',{face:pa.id,outward:pa.out,supportedBy:[`roof.${m}.${pa.id}.rafter.0`]});
  }
  // Four hips, owned by the long slopes; exact same boundary as adjoining side slope.
  for(const pa of patches.filter(p=>p.kind==='long'))for(const sx of [-1,1]){
   const label=`${pa.id}.${sx>0?'east':'west'}`,fn=t=>pa.fn(t,sx),lo=skirt?0:.012;
   add(`${label}.hip`,`${pa.name}${sx>0?'东':'西'}角梁`,'hipRafter',sweep(t=>{const p=fn(lerp(lo,1,t));p[1]-=.25;return p;},rect(.26,.30),28,'hip structural timber'),'darkWood','rafters',{outward:[sx,0,pa.out[2]],supportedBy:[`roof.${m}.purlin.${pa.id}.outer`]});
   add(`${label}.ridge`,`${pa.name}${sx>0?'东':'西'}垂脊`,'ridge',sweep(t=>{const p=fn(lerp(lo,1,t));p[1]+=.16;return p;},[[-.15,-.02],[.15,-.02],[.15,.12],[.095,.22],[-.095,.22],[-.15,.12]],28,'hip ceramic ridge'),'greenTile','roof',{outward:[sx,0,pa.out[2]],supportedBy:[`roof.${m}.${label}.hip`]});
   // Interpretive roof-beast silhouettes are deliberately identified, never archival replicas.
   for(let k=0;k<5;k++){
    const t=.91-k*.047,p=fn(t),direction=V(fn(Math.min(1,t+.001))).sub(V(fn(t-.001))).normalize(),angle=Math.atan2(direction.z,direction.x);
    const profile=[[-.18,0],[.16,0],[.16,.08],[.08,.10],[.10,.19],[.18,.23],[.15,.31],[.06,.33],[-.01,.26],[-.07,.20],[-.14,.19],[-.20,.10],[-.24,.21],[-.28,.16],[-.22,.06]];
    add(`${label}.beast.${k}`,`${pa.name}${sx>0?'东':'西'}脊饰 ${k+1}（轮廓示意）`,'ridge',{geometry:R.extrude(profile,.15,.006),position:[p[0],p[1]+.36,p[2]],rotation:[0,-angle,0]},'tile','roof',{outward:[sx,0,pa.out[2]],supportedBy:[`roof.${m}.${label}.ridge`]});
   }
  }
  function purlin(key,name,a,b){
   const length=V(a).distanceTo(V(b)),p=add(`purlin.${key}`,name,'purlin',{geometry:R.cylinder(.18,.18,length,16),position:V(a).add(V(b)).multiplyScalar(.5).toArray()},'darkWood','rafters',{supportedBy:[`structure.roof-support.${m}.${key}`]});p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),V(b).sub(V(a)).normalize());
   const rec={id:p.semanticId,a,b,bottomY:a[1]-.18,centerY:a[1],topY:a[1]+.18};mod.purlins.push(rec);report.supportPoints.push({...rec,requiredSupport:`structure.roof-support.${m}.${key}`});return p;
  }
  if(skirt){
   const z=6,t=(z-id)/(r.halfDepth-id),y=h(t,0)-.38,x=16.65;
   for(const sz of [-1,1])purlin(`${sz>0?'south':'north'}.outer`,`${sz>0?'南':'北'}下檐檩`,[-x,y,sz*z],[x,y,sz*z]);
   const tx=(x-iw)/(r.halfWidth-iw),ys=h(tx,0)-.38;
   for(const sx of [-1,1])purlin(`${sx>0?'east':'west'}.outer`,`${sx>0?'东':'西'}下檐檩`,[sx*x,ys,-5.85],[sx*x,ys,5.85]);
   // Inner ends of the skirt's rafters bear on a closed inner purlin ring.
   for(const sz of [-1,1])purlin(`${sz>0?'south':'north'}.inner`,`${sz>0?'南':'北'}内檩`,[-iw,topY-.38,sz*id],[iw,topY-.38,sz*id]);
   for(const sx of [-1,1])purlin(`${sx>0?'east':'west'}.inner`,`${sx>0?'东':'西'}内檩`,[sx*iw,topY-.38,-id+.18],[sx*iw,topY-.38,id-.18]);
  }else{
   for(const z of [-5.2,-3,0,3,5.2]){
    const t=Math.abs(z)/r.halfDepth,y=h(t,0)-.38,half=lerp(iw,r.halfWidth,t)-.35,key=z===5.2?'south.outer':z===-5.2?'north.outer':`long.${z}`;
    purlin(key,`抬梁架通长檩 z=${z}`,[-half,y,z],[half,y,z]);
   }
   const x=15.8,t=(x-iw)/(r.halfWidth-iw),y=h(t,0)-.38,half=lerp(0,r.halfDepth,t)-.3;
   for(const sx of [-1,1])purlin(`${sx>0?'east':'west'}.outer`,`${sx>0?'东':'西'}山向檩`,[sx*x,y,-half],[sx*x,y,half]);
   const mainY=r.ridgeY+.12;
   add('main-ridge','正脊身','ridge',sweep(t=>[-iw-.20+(2*iw+.40)*t,mainY,0],[[-.24,-.13],[.24,-.13],[.24,.20],[.18,.36],[-.18,.36],[-.24,.20]],1,'main ceramic ridge'),'greenTile','roof',{supportedBy:[`roof.${m}.purlin.long.0`]});
   const prof=[[-.36,0],[.35,0],[.43,.22],[.33,.43],[.14,.62],[.12,.91],[.27,1.15],[.29,1.36],[.17,1.49],[.05,1.41],[-.03,1.10],[-.22,.91],[-.48,.75],[-.55,.47],[-.42,.28],[-.51,.12]];
   for(const sx of [-1,1]){
    add(`chiwen.${sx}`,`${sx>0?'东':'西'}正吻（形制概括）`,'ridge',{geometry:R.extrude(prof,.47,.016),position:[sx*(iw-.06),mainY+.12,0],rotation:[0,sx>0?0:Math.PI,0]},'greenTile','roof',{outward:[sx,0,0],supportedBy:[`roof.${m}.main-ridge`]});
    // A modest raised ceramic border gives the silhouette depth without claiming photographed relief.
    const back=prof.slice(3,14).map(p=>[sx*(iw-.06)+sx*p[0],mainY+.12+p[1],.25]);
    add(`chiwen.${sx}.rim`,`${sx>0?'东':'西'}吻边线`,'ridge',{geometry:R.tube(back,.025,8),position:[0,0,0]},'ochreTile','roof',{supportedBy:[`roof.${m}.chiwen.${sx}`]});
   }
  }
  mod.parts=R.parts.length-initial;
 }
 report.parts=R.parts.length-start;report.uniqueGeometry=new Set(R.parts.slice(start).map(p=>p.geometry.uuid)).size;report.triangles=R.parts.slice(start).reduce((n,p)=>n+(p.geometry.index?p.geometry.index.count:p.geometry.attributes.position.count)/3,0);report.passed=report.failures.length===0;
 report.interfaces=[{name:'board-bedding vertical seating',boardTop:0,beddingBottom:0,designedGap:0},{name:'rafter-board',rafterCentre:-.195,boardBottom:-.10,nominalHalfDepth:.10,notes:'Curve-normal section; contact must be checked at actual surfaces.'}];
 P.roofDiagnostics=report;if(window.completeKunningStructure)window.completeKunningStructure(R,P,report);return report;
};
})();
