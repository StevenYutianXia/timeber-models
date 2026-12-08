(function(){
'use strict';
const $=id=>document.getElementById(id),plan=window.PAGODA_PLAN;
const state={mode:'whole',level:'all',explode:0,spread:0,categories:new Set(Object.keys(plan.categories)),selected:null,material:'natural',lighting:'studio',autoRotate:false,interiorOnly:false,sculptureOnly:false};
const scene=new THREE.Scene(),root=new THREE.Group();root.name='古青莲寺弥勒殿_独立构件';scene.add(root);
const camera=new THREE.PerspectiveCamera(36,1,.1,1800);
let renderer,controls,transform,registry,batches=[],materials={},proxy=null,outline=null,dirty=true,ready=false,toastTimer,layoutChanged=false;
const clipPlane=new THREE.Plane(new THREE.Vector3(-1,0,0),0),matrix=new THREE.Matrix4(),zero=new THREE.Matrix4().makeScale(0,0,0),tempPosition=new THREE.Vector3(),tempQuaternion=new THREE.Quaternion();
const catLift={base:0,columns:1,walls:2,beams:5,brackets:3,rafters:8,roof:12,cabinets:2,statues:1,plaques:3};
const catSpread={base:0,columns:.45,beams:.6,brackets:.75,walls:1.3,rafters:1,roof:1.1,cabinets:.55,statues:.35,plaques:1};
const levelDefs=plan.levels||[{id:0,name:'台基',y:.6},{id:1,name:'殿身',y:4},{id:2,name:'铺作梁架',y:8},{id:3,name:'屋面',y:12},{id:4,name:'壁藏内陈',y:3}];
const levelName=n=>(levelDefs.find(l=>l.id===n)||{}).name||'构件';
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();let pointerStart=null,lastHover=0;
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3200);}
function invalidate(shadow=false){dirty=true;if(shadow&&renderer)renderer.shadowMap.needsUpdate=true;}
function texture(kind){
  const c=document.createElement('canvas');c.width=256;c.height=512;const ctx=c.getContext('2d');
  const bg='#fafafa';ctx.fillStyle=bg;ctx.fillRect(0,0,256,512);
  let seed=1056;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  if(kind==='wood'||kind==='red'){
    // Neutral grain only: base colour is specified once by the material palette.
    for(let i=0;i<150;i++){
      const x=random()*256,w=1+random()*8;
      ctx.fillStyle=`rgba(68,68,68,${.012+random()*.026})`;ctx.fillRect(x,0,w,512);
    }
    for(let i=0;i<440;i++){
      const x=random()*256;ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x+Math.sin(i)*5,180,x+Math.cos(i)*5,330,x+Math.sin(i*.2)*3,512);
      ctx.strokeStyle=`rgba(30,30,30,${.012+random()*.035})`;ctx.lineWidth=.35+random()*.85;ctx.stroke();
    }
    for(let i=0;i<26;i++){
      const x=random()*256,y=random()*512;ctx.fillStyle=`rgba(255,255,255,${.08+random()*.12})`;
      ctx.beginPath();ctx.ellipse(x,y,2+random()*9,18+random()*55,0,0,Math.PI*2);ctx.fill();
    }
    for(let i=0;i<14;i++){
      const x=random()*256,y=random()*450;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+1,y+30+random()*85);ctx.strokeStyle='rgba(28,28,28,.08)';ctx.lineWidth=.6;ctx.stroke();
    }
  }else{for(let i=0;i<16000;i++){const a=random()*.06;ctx.fillStyle=`rgba(${random()>.5?'40,40,40':'255,255,255'},${a})`;ctx.fillRect(random()*256,random()*512,.5+random()*2,.5+random()*2);}}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;
}
function sculptureTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(256,256);
  let seed=1038;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4,v=Math.round(249+Math.sin(x*.08)*Math.sin(y*.07)*2+(random()-.5)*5);pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;pixels.data[i+3]=255;}
  ctx.putImageData(pixels,0,0);const map=new THREE.CanvasTexture(canvas);map.wrapS=map.wrapT=THREE.RepeatWrapping;map.encoding=THREE.sRGBEncoding;map.anisotropy=4;return map;
}
function makeMaterials(){
  const wood=texture('wood'),red=texture('red'),tile=texture('tile'),stone=texture('stone');
  const defs={wood:[0x70665a,wood,.88],ceilingWood:[0x645b4c,wood,.94],ceilingPaint:[0x5b5b50,wood,.96],paper:[0xb4a480,stone,.99],darkWood:[0x48443e,wood,.93],redWood:[0x713e35,red,.88],stone:[0xaaa59b,stone,.98],plaster:[0xb09c7d,stone,.96],cabinet:[0x764333,red,.91],gilt:[0xaa8b51,null,.69],tile:[0x525553,tile,.92],bronze:[0x77746a,null,.62],gold:[0xa58c53,null,.55]};
  for(const [key,[color,map,roughness]] of Object.entries(defs))materials[key]=new THREE.MeshStandardMaterial({color,map,roughness,metalness:key==='bronze'?.55:['gold','gilt'].includes(key)?.5:0});
  const pigment=sculptureTexture(),sculptureDefs={sculptSkin:[0xc2a084,.9,0],sculptRed:[0x8b4538,.94,0],sculptBlue:[0x4d646c,.95,0],sculptGreen:[0x60725d,.95,0],sculptOchre:[0xa6814c,.94,0],sculptIvory:[0xc7baa2,.93,0],sculptHair:[0x38332e,.92,0],sculptGold:[0xb2975d,.79,.15],sculptEye:[0x3b322c,.7,0],sculptLip:[0x80514a,.93,0]};
  for(const [key,[color,roughness,metalness]] of Object.entries(sculptureDefs))materials[key]=new THREE.MeshStandardMaterial({color,roughness,metalness,map:['sculptEye','sculptHair'].includes(key)?null:pigment});
  for(const [key,color] of Object.entries({floorBrick:0x886650,plaqueRed:0x974d38,grayBrick:0x5e6366,ridgeStone:0x858987,floorStone:0x5e5d56,greenTile:0x486354,paintBlue:0x4b6268,paintGreen:0x647465,ivory:0xbdb69f,wallRed:0x874a3e,plaqueBlack:0x242b29,sculptRobeAsh:0x8f897c,sculpRobeAsh:0x8f897c,sculptOldGold:0x92744c,sculptPaleClay:0xb5afa0})){materials[key]=new THREE.MeshStandardMaterial({color,roughness:key==='sculptOldGold'?.50:.94,metalness:key==='sculptOldGold'?.42:0});}
  for(const [key,value] of Object.entries(plan.materialColors||{})){if(materials[key])materials[key].color.set(value);}
  // Neutral 1.28 m square brick atlas: nominal 320 x 80 mm courses.
  // Physical UV coordinates are generated on every masonry face below.
  const bc=document.createElement('canvas');bc.width=bc.height=1024;const bx=bc.getContext('2d');
  bx.fillStyle='#f4f4f4';bx.fillRect(0,0,1024,1024);let brickSeed=1973;
  const randomBrick=()=>{brickSeed=(brickSeed*1664525+1013904223)>>>0;return brickSeed/4294967296;};
  for(let row=0;row<16;row++)for(let col=-1;col<5;col++){
    const x=col*256+(row%2)*128,y=row*64,v=Math.round(219+randomBrick()*27);
    bx.fillStyle=`rgb(${v},${v},${v})`;bx.fillRect(x+3,y+3,250,58);
    for(let j=0;j<28;j++){const q=Math.round(145+randomBrick()*95);bx.fillStyle=`rgba(${q},${q},${q},.14)`;bx.fillRect(x+4+randomBrick()*246,y+5+randomBrick()*53,2+randomBrick()*15,1+randomBrick()*5);}
    bx.strokeStyle='rgba(100,100,100,.16)';bx.lineWidth=1;bx.beginPath();bx.moveTo(x+4,y+60);bx.lineTo(x+251,y+60);bx.stroke();
  }
  const brick=new THREE.CanvasTexture(bc);brick.encoding=THREE.sRGBEncoding;brick.wrapS=brick.wrapT=THREE.RepeatWrapping;brick.repeat.set(1/1.28,1/1.28);brick.anisotropy=8;
  materials.brickWall=materials.grayBrick.clone();materials.brickWall.map=brick;
  for(const m of Object.values(materials)){m.color.convertSRGBToLinear();m.clippingPlanes=[];m.clipShadows=true;}
}

