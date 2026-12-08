(function(){
'use strict';
const $=id=>document.getElementById(id),plan=window.PAGODA_PLAN;
const state={mode:'whole',level:'all',explode:0,spread:0,categories:new Set(Object.keys(plan.categories)),selected:null,material:'natural',lighting:'studio',autoRotate:false};
const scene=new THREE.Scene(),root=new THREE.Group();root.name='天一阁_独立构件';scene.add(root);
const camera=new THREE.PerspectiveCamera(36,1,.1,1800);
let renderer,controls,transform,registry,batches=[],materials={},proxy=null,outline=null,dirty=true,ready=false,toastTimer,layoutChanged=false;
const clipPlane=new THREE.Plane(new THREE.Vector3(-1,0,0),0),matrix=new THREE.Matrix4(),zero=new THREE.Matrix4().makeScale(0,0,0),tempPosition=new THREE.Vector3(),tempQuaternion=new THREE.Quaternion();
const catLift={base:0,columns:1,walls:2,beams:5,brackets:3,rafters:8,roof:12,ceiling:6.5,stage:2,ornament:4,plaques:3};
const catSpread={base:0,columns:.45,beams:.6,brackets:.75,walls:1.3,rafters:1,roof:1.1,ceiling:.6,stage:.6,ornament:.7,plaques:1};
const levelDefs=plan.levels||[{id:0,name:'台基',y:.6},{id:1,name:'底层',y:2},{id:2,name:'二层',y:5},{id:3,name:'屋面',y:7},{id:4,name:'书柜 · 楼梯',y:4}];
const levelName=n=>(levelDefs.find(l=>l.id===n)||{}).name||'构件';
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();let pointerStart=null,lastHover=0;
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3200);}
function invalidate(shadow=false){dirty=true;if(shadow&&renderer)renderer.shadowMap.needsUpdate=true;}
/* r128: base colors are explicitly converted from sRGB once. Neutral maps do
 * not contain a second brown/green tint. Both maps survive GLB export. */
function texture(kind){
  const colorCanvas=document.createElement('canvas'),surfaceCanvas=document.createElement('canvas');
  colorCanvas.width=surfaceCanvas.width=256;colorCanvas.height=surfaceCanvas.height=512;
  const ctx=colorCanvas.getContext('2d'),sctx=surfaceCanvas.getContext('2d'),colorPixels=ctx.createImageData(256,512),surfacePixels=sctx.createImageData(256,512);
  let seed=20261106;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let y=0;y<512;y++)for(let x=0;x<256;x++){
    const i=(y*256+x)*4,wood=kind==='wood'||kind==='paint'||kind==='lacquer';
    const grain=wood?Math.sin(x*.55+Math.sin(y*.019)*1.5)*Math.sin(x*.16)+Math.sin(x*.083+y*.004)*.7:Math.sin(x*.047)*Math.sin(y*.039)+Math.sin(x*.13+y*.07)*.35;
    const amplitude=kind==='wood'?4.0:kind==='lacquer'?3.4:kind==='paint'?1.8:2.0;
    const value=Math.round(Math.max(kind==='lacquer'?233:238,Math.min(254,247+grain*amplitude+(random()-.5)*2)));
    colorPixels.data[i]=colorPixels.data[i+1]=colorPixels.data[i+2]=value;colorPixels.data[i+3]=255;
    // glTF G=roughness, B=metalness. The same packed texture is required by
    // the bundled r128 exporter; a roughness-only map would be discarded.
    const wear=Math.sin(x*.073+Math.sin(y*.012)*1.1)*Math.cos(y*.005)+grain*.35;
    const surfaceValue=kind==='lacquer'?238+wear*8:kind==='wood'?242+wear*8:245+grain*3;
    surfacePixels.data[i]=255;surfacePixels.data[i+1]=Math.round(Math.max(kind==='lacquer'?208:225,Math.min(254,surfaceValue+(random()-.5)*3)));surfacePixels.data[i+2]=255;surfacePixels.data[i+3]=255;
  }
  ctx.putImageData(colorPixels,0,0);sctx.putImageData(surfacePixels,0,0);
  const color=new THREE.CanvasTexture(colorCanvas),surface=new THREE.CanvasTexture(surfaceCanvas);
  color.encoding=THREE.sRGBEncoding;surface.encoding=THREE.LinearEncoding;
  for(const t of [color,surface]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;}
  return {color,surface};
}
function makeMaterials(){
  const maps={wood:texture('wood'),paint:texture('paint'),lacquer:texture('lacquer'),mineral:texture('mineral'),tile:texture('tile')};
  // Base values are a photograph-informed palette, not sampled shadow colors
  // or a claim of calibrated pigment reflectance. See research.md.
  const defs={
    ink:[0x201e1a,'paint',.93,0],
    wood:[0x64422f,'wood',.78,0],interiorWood:[0x704034,'lacquer',.62,0],ceilingWood:[0x594c3c,'wood',.9,0],
    ceilingPaint:[0x5b4a39,'paint',.82,0],paper:[0xd9cfac,'mineral',.94,0],
    darkWood:[0x3c2924,'wood',.72,0],redWood:[0x50352d,'lacquer',.68,0],
    stone:[0xaaa89f,'mineral',.94,0],plaster:[0xcecec7,'mineral',.95,0],
    cabinet:[0x573324,'lacquer',.66,0],gilt:[0xc7a553,'paint',.52,.35],
    tile:[0x565653,'tile',.91,0],bronze:[0x71654a,'mineral',.67,.55],
    gold:[0xc9a249,'paint',.42,.6],greenTile:[0x50544d,'tile',.90,0],
    ochreTile:[0x827b69,'tile',.90,0],brick:[0x656362,'mineral',.95,0],
    paintBlue:[0x345d73,'paint',.81,0],paintGreen:[0x437868,'paint',.81,0],
    ivory:[0xe0d8b9,'mineral',.9,0]
  };
  for(const [key,[color,kind,roughness,metalness]] of Object.entries(defs)){
    const map=maps[kind];const m=new THREE.MeshStandardMaterial({color,map:map.color,roughnessMap:map.surface,metalnessMap:map.surface,roughness,metalness});
    m.color.convertSRGBToLinear();m.clippingPlanes=[];m.clipShadows=true;
    m.userData={palette:'photograph-informed-2026-11-07-neutral-v1.1',baseColorSRGB:'#'+color.toString(16).padStart(6,'0'),texture:'neutral albedo modulation plus linear packed roughness/metalness'};
    materials[key]=m;
  }
}

