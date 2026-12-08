/* Baima: 3 Buddhas, 2 guardians, 18 seated arhats; photo-informed interpretation. */
(function(){'use strict';
window.buildHallSculptures=function(R,P){
 if(R._hallSculpturesReport)return R._hallSculpturesReport;
 const G=window.HallSculptureGeometry;if(!G)throw Error('雕塑几何库未加载');
 const T=THREE,start=R.parts.length,figures=[],contacts=[],joints=[],attachments=[],centerCache=new Map(),geoCache=new Map();
 const evidence='三佛、二天将、十八罗汉的分组依据白马寺政务介绍和室内照片。暗铜金与旧金色、佛龛位置参照现状，姿态、脸貌、衣纹、座形和比例为解释性建模，非原像扫描。';
 const floor=P.interiorSupportY||1.89,altar=R.parts.find(p=>p.name==='佛坛·旧金上枋');
 const geo=(key,fn)=>{if(!geoCache.has(key))geoCache.set(key,fn());return geoCache.get(key);};
 const V=a=>new T.Vector3(...a), qEuler=a=>new T.Quaternion().setFromEuler(new T.Euler(...a));
 // Loft/sweep cap vertices need a crease where a sharp end meets its curved
 // skin. Split only geometries whose averaged normals oppose an incident face.
 function creaseRepair(g){
  const p=g.attributes.position,n=g.attributes.normal,idx=g.index,count=idx?idx.count:p.count,faces=[],at=Array.from({length:p.count},()=>[]);let bad=false;
  for(let i=0;i<count;i+=3){const ids=[0,1,2].map(k=>idx?idx.getX(i+k):i+k),a=new T.Vector3().fromBufferAttribute(p,ids[0]),b=new T.Vector3().fromBufferAttribute(p,ids[1]),c=new T.Vector3().fromBufferAttribute(p,ids[2]),fn=b.sub(a).cross(c.sub(a)).normalize();faces.push(fn);for(const k of ids){at[k].push(i/3);if(n&&fn.dot(new T.Vector3().fromBufferAttribute(n,k))<-.0001)bad=true;}}
  if(!bad)return g;
  const out=idx?g.toNonIndexed():g.clone(),normals=[];
  for(let i=0;i<count;i++){const v=idx?idx.getX(i):i,fn=faces[Math.floor(i/3)],sum=new T.Vector3();for(const j of at[v])if(faces[j].dot(fn)>.5)sum.add(faces[j]);sum.normalize();normals.push(sum.x,sum.y,sum.z);}out.setAttribute('normal',new T.Float32BufferAttribute(normals,3));return out;
 }
 function centered(g){if(centerCache.has(g))return centerCache.get(g);g.computeBoundingBox();const c=g.boundingBox.getCenter(new T.Vector3()),out={geometry:creaseRepair(g).clone().translate(-c.x,-c.y,-c.z),center:c};centerCache.set(g,out);return out;}

 function orient(direction,palm=[0,0,1]){const y=V(direction).normalize(),z=V(palm).addScaledVector(y,-V(palm).dot(y)).normalize(),x=new T.Vector3().crossVectors(y,z).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));}
 function worldBounds(p){p.geometry.computeBoundingBox();return p.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().compose(p.position,p.quaternion,p.scale));}
 // A closed thin garment slab follows the actual robe mesh at every sample,
 // including its sculpted folds. Its rear skin sits inside the robe by 2 mm.
 function surfaceRibbon(surface,points,widths,thickness=.025){
  const curve=new T.CatmullRomCurve3(points.map(V),false,'centripetal'),verts=[],faces=[],steps=points.length>2?36:20,cross=6;
  const at=(side,j,k)=>side*(steps+1)*(cross+1)+j*(cross+1)+k;
  for(let side=0;side<2;side++)for(let j=0;j<=steps;j++){
   const t=j/steps,c=curve.getPoint(t),v=curve.getTangent(t),n=new T.Vector3(-v.y,v.x,0).normalize(),f=t*(widths.length-1),i=Math.min(widths.length-2,Math.floor(f)),w=widths[i]+(widths[i+1]-widths[i])*(f-i);
   for(let k=0;k<=cross;k++){const p=c.clone().addScaledVector(n,(k/cross-.5)*w),z=surface(p.x,p.y,c.z);verts.push([p.x,p.y,z+(side?Math.max(points.length>2?.018:.015,thickness):-.006)]);}
  }
  for(let side=0;side<2;side++)for(let j=0;j<steps;j++)for(let k=0;k<cross;k++){const f=[at(side,j,k),at(side,j+1,k),at(side,j+1,k+1),at(side,j,k+1)];faces.push(side?f:[f[0],f[3],f[2],f[1]]);}
  for(let j=0;j<steps;j++){faces.push([at(0,j+1,0),at(1,j+1,0),at(1,j,0),at(0,j,0)]);faces.push([at(1,j,cross),at(1,j+1,cross),at(0,j+1,cross),at(0,j,cross)]);}
  for(let k=0;k<cross;k++){faces.push([at(1,0,k),at(1,0,k+1),at(0,0,k+1),at(0,0,k)]);faces.push([at(0,steps,k+1),at(1,steps,k+1),at(1,steps,k),at(0,steps,k)]);}
  return G.mesh(verts,faces);
 }
 function contact(a,b){contacts.push({a:a.name,b:b.name,axis:'y',expectedGap:0,tolerance:.006});}
 function figure(d){
  const anchor=[d.x,d.floor??floor,d.z],fq=qEuler([0,d.yaw||0,0]),s=d.scale||1,names=[],hands=[],feet=[];
  const mappedY=y=>d.role==='principal'?.98+(y-.56)*.86:y;
  const world=a=>V([a[0],mappedY(a[1]),a[2]]).multiplyScalar(s).applyQuaternion(fq).add(V(anchor)).toArray();
  const fig={id:d.id,name:d.name,role:d.role,pose:d.pose,anchor,front:V([0,0,1]).applyQuaternion(fq).toArray(),parts:names,handParts:hands,footParts:feet,headPart:null,evidence};
  function part(suffix,g,component,material,local=[0,0,0],rotation=null){
   const c=centered(g),q=rotation||new T.Quaternion(),lp=c.center.clone().applyQuaternion(q).add(V(local)),ys=d.role==='principal'&&component!=='base'?.86:1;if(ys!==1)lp.y=mappedY(lp.y);const p=lp.multiplyScalar(s).applyQuaternion(fq).add(V(anchor));
   const out=R.part({name:d.name+'·'+suffix,category:'statues',level:4,geometry:ys===1?c.geometry:c.geometry.clone().applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(q)).scale(1,ys,1),position:p.toArray(),scale:[s,s,s],material:d.role==='guardian'?({'sculptGold':'guardianMetal','sculptGreen':'guardianPatina','sculptIvory':'guardianMetal','sculptOchre':'sculptRobeGold','sculptRed':'sculptRobeCopper'}[material]||material):material,description:evidence});out.quaternion.copy(fq);if(ys===1)out.quaternion.multiply(q);
   out.interiorAssembly={system:'sculpture',module:d.name,layer:component,anchor:anchor.slice(),front:fig.front.slice()};
   out.sculptureAssembly={figureId:d.id,figureName:d.name,role:d.role,component,pose:d.pose,anchor:anchor.slice(),front:fig.front.slice(),evidence};names.push(out.name);return out;
  }
  const seated=['principal','seatedBodhisattva','laterBuddha','offeringChild','arhat'].includes(d.role),guardian=d.role==='guardian',child=d.role==='offeringChild',disciple=['disciple','arhat'].includes(d.role),bodhi=d.role==='standingBodhisattva'||d.role==='seatedBodhisattva';
  const robe=d.robe||((disciple||seated)?'sculptOchre':'sculptRed'),skin='sculptBronze';
  let base,body,lowerRobe=null,neck,headCenter,headSize,bodyBase=seated?.56:.16;
  if(seated){
   base=part(d.role==='arhat'?'罗汉低台座':'须弥莲座连续座身',geo('seated base '+d.role,()=>G.revolve(d.role==='arhat'?[[0,1.08],[.06,1.14],[.15,1.14],[.20,1.04],[.50,1.04],[.56,1.08]]:[[0,.93],[.06,1.05],[.13,1.10],[.30,1.15],[.60,1.19],[.84,1.18],[.92,1.18],[.98,1.13]],48)),'base','sculptRobeGold');
   if(d.role==='principal'){
    const petalGeo=geo('dense lotus petal',()=>G.loft([{y:0,rx:.012,rz:.012},{y:.055,rx:.083,rz:.045},{y:.13,rx:.100,rz:.060},{y:.21,rx:.070,rz:.044},{y:.29,rx:0,rz:0}],{segments:16,steps:3}));
    const rows=[{y:.10,r:1.09,n:30},{y:.26,r:1.115,n:32},{y:.42,r:1.15,n:34},{y:.58,r:1.16,n:34},{y:.74,r:1.145,n:34}];
    for(let row=0;row<rows.length;row++){const rr=rows[row];for(let i=0;i<rr.n;i++){const a=(i+(row%2)*.5)*Math.PI*2/rr.n;const pp=part('莲座第'+(row+1)+'层覆叠莲瓣'+(i+1),petalGeo,'base',i%7===0?'sculptBronze':'sculptRobeGold',[Math.sin(a)*rr.r,row===4?.69:rr.y,Math.cos(a)*rr.r],qEuler([0,a,0]).multiply(qEuler([.07,0,0])));pp.supportedBy=base.name;}}
    part('莲座顶口压边',geo('lotus rim',()=>new T.TorusGeometry(1.15,.032,8,72)),'base','sculptRobeGold',[0,.955,0],qEuler([Math.PI/2,0,0]));
   }
   body=part('结跏趺坐连续衣袍',geo('seated robe '+d.role,()=>{
    const g=G.loft([{y:0,rx:1.10,rz:.66},{y:.16,rx:1.25,rz:.72},{y:.40,rx:1.18,rz:.68},{y:.66,rx:.78,rz:.49},{y:1.12,rx:.61,rz:.41},{y:1.91,rx:.67,rz:.42},{y:2.05,rx:.49,rz:.32},{y:2.18,rx:.23,rz:.22},{y:2.25,rx:.18,rz:.18}],{segments:80,steps:9,folds:{count:14,amplitude:.035,phase:.2}}).clone(),pos=g.attributes.position;
    // Garment folds belong to the actual closed robe skin, not thin floating ribbons.
    for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),front=Math.max(0,z/(Math.hypot(x,z)||1)),env=Math.sin(Math.PI*Math.max(0,Math.min(1,(y-.35)/1.5)));if(y>.35&&y<1.85&&front>0){const wave=Math.cos((y+.20*Math.max(0,1-x*x/.75))*32);pos.setZ(i,z+.025*env*front**3*wave);}}
    g.computeVertexNormals();return g;
   }),'robe',robe,[0,bodyBase,0]);
   contact(base,body);
   neck=part('颈部过渡',geo('seated neck',()=>G.loft([{y:0,rx:.18,rz:.18},{y:.10,rx:.17,rz:.18},{y:.25,rx:.18,rz:.17}],{segments:24,steps:2})),'body',skin,[0,bodyBase+2.18,0]);
   headCenter=[0,bodyBase+2.70,0];headSize={width:child?.70:.54,height:.87,depth:child?.60:.50};
  }else{
   base=part('脚下台座',geo(guardian?'guardian base':'standing base',()=>G.revolve([[0,guardian?.43:.31],[.035,guardian?.48:.35],[.12,guardian?.48:.35],[.16,guardian?.43:.32]],24)),'base','stone');
   const shoe=geo(guardian?'guardian boot':'cloth shoe',()=>G.loft([{y:0,rx:.105,rz:.21,cz:.06},{y:.04,rx:.13,rz:.25,cz:.09},{y:.12,rx:.12,rz:.22,cz:.065},{y:guardian?.30:.22,rx:.075,rz:.12}],{segments:20,steps:2}));
   for(let side of [-1,1]){const foot=part((side<0?'右':'左')+'足履',shoe,'body',guardian?'sculptHair':'sculptOchre',[side*(guardian?.17:.12),.16,0]);feet.push(foot.name);contact(base,foot);}
   const sections=guardian?[{y:.26,rx:.29,rz:.24},{y:.48,rx:.38,rz:.26},{y:.73,rx:.34,rz:.25},{y:1.04,rx:.29,rz:.24},{y:1.44,rx:.44,rz:.28},{y:1.72,rx:.47,rz:.28},{y:1.91,rx:.27,rz:.20},{y:2.07,rx:.135,rz:.13}]:[{y:.23,rx:.30,rz:.23},{y:.42,rx:.34,rz:.25,cx:.025},{y:.78,rx:.29,rz:.22,cx:-.025},{y:1.10,rx:.25,rz:.20,cx:-.02},{y:1.43,rx:.30,rz:.22},{y:1.67,rx:.36,rz:.23},{y:1.81,rx:.25,rz:.18},{y:1.98,rx:.12,rz:.12}];
   if(bodhi){
    const lower=[{y:.23,rx:.30,rz:.23},{y:.42,rx:.34,rz:.25,cx:.025},{y:.78,rx:.29,rz:.22,cx:-.025},{y:1.10,rx:.25,rz:.20,cx:-.02},{y:1.40,rx:.30,rz:.22}];
    lowerRobe=part('腰下连续红裙',geo('bodhi lower robe',()=>{
     const g=G.loft(lower,{segments:64,steps:4,folds:{count:16,amplitude:.035,phase:0}}).clone(),p=g.attributes.position;
     // The last five rings fade the clay pleats to the identical smooth waist
     // section used by the separate exposed chest.
     for(let j=15;j<=20;j++){let cx=0,cz=0;for(let k=0;k<96;k++){cx+=p.getX(j*96+k)/96;cz+=p.getZ(j*96+k)/96;}for(let k=0;k<96;k++){const i=j*96+k,a=k*Math.PI*2/96,wave=Math.cos(16*a+.38*Math.sin(j/20*Math.PI)),amp=.035*(.65+.35*Math.sin(j/20*Math.PI)),m=(1+amp*(1-(j-15)/5)*wave)/(1+amp*wave);p.setX(i,cx+(p.getX(i)-cx)*m);p.setZ(i,cz+(p.getZ(i)-cz)*m);}}g.computeVertexNormals();return g;
    }),'robe',robe);
    // Shared section at y=1.40 is a real partition; no hidden full-height solid.
    const upper=[{y:1.40,rx:.30,rz:.22},{y:1.61,rx:.32,rz:.23},{y:1.74,rx:.36,rz:.23},{y:1.81,rx:.31,rz:.205},{y:1.86,rx:.20,rz:.15},{y:1.91,rx:.12,rz:.12}];
    body=part('裸露上胸连续塑形',geo('bodhi upper torso',()=>G.loft(upper,{segments:64,steps:4})),'body',skin);contact(lowerRobe,body);
   }else{body=part(guardian?'甲袍连续躯体':'长裙连续袍体',geo('standing robe '+guardian+' '+disciple,()=>G.loft(sections,{segments:64,steps:4,folds:{count:disciple?12:16,amplitude:guardian?.025:.045,phase:disciple?.4:0}})),'robe',robe);}

   neck=part('颈部过渡',geo('standing neck '+guardian,()=>G.loft([{y:0,rx:guardian?.135:.12,rz:.12},{y:.12,rx:.115,rz:.12},{y:.23,rx:.12,rz:.12}],{segments:20,steps:2})),'body',skin,[0,guardian?1.99:bodhi?1.87:1.91,0]);
   headCenter=[0,guardian?2.34:2.19,0];headSize={width:guardian?.40:.33,height:guardian?.59:.48,depth:guardian?.36:.32};
  }
  const support=d.role==='arhat'?R.parts.find(p=>p.name===(d.x<0?'西':'东')+'罗汉长台面'):d.role==='guardian'?R.parts.find(p=>p.name===(d.x<0?'西':'东')+'天将座顶'):altar;if(support)contact(support,base);
  const hq=qEuler([0,0,d.smile?.075:d.faceTilt||0]);
  const fv=G.face({...headSize,variant:guardian?'disciple':disciple?'disciple':bodhi||child?'bodhisattva':'buddha',smile:!!d.smile,age:d.age||'elder',segments:d.role==='principal'||d.smile?72:48,rings:d.role==='principal'||d.smile?64:40});
  for(let i=0;i<fv.length;i++){const a=fv[i],p=part(a.suffix,a.geometry,'head',a.material==='sculptSkin'?skin:a.material,headCenter,hq);if(i===0)fig.headPart=p.name;}
  joints.push({a:neck.name,b:fig.headPart,point:world([0,headCenter[1]-headSize.height/2+.10,0]),radius:(seated?.20:.14)*s,kind:'neck'});
  attachments.push({a:body.name,b:neck.name,kind:'neck-root',allowedDepth:.08*s});
  // The cap begins inside the cranial skin; its smooth hairline cannot become
  // a detached dark fringe. Low paired child buns distinguish the four children.
  if(!disciple){
   const rw=headSize.width*.50,rd=headSize.depth*.50;
   const hair=G.loft([{y:headSize.height*.14,rx:rw*.96,rz:rd*.98},{y:headSize.height*.19,rx:rw*.975+.018,rz:rd*.995+.018},{y:headSize.height*.28,rx:rw*.92+.018,rz:rd+.018},{y:headSize.height*.39,rx:rw*.76+.018,rz:rd*.90+.018},{y:headSize.height*.47,rx:rw*.43+.018,rz:rd*.55+.018},{y:headSize.height*.53,rx:0,rz:0}],{segments:64,steps:4,folds:{count:seated&&!bodhi?18:9,amplitude:.010}});
   if(['principal','laterBuddha'].includes(d.role)){
    const g=hair.clone(),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(x,z),v=(y/headSize.height-.14)/.39,rad=Math.hypot(x,z);if(rad>.0001){const q=.011*(.5+.5*Math.cos(a*18+Math.floor(v*5)*Math.PI))*(.5+.5*Math.cos(v*Math.PI*10))*Math.sin(Math.PI*Math.max(0,Math.min(1,v)));p.setXYZ(i,x*(1+q/rad),y,z*(1+q/rad));}}g.computeVertexNormals();part('贴头螺发团纹',g,'crown','sculptHair',[0,headCenter[1],0]);
   }else part('贴头发冠连续发纹',hair,'crown','sculptHair',[0,headCenter[1],0]);

   const bun=G.loft([{y:0,rx:rw*.35,rz:rd*.37},{y:.065,rx:rw*.43,rz:rd*.46},{y:.15,rx:rw*.30,rz:rd*.33},{y:.20,rx:0,rz:0}],{segments:48,steps:3,folds:{count:9,amplitude:.035}});
   if(child)for(const side of [-1,1])part((side<0?'右':'左')+'低童髻',bun,'crown','sculptHair',[side*rw*.75,headCenter[1]+headSize.height*.32,-.05],qEuler([0,0,-side*.45]));
   else part(guardian?'兜鍪顶结':seated&&!bodhi?'肉髻':'高髻',guardian?bun.clone().scale(.75,.7,.75):bun,'crown',guardian?'sculptGold':'sculptHair',[0,headCenter[1]+headSize.height*.43,-.035]);
  }
  // Curved sleeves have a continuous centreline from shoulder to wrist; hands
  // share that wrist datum and orient their palm plane independently.
  function arm(side,wrist,dir,palm,gesture){
   const shoulder=seated?[side*.40,bodyBase+1.86,0]:[side*(guardian?.21:.16),guardian?1.64:bodhi?1.72:1.57,0];
   const c1=[shoulder[0]+side*(seated?.18:guardian?.22:.20),shoulder[1]-.15,.05],c2=[side*(seated?.70:guardian?.56:.47),Math.min(shoulder[1]-(seated?.85:guardian?.75:.63),wrist[1]-.12),wrist[2]*.72];
   // A wide cubic elbow arc cannot double back at a Catmull interpolation
   // knot. Samples retain a gentle departure from the shoulder and wrist.
   const curve=new T.CubicBezierCurve3(V(shoulder),V(c1),V(c2),V(wrist)),pts=Array.from({length:17},(_,i)=>curve.getPoint(i/16).toArray());
   const radius=seated?[[.16,.13],[.19,.14],[.16,.115],[.085,.065]]:guardian?[.18,.16,.115,.09]:bodhi?[.102,.10,.080,.055]:[.145,.13,.09,.058];
   const sleeve=part((side<0?'右':'左')+'袖臂连续塑形',G.sweep(pts,radius,{segments:16,steps:40,safeRadius:true}),bodhi?'body':'robe',bodhi?skin:robe);
   const q=orient(dir,palm),w=seated?.21:guardian?.17:.14,l=seated?.35:guardian?.27:.23,th=seated?.075:.048;
   const hand=part((side<0?'右':'左')+'手掌五指',G.hand({width:w,length:l,thickness:th,gesture,side}), 'hand',skin,V(wrist).addScaledVector(V(dir).normalize(),-.014).toArray(),q);hands.push(hand.name);
   joints.push({a:sleeve.name,b:hand.name,point:world(wrist),radius:(seated?.13:.095)*s,kind:'wrist'});
   attachments.push({a:body.name,b:sleeve.name,kind:'shoulder-root',allowedDepth:(seated?.22:.16)*s});
   if(bodhi){const cuff=geo('cuff '+w,()=>new T.TorusGeometry(w*.52,.018,8,20));part((side<0?'右':'左')+'腕钏',cuff,'jewelry','sculptGold',V(wrist).addScaledVector(V(dir).normalize(),-.045).toArray(),q.clone().multiply(qEuler([Math.PI/2,0,0])));}
  }
  if(seated){
   if(d.pose==='joined-palms'){arm(-1,[-.023,bodyBase+1.28,.51],[0,1,0],[1,0,0],'prayer');arm(1,[.023,bodyBase+1.28,.51],[0,1,0],[-1,0,0],'prayer');}
   else if((child||d.role==='arhat')&&d.pose==='seated-question'){arm(-1,[-.22,bodyBase+.65,.67],[1,0,0],[0,1,0],'relaxed');arm(1,[.55,bodyBase+2.06,.35],[.1,1,0],[0,0,1],'open');}
   else if((child||d.role==='arhat')&&d.pose==='seated-thought'){arm(-1,[-.22,bodyBase+1.80,.39],[0,1,0],[0,0,1],'relaxed');arm(1,[.26,bodyBase+.62,.68],[-1,0,0],[0,1,0],'relaxed');}
   else if((child||d.role==='arhat')&&d.pose==='seated-leaning'){arm(-1,[-.55,bodyBase+.70,.68],[.7,-.4,0],[0,0,1],'relaxed');arm(1,[.73,bodyBase+.28,.64],[0,-1,0],[0,0,1],'relaxed');}
   else if(d.pose==='meditation'||d.pose==='seated-calm'||d.role==='laterBuddha'){arm(-1,[-.25,bodyBase+.66,.66],[1,0,0],[0,1,0],'relaxed');arm(1,[.25,bodyBase+.70,.67],[-1,0,0],[0,1,0],'relaxed');}
   else{arm(-1,[-.54,bodyBase+1.47,.47],[0,1,0],[0,0,1],'open');arm(1,[.31,bodyBase+.78,.64],[-.7,.7,0],[0,0,1],'relaxed');}
  }else if(d.pose==='guardian-sword'){
   arm(-1,[-.25,1.02,.46],[.2,1,0],[0,0,1],'relaxed');arm(1,[.08,1.72,.46],[.3,.9,0],[0,0,1],'relaxed');
   const blade=R.extrude([[-.055,0],[.055,0],[.075,1.48],[0,1.82],[-.075,1.48]],.045,.006),q=orient([.68,1.5,0]);
   part('斜持长剑刃',blade,'jewelry','sculptIvory',[-.38,.72,.48],q);
   part('长剑木质剑柄',G.sweep([[-.48,.50,.48],[-.38,.72,.48]],.045,{segments:12,steps:4}),'jewelry','sculptHair');
   part('剑格',R.box(.35,.06,.09,.012),'jewelry','sculptGold',[-.38,.72,.48],q);
  }else if(d.pose==='guardian-down-palm'){
   arm(-1,[-.55,1.19,.38],[0,-1,0],[0,0,1],'open');arm(1,[.30,1.48,.31],[-.2,.9,0],[0,0,1],'relaxed');
  }else if(d.pose==='guardian-crossed'){
   arm(-1,[.03,1.41,.45],[.8,.5,0],[0,0,1],'relaxed');arm(1,[-.11,1.49,.49],[-.8,.5,0],[0,0,1],'relaxed');
  }else if(d.pose==='joined-palms'){
   arm(-1,[-.022,1.29,.44],[0,1,0],[1,0,0],'prayer');arm(1,[.022,1.29,.44],[0,1,0],[-1,0,0],'prayer');
  }else if(d.pose==='offering'){
   arm(-1,[-.13,1.10,.40],[.7,.25,.3],[0,1,0],'relaxed');arm(1,[.13,1.10,.40],[-.7,.25,.3],[0,1,0],'relaxed');
   part('供养盘',geo('offering bowl',()=>G.revolve([[0,.19],[.025,.24],[.06,.25],[.085,.23]],24)),'jewelry','sculptGold',[0,1.25,.43]);
  }else if(d.pose==='raised-palm'||d.pose==='guardian-watch'){
   arm(-1,[-.48,1.46,.36],[0,1,0],[0,0,1],'open');arm(1,[.34,.84,.31],[-.2,-.9,.1],[0,0,1],'relaxed');
  }else{
   arm(-1,[-.37,.82,.25],[0,-1,0],[0,0,1],'relaxed');arm(1,[.25,1.17,.35],[-.3,.8,.1],[0,0,1],'open');
  }
  // Ray samples of the authored robe anchor every raised garment edge and
  // necklace. Their rear skins embed slightly in the clay surface.
  const robeMeshes=[body,...(lowerRobe?[lowerRobe]:[])].map(p=>{const m=new T.Mesh(p.geometry);m.position.copy(p.position);m.quaternion.copy(p.quaternion);m.scale.copy(p.scale);m.updateMatrixWorld(true);return m;});
  const frontAt=(x,y,fallback=0)=>{
   const shoot=(xx,yy)=>{const ray=new T.Raycaster(V(world([xx,yy,3])),V([0,0,-1]).applyQuaternion(fq)),hits=ray.intersectObjects(robeMeshes,false);return hits.length?Math.round(V(hits[0].point.toArray()).sub(V(anchor)).applyQuaternion(fq.clone().invert()).divideScalar(s).z*1e8)/1e8:null;};
   let z=shoot(x,y);if(z!==null)return z;
   // At silhouette samples, approach the nearest valid surface instead of
   // jumping to a constant-depth fallback that would tear the thin garment.
   for(let k=1;k<=32;k++){z=shoot(x*(1-k/32),y);if(z!==null)return z;}
   return fallback;
  };
  const drape=(suffix,points,widths,material=robe,thick=.035)=>part(suffix,geo(JSON.stringify(['drape',seated,guardian,bodhi,disciple,points,widths,thick]),()=>surfaceRibbon(frontAt,points,widths,thick)),'robe',material);
  if(seated){
   // Broad diagonal thigh drapes root in the hip and overlap like folded legs.
   for(const side of [-1,1]){const points=[[side*1.03,bodyBase+.27,.28],[side*.75,bodyBase+.48,.56],[side*.23,bodyBase+.47,.68],[-side*.54,bodyBase+.27,.57]];
    part((side<0?'下':'上')+'盘腿袍褶',G.sweep(points,[[.20,.19],[.23,.22],[.20,.19],[.13,.13]],{segments:24,steps:36}),'robe',robe);}
   drape('右肩宽扁袈裟衣缘',[[-.38,bodyBase+1.83,.22],[-.32,bodyBase+1.47,.4],[.05,bodyBase+1.02,.43],[.59,bodyBase+.49,.64]],[.15,.17,.15,.10],d.robeEdge||robe,.028);
   drape('左肩搭肩衣片',[[.38,bodyBase+1.83,.23],[.30,bodyBase+1.43,.42],[.16,bodyBase+1.10,.44]],[.15,.18,.13],robe,.028);

  }else if(!guardian&&!bodhi){
   drape('右搭肩宽衣缘',[[-.27,1.72,.13],[-.16,1.43,.23],[.08,1.12,.2],[.21,.40,.24]],[.10,.12,.13,.08],d.robeEdge||robe,.020);
   drape('左搭肩衣缘',[[.26,1.72,.14],[.14,1.36,.25],[-.09,1.02,.22],[-.22,.32,.24]],[.095,.11,.105,.06],d.robeEdge||robe,.020);
  }
  if(bodhi){
   const cy=headCenter[1]+headSize.height*.24,rad=headSize.width*.51;
   part('花冠束圈',geo('crown ring '+rad,()=>new T.TorusGeometry(rad,.025,8,32)),'crown','sculptGold',[0,cy,0],qEuler([Math.PI/2,0,0]));
   function crownLeaf(h,w){
    const shape=new T.Shape();shape.moveTo(-w*.28,0);shape.bezierCurveTo(-w*.62,h*.22,-w*.58,h*.64,0,h);shape.bezierCurveTo(w*.58,h*.64,w*.62,h*.22,w*.28,0);shape.closePath();
    const hole=new T.Path();hole.moveTo(0,h*.27);hole.bezierCurveTo(w*.25,h*.39,w*.28,h*.58,0,h*.78);hole.bezierCurveTo(-w*.28,h*.58,-w*.25,h*.39,0,h*.27);hole.closePath();shape.holes.push(hole);
    const g=new T.ExtrudeGeometry(shape,{depth:.025,steps:1,bevelEnabled:false,curveSegments:10});g.translate(0,0,-.0125);g.computeVertexNormals();return g;
   }
   for(let k=0;k<5;k++){const a=(k-2)*.50,h=(d.smile?.39:.31)*(1-Math.abs(k-2)*.09),crown=geo('open floral crown '+h,()=>crownLeaf(h,.155));part('花冠真实镂孔瓣'+(k+1),crown,'crown',k%2?'sculptRed':'sculptGold',[Math.sin(a)*rad,cy,Math.cos(a)*rad],qEuler([0,a,0]));}
   const chest=seated?bodyBase+1.70:1.76,span=seated?.50:.26;
   const flower=geo('shoulder flower petal',()=>G.loft([{y:0,rx:.027,rz:.012},{y:.05,rx:.056,rz:.024},{y:.11,rx:.043,rz:.020},{y:.155,rx:0,rz:0}],{segments:24,steps:3}));
   for(const side of [-1,1]){
    const origin=[side*span,chest,frontAt(side*span,chest,.17)+.012];
    for(let k=0;k<3;k++)part((side<0?'右':'左')+'肩花瓣'+(k+1),flower,'jewelry','sculptGold',origin,qEuler([0,0,(k-1)*.72]));
   }
   for(let j=0;j<2;j++){const pts=[];for(let i=0;i<=24;i++){const t=i/24,x=Math.cos(t*Math.PI)*span,y=chest-Math.sin(t*Math.PI)*(.26+j*.14);pts.push([x,y,frontAt(x,y,.25)+.008]);}part('贴体胸前璎珞'+(j+1),G.sweep(pts,.018,{segments:10,steps:40}),'jewelry','sculptGold');}
   const pendant=G.loft([{y:0,rx:.025,rz:.015},{y:.055,rx:.060,rz:.022},{y:.13,rx:.035,rz:.023},{y:.18,rx:0,rz:0}],{segments:24,steps:3}),py=chest-.57;
   part('璎珞垂饰',pendant,'jewelry','sculptGold',[0,py,frontAt(0,py+.09,.25)+.012]);
   for(let side of [-1,1])part((side<0?'右':'左')+'垂环耳饰',geo('earring',()=>new T.TorusGeometry(.055,.012,8,24)),'jewelry','sculptGold',[side*headSize.width*.49,headCenter[1]-headSize.height*.29,.02]);
   const belt=G.loft([{y:0,rx:seated?.62:.265,rz:seated?.43:.215},{y:.07,rx:seated?.64:.275,rz:seated?.44:.225}],{segments:64,steps:1});part('腰束带',belt,'robe','sculptGreen',[0,seated?bodyBase+1.0:1.10,0]);
   if(!seated){
    const by=1.14,bz=frontAt(0,by,.21)+.017;
    for(const side of [-1,1]){const pts=[[0,by,bz],[side*.10,by+.06,bz+.02],[side*.19,by+.015,bz+.012],[side*.12,by-.06,bz+.015],[0,by,bz]];part((side<0?'右':'左')+'腰大结环',G.sweep(pts,[[.018,.045],[.018,.050],[.018,.040],[.018,.04],[.018,.045]],{segments:12,steps:30,closed:true}),'robe','sculptGreen');
     drape((side<0?'右':'左')+'腰结垂带',[[side*.03,by,.21],[side*.11,.94,.24],[side*.17,.65,.25],[side*.22,.37,.26]],[.10,.115,.10,.07],'sculptGreen',.027);
    }
   }
   for(let side of [-1,1]){
    const pts=seated?[[side*.50,bodyBase+1.76,.24],[side*.56,bodyBase+1.30,.25],[side*.74,bodyBase+.65,.52],[side*.96,bodyBase+.20,.63]]:[[side*.235,1.78,.12],[side*.19,1.33,.10],[side*.20,.73,.10],[side*.23,.28,.22]];
    drape((side<0?'右':'左')+'贴体绿披帛',pts,[seated?.15:.085,seated?.16:.10,seated?.17:.11,seated?.12:.10],'sculptGreen',.031);
   }
  }
  if(guardian){
   const armor=G.loft([{y:1.03,rx:.32,rz:.27},{y:1.26,rx:.42,rz:.32},{y:1.58,rx:.49,rz:.34},{y:1.77,rx:.46,rz:.30},{y:1.92,rx:.30,rz:.24}],{segments:64,steps:4,folds:{count:10,amplitude:.018}});part('连续胸甲',armor,'body','sculptGreen');
   // Solid narrow lamellae follow the cuirass or the flared skirt, each is a
   // closed plate rooted in that backing rather than a free floating decal.
   const armorMesh=new T.Mesh(armor);armorMesh.updateMatrixWorld();
   const armorZ=(x,y,fallback=.3)=>{const hit=new T.Raycaster(new T.Vector3(x,y,3),new T.Vector3(0,0,-1)).intersectObject(armorMesh,false);return hit.length?hit[0].point.z:frontAt(x,y,fallback);};
   for(let row=0;row<3;row++)for(let col=0;col<5;col++){
    const x=(col-2)*.14,y=1.22+row*.16;
    part('胸甲层片'+row+'-'+col,surfaceRibbon(armorZ,[[x,y+.13,.3],[x,y,.3]],[.118,.118],.018),'body',row%2?'sculptGold':'sculptOchre');
   }
   for(const side of [-1,1]){
    part((side<0?'右':'左')+'护肩甲',G.loft([{y:0,rx:.13,rz:.21},{y:.09,rx:.23,rz:.23},{y:.21,rx:.20,rz:.20},{y:.30,rx:.08,rz:.12}],{segments:40,steps:3}),'body','sculptGold',[side*.43,1.51,.01]);
    // Beast mask is one shaped forehead/muzzle shell with attached brows.
    const mask=G.loft([{y:0,rx:.055,rz:.03},{y:.035,rx:.095,rz:.055},{y:.10,rx:.13,rz:.075},{y:.17,rx:.10,rz:.055},{y:.20,rx:.035,rz:.022}],{segments:32,steps:3});
    part((side<0?'右':'左')+'肩兽首面甲',mask,'body','sculptGold',[side*.43,1.53,.20]);
    for(const eye of [-1,1])part((side<0?'右':'左')+'肩兽目'+eye,G.sweep([[side*.43+eye*.02,1.66,.269],[side*.43+eye*.072,1.68,.262]],.012,{segments:8,steps:5}),'body','sculptHair');
    for(let row=0;row<2;row++)for(let col=0;col<3;col++){const x=side*(.08+col*.105),y=.42+row*.244;drape((side<0?'右':'左')+'裙甲层片'+row+'-'+col,[[x*.87,y+.24,.25],[x,y,.3]],[.098,.100],row?'sculptGreen':'sculptGold',.022);}
    const ribbon=[[side*.20,headCenter[1]+.20,-.03],[side*.36,headCenter[1]+.24,-.07],[side*.52,headCenter[1]+.11,-.09],[side*.60,headCenter[1]+.20,-.11]];
    part((side<0?'右':'左')+'飞起冠带',G.sweep(ribbon,[[.018,.045],[.018,.05],[.015,.04],[.008,.026]],{segments:12,steps:28}),'crown','sculptRed');
   }
   const belly=G.loft([{y:0,rx:.08,rz:.025},{y:.06,rx:.17,rz:.055},{y:.18,rx:.20,rz:.07},{y:.28,rx:.14,rz:.05},{y:.33,rx:.04,rz:.015}],{segments:36,steps:3});part('兽首腹甲',belly,'body','sculptGold',[0,.87,.29]);
   part('兜鍪箍',geo('guardian helmet ring',()=>new T.TorusGeometry(headSize.width*.50,.032,8,32)),'crown','sculptGold',[0,headCenter[1]+.17,0],qEuler([Math.PI/2,0,0]));
  }
  // Principal boat-shaped aureoles are rooted in the lotus pedestal. Seated
  // attendants have a smaller head nimbus attached behind the head/neck.
  if(d.role==='principal'){
   const disc=G.revolve([[0,.69],[.045,.69]],32);part('头光圆盘',disc,'halo','shrineShadow',[0,headCenter[1],-.39],qEuler([Math.PI/2,0,0]));
   part('头光金边',geo('head nimbus ring',()=>new T.TorusGeometry(.69,.025,8,40)),'halo','sculptBronze',[0,headCenter[1],-.36]);
  }
  const bb=new T.Box3();for(const name of names)bb.union(worldBounds(R.parts.find(p=>p.name===name)));
  fig.height=bb.max.y-bb.min.y;fig.bounds={min:bb.min.toArray(),max:bb.max.toArray()};fig.basePart=base.name;fig.bodyPart=body.name;fig.loadBearingPart=(lowerRobe||body).name;fig.neckPart=neck.name;fig.support={base:support?.name||'台座',bottomY:anchor[1]};figures.push(fig);return fig;
 }
 const defs=[
  {id:'buddha-center',name:'中央主佛·释迦牟尼',role:'principal',pose:'teaching',x:0,z:-3.8,scale:.83,robe:'sculptRobeCopper'},
  {id:'buddha-west',name:'西侧主佛·阿弥陀佛',role:'principal',pose:'meditation',x:-3.65,z:-3.8,scale:.80,robe:'sculptRobeGold'},
  {id:'buddha-east',name:'东侧主佛·药师佛',role:'principal',pose:'raised-palm',x:3.65,z:-3.8,scale:.80,robe:'sculptRobeCopper'},
  {id:'guardian-west',name:'西前天将·韦驮（方位推定）',role:'guardian',pose:'guardian-crossed',x:-3.5,z:1.4,yaw:Math.PI/2,scale:.85,floor:1.6,robe:'sculptRobeGold'},
  {id:'guardian-east',name:'东前天将·韦力（方位推定）',role:'guardian',pose:'guardian-down-palm',x:3.5,z:1.4,yaw:-Math.PI/2,scale:.85,floor:1.6,robe:'sculptRobeCopper'}
 ];
 const poses=['joined-palms','seated-thought','teaching','seated-leaning','meditation','raised-palm','seated-question','meditation','teaching'];
 for(const side of [-1,1])for(let i=0;i<9;i++)defs.push({id:'arhat-'+side+'-'+i,name:(side<0?'西':'东')+'列罗汉'+(i+1)+'（身份未逐尊辨认）',role:'arhat',pose:poses[(i+(side>0?2:0))%9],age:i%3===0?'young':'elder',x:side*9.65,z:-5.2+i*1.3,yaw:-side*Math.PI/2,scale:.46+(i%3)*.025,floor:1.7,faceTilt:(i%3-1)*.06,robe:i%3===0?'arhatRobeBrown':'arhatRobeGrey',robeEdge:'sculptRobeGold'});
 defs.forEach(figure);
 const parts=R.parts.slice(start),byRole={};for(const f of figures)byRole[f.role]=(byRole[f.role]||0)+1;
 let triangles=0;const geometries=new Set();for(const p of parts){geometries.add(p.geometry);triangles+=(p.geometry.index?p.geometry.index.count:p.geometry.attributes.position.count)/3;}
 const report={version:'baima-sculptures-1.0.0',figures,figureCount:figures.length,byRole,parts:parts.length,uniqueGeometries:geometries.size,triangles,contacts,joints,attachments,layoutEvidence:evidence,
  limitations:['人物位置与尺度依据照片和现有柱网推定，未对原像逐点扫描。','主佛名称按公开记载；两天将左右方位及十八罗汉逐尊身份未得到可靠辨认，个体姿态为近似。','数字分件仅供拆解观察；不模拟夹纻内部漆麻层；殿后另尊泥塑韦力因资料不足未重建。']};
 P.sculptureDiagnostics=report;R._hallSculpturesReport=report;return report;
};
})();
