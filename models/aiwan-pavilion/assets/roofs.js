(function(){
window.buildPagodaRoofs=function(R,P){
 const rot=(s,p)=>{const a=s*Math.PI/2;return [Math.cos(a)*p[0]+Math.sin(a)*p[2],p[1],-Math.sin(a)*p[0]+Math.cos(a)*p[2]];};
 const point=(o,q,t,dy=0)=>{const r=o.inner+(o.outer-o.inner)*t;return [q*r,o.eaveY+(o.innerY-o.eaveY)*Math.pow(1-t,1.65)+o.lift*Math.pow(Math.abs(q),5)*Math.pow(t,4)+dy,r];};
 window.aiwanRoofPoint=point;
 const patchCache=new Map();
 function patch(o,q0,q1,t0,t1,thick,raise=0,arch=0){
  const key=JSON.stringify([o.id,q0,q1,t0,t1,thick,raise,arch]);if(patchCache.has(key))return patchCache.get(key);
  const nu=arch?6:Math.max(2,Math.round((q1-q0)*o.columns*3)),nv=Math.max(4,Math.round((t1-t0)*o.rows*4)),v=[],f=[];
  for(let skin=0;skin<2;skin++)for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   const q=q0+(q1-q0)*i/nu,t=t0+(t1-t0)*j/nv;
   v.push(point(o,q,t,raise+(skin?0:thick)+arch*Math.sin(Math.PI*i/nu)));
  }
  const row=nu+1,nn=row*(nv+1);
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*row+i;f.push([a,a+1,a+row+1,a+row]);f.push([a+nn,a+row+nn,a+row+1+nn,a+1+nn]);}
  const edge=[];for(let i=0;i<=nu;i++)edge.push(i);for(let j=1;j<=nv;j++)edge.push(j*row+nu);for(let i=nu-1;i>=0;i--)edge.push(nv*row+i);for(let j=nv-1;j>0;j--)edge.push(j*row);
  for(let k=0;k<edge.length;k++){const a=edge[k],b=edge[(k+1)%edge.length];f.push([a,a+nn,b+nn,b]);}
  const g=R.mesh(v,f,'closed curved roof patch');const flat=g.toNonIndexed();flat.computeVertexNormals();patchCache.set(key,flat);return flat;
 }
 for(const o of P.roofs){
  for(let s=0;s<4;s++){
   const add=(id,name,category,g,material,layer,q,t)=>R.part({semanticId:`roof.${o.id}.${s}.${id}`,name,category,level:o.level,geometry:g,material,rotation:[0,s*Math.PI/2,0],module:o.id,layer,evidenceIds:['photo-roof','assumption-roof-joints'],description:'曲面依同一屋面基准生成；瓦件与连续基层分开，数字分区非施工拆卸顺序。',roofAssembly:{layer,face:s,row:t,col:q,anchor:rot(s,point(o,q||0,t||.5)),roofId:o.id}});
   // Every layer uses the exact same surface: no daylight between skins.
   add('bedding','连续灰背基层','roof',patch(o,-1,1,0,1,.06,-.02),'greenTile','bedding',0,.5);
   for(let c=0;c<12;c++)add('board.'+c,'屋面望板分区','rafters',patch(o,-1+c/6,-1+(c+1)/6,0,1,.05,-.07),'redWood','sheathing',-1+(c+.5)/6,.5);
   for(let c=0;c<=18;c++){
    const q=-1+c/9,pts=Array.from({length:53},(_,i)=>{const t=i/52,a=point(o,q,Math.max(0,t-.001)),b=point(o,q,Math.min(1,t+.001));const slope=(b[1]-a[1])/Math.hypot(b[0]-a[0],b[2]-a[2]);return point(o,q,t,-.065-.05*Math.sqrt(1+slope*slope));});
    add('rafter.'+c,'弯曲檐椽','rafters',R.tube(pts,.05,8),'redWood','rafters',q,.5);
   }
   for(let row=0;row<o.rows;row++)for(let col=0;col<o.columns;col++){
    const q0=-1+col*2/o.columns,q1=-1+(col+1)*2/o.columns,t0=row/o.rows,t1=(row+1)/o.rows;
    const radius=((o.inner+(o.outer-o.inner)*(t0+t1)/2)*2/o.columns)*.28;
    add(`tile.${row}.${col}`,'琉璃筒板瓦','roof',patch(o,q0,q1,t0,t1,.018,.04,radius),((col+row)%7===0?'greenEdge':'greenTile'),'tiles',(q0+q1)/2,(t0+t1)/2);
   }
   // Turned disc end tiles, with embossed circular rings attached to closed discs.
   for(let c=0;c<o.columns;c++){
    const q=-1+(c+.5)*2/o.columns,p=point(o,q,1,.053),radius=o.outer/o.columns*.80;
    const g=R.cylinder(radius,radius,.045,16).clone();g.rotateX(Math.PI/2);g.translate(...p);
    add('end.'+c,'圆瓦当','roof',g,'greenEdge','tiles',q,1);
    const ring=new THREE.TorusGeometry(radius*.70,.008,5,16);ring.translate(p[0],p[1],p[2]+.025);add('end.ring.'+c,'瓦当同心纹','roof',ring,'greenTile','ornament',q,1);
   }
   const edge=Array.from({length:41},(_,i)=>point(o,-1+i/20,1,-.035));
   add('fascia','弯曲连檐','rafters',R.tube(edge,.075,8),'darkWood','eaves',0,1);
   const hip=Array.from({length:25},(_,i)=>point(o,1,i/24,.12));
   add('hip','斜脊覆瓦','roof',R.tube(hip,.075,10),'greenEdge','ridge',1,.5);
   // Express the photographed slender upturned fin, as one swept curved solid.
   const end=point(o,1,1,.12),tip=[end[0]+.23,end[1]+.48,end[2]+.23],crest=[end,[end[0]+.16,end[1]+.18,end[2]+.16],tip];
   add('crest','翼角翘脊','roof',R.tube(crest,.065,10),'greenEdge','ridge',1,1);
   const fishProfile=[[-.14,0],[.14,0],[.24,.14],[.11,.25],[.20,.35],[.16,.48],[.32,.61],[.24,.64],[.08,.53],[.02,.39],[-.09,.31],[-.17,.13]];
   const fish=R.extrude(fishProfile,.105,.006).clone();fish.rotateY(-Math.PI/4);fish.translate(end[0]+.07,end[1]+.13,end[2]+.07);add('fin','翼角鳌鱼脊饰（概括）','roof',fish,'greenEdge','ridge',1,1);

  }
 }
 // Green stepped ceramic finial assembled from touching turned sections.
 const profile=[[.20,7.93],[.26,8.01],[.25,8.13],[.16,8.19],[.22,8.30],[.18,8.45],[.12,8.49],[.17,8.61],[.12,8.75],[.07,8.80],[.10,8.90],[0,9.10]];
 const g=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(p[0],p[1])),32); // close underside explicitly
 const verts=[],faces=[],n=32;
 for(let j=0;j<profile.length-1;j++)for(let k=0;k<n;k++){const a=2*Math.PI*k/n;verts.push([profile[j][0]*Math.sin(a),profile[j][1],profile[j][0]*Math.cos(a)]);}
 const tip=verts.length;verts.push([0,9.10,0]);for(let j=0;j<profile.length-2;j++)for(let k=0;k<n;k++)faces.push([j*n+k,j*n+(k+1)%n,(j+1)*n+(k+1)%n,(j+1)*n+k]);
 for(let k=0;k<n;k++)faces.push([(profile.length-2)*n+k,(profile.length-2)*n+(k+1)%n,tip]);faces.push(Array.from({length:n},(_,i)=>n-1-i));
 R.part({semanticId:'roof.finial',name:'绿色攒尖宝顶',category:'roof',level:4,geometry:R.mesh(verts,faces),material:'greenEdge',module:'upper',roofAssembly:{layer:'finial',anchor:[0,8.4,0]}});
 return {faces:8,surface:'Shared curved support datum for rafters, boards, bedding and tiles',omissions:'No concealed mortar bedding survey; tile row count estimated.'};
};
})();