function compile(){
  const groups=new Map();
  for(const p of registry.parts){const key=p.geometry.uuid+'|'+p.material+'|'+p.category;let group=groups.get(key);if(!group){group={parts:[],geometry:p.geometry,material:materials[p.material]||materials.wood,category:p.category};groups.set(key,group);}group.parts.push(p);}
  for(const g of groups.values()){
    g.mesh=new THREE.InstancedMesh(g.geometry,g.material,g.parts.length);g.mesh.name=g.category;g.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);g.mesh.frustumCulled=false;g.mesh.castShadow=true;g.mesh.receiveShadow=true;g.mesh.userData.batch=g;g.mesh.userData.originalMaterial=g.material;
    g.parts.forEach((p,i)=>{p.batch=g;p.instance=i;});root.add(g.mesh);batches.push(g);
  }
}
function visible(p){return !p.hidden&&state.categories.has(p.category)&&(state.level==='all'||p.level===Number(state.level));}
function layoutOffset(p,out){
  const x=state.explode/100,s=state.spread/100;
  if(p.roofAssembly){
    // A roof is a layered assembly. Every board/tile gets its own centre-based spread,
    // while every material layer has a different lift. Zero restores the exact model.
    const a=p.roofAssembly,lifts={purlin:6.5,rafter:8,hipRafter:8,fascia:8,sheathing:10.5,bedding:13,panTile:15.5,capTile:18,eaveTile:18,ridge:20.5,gable:8};
    const dir=a.outward||[0,0,0],lift=lifts[a.layer]??12;
    return out.set(s*(p.position.x*.65+dir[0]*2),x*lift,s*(p.position.z*.65+dir[2]*2));
  }
  const radius=Math.hypot(p.position.x,p.position.z),rad=s*(catSpread[p.category]??1)*8;
  return out.set(radius>.05?p.position.x/radius*rad+s*p.position.x*.3:0,(catLift[p.category]||0)*x,radius>.05?p.position.z/radius*rad+s*p.position.z*.3:0);
}
function currentTransform(p){layoutOffset(p,tempPosition).add(p.position).add(p.offset);tempQuaternion.copy(p.quaternion).multiply(p.rotationOffset);matrix.compose(tempPosition,tempQuaternion,p.scale);return matrix;}
function updateAssembly(){
  for(const g of batches){let any=false;for(const p of g.parts){const v=visible(p)&&p!==state.selected;g.mesh.setMatrixAt(p.instance,v?currentTransform(p):zero);if(v)any=true;}g.mesh.visible=any;g.mesh.instanceMatrix.needsUpdate=true;}
  if(state.selected&&proxy){if(visible(state.selected)){currentTransform(state.selected).decompose(proxy.position,proxy.quaternion,proxy.scale);proxy.updateMatrixWorld();proxy.visible=true;transform.visible=true;updateOutline();}else selectPart(null);}
  invalidate(true);
}
function updateOutline(){if(outline&&proxy){outline.box.setFromObject(proxy);outline.visible=proxy.visible;}}
function buildLayers(){
  $('layers').innerHTML=Object.entries(plan.categories).map(([key,c])=>`<label class="layer" title="${c.name}：${(registry.counts[key]||0).toLocaleString()}件"><input type="checkbox" data-category="${key}" checked><span class="swatch" style="background:${c.color}"></span><span>${c.name}</span><span class="count">${(registry.counts[key]||0).toLocaleString()}</span></label>`).join('');
  document.querySelectorAll('[data-category]').forEach(el=>el.addEventListener('change',()=>{if(el.checked)state.categories.add(el.dataset.category);else state.categories.delete(el.dataset.category);updateAssembly();}));
}
function syncLayerUI(){document.querySelectorAll('[data-category]').forEach(el=>el.checked=state.categories.has(el.dataset.category));}
function chooseMode(mode){
  selectPart(null);
  state.mode=mode;state.level='all';document.querySelectorAll('[data-level]').forEach(b=>b.classList.toggle('active',b.dataset.level==='all'));state.categories=new Set(Object.keys(plan.categories));
  if(mode==='structure')for(const key of ['roof','walls','ceiling'])state.categories.delete(key);
  state.explode=mode==='exploded'?65:0;state.spread=0;
  document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));syncLayerUI();syncSliders();applyMaterial();updateAssembly();
  $('view-caption').textContent={whole:'二层藏书楼 · 六间格局 · 灰瓦硬山',structure:'揭开瓦面与围护 · 观察柱梁与楼层',section:'纵向剖切 · 观察楼梯、书柜与屋架',exploded:'构造分组展开 · 独立构件保留装配位置'}[mode];
  viewCamera(mode==='exploded'?'exploded':'hero');
}
function roofDetail(){
  selectPart(null);chooseMode('exploded');state.level='3';state.categories=new Set(['roof','rafters']);
  state.explode=70;state.spread=40;
  document.querySelectorAll('[data-level]').forEach(b=>b.classList.toggle('active',b.dataset.level==='3'));
  syncSliders();syncLayerUI();updateAssembly();viewCamera('exploded');searchParts();
  $('view-caption').textContent='屋面逐件 · 椽 → 望板 → 灰背分区 → 板瓦 → 筒瓦';
}
function caissonDetail(){
  selectPart(null);chooseMode('whole');state.lighting='interior';$('lighting').value='interior';updateLighting();
  state.categories=new Set(['ceiling','beams','columns','brackets','base']);syncLayerUI();updateAssembly();
  setCamera([-16,5.8,8],[-10,2.3,0]);
  $('stage').classList.add('close-view');$('canvas-wrap').dataset.camera='caisson';$('view-caption').textContent='西侧楼梯 · 揭开围护观察（构造推定）';
}
function interiorView(){
  selectPart(null);chooseMode('whole');state.lighting='interior';$('lighting').value='interior';updateLighting();camera.fov=55;camera.updateProjectionMatrix();setCamera([1.2,5.05,3.3],[1.2,5,-1]);$('stage').classList.add('close-view');$('canvas-wrap').dataset.camera='interior';$('view-caption').textContent='楼上藏书 · 通间格局与独立柜体（陈设示意）';
}
function cabinetDetail(){
  resetAll();chooseMode('whole');
  const sides=new Map();
  for(const side of [-1,1])for(const p of registry.parts){
    const id=p.semanticId,door='cabinet.central.door.'+side;
    if(id===door||id.startsWith(door+'.')||id.startsWith('cabinet.central.doorframe.'+side+'.'))sides.set(id,side);
  }
  // Follow mounting references so each hinge, handle and relief keeps its own identity.
  let added=true;while(added){added=false;for(const p of registry.parts){
    if(sides.has(p.semanticId)||!p.semanticId.startsWith('cabinet.central.'))continue;
    const refs=[p.attachedTo,...(p.supportedBy||[])].filter(Boolean),ref=refs.find(id=>sides.has(id));
    if(ref){sides.set(p.semanticId,sides.get(ref));added=true;}
  }}
  for(const p of registry.parts)if(sides.has(p.semanticId))p.offset.x=sides.get(p.semanticId)*1.9;
  layoutChanged=true;updateAssembly();state.lighting='interior';$('lighting').value='interior';updateLighting();
  camera.fov=55;camera.updateProjectionMatrix();setCamera([1.2,5.4,1.1],[1.2,5,-2.65]);
  $('stage').classList.add('close-view');$('canvas-wrap').dataset.camera='cabinet';$('view-caption').textContent='拆看书橱 · 柜门与附件向两侧移出 · 层板、书函可独立选择';
  toast('柜门与所附构件已向两侧移出');
}
function syncSliders(){$('explode').value=state.explode;$('spread').value=state.spread;$('explode-value').value=state.explode+'%';$('spread-value').value=state.spread+'%';}
function chooseLevel(level){
  selectPart(null);state.level=String(level);document.querySelectorAll('[data-level]').forEach(b=>b.classList.toggle('active',b.dataset.level===state.level));updateAssembly();viewCamera(state.explode>30?'exploded':'hero');
}
function setCamera(pos,target){camera.position.set(...pos);controls.target.set(...target);controls.update();invalidate();}
function assemblyBounds(){
  const box=new THREE.Box3();for(const p of registry.parts){if(!visible(p))continue;box.union(p.geometry.boundingBox.clone().applyMatrix4(currentTransform(p)));}
  return box.isEmpty()?new THREE.Box3(new THREE.Vector3(-13,0,-7),new THREE.Vector3(13,9,7)):box;
}
function fitCamera(direction){
  const box=assemblyBounds(),center=box.getCenter(new THREE.Vector3()),dir=new THREE.Vector3(...direction).normalize();
  const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),dir).normalize(),up=new THREE.Vector3().crossVectors(dir,right).normalize();
  const tanY=Math.tan(camera.fov*Math.PI/360),tanX=tanY*camera.aspect;let distance=1;
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const q=new THREE.Vector3(x,y,z).sub(center),depth=q.dot(dir);distance=Math.max(distance,depth+Math.abs(q.dot(up))/tanY,depth+Math.abs(q.dot(right))/tanX);}
  setCamera(center.clone().addScaledVector(dir,distance*(innerWidth<=680?1.45:1.18)).toArray(),center.toArray());
}
function viewCamera(name){
  if(name==='cabinet'){cabinetDetail();return;}
  if(name==='inner-plaque'||name==='outer-plaque'){chooseMode('whole');const inner=name==='inner-plaque';state.lighting=inner?'interior':'studio';$('lighting').value=state.lighting;updateLighting();camera.fov=36;camera.updateProjectionMatrix();setCamera(inner?[1.2,6.35,-.1]:[1.2,2.93,5.9],inner?[1.2,6.35,-2.1]:[1.2,2.93,3.91]);$('stage').classList.add('close-view');$('canvas-wrap').dataset.camera=name;$('view-caption').textContent=inner?'宝書樓内匾 · 独立字形与板框':'天一阁外匾 · 独立字形与板框';return;}
  camera.fov=36;camera.updateProjectionMatrix();


  $('stage').classList.toggle('close-view',['caisson','interior','detail','inner-plaque','outer-plaque'].includes(name));
  if(name==='caisson'){caissonDetail();return;}
  if(name==='interior'){interiorView();return;}
  if(name==='detail')setCamera([6.7,5.8,12],[3.7,6.35,4.2]);
  else fitCamera(name==='front'?[0,.06,1]:name==='rear'?[0,.06,-1]:name==='side'?[1,.1,0]:name==='top'?[0,1,.001]:[.82,.45,1]);
  $('canvas-wrap').dataset.camera=name;
}
function materialFor(g){
  if(state.material==='natural')return g.material;
  if(!g.debugMaterials)g.debugMaterials={};
  if(!g.debugMaterials[state.material]){const color=state.material==='categories'?plan.categories[g.category].color:state.material==='wire'?0x303030:0xc7c3b8;const material=new THREE.MeshStandardMaterial({color,roughness:1,metalness:0,wireframe:state.material==='wire'});material.color.convertSRGBToLinear();g.debugMaterials[state.material]=material;}
  return g.debugMaterials[state.material];
}
function applyMaterial(){
  const clipping=state.mode==='section'?[clipPlane]:[];
  for(const g of batches){g.mesh.material=materialFor(g);g.mesh.material.clippingPlanes=clipping;g.mesh.material.clipShadows=true;g.mesh.material.needsUpdate=true;}
  if(proxy&&state.selected){const old=proxy.material;proxy.material=materialFor(state.selected.batch).clone();proxy.material.emissive.setHex(0x45300b);proxy.material.emissiveIntensity=.23;proxy.material.clippingPlanes=clipping;old.dispose();}invalidate(true);
}
function selectPart(p){
  const prev=state.selected;transform.detach();
  if(proxy){scene.remove(proxy);proxy.material.dispose();proxy=null;}if(outline){scene.remove(outline);outline.geometry.dispose();outline.material.dispose();outline=null;}
  state.selected=p;
  if(prev){prev.batch.mesh.setMatrixAt(prev.instance,visible(prev)?currentTransform(prev):zero);prev.batch.mesh.instanceMatrix.needsUpdate=true;}
  if(!p){$('selected-controls').hidden=true;$('selected-name').textContent='点选任意构件';$('selected-description').textContent='选中柱、梁、托木或瓦片，沿彩色坐标轴拖动，就能把它从建筑中取出。';invalidate();return;}
  const mat=materialFor(p.batch).clone();mat.emissive.setHex(0x45300b);mat.emissiveIntensity=.23;mat.clippingPlanes=state.mode==='section'?[clipPlane]:[];
  proxy=new THREE.Mesh(p.geometry,mat);proxy.name=p.name;proxy.castShadow=proxy.receiveShadow=true;currentTransform(p).decompose(proxy.position,proxy.quaternion,proxy.scale);scene.add(proxy);proxy.updateMatrixWorld();
  p.batch.mesh.setMatrixAt(p.instance,zero);p.batch.mesh.instanceMatrix.needsUpdate=true;
  outline=new THREE.Box3Helper(new THREE.Box3().setFromObject(proxy),0xa77d36);scene.add(outline);transform.attach(proxy);transform.setMode('translate');transform.setSize(.85);$('move-tool').classList.add('active');$('rotate-tool').classList.remove('active');
  $('selected-name').textContent=p.name;$('selected-description').textContent=p.description;$('selected-controls').hidden=false;$('selected-meta').textContent=`${levelName(p.level)} / ${plan.categories[p.category].name} / ${p.semanticId||String(p.id+1).padStart(5,'0')}`;syncOffsetFields();invalidate(true);
}
function syncOffsetFields(){const p=state.selected;if(!p)return;['x','y','z'].forEach(axis=>$('offset-'+axis).value=p.offset[axis].toFixed(2));}
function focusSelected(){if(!proxy)return;const box=new THREE.Box3().setFromObject(proxy),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()).length(),dir=camera.position.clone().sub(controls.target).normalize();controls.target.copy(center);camera.position.copy(center).addScaledVector(dir,Math.max(3,size*1.8));controls.update();invalidate();}
function resetAll(){selectPart(null);for(const p of registry.parts){p.offset.set(0,0,0);p.rotationOffset.identity();p.hidden=false;}state.level='all';document.querySelectorAll('[data-level]').forEach(b=>b.classList.toggle('active',b.dataset.level==='all'));chooseMode('whole');layoutChanged=false;toast('全部构件已回到原始装配位置');}
function hitAt(event){
  const rect=renderer.domElement.getBoundingClientRect();mouse.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(mouse,camera);
  const hits=ray.intersectObjects(batches.filter(g=>g.mesh.visible).map(g=>g.mesh),false);
  for(const h of hits){if(state.mode==='section'&&clipPlane.distanceToPoint(h.point)<-.001)continue;const p=h.object.userData.batch.parts[h.instanceId];if(visible(p))return p;}return null;
}
function searchParts(){const q=$('search').value.trim();const items=registry.parts.filter(p=>(!q||p.name.includes(q))&&(state.level==='all'||p.level===Number(state.level)));$('search-results').replaceChildren();for(const p of items.slice(0,70)){const b=document.createElement('button');b.textContent=p.name;b.addEventListener('click',()=>{p.hidden=false;state.categories.add(p.category);syncLayerUI();updateAssembly();selectPart(p);focusSelected();});$('search-results').appendChild(b);}$('search-note').textContent=items.length>70?`找到 ${items.length.toLocaleString()} 件，显示前 70 件；输入更具体的关键词。`:`找到 ${items.length} 件`;}
function downloadBlob(blob,name){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),15000);}
function exportPNG(){invalidate();renderer.render(scene,camera);const c=document.createElement('canvas');c.width=renderer.domElement.width;c.height=renderer.domElement.height;const ctx=c.getContext('2d');ctx.fillStyle='#eeede5';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(renderer.domElement,0,0);ctx.fillStyle='#46543e';ctx.font='24px serif';ctx.fillText('天一阁 · 营造解构',28,40);ctx.font='12px sans-serif';ctx.fillStyle='#7d8771';ctx.fillText('依据公开资料的解释性模型 · 细部为参数化近似',28,c.height-22);c.toBlob(b=>downloadBlob(b,'天一阁-'+state.mode+'.png'));}
function identitySignature(){
  let h=2166136261;for(const p of registry.parts){for(const c of (p.semanticId+'|'+p.name+'|'+p.category+';')){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}}return (h>>>0).toString(16);
}
async function exportGLB(options={}){
  const doDownload=options.download!==false;$('export-glb').disabled=true;if(doDownload)toast('正在导出完整装配模型，请稍候…');
  await new Promise(r=>setTimeout(r,30));
  const exportRoot=new THREE.Group();exportRoot.name='Ningbo_Tianyige_Baoshulou';exportRoot.userData={model:'ningbo-tianyi',version:plan.version,identitySignature:identitySignature(),description:plan.evidence,unit:'metre',orientation:'+Z south, +X east, +Y up',sources:plan.sources||[]};
  const mats=new Map();const getMat=name=>{if(!mats.has(name)){const m=materials[name].clone();m.clippingPlanes=null;mats.set(name,m);}return mats.get(name);};
  const levels={};for(const l of levelDefs){levels[l.id]=new THREE.Group();levels[l.id].name=l.name;exportRoot.add(levels[l.id]);}
  for(const p of registry.parts){
    const mesh=new THREE.Mesh(p.geometry,getMat(p.material in materials?p.material:'wood'));mesh.name=p.name;
    mesh.position.copy(p.position);mesh.quaternion.copy(p.quaternion);mesh.scale.copy(p.scale);
    mesh.userData={partId:p.id,semanticId:p.semanticId,category:p.category,level:p.level,system:p.system,module:p.module,layer:p.layer,evidenceIds:p.evidenceIds,supportedBy:p.supportedBy,description:p.description,assemblyPose:{position:p.position.toArray(),quaternion:p.quaternion.toArray(),scale:p.scale.toArray()},...(p.roofAssembly?{roofAssembly:p.roofAssembly}:{}),...(p.plaqueRole?{plaqueRole:p.plaqueRole,plaqueEvidence:p.plaqueEvidence}:{}),source:p.source||'公开资料及参数化推定'};
    (levels[p.level]||exportRoot).add(mesh);
  }
  try{
    const data=await new Promise((resolve,reject)=>{const exporter=new THREE.GLTFExporter();try{exporter.parse(exportRoot,resolve,{binary:true,onlyVisible:true,truncateDrawRange:true,trs:true});}catch(e){reject(e);}});
    if(doDownload){downloadBlob(new Blob([data],{type:'model/gltf-binary'}),'天一阁-独立构件.glb');toast('已导出完整复位模型，构件身份与层级保留');}
    return data;
  }catch(e){console.error(e);toast('导出失败：'+e.message);throw e;}finally{$('export-glb').disabled=false;for(const m of mats.values())m.dispose();}
}
function createLayout(){return {model:'ningbo-tianyi',version:plan.version,identitySignature:identitySignature(),mode:state.mode,level:state.level,explode:state.explode,spread:state.spread,categories:[...state.categories],camera:camera.position.toArray(),target:controls.target.toArray(),fov:camera.fov,view:{name:$('canvas-wrap').dataset.camera,close:$('stage').classList.contains('close-view'),caption:$('view-caption').textContent},lighting:state.lighting,material:state.material,parts:registry.parts.filter(p=>p.hidden||p.offset.lengthSq()>0||p.rotationOffset.w!==1).map(p=>({semanticId:p.semanticId,name:p.name,offset:p.offset.toArray(),quaternion:p.rotationOffset.toArray(),hidden:p.hidden}))};}
function saveLayout(){downloadBlob(new Blob([JSON.stringify(createLayout(),null,2)],{type:'application/json'}),'天一阁-拆解布局.json');}
function loadLayout(data){
  if(data.model!=='ningbo-tianyi'||data.version!==plan.version||data.identitySignature!==identitySignature()||!Array.isArray(data.parts))throw Error('布局文件与此版本天一阁不兼容');
  const finiteArray=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<10000),byId=new Map(registry.parts.map(p=>[p.semanticId,p])),seen=new Set();
  if(!finiteArray(data.camera,3)||!finiteArray(data.target,3)||(data.fov!=null&&(!Number.isFinite(data.fov)||data.fov<15||data.fov>85)))throw Error('视角数据无效');
  if(!Array.isArray(data.categories)||data.categories.some(x=>!plan.categories[x]))throw Error('构件图层数据无效');
  for(const q of data.parts){if(!byId.has(q.semanticId)||seen.has(q.semanticId)||byId.get(q.semanticId).name!==q.name||!finiteArray(q.offset,3)||!finiteArray(q.quaternion,4)||q.quaternion.reduce((s,x)=>s+x*x,0)<1e-12)throw Error('构件数据无效');seen.add(q.semanticId);}
  resetAll();chooseMode(['whole','structure','section','exploded'].includes(data.mode)?data.mode:'whole');state.level=['all',...levelDefs.map(l=>String(l.id))].includes(String(data.level))?String(data.level):'all';state.explode=Math.max(0,Math.min(100,Number(data.explode)||0));state.spread=Math.max(0,Math.min(100,Number(data.spread)||0));state.categories=new Set(data.categories);
  for(const q of data.parts){const p=byId.get(q.semanticId);p.offset.fromArray(q.offset);p.rotationOffset.fromArray(q.quaternion).normalize();p.hidden=!!q.hidden;}
  syncSliders();syncLayerUI();document.querySelectorAll('[data-level]').forEach(b=>b.classList.toggle('active',b.dataset.level===state.level));updateAssembly();camera.fov=data.fov??36;camera.updateProjectionMatrix();setCamera(data.camera,data.target);
  if(data.view&&typeof data.view==='object'){
    $('stage').classList.toggle('close-view',data.view.close===true);
    if(['hero','front','rear','side','top','detail','caisson','interior','inner-plaque','outer-plaque','cabinet','exploded'].includes(data.view.name))$('canvas-wrap').dataset.camera=data.view.name;
    if(typeof data.view.caption==='string')$('view-caption').textContent=data.view.caption.slice(0,200);
  }
  if(['studio','raking','flat','interior'].includes(data.lighting)){state.lighting=data.lighting;$('lighting').value=data.lighting;updateLighting();}
  if(['natural','categories','clay','wire'].includes(data.material)){state.material=data.material;$('material-mode').value=data.material;applyMaterial();}
  toast('已载入拆解布局');return true;
}
function wireEvents(){
  $('roof-detail').addEventListener('click',roofDetail);
  if($('cabinet-detail'))$('cabinet-detail').addEventListener('click',cabinetDetail);
  document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>chooseMode(b.dataset.mode)));
  document.querySelectorAll('[data-camera]').forEach(b=>b.addEventListener('click',()=>{selectPart(null);viewCamera(b.dataset.camera);}));
  document.querySelectorAll('[data-level]').forEach(b=>b.addEventListener('click',()=>{chooseLevel(b.dataset.level);searchParts();}));
  for(const key of ['explode','spread'])$(key).addEventListener('input',()=>{state[key]=Number($(key).value);syncSliders();updateAssembly();viewCamera(state.explode>30?'exploded':'hero');});
  $('reset-all').addEventListener('click',resetAll);$('show-all').addEventListener('click',()=>{state.categories=new Set(Object.keys(plan.categories));state.level='all';document.querySelectorAll('[data-level]').forEach(b=>b.classList.toggle('active',b.dataset.level==='all'));for(const p of registry.parts)p.hidden=false;syncLayerUI();updateAssembly();toast('已显示全部构件图层');});
  $('auto-rotate').addEventListener('click',()=>{state.autoRotate=!state.autoRotate;controls.autoRotate=state.autoRotate;$('auto-rotate').classList.toggle('active',state.autoRotate);invalidate();});
  $('material-mode').addEventListener('change',()=>{state.material=$('material-mode').value;applyMaterial();});
  $('lighting').addEventListener('change',()=>{state.lighting=$('lighting').value;updateLighting();});
  $('move-tool').addEventListener('click',()=>setTransformMode('translate'));$('rotate-tool').addEventListener('click',()=>setTransformMode('rotate'));
  ['x','y','z'].forEach(axis=>$('offset-'+axis).addEventListener('change',()=>{if(!state.selected)return;const val=Number($('offset-'+axis).value);if(!Number.isFinite(val)){syncOffsetFields();return;}state.selected.offset[axis]=Math.max(-500,Math.min(500,val));layoutChanged=true;updateAssembly();syncOffsetFields();}));
  $('focus-part').addEventListener('click',focusSelected);$('hide-part').addEventListener('click',()=>{if(state.selected){state.selected.hidden=true;selectPart(null);updateAssembly();}});$('reset-part').addEventListener('click',()=>{if(state.selected){state.selected.offset.set(0,0,0);state.selected.rotationOffset.identity();updateAssembly();syncOffsetFields();toast('选中构件已复位');}});
  $('search').addEventListener('input',searchParts);$('catalog').addEventListener('toggle',()=>{if($('catalog').open)searchParts();});
  $('about').addEventListener('click',()=>$('about-dialog').showModal());$('close-dialog').addEventListener('click',()=>$('about-dialog').close());$('about-dialog').addEventListener('click',e=>{if(e.target===$('about-dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
  $('export-png').addEventListener('click',exportPNG);$('export-glb').addEventListener('click',()=>exportGLB().catch(()=>{}));$('save-layout').addEventListener('click',saveLayout);$('load-layout').addEventListener('click',()=>$('layout-file').click());$('layout-file').addEventListener('change',async e=>{try{const f=e.target.files[0];if(f)loadLayout(JSON.parse(await f.text()));}catch(e){toast(e.message);}e.target.value='';});
  window.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName)||$('about-dialog').open)return;if(e.key==='Escape')selectPart(null);if(e.key.toLowerCase()==='w')setTransformMode('translate');if(e.key.toLowerCase()==='r')setTransformMode('rotate');if(e.key.toLowerCase()==='f')focusSelected();if(e.key==='Delete'||e.key==='Backspace'){if(state.selected){e.preventDefault();$('hide-part').click();}}});
  renderer.domElement.addEventListener('pointerdown',e=>{pointerStart={x:e.clientX,y:e.clientY,time:performance.now(),axis:transform.axis};});
  renderer.domElement.addEventListener('pointerup',e=>{if(!pointerStart||e.button!==0)return;const d=Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y);if(d<5&&!pointerStart.axis&&!transform.dragging){const p=hitAt(e);if(p)selectPart(p);else if(performance.now()-pointerStart.time<300)selectPart(null);}pointerStart=null;});
  renderer.domElement.addEventListener('pointermove',e=>{if(pointerStart||transform.dragging||performance.now()-lastHover<160)return;lastHover=performance.now();const p=hitAt(e),el=$('hover-name');if(p){const r=$('stage').getBoundingClientRect();el.textContent=p.name;el.style.display='block';el.style.left=Math.max(8,Math.min(e.clientX-r.left+12,r.width-250))+'px';el.style.top=e.clientY-r.top+14+'px';}else el.style.display='none';});
  renderer.domElement.addEventListener('pointerleave',()=>$('hover-name').style.display='none');
  transform.addEventListener('dragging-changed',e=>{controls.enabled=!e.value;invalidate(true);});
  transform.addEventListener('objectChange',()=>{const p=state.selected;if(!p||!proxy)return;layoutOffset(p,tempPosition);p.offset.copy(proxy.position).sub(p.position).sub(tempPosition);p.rotationOffset.copy(p.quaternion).invert().multiply(proxy.quaternion);layoutChanged=true;syncOffsetFields();updateOutline();invalidate(true);});
  transform.addEventListener('change',()=>invalidate());controls.addEventListener('change',()=>invalidate());window.addEventListener('resize',resize);
}
function setTransformMode(mode){transform.setMode(mode);$('move-tool').classList.toggle('active',mode==='translate');$('rotate-tool').classList.toggle('active',mode==='rotate');invalidate();}
const keyLight=new THREE.DirectionalLight(0xffffff,1.20),fillLight=new THREE.DirectionalLight(0xffffff,.38),sky=new THREE.HemisphereLight(0xffffff,0x777674,.70);
const interiorFill=new THREE.PointLight(0xffffff,0,30,1),rearFill=new THREE.PointLight(0xffffff,0,20,1);
function updateLighting(){interiorFill.intensity=state.lighting==='interior'?.8:0;rearFill.intensity=state.lighting==='interior'?.55:0;keyLight.position.set(...(state.lighting==='raking'?[40,15,0]:[-25,45,35]));keyLight.intensity=state.lighting==='flat'?.45:1.20;sky.intensity=state.lighting==='flat'?1.35:.70;keyLight.castShadow=state.lighting!=='flat';invalidate(true);}
function resize(){const w=$('canvas-wrap').clientWidth,h=$('canvas-wrap').clientHeight;renderer.setSize(w,Math.max(1,h));camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();if(ready&&!$('stage').classList.contains('close-view'))fitCamera(camera.position.clone().sub(controls.target).normalize().toArray());invalidate();}
function setupScene(){
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.localClippingEnabled=true;$('canvas-wrap').appendChild(renderer.domElement);
  controls=new THREE.OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.085;controls.minDistance=.4;controls.maxDistance=420;controls.maxPolarAngle=Math.PI*.94;controls.autoRotateSpeed=.5;
  transform=new THREE.TransformControls(camera,renderer.domElement);scene.add(transform);
  scene.add(keyLight,fillLight,sky,interiorFill,rearFill);interiorFill.position.set(1.2,5.1,1.8);rearFill.position.set(1.2,2.3,-2.8);keyLight.target.position.set(0,4,0);scene.add(keyLight.target);keyLight.shadow.mapSize.set(2048,2048);Object.assign(keyLight.shadow.camera,{left:-35,right:35,top:50,bottom:-35,near:1,far:150});keyLight.shadow.bias=-.0002;keyLight.shadow.normalBias=.025;fillLight.position.set(50,30,-40);updateLighting();
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(2000,2000),new THREE.ShadowMaterial({color:0x646a52,opacity:.17}));ground.rotation.x=-Math.PI/2;ground.position.y=-.06;ground.receiveShadow=true;scene.add(ground);
  const grid=new THREE.GridHelper(40,20,0xbcc2b3,0xd0d5c6);grid.position.y=-.045;grid.material.transparent=true;grid.material.opacity=.15;scene.add(grid);
  const ringPoints=[];for(let i=0;i<=128;i++){const a=i/128*Math.PI*2;ringPoints.push(new THREE.Vector3(Math.cos(a)*21,-.015,Math.sin(a)*21));}const ring=new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPoints),new THREE.LineDashedMaterial({color:0xa8b29f,dashSize:.45,gapSize:.3,transparent:true,opacity:.5}));ring.computeLineDistances();scene.add(ring);
  resize();
}
function animate(){requestAnimationFrame(animate);if(!ready)return;controls.update();if(dirty||state.autoRotate||transform.dragging){renderer.render(scene,camera);dirty=false;}}
function diagnostics(){let triangles=0;const geos=new Set();for(const p of registry.parts){triangles+=(p.geometry.index?p.geometry.index.count:p.geometry.attributes.position.count)/3;geos.add(p.geometry);}return {parts:registry.parts.length,categories:registry.counts,uniqueGeometries:geos.size,batches:batches.length,triangles,render:{...renderer.info.render},memory:{...renderer.info.memory},threeRevision:THREE.REVISION,state:{mode:state.mode,level:state.level,explode:state.explode,spread:state.spread},seed:plan.seed};}
async function init(){try{
  setupScene();makeMaterials();await new Promise(r=>setTimeout(r,30));registry=createPagodaRegistry();
  buildTianyiStructure(registry,plan);if(window.buildTianyiDetails)buildTianyiDetails(registry,plan);await new Promise(r=>setTimeout(r,10));buildTianyiRoofs(registry,plan);
  compile();buildLayers();$('level-buttons').innerHTML='<button data-level="all" class="active">全貌</button>'+levelDefs.map(l=>`<button data-level="${l.id}" title="${l.name}">${l.name}</button>`).join('');
  wireEvents();updateAssembly();viewCamera('hero');$('part-count').textContent=registry.parts.length.toLocaleString();$('catalog-total').textContent=registry.parts.length.toLocaleString()+' 件';
  if($('evidence-note'))$('evidence-note').textContent=plan.evidence;
  if($('source-list'))for(const [i,url] of (plan.sources||[]).entries()){if(!/^https?:\/\//.test(url))continue;const li=document.createElement('li'),a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent=(plan.sourceLabels||[])[i]||('参考资料 '+(i+1)+' · '+new URL(url).hostname);li.append(a);$('source-list').append(li);}
  ready=true;$('loading').style.display='none';
  window.__tianyi=window.__pagoda={state,registry,scene,root,camera,controls,renderer,transform,selectPart,chooseMode,chooseLevel,viewCamera,updateAssembly,resetAll,diagnostics,loadLayout,createLayout,exportGLB,assemblyBounds,layoutOffset,roofDetail,caissonDetail,interiorView,cabinetDetail,identitySignature,currentTransform,visible,applyMaterial,updateLighting,focusSelected,setTransformMode,get selectedMesh(){return proxy;},setSliders(e,s){state.explode=e;state.spread=s;syncSliders();updateAssembly();viewCamera('exploded');},setCamera};
  animate();
}catch(e){console.error(e);$('loading').innerHTML='<strong>模型暂时未能载入</strong><small></small>';$('loading').querySelector('small').textContent=e.message;}}

init();
})();
