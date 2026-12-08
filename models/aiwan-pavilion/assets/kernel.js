/* Shared, deterministic part registry. Instancing never discards semantic identity. */
(function(){
  const cache=new Map(), centeredGeometry=new WeakMap();
  const V=a=>new THREE.Vector3(...a);
  function box(w,h,d,b=.02){
    const k=['box',w,h,d,b].join(':');if(cache.has(k))return cache.get(k);
    b=Math.min(b,w*.16,h*.16,d*.16);
    const s=new THREE.Shape();s.moveTo(-w/2+b,-h/2+b);s.lineTo(w/2-b,-h/2+b);s.lineTo(w/2-b,h/2-b);s.lineTo(-w/2+b,h/2-b);s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,steps:1,bevelEnabled:b>0,bevelSegments:1,bevelSize:b,bevelThickness:b,curveSegments:1});g.translate(0,0,-d/2+b);
    const uv=g.attributes.uv,pos=g.attributes.position,norm=g.attributes.normal;for(let i=0;i<pos.count;i++){const nx=Math.abs(norm.getX(i)),ny=Math.abs(norm.getY(i)),nz=Math.abs(norm.getZ(i));if(nz>=nx&&nz>=ny)uv.setXY(i,pos.getX(i)/w+.5,pos.getY(i)/h+.5);else if(ny>=nx)uv.setXY(i,pos.getX(i)/w+.5,pos.getZ(i)/d+.5);else uv.setXY(i,pos.getZ(i)/d+.5,pos.getY(i)/h+.5);}uv.needsUpdate=true;
    g.userData.topology='closed beveled solid';cache.set(k,g);return g;
  }
  function cylinder(rt,rb,h,n=16){const k=['cyl',rt,rb,h,n].join(':');if(!cache.has(k))cache.set(k,new THREE.CylinderGeometry(rt,rb,h,n,1,false));return cache.get(k);}
  function extrude(profile,depth,bevel=.01){
    const k=JSON.stringify(['profile',profile,depth,bevel]);if(cache.has(k))return cache.get(k);
    const s=new THREE.Shape(profile.map(p=>new THREE.Vector2(p[0],p[1])));s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.005,depth-2*bevel),steps:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,curveSegments:4});g.translate(0,0,-depth/2+bevel);cache.set(k,g);return g;
  }
  window.createPagodaRegistry=function(){
    const parts=[],counts={},ids=new Set();
    function part(s){
      if(!s.geometry)throw Error('Missing geometry: '+s.name);
      const sid=s.semanticId||(s.name+'.'+parts.length);if(ids.has(sid))throw Error('Duplicate identity '+sid);ids.add(sid);
      const position=V(s.position||[0,0,0]),quaternion=new THREE.Quaternion().setFromEuler(new THREE.Euler(...(s.rotation||[0,0,0]))),scale=V(s.scale||[1,1,1]);
      let cg=centeredGeometry.get(s.geometry);if(!cg){s.geometry.computeBoundingBox();const center=s.geometry.boundingBox.getCenter(new THREE.Vector3()),geometry=s.geometry.clone();geometry.translate(-center.x,-center.y,-center.z);geometry.computeBoundingBox();cg={geometry,center};centeredGeometry.set(s.geometry,cg);}position.add(cg.center.clone().multiply(scale).applyQuaternion(quaternion));
      const p={id:parts.length,name:s.name||'构件 '+parts.length,category:s.category||'beams',level:s.level||0,geometry:cg.geometry,material:s.material||'wood',description:s.description||'按照同一层的结构基准布置，可独立拆出观察。',position,quaternion,scale,offset:new THREE.Vector3(),rotationOffset:new THREE.Quaternion(),hidden:false};
      Object.assign(p,{semanticId:sid,system:s.system||p.category,module:s.module||'structure',layer:s.layer||p.category,evidenceIds:s.evidenceIds||['assumption-proportion'],supportedBy:s.supportedBy||[],roofAssembly:s.roofAssembly});
      p.geometry.computeBoundingBox();parts.push(p);counts[p.category]=(counts[p.category]||0)+1;return p;
    }
    function beam(name,category,level,a,b,w,d,material='wood',description){const av=V(a),bv=V(b),len=av.distanceTo(bv);const p=part({name,category,level,geometry:box(w,Math.round(len*1e5)/1e5,d,.018),material,position:av.add(bv).multiplyScalar(.5).toArray(),description});p.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),V(b).sub(V(a)).normalize());return p;}
    function mesh(vertices,faces,label='closed mesh'){
      let vol=0;const idx=[];
      for(const f of faces)for(let j=1;j<f.length-1;j++)idx.push(f[0],f[j],f[j+1]);
      for(let i=0;i<idx.length;i+=3){const a=V(vertices[idx[i]]),b=V(vertices[idx[i+1]]),c=V(vertices[idx[i+2]]);vol+=a.dot(b.cross(c))/6;}
      if(vol<0)for(let i=0;i<idx.length;i+=3){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices.flat(),3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox();const size=g.boundingBox.getSize(new THREE.Vector3()),axes=[['x',0],['y',1],['z',2]].sort((a,b)=>size[b[0]]-size[a[0]]);g.setAttribute('uv',new THREE.Float32BufferAttribute(vertices.flatMap(v=>[v[axes[0][1]],v[axes[1][1]]]),2));g.userData.label=label;return g;
    }
    function tube(points,radius=.035,segments=8){const key=JSON.stringify(['tube',points,radius,segments]);if(cache.has(key))return cache.get(key);const verts=[],faces=[];for(let i=0;i<points.length;i++){const p=V(points[i]),prev=V(points[Math.max(0,i-1)]),next=V(points[Math.min(points.length-1,i+1)]),t=next.sub(prev).normalize(),a=new THREE.Vector3(0,0,1);if(Math.abs(t.dot(a))>.95)a.set(0,1,0);const u=a.cross(t).normalize(),v=t.clone().cross(u);for(let k=0;k<segments;k++)verts.push(p.clone().addScaledVector(u,radius*Math.cos(k*2*Math.PI/segments)).addScaledVector(v,radius*Math.sin(k*2*Math.PI/segments)).toArray());}
      for(let i=0;i<points.length-1;i++)for(let k=0;k<segments;k++)faces.push([i*segments+k,i*segments+(k+1)%segments,(i+1)*segments+(k+1)%segments,(i+1)*segments+k]);faces.push(Array.from({length:segments},(_,i)=>segments-1-i));faces.push(Array.from({length:segments},(_,i)=>(points.length-1)*segments+i));const g=mesh(verts,faces,'capped relief sweep').toNonIndexed();g.computeVertexNormals();cache.set(key,g);return g;}
    return {parts,counts,part,box,cylinder,extrude,beam,mesh,tube,cache};
  };
})();
