/* 延禧宫宫门：参照透门可见灵沼轩的现场影像。现状不挂匾。尺寸为比例建模采用值。 */
(function(){window.buildYanxiGate=function(r,P){
 const {part,box,cylinder,extrude,tube}=r,parts=[],interfaces=[],z0=16.5,ground=1.6;
 const add=(id,name,g,pos,mat,cat='walls',support=[],rotation=[0,0,0])=>{let p=part({semanticId:'gate.'+id,name:'宫门 · '+name,geometry:g,position:pos,material:mat,category:cat,level:5,module:'gate',system:'gate',layer:cat,evidenceIds:['E-GATE-PHOTO','A-GATE-PROPORTION'],supportedBy:support,rotation,description:'延禧宫现状宫门；依现场照片的琉璃随墙门形制建模，尺度及隐藏构造为推定。该门未补挂史载题匾。'});parts.push(p);return p;};
 const B=(id,name,w,h,d,x,y,z,mat,cat,support)=>add(id,name,box(w,h,d,.008),[x,y,z],mat,cat,support);
 B('paving','前院地坪',22,.18,6,0,ground-.09,14.2,'stone','base');
 for(const s of [-1,1]){
  const k=s<0?'west':'east',x=s*2.85;
  B(k+'.foot','门垛基座',2.1,.3,1.7,x,ground+.15,z0,'stone','base',['gate.paving']);
  B(k+'.plinth','须弥座束腰',1.94,.34,1.5,x,ground+.47,z0,'warmStone','base',['gate.'+k+'.foot']);
  B(k+'.cap','座顶压石',2.12,.16,1.74,x,ground+.72,z0,'stone','base',['gate.'+k+'.plinth']);
  B(k+'.pier','朱红门垛',1.85,3.6,.95,x,ground+.8+1.8,z0,'redWood','walls',['gate.'+k+'.cap']);
  interfaces.push({lower:'gate.'+k+'.cap',upper:'gate.'+k+'.pier',expectedGap:0});
  for(const a of [-1,1])B(k+'.trim.'+a,'琉璃边框',.12,3.6,.08,x+a*.86,4.2,z0+.515,'ochreTile','ornament',['gate.'+k+'.pier']);
  for(const y of [2.48,5.92])B(k+'.rail.'+y,'琉璃边框横段',1.60,.1,.08,x,y,z0+.515,'ochreTile','ornament',['gate.'+k+'.pier']);
  // Four corner panels; floral relief is schematic, not a scan.
  for(const a of [-1,1])for(const b of [-1,1]){
   const qx=x+a*.63,qy=4.2+b*1.5;
   const sh=extrude([[0,0],[-a*.57,0],[0,-b*.57]],.035,0);
   add(k+'.spandrel.'+a+'.'+b,'琉璃花叶角饰',sh,[qx,qy,z0+.4925],'greenTile','ornament',['gate.'+k+'.pier']);
   const points=Array.from({length:17},(_,i)=>{let t=i/16*Math.PI*3,rad=.02+.07*i/16;return [qx-a*.13+rad*Math.cos(t),qy-b*.13+rad*Math.sin(t),z0+.524];});
   add(k+'.scroll.'+a+'.'+b,'花叶卷草（简化）',tube(points,.014,7),[0,0,0],'gilt','ornament',['gate.'+k+'.spandrel.'+a+'.'+b]);
  }
  // Wall bands adjoin gate piers; no void hidden behind ornament.
  B(k+'.wallbase','两侧宫墙台脚',6.0,.65,.84,s*6.775,1.925,z0-.12,'warmStone','base',['gate.paving']);
  B(k+'.wall','两侧宫墙',6.0,3.9,.72,s*6.775,4.2,z0-.12,'redWood','walls',['gate.'+k+'.wallbase']);
  B(k+'.wallcap','宫墙琉璃压顶',6.12,.18,.9,s*6.775,6.24,z0-.12,'ochreTile','roof',['gate.'+k+'.wall']);
 }
 const beam=B('lintel','通长门楣',7.75,.32,1.12,0,6.16,z0,'redWood','beams',['gate.west.pier','gate.east.pier']);
 B('upperBearer','门楣上额承梁',7.75,.565,1.12,0,6.6025,z0,'darkWood','beams',['gate.lintel']);
 interfaces.push({lower:'gate.lintel',upper:'gate.upperBearer',expectedGap:0});
 for(let j=0;j<2;j++){
  B('frieze.'+j,'绿琉璃额枋',7.75,.34,.12,0,6.37+j*.36,z0+.62,'greenTile','ornament',['gate.lintel']);
  for(let i=0;i<12;i++){
   B('frieze.'+j+'.seam.'+i,'琉璃分缝收边',.009,.31,.014,-3.55+i*.645,6.37+j*.36,z0+.687,'ochreTile','ornament',['gate.frieze.'+j]);
  }
  for(const s of [-1,1])for(let n=0;n<3;n++){
   const pts=Array.from({length:20},(_,i)=>{const t=i/19*Math.PI*3,rad=.025+.085*i/19;return[s*(2.6+n*.32)+rad*Math.cos(t),6.37+j*.36+rad*Math.sin(t),z0+.689];});
   add('frieze.'+j+'.scroll.'+s+'.'+n,'额枋卷草（简化）',tube(pts,.011,7),[0,0,0],'gilt','ornament',['gate.frieze.'+j]);
  }
 }
 // Exposed hexagonal door pins, not a missing plaque.
 for(let i=0;i<4;i++)add('pin.'+i,'六角门簪',cylinder(.125,.125,.22,6),[-1.15+i*.77,5.86,z0+.6],'redWood','ornament',['gate.lintel'],[Math.PI/2,0,0]);
 for(let i=0;i<17;i++){
  let x=-3.72+i*.465;
  B('dou.'+i,'琉璃栌斗',.25,.15,.3,x,6.96,z0+.3,'greenTile','brackets',['gate.upperBearer']);
  interfaces.push({lower:'gate.upperBearer',upper:'gate.dou.'+i,expectedGap:0});
  for(let j=0;j<2;j++){
   const prof=[[-.26,-.05],[-.19,-.05],[-.14,-.11],[.14,-.11],[.19,-.05],[.26,-.05],[.26,.05],[-.26,.05]];
   add('gong.'+i+'.'+j,'琉璃拱',extrude(prof.map(v=>[v[0]*.84,v[1]]),.18,.003),[x,7.1+j*.14,z0+.25+j*.14],'greenTile','brackets',['gate.dou.'+i]);
  }
 }
 for(let i=0;i<17;i++){
  B('purlinArm.'+i,'承檩挑头',.18,.14,.56,-3.72+i*.465,7.28,z0+.53,'greenTile','brackets',['gate.gong.'+i+'.1']);
  interfaces.push({lower:'gate.purlinArm.'+i,upper:'gate.purlin',expectedGap:-.05});
 }
 B('purlin','檐檩',8.15,.18,.26,0,7.39,z0+.7,'darkWood','beams',['gate.lintel']);
 // Closed section roof strips driven by one shared curved datum; tiled independently.
 const roofProfiles=new Map();
 const Y=t=>7.44+.47*(1-t)**1.5; // t=0 ridge, t=1 eave
 for(const sign of [-1,1]){
  for(let i=0;i<37;i++){
   const x=-4.14+i*.23,pts=Array.from({length:8},(_,k)=>[x,Y(k/7)-.1,z0+sign*k/7*.95]);
   add('rafter.'+sign+'.'+i,'檐椽',tube(pts,.038,8),[0,0,0],'greenTile','rafters',['gate.purlin']);
  }
  for(let row=0;row<6;row++)for(let col=0;col<36;col++){
   const t0=row/6,t1=(row+1)/6,x=-4.14+(col+.5)*.23;
   const profile=[[sign*t0*.95,Y(t0)],[sign*t1*.95,Y(t1)],[sign*t1*.95,Y(t1)-.055],[sign*t0*.95,Y(t0)-.055]];
   const key=sign+':'+row;if(!roofProfiles.has(key)){const g=extrude(profile,.23,0).clone();g.rotateY(Math.PI/2);roofProfiles.set(key,g);}const g=roofProfiles.get(key);
   add('roof.'+sign+'.'+row+'.'+col,'黄琉璃板瓦',g,[x,0,z0],'ochreTile','roof',['gate.purlin']);
  }
  for(let i=0;i<37;i++){
   const x=-4.14+i*.23,pts=Array.from({length:9},(_,k)=>[x,Y(k/8)+.045,z0+sign*k/8*.95]);
   add('cap.'+sign+'.'+i,'琉璃筒瓦',tube(pts,.058,10),[0,0,0],'ochreTile','roof',['gate.purlin']);
   add('end.'+sign+'.'+i,'圆瓦当',cylinder(.073,.073,.055,16),[x,Y(1)+.045,z0+sign*.975],'ochreTile','roof',['gate.cap.'+sign+'.'+i],[Math.PI/2,0,0]);
  }
 }
 B('ridge','正脊',8.45,.16,.22,0,7.99,z0,'ochreTile','roof',['gate.purlin']);
 // Open door leaves enable looking through the gateway toward the ruin.
 for(const s of [-1,1]){
  const hinge=new THREE.Vector3(s*1.86,ground+2.12,z0-.5),angle=-s*1.35,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,angle,0));
  const local=new THREE.Vector3(-s*.88,0,0).applyQuaternion(q).add(hinge);
  let p=add('door.'+s,'敞开门扇',box(1.76,4.1,.11,.009),local.toArray(),'redWood','walls',['gate.'+(s<0?'west':'east')+'.pier'],[0,angle,0]);
  for(let row=0;row<9;row++)for(let col=0;col<5;col++){
   let v=new THREE.Vector3(-s*(.14+col*.34),-1.8+row*.44,.075).applyQuaternion(q).add(hinge);
   let p=add('stud.'+s+'.'+row+'.'+col,'门钉',cylinder(.035,.035,.04,10),v.toArray(),'gilt','ornament',['gate.door.'+s],[Math.PI/2,0,0]);p.quaternion.premultiply(q);
  }
 }
 return {parts:parts.length,interfaces,plaque:{status:'not_present_in_verified_photographs',added:false},dimensions:'Model proportions, not survey'};
};})();