function prepareTimberUVs(){
  const cache=new Map(),keys=['x','y','z'],normal=new THREE.Vector3();
  for(const p of registry.parts){if(!['wood','darkWood','redWood','ceilingWood','ceilingPaint','cabinet'].includes(p.material))continue;
    if(cache.has(p.geometry.uuid)){p.geometry=cache.get(p.geometry.uuid);continue;}
    const source=p.geometry,g=source.clone();g.computeBoundingBox();const dims=g.boundingBox.getSize(new THREE.Vector3()),main=keys.reduce((a,b)=>dims[a]>dims[b]?a:b),cross=keys.filter(k=>k!==main),ps=g.attributes.position,ns=g.attributes.normal,old=g.attributes.uv,uv=[];
    for(let i=0;i<ps.count;i++){
      normal.fromBufferAttribute(ns,i);const v={x:ps.getX(i),y:ps.getY(i),z:ps.getZ(i)};
      if(/Cylinder/.test(g.type)&&old){uv.push(old.getX(i)*Math.PI*Math.max(dims.x,dims.z),old.getY(i)*dims.y);continue;}
      const across=Math.abs(normal[cross[0]])>Math.abs(normal[cross[1]])?cross[1]:cross[0];uv.push(v[across],v[main]);
    }
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));cache.set(source.uuid,g);p.geometry=g;
  }
}
function prepareMasonryUVs(){
  const world=new THREE.Vector3(),normal=new THREE.Vector3();
  for(const p of registry.parts){if(p.material!=='brickWall')continue;
    const g=p.geometry.clone(),ps=g.attributes.position,ns=g.attributes.normal,uv=[];
    for(let i=0;i<ps.count;i++){
      world.fromBufferAttribute(ps,i).multiply(p.scale).applyQuaternion(p.quaternion).add(p.position);
      normal.fromBufferAttribute(ns,i).applyQuaternion(p.quaternion);
      if(Math.abs(normal.y)>.7)uv.push(world.x,world.z);
      else if(Math.abs(normal.x)>.7)uv.push(world.z,world.y);
      else uv.push(world.x,world.y);
    }
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeBoundingBox();p.geometry=g;
  }
}
function compile(){
  for(const p of registry.parts)if(p.category==='plaques'){p.plaqueEvidence={object:'wooden carved door lintel, not a lettered plaque',sourceId:'E03',lettering:'No legible large inscription in the available frontal photographs; no letters invented',carving:'Simplified geometric interpretation; not a tracing or measured relief'};p.evidenceIds=['E03'];}
  prepareTimberUVs();prepareMasonryUVs();

  const missing=[...new Set(registry.parts.filter(p=>!materials[p.material]).map(p=>p.material))];if(missing.length)throw Error('构件材质未定义：'+missing.join('、'));
  for(const [key,factor] of [['tileWarm',1.045],['tileDark',.95]]){materials[key]=materials.tile.clone();materials[key].color.multiplyScalar(factor);}for(const p of registry.parts){if(p.material==='tile'&&p.roofAssembly&&['panTile','capTile'].includes(p.roofAssembly.layer)){if(p.id%7===0)p.material='tileWarm';else if(p.id%7===1)p.material='tileDark';}}
  const groups=new Map();
  for(const p of registry.parts){const key=p.geometry.uuid+'|'+p.material+'|'+p.category;let group=groups.get(key);if(!group){group={parts:[],geometry:p.geometry,material:materials[p.material]||materials.wood,category:p.category};groups.set(key,group);}group.parts.push(p);}
  for(const g of groups.values()){
    g.mesh=new THREE.InstancedMesh(g.geometry,g.material,g.parts.length);g.mesh.name=g.category;g.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);g.mesh.frustumCulled=false;g.mesh.castShadow=true;g.mesh.receiveShadow=true;g.mesh.userData.batch=g;g.mesh.userData.originalMaterial=g.material;
    g.parts.forEach((p,i)=>{p.batch=g;p.instance=i;});root.add(g.mesh);batches.push(g);
  }
}
function visible(p){return (!state.sculptureOnly||!!p.sculptureAssembly)&&(!state.interiorOnly||!!p.interiorAssembly)&&!p.hidden&&state.categories.has(p.category)&&(state.level==='all'||p.level===Number(state.level));}
function layoutOffset(p,out){
  const x=state.explode/100,s=state.spread/100;
  if(p.sculptureAssembly){
    const a=p.sculptureAssembly,anchor=a.anchor||[0,0,0],front=a.front||[0,0,1],lifts={base:0,body:.35,robe:.8,hand:1.4,head:2.2,crown:3.2,jewelry:4,halo:4.8},forward={hand:1.2,jewelry:1.8,halo:-1.4}[a.component]||0;
    return out.set(s*((p.position.x-anchor[0])*.65+anchor[0]*.35+front[0]*forward),x*(lifts[a.component]??1),s*((p.position.z-anchor[2])*.65+anchor[2]*.35+front[2]*forward));
  }
  if(p.interiorAssembly){
    const a=p.interiorAssembly,anchor=a.anchor||[0,0,0],front=a.front||[0,0,1],door=a.layer==='door'?s*1.5:0;
    const lifts={base:0,case:.65,door:1.4,balcony:2.6,bracket:3.8,roof:5.4,bridge:2.6,bearing:1.5,tie:2.8,joint:4,rim:5.5,rib:7,panel:8.5,crown:10,suspension:11,statue:.6,plinth:.3,moulding:.9};
    return out.set(s*((p.position.x-anchor[0])*.55+anchor[0]*.25)+front[0]*door,x*(lifts[a.layer]??2),s*((p.position.z-anchor[2])*.55+anchor[2]*.25)+front[2]*door);
  }
  if(p.roofAssembly){
    // A roof is a layered assembly. Every board/tile gets its own centre-based spread,
    // while every material layer has a different lift. Zero restores the exact model.
    const a=p.roofAssembly,lifts={purlin:6.5,rafter:8,hipRafter:8,fascia:8,sheathing:10.5,bedding:13,panTile:15.5,capTile:18,eaveTile:18,ridge:20.5,gable:8};
    const dir=a.outward||[0,0,0],lift=lifts[a.layer]??12;
    return out.set(s*(p.position.x*.65+dir[0]*2),x*lift,s*(p.position.z*.65+dir[2]*2));
  }
  const radius=Math.hypot(p.position.x,p.position.z),rad=s*(catSpread[p.category]??1)*8;
  return out.set(radius>.05?p.position.x/radius*rad:0,(catLift[p.category]||0)*x,radius>.05?p.position.z/radius*rad:0);
}
function currentTransform(p){layoutOffset(p,tempPosition).add(p.position).add(p.offset);tempQuaternion.copy(p.quaternion).multiply(p.rotationOffset);matrix.compose(tempPosition,tempQuaternion,p.scale);return matrix;}
function updateAssembly(){
  for(const g of batches){let any=false;for(const p of g.parts){const v=visible(p)&&p!==state.selected;g.mesh.setMatrixAt(p.instance,v?currentTransform(p):zero);if(v)any=true;}g.mesh.visible=any;g.mesh.instanceMatrix.needsUpdate=true;}
  if(state.selected&&proxy){if(visible(state.selected)){currentTransform(state.selected).decompose(proxy.position,proxy.quaternion,proxy.scale);proxy.updateMatrixWorld();proxy.visible=true;transform.visible=true;updateOutline();}else selectPart(null);}
  invalidate(true);
}
function updateOutline(){if(outline&&proxy){outline.box.setFromObject(proxy);outline.visible=proxy.visible;}}
function buildLayers(){
  $('layers').innerHTML=Object.entries(plan.categories).filter(([key])=>(registry.counts[key]||0)>0).map(([key,c])=>`<label class="layer" title="${c.name}：${(registry.counts[key]||0).toLocaleString()}件"><input type="checkbox" data-category="${key}" checked><span class="swatch" style="background:${c.color}"></span><span>${c.name}</span><span class="count">${(registry.counts[key]||0).toLocaleString()}</span></label>`).join('');
  document.querySelectorAll('[data-category]').forEach(el=>el.addEventListener('change',()=>{if(el.checked)state.categories.add(el.dataset.category);else state.categories.delete(el.dataset.category);updateAssembly();}));
}
function syncLayerUI(){document.querySelectorAll('[data-category]').forEach(el=>el.checked=state.categories.has(el.dataset.category));}
function chooseMode(mode){
  state.mode=mode;state.interiorOnly=false;state.sculptureOnly=false;state.level='all';document.querySelectorAll('[data-level]').forEach(b=>b.classList.toggle('active',b.dataset.level==='all'));state.categories=new Set(Object.keys(plan.categories));
  if(mode==='structure')for(const key of ['roof','rafters','walls','ceiling'])state.categories.delete(key);
  state.explode=mode==='exploded'?65:0;state.spread=0;
  document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));syncLayerUI();syncSliders();applyMaterial();updateAssembly();
  $('view-caption').textContent={whole:'三间正殿 · 唐代彩塑',structure:'揭开瓦面与围护 · 观察梁柱和铺作',section:'纵向剖切 · 观察墙体与梁架',exploded:'构造分组展开 · 独立构件保留装配位置'}[mode];
  viewCamera(mode==='exploded'?'exploded':'hero');
}
function roofDetail(){
  selectPart(null);chooseMode('exploded');state.level='3';state.categories=new Set(['roof','rafters']);
  state.explode=70;state.spread=40;
  document.querySelectorAll('[data-level]').forEach(b=>b.classList.toggle('active',b.dataset.level==='3'));
  syncSliders();syncLayerUI();updateAssembly();viewCamera('exploded');searchParts();
  $('view-caption').textContent='屋面逐件 · 椽 → 望板 → 灰背分区 → 板瓦 → 筒瓦';
}
function interiorDetail(name='interior'){
  selectPart(null);chooseMode('whole');state.lighting='interior';$('lighting').value='interior';updateLighting();
  camera.fov=name==='caisson'?72:65;camera.updateProjectionMatrix();
  const poses={interior:[[0,2.6,2.9],[0,3.5,-2.5]],altar:[[0,2.7,2.5],[0,3.2,-2.6]],guardians:[[2.65,2.65,2.6],[-2.4,3.6,-1.4]],caisson:[[0,2.2,2.5],[0,6.2,-.1]],...plan.cameraViews};
  const pose=poses[name]||poses.interior;setCamera(...pose);$('canvas-wrap').dataset.camera=name;
  $('view-caption').textContent={interior:'走入殿内 · 露明梁架与开阔内空间',altar:'正向观察 · 垂足坐佛与胁侍彩塑',guardians:'侧向观察 · 门窗、墙面和梁架',caisson:'梁架仰视 · 抬梁与檩椽体系'}[name]||'室内观察';
}
function interiorExplode(){
  selectPart(null);chooseMode('exploded');state.interiorOnly=true;state.explode=65;state.spread=45;
  state.lighting='interior';$('lighting').value='interior';updateLighting();
  $('search').value='';$('catalog').open=false;syncSliders();syncLayerUI();updateAssembly();viewCamera('exploded');
  $('view-caption').textContent='室内细拆 · 佛坛、彩塑与围护';
}
function sculptureFigure(name='sculpture'){
  const figures=plan.sculptureDiagnostics?.figures||[];
  if(name==='guardian')return figures.find(f=>/诸天|天王|guardian/i.test(f.name+' '+f.pose))||figures.find(f=>/菩萨|bodhisattva/i.test(f.name+' '+f.role))||figures[0];
  return figures.find(f=>/主尊|主佛|buddha/i.test(f.name+' '+f.role)&&/中|中央/.test(f.name))||figures.find(f=>/主尊|主佛|buddha/i.test(f.name+' '+f.role))||figures[0];
}
function sculptureDetail(name='sculpture'){
  selectPart(null);chooseMode('whole');state.lighting='interior';$('lighting').value='interior';updateLighting();
  const figure=sculptureFigure(name),anchor=figure?.anchor||[0,2,-2],height=figure?.height||4,front=figure?.front||[0,0,1],target=[anchor[0],anchor[1]+height*.56,anchor[2]],distance=Math.max(2.2,height*1.05);
  camera.fov=58;camera.updateProjectionMatrix();
  setCamera([target[0]+front[0]*distance,target[1]+height*.08,target[2]+front[2]*distance],target);$('canvas-wrap').dataset.camera=name;
  $('view-caption').textContent=(name==='guardian'?'伴像近看':'造像近看')+' · '+(figure?.name||'彩塑、衣纹与手势');
}
function sculptureSolo(){
  selectPart(null);chooseMode('whole');state.sculptureOnly=true;state.lighting='interior';$('lighting').value='interior';updateLighting();
  $('search').value='';$('catalog').open=false;syncSliders();syncLayerUI();updateAssembly();fitCamera([.3,.12,1]);$('view-caption').textContent='造像独看 · 室内造像与独立构件';
}
function sculptureExplode(){
  selectPart(null);chooseMode('exploded');state.sculptureOnly=true;state.explode=65;state.spread=40;state.lighting='interior';$('lighting').value='interior';updateLighting();
  $('search').value='';$('catalog').open=false;syncSliders();syncLayerUI();updateAssembly();viewCamera('exploded');$('view-caption').textContent='造像细拆 · 衣袍、头面、双手、冠饰、璎珞与背光';
}
function syncSliders(){$('explode').value=state.explode;$('spread').value=state.spread;$('explode-value').value=state.explode+'%';$('spread-value').value=state.spread+'%';}
function chooseLevel(level){
  selectPart(null);state.level=String(level);document.querySelectorAll('[data-level]').forEach(b=>b.classList.toggle('active',b.dataset.level===state.level));updateAssembly();viewCamera(state.explode>30?'exploded':'hero');
}
function setCamera(pos,target){camera.position.set(...pos);controls.target.set(...target);controls.update();invalidate();}
function assemblyBounds(){
  const box=new THREE.Box3();for(const p of registry.parts){if(!visible(p))continue;box.union(p.geometry.boundingBox.clone().applyMatrix4(currentTransform(p)));}
  return box.isEmpty()?new THREE.Box3(new THREE.Vector3(-18,0,-14),new THREE.Vector3(18,17,14)):box;
}
function fitCamera(direction){
  const box=assemblyBounds(),center=box.getCenter(new THREE.Vector3()),dir=new THREE.Vector3(...direction).normalize();
  const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),dir).normalize(),up=new THREE.Vector3().crossVectors(dir,right).normalize();
  const tanY=Math.tan(camera.fov*Math.PI/360),tanX=tanY*camera.aspect;let distance=1;
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const q=new THREE.Vector3(x,y,z).sub(center),depth=q.dot(dir);distance=Math.max(distance,depth+Math.abs(q.dot(up))/tanY,depth+Math.abs(q.dot(right))/tanX);}
  setCamera(center.clone().addScaledVector(dir,distance*1.18).toArray(),center.toArray());
}
function viewCamera(name){
  camera.fov=36;camera.updateProjectionMatrix();
  if(['sculpture','guardian'].includes(name)){sculptureDetail(name);return;}
  if(plan.cameraViews?.[name]&&!['plaque','interior','altar','guardians','caisson'].includes(name)){setCamera(...plan.cameraViews[name]);$('canvas-wrap').dataset.camera=name;return;}
  if(name==='detail')setCamera(...(plan.cameraViews?.detail||[[4.1,4.7,7.8],[2,4.65,3.56]]));
  else if(name==='plaque'){chooseMode('whole');setCamera(...(plan.cameraViews?.plaque||[[0,3.6,8.5],[0,3.6,3.56]]));}
  else if(['interior','altar','guardians','caisson'].includes(name)){interiorDetail(name);return;}
  else fitCamera(name==='front'?[0,.05,1]:name==='rear'?[0,.05,-1]:name==='side'?[1,.08,0]:name==='top'?[0,1,.001]:[.75,.45,1]);
  $('canvas-wrap').dataset.camera=name;
}
function materialFor(g){
  if(state.material==='natural')return g.material;
  if(!g.debugMaterials)g.debugMaterials={};
  if(!g.debugMaterials[state.material]){const color=state.material==='categories'?plan.categories[g.category].color:state.material==='wire'?0x303030:0x777777;const material=new THREE.MeshStandardMaterial({color,roughness:1,metalness:0,wireframe:state.material==='wire'});material.color.convertSRGBToLinear();g.debugMaterials[state.material]=material;}
  return g.debugMaterials[state.material];
}
function applyMaterial(){
  const clipping=state.mode==='section'?[clipPlane]:[];
  for(const g of batches){g.mesh.material=materialFor(g);g.mesh.material.clippingPlanes=clipping;g.mesh.material.clipShadows=true;g.mesh.material.needsUpdate=true;}
  if(proxy&&state.selected){const old=proxy.material;proxy.material=materialFor(state.selected.batch).clone();if(proxy.material.emissive){proxy.material.emissive.setHex(0x45300b);proxy.material.emissiveIntensity=.23;}proxy.material.clippingPlanes=clipping;old.dispose();}invalidate(true);
}
function selectPart(p){
  const prev=state.selected;transform.detach();
  if(proxy){scene.remove(proxy);proxy.material.dispose();proxy=null;}if(outline){scene.remove(outline);outline.geometry.dispose();outline.material.dispose();outline=null;}
  state.selected=p;
  if(prev){prev.batch.mesh.setMatrixAt(prev.instance,visible(prev)?currentTransform(prev):zero);prev.batch.mesh.instanceMatrix.needsUpdate=true;}
  if(!p){$('selected-controls').hidden=true;$('selected-name').textContent='点选任意构件';$('selected-description').textContent='选中柱、梁、斗栱或瓦片，沿彩色坐标轴拖动，就能把它从建筑中取出。';invalidate();return;}
  const mat=materialFor(p.batch).clone();if(mat.emissive){mat.emissive.setHex(0x45300b);mat.emissiveIntensity=.23;}mat.clippingPlanes=state.mode==='section'?[clipPlane]:[];
  proxy=new THREE.Mesh(p.geometry,mat);proxy.name=p.name;proxy.castShadow=proxy.receiveShadow=true;currentTransform(p).decompose(proxy.position,proxy.quaternion,proxy.scale);scene.add(proxy);proxy.updateMatrixWorld();
  p.batch.mesh.setMatrixAt(p.instance,zero);p.batch.mesh.instanceMatrix.needsUpdate=true;
  outline=new THREE.Box3Helper(new THREE.Box3().setFromObject(proxy),0xa77d36);scene.add(outline);transform.attach(proxy);transform.setMode('translate');transform.setSize(.85);$('move-tool').classList.add('active');$('rotate-tool').classList.remove('active');
  $('selected-name').textContent=p.name;$('selected-description').textContent=p.description;$('selected-controls').hidden=false;$('selected-meta').textContent=`${levelName(p.level)} / ${plan.categories[p.category].name} / 编号 ${String(p.id+1).padStart(5,'0')}`;syncOffsetFields();invalidate(true);
}
function syncOffsetFields(){const p=state.selected;if(!p)return;['x','y','z'].forEach(axis=>$('offset-'+axis).value=p.offset[axis].toFixed(2));}
function focusSelected(){if(!proxy)return;const box=new THREE.Box3().setFromObject(proxy),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()).length(),dir=camera.position.clone().sub(controls.target).normalize();controls.target.copy(center);camera.position.copy(center).addScaledVector(dir,Math.max(3,size*1.8));controls.update();invalidate();}
function resetAll(){state.autoRotate=false;controls.autoRotate=false;$('auto-rotate').classList.remove('active');state.material='natural';$('material-mode').value='natural';state.lighting='studio';$('lighting').value='studio';updateLighting();selectPart(null);for(const p of registry.parts){p.offset.set(0,0,0);p.rotationOffset.identity();p.hidden=false;}state.level='all';document.querySelectorAll('[data-level]').forEach(b=>b.classList.toggle('active',b.dataset.level==='all'));chooseMode('whole');layoutChanged=false;toast('全部构件已回到原始装配位置');}
function hitAt(event){
  const rect=renderer.domElement.getBoundingClientRect();mouse.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(mouse,camera);
  const hits=ray.intersectObjects(batches.filter(g=>g.mesh.visible).map(g=>g.mesh),false);
  for(const h of hits){if(state.mode==='section'&&clipPlane.distanceToPoint(h.point)<-.001)continue;const p=h.object.userData.batch.parts[h.instanceId];if(visible(p))return p;}return null;
}
function searchParts(){const q=$('search').value.trim();const items=registry.parts.filter(p=>(!q||p.name.includes(q))&&(state.level==='all'||p.level===Number(state.level)));$('search-results').replaceChildren();for(const p of items.slice(0,70)){const b=document.createElement('button');b.textContent=p.name;b.addEventListener('click',()=>{state.interiorOnly=false;state.sculptureOnly=false;p.hidden=false;state.categories.add(p.category);syncLayerUI();updateAssembly();selectPart(p);focusSelected();});$('search-results').appendChild(b);}$('search-note').textContent=items.length>70?`找到 ${items.length.toLocaleString()} 件，显示前 70 件；输入更具体的关键词。`:`找到 ${items.length} 件`;}
function downloadBlob(blob,name){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),15000);}
function exportPNG(){invalidate();renderer.render(scene,camera);const c=document.createElement('canvas');c.width=renderer.domElement.width;c.height=renderer.domElement.height;const ctx=c.getContext('2d');ctx.fillStyle='#eeede5';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(renderer.domElement,0,0);ctx.fillStyle='#46543e';ctx.font='24px serif';ctx.fillText('古青莲寺弥勒殿 · 营造解构',28,40);ctx.font='12px sans-serif';ctx.fillStyle='#7d8771';ctx.fillText('依据公开资料的解释性模型 · 细部为参数化近似',28,c.height-22);c.toBlob(b=>downloadBlob(b,'古青莲寺弥勒殿-'+state.mode+'.png'));}
function buildExportRoot(){
  const exportRoot=new THREE.Group();exportRoot.name='Guqinglian_Maitreya_Hall';
  exportRoot.userData={model:plan.name,description:plan.evidence,unit:'metre',dimensionBasis:'Parameterised model bounds, not a measured survey',orientation:'+Z model front, +Y up; geographic orientation unverified',sources:plan.sources,version:plan.version,exportState:'original complete assembly'};
  const mats=new Map(),getMat=name=>{if(!mats.has(name)){const m=materials[name].clone();m.clippingPlanes=null;mats.set(name,m);}return mats.get(name);};
  const levels={};for(const l of levelDefs){levels[l.id]=new THREE.Group();levels[l.id].name=l.name;exportRoot.add(levels[l.id]);}
  for(const p of registry.parts){
    const mesh=new THREE.Mesh(p.geometry,getMat(p.material in materials?p.material:'wood'));mesh.name=p.name;
    mesh.position.copy(p.position);mesh.quaternion.copy(p.quaternion);mesh.scale.copy(p.scale);mesh.visible=true;
    mesh.userData={partId:p.id,assemblyPose:{position:p.position.toArray(),quaternion:p.quaternion.toArray(),scale:p.scale.toArray()},evidenceIds:p.evidenceIds,interpretation:p.interpretation,category:p.category,level:p.level,description:p.description,...(p.roofAssembly?{roofAssembly:p.roofAssembly}:{}),...(p.interiorAssembly?{interiorAssembly:p.interiorAssembly}:{}),...(p.sculptureAssembly?{sculptureAssembly:p.sculptureAssembly}:{}),source:p.source||p.photoSource||'参数化解释性模型',semanticId:p.semanticId||p.name,plaqueEvidence:p.plaqueEvidence||null,supportedBy:p.supportedBy||null};
    (levels[p.level]||exportRoot).add(mesh);
  }
  exportRoot.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(exportRoot),size=bounds.getSize(new THREE.Vector3());
  exportRoot.userData.modelBounds={min:bounds.min.toArray(),max:bounds.max.toArray()};
  exportRoot.userData.dimensionsMetres=size.toArray();exportRoot.userData.height=size.y;
  return exportRoot;
}
async function exportGLB(){
  $('export-glb').disabled=true;toast('正在导出完整装配模型，请稍候…');
  await new Promise(r=>setTimeout(r,50));let exportRoot;
  try{
    exportRoot=buildExportRoot();
    await new Promise((resolve,reject)=>{
      const exporter=new THREE.GLTFExporter();
      exporter.parse(exportRoot,data=>{downloadBlob(new Blob([data],{type:'model/gltf-binary'}),'古青莲寺弥勒殿-独立构件.glb');resolve();},{binary:true,onlyVisible:true,truncateDrawRange:true});
    });
    toast('完整模型已导出；当前拆解布局保持不变');
  }catch(e){console.error(e);toast('导出失败：'+e.message);}
  finally{$('export-glb').disabled=false;if(exportRoot){const mats=new Set();exportRoot.traverse(o=>{if(o.isMesh)mats.add(o.material);});for(const m of mats)m.dispose();}}
}

