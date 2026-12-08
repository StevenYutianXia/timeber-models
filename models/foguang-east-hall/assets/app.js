(async function(){'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s)),T=THREE,P=FOGUANG_PLAN;
const toast=s=>{const el=$('#toast');el.textContent=s;el.classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('visible'),2600)};
let dirty=true,selected=null,anim=null,isolated=false,down=null,dragging=false,selectionParts=[],dragStart=null;
const stage=$('#stage'),host=$('#canvas-host');let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});}catch(e){$('#loading p').textContent='当前环境无法启动三维显示。请使用支持 WebGL 的现代浏览器打开本文件。';return;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.86;renderer.localClippingEnabled=true;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;host.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#e8ebe3');scene.fog=new T.Fog('#e8ebe3',140,260);
const camera=new T.PerspectiveCamera(38,1,.08,500);camera.position.set(43,23,61);
const controls=new T.OrbitControls(camera,renderer.domElement);controls.target.set(0,9,0);controls.enableDamping=true;controls.dampingFactor=.09;controls.minDistance=.6;controls.maxDistance=160;controls.maxPolarAngle=Math.PI*.94;controls.addEventListener('change',()=>{dirty=true;});
scene.add(new T.HemisphereLight(0xf8faf1,0x8a7f6b,.62));scene.add(new T.AmbientLight(0xfff4da,.13));
const sun=new T.DirectionalLight(0xfff0d6,1.25);sun.position.set(-32,50,24);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,{left:-39,right:39,top:38,bottom:-38,near:1,far:130});sun.shadow.bias=-.00013;sun.shadow.normalBias=.035;sun.shadow.radius=2;scene.add(sun);scene.add(sun.target);
const fill=new T.DirectionalLight(0xd8e6ed,.38);fill.position.set(30,20,-25);scene.add(fill);
const ground=new T.Mesh(new T.PlaneGeometry(320,320),new T.MeshStandardMaterial({color:0xdce1d5,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.03;ground.receiveShadow=true;scene.add(ground);
const grid=new T.GridHelper(120,60,0xbdc8b5,0xcbd3c4);grid.material.transparent=true;grid.material.opacity=.20;grid.position.y=-.017;scene.add(grid);
const K=new FoguangKernel();window.foguang={K,P,scene,camera,controls,renderer,ready:false};
try{buildBase(K,P);buildTimber(K,P);buildRoof(K,P);if(window.buildPlaque)await buildPlaque(K,P);if(window.buildInterior)buildInterior(K,P);buildDoorFittings(K);scene.add(K.compile());}catch(e){$('#loading p').textContent='构件生成出现问题：'+e.message;console.error(e);return;}
const microGroups=new Map();let soloRecord=null,parkedHall=null;
const boxHelper=new T.Box3Helper(new T.Box3(),0xb4863e);boxHelper.material.depthTest=false;boxHelper.material.transparent=true;boxHelper.material.opacity=.7;boxHelper.renderOrder=10;boxHelper.visible=false;scene.add(boxHelper);
const proxy=new T.Object3D();scene.add(proxy);const gizmo=new T.TransformControls(camera,renderer.domElement);gizmo.setSize(.8);gizmo.setSpace('world');scene.add(gizmo);
const ray=new T.Raycaster();const pointer=new T.Vector2();
function refresh(){K.update();renderer.shadowMap.needsUpdate=true;dirty=true;updateHelper();}
function updateHelper(){if(!selected){boxHelper.visible=false;return;}const b=K.bounds([selected]);boxHelper.box.copy(b);boxHelper.visible=!b.isEmpty();if(!dragging)proxy.position.copy(K.position(selected));dirty=true;}
function bindGizmo(){if(!selected)return;proxy.position.copy(K.position(selected));proxy.quaternion.identity();gizmo.attach(proxy);dirty=true;}
function selectionSet(){if(!selected)return[];const scope=$('#move-scope').value;return scope==='part'?[selected]:K.parts.filter(p=>scope==='assembly'?p.assembly===selected.assembly:p.layer===selected.layer);}
gizmo.addEventListener('dragging-changed',e=>{dragging=e.value;controls.enabled=!e.value;if(e.value){selectionParts=selectionSet();dragStart={pos:proxy.position.clone(),rot:proxy.quaternion.clone(),parts:selectionParts.map(p=>({p,offset:p.offset.clone(),rotation:p.rotation.clone(),pos:K.position(p)}))};}else{dragStart=null;fillInputs();}dirty=true;});
gizmo.addEventListener('objectChange',()=>{if(!dragStart||!selected)return;const delta=proxy.position.clone().sub(dragStart.pos),q=proxy.quaternion.clone().multiply(dragStart.rot.clone().invert());for(const rec of dragStart.parts){if(gizmo.mode==='translate')rec.p.offset.copy(rec.offset).add(delta);else{const pivoted=rec.pos.clone().sub(dragStart.pos).applyQuaternion(q).add(dragStart.pos);rec.p.offset.copy(rec.offset).add(pivoted.sub(rec.pos));const basis=rec.p.quaternion.clone();if(rec.p.doorRotation)basis.multiply(rec.p.doorRotation);const localQ=basis.clone().invert().multiply(q).multiply(basis);rec.p.rotation.copy(localQ).multiply(rec.rotation);}K.updatePart(rec.p);}renderer.shadowMap.needsUpdate=true;updateHelper();fillInputs();dirty=true;});
gizmo.addEventListener('change',()=>{dirty=true;});
function fillInputs(){if(!selected)return;['x','y','z'].forEach(a=>$('#move-'+a).value=selected.offset[a].toFixed(2));}
function selectPart(p){selected=p;K.selected=p;$('#inspector').hidden=!p;boxHelper.visible=!!p;K.colors($('#material-mode').value,p);if(!p){gizmo.detach();dirty=true;return;}$('#part-name').textContent=p.name;$('#part-tag').textContent=P.layers.find(l=>l.id===p.layer).name+' / '+p.type+' · #'+String(p.id).padStart(5,'0');$('#part-description').textContent=p.description||P.layers.find(l=>l.id===p.layer).description;const size=p.geometry.boundingBox.getSize(new T.Vector3()).multiply(p.scale);$('#part-dims').textContent='构件尺度 '+size.toArray().map(n=>n.toFixed(2)).join(' × ')+' 米';$('#part-evidence').textContent=p.evidence;$('#part-support').textContent=p.support?'承托或连接 · '+p.support:p.assembly;const micro=microGroups.get(p.assembly)||0;$('#detail-explode').value=micro;$('#detail-output').textContent=micro+'%';fillInputs();bindGizmo();updateHelper();}
renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};});renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>5||dragging||gizmo.axis){down=null;return;}down=null;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(K.batches,false);const hit=hits.find(h=>K.isVisible(h.object.userData.parts[h.instanceId])&&(!K.section||h.point.x<=0));if(hit)selectPart(hit.object.userData.parts[hit.instanceId]);});
function layerUI(){const el=$('#layers');el.innerHTML='';P.layers.forEach((l,i)=>{const div=document.createElement('div');div.className='layer';div.innerHTML=`<input id="layer-${l.id}" type="checkbox" ${K.hidden.has(l.id)?'':'checked'} aria-label="显示${l.name}"><label for="layer-${l.id}"><span class="layer-dot" style="background:${l.color}"></span>${l.name}</label><span class="layer-count">${K.stats.byLayer[l.id].toLocaleString()}</span><button aria-label="单独观察${l.name}" title="单独观察">↗</button>`;div.classList.toggle('inactive',K.hidden.has(l.id));div.querySelector('input').onchange=e=>{e.target.checked?K.hidden.delete(l.id):K.hidden.add(l.id);div.classList.toggle('inactive',!e.target.checked);refresh();};div.querySelector('button').onclick=()=>{study.leave();soloRecord={layer:l.id};K.solo=p=>p.layer===l.id;K.hidden.delete(l.id);isolated=true;$('#return-wrap').hidden=false;refresh();frameParts(K.parts.filter(p=>p.layer===l.id));$('#mode-label').textContent=l.name+' · 独立观察';};el.append(div);});}
function unit(value) {return Number.isFinite(value) ? Math.max(0,Math.min(1,value)) : 0;}
function syncHallControls(){
  study.syncDock();
  if(!isolated){
    const labels=[];
    if(K.explosion)labels.push('分层 '+Math.round(K.explosion*100)+'%');
    if(K.hallSpread)labels.push('同层散开 '+Math.round(K.hallSpread*100)+'%');
    $('#mode-label').textContent=labels.join(' · ')||'合拢观览';
  }
  scene.fog.near=K.hallSpread?350:140;
  scene.fog.far=K.hallSpread?650:260;
}
function setExplosion(value){
  if(study.active){study.apply(value,study.active.spread);return;}
  K.explosion=unit(value/100);syncHallControls();refresh();
}
function setHallSpread(value,fit=true){
  if(study.active)return;
  K.hallSpread=unit(value/100);syncHallControls();refresh();
  if(fit)frameParts(K.parts);
}
$('#explode').oninput=e=>{
  anim=null;$('#animate-explode').textContent='▷';setExplosion(+e.target.value);
  if(study.active)return;
  if(K.hallSpread)frameParts(K.parts);
  else if(K.explosion>.12&&!isolated&&controls.target.y<12)view('exploded');
};
$('#animate-explode').onclick=()=>{
  if(anim){anim=null;$('#animate-explode').textContent='▷';return;}
  const amount=study.active?study.active.lift/100:K.explosion;
  anim={start:performance.now(),from:amount,to:amount>.5?0:1};
  if(!study.active && !isolated && anim.to){
    view('exploded');
    if(K.hallSpread){
      // Reserve space for the fully lifted roof throughout the animation.
      K.explosion=1;frameParts(K.parts);K.explosion=amount;
    }
  }
  $('#animate-explode').textContent='Ⅱ';
};
function frameParts(ps){
  const bounds=K.bounds(ps);if(bounds.isEmpty())return;
  const center=bounds.getCenter(new T.Vector3());
  const dir=camera.position.clone().sub(controls.target).normalize();
  if(dir.length()<.1)dir.set(.8,.5,1).normalize();
  const right=new T.Vector3().crossVectors(camera.up,dir).normalize();
  const up=dir.clone().cross(right).normalize();
  const rect=host.getBoundingClientRect(),dock=$('.bottom-dock').getBoundingClientRect();
  const toolBottom=Math.max($('.view-tools').getBoundingClientRect().bottom,$('.display-tools').getBoundingClientRect().bottom);
  const top=Math.min(.28,Math.max(.06,(toolBottom-rect.top+16)/rect.height));
  const bottom=dock.height?Math.min(.39,Math.max(.12,(rect.bottom-dock.top+14)/rect.height)):.1;
  const tan=Math.tan(camera.fov*Math.PI/360),width=tan*camera.aspect*.88,height=tan*(1-top-bottom)*.92;
  const x0=center.x,y0=center.y,z0=center.z;
  let dist=.65;const pt=new T.Vector3(),m=new T.Matrix4();
  function include(box,mat){for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
    pt.set(x,y,z);if(mat)pt.applyMatrix4(mat);pt.x-=x0;pt.y-=y0;pt.z-=z0;
    const depth=pt.dot(dir);dist=Math.max(dist,depth+Math.abs(pt.dot(right))/width,depth+Math.abs(pt.dot(up))/height);
  }}
  for(const p of ps){if(!K.isVisible(p))continue;m.compose(K.position(p),K.orientation(p),p.scale);include(p.geometry.boundingBox,m);}
  dist=Math.min(260,dist*1.035);controls.maxDistance=280;
  controls.target.copy(center).addScaledVector(up,-(bottom-top)*tan*dist);
  camera.position.copy(controls.target).addScaledVector(dir,dist);controls.update();dirty=true;
}
const views={south:{pos:[160,8.7,0],target:[0,8.7,0],name:'南 · 侧立面'},north:{pos:[-160,8.7,0],target:[0,8.7,0],name:'北 · 侧立面'},hero:{pos:[43,23,61],target:[0,9,0],name:'西南 · 全殿'},front:{pos:[0,13.1,67],target:[0,7.5,0],name:'西 · 正立面'},top:{pos:[0,64,.05],target:[0,0,0],name:'俯视 · 内外柱网'},frame:{pos:[44,26,49],target:[0,8.9,0],name:'梁架 · 明栿与草栿'},bracket:{pos:[-3.8,8.8,15.8],target:[-7.56,7.1,8.82],name:'西檐 · 柱头铺作'},plaque:{pos:[0,6.65,19.6],target:[0,6.65,11.05],name:'西檐 · 佛光真容禪寺'},interior:{pos:[0,4.1,7.2],target:[0,4.35,-1.5],name:'殿内 · 佛坛与平闇'},roof:{pos:[26,20.5,29],target:[6,11.4,1],name:'屋面 · 仰覆灰板瓦'},exploded:{pos:[54,43,66],target:[0,16,0],name:'全殿 · 结构展开'}};
function view(name,keepHall=false){
  const returning=!!study.active&&name==='hero';
  study.leave();soloRecord=null;
  const v=views[name]||views.hero;
  if(name!=='exploded'){
    K.solo=null;isolated=false;$('#return-wrap').hidden=true;K.hidden.clear();K.section=false;$('#section').checked=false;
    if(name==='top')K.hidden=new Set(['roof','rafters','ceiling','frame','brackets','walls','interior']);
    if(name==='frame')K.hidden=new Set(['roof','rafters','ceiling','walls','interior']);
    if(name==='bracket')K.hidden=new Set(['roof','rafters','ceiling']);
    // The exterior orthogonal and overview cameras can also inspect a spread hall.
    const keep=keepHall||returning||(['hero','front','south','north','top','frame'].includes(name)&&K.hallSpread>0);
    if(!keep){K.explosion=0;K.hallSpread=0;}
    setDoors(name==='interior');layerUI();
  }
  syncHallControls();
  camera.userData.view=name;resize();camera.position.fromArray(v.pos);controls.target.fromArray(v.target);controls.update();
  $('#view-label').textContent=v.name;$$('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===name));
  if(K.hallSpread||((keepHall||returning)&&K.explosion))frameParts(K.parts);
  refresh();
}
function returnToHall(){selectPart(null);view('hero',true);}
$$('[data-view]').forEach(b=>b.onclick=()=>{selectPart(null);view(b.dataset.view);});
function setDoors(open){
 $('#doors').checked=open;
 const groups=new Map();for(const p of K.parts){if(/西立面 第[2-6]间 板门 [12]/.test(p.assembly)){if(!groups.has(p.assembly))groups.set(p.assembly,[]);groups.get(p.assembly).push(p);}}
 for(const [name,parts] of groups){const match=name.match(/第(\d+)间 板门 (\d+)/),bay=+match[1]-1,leaf=+match[2]-1,a=P.xs[bay],b=P.xs[bay+1],span=b-a-.83,w=(span-.12)/2,c=a+.415+.06+w*(leaf+.5);const pivot=new T.Vector3(c+(leaf===0?-1:1)*(w/2),1.27,8.835),q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),open?(leaf===0?1:-1)*Math.PI*.46:0);
 for(const p of parts){if(!open){p.doorOffset=null;p.doorRotation=null;continue;}p.doorOffset=p.base.clone().sub(pivot).applyQuaternion(q).add(pivot).sub(p.base);p.doorRotation=p.quaternion.clone().invert().multiply(q).multiply(p.quaternion);}}
 refresh();
}
$('#doors').onchange=e=>setDoors(e.target.checked);
$('#section').onchange=e=>{K.section=e.target.checked;refresh();};$('#material-mode').onchange=e=>{K.colors(e.target.value,selected);dirty=true;};
function showAll(){
  study.leave();soloRecord=null;K.solo=null;isolated=false;K.hidden.clear();K.parts.forEach(p=>p.visible=true);
  $('#return-wrap').hidden=true;layerUI();syncHallControls();refresh();
}
$('#show-all').onclick=()=>{const wasLocal=!!study.active;showAll();if(wasLocal)returnToHall();};
$('#return-btn').onclick=returnToHall;
function reset(){study.leave();microGroups.clear();soloRecord=null;anim=null;$('#animate-explode').textContent='▷';K.reset();$('#doors').checked=false;selectPart(null);$('#material-mode').value='material';K.colors('material');$('#section').checked=false;setExplosion(0);layerUI();view('hero');toast('所有构件已回到初始位置');}$('#reset-btn').onclick=reset;
$('#close-inspector').onclick=()=>selectPart(null);$('#focus-part').onclick=()=>{if(selected)frameParts([selected]);};$('#solo-part').onclick=()=>{if(!selected)return;const assembly=selected.assembly;study.leave();soloRecord={assembly};K.solo=p=>p.assembly===assembly;K.hidden.clear();isolated=true;$('#return-wrap').hidden=false;refresh();frameParts(K.parts.filter(p=>p.assembly===assembly));$('#mode-label').textContent='构件组 · '+assembly;toast('本组构件已单独显示，可用「本组细拆」继续展开');};
$('#hide-part').onclick=()=>{if(selected){selected.visible=false;refresh();selectPart(null);toast('已隐藏构件；「全部显示」可以恢复');}};
$('#reset-part').onclick=()=>{if(!selected)return;for(const p of selectionSet()){p.offset.set(0,0,0);p.rotation.identity();}refresh();bindGizmo();fillInputs();};
$('#move-btn').onclick=()=>{gizmo.setMode('translate');$('#move-btn').classList.add('active');$('#rotate-btn').classList.remove('active');dirty=true;};$('#rotate-btn').onclick=()=>{gizmo.setMode('rotate');$('#rotate-btn').classList.add('active');$('#move-btn').classList.remove('active');dirty=true;};
['x','y','z'].forEach(axis=>$('#move-'+axis).onchange=e=>{if(!selected)return;const v=Number(e.target.value);if(!Number.isFinite(v))return;const d=v-selected.offset[axis];for(const p of selectionSet())p.offset[axis]+=d;refresh();bindGizmo();});
const study=createFoguangStudy({K,camera,controls,renderer,selectPart,frameParts,setHallSpread,returnToHall,
  redraw:()=>{renderer.shadowMap.needsUpdate=true;dirty=true;updateHelper();},
  onEnter:()=>{
    parkedHall={lift:K.explosion,spread:K.hallSpread};
    K.explosion=0;K.hallSpread=0;
    scene.fog.near=350;scene.fog.far=650;anim=null;$('#animate-explode').textContent='▷';
    isolated=true;soloRecord=null;setDoors(false);K.hidden.clear();layerUI();
  },
  onExit:()=>{
    K.explosion=parkedHall.lift;K.hallSpread=parkedHall.spread;parkedHall=null;
    anim=null;$('#animate-explode').textContent='▷';isolated=false;$('#return-wrap').hidden=true;syncHallControls();
  }
});
function setGroupSpread(assembly,value,autoFrame=false){
  const group=K.parts.filter(p=>p.assembly===assembly),bounds=new T.Box3(),centers=new Map();
  for(const p of group){const c=p.geometry.boundingBox.getCenter(new T.Vector3()).multiply(p.scale).applyQuaternion(p.quaternion).add(p.base);centers.set(p,c);bounds.expandByPoint(c);}
  const center=bounds.getCenter(new T.Vector3());
  if(value)microGroups.set(assembly,value);else microGroups.delete(assembly);
  for(const [p,c] of centers){
    if(!value){K.groupOffsets.delete(p.id);continue;}
    const v=c.clone().sub(center).multiplyScalar(.75);v.y=(c.y-bounds.min.y)*1.2;
    K.groupOffsets.set(p.id,v.multiplyScalar(value/100));
  }
  refresh();if(autoFrame&&isolated)frameParts(study.active?.parts||group);
}
$('#detail-explode').oninput=e=>{if(!selected)return;const value=+e.target.value;setGroupSpread(selected.assembly,value,true);$('#detail-output').textContent=value+'%';};
$('#search').oninput=e=>{const q=e.target.value.trim(),list=$('#search-results');list.innerHTML='';list.hidden=!q;if(!q)return;const ps=K.parts.filter(p=>(p.name+' '+p.type+' '+p.assembly).includes(q));if(!ps.length){list.innerHTML='<p>没有找到相关构件</p>';return;}ps.slice(0,25).forEach(p=>{const b=document.createElement('button');b.textContent=p.name;b.onclick=()=>{study.leave();soloRecord=null;isolated=false;$('#return-wrap').hidden=true;K.hidden.delete(p.layer);K.solo=null;K.section=false;$('#section').checked=false;p.visible=true;layerUI();refresh();selectPart(p);frameParts([p]);list.hidden=true;$('#search').value='';};list.append(b);});if(ps.length>25){const p=document.createElement('p');p.textContent='共 '+ps.length+' 件，显示前 25 件';list.append(p);}};
$('#evidence-btn').onclick=$('#about-btn').onclick=()=>$('#evidence').showModal();$('#close-evidence').onclick=()=>$('#evidence').close();$('#evidence').onclick=e=>{if(e.target===$('#evidence')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}};
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);}
function snapshot(){
  return {format:'foguang-layout-v1',modelVersion:'3.2.0',doors:$('#doors').checked,view:camera.userData.view||'hero',seed:857,
    explosion:parkedHall?.lift??K.explosion,hallSpread:parkedHall?.spread??K.hallSpread,study:study.snapshot(),groups:[...microGroups],solo:soloRecord,hidden:[...K.hidden],section:K.section,
    material:K.colorMode,camera:camera.position.toArray(),target:controls.target.toArray(),
    parts:K.parts.filter(p=>p.offset.lengthSq()>0||Math.abs(p.rotation.w)<.999999||!p.visible).map(p=>({id:p.id,key:p.key,offset:p.offset.toArray(),rotation:p.rotation.toArray(),visible:p.visible}))};
}
function legacyIndex(id,version){
  if(version==='2.0.0'){
    if(id>=26058&&id<26129)return -1;
    if(id>=26129)id-=71;
  }
  const range=window.FOGUANG_PREVIOUS_IDS.find(([start,end])=>id>=start&&id<=end);
  return range? id+range[2]:-1;
}
const vectorOk=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
function restore(data){
  if(data.format!=='foguang-layout-v1')throw Error('这不是本模型的拆解方案');
  const old=['2.0.0','2.1.0'].includes(data.modelVersion);
  if(!old&&!['3.0.0','3.1.0','3.2.0'].includes(data.modelVersion))throw Error('该方案来自旧版模型，无法对应构件');
  const edits=(data.parts||[]).map(r=>{
    const p=old?K.parts[legacyIndex(r.id,data.modelVersion)]:K.partKeys.get(r.key);
    if(!p)throw Error('方案中有已重新分件的构造，请用原版查看这份方案');
    if(!vectorOk(r.offset,3)||!vectorOk(r.rotation,4))throw Error('构件姿态数据不完整');
    return {p,r};
  });
  study.leave();K.reset();microGroups.clear();selectPart(null);soloRecord=null;isolated=false;
  K.explosion=unit(data.explosion);K.hallSpread=unit(data.hallSpread);
  if(data.study){study.enter(data.study.id,data.study);}else{view(Object.hasOwn(views,data.view)?data.view:'hero',true);}
  setDoors(!!data.doors);
  for(const {p,r} of edits){p.offset.fromArray(r.offset);p.rotation.fromArray(r.rotation).normalize();p.visible=r.visible!==false;
    if(old&&data.doors&&p.doorOffset){p.offset.sub(p.doorOffset);p.rotation.premultiply(p.doorRotation.clone().invert());}}
  for(const [assembly,amount] of data.groups||[])if(Number.isFinite(amount))setGroupSpread(assembly,Math.max(0,Math.min(100,amount)));
  if(!data.study&&data.solo){const f=data.solo;K.solo=f.assembly?p=>p.assembly===f.assembly:p=>p.layer===f.layer;soloRecord=f;isolated=true;$('#return-wrap').hidden=false;}
  K.hidden=new Set((data.hidden||[]).filter(id=>P.layers.some(l=>l.id===id)));K.section=!!data.section;$('#section').checked=K.section;
  if(['material','clay','layers','wire'].includes(data.material))$('#material-mode').value=data.material;
  K.colors($('#material-mode').value);
  if(vectorOk(data.camera,3))camera.position.fromArray(data.camera);if(vectorOk(data.target,3))controls.target.fromArray(data.target);
  controls.update();layerUI();refresh();
}
$('#save-layout').onclick=()=>download(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}),'佛光寺拆解方案.json');$('#load-layout').onclick=()=>$('#layout-file').click();$('#layout-file').onchange=async e=>{try{restore(JSON.parse(await e.target.files[0].text()));$('#evidence').close();toast('拆解方案已载入');}catch(err){toast(err.message);}e.target.value='';};
$('#export-glb').onclick=()=>{const b=$('#export-glb');b.disabled=true;b.textContent='正在准备构件模型…';setTimeout(()=>{try{const g=K.exportGroup(false);new T.GLTFExporter().parse(g,data=>{download(new Blob([data],{type:'model/gltf-binary'}),'佛光寺东大殿-独立构件.glb');b.disabled=false;b.textContent='导出独立构件模型 GLB';toast('模型已导出，每一构件保留独立名称');},{binary:true,onlyVisible:true,truncateDrawRange:true});}catch(err){b.disabled=false;b.textContent='重新导出 GLB';toast('导出失败：'+err.message);}},80);};
$('#capture-btn').onclick=()=>{gizmo.visible=false;boxHelper.visible=false;renderer.render(scene,camera);renderer.domElement.toBlob(blob=>{download(blob,'佛光寺东大殿-观览.png');gizmo.visible=true;updateHelper();dirty=true;},'image/png');};
$('#full-btn').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>toast('请使用浏览器的全屏功能'));};
window.addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||$('#evidence').open)return;if(e.key==='Escape')selectPart(null);if(e.key.toLowerCase()==='f'&&selected)frameParts([selected]);if(e.key.toLowerCase()==='g')$('#move-btn').click();if(e.key.toLowerCase()==='r')$('#rotate-btn').click();});
function resize(){const r=host.getBoundingClientRect();renderer.setSize(r.width,r.height);camera.aspect=r.width/r.height;camera.fov=2*Math.atan(Math.tan((camera.userData.view==='interior'?31:['south','north'].includes(camera.userData.view)?6.8:19)*Math.PI/180)*1.35/Math.min(1.35,camera.aspect))*180/Math.PI;camera.updateProjectionMatrix();dirty=true;}new ResizeObserver(resize).observe(host);resize();
layerUI();$('#count').textContent=K.stats.parts.toLocaleString();$('#render-stats').textContent='1 单位 = 1 米 · 七间四间';renderer.shadowMap.needsUpdate=true;$('#loading').hidden=true;
window.foguang={...window.foguang,ready:true,study,setHallSpread,setGroupSpread,setDoors,selectPart,setExplosion,view,reset,snapshot,restore,refresh,frameParts,gizmo,proxy,selectById:id=>selectPart(K.parts[id]),setOffset:(id,xyz)=>{K.parts[id].offset.fromArray(xyz);refresh();},audit:()=>K.audit()};
if(location.hash==='#south')view('south');else if(location.hash==='#north')view('north');else if(location.hash==='#hall-spread'){setHallSpread(65);}else if(location.hash==='#plaque')view('plaque');else if(location.hash.startsWith('#study-')){const key=location.hash.slice(7);if(Object.hasOwn(foguangStudyModes(),key))study.enter(key,{lift:50});}
let frames=0,last=performance.now();function tick(now){requestAnimationFrame(tick);controls.update();if(anim){const t=Math.min(1,(now-anim.start)/3500),ease=t*t*(3-2*t);setExplosion((anim.from+(anim.to-anim.from)*ease)*100);if(t===1){anim=null;$('#animate-explode').textContent='▷';}}if(dirty){renderer.render(scene,camera);dirty=false;frames++;}if(now-last>2000){window.foguang.metrics={render:renderer.info.render,memory:renderer.info.memory,renderedFrames:frames,intervalMs:now-last};frames=0;last=now;}}requestAnimationFrame(tick);
})();
