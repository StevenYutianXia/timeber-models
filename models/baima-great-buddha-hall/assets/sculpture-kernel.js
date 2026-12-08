/* Closed, authored sculptural surfaces. Y up, face +Z, metres.
 * Lofted sections and displacement fields define silhouette and features;
 * points at either end are welded poles, never degenerate sphere triangles.
 */
(function(){'use strict';
const T=THREE,cache=new Map(),TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const gauss=(x,c,s)=>Math.exp(-.5*((x-c)/s)**2);
function mesh(vertices,faces){
 const triangles=[];for(const f of faces)for(let i=1;i<f.length-1;i++)triangles.push(f[0],f[i],f[i+1]);
 let volume=0;for(let i=0;i<triangles.length;i+=3){const a=vertices[triangles[i]],b=vertices[triangles[i+1]],c=vertices[triangles[i+2]];volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;}
 if(volume<0)for(let i=0;i<triangles.length;i+=3)[triangles[i+1],triangles[i+2]]=[triangles[i+2],triangles[i+1]];
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));g.setIndex(triangles);g.computeVertexNormals();g.computeBoundingBox();
 const b=g.boundingBox,dy=Math.max(.0001,b.max.y-b.min.y);g.setAttribute('uv',new T.Float32BufferAttribute(vertices.flatMap(p=>[(Math.atan2(p[0],p[2])/TAU+1)%1,(p[1]-b.min.y)/dy]),2));g.userData.topology='single closed sculpted solid';return g;
}
function connect(rings,verts,capEnds=true){
 const f=[];for(let j=0;j<rings.length-1;j++){const a=rings[j],b=rings[j+1];if(a.length===1){for(let k=0;k<b.length;k++)f.push([a[0],b[(k+1)%b.length],b[k]]);}else if(b.length===1){for(let k=0;k<a.length;k++)f.push([a[k],a[(k+1)%a.length],b[0]]);}else for(let k=0;k<a.length;k++)f.push([a[k],a[(k+1)%a.length],b[(k+1)%a.length],b[k]]);}
 if(capEnds&&rings[0].length>1){const ids=rings[0],c=ids.reduce((a,i)=>a.map((v,k)=>v+verts[i][k]/ids.length),[0,0,0]),ci=verts.push(c)-1;for(let k=0;k<ids.length;k++)f.push([ci,ids[(k+1)%ids.length],ids[k]]);}
 if(capEnds&&rings[rings.length-1].length>1){const ids=rings[rings.length-1],c=ids.reduce((a,i)=>a.map((v,k)=>v+verts[i][k]/ids.length),[0,0,0]),ci=verts.push(c)-1;for(let k=0;k<ids.length;k++)f.push([ci,ids[k],ids[(k+1)%ids.length]]);}
 return mesh(verts,f);
}
function hermite(a,b,c,d,t){const m0=(c-a)*.5,m1=(d-b)*.5;return (2*t*t*t-3*t*t+1)*b+(t*t*t-2*t*t+t)*m0+(-2*t*t*t+3*t*t)*c+(t*t*t-t*t)*m1;}
function sample(sections,t){const i=Math.min(sections.length-2,Math.floor(t)),f=t-i,out={};for(const key of ['y','rx','rz','cx','cz']){const a=sections[Math.max(0,i-1)][key]||0,b=sections[i][key]||0,c=sections[i+1][key]||0,d=sections[Math.min(sections.length-1,i+2)][key]||0;out[key]=key==='y'?b+(c-b)*f:hermite(a,b,c,d,f);}out.rx=Math.max(0,out.rx);out.rz=Math.max(0,out.rz);return out;}
function loft(sections,opts={}){
 const key=JSON.stringify(['loft',sections,opts]);if(cache.has(key))return cache.get(key);
 const n=opts.segments||40,steps=opts.steps||4,total=(sections.length-1)*steps,verts=[],rings=[];
 for(let j=0;j<=total;j++){const s=sample(sections,j/steps),ring=[];if(s.rx<1e-6||s.rz<1e-6){ring.push(verts.push([s.cx,s.y,s.cz])-1);}else for(let k=0;k<n;k++){const a=k*TAU/n,folds=opts.folds;let mod=1;
  if(folds){const count=folds.count||12,amp=folds.amplitude||0;const wave=Math.cos(count*a+(folds.phase||0)+.38*Math.sin(j/total*Math.PI));mod+=amp*(.65+.35*Math.sin(j/total*Math.PI))*wave;}
  ring.push(verts.push([s.cx+s.rx*Math.sin(a)*mod,s.y,s.cz+s.rz*Math.cos(a)*mod])-1);
 }rings.push(ring);}
 const g=connect(rings,verts);cache.set(key,g);return g;
}
function sweep(points,radii=.02,opts={}){
 const key=JSON.stringify(['sweep',points,radii,opts]);if(cache.has(key))return cache.get(key);
 const pp=points.map(p=>new T.Vector3(...p)),duplicate=pp[0].distanceTo(pp[pp.length-1])<1e-7,closed=!!opts.closed||duplicate;if(duplicate)pp.pop();const curve=new T.CatmullRomCurve3(pp,closed,'centripetal'),steps=opts.steps||Math.max(12,pp.length*6),n=opts.segments||12,verts=[],rings=[];
 const radiusAt=t=>{if(typeof radii==='number')return [radii,radii];const i=Math.min(radii.length-2,Math.floor(t*(radii.length-1))),a=radii[i],b=radii[i+1],f=t*(radii.length-1)-i;const aa=Array.isArray(a)?a:[a,a],bb=Array.isArray(b)?b:[b,b];return aa.map((v,k)=>v+(bb[k]-v)*f);};
 // Thick curved limbs require a radius smaller than their bend radius.
 // A regular tube cannot remain injective when its inside rings overtake one
 // another. Limit the actual geometry before generating normals, then gently
 // propagate the tighter section into its neighbours to avoid an abrupt pinch.
 const ringCount=closed?steps:steps+1,samples=Array.from({length:ringCount},(_,j)=>curve.getPoint(j/steps)),limits=samples.map((p,j)=>Math.max(...radiusAt(j/steps))),original=limits.slice(),arc=[0];
 for(let j=1;j<ringCount;j++)arc.push(arc[j-1]+samples[j].distanceTo(samples[j-1]));
 if(opts.safeRadius){
  for(let j=1;j<ringCount-1;j++){const a=samples[j-1],b=samples[j],c=samples[j+1],ab=b.clone().sub(a),bc=c.clone().sub(b),twiceArea=ab.clone().cross(bc).length(),denom=2*twiceArea;
   if(denom>1e-12)limits[j]=Math.min(limits[j],.62*ab.length()*bc.length()*a.distanceTo(c)/denom);
  }
  for(let i=0;i<ringCount;i++)for(let j=i+3;j<ringCount;j++){const distance=samples[i].distanceTo(samples[j]),along=arc[j]-arc[i],radius=original[i]+original[j];if(along>distance*1.35&&distance<radius*1.12){limits[i]=Math.min(limits[i],distance*.44);limits[j]=Math.min(limits[j],distance*.44);}}
  for(let pass=0;pass<3;pass++){for(let j=1;j<ringCount;j++)limits[j]=Math.min(limits[j],limits[j-1]+samples[j].distanceTo(samples[j-1])*.55);for(let j=ringCount-2;j>=0;j--)limits[j]=Math.min(limits[j],limits[j+1]+samples[j].distanceTo(samples[j+1])*.55);}
 }
 let normal=null,previous=null;
 for(let j=0;j<ringCount;j++){const t=j/steps,p=samples[j],tangent=curve.getTangent(t).normalize();
  if(!normal){normal=new T.Vector3(Math.abs(tangent.y)<.85?0:1,Math.abs(tangent.y)<.85?1:0,0).cross(tangent).normalize();}else{normal.applyQuaternion(new T.Quaternion().setFromUnitVectors(previous,tangent));normal.addScaledVector(tangent,-normal.dot(tangent)).normalize();}
  const binormal=new T.Vector3().crossVectors(tangent,normal).normalize(),r=radiusAt(t),ring=[];if(opts.safeRadius){const factor=Math.min(1,limits[j]/Math.max(1e-9,...r));r[0]*=factor;r[1]*=factor;}
  if(Math.max(...r)<1e-6)ring.push(verts.push(p.toArray())-1);else for(let k=0;k<n;k++){const a=k*TAU/n;ring.push(verts.push(p.clone().addScaledVector(normal,Math.cos(a)*r[0]).addScaledVector(binormal,Math.sin(a)*r[1]).toArray())-1);}rings.push(ring);previous=tangent;
 }
 const g=connect(closed?rings.concat([rings[0]]):rings,verts,!closed);cache.set(key,g);return g;
}
function revolve(profile,segments=48){return loft(profile.map(([y,r])=>({y,rx:r,rz:r})),{segments,steps:1});}
function ellipsoid(rx,ry,rz,segments=32,rings=24){const key=['ellipsoid',rx,ry,rz,segments,rings].join(':');if(cache.has(key))return cache.get(key);const s=[];for(let j=0;j<=rings;j++){const a=-Math.PI/2+j*Math.PI/rings;s.push({y:ry*Math.sin(a),rx:j===0||j===rings?0:rx*Math.cos(a),rz:j===0||j===rings?0:rz*Math.cos(a)});}const g=loft(s,{segments,steps:1});cache.set(key,g);return g;}
// Smooth facial fields are applied to the actual head skin, including nose,
// eye sockets, cheeks, philtrum and chin, rather than a cone pasted to a ball.
function face(opts={}){
 const o={width:.6,height:.84,depth:.56,variant:'buddha',smile:false,...opts},key=JSON.stringify(['face',o]);if(cache.has(key))return cache.get(key);
 const w=o.width,h=o.height,d=o.depth,kind=o.variant,elder=kind==='disciple'&&o.age!=='young',guardian=kind==='guardian',soft=kind==='bodhisattva';
 const profile=[[-1,0,0],[-.93,.38,.43],[-.8,.67,.65],[-.58,.88,.79],[-.3,.99,.88],[0,1,.94],[.28,.98,.98],[.56,.92,1],[.78,.76,.90],[.94,.43,.55],[1,0,0]].map(([y,rx,rz])=>({y:y*h/2,rx:rx*w/2*(elder&&y<.1&&y>-.8?.94:1),rz:rz*d/2}));
 function section(y){for(let i=0;i<profile.length-1;i++)if(y<=profile[i+1].y)return sample(profile,i+clamp((y-profile[i].y)/(profile[i+1].y-profile[i].y),0,1));return profile[profile.length-1];}
 function relief(x,y){const u=x/(w/2),v=y/(h/2);
  let q=.042*gauss(u,0,.115)*gauss(v,-.02,.25)+.045*gauss(u,0,.16)*gauss(v,-.18,.095);
  q+=.022*(gauss(u,-.19,.1)+gauss(u,.19,.1))*gauss(v,-.20,.07);
  q-=.022*(gauss(u,-.35,.20)+gauss(u,.35,.20))*gauss(v,.15,.10);
  q+=(guardian?.035:.016)*(gauss(u,-.34,.22)+gauss(u,.34,.22))*gauss(v,.30,.085);
  q+=.026*(gauss(u,-.51,.21)+gauss(u,.51,.21))*gauss(v,-.15,.16);
  q+=.026*gauss(u,0,.35)*gauss(v,-.47,.10)+.022*gauss(u,0,.42)*gauss(v,-.73,.11);
  if(elder)q-=.012*(gauss(u,-.57,.12)+gauss(u,.57,.12))*gauss(v,-.40,.21);
  return q*d/.56;
 }
 const surface=(x,y)=>{const s=section(y);return s.rz*Math.sqrt(Math.max(0,1-(x/Math.max(.00001,s.rx))**2))+relief(x,y);};
 const verts=[],rings=[],n=o.segments||72,ny=o.rings||64;
 for(let j=0;j<=ny;j++){const y=-h/2+j*h/ny,s=section(y),ids=[];if(j===0||j===ny)ids.push(verts.push([0,y,0])-1);else for(let k=0;k<n;k++){const a=k*TAU/n,x=s.rx*Math.sin(a),c=Math.cos(a);ids.push(verts.push([x,y,s.rz*c+(c>0?relief(x,y)*Math.pow(c,.6):0)])-1);}rings.push(ids);}
 const out=[{suffix:'头面塑形',geometry:connect(rings,verts),material:'sculptSkin'}];
 const place=(g,x,y,z)=>g.clone().translate(x,y,z);
 function stroke(name,xy,r,material){const pts=xy.map(([x,y])=>[x,y,surface(x,y)+.001]);out.push({suffix:name,geometry:sweep(pts,r,{segments:8,steps:Math.max(14,pts.length*4),safeRadius:name==='上唇弓'&&!!o.safeLips}),material});}
 for(const side of [-1,1]){
  const eyeX=side*w*.168,eyeY=h*.073,half=w*.103;
  const lid=[];for(let i=0;i<=8;i++){const t=i/8,x=eyeX+(t-.5)*half*2,y=eyeY+Math.sin(t*Math.PI)*h*(guardian?.047:soft?.017:.011)+(side*(t-.5))*h*.009;lid.push([x,y]);}
  stroke((side<0?'左':'右')+'半阖眼线',lid,w*.006,'sculptEye');
  stroke((side<0?'左':'右')+'上眼睑',lid.map(([x,y])=>[x,y+h*.012]),w*.009,'sculptSkin');
  const lower=lid.map(([x,y],i)=>[x,y-h*(guardian?.066:.018)*Math.sin(i/8*Math.PI)]);stroke((side<0?'左':'右')+'下眼睑',lower,w*.006,'sculptSkin');
  if(guardian){out.push({suffix:(side<0?'左':'右')+'眼白',geometry:place(ellipsoid(w*.071,h*.024,d*.012,24,12),eyeX,eyeY+h*.012,surface(eyeX,eyeY)+.001),material:'sculptIvory'});out.push({suffix:(side<0?'左':'右')+'瞳仁',geometry:place(ellipsoid(w*.019,h*.019,d*.006,20,12),eyeX,eyeY+h*.013,surface(eyeX,eyeY)+d*.013),material:'sculptEye'});}
  const brows=[];for(let i=0;i<=7;i++){const t=i/7;brows.push([eyeX+(t-.5)*half*2.2,eyeY+h*.082+Math.sin(t*Math.PI)*h*.019+(guardian?side*(t-.5)*h*.065:0)]);}stroke((side<0?'左':'右')+'弯眉',brows,w*(elder?.006:.009),'sculptHair');
  const nostrilX=side*w*.048,nostrilY=-h*.105;stroke((side<0?'左':'右')+'鼻翼细线',[[nostrilX-side*w*.01,nostrilY-h*.005],[nostrilX,nostrilY],[nostrilX+side*w*.012,nostrilY+h*.004]],w*.005,'sculptLip');
  const eg=ellipsoid(w*.075,h*(elder?.14:.19),d*.083,24,20);const ex=side*w*.49,ey=-h*.12,ez=-d*.015;
  out.push({suffix:(side<0?'左':'右')+'耳垂',geometry:place(eg,ex,ey,ez),material:'sculptSkin'});
  const rim=[];for(let i=0;i<=20;i++){const a=-Math.PI*.6+i/20*Math.PI*1.75;rim.push([ex+side*w*.048*Math.cos(a),ey+h*.13*Math.sin(a),ez+d*.067]);}out.push({suffix:(side<0?'左':'右')+'耳轮',geometry:sweep(rim,w*.009,{segments:8,steps:30}),material:'sculptSkin'});
  const inner=[[ex,ey+h*.07,ez+d*.075],[ex-side*w*.023,ey+h*.01,ez+d*.078],[ex,ey-h*.045,ez+d*.07]];out.push({suffix:(side<0?'左':'右')+'耳甲纹',geometry:sweep(inner,w*.005,{segments:8,steps:12}),material:'sculptOchre'});
  if(elder){for(let k=0;k<2;k++)stroke((side<0?'左':'右')+'面颊纹'+k,[[side*w*.11,-h*.11-k*h*.025],[side*w*.14,-h*.16-k*h*.03],[side*w*.14,-h*.23-k*h*.027]],w*.003,'sculptOchre');}
 }
 if(elder){for(let k=0;k<2;k++){const p=[];for(let i=0;i<=8;i++){const x=(i/8-.5)*w*.54;p.push([x,h*(.245+k*.035)+h*.008*Math.cos(i/8*Math.PI*2)]);}stroke('额纹'+k,p,w*.0027,'sculptOchre');}}
 const mouthY=-h*.235,mouthW=w*(guardian?.24:o.smile?.18:.153),upper=[],lower=[],line=[];
 for(let i=0;i<=12;i++){const t=(i/12-.5)*2,x=t*mouthW/2,smile=guardian?-h*.010*t*t:o.smile?h*.012*t*t:0,bow=h*.007*Math.exp(-(((Math.abs(t)-.28)/.22)**2));line.push([x,mouthY+smile]);upper.push([x,mouthY+smile+bow+h*.004]);lower.push([x,mouthY+smile-h*.009*Math.sin((t+1)*Math.PI/2)]);}
 stroke('上唇弓',upper,w*.008,'sculptLip');stroke('下唇',lower,w*.009,'sculptLip');stroke('唇间线',line,w*.004,'sculptEye');
 if(o.smile){const pts=line.slice(3,10).map(([x,y])=>[x,y-h*.001,surface(x,y)+w*.011]);out.push({suffix:'微露齿缘',geometry:sweep(pts,w*.0038,{segments:8,steps:18}),material:'sculptIvory'});}
 if(guardian){for(const side of [-1,1])stroke((side<0?'左':'右')+'髭须弧',[[side*w*.012,-h*.217],[side*w*.075,-h*.209],[side*w*.14,-h*.235],[side*w*.17,-h*.223]],w*.010,'sculptHair');}
 out.push({suffix:'眉间白毫',geometry:place(ellipsoid(w*.012,h*.008,d*.009,16,10),0,h*.205,surface(0,h*.205)),material:kind==='buddha'?'sculptGold':'sculptSkin'});
 out.surface=surface;cache.set(key,out);return out;
}
// A closed five-finger hand compiled as a single palm-and-fingers surface.
// The perimeter follows finger gaps in XY; rounded cross-sections give actual
// knuckle volume, and the two sides join along a continuous softened edge.
function creaseNormals(g){
 const p=g.attributes.position,ids=Array.from(g.index.array),fn=[],at=Array.from({length:p.count},()=>[]);for(let i=0;i<ids.length;i+=3){const a=new T.Vector3().fromBufferAttribute(p,ids[i]),b=new T.Vector3().fromBufferAttribute(p,ids[i+1]),c=new T.Vector3().fromBufferAttribute(p,ids[i+2]),n=b.sub(a).cross(c.sub(a)).normalize();fn.push(n);for(let k=0;k<3;k++)at[ids[i+k]].push(i/3);}
 const flat=g.toNonIndexed(),normal=[];for(let i=0;i<ids.length;i++){const f=Math.floor(i/3),n=new T.Vector3();for(const q of at[ids[i]])if(fn[q].dot(fn[f])>.5)n.add(fn[q]);n.normalize();normal.push(n.x,n.y,n.z);}flat.setAttribute('normal',new T.Float32BufferAttribute(normal,3));flat.computeBoundingBox();return flat;
}
function soften(g){
 const p=g.attributes.position,verts=[],index=[],map=new Map();for(let i=0;i<p.count;i++){const a=[p.getX(i),p.getY(i),p.getZ(i)],key=a.map(x=>x.toFixed(7)).join(':');if(!map.has(key)){map.set(key,verts.length);verts.push(a);}index.push(map.get(key));}
 const faces=[];for(let i=0;i<(g.index?.count||p.count);i+=3)faces.push([0,1,2].map(k=>index[g.index?g.index.getX(i+k):i+k]));
 const edges=new Map(),neighbors=verts.map(()=>new Set());for(const f of faces)for(let k=0;k<3;k++){const a=f[k],b=f[(k+1)%3],c=f[(k+2)%3],key=[Math.min(a,b),Math.max(a,b)].join(':');if(!edges.has(key))edges.set(key,{a,b,opposite:[]});edges.get(key).opposite.push(c);neighbors[a].add(b);neighbors[b].add(a);}
 const v=verts.map((p,i)=>{const ns=[...neighbors[i]],n=ns.length,beta=n===3?3/16:3/(8*n);return p.map((x,j)=>x*(1-n*beta)+ns.reduce((sum,k)=>sum+verts[k][j]*beta,0));});
 for(const e of edges.values()){const a=verts[e.a],b=verts[e.b];e.id=v.length;v.push(a.map((x,j)=>e.opposite.length===2?.375*(x+b[j])+.125*(verts[e.opposite[0]][j]+verts[e.opposite[1]][j]):.5*(x+b[j])));}
 const edge=(a,b)=>edges.get([Math.min(a,b),Math.max(a,b)].join(':')).id,fs=[];for(const[a,b,c]of faces){const ab=edge(a,b),bc=edge(b,c),ca=edge(c,a);fs.push([a,ab,ca],[b,bc,ab],[c,ca,bc],[ab,bc,ca]);}return mesh(v,fs);
}
function hand(opts={}){
 const o={width:.16,length:.30,thickness:.055,gesture:'open',side:1,...opts},key=JSON.stringify(['hand',o]);if(cache.has(key))return cache.get(key);
 const w=o.width,l=o.length,t=o.thickness,relaxed=o.gesture==='relaxed',sgn=o.side<0?-1:1;
 // Clockwise digit silhouette, all five digits remain distinct. Wrist at y=0.
 const outline=[[-.34,0],[.30,0],[.42,.22],[.45,.40],[.78,.56],[.87,.67],[.82,.73],[.74,.74],[.64,.69],[.43,.56],
 [.39,.76],[.34,.96],[.30,1.02],[.25,1.025],[.20,.99],[.17,.78],
 [.12,1.06],[.07,1.13],[.01,1.14],[-.045,1.10],[-.065,.80],
 [-.12,1.02],[-.18,1.065],[-.24,1.06],[-.28,1.015],[-.26,.77],
 [-.34,.92],[-.40,.94],[-.45,.91],[-.46,.86],[-.45,.63],[-.48,.40],[-.43,.18]];
 const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x*w*sgn,y*l)));const g=new T.ExtrudeGeometry(shape,{depth:t*.56,steps:1,bevelEnabled:true,bevelThickness:t*.22,bevelSize:Math.min(t*.22,w*.045),bevelSegments:3,curveSegments:3});g.translate(0,0,-t*.28);
 // Palm cup and digit curl are a smooth deformation of the same closed solid.
 const pos=g.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);const curl=(relaxed?.07:.018)*l*Math.max(0,y/l-.48)**2;const cup=.035*w*(x/(w*.5))**2;pos.setZ(i,z+curl+cup);}
 const rounded=creaseNormals(soften(g));rounded.userData.topology='closed five-finger hand with rounded wrist and palm';cache.set(key,rounded);return rounded;
}
window.HallSculptureGeometry={mesh,loft,sweep,revolve,ellipsoid,face,hand,cache};
})();
