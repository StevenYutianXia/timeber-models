(function(){
window.buildPagodaStructure=function(R,P){
 const S=P.structure;R.contacts=[];
 const add=(id,name,cat,l,g,mat,pos,rot=[0,0,0],extra={})=>R.part({semanticId:id,name,category:cat,level:l,geometry:g,material:mat,position:pos,rotation:rot,evidenceIds:['hnu-identity','photo-proportions'],description:'实景支持形态，尺寸按照片比例采用；非实测。',...extra});
 const box=(id,n,c,l,w,h,d,m,p,r,ex)=>add(id,n,c,l,R.box(w,h,d,.006),m,p,r,ex);
 const contact=(a,b,axis='y',expectedGap=0)=>R.contacts.push({a,b,axis,expectedGap,tolerance:.003});
 box('base.foundation','石台下阶','base',0,6.6,.16,6.6,'stoneDark',[0,.08,0]);
 box('base.step','石台中阶','base',0,6.25,.14,6.25,'stone',[0,.23,0]);contact('base.foundation','base.step');
 box('base.platform','石台上阶','base',0,5.92,.12,5.92,'stone',[0,.36,0]);contact('base.step','base.platform');
 // Paving has real 2mm joints, held by the continuous stone platform.
 for(let i=0;i<10;i++)for(let j=0;j<10;j++)box(`floor.${i}.${j}`,'地面石铺板','base',0,.578,.04,.578,(i+j)%3?'stone':'stoneDark',[(i-4.5)*.58,.44,(j-4.5)*.58]);
 for(const [type,a,bottom,top] of [['outer',S.outerHalf,.58,S.outerTop],['inner',S.innerHalf,.58,S.innerTop]])for(let i=0;i<4;i++){
   const x=(i%2?1:-1)*a,z=(i<2?1:-1)*a,id=`column.${type}.${i}`;
   box(id+'.foot','覆盆柱础底座','base',0,type==='outer'?.62:.52,.12,type==='outer'?.62:.52,'stone',[x,.52,z]);
   if(type==='outer') {add(id+'.pad','方石柱脚圆鼓','base',0,R.cylinder(.33,.27,.18,24),'stone',[x,.67,z]);box(id,'花岗石方外柱','columns',1,.34,top-.76,.34,'stone',[x,(top+.76)/2,z],undefined,{supportedBy:[id+'.pad']});contact(id+'.pad',id);}
   else {add(id,'丹漆内金柱','columns',1,R.cylinder(.153,.19,top-bottom,32),'redWood',[x,(top+bottom)/2,z],undefined,{supportedBy:[id+'.foot']});contact(id+'.foot',id);}
   if(type==='outer')contact('floor.'+(i%2?8:1)+'.'+(i<2?8:1),id+'.foot');
 }
 const sideTransform=(side,x,y,z)=>{const a=side*Math.PI/2;return [Math.cos(a)*x+Math.sin(a)*z,y,-Math.sin(a)*x+Math.cos(a)*z];};
 // Continuous ring beams use the same top datum as the column capitals.
 for(let s=0;s<4;s++){
   const rot=[0,s*Math.PI/2,0];
   box(`beam.outer.${s}`,'檐下额枋','beams',2,4.9,.28,.31,'paintCream',sideTransform(s,0,3.79,2.45),rot);
   box(`beam.inner.${s}`,'内柱上额枋','beams',2,3.3,.22,.25,'darkWood',sideTransform(s,0,6.16,1.65),rot);
   box(`beam.innerLow.${s}`,'亭内穿枋','beams',2,3.3,.20,.24,'darkWood',sideTransform(s,0,3.73,1.65),rot);
   // Architectural paint remains shallow digital detail, no claim of carving.
   for(const y of [3.685,3.89])box(`paint.line.${s}.${y}`,'彩枋缘线','ornament',2,4.65,.024,.009,'paintBlue',sideTransform(s,0,y,2.61),rot);
   for(const x of [-2.16,2.16]){
    const prof=[[-.38,0],[.38,0],[.38,-.1],[.2,-.16],[.11,-.32],[-.1,-.32],[-.2,-.15],[-.38,-.11]];
    add(`bracket.${s}.${x}`,'卷草雀替','brackets',2,R.extrude(prof,.22,.006),'paintGreen',sideTransform(s,x,3.65,2.45),rot);
   }
   // Upper lattice is actual open woodwork, not a printed dark rectangle.
   box(`lattice.sill.${s}`,'亭棂下槛','walls',2,3.30,.12,.10,'darkWood',sideTransform(s,0,5.04,1.65),rot);
   for(const y of [5.18,5.94])box(`lattice.rail.${s}.${y}`,'亭棂横抹','walls',2,3.30,.065,.07,'darkWood',sideTransform(s,0,y,1.65),rot);
   for(let k=0;k<8;k++){
     const x=-1.40+k*.40;
     const segs=[[x,5.19,x,5.93],[x-.18,5.57,x+.18,5.57],[x-.18,5.57,x-.18,5.77],[x,5.77,x-.18,5.77],[x+.18,5.37,x+.18,5.57],[x,5.37,x+.18,5.37]];
     segs.forEach((q,j)=>{let dx=q[2]-q[0],dy=q[3]-q[1];box(`lattice.${s}.${k}.${j}`,'万字格木棂','walls',2,Math.abs(dx)||.035,Math.abs(dy)||.035,.06,'darkWood',sideTransform(s,(q[0]+q[2])/2,(q[1]+q[3])/2,1.65),rot);});
   }
   // Lower roof struts and inner/outer load path.
   for(const x of [-1.65,0,1.65]){
    const p=R.beam('下檐承托斜梁','beams',2,sideTransform(s,x,3.92,2.45),sideTransform(s,x,4.91,1.65),.13,.17,'redWood');p.semanticId=`strut.${s}.${x}`;
   }
   // Stone balustrade has real pierced openings and central passage.
   for(const sign of [-1,1]){
    const cx=sign*1.70;
    for(const xx of [sign*.92,sign*2.43]){
      box(`rail.post.${s}.${xx}`,'石栏望柱','base',0,.16,.75,.16,'stone',sideTransform(s,xx,.835,2.48),rot);
      add(`rail.cap.${s}.${xx}`,'望柱圆首','base',0,R.cylinder(.10,.10,.13,12),'stone',sideTransform(s,xx,1.275,2.48));
    }
    const shp=new THREE.Shape();shp.moveTo(-.69,-.23);shp.lineTo(.69,-.23);shp.lineTo(.69,.23);shp.lineTo(-.69,.23);shp.closePath();
    const hole=new THREE.Path();hole.moveTo(-.48,-.045);hole.bezierCurveTo(-.6,-.16,-.64,.16,-.46,.10);hole.bezierCurveTo(-.18,.03,.18,.03,.46,.10);hole.bezierCurveTo(.64,.16,.6,-.16,.48,-.045);hole.bezierCurveTo(.16,-.10,-.16,-.10,-.48,-.045);shp.holes.push(hole);
    const g=new THREE.ExtrudeGeometry(shp,{depth:.12,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:1,steps:1,curveSegments:10});g.translate(0,0,-.06);
    add(`rail.panel.${s}.${sign}`,'透孔石栏板','base',0,g,'stone',sideTransform(s,cx,.91,2.48),rot);
    for(const yy of [.63,1.18])box(`rail.rail.${s}.${sign}.${yy}`,'石栏压顶与地栿','base',0,1.54,.095,.19,'stone',sideTransform(s,cx,yy,2.48),rot);
   }
 }
 // Contacts read actual final geometry, as well as the common construction datums.
 for(let i=0;i<4;i++){contact(`column.outer.${i}`,`beam.outer.${i<2?0:2}`);contact(`column.inner.${i}`,`beam.inner.${i<2?0:2}`);}
 // Upper roof supports use the same radial profile and swept-rafter envelope.
 // These concealed members and bearing shims are interpretive, not surveyed.
 const upperRoof=P.roofs.find(o=>o.id==='upper');
 const bearingMeshes=new Map(),bearingRay=new THREE.Raycaster(),bearingMaterial=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
 function roofBase(q,r){
  // Reference the same 53-section octagonal rafter mesh as the roof builder,
  // including its actual faceted underside rather than an ideal circular bound.
  let reference=bearingMeshes.get(q);
  if(!reference){const o=upperRoof,point=(t,dy=0)=>{const radius=o.inner+(o.outer-o.inner)*t;return [q*radius,o.eaveY+(o.innerY-o.eaveY)*Math.pow(1-t,1.65)+o.lift*Math.pow(Math.abs(q),5)*Math.pow(t,4)+dy,radius];},points=Array.from({length:53},(_,i)=>{const t=i/52,a=point(Math.max(0,t-.001)),b=point(Math.min(1,t+.001)),slope=(b[1]-a[1])/Math.hypot(b[0]-a[0],b[2]-a[2]);return point(t,-.065-.05*Math.sqrt(1+slope*slope));});reference=new THREE.Mesh(R.tube(points,.05,8),bearingMaterial);reference.updateMatrixWorld(true);bearingMeshes.set(q,reference);}
  bearingRay.set(new THREE.Vector3(q*r,20,r),new THREE.Vector3(0,-1,0));const hits=bearingRay.intersectObject(reference,false);if(!hits.length)throw Error('Upper rafter bearing ray missed');return Math.min(...hits.map(h=>h.point.y));
 }
 const purlinDatums=[6.28,6.75,7.23].map((key,i)=>{const half=1.65-(key-6.28)*1.15,top=roofBase(0,half)+.002,bottom=i===0?6.27:top-.14;return {key,half,top,bottom,y:(top+bottom)/2};});
 for(const datum of purlinDatums){const {key,half,top,bottom,y}=datum;
  for(let s=0;s<4;s++){
   if(key===6.28)contact(`beam.inner.${s}`,`purlin.${key}.${s}`);
   // Alternate end ownership avoids coincident top faces at ring corners.
   box(`purlin.${key}.${s}`,'攒尖屋架方檩','beams',4,half*2+(s%2?-.14:.14),top-bottom,.14,'wood',sideTransform(s,0,y,half),[0,s*Math.PI/2,0],{description:'按椽底共同曲线定高的屋架方檩；隐藏构造为推定。'});
   for(let c=1;c<18;c++){const q=-1+c/9,needed=roofBase(q,half)+.002-top;if(needed<.004)continue;
    const gradient=Math.abs((roofBase(q,half+.001)-roofBase(q,half-.001))/.002),dr=Math.min(.035,needed*.35/(gradient+.1)),dx=.045/Math.sqrt(1+q*q),dz=-q*dx,rr=[half-dr,half+dr],vertices=[];
    for(const r of rr){const h=Math.max(top+.0005,roofBase(q,r)+.002);vertices.push([q*r-dx,top-.002,r-dz],[q*r+dx,top-.002,r+dz],[q*r+dx,h,r+dz],[q*r-dx,h,r-dz]);}
    add(`purlin.shim.${key}.${s}.${c}`,'檩上椽底承托垫木','beams',4,R.mesh(vertices,[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]),'wood',[0,0,0],[0,s*Math.PI/2,0],{supportedBy:[`purlin.${key}.${s}`],description:'填合起翘椽底与水平檩之间的支承；隐蔽楔垫方式为数字推定。'});
   }
  }
 }
 bearingMaterial.dispose();
 // Four continuous squared hip members seat beneath all three purlin rings.
 // A 2 mm bearing overlap is intentional; their outer tips lap into the inner ring.
 for(let i=0;i<4;i++){const sx=i%2?1:-1,sz=i<2?1:-1,vertices=[],sections=purlinDatums.map((d,k)=>({r:d.half,top:d.bottom+.002,depth:k===0?.045:.16}));sections.push({r:0,top:7.87,depth:.16});
  for(const p of sections){const dx=.055*sz,dz=-.055*sx;vertices.push([sx*p.r-dx,p.top-p.depth,sz*p.r-dz],[sx*p.r+dx,p.top-p.depth,sz*p.r+dz],[sx*p.r+dx,p.top,sz*p.r+dz],[sx*p.r-dx,p.top,sz*p.r-dz]);}
  const faces=[[0,3,2,1]];for(let j=0;j<sections.length-1;j++)for(let k=0;k<4;k++)faces.push([4*j+k,4*j+(k+1)%4,4*(j+1)+(k+1)%4,4*(j+1)+k]);faces.push([12,13,14,15]);
  const hipGeometry=R.mesh(vertices,faces).toNonIndexed();hipGeometry.computeVertexNormals();
  add(`hip.frame.${i}`,'攒尖斜梁','beams',4,hipGeometry,'wood',[0,0,0],undefined,{supportedBy:[`beam.inner.${i<2?0:2}`],description:'分段曲线攒尖梁托住三道方檩；隐藏搭接与梁形为推定，非测绘榫卯。'});
 }
 box('kingpost','攒尖雷公柱','beams',4,.17,1.7,.17,'darkWood',[0,7.20,0]);
 // Through-height central well: low perimeter ceiling, four pale wall panels,
 // upper pierced lattice and a single high painted ceiling observed in 2025 interior photograph.
 for(let side=0;side<4;side++){
  const lower=1.65,upper=1.56,y0=3.94,y1=5.05,th=.055;
  const v=[[-lower,y0,lower],[lower,y0,lower],[upper,y1,upper],[-upper,y1,upper],[-lower,y0,lower+th],[lower,y0,lower+th],[upper,y1,upper+th],[-upper,y1,upper+th]];
  add(`interior.well.${side}`,'亭内浅色井壁','ceiling',5,R.mesh(v,[[0,1,2,3],[7,6,5,4],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]]),'paper',[0,0,0],[0,side*Math.PI/2,0],{system:'interior',description:'2025仰视资料支持四面浅色井壁与上层透空亭棂；厚度推定。'});
  for(const y of [3.96,5.02])box(`interior.well.trim.${side}.${y}`,'浅色井壁边框','ceiling',5,3.27,.045,.07,'paintCream',sideTransform(side,0,y,y<4?1.61:1.52),[0,side*Math.PI/2,0],{system:'interior'});
 }
 box('coffer.top','高位中央团花天花','ceiling',5,3.30,.06,3.30,'paper',[0,6.03,0],undefined,{system:'interior',description:'高位平天花与中心团花依据2025仰视，花纹概括。'});
 for(let side=0;side<4;side++)box(`ceiling.high.frame.${side}`,'高位天花青绿边框','ceiling',5,3.34,.07,.07,'paintBlue',sideTransform(side,0,5.985,1.62),[0,side*Math.PI/2,0],{system:'interior'});
 // Central square table and seats visible in photographs.
 box('table.foot','亭内石几基座','stage',5,.78,.12,.78,'stone',[0,.52,0]);
 box('table.stem','亭内方石几座身','stage',5,.51,.53,.51,'stone',[0,.845,0]);contact('table.foot','table.stem');
 box('table.top','亭内石几面','stage',5,1.12,.10,1.12,'stoneDark',[0,1.16,0]);contact('table.stem','table.top');
 for(const x of [-1.10,1.1]){box('seat.'+x,'亭内石凳','stage',5,.42,.42,.42,'stone',[x,.67,0]);}
 if(window.buildAiwanDetails)window.buildAiwanDetails(R,P,{add,box,sideTransform,contact});
 return {contacts:R.contacts.length,assumptions:'Dimensions, concealed frame and simplified painted patterns are model interpretation.'};
};
})();
