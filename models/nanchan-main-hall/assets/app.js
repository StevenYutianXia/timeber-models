/* r128 local/offline renderer; every instance has an independent semantic part. */
(function(){'use strict';
const $=id=>document.getElementById(id),P=NANCHAN_PLAN,layerMap=new Map(P.layers.map(l=>[l.id,l]));
const state={explode:0,spread:0,sample:null,module:null,searchLayer:null,hiddenLayers:new Set(),isolated:null,selected:null,mode:'material',wire:false,cut:0,assemblies:new Set(),animating:false,history:[],view:'hero'};
const scene=new THREE.Scene();scene.background=new THREE.Color('#e8ece3');scene.fog=new THREE.Fog('#e8ece3',150,260);
const mount=$('canvasMount'),stage=$('stage');
let renderer,camera,perspectiveCamera,orthoCamera,controls,gizmo,api,parts,batches=[],selectionMesh=null,selectionBox=null,dirty=true,lastTime=0,toastTimer,dragStart=null,baseMaterials={},layerMaterials={},fpsFrames=0,fpsSince=performance.now(),frameAvg=0;
const clipPlane=new THREE.Plane(new THREE.Vector3(-1,0,0),100);
const dummy=new THREE.Object3D(),matrix=new THREE.Matrix4(),zeroScale=new THREE.Vector3(0,0,0),raycaster=new THREE.Raycaster(),mouse=new THREE.Vector2();
const floorGroup=new THREE.Group();
function toast(s){$('toast').textContent=s;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),3000);}
function rng(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
function texture(type){const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d'),r=rng(782);ctx.fillStyle='#f0f0ee';ctx.fillRect(0,0,512,512);if(type==='wood'){ctx.fillStyle='#eeeeea';ctx.fillRect(0,0,512,512);for(let i=0;i<1200;i++){const x=r()*512,w=.25+r()*1.5;ctx.beginPath();ctx.strokeStyle=`rgba(${r()>.5?'80,80,75':'250,250,248'},${.015+r()*.045})`;ctx.lineWidth=w;ctx.moveTo(x,0);for(let y=0;y<=512;y+=16)ctx.lineTo(x+Math.sin(y*.012+i)*2.1+Math.sin(y*.041+i)*.6,y);ctx.stroke();}for(let i=0;i<120;i++){const x=r()*512,y=r()*512,w=1+r()*6,h=35+r()*200;ctx.fillStyle=`rgba(65,62,55,${.025+r()*.07})`;ctx.fillRect(x,y,w,h);}for(let i=0;i<6000;i++){ctx.fillStyle=`rgba(55,55,50,${r()*.06})`;ctx.fillRect(r()*512,r()*512,.4+r(),.5+r()*5);}}else{ctx.fillStyle='#f3f3f0';ctx.fillRect(0,0,512,512);for(let i=0;i<70000;i++){let l=Math.round(80+r()*170);ctx.fillStyle=`rgba(${l},${l},${l},${.025+r()*.13})`;ctx.fillRect(r()*512,r()*512,r()*2+.3,r()*2+.3);}}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;}
function materials(){const maps={wood:texture('wood'),stone:texture('stone')};for(const [k,[col,map,rough,metal]]of Object.entries(NANCHAN_PALETTE)){baseMaterials[k]=new THREE.MeshStandardMaterial({color:col,map:maps[map]||null,roughness:rough,metalness:metal,clippingPlanes:[clipPlane],clipShadows:true});baseMaterials[k].color.convertSRGBToLinear();baseMaterials[k].name=k;}for(const l of P.layers)layerMaterials[l.id]=new THREE.MeshStandardMaterial({color:l.color,roughness:.85,clippingPlanes:[clipPlane],clipShadows:true});}
function setup(){renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.86;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.localClippingEnabled=true;mount.appendChild(renderer.domElement);camera=perspectiveCamera=new THREE.PerspectiveCamera(35,1,.08,200);orthoCamera=new THREE.OrthographicCamera(-15,15,11,-11,.08,200);controls=new THREE.OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.1;controls.minDistance=1;controls.maxDistance=100;controls.maxPolarAngle=Math.PI*.52;controls.addEventListener('change',()=>dirty=true);scene.add(new THREE.HemisphereLight('#ffffff','#8d8b86',.85));const key=new THREE.DirectionalLight('#fffaf2',1.65);key.position.set(-16,28,18);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-24,right:24,top:35,bottom:-20,near:.5,far:85});key.shadow.bias=-.00015;key.shadow.normalBias=.025;key.target.position.set(0,8,0);scene.add(key,key.target);const fill=new THREE.DirectionalLight('#f1f4ff',.55);fill.position.set(18,13,-15);scene.add(fill);const ground=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshStandardMaterial({color:'#e7eade',roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.045;ground.receiveShadow=true;scene.add(ground);const grid=new THREE.GridHelper(36,36,'#c5d1c0','#d6dfcf');grid.position.y=-.025;grid.material.transparent=true;grid.material.opacity=.45;floorGroup.add(grid);scene.add(floorGroup);
for(const [label,pos]of [['N',[0,.04,-11]],['S',[0,.04,11]],['E',[11,.04,0]],['W',[-11,.04,0]]]){const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');ctx.font='26px sans-serif';ctx.textAlign='center';ctx.fillStyle='#92a18a';ctx.fillText(label,32,41);const tex=new THREE.CanvasTexture(c),m=new THREE.Mesh(new THREE.PlaneGeometry(.58,.58),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.fromArray(pos);floorGroup.add(m);}
gizmo=new THREE.TransformControls(camera,renderer.domElement);gizmo.setSize(.8);gizmo.addEventListener('dragging-changed',e=>{controls.enabled=!e.value;});gizmo.addEventListener('mouseDown',()=>{if(state.selected)dragStart=snapshot([state.selected]);});gizmo.addEventListener('mouseUp',()=>{if(dragStart){state.history.push(dragStart);dragStart=null;}});gizmo.addEventListener('objectChange',()=>{if(state.selected&&selectionMesh){const p=state.selected;p.offset.copy(selectionMesh.position).sub(basePosition(p));p.rotationOffset.copy(p.quaternion).invert().multiply(selectionMesh.quaternion);updateInspector();if(selectionBox)selectionBox.update();invalidate();}});scene.add(gizmo);resize();new ResizeObserver(resize).observe(stage);}
function resize(){if(!renderer)return;renderer.setSize(stage.clientWidth,stage.clientHeight);const aspect=stage.clientWidth/stage.clientHeight;perspectiveCamera.aspect=aspect;if(state.view==='interior')perspectiveCamera.fov=Math.min(112,2*Math.atan(Math.tan(40*Math.PI/180)*1.34/aspect)*180/Math.PI);perspectiveCamera.updateProjectionMatrix();if(orthoCamera){const hh=(state.view==='top'?13:9)+state.explode*8;orthoCamera.left=-hh*aspect;orthoCamera.right=hh*aspect;orthoCamera.top=hh;orthoCamera.bottom=-hh;orthoCamera.updateProjectionMatrix();}dirty=true;}
let assemblyParts=new Map();
const evidenceNames = {academic2022:'张荣等 · 建筑史学刊 2022', reporter2025:'山西晚报 · 2025 年实景', cafa2020:'金维诺 · 主佛像设研究', sidePhotos2024:'Patrick20242023 · 2024 年侧面实拍'};
const sampleLabels = {roof:'南坡屋面样段',bracket:'南檐柱头铺作',statue:'中央主尊与莲座'};
const samples = new Map();
const partById = new Map();
let registry, layoutCodec, whiteMaterial;

function initialiseDirectory() {
  registry = NanchanDisassembly.create(parts, P);
  layoutCodec = NanchanLayout.create(parts, P, registry);
  const groups = new Map();
  for (const module of registry.modules.values()) {
    if (!groups.has(module.system)) {
      const group = document.createElement('optgroup');
      group.label = module.system;
      $('moduleFilter').appendChild(group);
      groups.set(module.system, group);
    }
    groups.get(module.system).appendChild(new Option(module.label + ' · ' + module.count, module.key));
  }
  const bracket = parts.find(p => p.layer === 'brackets' && p.name.includes('南檐第2柱'));
  samples.set('bracket',new Set(parts.filter(p => p.assembly === bracket?.assembly).map(p => p.id)));
  samples.set('statue',new Set(parts.filter(p => p.layer === 'interior' && /中央主尊|主尊舟形背光|中央.*莲|主尊.*座|主佛.*座/.test(p.assembly)).map(p => p.id)));
  samples.set('roof',new Set(registry.samples.southSlope.partIds));
  for (const p of parts) {
    p.metadata = registry.byId.get(p.id);
    p.liftVector = registry.layerOffset(p,1);
    p.spreadVector = registry.spreadOffset(p,1);
    partById.set(p.id,p);
  }
  whiteMaterial = new THREE.MeshStandardMaterial({color:0xd8d6ce,roughness:.91,clippingPlanes:[clipPlane],clipShadows:true});
}

function basePosition(p) {
  const spread = state.assemblies.has(p.assembly) ? 1 : state.spread;
  return p.home.clone().addScaledVector(p.liftVector,state.explode).addScaledVector(p.spreadVector,spread);
}
function withinScope(p) {
  if (state.module && state.module !== p.metadata.moduleKey) return false;
  if (state.sample && !samples.get(state.sample).has(p.id)) return false;
  return true;
}
function isVisible(p) {
  return withinScope(p) && !p.hidden && !state.hiddenLayers.has(p.layer) &&
    (!state.isolated || state.isolated === p.id || state.isolated === p.assembly);
}

function syncScopeControls() {
  $('sampleOption').textContent = sampleLabels[state.sample] || '典型样段';
  $('moduleFilter').value = state.sample ? 'active-sample' : state.module || '';
  document.querySelectorAll('[data-sample]').forEach(b=>{
    const active = state.sample === b.dataset.sample;
    b.classList.toggle('active',active);
    b.setAttribute('aria-pressed',String(active));
  });
}
function setScope(module=null,sample=null) {
  if (module && !registry.modules.has(module)) return;
  if (sample && !samples.has(sample)) return;
  select(null);
  state.module=module; state.sample=sample;
  state.hiddenLayers.clear(); state.isolated=null;
  syncScopeControls();
  closeDirectory();
  $('search').value=''; search('');
  refresh();
  cameraView('hero');
  fitVisible();
  describeView();
}
function currentMaterial(p) {
  if (state.mode === 'white') return whiteMaterial;
  if (state.mode === 'structure') return layerMaterials[p.layer];
  return baseMaterials[p.material];
}
function setMaterialMode(mode) {
  if (!['white','material','structure'].includes(mode)) return;
  state.mode=mode;
  for(const batch of batches) {
    batch.material=currentMaterial(batch.userData.parts[0]);
    batch.material.wireframe=state.wire;
  }
  for(const name of ['white','material','structure']) $(name+'Btn').classList.toggle('active',mode===name);
  if(state.selected){const selected=state.selected;select(null);select(selected);}
  invalidate();
}

function inspectMetadata(p) {
  const m=p.metadata;
  $('selEvidence').textContent=m.partType;
  $('selSystem').textContent=m.system;
  $('selModule').textContent=m.module;
  $('selCourse').textContent=m.course+(m.row&&m.column?' · 第 '+m.row+' 行 / '+m.column+' 列':'');
  $('selSupport').textContent=m.support;
  $('selSource').textContent=(evidenceNames[m.evidenceId]||m.evidenceId)+' · '+m.evidenceLevel;
  const links=$('connectedParts');
  links.replaceChildren();
  if(m.connections?.length){
    const label=document.createElement('small');label.textContent='已核对的相接构件';links.appendChild(label);
    for(const connection of m.connections){
      const target=partById.get(connection.id);
      const button=document.createElement('button');button.textContent=target.name;
      button.title=connection.relation;button.onclick=()=>{
        if(!withinScope(target))setScope();
        select(target);focusPart(target);
      };
      links.appendChild(button);
    }
  }
}

function describeView() {
  const names={hero:'南偏东透视',front:'南立面',back:'北立面',side:'东山面',top:'俯视',interior:'走入殿内',altar:'佛坛与彩塑'};
  const scope = state.sample ? sampleLabels[state.sample] : registry.modules.get(state.module)?.label;
  $('sceneSubtitle').textContent=[scope||names[state.view],state.explode?'分层 '+Math.round(state.explode*100)+'%':'',state.spread?'散开 '+Math.round(state.spread*100)+'%':''].filter(Boolean).join(' / ');
}
function visibleBounds() {
  const bounds=new THREE.Box3(),box=new THREE.Box3();
  for(const p of parts) if(isVisible(p)) {
    box.copy(p.geometry.boundingBox).applyMatrix4(partMatrix(p));
    bounds.union(box);
  }
  return bounds;
}
// Fit the eight corners in camera coordinates, accounting for both fields of
// view. This also works when the visible content is a single roof bay.
function fitVisible() {
  const box=visibleBounds();
  if(box.isEmpty())return;
  const center=box.getCenter(new THREE.Vector3());
  const direction=camera.position.clone().sub(controls.target).normalize();
  const right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion);
  const up=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion);
  const aspect=stage.clientWidth/stage.clientHeight;
  let depth=0,halfH=0;
  const tan=Math.tan((camera.isPerspectiveCamera?camera.fov:35)*Math.PI/360);
  for(const x of [box.min.x,box.max.x]) for(const y of [box.min.y,box.max.y]) for(const z of [box.min.z,box.max.z]) {
    const v=new THREE.Vector3(x,y,z).sub(center);
    const half=Math.max(Math.abs(v.dot(up)),Math.abs(v.dot(right))/aspect);
    halfH=Math.max(halfH,half);depth=Math.max(depth,v.dot(direction)+half/tan);
  }
  if(camera.isOrthographicCamera)camera.zoom=camera.top/Math.max(.18,halfH*1.13);
  else camera.zoom=1;
  const distance = camera.isOrthographicCamera?Math.max(20,box.getSize(new THREE.Vector3()).length()*1.5):Math.max(.8,depth*1.13);
  controls.maxDistance=Math.max(120,distance*1.6);
  camera.far=Math.max(220,distance*2.5);
  camera.position.copy(center).addScaledVector(direction,distance);
  controls.target.copy(center);camera.lookAt(center);camera.updateProjectionMatrix();controls.update();
  dirty=true;
}
function updateSplitSliders() {
  for(const [value,slider,out] of [[state.explode,'explodeSlider','explodeValue'],[state.spread,'spreadSlider','spreadValue']]){
    $(slider).value=Math.round(value*100);$(out).value=Math.round(value*100)+'%';
  }
  describeView();
}
function setSeparation(key,value,fit) {
  state[key]=THREE.MathUtils.clamp(Number(value)||0,0,1);
  updateSplitSliders();refresh();
  if(fit){
    if(state.view==='interior'&&(state.explode||state.spread))cameraView('hero');
    fitVisible();
  }
}
function setExplode(value,fit=false){setSeparation('explode',value,fit);}
function setSpread(value,fit=false){setSeparation('spread',value,fit);}
function freezeAnimation(){state.animating=false;$('animateBtn').textContent='▶ 自动拆解';}
function closeDirectory(){document.querySelector('.left').classList.remove('mobile-open');$('mobileDirectory').setAttribute('aria-expanded','false');}

function captureSettings(){
  return {explode:state.explode,spread:state.spread,hiddenLayers:[...state.hiddenLayers],assemblies:[...state.assemblies],isolated:state.isolated,selected:state.selected?.id||null,
    filter:{query:$('search').value,layer:state.searchLayer,module:state.module,sample:state.sample},view:state.view,mode:state.mode,wire:state.wire,grid:floorGroup.visible,cut:state.cut,
    tool:gizmo.getMode(),camera:{position:camera.position.toArray(),target:controls.target.toArray(),zoom:camera.zoom}};
}
function applyLayout(raw) {
  const {settings:s,edits}=layoutCodec.decode(raw);
  freezeAnimation();select(null);
  for(const p of parts){p.offset.set(0,0,0);p.rotationOffset.identity();p.hidden=false;}
  for(const edit of edits){const p=partById.get(edit.id);p.offset.fromArray(edit.offset);p.rotationOffset.fromArray(edit.rotationOffset);p.hidden=edit.hidden;}
  state.explode=s.explode;state.spread=s.spread;state.assemblies=new Set(s.assemblies);
  state.hiddenLayers=new Set(s.hiddenLayers);state.isolated=s.isolated;
  state.module=s.filter.module;state.sample=s.filter.sample;state.cut=s.cut;
  state.wire=s.wire;state.history=[];
  clipPlane.constant=s.cut?9-s.cut*.18:100;$('cutSlider').value=s.cut;$('cutValue').textContent=s.cut?s.cut+'%':'关闭';
  floorGroup.visible=s.grid;$('gridBtn').classList.toggle('active',s.grid);
  $('wireBtn').classList.toggle('active',s.wire);setMaterialMode(s.mode);
  gizmo.setMode(s.tool);$('translateBtn').classList.toggle('active',s.tool==='translate');$('rotateBtn').classList.toggle('active',s.tool==='rotate');
  $('search').value=s.filter.query;search(s.filter.layer||s.filter.query,!!s.filter.layer);
  syncScopeControls();refresh();cameraView(s.view);
  camera.position.fromArray(s.camera.position);controls.target.fromArray(s.camera.target);camera.zoom=s.camera.zoom;
  const distance=camera.position.distanceTo(controls.target);controls.maxDistance=Math.max(120,distance*1.6);camera.far=Math.max(220,distance*2.5);
  camera.updateProjectionMatrix();camera.lookAt(controls.target);controls.update();
  const selected=partById.get(s.selected);if(selected&&isVisible(selected))select(selected);
  updateSplitSliders();invalidate();
}
function wireFineControls(){
  $('mobileDirectory').onclick=()=>{const open=document.querySelector('.left').classList.toggle('mobile-open');$('mobileDirectory').setAttribute('aria-expanded',String(open));};
  $('whiteBtn').onclick=()=>setMaterialMode('white');
  $('moduleFilter').onchange=e=>setScope(e.target.value||null,null);
  document.querySelectorAll('[data-sample]').forEach(b=>b.onclick=()=>setScope(null,state.sample===b.dataset.sample?null:b.dataset.sample));
  $('spreadSlider').oninput=e=>{freezeAnimation();setSpread(+e.target.value/100,true);};
  $('layoutBtn').onclick=()=>{$('layoutError').textContent='';$('layoutDialog').showModal();};
  $('closeLayout').onclick=()=>$('layoutDialog').close();
  $('saveLayout').onclick=()=>{
    try {
      const raw=layoutCodec.encode(captureSettings());
      download(new Blob([raw],{type:'application/json'}),'南禅寺大殿-拆解布局.json');
      $('layoutDialog').close();toast('拆解布局已保存');
    } catch(error){$('layoutError').textContent=error.message;}
  };
  $('loadLayout').onclick=()=>$('layoutFile').click();
  $('layoutFile').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try {
      if(file.size>8*1024*1024)throw Error('文件过大，请选择本模型保存的布局。');
      applyLayout(await file.text());$('layoutDialog').close();toast('已恢复拆解布局');
    } catch(error){$('layoutError').textContent=error.message;}
    finally{e.target.value='';}
  };
}
function partMatrix(p){dummy.position.copy(basePosition(p)).add(p.offset);dummy.quaternion.copy(p.quaternion).multiply(p.rotationOffset);dummy.scale.copy(p.scale);dummy.updateMatrix();return dummy.matrix;}
function invalidate(){dirty=true;renderer.shadowMap.needsUpdate=true;}
function compile(){const uvDone=new Set();for(const p of parts){if(!['timber','timberLight','timberDark','redwood','facadeWood','rafterRed'].includes(p.material)||uvDone.has(p.geometry.uuid))continue;uvDone.add(p.geometry.uuid);const g=p.geometry,sz=g.boundingBox.getSize(new THREE.Vector3()).toArray(),long=sz.indexOf(Math.max(...sz)),cross=[0,1,2].filter(i=>i!==long),pos=g.attributes.position,norm=g.attributes.normal,uv=new Float32Array(pos.count*2);for(let i=0;i<pos.count;i++){const xyz=[pos.getX(i),pos.getY(i),pos.getZ(i)],n=[norm.getX(i),norm.getY(i),norm.getZ(i)],across=Math.abs(n[cross[0]])>Math.abs(n[cross[1]])?cross[1]:cross[0];uv[i*2]=xyz[across]*2.4;uv[i*2+1]=xyz[long]*.65;}g.setAttribute('uv',new THREE.BufferAttribute(uv,2));}const groups=new Map();for(const p of parts){if(!assemblyParts.has(p.assembly))assemblyParts.set(p.assembly,[]);assemblyParts.get(p.assembly).push(p);const k=[p.geometry.uuid,p.material,p.layer].join('/');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p);}for(const list of groups.values()){const a=list[0],m=baseMaterials[a.material]||baseMaterials.timber;const mesh=new THREE.InstancedMesh(a.geometry,m,list.length);mesh.name=a.layer+' / '+a.name;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.userData.parts=list;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);const random=rng(782+list.length);list.forEach((p,i)=>{p.batch=mesh;p.index=i;p.tint=new THREE.Color().setScalar(.88+random()*.17);mesh.setColorAt(i,p.tint);mesh.setMatrixAt(i,partMatrix(p));});batches.push(mesh);scene.add(mesh);}refresh();}
function refresh(){for(const b of batches){for(const p of b.userData.parts){if(isVisible(p)&&p!==state.selected){b.setMatrixAt(p.index,partMatrix(p));}else{matrix.compose(new THREE.Vector3(),new THREE.Quaternion(),zeroScale);b.setMatrixAt(p.index,matrix);}}b.instanceMatrix.needsUpdate=true;}if(selectionMesh&&state.selected){const p=state.selected;partMatrix(p).decompose(selectionMesh.position,selectionMesh.quaternion,selectionMesh.scale);selectionMesh.visible=isVisible(p);if(!selectionMesh.visible)gizmo.detach();else if(!gizmo.object)gizmo.attach(selectionMesh);selectionBox?.update();updateInspector();}updateLayers();invalidate();}
function select(p){if(state.selected&&selectionMesh){state.selected.batch.setMatrixAt(state.selected.index,isVisible(state.selected)?partMatrix(state.selected):new THREE.Matrix4().makeScale(0,0,0));state.selected.batch.instanceMatrix.needsUpdate=true;gizmo.detach();scene.remove(selectionMesh);selectionMesh.material.dispose();scene.remove(selectionBox);selectionBox.geometry.dispose();selectionBox.material.dispose();selectionMesh=null;selectionBox=null;}state.selected=p;$('emptySelection').hidden=!!p;$('selection').hidden=!p;$('selectionBadge').textContent=p?'已选择':'未选择';if(p){document.querySelector('.right').scrollTop=0;if(!isVisible(p)){state.hiddenLayers.delete(p.layer);p.hidden=false;state.isolated=null;}const mat=currentMaterial(p).clone();mat.color.multiply(p.tint);mat.emissive.set('#284a26');mat.emissiveIntensity=.20;selectionMesh=new THREE.Mesh(p.geometry,mat);selectionMesh.castShadow=selectionMesh.receiveShadow=true;selectionMesh.userData.part=p;partMatrix(p).decompose(selectionMesh.position,selectionMesh.quaternion,selectionMesh.scale);scene.add(selectionMesh);selectionBox=new THREE.BoxHelper(selectionMesh,0x719063);selectionBox.material.transparent=true;selectionBox.material.opacity=.7;scene.add(selectionBox);gizmo.attach(selectionMesh);$('selId').textContent=p.id.toUpperCase();$('selName').textContent=p.name;$('selLayer').textContent=layerMap.get(p.layer).name;inspectMetadata(p);$('selEvidence').title=p.evidence;$('selDesc').textContent=p.description;const s=p.geometry.boundingBox.getSize(new THREE.Vector3()).multiply(p.scale);$('selSize').textContent=s.toArray().map(x=>x.toFixed(3)).join(' × ');$('explodeAssembly').textContent=state.assemblies.has(p.assembly)?'收拢所在组合 ↙':'展开所在组合 ↗';}refresh();}
function updateInspector(){if(!selectionMesh)return;['X','Y','Z'].forEach((c,i)=>{if(document.activeElement!==$('pos'+c))$('pos'+c).value=selectionMesh.position.getComponent(i).toFixed(3);});}
function snapshot(arr){return arr.map(p=>({p,offset:p.offset.clone(),rotation:p.rotationOffset.clone(),hidden:p.hidden}));}
function undo(){const item=state.history.pop();if(!item)return toast('没有可撤销的移动');item.forEach(a=>{a.p.offset.copy(a.offset);a.p.rotationOffset.copy(a.rotation);a.p.hidden=a.hidden;});refresh();toast('已撤销上一步');}
function focusPart(p){
  if(!p)return;
  const box=p.geometry.boundingBox.clone().applyMatrix4(partMatrix(p));
  const center=box.getCenter(new THREE.Vector3());
  const size=box.getSize(new THREE.Vector3()).length();
  const direction=camera.position.clone().sub(controls.target).normalize();
  const aspect=stage.clientWidth/stage.clientHeight;
  const distance=Math.max(.55,size*1.65/Math.min(1,aspect));
  if(camera.isOrthographicCamera){
    camera.zoom=2*camera.top*Math.min(1,aspect)/Math.max(size*1.25,.18);
    camera.updateProjectionMatrix();
  }
  controls.target.copy(center);camera.position.copy(center).addScaledVector(direction,distance);
  camera.lookAt(center);controls.update();dirty=true;
}
function cameraView(v='hero'){state.view=v;stage.classList.toggle('interior-view',v==='interior');camera=['hero','interior','altar'].includes(v)?perspectiveCamera:orthoCamera;camera.fov=v==='interior'?80:v==='altar'?46:35;camera.updateProjectionMatrix();camera.zoom=1;controls.object=camera;gizmo.camera=camera;resize();const extra=state.explode*15;const target=new THREE.Vector3(0,4.3+extra*.60,0);let pos;switch(v){case'interior':pos=[0,3.45,4.75];target.set(0,3.5,-1.6);break;case'altar':pos=[8.4,7.1,10.4];target.set(0,3.3,-1.5);break;case'front':pos=[0,5+extra*.45,38+extra*.7];target.y=5+extra*.45;break;case'back':pos=[0,5+extra*.45,-38-extra*.7];target.y=5+extra*.45;break;case'side':pos=[38+extra*.7,5+extra*.45,0];target.y=5+extra*.45;break;case'top':pos=[0,40+extra,0.01];target.set(0,0,0);break;default:pos=[23+extra*.70,17+extra*1.15,29+extra*.85];}camera.position.fromArray(pos);controls.target.copy(target);camera.lookAt(target);controls.update();document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===v));describeView();if(state.sample||state.module||state.spread)fitVisible();dirty=true;}
function updateLayers() {
  $('isolateBtn').textContent=state.isolated?'退出单看':'单独查看';
  const counts=new Map();
  for(const p of parts)if(isVisible(p))counts.set(p.layer,(counts.get(p.layer)||0)+1);
  let visible=0;
  for(const layer of P.layers){
    const count=counts.get(layer.id)||0;
    visible+=count;
    const row=$('layer-'+layer.id);
    if(!row)continue;
    row.classList.toggle('off',state.hiddenLayers.has(layer.id));
    row.querySelector('.layer-count').textContent=count;
    const eye=row.querySelector('.eye');
    eye.textContent=state.hiddenLayers.has(layer.id)?'○':'◉';
    eye.setAttribute('aria-pressed',String(!state.hiddenLayers.has(layer.id)));
  }
  $('visibleCount').textContent=visible.toLocaleString()+' 件可见';
  $('partCount').textContent=parts.length.toLocaleString()+' 件';
}
function makeLayers(){for(const l of P.layers){const count=parts.filter(p=>p.layer===l.id).length;const div=document.createElement('div');div.className='layer';div.id='layer-'+l.id;div.innerHTML=`<span class="layer-swatch" style="background:${l.color}"></span><span class="layer-name">${l.name}</span><span class="layer-count">${count}</span><button class="eye" title="显示或隐藏${l.name}" aria-label="显示或隐藏${l.name}">◉</button>`;div.querySelector('.eye').onclick=e=>{e.stopPropagation();state.hiddenLayers.has(l.id)?state.hiddenLayers.delete(l.id):state.hiddenLayers.add(l.id);if(state.selected?.layer===l.id&&state.hiddenLayers.has(l.id))select(null);refresh();};div.onclick=()=>{state.hiddenLayers.delete(l.id);$('search').value=l.short;search(l.id,true);document.querySelectorAll('.layer').forEach(e=>e.classList.remove('focused'));div.classList.add('focused');refresh();};$('layers').appendChild(div);}}
function search(query,layer=false){state.searchLayer=layer?query:null;const q=query.trim().toLowerCase();document.querySelector('.left').classList.toggle('searching',!!q);$('results').innerHTML='';if(!q)return;const found=parts.filter(p=>withinScope(p)&&(layer?p.layer===q:[p.name,p.id,p.assembly,p.metadata.module,p.metadata.course].join(' ').toLowerCase().includes(q)));for(const p of found.slice(0,50)){const el=document.createElement('button');el.className='result';el.textContent=p.name;const small=document.createElement('small');small.textContent=p.id;el.appendChild(small);el.onclick=()=>{closeDirectory();select(p);};$('results').appendChild(el);}if(!found.length)$('results').textContent='未找到匹配构件';else if(found.length>50){const e=document.createElement('small');e.textContent=`共 ${found.length} 件，显示前 50 件`;e.style.color='#96a18c';$('results').appendChild(e);}}
function intersections(e){const r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(mouse,camera);const hits=raycaster.intersectObjects(selectionMesh?[...batches,selectionMesh]:batches,false);return hits.find(h=>{const p=h.object.userData.part||h.object.userData.parts?.[h.instanceId];return p&&isVisible(p)&&clipPlane.distanceToPoint(h.point)>=0;});}
function pick(e){const h=intersections(e);return h?(h.object.userData.part||h.object.userData.parts[h.instanceId]):null;}
function allReset(){state.spread=0;state.module=null;state.sample=null;syncScopeControls();closeDirectory();$('search').value='';search('');state.animating=false;$('animateBtn').textContent='▶ 自动拆解';state.hiddenLayers.clear();state.isolated=null;state.assemblies.clear();state.cut=0;clipPlane.constant=100;$('cutSlider').value=0;$('cutValue').textContent='关闭';for(const p of parts){p.offset.set(0,0,0);p.rotationOffset.identity();p.hidden=false;}state.history=[];select(null);setExplode(0);cameraView('hero');toast('建筑已恢复完整装配');}
function interiorView(detail=false){
 state.spread=0;state.module=null;state.sample=null;syncScopeControls();
 state.animating=false;$('animateBtn').textContent='▶ 自动拆解';select(null);state.isolated=null;state.assemblies.clear();state.hiddenLayers.clear();setExplode(0);state.cut=0;clipPlane.constant=100;$('cutSlider').value=0;$('cutValue').textContent='关闭';
 if(detail)state.hiddenLayers=new Set(['walls','roof','rafters','brackets','frame','columns']);
 refresh();cameraView(detail?'altar':'interior');toast(detail?'佛坛和彩塑可逐件选择、移动、展开组合':'已进入殿内；拖动旋转观察，双击细部聚焦');
}
function exportGroup(){const g=new THREE.Group();g.name='南禅寺大殿_精细解释模型';g.userData={evidence:P.evidence,unit:'metre',modelVersion:'4.0.0',source:'https://m.thepaper.cn/baijiahao_18883877'};const layers={};P.layers.forEach(l=>{const group=new THREE.Group();group.name=l.name;layers[l.id]=group;g.add(group);});for(const p of parts){if(!isVisible(p))continue;const m=new THREE.Mesh(p.geometry,baseMaterials[p.material]||baseMaterials.timber);m.name=p.name+'__'+p.id;partMatrix(p).decompose(m.position,m.quaternion,m.scale);m.userData={...p.metadata,partId:p.id,assembly:p.assembly,evidence:p.evidence,description:p.description,homePosition:p.home.toArray(),homeRotation:p.quaternion.toArray(),homeScale:p.scale.toArray(),modelVersion:'4.0.0'};layers[p.layer].add(m);}g.updateMatrixWorld(true);return g;}
function download(blob,name){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}
function wireEvents(){let down=null,hoverTime=0;renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,gizmo:!!gizmo.axis};});renderer.domElement.addEventListener('pointerup',e=>{if(e.button!==0||!down)return;const dist=Math.hypot(e.clientX-down.x,e.clientY-down.y);if(dist<5&&!down.gizmo&&!gizmo.dragging)select(pick(e));down=null;});renderer.domElement.addEventListener('dblclick',e=>{const p=pick(e);if(p){select(p);focusPart(p);}});renderer.domElement.addEventListener('pointermove',e=>{if(e.buttons||gizmo.axis||performance.now()-hoverTime<140)return;hoverTime=performance.now();const p=pick(e),el=$('hoverLabel');if(p){el.style.display='block';el.textContent=p.name;const r=stage.getBoundingClientRect();el.style.left=Math.min(e.clientX-r.left+14,r.width-205)+'px';el.style.top=Math.min(e.clientY-r.top+18,r.height-60)+'px';}else el.style.display='none';});renderer.domElement.addEventListener('pointerleave',()=>$('hoverLabel').style.display='none');
$('search').oninput=e=>search(e.target.value);$('showAll').onclick=()=>{state.sample=null;state.module=null;syncScopeControls();$('search').value='';search('');state.hiddenLayers.clear();state.isolated=null;parts.forEach(p=>p.hidden=false);refresh();cameraView('hero');fitVisible();toast('所有构件已显示');};$('frameOnly').onclick=()=>{state.sample=null;state.module=null;syncScopeControls();select(null);state.isolated=null;state.hiddenLayers=new Set(['walls','roof','rafters','interior']);refresh();toast('已揭开瓦作、椽望与围护');};$('explodeSlider').oninput=e=>{state.animating=false;$('animateBtn').textContent='▶ 自动拆解';setExplode(+e.target.value/100,true);};$('animateBtn').onclick=()=>{state.animating=!state.animating;if(state.animating&&state.explode>=1)setExplode(0);$('animateBtn').textContent=state.animating?'Ⅱ 暂停拆解':'▶ 自动拆解';};$('resetAll').onclick=allReset;$('homeView').onclick=()=>cameraView('hero');document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{if(b.dataset.view==='interior')interiorView(false);else if(b.dataset.view==='altar')interiorView(true);else cameraView(b.dataset.view);});$('gridBtn').onclick=()=>{floorGroup.visible=!floorGroup.visible;$('gridBtn').classList.toggle('active',floorGroup.visible);dirty=true;};$('materialBtn').onclick=()=>setMaterialMode('material');$('structureBtn').onclick=()=>setMaterialMode('structure');$('wireBtn').onclick=()=>{state.wire=!state.wire;Object.values(baseMaterials).concat(Object.values(layerMaterials),whiteMaterial).forEach(m=>m.wireframe=state.wire);if(selectionMesh)selectionMesh.material.wireframe=state.wire;$('wireBtn').classList.toggle('active',state.wire);invalidate();};$('cutSlider').oninput=e=>{state.cut=+e.target.value;clipPlane.constant=state.cut?9-state.cut*.18:100;$('cutValue').textContent=state.cut?state.cut+'%':'关闭';invalidate();};$('translateBtn').onclick=()=>mode('translate');$('rotateBtn').onclick=()=>mode('rotate');function mode(m){gizmo.setMode(m);$('translateBtn').classList.toggle('active',m==='translate');$('rotateBtn').classList.toggle('active',m==='rotate');dirty=true;}
['X','Y','Z'].forEach((c,i)=>$('pos'+c).onchange=e=>{const p=state.selected,n=Number(e.target.value);if(!p||!Number.isFinite(n))return;state.history.push(snapshot([p]));p.offset.setComponent(i,n-basePosition(p).getComponent(i));refresh();});$('focusBtn').onclick=()=>focusPart(state.selected);$('isolateBtn').onclick=()=>{if(!state.selected)return;state.isolated=state.isolated?null:state.selected.id;refresh();$('isolateBtn').textContent=state.isolated?'退出单看':'单独查看';focusPart(state.selected);};$('hideBtn').onclick=()=>{if(!state.selected)return;const p=state.selected;state.history.push(snapshot([p]));p.hidden=true;select(null);toast('构件已隐藏，可用「全部显示」恢复');};$('resetPart').onclick=()=>{if(!state.selected)return;state.history.push(snapshot([state.selected]));state.selected.offset.set(0,0,0);state.selected.rotationOffset.identity();refresh();toast('所选构件已归位');};$('explodeAssembly').onclick=()=>{if(!state.selected)return;const key=state.selected.assembly;state.assemblies.has(key)?state.assemblies.delete(key):state.assemblies.add(key);refresh();$('explodeAssembly').textContent=state.assemblies.has(key)?'收拢所在组合 ↙':'展开所在组合 ↗';};$('demoSelect').onclick=()=>{state.sample=null;state.module=null;syncScopeControls();const candidate=parts.find(p=>p.layer==='brackets'&&p.home.z>4&&p.home.x<0&&p.home.x>-4&&p.name.includes('华栱'))||parts.find(p=>p.layer==='brackets');if(candidate){state.hiddenLayers.add('roof');state.hiddenLayers.add('rafters');state.hiddenLayers.add('walls');select(candidate);controls.target.copy(candidate.home);camera.position.copy(candidate.home).add(new THREE.Vector3(3.2,1.1,4.8));controls.update();toast('已露出斗栱，点击「展开所在组合」可细看');}};
$('infoBtn').onclick=()=>$('infoDialog').showModal();$('closeInfo').onclick=()=>$('infoDialog').close();$('infoDialog').onclick=e=>{if(e.target===$('infoDialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}};$('saveImage').onclick=()=>{renderer.render(scene,camera);renderer.domElement.toBlob(blob=>download(blob,'南禅寺大殿-'+(state.explode?'拆解':'装配')+'.png'));toast('当前视角图片已导出');};$('exportBtn').onclick=async()=>{$('exportBtn').disabled=true;$('exportBtn').textContent='正在导出…';toast('正在生成保留独立构件的 GLB 模型');await new Promise(r=>setTimeout(r,50));try{const group=exportGroup();new THREE.GLTFExporter().parse(group,data=>{download(new Blob([data],{type:'model/gltf-binary'}),'南禅寺大殿-可拆解.glb');$('exportBtn').disabled=false;$('exportBtn').textContent='导出模型 ↓';toast('模型已导出，可用 Blender 打开');},{binary:true,onlyVisible:true,trs:true});}catch(e){console.error(e);toast('导出失败：'+e.message);$('exportBtn').disabled=false;$('exportBtn').textContent='导出模型 ↓';}};
document.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)||document.querySelector('dialog[open]'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo();}else if(e.key==='Escape'){select(null);state.isolated=null;refresh();}else if(e.key.toLowerCase()==='w')mode('translate');else if(e.key.toLowerCase()==='e')mode('rotate');else if(e.key.toLowerCase()==='f')focusPart(state.selected);});}
function loop(time){requestAnimationFrame(loop);const dt=Math.min((time-lastTime)/1000,.08);lastTime=time;if(state.animating){setExplode(state.explode+dt*.105,true);if(state.explode>=1){state.animating=false;$('animateBtn').textContent='▶ 自动拆解';}}controls.update();if(dirty){const t=performance.now();renderer.render(scene,camera);frameAvg=frameAvg*.9+(performance.now()-t)*.1;dirty=false;fpsFrames++;}if(time-fpsSince>1500){$('renderStats').textContent=`${parts.length.toLocaleString()} 构件 · ${(renderer.info.render.triangles/10000).toFixed(1)} 万三角面`;fpsSince=time;fpsFrames=0;}}
window.addEventListener('error',e=>{console.error(e.message);const l=$('loading');if(l&&l.style.display!=='none')l.innerHTML='<p>模型加载出现问题：'+String(e.message).replace(/[<>]/g,'')+'</p>';});
setTimeout(()=>{try{setup();materials();api=createModelAPI();buildTimber(api,P);buildRoof(api,P);buildInterior(api,P);finishModelMaterials(api);parts=api.parts;initialiseDirectory();makeLayers();compile();cameraView();wireEvents();wireFineControls();$('loading').style.display='none';invalidate();requestAnimationFrame(loop);window.NANCHAN={scene,renderer,get camera(){return camera;},controls,state,parts,batches,api,registry,samples,select,refresh,setExplode,setSpread,setScope,captureSettings,applyLayout,cameraView,interiorView,allReset,focusPart,exportGroup,metrics:()=>({parts:parts.length,geometries:renderer.info.memory.geometries,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,cpuRenderMs:frameAvg,gpuTime:'not measured'}),setMode:setMaterialMode};}catch(e){console.error(e);$('loading').innerHTML='<p>模型加载失败：'+e.message+'</p>';}},30);
})();
