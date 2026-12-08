(function(){
window.buildBase=function(K,P){
 const B=(w,h,d,m,pos,meta)=>K.add(K.box(w,h,d),m,pos,[0,0,0],[1,1,1],meta);
 const meta=(name,layer,type,assembly,description)=>({name,layer,type,assembly,description});
 // Closed square plinth with a low circular overturned-basin crown.
 // Outline follows Liang's description; relief and rear rock-cut bases remain unmeasured.
 function columnFoot(halfWidth){
  return K.geometry('square-basin-column-foot:'+halfWidth,()=>{
   const segments=32,positions=[],indices=[];
   const rings=[[-.075,halfWidth,true],[-.035,halfWidth,true],[-.012,.43,false],[.045,.37,false],[.075,.32,false]];
   for(const [y,r,square] of rings)for(let i=0;i<segments;i++){
    const angle=i/segments*Math.PI*2,c=Math.cos(angle),z=Math.sin(angle);
    const radius=square?r/Math.max(Math.abs(c),Math.abs(z)):r;
    positions.push(c*radius,y,z*radius);
   }
   for(let ring=0;ring<rings.length-1;ring++)for(let i=0;i<segments;i++){
    const a=ring*segments+i,b=ring*segments+(i+1)%segments,c=b+segments,d=a+segments;
    indices.push(a,c,b,a,d,c);
   }
   const bottom=positions.length/3;positions.push(0,rings[0][0],0);
   const top=positions.length/3;positions.push(0,rings.at(-1)[0],0);
   for(let i=0;i<segments;i++){
    indices.push(bottom,i,(i+1)%segments);
    const start=(rings.length-1)*segments;
    indices.push(top,start+(i+1)%segments,start+i);
   }
   const geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
   geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
  });
 }
 const sideWindow={width:3.55,height:1.70,centerY:4.91,centerZ:-6.615};
 function rearBayWall(){
  return K.geometry('side-wall-rear-window',()=>{
   const shape=new THREE.Shape(),width=4.41-.48,height=3.29;
   shape.moveTo(-width/2,-height/2);shape.lineTo(width/2,-height/2);
   shape.lineTo(width/2,height/2);shape.lineTo(-width/2,height/2);shape.closePath();
   const hole=new THREE.Path(),bottom=sideWindow.centerY-4.265-sideWindow.height/2,top=bottom+sideWindow.height;
   hole.moveTo(-sideWindow.width/2,bottom);hole.lineTo(-sideWindow.width/2,top);
   hole.lineTo(sideWindow.width/2,top);hole.lineTo(sideWindow.width/2,bottom);hole.closePath();shape.holes.push(hole);
   const g=new THREE.ExtrudeGeometry(shape,{depth:.46,bevelEnabled:false,steps:1});
   g.translate(0,0,-.23);g.rotateY(Math.PI/2);return g;
  });
 }
 // A masonry foundation, with individual perimeter ashlar, top pavers, and stair treads.
 B(36.9,.96,20.1,'stone',[0,.54,0],meta('台基夯土包石基体','base','台基','台基','低平石台基，置于殿前台地。'));
 for(let side of [-1,1])for(let i=0;i<24;i++)B(1.525,.30,.66,'stone',[-17.54+i*1.525,.88,side*9.93],meta('阶条石 '+(side>0?'西':'东')+(i+1),'base','阶条石','台基'));
 for(let side of [-1,1])for(let i=0;i<12;i++)B(.66,.30,1.525,'stone',[side*18.12,.88,-8.39+i*1.525],meta('阶条石 '+(side>0?'南':'北')+(i+1),'base','阶条石','台基'));
 const cols=24,rows=13,w=35.8/cols,d=19.1/rows;
 const pg=K.box(w-.009,.10,d-.009,.008);
 for(let ix=0;ix<cols;ix++)for(let iz=0;iz<rows;iz++)K.add(pg,'stone',[-17.9+w*(ix+.5),1.07,-9.55+d*(iz+.5)],null,[1,1,1],meta(`铺地石 ${ix+1}·${iz+1}`,'base','铺地石','台基'));
 for(let n=0;n<5;n++)B(9.4,(n+1)*.224,1.0,'stone',[0,(n+1)*.112,13.6-n*.9],meta('踏步 '+(n+1),'base','踏步','入口踏步'));
 const columnList=[];P.xs.forEach((x,i)=>[-1,1].forEach(s=>columnList.push({x,z:s*8.82,ring:'外',label:(s>0?'西':'东')+'檐柱 '+(i+1),edge:Math.abs(x)>17})));
 [-1,1].forEach(s=>P.zs.slice(1,-1).forEach((z,i)=>columnList.push({x:s*17.01,z,ring:'外',label:(s>0?'南':'北')+'檐柱 '+(i+1)})));
 P.xs.slice(1,-1).forEach((x,i)=>[-1,1].forEach(s=>columnList.push({x,z:s*4.41,ring:'内',label:(s>0?'前':'后')+'内柱 '+(i+1)})));
 [-1,1].forEach(s=>columnList.push({x:s*12.6,z:0,ring:'内',label:(s>0?'南':'北')+'内柱 当心'}));
 // Entasis is modeled by a turned profile, rather than a straight cylinder.
 const h=P.columnTop-P.columnBase;
 const rings=[[.27,0],[.27,h*.08],[.27,h*.72],[.268,h*.92],[.26,h*.99],[.25,h]];
 const cg=K.geometry('column-entasis',()=>{const pts=rings.map(p=>new THREE.Vector2(...p));pts.unshift(new THREE.Vector2(0,0));pts.push(new THREE.Vector2(0,h));return new THREE.LatheGeometry(pts,32);});
 columnList.forEach((c,i)=>{
  K.add(columnFoot(c.ring==='内'?.55:.52),'stone',[c.x,1.195,c.z],null,null,meta(c.label+' 柱础','base','柱础',c.label,'方础上起覆盆，外柱础方1.04米、内柱1.10米。轮廓依据梁思成调查描述，莲瓣细纹及后部就岩为础的个体差异仍待实测。'));
  const uplift=0; // All bracket seats share the surveyed ideal column-head datum.
  const leanX=0,leanZ=0; // Avoid an unsupported tilted top against a horizontal dou seat.
  K.add(cg,'columnWood',[c.x,P.columnBase,c.z],[leanZ,0,-leanX],[c.ring==='内'?1.0556:1,(h+uplift)/h,c.ring==='内'?1.0556:1],meta(c.label,'columns',c.ring==='外'?'檐柱':'内柱',c.label,'柱身近直，柱头卷杀；外柱约54厘米、内柱约57厘米。柱头与栌斗共用承托标高；本理想柱网未逐根模拟实物变形。'));
 });
 // Low tie beams between columns have independent tenon shoulders.
 P.xs.slice(0,-1).forEach((x,i)=>[-1,1].forEach(s=>{
  const span=P.xs[i+1]-x;B(span-.49,.32,.23,'redwood',[(x+P.xs[i+1])/2,P.columnTop-.28,s*8.82],meta((s>0?'西':'东')+'阑额 '+(i+1),'columns','阑额','外檐阑额','连接柱身上端，保持柱网完整。'));
 }));
 [-1,1].forEach(s=>P.zs.slice(0,-1).forEach((z,i)=>B(.23,.32,P.zs[i+1]-z-.49,'redwood',[s*17.01,P.columnTop-.28,(z+P.zs[i+1])/2],meta('侧阑额 '+s+'·'+i,'columns','阑额','外檐阑额'))));
 // Three enclosure sides, with individual panels seated above plinth courses.
 for(let i=0;i<7;i++){
  const a=P.xs[i],b=P.xs[i+1],w=b-a-.48;
  B(w,3.29,.46,'wallRed',[(a+b)/2,4.265,-8.85],meta('东后墙 第'+(i+1)+'间','walls','墙体','东后墙','后墙位于柱网外围，围护可独立隐藏。'));
  B(w,1.50,.46,'plaster',[(a+b)/2,1.87,-8.85],meta('后墙踢脚 第'+(i+1)+'间','walls','墙裙','东后墙'));
 }
 [-1,1].forEach(s=>{for(let i=0;i<4;i++){
  const a=P.zs[i],b=P.zs[i+1],wallMeta=meta((s>0?'南':'北')+'山墙 第'+(i+1)+'间','walls','墙体',(s>0?'南':'北')+'山墙');
  if(i===0){
   wallMeta.description='山面后间高位直棂窗，依据梁思成第三图；窗洞比例按图推定。';
   wallMeta.evidence='梁思成《记五台山佛光寺建筑》立面、门窗及第三图。';
   K.add(rearBayWall(),'wallRed',[s*17.09,4.265,(a+b)/2],null,null,wallMeta);
  }else B(.46,3.29,b-a-.48,'wallRed',[s*17.09,4.265,(a+b)/2],wallMeta);B(.46,1.50,b-a-.48,'plaster',[s*17.09,1.87,(a+b)/2],meta((s>0?'南':'北')+'山墙白灰裙 '+(i+1),'walls','墙裙',(s>0?'南':'北')+'山墙'));
 }});
 // Front five bays: doors assembled from leaf boards, stiles, rails and iron rings.
 for(let i=0;i<7;i++){
  const a=P.xs[i],b=P.xs[i+1],mid=(a+b)/2,span=b-a-.83;
  const as='西立面 第'+(i+1)+'间';
  B(span+.30,.22,.28,'redwood',[mid,5.27,8.82],meta(as+' 门楣','walls','门楣',as));
  B(span+.30,.16,.38,'timber',[mid,1.20,8.82],meta(as+' 门槛','walls','门槛',as));
  for(const side of [-1,1])B(.20,4.10,.30,'redwood',[mid+side*(span/2+.05),3.17,8.82],meta(as+' 门窗边框 '+side,'walls','边框',as));
  B(span+.10,.405,.18,'plaster',[mid,5.5725,8.82],meta(as+' 门上横披','walls','横披',as));
  if(i===0||i===6){
   B(span,1.28,.32,'plaster',[mid,1.76,8.82],meta(as+' 槛墙','walls','槛墙',as));
   for(let j=0;j<15;j++)B(.065,2.76,.10,'timberDark',[a+.49+(span-.15)*j/14,3.79,8.83],meta(as+' 直棂 '+j,'walls','直棂',as,'梢间直棂窗，窗洞为真实开放空隙。'));
   B(span,.12,.18,'redwood',[mid,2.4,8.83],meta(as+' 窗下槛','walls','窗槛',as));
  }else{
   const leafW=(span-.12)/2;
   for(let leaf=0;leaf<2;leaf++){
    const center=a+.415+.06+leafW*(leaf+.5),assembly=as+' 板门 '+(leaf+1);
    for(let j=0;j<4;j++)B(leafW/4-.0015,3.91,.105,'redwood',[center-leafW/2+(j+.5)*leafW/4,3.24,8.835],meta(assembly+' 门板 '+(j+1),'walls','门板',assembly,'板门按木板、门梃和门带分件制作。'));
    [-1,1].forEach(s=>B(.065,3.94,.14,'timberDark',[center+s*(leafW/2-.035),3.24,8.84],meta(assembly+' 门梃 '+s,'walls','门梃',assembly)));
    [1.65,2.43,4.77].forEach((y,j)=>B(leafW-.03,.14,.11,'timber',[center,y,8.75],meta(assembly+' 背带 '+j,'walls','门带',assembly)));
    const stud=K.geometry('door-stud',()=>new THREE.SphereGeometry(.024,8,6));
    for(let rr=0;rr<5;rr++)for(let cc=0;cc<11;cc++)K.add(stud,'metal',[center-leafW*.44+cc*leafW*.088,1.65+rr*.78,8.903],null,null,meta(assembly+' 门钉 '+rr+'·'+cc,'walls','门钉',assembly));
    const ring=K.geometry('iron-ring',()=>new THREE.TorusGeometry(.085,.014,8,20));
    K.add(ring,'metal',[center+(leaf===0?1:-1)*leafW*.132,3.1,8.94],null,null,meta(assembly+' 门环','walls','门环',assembly));
   }
  }
 }
 // Recessed eave infill closes the shell behind the exposed bracket layer.
 for(const sign of [-1,1])for(let i=0;i<7;i++){
  const span=P.xs[i+1]-P.xs[i]-.47,n=8,w=span/n;
  for(let j=0;j<n;j++)B(w-.0015,2.17,.09,'redwood',[P.xs[i]+.235+(j+.5)*w,6.985,sign*8.62],meta((sign>0?'前':'后')+'檐栱眼板 '+i+'·'+j,'walls','栱眼板','檐下围护','铺作背后的栱眼围护，防止从缝隙直视室内；截面与分板为近似。'));
 }
 for(const sign of [-1,1])for(let i=0;i<4;i++)B(.09,2.17,4.41-.47,'redwood',[sign*16.81,6.985,(P.zs[i]+P.zs[i+1])/2],meta('山面栱眼板 '+sign+'·'+i,'walls','栱眼板','檐下围护'));
 buildAltar(K,P);
 buildCeiling(K,P);
 K.notes.push('外檐柱22；内柱14；七间四间；中五间5.04m、梢间4.41m。柱头统一承托标高，侧脚和变形未逐根复刻。');
};

const ceilingEvidence='梁思成对方椽与净格的记录见 research/建模依据与精度说明.md。依柱网分间，短材长度、驼峰截面与留口为本模型推定。';
const altarEvidence='佛坛、坛面和坛前饰件依据现状像设。内部砌体按实心坛体分区以便揭看，分缝和承压层厚度为数字表达。';
const rounded=n=>Math.round(n*1e6)/1e6;
function innerPart(K,system,group,role,coord,description,support,geometry,material,pos,name,type){
 const isCeiling=system==='ceiling';
 return K.add(geometry,material,pos,null,null,{
   name,type,layer:isCeiling?'ceiling':'base',assembly:group,description,support,
   evidence:isCeiling?ceilingEvidence:altarEvidence,
   detail:{system,role,...coord},
   semanticId:[system,coord.bay??coord.section,role,name].join('/'),
   partition:!isCeiling||role==='axial'?'解释性分区':'按构件类型复原；具体分件推定'
 });
}
function cutLengthBox(K,w,h,d,bevel=.002){return K.box(rounded(w),rounded(h),rounded(d),bevel);}

function buildAltar(K,P){
 const count=17, width=23.7, depth=5.25, sectionWidth=width/count, back=-1.48-depth/2;
 const y0=P.floorY,y1=y0+.12,y2=y0+.50,y3=y0+.57,y4=y0+.73;
 for(let s=0;s<count;s++){
   const left=-width/2+s*sectionWidth,right=left+sectionWidth,x=(left+right)/2;
   const as='佛坛 第'+(s+1)+'段';
   function put(role,type,tag,x1,x2,z1,z2,bottom,top,mat,support){
     const name=as+' · '+tag;
     innerPart(K,'altar',as,role,{section:s},'沿佛坛横向分段，顶面保持在模型标高1.85米。'+altarEvidence,support,
       cutLengthBox(K,x2-x1,top-bottom,z2-z1),mat,[(x1+x2)/2,(top+bottom)/2,(z1+z2)/2],name,type);
   }
   // The core remains massive: removing its skin exposes solid fill rather than an invented chamber.
   put('foot','坛座下枋','下层台座',left,right,back,back+depth,y0,y1,'stone','殿内铺地');
   const bounds=[back,back+.145,back+depth-.145,back+depth];
   for(let j=0;j<3;j++)put(j===1?'core':'face',j===1?'台身芯体':'台身面层',['后面层','芯体分区','前面层'][j],left,right,bounds[j],bounds[j+1],y1,y2,'stone',as+' · 下层台座');
   put('seat','坛面承托','承托层',left,right,back,back+depth,y2,y3,'stone',as+' · 芯体分区');
   // Top extends 100 mm past each end and 75 mm past the long sides.
   const a=s===0?left-.10:left,b=s===count-1?right+.10:right;
   const z0=back-.075,z1=back+depth+.075,lip=.15;
   for(const [label,lo,hi] of [['后沿',z0,z0+lip],['前沿',z1-lip,z1]]){
     put('rim','坛沿',label,a,b,lo,hi,y3,y4,'timberDark',as+' · 承托层');
   }
   const topXs=[a,b];
   if(s===0){put('rim','坛沿','北端沿',a,a+lip,z0+lip,z1-lip,y3,y4,'timberDark',as+' · 承托层');topXs[0]+=lip;}
   if(s===count-1){put('rim','坛沿','南端沿',b-lip,b,z0+lip,z1-lip,y3,y4,'timberDark',as+' · 承托层');topXs[1]-=lip;}
   // Tiny bevels make the removable top sections legible with no through gaps at the figures' feet.
   for(let row=0;row<3;row++){
     const step=(z1-z0-2*lip)/3,zz=z0+lip+row*step;
     put('top','坛面分区','顶面第'+(row+1)+'块',topXs[0],topXs[1],zz,zz+step,y3,y4,'timberDark',as+' · 承托层');
   }
 }
 K.notes.push({altar:{units:17,topY:y4,source:'现状佛坛形制及原有饰件定位。芯体、面层、承托和顶面按观察数字分区。'}});
}

// Orthogonal half-laps are part of the real mesh. Adjacent cells share vertices after
// welding, and a boundary quad is emitted only where timber borders an empty cell.
function lapSolid(K,key,X,Y,Z,occupied){return K.geometry(key,()=>{
 const pos=[],uv=[],quad=(a,b,c,d)=>{for(const v of [a,b,c,a,c,d]){pos.push(...v);uv.push(v[0]+.37*v[1],v[2]+v[1]);}};
 const nx=X.length-1,ny=Y.length-1,nz=Z.length-1;
 const has=(i,j,k)=>i>=0&&i<nx&&j>=0&&j<ny&&k>=0&&k<nz&&occupied(i,j,k);
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)for(let k=0;k<nz;k++)if(has(i,j,k)){
   const x=X[i],xx=X[i+1],y=Y[j],yy=Y[j+1],z=Z[k],zz=Z[k+1];
   if(!has(i-1,j,k))quad([x,y,z],[x,y,zz],[x,yy,zz],[x,yy,z]);
   if(!has(i+1,j,k))quad([xx,y,z],[xx,yy,z],[xx,yy,zz],[xx,y,zz]);
   if(!has(i,j-1,k))quad([x,y,z],[xx,y,z],[xx,y,zz],[x,y,zz]);
   if(!has(i,j+1,k))quad([x,yy,z],[x,yy,zz],[xx,yy,zz],[xx,yy,z]);
   if(!has(i,j,k-1))quad([x,y,z],[x,yy,z],[xx,yy,z],[xx,y,z]);
   if(!has(i,j,k+1))quad([x,y,zz],[xx,y,zz],[xx,yy,zz],[x,yy,zz]);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
});}
function notchedSlat(K,pitch,width,edge){
 const L=7*pitch,gap=.001; // segment joint over a bearer; 1 mm butt seam
 const Z=[-L/2+gap/2,L/2-gap/2];
 for(let k=0;k<=7;k++)for(const sign of [-1,1]){
   const c=-L/2+k*pitch+sign*(width/2+.0003);if(c>Z[0]&&c<Z[1])Z.push(c);
 }
 Z.sort((a,b)=>a-b);
 return lapSolid(K,'ceiling-lap-long:'+edge,[-width/2,0,width/2],[-width/2,0,width/2],Z,(i,j,k)=>{
   const mid=(Z[k]+Z[k+1])/2+L/2, distance=Math.abs(mid-Math.round(mid/pitch)*pitch);
   const seatedSide=edge==='left'?i===1:edge==='right'?i===0:true;
   return !j||!seatedSide||distance>width/2+.0003;
 });
}
function shoulderedCross(K,dx,width){
 const shoulder=(dx-width)/2,end=(dx-.001)/2;
 return lapSolid(K,'ceiling-lap-end:'+rounded(dx),[-end,-shoulder,shoulder,end],[-width/2,0,width/2],[-width/2,width/2],(i,j)=>Boolean(j)||i===1);
}

function buildCeiling(K,P){
 const axes=P.xs.slice(1,-1),halfZ=4.41,lineSet=Array.from({length:5},(_,i)=>-halfZ+i*halfZ/2);
 const cellsX=16,cellsZ=28,spacingZ=2*halfZ/cellsZ,member=.10,railTop=9.06,bearerTop=railTop-member;
 const supportTop=bearerTop-.14,shoulder=.233;
 const bearingName=(bay,row)=>'平闇第'+(bay+1)+'间 · 承枋'+(row+1);
 const padName=(axis,row)=>'平闇第'+(axis+1)+'柱缝 · 驼峰托'+(row+1);
 const slotName=(bay,col,band)=>'平闇第'+(bay+1)+'间 · 纵格'+(col+1)+'/'+(band+1);
 const evidence='按开间及承枋落点分材，方椽截面约十厘米。';
 for(let i=0;i<axes.length;i++)for(let row=0;row<5;row++){
   const x=axes[i],z=lineSet[row],edge=Math.abs(z)>4;
   // The end pads sit 75 mm inside the four-rafter beam end so both feet bear on timber.
   const footZ=edge?Math.sign(z)*(halfZ-.075):z;
   const u=Math.abs(footZ)/(2*halfZ);
   const topProfile=u<=.31?1.03:u<=.43?1.03-(u-.31)*.25:1-(u-.43)*(.08/.07);
   const foot=P.bracketTop-.33+.60*(topProfile)-.003;
   const h=supportTop-foot;
   const p=K.profile([[-.11,0],[.11,0],[.14,rounded(h*.65)],[.255,rounded(h*.8)],[.255,rounded(h)],[-.255,rounded(h)],[-.255,rounded(h*.8)],[-.14,rounded(h*.65)]],.18,0);
   innerPart(K,'ceiling','平闇柱缝承托','pad',{axis:i,row},'驼峰托下端落于四椽栿月梁，上端在柱缝处承接两侧分间承枋。','第'+(i+2)+'榀横向梁架 · 四椽栿月梁',p,'timberLight',[x,foot,footZ],padName(i,row),'平闇驼峰托');
 }
 for(let bay=0;bay<5;bay++){
   const x0=axes[bay],x1=axes[bay+1],span=x1-x0,origin=x0+shoulder,dx=(span-2*shoulder)/cellsX,group='内槽平闇 第'+(bay+1)+'间';
   function put(role,type,tag,w,h,d,x,y,z,material,coord,support,detail=evidence,geometry=null){
     return innerPart(K,'ceiling',group,role,{bay,...coord},detail,support,geometry||cutLengthBox(K,w,h,d),material,[x,y,z],tag,type);
   }
   for(let row=0;row<lineSet.length;row++)put('bearer','平闇承枋',bearingName(bay,row),span-.001,.14,.20,(x0+x1)/2,supportTop+.07,lineSet[row],'timber',{row},padName(bay,row)+' / '+padName(bay+1,row));
   for(let col=0;col<=cellsX;col++)for(let band=0;band<4;band++){
     put('long','平闇纵格',slotName(bay,col,band),member,member,lineSet[band+1]-lineSet[band]-.001,origin+col*dx,bearerTop+member/2,(lineSet[band]+lineSet[band+1])/2,'timberDark',{col,band},bearingName(bay,band)+' / '+bearingName(bay,band+1),'驼峰与承枋托起分段纵格。交点削去上半部以承短横格半搭头，槽口为解释性建模。',notchedSlat(K,spacingZ,member,col===0?'left':col===cellsX?'right':'both'));
   }
   for(let col=0;col<cellsX;col++){
     const x=origin+(col+.5)*dx;
     for(let row=0;row<=cellsZ;row++){
       const band=Math.min(3,Math.floor(row/7));
       put('cross','平闇横格',group+' · 短横格'+(col+1)+'/'+(row+1),dx-member,member,member,x,bearerTop+member/2,-halfZ+row*spacingZ,'timber',{col,row},slotName(bay,col,band)+' / '+slotName(bay,col+1,band),'短横格下半身止于纵格侧面，上半部搭头压在纵格实槽底面；深五厘米的半搭槽为解释性推定。',shoulderedCross(K,dx,member));
     }
     for(let row=0;row<cellsZ;row++){
       const band=Math.floor(row/7);
       put('panel','平闇板',group+' · 平闇板'+(col+1)+'/'+(row+1),dx-.004,.045,spacingZ-.004,x,railTop+.0225,-halfZ+(row+.5)*spacingZ,'timberLight',{col,row},slotName(bay,col,band)+' / '+slotName(bay,col+1,band),'薄板四边搭在格条顶面；相邻板留四毫米分缝，板底与格顶共用标高。');
     }
   }
 }
 // Boards over the four intermediate frames span between adjacent bay-edge laths.
 // Split at the measured coordinates of struts and diagonal braces crossing the panel plane.
 const reservations=[[-3.846,-3.454],[-2.978,-2.592],[2.592,2.978],[3.454,3.846]];
 for(let axis=1;axis<axes.length-1;axis++){
   for(let row=0;row<cellsZ;row++){
     const start=-halfZ+row*spacingZ+.002,end=start+spacingZ-.004;
     let intervals=[[start,end]];
     for(const [a,b] of reservations){intervals=intervals.flatMap(([lo,hi])=>[[lo,Math.min(a,hi)],[Math.max(b,lo),hi]].filter(([l,h])=>h-l>.012));}
     for(const [piece,[lo,hi]] of intervals.entries()){
       const length=hi-lo,group='平闇第'+(axis+1)+'柱缝',band=Math.floor(row/7);
       innerPart(K,'ceiling',group,'axial',{axis,row,piece},'柱缝盖板在两侧边格承托，遇蜀柱与托脚处截短，留出可穿过天花的孔口。',slotName(axis-1,cellsX,band)+' / '+slotName(axis,0,band),cutLengthBox(K,shoulder*2-.004,.045,length),'timberLight',[axes[axis],railTop+.0225,(lo+hi)/2],group+' · 避梁盖板'+(row+1)+'/'+(piece+1),'柱缝盖板');
     }
   }
 }
 K.notes.push({ceiling:{bays:5,gridCellsPerBay:[16,28],panelBottom:railTop,allowance:'承托、格条、板面按月梁和已建跨层短柱定位；柱缝留口用于模型避让。斜峻脚边顶及八角小井未在本区复原。'}});
}

// Append fittings after the other systems so the previous part IDs remain stable.
window.buildDoorFittings = function (K) {
  const plate = K.cylinder(.050,.050,.008,24);
  const pin = K.cylinder(.011,.011,.018,16);
  const keeper = K.geometry('eye-for-door-ring', () => new THREE.TorusGeometry(.039,.007,12,32));
  for (const ring of K.parts.filter(p => p.type === '门环')) {
    const {assembly,base} = ring;
    const board = K.parts.filter(p => p.assembly === assembly && p.type === '门板')
      .sort((a,b) => Math.abs(a.base.x-base.x)-Math.abs(b.base.x-base.x))[0];
    const y = base.y + .103;
    const add = (geometry,type,z,rotation,support) => K.add(geometry,'metal',[base.x,y,z],rotation,null,{
      name:assembly+' '+type, layer:'walls', assembly, type, support,
      description:'门环挂在与环面垂直的系环中，销根和垫片接回门板。隐藏连接的尺寸为拆解展示推定。',
      evidence:'连接构造为模型推定，未取得实物五金背面测量。'
    });
    const back = add(plate,'环座垫片',8.889,[Math.PI/2,0,0],board.name);
    const shank = add(pin,'环座销',8.8965,[Math.PI/2,0,0],back.name);
    const eye = add(keeper,'门环系环',base.z,[0,Math.PI/2,0],shank.name);
    ring.support = eye.name;
    ring.meta.support = eye.name;
  }
  // The side elevation is a continuous rendered wall across the three middle columns.
  // These facing strips bridge the digital bay boundaries behind the surface.
  for(const sign of [-1,1])for(const z of [-4.41,0,4.41]){
    const assembly=(sign>0?'南':'北')+'山墙',faceName=assembly+' 柱位墙面 '+z;
    for(const [y,h,material,label] of [[4.265,3.29,'wallRed','上墙'],[1.87,1.50,'plaster','墙裙']]){
      K.add(K.box(.06,h,.50,.001),material,[sign*17.29,y,z],null,null,{
        name:faceName+' '+label,layer:'walls',type:'墙面接缝',assembly,
        support:assembly,evidence:'梁思成第三图及2025年中新社侧面照片显示连贯山墙；此条为数字分间边界的面层。',
        description:'山墙在中间柱位连续收面，角柱保留外露。面层划分用于模型分件，接缝位置为推定。'
      });
    }
  }
  const P=FOGUANG_PLAN, evidence='梁思成《记五台山佛光寺建筑》门窗及第三图；位置形制有据，窗尺度和侧窗棂数按图推定。';
  const timber=(name,type,assembly,w,h,d,position,support)=>K.add(K.box(w,h,d,.002),'timberDark',position,null,null,{
    name,type,layer:'walls',assembly,support,evidence,description:evidence
  });
  // Add the missing second and third middle rails in place, aligned with nail rows.
  for(const rail of K.parts.filter(p=>p.type==='门带'&&p.name.endsWith(' 背带 0'))){
    const width=rail.geometry.boundingBox.max.x-rail.geometry.boundingBox.min.x;
    [3.21,3.99].forEach((y,j)=>timber(rail.assembly+' 背带 '+(j+3),'门带',rail.assembly,width,.14,.11,[rail.base.x,y,8.75],rail.assembly+' 门板'));
  }
  for(const i of [0,6]){
    const span=P.xs[i+1]-P.xs[i]-.83,assembly='西立面 第'+(i+1)+'间';
    timber(assembly+' 承棂串','承棂串',assembly,span-.08,.085,.12,[(P.xs[i]+P.xs[i+1])/2,3.80,8.83],assembly+' 直棂');
  }
  for(const sign of [-1,1]){
    const assembly=(sign>0?'南':'北')+'山墙 后间高窗',x=sign*17.09,z=-6.615;
    for(const edge of [-1,1]){
      timber(assembly+' 窗立颊 '+edge,'高窗立颊',assembly,.19,1.70,.12,[x,4.91,z+edge*(3.55/2-.06)],assembly+' 窗下串');
      timber(assembly+(edge>0?' 窗额':' 窗下串'),edge>0?'高窗窗额':'高窗下串',assembly,.19,.12,3.31,[x,4.91+edge*(1.70/2-.06),z],(sign>0?'南':'北')+'山墙 第1间');
    }
    const usable=3.31;
    for(let i=0;i<21;i++)timber(assembly+' 直棂 '+(i+1),'高窗直棂',assembly,.10,1.46,.045,
      [x,4.91,z-usable/2+(i+.5)*usable/21],assembly+' 窗下串');
    timber(assembly+' 承棂串','承棂串',assembly,.12,.07,usable,[x,4.91,z],assembly+' 直棂');
  }

};

window.FoguangInnerDetail={
  ceiling(K){return K.parts.filter(p=>{
    const d=p.meta.detail;if(d?.system!=='ceiling')return false;
    // Middle bay, from the third to the fourth bearer: an entire legible grid section.
    if(d.role==='pad')return [2,3].includes(d.axis)&&[2,3].includes(d.row);
    if(d.role==='axial')return false;
    if(d.bay!==2)return false;
    if(d.role==='bearer')return [2,3].includes(d.row);
    if(d.role==='long')return d.band===2;
    return d.row>=14&&d.row<(d.role==='cross'?22:21);
  });},
  altar(K){return K.parts.filter(p=>{
    const detail=p.meta.detail;
    if(detail?.system==='altar')return detail.section>=7&&detail.section<=9;
    return /^佛坛束腰 第(8|9|10)格$/.test(p.assembly);
  });},
  offset(p){
    const d=p.meta.detail;
    if(d?.system==='ceiling'){
      const heights={pad:0,bearer:.34,long:.79,cross:1.21,panel:1.76,axial:1.76};
      return new THREE.Vector3(p.base.x*.27,heights[d.role],(p.base.z-1.1025)*.38);
    }
    const heights={foot:0,core:.43,face:.43,seat:.89,rim:1.38,top:1.90};
    if(d?.system==='altar')return new THREE.Vector3(p.base.x*.45,heights[d.role],(p.base.z+1.48)*.35);
    return new THREE.Vector3(p.base.x*.45,.53,(p.base.z+1.48)*.35+.46);
  }
};
})();
