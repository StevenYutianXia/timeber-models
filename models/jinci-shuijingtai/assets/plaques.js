/* Photo-derived closed relief meshes, not system-font text. Attribution: PLAQUE-LICENSES.txt. */
(function(){
window.buildShuijingPlaques=function(R,P,materials){
 const T=THREE,data=window.SHUIJING_PLAQUE_DATA;if(!data)throw Error('Missing photographic plaque geometry data');
 const jobs=[],summary=[];
 const defs={west:{name:'水鏡臺',position:[0,5.28,1.34],angle:0},east:{name:'三晋名泉',position:[0,8.65,-6.8],angle:Math.PI}};
 function boardTexture(side){const c=document.createElement('canvas');c.width=1024;c.height=512;const ctx=c.getContext('2d');ctx.fillStyle=side==='west'?'#263d49':'#1b2e46';ctx.fillRect(0,0,c.width,c.height);let seed=side==='west'?37:121;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<2500;i++){const x=rand()*1024,y=rand()*512,w=3+rand()*21,h=2+rand()*17;ctx.fillStyle=i%3?'rgba(134,151,153,.012)':'rgba(9,20,32,.018)';ctx.beginPath();ctx.ellipse(x,y,w,h,rand()*Math.PI,0,Math.PI*2);ctx.fill();}const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t;}
 for(const [side,d] of Object.entries(data)){
  const def=defs[side],q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),def.angle),w=d.width,h=d.height;
  const mkeys={face:'plaque-'+side+'-substrate',relief:'plaque-'+side+'-photographic-relief',edge:'plaque-'+side+'-edge',frame:'plaque-'+side+'-painted-frame'};
  if(materials&&typeof document!=='undefined'){
   materials[mkeys.face]=new T.MeshStandardMaterial({color:0xffffff,map:boardTexture(side),roughness:.94,metalness:0});
   const edge=new T.MeshStandardMaterial({color:side==='west'?0x303c3e:0x736e60,roughness:.89,metalness:0});edge.color.convertSRGBToLinear();materials[mkeys.edge]=edge;
   if(d.frameAtlas){const fm=new T.MeshStandardMaterial({color:0xffffff,roughness:.92,metalness:0});materials[mkeys.frame]=fm;jobs.push(new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{const t=new T.Texture(im);t.encoding=T.sRGBEncoding;t.anisotropy=8;t.needsUpdate=true;fm.map=t;fm.needsUpdate=true;resolve();};im.onerror=reject;im.src=d.frameAtlas;}));}
   const relief=new T.MeshStandardMaterial({color:0xffffff,roughness:.88,metalness:side==='east'?.08:0});materials[mkeys.relief]=relief;
   jobs.push(new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{const t=new T.Texture(im);t.encoding=T.sRGBEncoding;t.anisotropy=8;t.needsUpdate=true;relief.map=t;relief.needsUpdate=true;resolve();};im.onerror=()=>reject(Error('Unable to decode embedded plaque photograph'));im.src=d.atlas;}));
  }
  function add(suffix,name,role,g,local,mat,detail={}){const loc=new T.Vector3(...local).applyQuaternion(q);const p=R.part({semanticId:`plaques.${side}.${suffix}`,name:`${def.name}匾 · ${name}`,category:'plaques',level:2,system:'plaques',module:side,layer:role,geometry:g,position:def.position.map((v,i)=>v+loc.getComponent(i)),rotation:[0,def.angle,0],material:mat,evidenceIds:[d.sourceId,'plaque-depth-interpretation'],supportedBy:role==='face'?[`plaques.${side}.back`]:['glyph','ornament','inscription','seal'].includes(role)?[`plaques.${side}.face`]:[side==='west'?'stage.curtain.lintel':'back.upper.tie.-6.2'],description:'按真实匾额照片校正透视并提取笔形。字体非替代字库；木胎厚度、浮雕深度及隐蔽挂接为数字表达推定。'});p.plaqueRole=role;p.plaqueEvidence={sourceId:d.sourceId,sourceURL:d.sourceURL,author:d.author,license:d.license,licenseURL:d.licenseURL,method:d.method,sourceSHA256:d.sourceSHA256,...detail};return p;}
  add('back','厚木胎','back',R.box(w+.06,h+.06,.10,.008),[0,0,-.10],'darkWood');
  const fg=R.box(w,h,.10,.003).clone(),fp=fg.attributes.position,fu=[];for(let i=0;i<fp.count;i++)fu.push(fp.getX(i)/w+.5,fp.getY(i)/h+.5);fg.setAttribute('uv',new T.Float32BufferAttribute(fu,2));add('face','蓝黑匾面','face',fg,[0,0,0],mkeys.face);
  // West board has a dark lip, not an invented gilt rectangular picture frame.
  const bw=side==='west'?.025:.11,bz=side==='west'?.025:.05;
  function frameGeo(ww,hh,cx,cy){const g=R.box(ww,hh,.08,.004).clone(),p=g.attributes.position,uv=[];for(let i=0;i<p.count;i++)uv.push((p.getX(i)+cx)/(w+bw*2)+.5,(p.getY(i)+cy)/(h+bw*2)+.5);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g;}
  for(const s of [-1,1]){const cy=s*(h/2+bw/2),cx=s*(w/2+bw/2);add('edge.h'+s,'横边木框','frame',frameGeo(w+bw*2,bw,0,cy),[0,cy,bz],side==='east'&&s===1?mkeys.frame:mkeys.edge);add('edge.v'+s,'竖边木框','frame',frameGeo(bw,h,cx,0),[cx,0,bz],side==='east'?mkeys.frame:mkeys.edge);}
  if(side==='east')for(const sx of [-1,1])for(const sy of [-1,1]){
   // Upper squares align with their photographed 1400 x 590 frame-atlas silhouettes.
   const upper=sy===1,cx=upper?(sx<0?-1.8131:1.8595):sx*(w/2+.055),cy=upper?(sx<0?.7071:.6990):sy*(h/2+.055);
   add(`corner.${sx}.${sy}`,'四角浅色方饰','frame',R.box(upper?(sx<0?.110:.094):.085,upper?.110:.085,.015,.004),[cx,cy,.10],'ivory');
  }
  for(const a of d.parts){
   const depth=a.role==='glyph'?.006:a.role==='seal'?.0035:.0025;
   const n=a.vertices.length,v=[],f=[];for(const z of [0,depth])for(const [x,y]of a.vertices)v.push([(x-.5)*w,(.5-y)*h,z]);
   for(const [i,j,k]of a.triangles)f.push([k,j,i],[i+n,j+n,k+n]);for(const [i,j]of a.boundary)f.push([i,j,j+n,i+n]);
   let g=R.mesh(v,f,'photo-traced closed extrusion').toNonIndexed();g.computeVertexNormals();
   // The photograph is sampled only by detached relief meshes: hiding a letter leaves blank substrate.
   const pos=g.attributes.position,uv=[];for(let i=0;i<pos.count;i++)uv.push(pos.getX(i)/w+.5,pos.getY(i)/h+.5);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   const label=a.role==='glyph'?`实拍字形「${a.character}」`:{ornament:'六龙与火纹',inscription:'实拍题款笔画',seal:'朱印'}[a.role];
   add(a.id,label,a.role,g,[0,0,.0502],mkeys.relief,{character:a.character,readingOrder:a.readingOrder,reliefDepth:depth,sourceContourArea:a.sourceContourArea});
  }
  summary.push({side,source:d.sourceURL,parts:d.parts.length,dimensions:[w,h],mainCharacters:d.text,method:'photo-traced closed silhouettes with photo-sampled surface; depth is interpretive'});
 }
 P.plaqueDiagnostics=summary;
 return jobs.length?Promise.all(jobs).then(()=>summary):summary;
};
})();
