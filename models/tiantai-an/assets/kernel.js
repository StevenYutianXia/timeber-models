/* Shared, deterministic part registry. Instancing never discards semantic identity. */
(function(){
  const cache=new Map();
  const V=a=>new THREE.Vector3(...a);
  function box(w,h,d,b=.02){
    const k=['box',w,h,d,b].join(':');if(cache.has(k))return cache.get(k);
    b=Math.min(b,w*.16,h*.16,d*.16);
    const s=new THREE.Shape();s.moveTo(-w/2+b,-h/2+b);s.lineTo(w/2-b,-h/2+b);s.lineTo(w/2-b,h/2-b);s.lineTo(-w/2+b,h/2-b);s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,steps:1,bevelEnabled:b>0,bevelSegments:1,bevelSize:b,bevelThickness:b,curveSegments:1});g.translate(0,0,-d/2+b);g.userData.topology='closed beveled solid';cache.set(k,g);return g;
  }
  function cylinder(rt,rb,h,n=16){const k=['cyl',rt,rb,h,n].join(':');if(!cache.has(k))cache.set(k,new THREE.CylinderGeometry(rt,rb,h,n,1,false));return cache.get(k);}
  function extrude(profile,depth,bevel=.01){
    const k=JSON.stringify(['profile',profile,depth,bevel]);if(cache.has(k))return cache.get(k);
    const s=new THREE.Shape(profile.map(p=>new THREE.Vector2(p[0],p[1])));s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.005,depth-2*bevel),steps:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,curveSegments:4});g.translate(0,0,-depth/2+bevel);cache.set(k,g);return g;
  }
  // Lathe pole quads collapse to triangles: drop only mathematical zero-area faces.
  function revolve(profile,n=32){const key='lathe:'+n+':'+JSON.stringify(profile);if(cache.has(key))return cache.get(key);const g=new THREE.LatheGeometry(profile,n),a=g.attributes.position,index=g.index.array,out=[];let dropped=0;for(let i=0;i<index.length;i+=3){const u=new THREE.Vector3().fromBufferAttribute(a,index[i]),v=new THREE.Vector3().fromBufferAttribute(a,index[i+1]).sub(u),w=new THREE.Vector3().fromBufferAttribute(a,index[i+2]).sub(u);if(v.cross(w).lengthSq()<1e-24){dropped++;continue;}out.push(index[i],index[i+1],index[i+2]);}g.setIndex(out);g.userData.removedPoleDegenerates=dropped;cache.set(key,g);return g;}
  // 2025 photo-based material roles: brick skirting is not pale platform stone.
  function materialRole(s){if(s.category==='walls'&&s.material==='stone')return 'grayBrick';if(s.category==='roof'&&s.material==='stone')return 'ridgeStone';return s.material||'wood';}
  window.createPagodaRegistry=function(){
    const parts=[],counts={},ids=new Set();
    function part(s){
      if(!s.geometry)throw Error('Missing geometry: '+s.name);
      const position=V(s.position||[0,0,0]),quaternion=new THREE.Quaternion().setFromEuler(new THREE.Euler(...(s.rotation||[0,0,0]))),scale=V(s.scale||[1,1,1]);
      const p={id:parts.length,name:s.name||'构件 '+parts.length,category:s.category||'beams',level:s.level||0,geometry:s.geometry,material:materialRole(s),description:s.description||'按照同一层的结构基准布置，可独立拆出观察。',position,quaternion,scale,offset:new THREE.Vector3(),rotationOffset:new THREE.Quaternion(),hidden:false};
      p.geometry.computeBoundingBox();p.semanticId=s.semanticId||'tiantaian.'+p.category+'.'+String(p.id).padStart(5,'0');p.evidenceIds=s.evidenceIds||['E-PLAN'];p.interpretation=s.interpretation||'照片参照的参数化推定';parts.push(p);counts[p.category]=(counts[p.category]||0)+1;return p;
    }
    function beam(name,category,level,a,b,w,d,material='wood',description){const av=V(a),bv=V(b),len=av.distanceTo(bv);const p=part({name,category,level,geometry:box(w,Math.round(len*1e5)/1e5,d,.018),material,position:av.add(bv).multiplyScalar(.5).toArray(),description});const axis=V(b).sub(V(a)).normalize(),up=new THREE.Vector3(0,1,0);if(Math.abs(axis.dot(up))>.999)up.set(0,0,1);const normal=up.addScaledVector(axis,-up.dot(axis)).normalize(),right=new THREE.Vector3().crossVectors(axis,normal).normalize();p.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,axis,normal));return p;}
    return {parts,counts,part,box,cylinder,extrude,beam,revolve,cache};
  };
})();
/* Image-derived vertical calibration, applied to real geometry before export/render.
   Preserves each member orientation: R^-1 Sy R transforms local vertices, including
   inclined members. This is an affine interpretation, not a surveyed dimension. */
window.calibrateTiantaiAssembly=function(R,P){
 if(P.calibrationApplied)return;const T=THREE,s=P.heightScale||1,cache=new Map(),S=new T.Matrix4().makeScale(1,s,1),bounds=new T.Box3();
 for(const p of R.parts){const key=p.geometry.uuid+':'+p.quaternion.toArray().map(v=>v.toFixed(8)).join(',')+':'+p.scale.toArray().join(',');
  if(!cache.has(key)){const rot=new T.Matrix4().makeRotationFromQuaternion(p.quaternion),local=rot.clone().invert().multiply(S).multiply(rot).multiply(new T.Matrix4().makeScale(...p.scale.toArray()));const g=p.geometry.clone().applyMatrix4(local);g.computeBoundingBox();g.computeBoundingSphere();cache.set(key,g);}
  p.geometry=cache.get(key);p.position.y*=s;p.scale.set(1,1,1);if(p.interiorAssembly?.anchor)p.interiorAssembly.anchor=[...p.interiorAssembly.anchor.slice(0,1),p.interiorAssembly.anchor[1]*s,p.interiorAssembly.anchor[2]];if(p.roofAssembly?.anchor)p.roofAssembly.anchor[1]*=s;
  bounds.union(p.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().compose(p.position,p.quaternion,p.scale)));
 }
 for(const c of P.interfaceContracts)if((c.axis||'y')==='y')c.expectedGap=(c.expectedGap||0)*s;
 for(const v of Object.values(P.cameraViews||{}))for(const xyz of v)xyz[1]*=s;
 P.height=bounds.max.y;P.modelBounds={min:bounds.min.toArray(),max:bounds.max.toArray()};
 P.calibrationApplied={verticalFactor:s,finalPlatformTop:P.baseY*s,rawHeight:P.height/s,finalHeight:P.height,method:'global world-Y geometry calibration using 2026 frontal wall/eave-prop proportions; approximate affine fit, no camera calibration or measured elevation',reference:'E-2026',photoChecks:{facadeWidthPx:1000,facadeHeightPx:330,eavePropHeightPx:420,supportedVerticalFactorRange:[.78,.81]}};
};