function saveLayout(){const data={model:'guqinglian-mile-hall',version:plan.version,cameraFov:camera.fov,cameraName:$('canvas-wrap').dataset.camera,lighting:state.lighting,material:state.material,interiorOnly:state.interiorOnly,sculptureOnly:state.sculptureOnly,mode:state.mode,level:state.level,explode:state.explode,spread:state.spread,categories:[...state.categories],camera:camera.position.toArray(),target:controls.target.toArray(),parts:registry.parts.filter(p=>p.hidden||p.offset.lengthSq()>0||p.rotationOffset.w!==1).map(p=>({id:p.id,name:p.name,offset:p.offset.toArray(),quaternion:p.rotationOffset.toArray(),hidden:p.hidden}))};downloadBlob(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'古青莲寺弥勒殿-拆解布局.json');}
function loadLayout(data){
  if(data.model!=='guqinglian-mile-hall'||data.version!==plan.version||!Array.isArray(data.parts))throw Error('不是此版本古青莲寺弥勒殿的布局文件');
  const finiteArray=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<10000);
  if(!finiteArray(data.camera,3)||!finiteArray(data.target,3))throw Error('视角数据无效');
  for(const q of data.parts){if(!Number.isInteger(q.id)||!registry.parts[q.id]||registry.parts[q.id].name!==q.name||!finiteArray(q.offset,3)||!finiteArray(q.quaternion,4))throw Error('构件数据无效');}
  resetAll();chooseMode(['whole','structure','section','exploded'].includes(data.mode)?data.mode:'whole');state.level=['all',...levelDefs.map(l=>String(l.id))].includes(String(data.level))?String(data.level):'all';state.explode=Math.max(0,Math.min(100,Number(data.explode)||0));state.spread=Math.max(0,Math.min(100,Number(data.spread)||0));state.categories=new Set((data.categories||[]).filter(x=>plan.categories[x]));
  state.interiorOnly=data.interiorOnly===true;state.sculptureOnly=data.sculptureOnly===true;
  for(const q of data.parts){const p=registry.parts[q.id];p.offset.fromArray(q.offset);p.rotationOffset.fromArray(q.quaternion).normalize();p.hidden=!!q.hidden;}
  syncSliders();syncLayerUI();document.querySelectorAll('[data-level]').forEach(b=>b.classList.toggle('active',b.dataset.level===state.level));state.lighting=['studio','interior','raking','flat'].includes(data.lighting)?data.lighting:'studio';state.material=['natural','categories','clay','wire'].includes(data.material)?data.material:'natural';$('lighting').value=state.lighting;$('material-mode').value=state.material;updateLighting();applyMaterial();updateAssembly();camera.fov=Number.isFinite(data.cameraFov)&&data.cameraFov>=25&&data.cameraFov<=90?data.cameraFov:36;camera.updateProjectionMatrix();setCamera(data.camera,data.target);$('canvas-wrap').dataset.camera=typeof data.cameraName==='string'?data.cameraName:'custom';toast('已载入拆解布局');
}
function wireEvents(){
  $('sculpture-only')?.addEventListener('click',sculptureSolo);$('sculpture-explode')?.addEventListener('click',sculptureExplode);
  $('interior-detail').addEventListener('click',()=>interiorDetail());$('interior-explode').addEventListener('click',interiorExplode);
  $('roof-detail').addEventListener('click',roofDetail);
  document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>chooseMode(b.dataset.mode)));
  document.querySelectorAll('[data-camera]').forEach(b=>b.addEventListener('click',()=>viewCamera(b.dataset.camera)));
  document.querySelectorAll('[data-level]').forEach(b=>b.addEventListener('click',()=>{chooseLevel(b.dataset.level);searchParts();}));
  for(const key of ['explode','spread'])$(key).addEventListener('input',()=>{state[key]=Number($(key).value);syncSliders();updateAssembly();viewCamera(state.explode>30?'exploded':'hero');});
  $('reset-all').addEventListener('click',resetAll);$('show-all').addEventListener('click',()=>{state.interiorOnly=false;state.sculptureOnly=false;state.level='all';state.categories=new Set(Object.keys(plan.categories));for(const p of registry.parts)p.hidden=false;document.querySelectorAll('[data-level]').forEach(b=>b.classList.toggle('active',b.dataset.level==='all'));syncLayerUI();updateAssembly();toast('已显示全部构件图层');});
  $('auto-rotate').addEventListener('click',()=>{state.autoRotate=!state.autoRotate;controls.autoRotate=state.autoRotate;$('auto-rotate').classList.toggle('active',state.autoRotate);invalidate();});
  $('material-mode').addEventListener('change',()=>{state.material=$('material-mode').value;applyMaterial();});
  $('lighting').addEventListener('change',()=>{state.lighting=$('lighting').value;updateLighting();});
  $('move-tool').addEventListener('click',()=>setTransformMode('translate'));$('rotate-tool').addEventListener('click',()=>setTransformMode('rotate'));
  ['x','y','z'].forEach(axis=>$('offset-'+axis).addEventListener('change',()=>{if(!state.selected)return;const val=Number($('offset-'+axis).value);if(!Number.isFinite(val))return;state.selected.offset[axis]=Math.max(-500,Math.min(500,val));layoutChanged=true;updateAssembly();syncOffsetFields();}));
  $('focus-part').addEventListener('click',focusSelected);$('hide-part').addEventListener('click',()=>{if(state.selected){state.selected.hidden=true;selectPart(null);updateAssembly();}});$('reset-part').addEventListener('click',()=>{if(state.selected){state.selected.offset.set(0,0,0);state.selected.rotationOffset.identity();updateAssembly();syncOffsetFields();toast('选中构件已复位');}});
  $('search').addEventListener('input',searchParts);$('catalog').addEventListener('toggle',()=>{if($('catalog').open)searchParts();});
  $('about').addEventListener('click',()=>$('about-dialog').showModal());$('close-dialog').addEventListener('click',()=>$('about-dialog').close());$('about-dialog').addEventListener('click',e=>{if(e.target===$('about-dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
  $('export-png').addEventListener('click',exportPNG);$('export-glb').addEventListener('click',exportGLB);$('save-layout').addEventListener('click',saveLayout);$('load-layout').addEventListener('click',()=>$('layout-file').click());$('layout-file').addEventListener('change',async e=>{try{const f=e.target.files[0];if(f)loadLayout(JSON.parse(await f.text()));}catch(e){toast(e.message);}e.target.value='';});
  window.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName)||$('about-dialog').open)return;if(e.key==='Escape')selectPart(null);if(e.key.toLowerCase()==='w')setTransformMode('translate');if(e.key.toLowerCase()==='r')setTransformMode('rotate');if(e.key.toLowerCase()==='f')focusSelected();if(e.key==='Delete'||e.key==='Backspace'){if(state.selected){e.preventDefault();$('hide-part').click();}}});
  renderer.domElement.addEventListener('pointerdown',e=>{pointerStart={x:e.clientX,y:e.clientY,time:performance.now(),axis:transform.axis};});
  renderer.domElement.addEventListener('pointerup',e=>{if(!pointerStart||e.button!==0)return;const d=Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y);if(d<5&&!pointerStart.axis&&!transform.dragging){const p=hitAt(e);if(p)selectPart(p);else if(performance.now()-pointerStart.time<300)selectPart(null);}pointerStart=null;});
  renderer.domElement.addEventListener('pointermove',e=>{if(pointerStart||transform.dragging||performance.now()-lastHover<160)return;lastHover=performance.now();const p=hitAt(e),el=$('hover-name');if(p){const r=$('stage').getBoundingClientRect();el.textContent=p.name;el.style.display='block';el.style.left=Math.min(e.clientX-r.left+12,r.width-250)+'px';el.style.top=e.clientY-r.top+14+'px';}else el.style.display='none';});
  renderer.domElement.addEventListener('pointerleave',()=>$('hover-name').style.display='none');
  transform.addEventListener('dragging-changed',e=>{controls.enabled=!e.value;invalidate(true);});
  transform.addEventListener('objectChange',()=>{const p=state.selected;if(!p||!proxy)return;layoutOffset(p,tempPosition);p.offset.copy(proxy.position).sub(p.position).sub(tempPosition);p.rotationOffset.copy(p.quaternion).invert().multiply(proxy.quaternion);layoutChanged=true;syncOffsetFields();updateOutline();invalidate(true);});
  transform.addEventListener('change',()=>invalidate());controls.addEventListener('change',()=>invalidate());window.addEventListener('resize',resize);
}
function setTransformMode(mode){transform.setMode(mode);$('move-tool').classList.toggle('active',mode==='translate');$('rotate-tool').classList.toggle('active',mode==='rotate');invalidate();}
const keyLight=new THREE.DirectionalLight(0xffffff,1.4),fillLight=new THREE.DirectionalLight(0xf1f4ff,.6),sky=new THREE.HemisphereLight(0xffffff,0x8e9193,.95);
const interiorFill=new THREE.PointLight(0xfff7eb,0,30,1),rearFill=new THREE.PointLight(0xfffaf3,0,20,1);
function updateLighting(){interiorFill.intensity=state.lighting==='interior'?.72:0;rearFill.intensity=state.lighting==='interior'?.42:0;fillLight.intensity=state.lighting==='interior'?.3:.5;keyLight.position.set(...(state.lighting==='raking'?[40,15,0]:[-25,45,35]));keyLight.intensity=state.lighting==='flat'?.5:state.lighting==='interior'?.85:1.15;sky.intensity=state.lighting==='flat'?1.7:state.lighting==='interior'?.48:.75;keyLight.castShadow=state.lighting!=='flat';invalidate(true);}
function resize(){const w=$('canvas-wrap').clientWidth,h=$('canvas-wrap').clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();if(ready){const name=$('canvas-wrap').dataset.camera;if(state.explode>30)viewCamera('exploded');else if(['hero','front','rear','side','top','exploded'].includes(name))viewCamera(name);}invalidate();}
function setupScene(){
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.localClippingEnabled=true;$('canvas-wrap').appendChild(renderer.domElement);
  controls=new THREE.OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.085;controls.minDistance=.4;controls.maxDistance=420;controls.maxPolarAngle=Math.PI*.94;controls.autoRotateSpeed=.5;
  transform=new THREE.TransformControls(camera,renderer.domElement);scene.add(transform);
  scene.add(keyLight,fillLight,sky,interiorFill,rearFill);interiorFill.position.set(0,4,2);rearFill.position.set(0,4,-3);keyLight.target.position.set(0,3,0);scene.add(keyLight.target);keyLight.shadow.mapSize.set(2048,2048);Object.assign(keyLight.shadow.camera,{left:-21,right:21,top:24,bottom:-21,near:1,far:150});keyLight.shadow.bias=-.0002;keyLight.shadow.normalBias=.006;fillLight.position.set(50,30,-40);updateLighting();
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(2000,2000),new THREE.ShadowMaterial({color:0x646a52,opacity:.17}));ground.rotation.x=-Math.PI/2;ground.position.y=-.06;ground.receiveShadow=true;scene.add(ground);
  const grid=new THREE.GridHelper(28,28,0xbcc2b3,0xd0d5c6);grid.position.y=-.045;grid.material.transparent=true;grid.material.opacity=.15;scene.add(grid);
  const ringPoints=[];for(let i=0;i<=128;i++){const a=i/128*Math.PI*2;ringPoints.push(new THREE.Vector3(Math.cos(a)*11,-.015,Math.sin(a)*11));}const ring=new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPoints),new THREE.LineDashedMaterial({color:0xa8b29f,dashSize:.45,gapSize:.3,transparent:true,opacity:.5}));ring.computeLineDistances();scene.add(ring);
  resize();
}
function animate(){requestAnimationFrame(animate);if(!ready)return;controls.update();if(dirty||state.autoRotate||transform.dragging){renderer.render(scene,camera);dirty=false;}}
function diagnostics(){let triangles=0;const geos=new Set();for(const p of registry.parts){triangles+=(p.geometry.index?p.geometry.index.count:p.geometry.attributes.position.count)/3;geos.add(p.geometry);}return {parts:registry.parts.length,categories:registry.counts,uniqueGeometries:geos.size,batches:batches.length,triangles,render:{...renderer.info.render},memory:{...renderer.info.memory},threeRevision:THREE.REVISION,state:{mode:state.mode,level:state.level,explode:state.explode,spread:state.spread},seed:plan.seed};}
async function init(){try{setupScene();makeMaterials();await new Promise(r=>setTimeout(r,30));registry=createPagodaRegistry();buildPagodaStructure(registry,plan);await new Promise(r=>setTimeout(r,10));buildPagodaRoofs(registry,plan);if(window.buildHallInterior)await buildHallInterior(registry,plan,materials);if(window.buildHallInteriorFrame)buildHallInteriorFrame(registry,plan);if(window.buildHallSculptures)plan.sculptureDiagnostics=buildHallSculptures(registry,plan)||plan.sculptureDiagnostics;if(window.buildHallFurnishings)buildHallFurnishings(registry,plan);if(window.buildHallCeilings)buildHallCeilings(registry,plan);if(window.buildOriginalPlaques)await buildOriginalPlaques(registry,plan,materials);else if(window.buildHallPlaqueGeometry)buildHallPlaqueGeometry(registry,plan,materials);compile();buildLayers();$('level-buttons').innerHTML='<button data-level="all" class="active">全貌</button>'+levelDefs.map(l=>`<button data-level="${l.id}" title="${l.name}">${l.name}</button>`).join('');wireEvents();const hasSculptures=registry.parts.some(p=>p.sculptureAssembly);document.querySelectorAll('[data-sculpture-controls]').forEach(el=>el.hidden=!hasSculptures);updateAssembly();viewCamera('hero');$('part-count').textContent=registry.parts.length.toLocaleString();$('catalog-total').textContent=registry.parts.length.toLocaleString()+' 件';ready=true;$('loading').style.display='none';window.__qinglian=window.__hall=window.__pagoda={state,registry,scene,root,camera,controls,renderer,transform,selectPart,chooseMode,chooseLevel,viewCamera,updateAssembly,resetAll,diagnostics,loadLayout,exportGLB,buildExportRoot,assemblyBounds,layoutOffset,roofDetail,interiorDetail,interiorExplode,sculptureDetail,sculptureSolo,sculptureExplode,sculptureFigure,materials,get selectedMesh(){return proxy;},setSliders(e,s){state.explode=e;state.spread=s;syncSliders();updateAssembly();},setCamera};animate();}catch(e){console.error(e);$('loading').innerHTML='<strong>模型暂时未能载入</strong><small></small>';$('loading').querySelector('small').textContent=e.message;}}
init();
})();
