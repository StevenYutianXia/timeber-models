/* Extant exposed interior, later reinforcement and photographic conservation board. */
(function(){window.buildHallInterior=async function(R,P,M){
 const T=THREE,start=R.parts.length,C=P.interfaceContracts;
 const evidence='E-2024/E-2026：裸露梁架、现存支撑及残彩，室内塑像不存；本件形态/尺度为图像参照的解释。';
 function add(n,g,pos,m,c='cabinets',l=4){const p=R.part({name:n,geometry:g,position:pos,material:m,category:c,level:l,description:evidence});p.interiorAssembly={layer:'case',anchor:[0,1,0]};return p;}
 const box=(n,w,h,d,x,y,z,m='wood',c='cabinets',l=4,b=.005)=>add(n,R.box(w,h,d,b),[x,y,z],m,c,l);
 const touch=(a,b,axis='y',gap=0)=>C.push({a:a.name,b:b.name,axis,expectedGap:gap,tolerance:.003,kind:'declared direct support'});
 const floor=R.parts.find(p=>p.name==='台基·台明压顶');
 for(let j=0;j<14;j++)for(let i=0;i<14;i++){const step=6.76/14;const p=box(`室内·方砖 ${j+1}-${i+1}`,step-.004,.025,step-.004,-3.38+(i+.5)*step,1.0125,-3.38+(j+.5)*step,'floorStone','base',0,.002);p.interiorAssembly.layer='base';touch(floor,p);}
 // Three visible supports beneath a beam: unlike later repair timbers, the central base is dressed.
 for(const x of P.columnXs)for(const z of [-1.9,0,1.9]){
  const central=z===0,base=box(`现存支撑·垫石 ${x}/${z}`,central?.55:.36,.10,central?.55:.36,x,1.075,z,'stone');
  C.push({a:floor.name,b:base.name,axis:'y',expectedGap:.025,tolerance:.003,kind:'25 mm floor finish'});
  let bottom=1.125;
  if(central){const foot=add(`现存支撑·覆盆础 ${x}`,R.revolve([new T.Vector2(0,0),new T.Vector2(.245,0),new T.Vector2(.245,.05),new T.Vector2(.21,.14),new T.Vector2(.16,.17),new T.Vector2(0,.17)],24),[x,bottom,z],'stone');touch(base,foot);bottom+=.17;}
  const top=4.33,h=top-bottom,geo=z<0?R.box(.22,h,.25,.012):R.cylinder(central?.14:.10,central?.165:.14,h,24);
  const col=add(`现存支撑·${central?'中央圆柱':z<0?'方木支撑':'细圆支撑'} ${x}/${z}`,geo,[x,(bottom+top)/2,z],'redWood','columns',4);
  const cap=box(`现存支撑·承梁垫木 ${x}/${z}`,.34,.19,.55,x,4.425,z,'wood');touch(col,cap);
  const beam=R.parts.find(p=>p.name==='梁架·四椽栿 '+x);touch(cap,beam);col.interpretation='2026照片可见一榀下三根不同支撑；两榀按同类关系配置，背面位置与总数为解释性推定，非五代原始柱网';
 }
 // Later eave props. Top contact driven by shared roof corner height when supplied.
 const propX=4.65,propZ=4.6909090909,top=4.85823354;
 const hipMeshes=R.parts.filter(p=>p.name.includes('角梁 ')).map(p=>{const m=new T.Mesh(p.geometry,new T.MeshBasicMaterial());m.position.copy(p.position);m.quaternion.copy(p.quaternion);m.scale.copy(p.scale);m.updateMatrixWorld();return m;});
 const ray=new T.Raycaster(),fitted=[];
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const x=sx*propX,z=sz*propZ,foot=box(`擎檐柱·石础 ${sx}/${sz}`,.39,.08,.39,x,1.04,z,'stone','columns',1);touch(floor,foot);
  const mid=(1.08+top)/2,N=96,rings=32,verts=[],uv=[],idx=[];let hits=0;
  function sample(xx,zz){ray.set(new T.Vector3(x+xx,1,z+zz),new T.Vector3(0,1,0));const hit=ray.intersectObjects(hipMeshes)[0];if(!hit)throw Error('Missing hip beam at eave prop');hits++;return hit.point.y-mid;}
  verts.push(0,sample(0,0),0);uv.push(.5,.5);
  for(let r=1;r<=rings;r++)for(let i=0;i<N;i++){const a=i*2*Math.PI/N,rad=.11*r/rings,xx=Math.cos(a)*rad,zz=Math.sin(a)*rad;verts.push(xx,sample(xx,zz),zz);uv.push(xx/.32+.5,zz/.32+.5);}
  const at=(r,i)=>1+(r-1)*N+(i+N)%N;
  for(let i=0;i<N;i++)idx.push(0,at(1,i+1),at(1,i));
  for(let r=1;r<rings;r++)for(let i=0;i<N;i++){const a=at(r,i),b=at(r,i+1),c=at(r+1,i+1),d=at(r+1,i);idx.push(a,b,c,a,c,d);}
  const lower=verts.length/3;for(let i=0;i<N;i++){const a=i*2*Math.PI/N;verts.push(.16*Math.cos(a),1.08-mid,.16*Math.sin(a));uv.push(i/N,0);}
  const center=verts.length/3;verts.push(0,1.08-mid,0);uv.push(.5,.5);
  for(let i=0;i<N;i++){const ni=(i+1)%N;idx.push(lower+i,at(rings,i),at(rings,ni),lower+i,at(rings,ni),lower+ni,center,lower+i,lower+ni);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);const flat=geo.toNonIndexed();flat.computeVertexNormals();flat.computeBoundingBox();fitted.push({x,z,topVerticesFitted:hits,capRadialRings:rings,capSegments:N});
  const col=add(`擎檐柱·后加旧木 ${sx}/${sz}`,flat,[x,mid,z],'wood','columns',1);touch(foot,col);delete col.interiorAssembly;delete foot.interiorAssembly;
  col.interpretation='四角后加擎檐柱；前两根现状清楚可见，背侧定位参照对称推定';
 }
 // Secondary side-wall ties seat against the same masonry/column datums.
 for(const s of [-1,1])for(const z of [-1.78,1.78]){
  const q=R.beam(`梁架·山面劄牵 ${s}/${z}`,'beams',2,[s*3.575,4.62,z],[s*1.7875,4.62,z],.20,.23,'wood',evidence);q.interiorAssembly={layer:'tie',anchor:[0,1,0]};
 }
 // Worn colour is a painted surface, not fictitious sculpture. Neutral base + restrained pigment.
 function paintMap(){const c=document.createElement('canvas');c.width=1024;c.height=128;const x=c.getContext('2d');x.fillStyle='#75665b';x.fillRect(0,0,1024,128);let seed=933;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  x.fillStyle='#6e4840';x.fillRect(8,12,1008,104);x.strokeStyle='#777e77';x.lineWidth=4;x.strokeRect(14,16,996,96);
  for(let i=0;i<8;i++){x.strokeStyle=i%2?'#7e8580':'#596666';x.lineWidth=3;x.beginPath();for(let j=0;j<80;j++){const a=j/79*Math.PI*3.8,r=24-j*.23;const px=64+i*128+Math.cos(a)*r,py=64+Math.sin(a)*r;j?x.lineTo(px,py):x.moveTo(px,py);}x.stroke();}
  for(let i=0;i<12500;i++){const k=Math.floor(rand()*55)+100;x.fillStyle=`rgba(${k+15},${k+8},${k},${.12+rand()*.45})`;x.fillRect(rand()*1024,rand()*128,rand()*14,1+rand()*5);}const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;}
 M.wornPaint=new T.MeshStandardMaterial({color:0xffffff,map:paintMap(),roughness:.98,metalness:0});
 for(const x of P.columnXs)for(const s of [-1,1]){
  const p=box(`室内·四椽栿残彩 ${x}/${s}`,7.10,.34,.003,x+s*.1715,4.72,0,'wornPaint');p.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2);p.description='清代残彩的分布与低饱和色关系参照实景；纹样为简化示意，不逐笔复原，不标作实测雕刻。';p.interpretation='薄数字彩绘层，原物为彩绘，无浮雕';
 }
 // Lime-coated inner gable fields: existing mural ground retained; figures not invented.
 const S=P.roof.hipJoinZ,G=P.roof.gableHalfWidth,ry=z=>P.roof.eaveY+(P.roof.ridgeY-P.roof.eaveY)*Math.pow(1-Math.abs(z)/P.roof.eaveHalfDepth,1.35),sill=ry(S)-.20;
 for(const side of [-1,1]){const profile=[[-S+.10,sill+.01],[S-.10,sill+.01]];for(let i=0;i<=32;i++){const z=S-.10-(2*S-.20)*i/32;profile.push([z,ry(z)-.21]);}const p=add(`室内·${side>0?'东':'西'}山花灰抹底`,R.extrude(profile,.04,0),[side*(G-.09),0,0],'plaster');p.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2);p.description='实景山花内侧存壁画残迹。本模型保留灰抹底与可读梁架，残存人物/笔画未取得正射图，不作臆造复原。';}
 // Mark structural interior members for dedicated exploration, without making a ceiling.
 for(const p of R.parts)if(['beams','brackets','rafters'].includes(p.category)&&!p.interiorAssembly){p.interiorAssembly={layer:p.category==='rafters'?'rib':'tie',anchor:[0,1,0]};}
 if(window.TIANTAI_PLAQUE){
  const S=window.TIANTAI_PLAQUE,img=new Image();img.src=S.dataURL;await img.decode();const tex=new T.Texture(img);tex.encoding=T.sRGBEncoding;tex.needsUpdate=true;M.noticePhoto=new T.MeshStandardMaterial({color:0xffffff,map:tex,roughness:.92,metalness:0});
  // Board, printed face, green surround and hanging battens are independent closed parts.
  const W=.94,H=.625,y=3.6725,z=3.84;
  const board=box('文保题牌·木底板',W,H,.035,0,y,z,'darkWood','plaques',1);delete board.interiorAssembly;
  const face=box('文保题牌·原照字面',W-.05,H-.05,.004,0,y,z+.0195,'noticePhoto','plaques',1,0);delete face.interiorAssembly;
  // Custom planar UVs on front/back of closed thin solid keep the complete source visible.
  const g=face.geometry.clone(),pos=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/(W-.05)+.5,pos.getY(i)/(H-.05)+.5);face.geometry=g;
  for(const s of [-1,1]){const q=box('文保题牌·竖框 '+s,.028,H,.046,s*(W-.028)/2,y,z+.005,'paintGreen','plaques',1);delete q.interiorAssembly;}
  for(const s of [-1,1]){const q=box('文保题牌·横框 '+s,W-.056,.028,.046,0,y+s*(H-.028)/2,z+.005,'paintGreen','plaques',1);delete q.interiorAssembly;}
  for(const x of [-.30,.30]){const q=box('文保题牌·挂带 '+x,.035,.36,.0325,x,3.95,3.80625,'darkWood','plaques',1);delete q.interiorAssembly;C.push({a:q.name,b:board.name,axis:'z',expectedGap:0,tolerance:.0001,kind:'hanging batten to board back'});}
  const source={sourceURL:S.sourceURL,author:S.author,license:S.license,role:'photographic-notice',isHistoricPlaque:false,nativePixels:S.nativePixels||null,interpretation:'现存文保告示，照片像素保留，未补造不可辨小字；非天台庵题名匾。'};
  for(const p of R.parts.filter(p=>p.category==='plaques')){p.plaqueEvidence=source;p.evidenceIds=['E-PLAQUE'];p.description=source.interpretation;}
  C.push({a:board.name,b:face.name,axis:'z',expectedGap:0,tolerance:.0001,kind:'printed face on board'});
 }
 P.interiorDiagnostics={parts:R.parts.length-start,statues:0,ceiling:false,laterProps:6,externalProps:4,eavePropSeats:fitted,plaque:!!window.TIANTAI_PLAQUE,limits:'无凭空补塑像、佛坛或藻井。残彩仅分色示意；后加内柱精确位置未测绘。'};
};})();
