/* Component-preserving, instanced architecture compiler. */
(function(){
'use strict';
const T=THREE;
function texture(kind){
 const c=document.createElement('canvas');c.width=c.height=512;const cx=c.getContext('2d');const d=cx.createImageData(512,512);
 let seed=857;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  let v;
  if(kind==='wood'){let w=x+1.4*Math.sin(y*.016+x*.012);v=170+5*Math.sin(w*.85)+3*Math.sin(w*2.4)+12*rand()+18*Math.sin(x*.021+y*.008)*Math.sin(y*.013+x*.009);}
  else v=198+rand()*24+5*Math.sin(x*.08)*Math.cos(y*.09);
  const i=(y*512+x)*4;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255;
 }cx.putImageData(d,0,0);
 if(kind==='wood'){cx.globalAlpha=.18;cx.strokeStyle='#25211d';for(let i=0;i<230;i++){let x=rand()*512,y=rand()*512;cx.beginPath();cx.moveTo(x,y);cx.bezierCurveTo(x+3,y+20,x-1,y+90,x+.5,y+180);cx.stroke();}}
 const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8;tex.encoding=T.sRGBEncoding;return tex;
}
function createMaterials(){
 const wood=texture('wood'),grain=texture('stone');const make=(name,color,roughness,map,metalness=0)=>{let m=new T.MeshStandardMaterial({color,roughness,metalness,map,bumpMap:map,bumpScale:map===wood?.007:.006});m.name=name;return m;};
 return {wallRed:make('山墙 · 褪朱红灰浆',0x9c5c48,.99,grain),columnWood:make('柱身 · 残漆灰褐旧木',0x56483b,.97,wood),timber:make('旧木 · 沿材纹理',0x62594a,.94,wood),timberLight:make('风化灰褐木',0x786b55,.95,wood),timberDark:make('深色木构',0x40392f,.96,wood),redwood:make('褪色朱漆',0x965b44,.96,wood),stone:make('砂岩台基',0xaca796,.99,grain),plaster:make('旧灰墙',0xc9c2ad,.99,grain),tile:make('灰陶瓦',0x454442,.97,grain),tileDark:make('灰陶阴面',0x343331,.98,grain),glaze:make('琉璃脊饰',0x4a6049,.67,grain),metal:make('铁制门环',0x514536,.58,null,.7),gold:make('旧金字',0xbe9856,.5,null,.4)};
}
// All distances are display offsets in metres. Use the material's actual world
// centre since e.g. the carved clothes share a sculptor's origin with the body.
function prepareHallSpread(parts){
 const assemblies=new Map(),samePlace=new Map();
 for(const p of parts){
  const c=p.geometry.boundingBox.getCenter(new T.Vector3()).multiply(p.scale).applyQuaternion(p.quaternion).add(p.base);
  const key=p.layer+'/'+p.assembly;
  if(!assemblies.has(key))assemblies.set(key,{pieces:[],extent:new T.Box3()});
  const group=assemblies.get(key);group.pieces.push([p,c]);group.extent.expandByPoint(c);
 }
 const wallDepth={'门带':-.30,'门钉':.34,'环座垫片':.26,'环座销':.40,'门环系环':.54,'门环':.68,
                  '匾额题字':.62,'雕框':.31,'挂架':-.28,'挂梁':-.52};
 const garmentDepth={'袈裟':.28,'衣褶':.38,'袈裟领襟':.44,'衣领':.35,'披帛':.34,'璎珞':.36,'鞍毯':.25};
 const center=new T.Vector3();
 for(const {pieces,extent} of assemblies.values()){
  extent.getCenter(center);
  for(const [p,c] of pieces){
   // All layers share one expanding plan so that bays, slopes and axes stay legible.
   // Only centres move; e.g. adjacent half-metre roof tiles themselves stay half a metre.
   const delta=new T.Vector3(.90*c.x,0,.90*c.z);
   const h=c.y-center.y,roof=p.meta.roof;
   if(roof){
    if(roof.side===0)delta.z+=.95;
    if(roof.side===1)delta.z-=.95;
    if(roof.side===2)delta.x+=.95;
    if(roof.side===3)delta.x-=.95;
    if(p.type==='正脊叠瓦'||p.type==='垂脊叠瓦'){
     const course=Number(p.name.match(/叠瓦 (\d+)\//)[1]);
     // Stagger the ridge courses across, not along, their own ridge line.
     if(p.type==='正脊叠瓦')delta.z+=(course-10)*.24;
     else{
      const sideStep=(course-5)*.24,plan=FOGUANG_PLAN;
      const dx=plan.roofHalfWidth-plan.ridgeHalf,dz=plan.roofHalfDepth,len=Math.hypot(dx,dz);
      delta.x+=sideStep*Math.sign(c.x)*dz/len;
      delta.z-=sideStep*Math.sign(c.z)*dx/len;
     }
    }else if(roof.side===-1)delta.z+=h*.30;
   }else if(p.layer==='brackets'||p.layer==='frame'){
    // Stacked dou and timbers at the same plan location open sideways by height.
    delta.x+=h*.54;
   }else if(p.layer==='interior'){
    delta.z+=h*.18+(p.type.startsWith('背光')?-.62:garmentDepth[p.type]||0);
   }else if(p.layer==='walls'){
    // Move fittings relative to the face of the corresponding panel.
    const normalOffset=h*.18+(wallDepth[p.type]||0);
    if(p.assembly.includes('山墙'))delta.x+=normalOffset*Math.sign(center.x);
    else delta.z+=normalOffset*(Math.sign(center.z)||1);
   }else{
    delta.z+=h*.23;
   }
   p.hallDelta=delta;
   const key=[p.layer,Math.round((c.x+delta.x)*1000),Math.round((c.z+delta.z)*1000)].join('/');
   if(!samePlace.has(key))samePlace.set(key,[]);
   samePlace.get(key).push([p,c.y]);
  }
 }
 // For coincident footprints left after the construction-specific offsets,
 // leave a small, symmetric crosswise separation, in physical height order.
 for(const group of samePlace.values()){
  if(group.length<2)continue;
  group.sort((a,b)=>a[1]-b[1]||a[0].id-b[0].id);
  group.forEach(([p],i)=>{p.hallDelta.x+=(i-(group.length-1)/2)*.14;});
 }
}
class Kernel{
 constructor(){this.parts=[];this.studyOffsets=new Map();this.groupOffsets=new Map();this.partKeys=new Map();this.cache=new Map();this.materials=createMaterials();this.notes=[];this.batches=[];this.layers=new Map();this.root=new T.Group();this.root.name='佛光寺东大殿 · 独立构件';this.explosion=0;this.hallSpread=0;this.hidden=new Set();this.solo=null;this.section=false;this.sectionAxis='x';this.selected=null;this.colorMode='material';this.manifest={unit:'metre',axes:'Y up; Z west; X south',seed:857,joinPolicy:'Declared timber seat / mortise penetrations; parametric representative joinery.'};}
 geometry(key,builder){if(!this.cache.has(key)){const g=builder();if(key==='column-entasis'){const p=g.attributes.position,ix=g.index?Array.from(g.index.array):Array.from({length:p.count},(_,i)=>i),clean=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();for(let i=0;i<ix.length;i+=3){a.fromBufferAttribute(p,ix[i]);b.fromBufferAttribute(p,ix[i+1]);c.fromBufferAttribute(p,ix[i+2]);if(b.sub(a).cross(c.sub(a)).lengthSq()>1e-16)clean.push(ix[i],ix[i+1],ix[i+2]);}g.setIndex(clean);}g.computeBoundingBox();if(!g.attributes.uv){const p=g.attributes.position,uv=[];for(let i=0;i<p.count;i++)uv.push(p.getX(i),p.getZ(i)+p.getY(i));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));}g.computeBoundingSphere();g.userData={...g.userData,key};this.cache.set(key,g);}return this.cache.get(key);}
 profile(points,depth,bevel=.015){const key='profile:'+JSON.stringify([points,depth,bevel]);return this.geometry(key,()=>{const s=new T.Shape();points.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));s.closePath();const b=Math.min(bevel,depth*.15);const g=new T.ExtrudeGeometry(s,{depth:depth-2*b,steps:1,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:1,curveSegments:8});g.translate(0,0,-depth/2+b);return g;});}
 box(w,h,d,b=.015){return this.geometry('box:'+JSON.stringify([w,h,d,b]),()=>{const bb=Math.min(b,w/8,h/8,d/8);const s=new T.Shape();s.moveTo(-w/2+bb,-h/2+bb);s.lineTo(w/2-bb,-h/2+bb);s.lineTo(w/2-bb,h/2-bb);s.lineTo(-w/2+bb,h/2-bb);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:d-2*bb,bevelEnabled:bb>0,bevelThickness:bb,bevelSize:bb,bevelSegments:1,steps:1});g.translate(0,0,-d/2+bb);return g;});}
 cylinder(rt,rb,h,n=24){return this.geometry(['cylinder',rt,rb,h,n].join(':'),()=>new T.CylinderGeometry(rt,rb,h,n,1,false));}
 add(g,mat,pos=[0,0,0],rot=[0,0,0],scale=[1,1,1],meta={}){
  pos=pos||[0,0,0];rot=rot||[0,0,0];scale=scale||[1,1,1];
  if(!g?.isBufferGeometry)throw Error('Invalid geometry '+meta.name);if(!this.materials[mat])throw Error('Unknown material '+mat);if(!FOGUANG_PLAN.layers.find(x=>x.id===meta.layer))throw Error('Unknown layer '+meta.layer);
  const q=rot?.isQuaternion?rot.clone():new T.Quaternion().setFromEuler(new T.Euler(...rot));const p={id:this.parts.length,name:meta.name||meta.type||'构件',type:meta.type||meta.name||'构件',layer:meta.layer,assembly:meta.assembly||meta.type||meta.layer,description:meta.description||'',evidence:meta.evidence||'参照测绘形制；构件细部参数化近似',support:meta.support||'',geometry:g,material:mat,base:new T.Vector3(...pos),quaternion:q,scale:new T.Vector3(...scale),offset:new T.Vector3(),rotation:new T.Quaternion(),explode:new T.Vector3(...(meta.explode||[0,0,0])),visible:true,baseColor:new T.Color(),meta};
  const key=[p.layer,p.assembly,p.name].join('/');
  let stableKey=key;
  if(this.partKeys.has(stableKey))stableKey=key+'@'+p.base.toArray().map(n=>n.toFixed(4)).join(',');
  if(this.partKeys.has(stableKey))stableKey+='~'+p.id;
  p.key=stableKey;this.partKeys.set(stableKey,p);
  const n=Math.sin(p.id*12.9898+857)*43758.5453;let shade=.94+(n-Math.floor(n))*.1;p.baseColor.setRGB(shade,shade,shade);this.parts.push(p);return p;
 }
 beam(a,b,w,d,mat,meta){const av=new T.Vector3(...a),bv=new T.Vector3(...b),dir=bv.clone().sub(av);const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize());return this.add(this.box(w,1,d,.012),mat,av.add(bv).multiplyScalar(.5).toArray(),q,[1,dir.length(),1],meta);}
 compile(){
  prepareHallSpread(this.parts);
  const groups=new Map();for(const p of this.parts){const key=p.geometry.uuid+':'+p.material+':'+p.layer;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p);}
  for(const ps of groups.values()){const mat=this.materials[ps[0].material].clone();mat.userData.source=this.materials[ps[0].material];const mesh=new T.InstancedMesh(ps[0].geometry,mat,ps.length);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.name=ps[0].layer+':'+ps[0].type;mesh.userData.parts=ps;this.root.add(mesh);this.batches.push(mesh);ps.forEach((p,i)=>{p.batch=mesh;p.index=i;mesh.setColorAt(i,p.baseColor);});}
  this.update();this.stats={parts:this.parts.length,batches:this.batches.length,geometries:this.cache.size,triangles:this.parts.reduce((n,p)=>n+(p.geometry.index?p.geometry.index.count:p.geometry.attributes.position.count)/3,0),byLayer:Object.fromEntries(FOGUANG_PLAN.layers.map(l=>[l.id,this.parts.filter(p=>p.layer===l.id).length]))};return this.root;
 }
 position(p){const l=FOGUANG_PLAN.layers.find(l=>l.id===p.layer);let pos=p.base.clone().add(p.offset).addScaledVector(p.explode,this.explosion);pos.y+=l.lift*this.explosion;
  if(p.layer==='walls'){pos.x+=Math.sign(p.base.x)*2.4*this.explosion;pos.z+=Math.sign(p.base.z)*3*this.explosion;}
  if(this.hallSpread)pos.addScaledVector(p.hallDelta,this.hallSpread);
  if(p.doorOffset)pos.add(p.doorOffset);
  const study=this.studyOffsets.get(p.id),group=this.groupOffsets.get(p.id);
  if(study)pos.add(study);if(group)pos.add(group);
  return pos;
 }
 isVisible(p){return !this.hidden.has(p.layer)&&p.visible&&(!this.solo||this.solo(p));}
 orientation(p){const q=p.quaternion.clone();if(p.doorRotation)q.multiply(p.doorRotation);return q.multiply(p.rotation);}
 updatePart(p){const m=new T.Matrix4();const q=this.orientation(p);m.compose(this.position(p),q,this.isVisible(p)?p.scale:new T.Vector3(0,0,0));p.batch.setMatrixAt(p.index,m);p.batch.instanceMatrix.needsUpdate=true;}
 update(){this.parts.forEach(p=>this.updatePart(p));for(const m of this.batches){m.visible=m.userData.parts.some(p=>this.isVisible(p));m.material.clippingPlanes=this.section?[new T.Plane(new T.Vector3(-1,0,0),0)]:[];m.material.clipShadows=true;}}
 colors(mode,selection=null){this.colorMode=mode;for(const p of this.parts){let c=p.baseColor.clone();if(mode==='layers')c=new T.Color(FOGUANG_PLAN.layers.find(l=>l.id===p.layer).color);if(p===selection)c.set('#eeae4d');p.batch.setColorAt(p.index,c);}for(const m of this.batches){m.instanceColor.needsUpdate=true;let src=m.material.userData.source;m.material.map=mode==='material'?src.map:null;m.material.bumpMap=mode==='material'?src.bumpMap:null;m.material.color.copy(mode==='material'?src.color:new T.Color(mode==='clay'?'#d0c2aa':'#ffffff'));m.material.wireframe=mode==='wire';m.material.needsUpdate=true;}}
 bounds(parts=this.parts){const b=new T.Box3(),m=new T.Matrix4();for(const p of parts){if(!this.isVisible(p))continue;m.compose(this.position(p),this.orientation(p),p.scale);b.union(p.geometry.boundingBox.clone().applyMatrix4(m));}return b;}
 reset(){this.studyOffsets.clear();this.groupOffsets.clear();this.explosion=0;this.hallSpread=0;this.hidden.clear();this.solo=null;this.section=false;for(const p of this.parts){p.offset.set(0,0,0);p.rotation.identity();p.doorOffset=null;p.doorRotation=null;p.visible=true;}this.update();}
 exportGroup(current=false){
  const root=new T.Group();root.name='佛光寺东大殿';root.userData={version:'3.2.0',units:'metres',axes:this.manifest.axes};
  const groups=new Map();
  function child(parent,key,name){if(!groups.has(key)){const g=new T.Group();g.name=name;parent.add(g);groups.set(key,g);}return groups.get(key);}
  for(const p of this.parts){
    if(current&&!this.isVisible(p))continue;
    const layerName=FOGUANG_PLAN.layers.find(layer=>layer.id===p.layer).name;
    const system=child(root,p.layer,layerName),moduleKey=p.layer+'/'+p.assembly;
    const module=child(system,moduleKey,p.assembly),family=child(module,moduleKey+'/'+p.type,p.type);
    const m=new T.Mesh(p.geometry,this.materials[p.material]);
    m.name=String(p.id).padStart(5,'0')+'_'+p.name;m.position.copy(current?this.position(p):p.base);
    m.quaternion.copy(current?this.orientation(p):p.quaternion);m.scale.copy(p.scale);
    m.userData={...p.meta,id:p.id,semanticKey:p.key,system:layerName,module:p.assembly,constructionType:p.type,type:p.type,layer:p.layer,assembly:p.assembly,evidence:p.evidence,support:p.support,...(p.meta.plaqueSource?{photographicSource:p.meta.plaqueSource}:{})};
    family.add(m);
  }
  return root;
 }
 audit(){let bad=[],geometries=[],seen=new Set();for(const p of this.parts){if(![...p.base.toArray(),...p.scale.toArray(),...p.quaternion.toArray()].every(Number.isFinite))bad.push(p.name);if(p.scale.toArray().some(x=>x<=0))bad.push('nonpositive scale '+p.name);if(seen.has(p.geometry.uuid))continue;seen.add(p.geometry.uuid);let g=p.geometry,ps=g.attributes.position,ns=g.attributes.normal,deg=0,invalid=0,edges=new Map(),v=[],weld=new Map();for(let i=0;i<ps.count;i++){let pt=[ps.getX(i),ps.getY(i),ps.getZ(i)];if(!pt.every(Number.isFinite))invalid++;let key=pt.map(x=>Math.round(x*1e5)).join(',');if(!weld.has(key))weld.set(key,weld.size);v.push(weld.get(key));}const ix=g.index?Array.from(g.index.array):Array.from({length:ps.count},(_,i)=>i);const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();let volume=0;for(let i=0;i<ix.length;i+=3){const ids=ix.slice(i,i+3);a.fromBufferAttribute(ps,ids[0]);b.fromBufferAttribute(ps,ids[1]);c.fromBufferAttribute(ps,ids[2]);volume+=a.dot(new T.Vector3().crossVectors(b,c))/6;if(new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a)).lengthSq()<1e-16)deg++;for(let j=0;j<3;j++){let aa=v[ids[j]],bb=v[ids[(j+1)%3]];if(aa===bb)continue;const key=aa<bb?aa+','+bb:bb+','+aa;edges.set(key,(edges.get(key)||0)+1);}}let open=0,nonmanifold=0;edges.forEach(n=>{if(n===1)open++;if(n>2)nonmanifold++;});geometries.push({key:g.userData.key||g.uuid,triangles:ix.length/3,degenerate:deg,invalid,openEdges:open,nonManifoldEdges:nonmanifold,signedVolume:volume});}
 return {stats:this.stats,transformsInvalid:bad,geometryTypes:geometries,duplicatePlacements:this.duplicates(),notes:this.notes,limits:['榫卯截面为解释性近似，不作为修缮或结构计算依据。','屋面板瓦与筒瓦存在设计的搭接；木构承插存在设计交叠。','未模拟材质老化、重力或真实拆卸工序。']};}
 duplicates(){const seen=new Map(),dupes=[];for(const p of this.parts){const key=[p.geometry.uuid,...p.base.toArray().map(x=>x.toFixed(4)),...p.quaternion.toArray().map(x=>x.toFixed(4)),...p.scale.toArray().map(x=>x.toFixed(4))].join('/');if(seen.has(key))dupes.push([seen.get(key),p.name]);seen.set(key,p.name);}return dupes;}
}
window.FoguangKernel=Kernel;
})();
