/* Named closed parts retained; instancing is only a display optimization. */
(function(){
const cache=new Map();
function cached(k,f){if(!cache.has(k)){const g=f();g.computeBoundingBox();g.computeBoundingSphere();g.userData.key=k;cache.set(k,g);}return cache.get(k);}
function profile(points,depth,bevel=.005){return cached('p'+JSON.stringify([points,depth,bevel]),()=>{const s=new THREE.Shape(points.map(p=>new THREE.Vector2(...p)));const b=Math.min(bevel,depth*.18);const g=new THREE.ExtrudeGeometry(s,{depth:depth-2*b,bevelEnabled:b>0,bevelSegments:1,steps:1,bevelSize:b,bevelThickness:b,curveSegments:8});g.translate(0,0,-depth/2+b);return g;});}
function box(w,h,d,b=.01){return cached('b'+[w,h,d,b].join(','),()=>{b=Math.max(0,Math.min(b,w/8,h/8,d/8));if(!b)return new THREE.BoxGeometry(w,h,d);const s=new THREE.Shape();s.moveTo(-w/2+b,-h/2+b);s.lineTo(w/2-b,-h/2+b);s.lineTo(w/2-b,h/2-b);s.lineTo(-w/2+b,h/2-b);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,steps:1,bevelEnabled:true,bevelSegments:1,bevelThickness:b,bevelSize:b,curveSegments:1});g.translate(0,0,-d/2+b);return g;});}
function cylinder(rt,rb,h,n=20){return cached('c'+[rt,rb,h,n].join(','),()=>new THREE.CylinderGeometry(rt,rb,h,n,1,false));}
window.createModelAPI=function(){
 const parts=[],ids=new Map();
 const api={parts,cache,box,cylinder,profile,add(g,m,pos,o={}){
  if(!g?.isBufferGeometry)throw Error('Invalid geometry '+o.name);
  if(!NANCHAN_PLAN.layers.some(l=>l.id===o.layer))throw Error('Unknown layer '+o.layer);
  const num=(ids.get(o.layer)||0)+1;ids.set(o.layer,num);
  const p={id:o.layer+'-'+String(num).padStart(5,'0'),name:o.name||'构件',layer:o.layer,assembly:o.assembly||o.layer,description:o.description||'独立可移动构件。',evidence:o.evidence||'解释性细部',geometry:g,material:m,home:new THREE.Vector3(...pos),quaternion:o.quaternion?new THREE.Quaternion(...o.quaternion):new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rotation||[0,0,0]))),scale:new THREE.Vector3(...(o.scale||[1,1,1])),offset:new THREE.Vector3(),rotationOffset:new THREE.Quaternion(),explode:o.explode?new THREE.Vector3(...o.explode):null,hidden:false};
  if(!p.home.toArray().every(Number.isFinite))throw Error('Invalid position '+p.name);
  parts.push(p);return p;
 },beam(a,b,w,d,mat,o){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av),len=delta.length();return api.add(box(w,len,d,.008),mat,av.add(bv).multiplyScalar(.5).toArray(),{...o,quaternion:new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()).toArray()});},roundBeam(a,b,r,mat,o){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av),len=delta.length();return api.add(cylinder(r,r,len,16),mat,av.add(bv).multiplyScalar(.5).toArray(),{...o,quaternion:new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()).toArray()});}};
 return api;
};
})();
