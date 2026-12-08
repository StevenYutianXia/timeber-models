/* Tianyi Pavilion: semantic placements first; independently editable solids. */
(function(){window.buildTianyiStructure=function(R,P){
const T=THREE,S=P.structure,X=S.axes,G=S.groundY,F=S.floorY,interfaces=[],placements=[],columnIds=[],cabinetIds=[];
const add=(id,name,cat,g,pos,mat='wood',rot=[0,0,0],extra={})=>R.part({semanticId:id,name,category:cat,level:cat==='base'?0:['stage','ornament','plaques'].includes(cat)?4:cat==='rafters'?3:1,geometry:g,position:pos,material:mat,rotation:rot,system:cat,module:id.split('.')[0],layer:cat,evidenceIds:['E-001','A01'],description:'依据宝书楼形制的解释性构件；截面、节点与装配尺寸为建模采用值。',...extra});
const box=(id,n,c,w,h,d,x,y,z,m='wood',extra={})=>add(id,n,c,R.box(w,h,d,Math.min(.008,h*.12,d*.12)),[x,y,z],m,[0,0,0],extra);
const beam=(id,n,a,b,w=.18,d=.22,m='wood',cat='beams',extra={})=>{const av=new T.Vector3(...a),bv=new T.Vector3(...b);const p=add(id,n,cat,R.box(w,Math.round(av.distanceTo(bv)*1e5)/1e5,d,.008),av.clone().add(bv).multiplyScalar(.5).toArray(),m,[0,0,0],extra);p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bv.sub(av).normalize());return p;};
const support=(a,b,expectedGap=0)=>{interfaces.push({lower:a.semanticId,upper:b.semanticId,expectedGap});b.supportedBy.push(a.semanticId);};
const base=box('base.body','台基·低矮石砌台体','base',23.4,.24,11.6,0,.12,0,'stone');
const slab=box('base.cap','台基·铺地承托层','base',23.4,.04,11.6,0,.26,0,'stone');support(base,slab);
for(let i=0;i<46;i++)for(let j=0;j<22;j++)box(`paving.${i}.${j}`,'铺地·独立青砖','base',.494,.04,.494,-11.25+i*.5,.30,-5.25+j*.5,'brick',{supportedBy:[slab.semanticId]});
for(const s of [-1,1])for(let j=0;j<2;j++)box(`step.${s}.${j}`,'前后廊·踏步石','base',4.4,.08*(j+1),.32,1.2,.04*(j+1),s*(6.12-.32*j),'stone');
// Column grid and load paths. Outer corridor posts carry only the lean-to eaves.
for(let i=0;i<X.length;i++)for(const z of [-5.35,-3.45,3.45,5.35]){
 const x=X[i],outer=Math.abs(z)>5,top=outer?2.88:3.10,id=`column.lower.${i}.${z}`;
 const foot=add(id+'.base','柱础·石鼓座','base',R.cylinder(.25,.31,.24,24),[x,.44,z],'stone',[0,0,0],{evidenceIds:['E-005','A01']});
 // overwrite optional rotation to keep the constructor consistently Euler-based
 const col=add(id,outer?'廊柱·一层檐柱':'主柱·一层承楼柱','columns',R.cylinder(.145,.175,top-.56,24),[x,(top+.56)/2,z],'darkWood');support(foot,col);columnIds.push(id);
 const cap=box(id+'.cap','柱头·承梁托木','brackets',.40,.16,.40,x,top+.08,z,'darkWood');support(col,cap);
 placements.push({id,x,z,top,outer});
}
// Principal transverse floor beams at each column line, including stair opening headers.
for(let i=0;i<X.length;i++){
 const b=box(`floorbeam.${i}`,'楼架·横向承楼梁','beams',.24,.24,7.20,X[i],3.38,0,'wood');
 for(const z of [-3.45,3.45])support(R.parts.find(p=>p.semanticId===`column.lower.${i}.${z}.cap`),b);
}
for(const z of [-3.45,3.45])for(let i=0;i<6;i++)box(`tie.lower.${z}.${i}`,'楼架·纵向枋','beams',X[i+1]-X[i],.22,.22,(X[i+1]+X[i])/2,3.34,z,'darkWood');
// Real stair aperture: no floor or secondary joist crosses the open rectangle.
const H=S.stair;
for(let j=0;j<19;j++){
 const z=-3.6+j*.4;
 const left=z>=H.zmin&&z<=H.zmax?H.xmax:-11.05;
 box(`joist.${j}`,'楼板·承板搁栅','beams',11.05-left,.14,.10,(left+11.05)/2,F-.15,z,'wood',{level:2});
}
let boardN=0;
for(let i=0;i<88;i++){
 const x=-10.875+i*.25;
 const w=.244;
 if(x+w/2>H.xmin&&x-w/2<H.xmax){for(const [za,zb] of [[-3.76,H.zmin],[H.zmax,3.76]])box(`floorboard.${boardN++}`,'二层·楼板（楼梯洞口避让）','ceiling',w,.08,zb-za,x,F-.04,(za+zb)/2,'wood',{level:2});}
 else box(`floorboard.${boardN++}`,'二层·独立楼板','ceiling',w,.08,7.52,x,F-.04,0,'wood',{level:2});
}
for(const x of [H.xmin-.06,H.xmax+.06])box(`stair.header.${x}`,'楼梯口·纵向承边梁','beams',.12,.25,H.zmax-H.zmin+.3,x,F-.205,(H.zmin+H.zmax)/2,'wood',{level:2});
for(const z of [H.zmin-.08,H.zmax+.08])box(`stair.headerZ.${z}`,'楼梯口·横向封边梁','beams',H.xmax-H.xmin+.24,.25,z<0?.46:.16,(H.xmin+H.xmax)/2,F-.205,z<0?z+.15:z,'wood',{level:2});
// Upper posts support the cross-beam under seven longitudinal purlin lines.
for(let i=0;i<X.length;i++)for(const z of [-3.45,3.45]){
 const id=`column.upper.${i}.${z}`,top=6.13;
 const p=add(id,'主柱·二层承屋架柱','columns',R.cylinder(.135,.16,top-3.50,24),[X[i],(top+3.50)/2,z],'interiorWood',[0,0,0],{level:2,supportedBy:[`floorbeam.${i}`]});columnIds.push(id);
 const cap=box(id+'.cap','二层柱头·承架托木','brackets',.36,.14,.38,X[i],6.20,z,'wood',{level:3});support(p,cap);
}
const h=z=>{let t=Math.abs(z)/P.roof.halfDepth;return P.roof.ridgeY-(P.roof.ridgeY-P.roof.eaveY+.22)*t+.22*t*t;};
for(let i=0;i<X.length;i++){
 const b=box(`roofbeam.${i}`,'屋架·跨间主梁','beams',.24,.20,7.2,X[i],6.37,0,'interiorWood',{level:3});
 for(const z of [-3.45,3.45])support(R.parts.find(p=>p.semanticId===`column.upper.${i}.${z}.cap`),b);
 for(const z of [-2.30,-1.15,0,1.15,2.30]){
 const end=h(z)-.59,post=box(`roofpost.${i}.${z}`,'屋架·承檩短柱（推定）','beams',.18,end-6.47,.18,X[i],(6.47+end)/2,z,'interiorWood',{level:3});support(b,post);
 }
 // Outer purlins meet curved head blocks, not unsupported floating rafters.
 for(const z of [-3.45,3.45]){const low=6.47,end=h(z)-.59;box(`roofpost.${i}.${z}`,'屋架·边檩垫木','beams',.24,end-low,.24,X[i],(low+end)/2,z,'wood',{level:3,supportedBy:[b.semanticId]});}
 for(const s of [-1,1]){
 const profile=[[0,0],[.55,0],[.45,-.11],[.28,-.24],[.13,-.38],[0,-.45]];
 const g=R.extrude(profile,.10,.006);add(`brace.${i}.${s}`,'廊架·弧形雀替（轮廓概括）','brackets',g,[X[i],3.12,s*5.35],'darkWood',[0,s>0?Math.PI/2:-Math.PI/2,0]);
 const end=h(3.45)-.59;
 beam(`roofbrace.${i}.${s}`,'屋架·斜撑（推定）',[X[i],6.47,s*2.45],[X[i],h(1.15)-.59,s*1.15],.12,.15,'interiorWood','beams',{level:3});
 // Corridor transverse beams follow the exact lean-to purlin underside contract.
 for(const z of [4.05,5.50]){const t=(z-3.98)/1.87,yy=4.30-.75*t+.10*t*t-.47;box(`corridor.bearing.${i}.${s}.${z}`,'廊架·承檩垫木','brackets',.25,yy-3.26,.25,X[i],(yy+3.26)/2,s*z,'wood');}
 beam(`corridor.beam.${i}.${s}`,'廊架·单步梁',[X[i],3.15,s*3.45],[X[i],3.15,s*5.50],.20,.22,'wood');
 }
}
// Gables are closed extruded wall profiles; curved firewalls are intentionally
// observation partitions, not individual historical masonry construction blocks.
for(const [side,x] of [[-1,-11.43],[1,11.43]]){
 const profile=[[-5.58,.32],[5.58,.32],[5.58,3.65],[4.15,4.35],[4.15,6.85]];
 for(let k=0;k<=32;k++){const z=4.15-8.3*k/32;profile.push([z,7.0+1.48*Math.sqrt(Math.max(0,1-(z/4.16)**2))+(side<0?.18:0)]);}
 profile.push([-4.15,4.35],[-5.58,3.65]);
 add(`gable.${side}`,side<0?'西封火山墙·半月轮廓（推定）':'东封火山墙·半月轮廓（推定）','walls',R.extrude(profile,.28,.008),[x,0,0],'plaster',[0,Math.PI/2,0],{evidenceIds:['E-004','A01'],description:'封火墙及弧形山面有文献依据；弧线、墙厚及东西高差为解释性采用值。连续墙体是数字观察分区。'});
 // Shared section lofts: adjacent coping segments have exactly the same end
 // profile. The underside follows actual wall triangles with a 2mm mortar embed.
 const wallPart=R.parts.find(p=>p.semanticId===`gable.${side}`),wallMesh=new T.Mesh(wallPart.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));wallMesh.position.copy(wallPart.position);wallMesh.quaternion.copy(wallPart.quaternion);wallMesh.updateMatrixWorld(true);
 const yyCache=new Map(),wallTop=z=>{const key=z.toFixed(8);if(yyCache.has(key))return yyCache.get(key);const zz=Math.max(-4.15+.000001,Math.min(4.15-.000001,z)),ray=new T.Raycaster(new T.Vector3(x,20,zz),new T.Vector3(0,-1,0)),hits=ray.intersectObject(wallMesh,false);if(!hits.length)throw Error('Missing wall top at '+z);const value=hits[0].point.y-.002;yyCache.set(key,value);return value;};
 const section=[[-.18,.018],[-.168,0],[.168,0],[.18,.018],[.18,.065],[.165,.080],[-.165,.080],[-.18,.065]];
 for(let k=0;k<32;k++){const z0=4.15-8.3*k/32,z1=4.15-8.3*(k+1)/32,verts=[],faces=[],N=section.length,sub=4;
  for(let j=0;j<=sub;j++){const z=z0+(z1-z0)*j/sub,y=wallTop(z);for(const [u,v] of section)verts.push([u,y+v,z]);}
  for(let j=0;j<sub;j++)for(let v=0;v<N;v++)faces.push([j*N+v,j*N+(v+1)%N,(j+1)*N+(v+1)%N,(j+1)*N+v]);
  faces.push(Array.from({length:N},(_,j)=>N-1-j));faces.push(Array.from({length:N},(_,j)=>sub*N+j));
  let g=R.mesh(verts,faces,'shared-section wall coping').toNonIndexed();g.computeVertexNormals();g.computeBoundingBox();const centre=g.boundingBox.getCenter(new T.Vector3());g.translate(-centre.x,-centre.y,-centre.z);
  add(`gable.coping.${side}.${k}`,'封火墙·共享剖面灰瓦压顶','roof',g,[x+centre.x,centre.y,centre.z],'tile',[0,0,0],{level:3,supportedBy:[wallPart.semanticId],description:'沿实际墙顶三角面取标高、2mm嵌入灰缝；相邻独立压顶共享端剖面，无直梁端头楔缝。'});
 }
 wallMesh.material.dispose();
 box(`gable.plinth.${side}`,'封火墙·灰砖墙脚','walls',.30,.62,11.16,x,.63,0,'brick');
}
// Lower room partitions: six bays, including western staircase. Each has a genuine doorway.
for(let i=1;i<6;i++){
 const x=X[i];for(const [a,b] of [[-3.78,1.12],[2.28,3.78]])box(`partition.${i}.${a}`,'一层·木板隔墙','walls',.085,2.77,b-a,x,1.705,(a+b)/2,'darkWood');
 box(`partition.${i}.lintel`,'一层·隔间门上板','walls',.085,.55,1.16,x,2.815,1.70,'darkWood');
 for(const z of [1.08,2.32])box(`partition.${i}.jamb.${z}`,'隔间·门框','walls',.13,2.22,.11,x,1.43,z,'wood');
}
// Facade leaves contain individual rails and vertical laths; apertures remain open.
let doorLeaves=0;
for(const side of [-1,1])for(let bay=0;bay<6;bay++)for(const upper of [false,true]){
 const a=X[bay]+.18,b=X[bay+1]-.18,mid=(a+b)/2,w=b-a,z=side*3.80,baseY=upper?4.30:G,top=upper?6.23:3.12,lev=upper?2:1;
 const n=bay===0?3:6,pitch=w/n;
 if(upper)box(`facade.${side}.${bay}.skirt`,'二层·窗下木裙墙','walls',w,.57,.10,mid,4.005,z,'darkWood',{level:2});
 for(let leaf=0;leaf<n;leaf++){
 const cx=a+(leaf+.5)*pitch,pw=pitch-.018,id=`facade.${side}.${bay}.${upper?'upper':'lower'}.${leaf}`;doorLeaves++;
 for(const s of [-1,1])box(id+'.stile.'+s,upper?'二层窗·边梃':'一层槅扇·边梃','walls',.055,top-baseY,.10,cx+s*(pw/2-.0275),(baseY+top)/2,z,'darkWood',{level:lev});
 for(const y of [baseY+.045,top-.045])box(id+'.rail.'+y,'门窗·横抹头','walls',pw-.11,.09,.10,cx,y,z,'wood',{level:lev});
 let grilleLow=upper?baseY+.09:baseY+1.12;
 if(!upper){box(id+'.panel','一层槅扇·裙板','walls',pw-.11,.94,.055,cx,baseY+.56,z,'darkWood');box(id+'.middle','一层槅扇·中抹头','walls',pw-.11,.09,.10,cx,baseY+1.075,z,'wood');}
 const nn=upper?3:2;
 for(let k=1;k<=nn;k++)box(id+'.lath.'+k,'门窗·独立竖棂','walls',.027,top-.09-grilleLow,.040,cx-pw/2+.055+(pw-.11)*k/(nn+1),(top-.09+grilleLow)/2,z,'darkWood',{level:lev});
 if(!upper)for(const y of [1.48,1.92,2.36,2.80])box(id+'.grid.'+y,'一层槅扇·横棂','walls',pw-.11,.025,.04,cx,y,z,'darkWood');
 }
 for(const y of [baseY,top])box(`facade.${side}.${bay}.${upper}.sill.${y}`,'门窗·通长槛框','walls',w,.10,.15,mid,y,z,'wood',{level:lev});
}
box('stair.landing','西偏楼梯·二层接步平台','ceiling',1.60,.08,.291,(H.xmin+H.xmax)/2,F-.04,-2.8045,'wood',{level:4});
// Straight stair in west bay, 20 separate treads, two strings and one handrail.
const sx=(H.xmin+H.xmax)/2,steps=20,run=5.4,rise=F-G;
for(let i=0;i<steps;i++){const top=G+rise*(i+1)/steps,z=2.75-run*(i+.5)/steps;box('stair.tread.'+i,'西偏楼梯·第'+(i+1)+'级踏板','ceiling',1.40,.07,run/steps+.018,sx,top-.035,z,'wood',{level:4,evidenceIds:['E-003','A01']});}
const stepSlope=rise/run,treadHalf=(run/steps+.018)/2,front=2.75-run*.5/steps+treadHalf,lastRear=2.75-run*(steps-.5)/steps-treadHalf;
const firstSeat=G+rise/steps-.07+.012,bottomY=z=>Math.max(G,firstSeat+(front-z)*stepSlope-.30),bottomBreak=front-(G+.30-firstSeat)/stepSlope;
// Triangulate the stair section by conforming vertical strips. This avoids
// nearly collinear earcut triangles along the repetitive tooth diagonal.
const sv=[],si=new Map(),sf=[],vertex=(x,y)=>{const key=x.toFixed(9)+':'+y.toFixed(9);if(!si.has(key)){si.set(key,sv.length);sv.push([x,y]);}return si.get(key);};
const breaks=[front,...Array.from({length:steps},(_,i)=>2.75-run*(i+.5)/steps-treadHalf),bottomBreak].sort((a,b)=>b-a);
let previousTop=null;for(let j=0;j<breaks.length-1;j++){const za=breaks[j],zb=breaks[j+1],middle=(za+zb)/2,index=Math.min(steps-1,Math.max(0,Math.floor((front-middle-.018)/(run/steps)))),top=G+rise*(index+1)/steps-.07+.012;
 const poly=[vertex(-za,bottomY(za)),vertex(-zb,bottomY(zb)),vertex(-zb,top),vertex(-za,top)];if(previousTop!==null&&previousTop<top-1e-8&&previousTop>bottomY(za)+1e-8)poly.push(vertex(-za,previousTop));
 const fan=[poly[1],...poly.slice(2),poly[0]];for(let k=1;k<fan.length-1;k++){const f=[fan[0],fan[k],fan[k+1]],a=sv[f[0]],b=sv[f[1]],c=sv[f[2]];if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0)f.reverse();sf.push(f);}previousTop=top;
}
const edgeCount=new Map();for(const f of sf)for(let k=0;k<3;k++){const a=f[k],b=f[(k+1)%3],key=Math.min(a,b)+':'+Math.max(a,b),v=edgeCount.get(key)||{n:0,a,b};v.n++;edgeCount.set(key,v);}
const sn=sv.length,sverts=sv.map(v=>[v[0],v[1],-.065]).concat(sv.map(v=>[v[0],v[1],.065])),sfaces=[];for(const f of sf){sfaces.push(f.slice().reverse());sfaces.push(f.map(i=>i+sn));}for(const e of edgeCount.values())if(e.n===1)sfaces.push([e.a,e.b,e.b+sn,e.a+sn]);
const stringGeometry=R.mesh(sverts,sfaces,'closed stepped stair string').toNonIndexed();stringGeometry.computeVertexNormals();
const railY=z=>G+1.06+(2.75-z)*stepSlope,railHalf=.0325*Math.sqrt(1+stepSlope*stepSlope);
for(const x of [sx-.73,sx+.73]){
 const str=add('stair.string.'+x,'西偏楼梯·齿口承托梯梁','ceiling',stringGeometry,[x,0,0],'darkWood',[0,Math.PI/2,0],{level:4,description:'连续闭合梯梁，每级平面承托与踏板实面嵌入12mm；非实测榫槽。底线、踏级和扶手共用坡度。'});
 beam('stair.handrail.'+x,'西偏楼梯·斜扶手',[x,railY(3.05),3.05],[x,railY(-2.85),-2.85],.065,.065,'darkWood','ceiling',{level:4});
 const sm=new T.Mesh(str.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));sm.position.copy(str.position);sm.quaternion.copy(str.quaternion);sm.updateMatrixWorld(true);
 for(let k=0;k<6;k++){const t=k/5,z=2.95-5.6*t,hit=new T.Raycaster(new T.Vector3(x,20,z),new T.Vector3(0,-1,0)).intersectObject(sm,false),bottom=hit.length?hit[0].point.y-.012:G,half=.025,profile=[[-(z+half),bottom],[-(z-half),bottom],[-(z-half),railY(z-half)-railHalf],[-(z+half),railY(z+half)-railHalf]];
  add(`stair.baluster.${x}.${k}`,'西偏楼梯·斜切贴合扶手立柱','ceiling',R.extrude(profile,.05,0),[x,0,0],'darkWood',[0,Math.PI/2,0],{level:4,supportedBy:hit.length?[str.semanticId]:['base.cap'],description:'顶面按扶手下表面斜切贴合；立柱底与梯梁嵌入12mm，首柱落地。'});
 }
 sm.material.dispose();
}
for(let k=0;k<12;k++)box('stair.guard.'+k,'楼梯洞口·二层护栏','ceiling',.045,.86,.045,H.xmax+.035,F+.43,H.zmin+k*(H.zmax-H.zmin)/11,'darkWood',{level:2});
box('stair.guardrail','楼梯洞口·护栏扶手','ceiling',.08,.07,H.zmax-H.zmin+.10,H.xmax+.035,F+.895,(H.zmin+H.zmax)/2,'darkWood',{level:2});
// Freestanding hollow book cabinets; door leaves, boards, shelf supports and bundles separate.
function cabinet(id,x,z,w=1.65,h=2.10,d=.72,rot=0){
 cabinetIds.push(id);const loc=(u,y,v)=>[x+u*Math.cos(rot)+v*Math.sin(rot),y,z-u*Math.sin(rot)+v*Math.cos(rot)];
 const cb=(s,n,ww,hh,dd,u,y,v,m='cabinet')=>add(id+'.'+s,n,'stage',R.box(ww,hh,dd,.006),loc(u,y,v),m,[0,rot,0],{level:4,evidenceIds:['E-006','A02']});
 for(const u of [-w/2+.07,w/2-.07])for(const v of [-d/2+.07,d/2-.07])cb(`leg.${u}.${v}`,'书橱·承足',.10,.22,.10,u,F+.11,v,'darkWood');
 for(const u of [-w/2+.035,w/2-.035])cb('side.'+u,'书橱·侧板',.07,h,d,u,F+.22+h/2,0);
 cb('back','书橱·背板',w-.14,h,.045,0,F+.22+h/2,-d/2+.0225);
 for(let k=0;k<5;k++){
  const yy=F+.22+k*h/4;cb('shelf.'+k,k===0?'书橱·底板':k===4?'书橱·顶板':'书橱·独立层板',w-.14,.045,d-.045,0,yy,0);
  if(k<4){for(const u of [-w/2+.10,w/2-.10])cb(`cleat.${k}.${u}`,'书橱·层板托条',.06,.04,d-.09,u,yy-.0425,0,'darkWood');
   for(let q=0;q<3;q++){const bx=(q-1)*(w-.20)/3;cb(`book.${k}.${q}`,'书函·陈设示意（非现藏清点）',(w-.26)/3,.20,.42,bx,yy+.1225,.015,'paper');cb(`cover.${k}.${q}`,'书函·布面封套',(w-.26)/3+.012,.012,.44,bx,yy+.2285,.015,'paintBlue');}
  }
 }
 for(const side of [-1,1]){
  const u=side*(w/4-.014),pw=w/2-.032,yy=F+.22+h/2;
  cb('door.'+side,'书橱·可独立移开的柜门',pw,h-.11,.045,u,yy,d/2+.025);
  for(const s of [-1,1])cb(`doorframe.${side}.${s}`,'书橱·门边框',.05,h-.04,.065,u+s*(pw/2-.025),yy,d/2+.032);
  const p=add(id+'.handle.'+side,'书橱·铜环拉手','ornament',new T.TorusGeometry(.045,.009,6,16),loc(side*.14,yy,d/2+.095),'bronze',[0,rot,0],{level:4});
  const front=d/2+.0475,pivotY=yy+.045,plate=add(id+'.handleMount.'+side,'书橱·铜环轴座','ornament',R.cylinder(.026,.026,.009,20),loc(side*.14,pivotY,front+.0025),'bronze',[0,0,0],{level:4,supportedBy:[id+'.door.'+side]});
  plate.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),rot).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2));
  const start=front+.007,end=d/2+.101,pin=add(id+'.handlePin.'+side,'书橱·铜环穿销','ornament',R.cylinder(.010,.010,end-start,16),loc(side*.14,pivotY,(start+end)/2),'bronze',[0,0,0],{level:4,supportedBy:[plate.semanticId]});pin.quaternion.copy(plate.quaternion);p.supportedBy=[pin.semanticId];
 }
}
// Cabinets form the internal divisions while the upper storey remains a continuous hall.
for(const x of [-6.8,-2.8,5.2])for(const z of [-2.6,-.8,1.0])cabinet(`cabinet.${x}.${z}`,x,z,1.62,2.10,.70,Math.PI/2);
cabinet('cabinet.central',1.2,-2.65,3.10,2.20,.82,0);
// Reading table and chair, not an imperial throne. The eastern bay remains book-free.
for(const x of [.0,2.4])for(const z of [-.45,.65])box(`table.leg.${x}.${z}`,'案台·腿足','stage',.09,.83,.09,x,F+.415,z,'wood');
box('table.top','案台·独立桌面','stage',2.65,.09,1.38,1.2,F+.875,.1,'wood');
for(const x of [.07,2.33])box('table.apron.'+x,'案台·横牙条','stage',.06,.18,1.1,x,F+.74,.1,'cabinet');
for(const z of [-.48,.68])box('table.rail.'+z,'案台·长牙条','stage',2.3,.18,.06,1.2,F+.74,z,'cabinet');
for(const x of [.95,1.45])for(const z of [-1.6,-1.12])box(`chair.leg.${x}.${z}`,'靠背椅·腿足','stage',.055,.48,.055,x,F+.24,z,'wood');
box('chair.seat','靠背椅·座板','stage',.65,.065,.62,1.2,F+.51,-1.36,'wood');
for(const x of [.93,1.47])box('chair.back.'+x,'靠背椅·后背柱','stage',.055,.75,.055,x,F+.88,-1.62,'wood');
box('chair.backpanel','靠背椅·背板','stage',.48,.40,.04,1.2,F+1.02,-1.62,'cabinet');
// Original lettering awaits licensed high-resolution tracing; no synthetic calligraphy.
for(const [id,x,y,z,w,hh] of [['inner',1.2,6.35,-2.10,1.75,.50],['outer',1.2,2.93,3.91,1.5,.44]]){
 box('plaque.'+id+'.board',id==='inner'?'宝書樓匾·底板（原字形待复原）':'天一阁题名位置·匾板示意','plaques',w,hh,.085,x,y,z,id==='outer'?'ivory':'ink',{description:'未取得可随包的高分辨率匾字素材；仅保留板框，未用系统字体或通用书法替代原物。',evidenceIds:['E-007','A02']});
 for(const s of [-1,1]){box(`plaque.${id}.rail.${s}`,'匾额·横框','plaques',w+.08,.045,.10,x,y+s*(hh/2+.0225),z,'wood');box(`plaque.${id}.stile.${s}`,'匾额·竖框','plaques',.045,hh,.10,x+s*(w/2+.0225),y,z,'wood');}
}
return {columns:columnIds.length,columnIds,columnPlacements:placements,doorLeaves,cabinetIds,interfaces,stairOpening:H,floorBoards:boardN,scope:'宝书楼主体、前后廊、半月封火墙、六开间、楼梯及二层书橱；标高和隐蔽屋架为推定；匾额实拍字形由独立细节模块加载。'};
};})();
