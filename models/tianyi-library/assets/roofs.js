/* Tianyi Ge / Baoshu Lou: two-slope hard-gable main roof and lower corridor eaves.
 * Unit m, +Y up, +Z south. Explicit independent solids; not a surveyed reconstruction.
 * Roof tiles are an interpretive small grey tile arrangement; no imperial glazed ornament.
 */
(function(){'use strict';
window.buildTianyiRoofs=function(R,P){
 const T=THREE,V=a=>new T.Vector3(...a),r=Object.assign({halfWidth:11.25,halfDepth:4.75,eaveY:6.70,ridgeY:8.22},P.roof||{});
 const axes=P.structure?.axes||[-11.2,-8.8,-4.8,-.8,3.2,7.2,11.2];
 const start=R.parts.length,report={parameters:r,purlins:[],layers:{},templateAudits:[],failures:[],interfaces:[],scope:'主楼硬山两坡、南北下层廊檐；曲率、瓦规格及隐蔽木构为建模推定；连续灰背为数字观察分区。'};
 const cache=new Map();
 function mesh(pts,faces,label){
  const tris=[];for(const f of faces)for(let i=1;i<f.length-1;i++)tris.push([f[0],f[i],f[i+1]]);
  let volume=0;for(const q of tris)volume+=V(pts[q[0]]).dot(V(pts[q[1]]).cross(V(pts[q[2]])))/6;
  if(volume<0){for(const q of tris)[q[1],q[2]]=[q[2],q[1]];volume=-volume;}
  const edges=new Map();let degenerate=0;for(const q of tris){if(V(pts[q[1]]).sub(V(pts[q[0]])).cross(V(pts[q[2]]).sub(V(pts[q[0]]))).lengthSq()<1e-20)degenerate++;for(let j=0;j<3;j++){const a=q[j],b=q[(j+1)%3],k=Math.min(a,b)+':'+Math.max(a,b),e=edges.get(k)||[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(k,e);}}
  const badEdges=[...edges.values()].filter(e=>e[0]!==2||e[1]!==0).length,finite=pts.every(q=>q.every(Number.isFinite));
  const audit={label,vertices:pts.length,triangles:tris.length,volume,degenerate,badEdges,finite,passed:volume>1e-10&&!degenerate&&!badEdges&&finite};report.templateAudits.push(audit);if(!audit.passed)report.failures.push(audit);
  const ns=tris.map(q=>V(pts[q[1]]).sub(V(pts[q[0]])).cross(V(pts[q[2]]).sub(V(pts[q[0]]))).normalize()),adj=pts.map(()=>[]),pos=[],norm=[],uv=[];
  tris.forEach((q,i)=>q.forEach(j=>adj[j].push(i)));tris.forEach((q,i)=>q.forEach(j=>{pos.push(...pts[j]);const n=new T.Vector3();for(const k of adj[j])if(ns[i].dot(ns[k])>.80)n.add(ns[k]);n.normalize();norm.push(...n.toArray());uv.push(pts[j][0],pts[j][2]);}));
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();g.userData.roofAudit=audit;return g;
 }
 function centered(pts,faces,label){const b=new T.Box3().setFromPoints(pts.map(V)),c=b.getCenter(new T.Vector3());return {geometry:mesh(pts.map(p=>V(p).sub(c).toArray()),faces,label),position:c.toArray()};}
 function shell(fn,nx,nz,thick,label){
  const pts=[],faces=[],N=(nx+1)*(nz+1);for(let k=0;k<2;k++)for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const p=fn(i/nx,j/nz);pts.push([p[0],p[1]-k*thick,p[2]]);}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;faces.push([a,c,b],[b,c,d],[a+N,b+N,c+N],[b+N,d+N,c+N]);}
  const edge=[];for(let i=0;i<=nx;i++)edge.push(i);for(let j=1;j<=nz;j++)edge.push(j*(nx+1)+nx);for(let i=nx-1;i>=0;i--)edge.push(nz*(nx+1)+i);for(let j=nz-1;j>0;j--)edge.push(j*(nx+1));for(let i=0;i<edge.length;i++){const a=edge[i],b=edge[(i+1)%edge.length];faces.push([a,b,b+N,a+N]);}return centered(pts,faces,label);
 }
 // Explicit closed profile prism with a tapered uphill head: neighbouring lapped
 // courses do not duplicate broad coplanar side surfaces.
 function tile(section,length,label){
  const key=label+':'+length;if(cache.has(key))return cache.get(key);
  if(section.reduce((s,p,i)=>{const q=section[(i+1)%section.length];return s+p[0]*q[1]-q[0]*p[1];},0)<0)section=section.slice().reverse();
  const pts=[],faces=[],n=section.length;for(let k=0;k<2;k++)for(const p of section)pts.push([p[0]*(k?1:.94),p[1]+(k?0:.006),length*(k-.5)]);
  for(let i=0;i<n;i++)faces.push([i,(i+1)%n,(i+1)%n+n,i+n]);for(const q of T.ShapeUtils.triangulateShape(section.map(p=>new T.Vector2(...p)),[])){faces.push([q[2],q[1],q[0]]);faces.push(q.map(i=>i+n));}
  const g=mesh(pts,faces,label);cache.set(key,g);return g;
 }
 function add(face,id,name,layer,data,mat='tile',cat='roof',extra={}){
  const sign=face%2===0?1:-1,position=(data.position||[0,0,0]).slice();position[2]*=sign;
  const p=R.part({semanticId:'roof.'+face+'.'+id,name:(face<2?'主楼':'下层廊檐')+'·'+(sign>0?'南坡':'北坡')+'·'+name,category:cat,level:3,system:'roof',module:'roof.'+face,layer,geometry:data.geometry,position,rotation:sign>0?[0,0,0]:[0,Math.PI,0],scale:data.scale||[1,1,1],material:mat,evidenceIds:['E-001','E-005','A-ROOF'],supportedBy:extra.supportedBy||[],description:layer==='bedding'?'连续灰背的数字观察分区；分区边界不代表历史砌筑分块。':'硬山藏书楼屋面解释性构件；曲率、截面、瓦规格和搭接参数为模型采用值。',...extra,roofAssembly:{face,layer,outward:[0,0,sign],...extra.roofAssembly}});
  report.layers[layer]=(report.layers[layer]||0)+1;return p;
 }
 const defs=[{kind:'main',faces:[0,1],z0:0,z1:r.halfDepth,h0:r.ridgeY,h1:r.eaveY,curve:.22,board:.08,rafter:.22,purlin:.15,purlinDrop:.44,purlinZ:[0,1.15,2.30,3.45],rows:18},{kind:'corridor',faces:[2,3],z0:3.98,z1:5.85,h0:4.30,h1:3.65,curve:.10,board:.07,rafter:.16,purlin:.12,purlinDrop:.35,purlinZ:[4.05,5.50],rows:7}];
 for(const d of defs){
  d.height=z=>{const t=(z-d.z0)/(d.z1-d.z0);return d.h0-(d.h0-d.h1+d.curve)*t+d.curve*t*t;};
  const rows=d.rows,ncols=80,pitch=2*r.halfWidth/ncols;
  const pan=[],cap=[],pw=pitch*.99,cw=pitch*.57;
  for(let k=0;k<=10;k++){const x=-.5+k/10;pan.push([x*pw,.014+.024*4*x*x]);}for(let k=10;k>=0;k--){const x=-.5+k/10;pan.push([x*pw,.024*4*x*x]);}
  for(let k=0;k<=12;k++){const a=k*Math.PI/12;cap.push([cw/2*Math.cos(a),.024+.047*Math.sin(a)]);}for(let k=12;k>=0;k--){const a=k*Math.PI/12;cap.push([(cw/2-.012)*Math.cos(a),.024+.035*Math.sin(a)]);}
  // Every placement is planned before its solid is emitted, with shared datum.
  const boardRows=d.kind==='main'?5:2,boardCols=16,boardWidth=2*r.halfWidth/boardCols;
  for(const layer of ['sheathing','bedding'])for(let row=0;row<boardRows;row++){
   const za=d.z0+(d.z1-d.z0)*row/boardRows,zb=d.z0+(d.z1-d.z0)*(row+1)/boardRows,raise=layer==='bedding'?.035:0,thick=layer==='bedding'?.035:d.board;
   const data=shell((u,v)=>{const z=za+(zb-za)*v;return [(u-.5)*(boardWidth-.004),d.height(z)+raise,z];},1,8,thick,d.kind+'.'+layer+'.'+row);
   for(const face of d.faces)for(let col=0;col<boardCols;col++)add(face,layer+'.'+row+'.'+col,(layer==='sheathing'?'望板':'灰背观察区')+' '+(row+1)+'-'+(col+1),layer,{geometry:data.geometry,position:[-r.halfWidth+(col+.5)*boardWidth,data.position[1],data.position[2]]},layer==='sheathing'?'wood':'brick',layer==='sheathing'?'rafters':'roof',{roofAssembly:{row,col,observationPartition:layer==='bedding',thickness:thick}});
  }
  // Vertical section curved rafters; board bottom equals rafter top at every z.
  const rd=shell((u,v)=>{const z=d.z0+(d.z1-d.z0)*v;return [(u-.5)*.105,d.height(z)-d.board,z];},1,24,d.rafter,d.kind+'.rafter');
  const nraf=64;for(const face of d.faces)for(let i=0;i<nraf;i++)add(face,'rafter.'+i,'曲椽 '+(i+1),'rafter',{geometry:rd.geometry,position:[-r.halfWidth+(i+.5)*2*r.halfWidth/nraf,rd.position[1],rd.position[2]]},'wood','rafters');
  // The outer fascia meets the rafter ends and covers the board edge; no metal trim.
  for(const face of d.faces){add(face,'fascia','檐口连檐木','fascia',{geometry:R.box(2*r.halfWidth,.20,.12,.008),position:[0,d.height(d.z1)-.08,d.z1+.025]},'darkWood','rafters');}
  for(const face of d.faces)for(const z of d.purlinZ){if(d.kind==='main'&&z===0&&face===1)continue;
   for(let i=0;i<axes.length-1;i++){
    const len=axes[i+1]-axes[i],geo=R.cylinder(d.purlin,d.purlin,len,24),sign=face%2===0?1:-1,y=d.height(z)-d.purlinDrop;
    const p=add(face,'purlin.'+z+'.'+i,'承椽檩 '+(i+1)+'跨 / '+z,'purlin',{geometry:geo,position:[(axes[i]+axes[i+1])/2,y,z]},'wood','rafters');p.quaternion.setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2);
    p.supportedBy=[i,i+1].map(k=>d.kind==='main'?'roofpost.'+k+'.'+String(z*sign):'corridor.bearing.'+k+'.'+sign+'.'+String(z));
    report.purlins.push({id:p.semanticId,roof:d.kind,a:[axes[i],y,z*sign],b:[axes[i+1],y,z*sign],bearingBottom:y-d.purlin,diameter:2*d.purlin,z:z*sign,xSpan:[axes[i],axes[i+1]]});
   }
  }
  // Small grey pan/cover tiles; tapered overlapping courses, individually selectable.
  const tileZ0=d.z0+(d.kind==='main'?.07:0),dz=(d.z1-tileZ0)/rows;
  for(let row=0;row<rows;row++){
   const za=tileZ0+dz*row,zb=tileZ0+dz*(row+1),zc=(za+zb)/2;
   const slope=(d.height(zb)-d.height(za))/(zb-za),theta=-Math.atan(slope),length=Math.hypot(zb-za,d.height(zb)-d.height(za))*1.085;
   const pg=tile(pan,length,d.kind+'.pan.'+row),cg=tile(cap,length,d.kind+'.cover.'+row);
   for(const face of d.faces){const sign=face%2===0?1:-1;for(let col=0;col<ncols;col++){
    const x=-r.halfWidth+(col+.5)*pitch,p=add(face,'pan.'+row+'.'+col,'小青瓦·仰瓦 '+(row+1)+'-'+(col+1),'panTile',{geometry:pg,position:[x,d.height(zc)+.038,zc]},'tile','roof',{roofAssembly:{row,col,courseOverlap:.085}});p.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),sign>0?0:Math.PI).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),theta));
    if(col<ncols-1){const q=add(face,'cover.'+row+'.'+col,'小青瓦·覆瓦 '+(row+1)+'-'+(col+1),'capTile',{geometry:cg,position:[x+pitch/2,d.height(zc)+.038,zc]},'tile','roof',{roofAssembly:{row,col,courseOverlap:.085}});q.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),sign>0?0:Math.PI).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),theta));}
   }}
  }
  // Explicit measured interfaces for samples, not a claim of full collision audit.
  for(const z of d.purlinZ)report.interfaces.push({roof:d.kind,z,relation:'purlin-to-rafter',purlinTop:d.height(z)-d.purlinDrop+d.purlin,rafterBottom:d.height(z)-d.board-d.rafter,intendedOverlap:d.board+d.rafter+d.purlin-d.purlinDrop,scope:'中心纵剖面标高；圆檩切向支承，未建榫口'});
 }
 // Continuous shallow grey ridge split into masonry segments. Highest point 8.50 m.
 const ridgeProfile=[[-.15,0],[.15,0],[.15,.065],[.105,.145],[.04,.20],[-.04,.20],[-.105,.145],[-.15,.065]],ridgeN=32,ridgeLen=2*r.halfWidth/ridgeN;
 const ridgeG=R.extrude(ridgeProfile,ridgeLen-.004,.004);
 for(let i=0;i<ridgeN;i++){const p=add(0,'ridge.'+i,'正脊灰瓦段 '+(i+1),'ridge',{geometry:ridgeG,position:[-r.halfWidth+(i+.5)*ridgeLen,r.ridgeY+.08,0]},'tile','roof');p.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2);}
 // Attach traceable support references after all roof members exist.
 for(const p of R.parts.slice(start)){const a=p.roofAssembly;if(!a)continue;const same=report.purlins.filter(q=>q.roof===(a.face<2?'main':'corridor')&&Math.abs(q.z-Math.sign(p.position.z||1)*Math.abs(q.z))<.001&&p.position.x>=q.xSpan[0]-.1&&p.position.x<=q.xSpan[1]+.1);if(a.layer==='rafter')p.supportedBy=same.map(q=>q.id);}
 // Semantic support chains: substrate partitions and tiles retain the member
 // they rest on. These relationships are documentary, not kinematic constraints.
 const roofParts=R.parts.slice(start),byLayer=new Map();for(const p of roofParts){const k=p.roofAssembly.face+':'+p.layer,a=byLayer.get(k)||[];a.push(p);byLayer.set(k,a);}
 for(const p of roofParts){const a=p.roofAssembly,face=a.face;
  if(a.layer==='sheathing'){p.supportedBy=(byLayer.get(face+':rafter')||[]).filter(q=>Math.abs(q.position.x-p.position.x)<r.halfWidth/16+.06).map(q=>q.semanticId);}
  else if(a.layer==='bedding'){p.supportedBy=['roof.'+face+'.sheathing.'+a.row+'.'+a.col];}
  else if(a.layer==='panTile'||a.layer==='capTile'){const beds=byLayer.get(face+':bedding')||[],nearest=beds.reduce((a,b)=>!a||p.position.distanceToSquared(b.position)<p.position.distanceToSquared(a.position)?b:a,null);if(nearest)p.supportedBy=[nearest.semanticId];}
  else if(a.layer==='fascia')p.supportedBy=(byLayer.get(face+':rafter')||[]).map(q=>q.semanticId);
  else if(a.layer==='ridge'){p.supportedBy=[0,1].flatMap(f=>(byLayer.get(f+':bedding')||[]).filter(q=>q.roofAssembly.row===0&&Math.abs(q.position.x-p.position.x)<r.halfWidth/16+.4).map(q=>q.semanticId));}
 }
 report.parts=R.parts.length-start;report.uniqueGeometry=new Set(R.parts.slice(start).map(p=>p.geometry.uuid)).size;report.triangles=R.parts.slice(start).reduce((s,p)=>s+(p.geometry.index?p.geometry.index.count:p.geometry.attributes.position.count)/3,0);report.passed=!report.failures.length;return report;
};})();
