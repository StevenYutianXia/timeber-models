/* 1.1.0: photo-derived plaque lettering + inspectable cabinet/reading-room detail.
 * Photograph-derived parts: CC BY-SA 3.0, authors recorded per object.
 * Ornament depth and furniture dimensions are interpretive, not scanned relief. */
(function(){window.buildTianyiDetails=function(R,P){
 const T=THREE,initial=R.parts.slice(),F=P.structure.floorY,report={plaques:[],cabinetDetails:0,bookDetails:0,dragonParts:0};
 const part=(id,name,cat,g,pos,mat,extra={})=>R.part({semanticId:id,name,category:cat,level:4,geometry:g,position:pos,material:mat,system:cat,module:id.split('.')[0],layer:cat,evidenceIds:['E-006','A02'],description:'构造细分示意；陈设尺度、板厚与五金为模型采用值，非原物逐件扫描。',...extra});
 const box=(id,n,w,h,d,pos,mat,extra={})=>part(id,n,'stage',R.box(w,h,d,Math.min(.004,w*.1,h*.1,d*.1)),pos,mat,extra);
 function photoSolid(q,w,h,depth,side=0){
  const n=q.vertices.length,v=q.vertices.map(p=>[(p[0]-.5)*w*(side?1-.009/(w/2):1)+side*.009,(.5-p[1])*h,0]);v.push(...v.map(p=>[p[0],p[1],depth]));const faces=[];
  for(const f of q.triangles){faces.push([f[2],f[1],f[0]]);faces.push(f.map(i=>i+n));}
  for(const [a,b] of q.boundary)faces.push([a,b,b+n,a+n]);
  const g=R.mesh(v,faces,'photo-derived hole-preserving closed relief').toNonIndexed();g.computeVertexNormals();g.computeBoundingBox();const center=g.boundingBox.getCenter(new T.Vector3());g.translate(-center.x,-center.y,-center.z);return {g,center};
 }
 for(const D of window.TIANYI_PLAQUE_DATA||[]){
  const board=R.parts.find(p=>p.semanticId===`plaque.${D.id}.board`);if(!board)throw Error('Missing plaque host '+D.id);
  board.name=D.id==='inner'?'宝書樓匾·独立素底板':'天一閣外匾·独立白色底板';board.description='主字为实拍轮廓独立实体，移动主字后本底板不会残留重复平字。细款未复原。';
  const front=board.position.z+.0425,source={author:D.author,url:D.url,license:D.license,licenseURL:D.licenseURL,sha256:D.sourceSHA256,sourceFile:D.file,changes:D.method};
  let i=0;
  for(const q of D.parts){const {g,center}=photoSolid(q,D.width,D.height,D.depth);const pos=center.clone().add(new T.Vector3(board.position.x,board.position.y,front)).toArray();const p=part(`plaque.${D.id}.glyph.${q.readingOrder}.${i++}`,`${D.id==='inner'?'内匾':'外匾'}·${q.character}（实拍字形，右起第${q.readingOrder}字）`,'plaques',g,pos,D.id==='inner'?'gilt':'ink',{evidenceIds:['E-007',D.id==='inner'?'R-PLAQ-IN':'R-PLAQ-OUT'],supportedBy:[board.semanticId],description:`${D.author}照片描摹，CC BY-SA 3.0；保留字孔。${D.depth*1000}毫米厚度为数字观察采用值，非实物雕深。`});p.source=source;p.attachedTo=board.semanticId;p.plaqueRole='photo-traced-character';p.plaqueEvidence={character:q.character,readingOrder:q.readingOrder,holes:q.holes.length,depth:D.depth,side:D.id};}
  if(D.id==='inner')for(const s of [-1,1]){part(`plaque.inner.inlay.x.${s}`,'内匾·细金线横框','plaques',R.box(D.width*.91,.003,.002,.0002),[board.position.x,board.position.y+s*D.height*.41,front+.001],'gilt',{supportedBy:[board.semanticId]});part(`plaque.inner.inlay.y.${s}`,'内匾·细金线竖框','plaques',R.box(.003,D.height*.82,.002,.0002),[board.position.x+s*D.width*.455,board.position.y,front+.001],'gilt',{supportedBy:[board.semanticId]});}
  else for(const s of [-1,1])part(`plaque.outer.mount.${s}`,'外匾·金属托片','plaques',R.box(.13,.10,.012,.002),[board.position.x+s*.43,board.position.y-.21,front+.006],'bronze',{supportedBy:[board.semanticId]});
  report.plaques.push({side:D.id,characters:D.groups.map(q=>q.character),meshes:D.parts.length,source});
 }
 // Side-bookcase door joinery: independent top/bottom rails and thin moulding.
 for(const p of initial.filter(p=>/\.door\.[-1]+$/.test(p.semanticId))){
  const sz=p.geometry.boundingBox.getSize(new T.Vector3()),w=sz.x,h=sz.y;
  const place=(u,v,d)=>new T.Vector3(u,v,d).applyQuaternion(p.quaternion).add(p.position).toArray();
  for(const s of [-1,1]){const b=box(p.semanticId+'.rail.'+s,'书橱门·上/下抹头',w-.10,.065,.032,place(0,s*(h/2-.0325),.0385),'interiorWood',{supportedBy:[p.semanticId]});b.quaternion.copy(p.quaternion);report.cabinetDetails++;}
  // A real shallow inset border, not a duplicated coplanar decoration plane.
  for(const s of [-1,1]){const q=box(p.semanticId+'.moulding.'+s,'书橱门·内口细线脚',.018,h-.18,.014,place(s*(w/2-.083),0,.0295),'wood',{supportedBy:[p.semanticId]});q.quaternion.copy(p.quaternion);report.cabinetDetails++;}
  // Two hinge plates and pins. They are illustrative hardware, without constraints.
  const side=p.semanticId.endsWith('-1')?-1:1;
  for(const yy of [-h*.29,h*.29]){const q=box(p.semanticId+'.hinge.'+yy,'书橱门·合页片',.075,.095,.006,place(side*(w/2-.015),yy,.0255),'bronze',{supportedBy:[p.semanticId]});q.quaternion.copy(p.quaternion);report.cabinetDetails++;}
 }
 // Tie-wrapped book boxes retain the existing solid page block as their volume.
 for(const p of initial.filter(p=>p.semanticId.includes('.cover.'))){
  const sz=p.geometry.boundingBox.getSize(new T.Vector3());
  for(const s of [-1,1]){const loc=new T.Vector3(s*sz.x*.27,.009,0).applyQuaternion(p.quaternion).add(p.position);const q=part(p.semanticId+'.tie.'+s,'书函·独立束带','ornament',R.box(.018,.006,sz.z+.003,.0006),loc.toArray(),'paper',{supportedBy:[p.semanticId]});q.quaternion.copy(p.quaternion);report.bookDetails++;}
 }
 // Table apron corners: one closed curved profile per bracket, firmly contacting apron.
 for(const x of [.07,2.33])for(const z of [-.48,.68]){
  const q=part(`table.corner.${x}.${z}`,'案台·曲线角牙','stage',R.extrude([[0,0],[.25,0],[.25,-.035],[.19,-.06],[.12,-.14],[.07,-.22],[0,-.22]],.045,.003),[x,F+.71,z],'interiorWood',{supportedBy:['table.rail.'+z]});if(x>1)q.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
 }
 // Dragon ornaments are traced gold lines from the actual central cabinet photo.
 const D=window.TIANYI_DRAGON_DATA;
 if(D){let i=0;for(const q of D.parts){const {g,center}=photoSolid(q,2.85,1.85,.004,q.door==='left'?-1:1);const p=part('cabinet.central.relief.'+(i++),'龙橱·实拍金线纹饰（局部遮挡未补画）','ornament',g,center.clone().add(new T.Vector3(1.2,F+.22+1.1,-2.65+.41+.0475)).toArray(),'gilt',{supportedBy:['cabinet.central.door.'+(q.door==='left'?-1:1)],evidenceIds:['R-DRAGON','A02'],description:'Shizhao照片衍生低起线，4毫米为数字观察厚度；保留可见龙首、须、鳞线与火焰珠，照片椅背遮挡区不声称完整复原。'});p.mountSide=q.door==='left'?-1:1;p.attachedTo='cabinet.central.door.'+p.mountSide;p.source={author:D.author,url:D.sourceURL||D.url,license:D.license,licenseURL:D.licenseURL,sha256:D.sourceSHA256};report.dragonParts++;}}
 window.TIANYI_DETAIL_REPORT=report;return report;
};})();
