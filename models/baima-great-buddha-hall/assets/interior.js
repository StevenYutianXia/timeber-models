/* Baima Daxiong hall: authored two-storey shrine and interior fittings.
 * Geometry is a photo-informed interpretation, not a measured reconstruction.
 */
(function(){'use strict';
window.buildHallInterior=function(R,P,materials){
 const start=R.parts.length,G=window.HallSculptureGeometry,contacts=[];
 if(!G)throw Error('Interior sculpture geometry must be loaded first');
 if(materials){for(const [k,c,r,m] of [['shrineWood',0x514637,.92,0],['shrineGilt',0x817054,.88,.20],['shrineShadow',0x39372d,.94,0],['shrineGreen',0x65725b,.94,0],['ceilingPale',0xa9a892,.97,0],['sculptBronze',0x654331,.49,.20],['sculptRobeGold',0x785a38,.65,.24],['sculptRobeCopper',0x6a4530,.64,.20],['guardianMetal',0x686651,.9,.1],['guardianPatina',0x505a50,.93,.1],['offeringPorcelain',0xbcbcaf,.42,0],['altarRed',0x8f3d30,.9,0],['arhatRobeGrey',0x555247,.92,0],['arhatRobeBrown',0x695246,.91,0]]){materials[k]=new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});materials[k].color.convertSRGBToLinear();}}
 if(materials&&typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d'),im=ctx.createImageData(256,256);let seed=1854;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4,v=Math.round(246+5*rnd()+2*Math.sin(x*.07)*Math.sin(y*.12));im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;}ctx.putImageData(im,0,0);
  const map=new THREE.CanvasTexture(canvas);map.encoding=THREE.sRGBEncoding;map.wrapS=map.wrapT=THREE.RepeatWrapping;
  for(const k of ['shrineWood','shrineGilt','shrineShadow','sculptBronze','sculptRobeGold','sculptRobeCopper','guardianMetal','guardianPatina','arhatRobeGrey','arhatRobeBrown'])materials[k].map=map;
 }
 if(materials&&typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=c.height=512;const q=c.getContext('2d');q.fillStyle='#bdbca7';q.fillRect(0,0,512,512);q.strokeStyle='#65715e';q.lineWidth=11;q.strokeRect(13,13,486,486);q.strokeStyle='#8e9a80';q.lineWidth=3;q.strokeRect(25,25,462,462);
  q.save();q.translate(256,256);for(const [r,col,w] of [[185,'#63795e',14],[170,'#a2b5a4',12],[154,'#5b7a80',4]]){q.beginPath();q.arc(0,0,r,0,Math.PI*2);q.strokeStyle=col;q.lineWidth=w;q.stroke();}
  for(let k=0;k<16;k++){q.save();q.rotate(k*Math.PI/8);q.beginPath();q.moveTo(0,-52);q.bezierCurveTo(-34,-86,-34,-132,0,-151);q.bezierCurveTo(34,-132,34,-86,0,-52);q.fillStyle='#719a9b';q.fill();q.strokeStyle='#425f6d';q.lineWidth=3;q.stroke();q.beginPath();q.ellipse(0,-113,8,20,0,0,Math.PI*2);q.fillStyle='#425a6b';q.fill();q.restore();}
  q.beginPath();q.arc(0,0,52,0,Math.PI*2);q.fillStyle='#617661';q.fill();for(let k=0;k<8;k++){q.save();q.rotate(k*Math.PI/4);q.beginPath();q.ellipse(0,-24,9,22,0,0,Math.PI*2);q.fillStyle='#b8af80';q.fill();q.restore();}q.restore();
  const map=new THREE.CanvasTexture(c);map.encoding=THREE.sRGBEncoding;map.anisotropy=4;materials.ceilingPattern=new THREE.MeshStandardMaterial({color:0xffffff,map,roughness:.98,metalness:0});
 }
 // Sparse old-gold textile linework follows the arhat robe's UV surface.
 // Motifs are a low-contrast interpretation; no image pixels or deity identities are invented.
 if(materials&&typeof document!=='undefined')for(const [key,bg] of [['arhatRobeGrey','#555247'],['arhatRobeBrown','#695246']]){
  const c=document.createElement('canvas');c.width=c.height=512;const q=c.getContext('2d');q.fillStyle=bg;q.fillRect(0,0,512,512);q.strokeStyle='rgba(174,151,102,.38)';q.lineWidth=1.2;
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){q.save();q.translate(64+col*128,64+row*128);for(let leaf=0;leaf<8;leaf++){q.save();q.rotate(leaf*Math.PI/4);q.beginPath();q.moveTo(0,-8);q.bezierCurveTo(-16,-20,-18,-38,0,-44);q.bezierCurveTo(18,-38,16,-20,0,-8);q.stroke();q.beginPath();q.moveTo(0,-12);q.bezierCurveTo(-7,-24,-4,-34,0,-38);q.stroke();q.restore();}q.beginPath();q.arc(0,0,9,0,Math.PI*2);q.stroke();q.restore();}
  const map=new THREE.CanvasTexture(c);map.encoding=THREE.sRGBEncoding;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(2,2);map.anisotropy=4;materials[key].map=map;materials[key].color.set(0xffffff);
 }
 const paintedBoard=(w,h,d)=>{const g=R.box(w,h,d,.004).clone(),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/w+.5,p.getZ(i)/d+.5);return g;};
 const evidence='佛龛双层、木雕旧金、绿色方格顶与三佛依据白马寺大雄殿实拍；尺寸、花纹及背部不可见构造为解释性近似，不是原雕刻扫描。';
 function add(name,g,pos,material='shrineWood',layer='case',rot=[0,0,0],module='双层木雕佛龛'){
  const p=R.part({name,category:'cabinets',level:4,geometry:g,position:pos,material,rotation:rot,description:evidence});p.interiorAssembly={module,layer,anchor:module==='双层木雕佛龛'?[0,1.75,-3.6]:pos.slice(),front:[0,0,1]};return p;
 }
 const box=(n,w,h,d,x,y,z,mat='shrineWood',layer='case')=>add(n,R.box(w,h,d,Math.min(.012,h*.12)),[x,y,z],mat,layer);
 function touch(a,b,axis='y',expectedGap=0,tolerance=.002){contacts.push({a:a.name,b:b.name,axis,expectedGap,tolerance});}
 const altar=box('佛坛·三世佛共用台座',11.8,.55,4.6,0,1.475,-3.7,'shrineShadow','base');
 const altarTop=box('佛坛·旧金上枋',11.95,.14,4.7,0,1.82,-3.7,'shrineGilt','base');touch(altar,altarTop);
 P.interiorSupportY=1.89;
 for(const s of [-1,1]){
  box((s<0?'西':'东')+'罗汉长台',1.8,.40,12.0,s*9.65,1.4,0,'shrineShadow','base');
  box((s<0?'西':'东')+'罗汉长台面',1.9,.10,12.0,s*9.65,1.65,0,'shrineWood','base');
 }
 for(const s of [-1,1]){
  const p=box((s<0?'西':'东')+'天将台座',1.3,.3,1.3,s*3.5,1.35,1.4,'shrineShadow','base');
  box((s<0?'西':'东')+'天将座顶',1.4,.10,1.4,s*3.5,1.55,1.4,'shrineGilt','base');
 }
 // Rear board and enclosing side panels are physically backed, without picture planes.
 box('佛龛·后壁板',11.6,3.61,.16,0,3.695,-5.9,'shrineShadow');
 for(const s of [-1,1])box('佛龛·'+(s<0?'西':'东')+'侧围板',.16,3.61,4.3,s*5.72,3.695,-3.67,'shrineShadow');
 const xs=[-5.6,-1.85,1.85,5.6];
 for(let i=0;i<xs.length;i++){
  const x=xs[i],plinth=add('佛龛·正面柱'+(i+1)+'石础',R.cylinder(.24,.28,.18,20),[x,1.98,-1.55],'shrineShadow','base');
  const shaft=add('佛龛·正面雕柱'+(i+1),R.cylinder(.155,.18,3.43,24),[x,3.785,-1.55],'shrineWood','bearing');touch(plinth,shaft);
  // Cylindrical leaf relief follows each tapered column; no detached helical bands.
  const leaf=G.loft([{y:0,rx:.010,rz:.010},{y:.045,rx:.055,rz:.025},{y:.10,rx:.061,rz:.030},{y:.17,rx:.038,rz:.025},{y:.24,rx:0,rz:0}],{segments:12,steps:2});
  const radial=y=>.18-(y-2.07)/3.43*.025;
  for(let j=0;j<10;j++)for(let face=0;face<4;face++){
   const y=2.20+j*.31,a=face*Math.PI/2+(j%2)*.30,r=radial(y+.10)-.005;
   add('佛龛·柱'+(i+1)+'贴柱叶纹'+j+'-'+face,leaf,[x+Math.sin(a)*r,y,-1.55+Math.cos(a)*r],'shrineGilt','moulding',[0,a,(j%2?1:-1)*.14]);
  }
  for(let face=0;face<4;face++){
   const pts=Array.from({length:65},(_,j)=>{const y=2.10+j/64*3.30,a=face*Math.PI/2+Math.sin(j/64*Math.PI*8)*.20,r=radial(y)+.002;return [x+Math.sin(a)*r,y,-1.55+Math.cos(a)*r];});
   add('佛龛·柱'+(i+1)+'细卷茎'+face,G.sweep(pts,.008,{segments:6,steps:64}),[0,0,0],'shrineGilt','moulding');
  }
  const cap=box('佛龛·柱'+(i+1)+'承枋',.5,.18,.5,x,5.59,-1.55,'shrineGilt','bearing');touch(shaft,cap);
 }
 const lowerCornice=box('佛龛·下层通面额枋',11.7,.32,.38,0,5.84,-1.55,'shrineWood','tie');
 box('佛龛·下檐鎏金线脚',11.9,.10,.46,0,6.05,-1.55,'shrineGilt','moulding');
 box('佛龛·下檐花板下边',11.7,.10,.40,0,5.63,-1.55,'shrineGilt','moulding');
 // Closed scroll strips and floral rosettes are attached to the visible face.
 function scroll(name,cx,cy,cz,w,h){
  const leaf=G.loft([{y:0,rx:.005,rz:.006},{y:h*.12,rx:w*.085,rz:.014},{y:h*.34,rx:w*.115,rz:.018},{y:h*.62,rx:w*.09,rz:.020},{y:h*.80,rx:w*.055,rz:.012},{y:h,rx:0,rz:0}],{segments:12,steps:2});
  for(const side of [-1,1]){
   const pts=Array.from({length:29},(_,k)=>{const t=k/28,a=t*Math.PI*1.8,rr=1-t*.75;return [cx+side*(w*.11+w*.31*rr*Math.sin(a)),cy+h*.37*rr*Math.cos(a),cz-.014];});
   add(name+'细卷草茎'+side,G.sweep(pts,.010,{segments:6,steps:28}),[0,0,0],'shrineGilt','moulding');
   for(let k=0;k<3;k++)add(name+'卷叶'+side+'-'+k,leaf,[cx+side*(.04+k*w*.11),cy-h*.43,cz-.013],k%2?'shrineWood':'shrineGilt','moulding',[0,0,side*(.4+k*.38)]);
  }
  // Small bud joins the two branching stems on the backed carving panel.
  add(name+'花心',G.ellipsoid(w*.055,h*.16,.023,12,8),[cx,cy-h*.10,cz-.008],'shrineGilt','moulding');
 }
 for(let i=0;i<18;i++)scroll('下层额枋第'+(i+1)+'组',-5.5+i*11/17,5.84,-1.338,.52,.25);
 // Carved valance boards back the fine foliage; local holes are actual apertures.
 for(let bay=0;bay<3;bay++){
  const a=xs[bay],b=xs[bay+1],cx=(a+b)/2,w=b-a-.2;
  const shape=new THREE.Shape();shape.moveTo(a+.10,5.62);shape.lineTo(b-.10,5.62);
  for(let k=32;k>=0;k--){const t=k/32;shape.lineTo(a+.10+w*t,5.34-.17*Math.sin(Math.PI*t)**2);}shape.closePath();
  for(let k=0;k<5;k++){const x=a+.50+k*(w-.80)/4;const hole=new THREE.Path();hole.absellipse(x,5.49,.065,.04,0,Math.PI*2,false);shape.holes.push(hole);}
  const valance=new THREE.ExtrudeGeometry(shape,{depth:.070,bevelEnabled:false,curveSegments:12});valance.translate(0,0,-.035);
  add('佛龛·第'+(bay+1)+'间透孔垂花板',valance,[0,0,-1.51],'shrineWood','moulding');
  const pts=Array.from({length:33},(_,i)=>{const u=i/32;return [a+.1+w*u,5.54-.24*Math.sin(Math.PI*u)**2,-1.50];});
  add('佛龛·第'+(bay+1)+'间弧形垂花罩',G.sweep(pts,[.065,.07,.065],{segments:10,steps:40}),[0,0,0],'shrineGilt','moulding');
  for(let j=0;j<7;j++){const x=a+.4+j*(w-.6)/6,y=5.46-.21*Math.sin((j+.5)/7*Math.PI)**2;scroll('佛龛垂花'+bay+'-'+j,x,y,-1.47,.4,.22);}
 }
 // The source shows painted floral coffers, not protruding relief petals.
 // Pigment is carried by one sRGB texture on each independent closed board.
 for(let ix=0;ix<12;ix++)for(let iz=0;iz<4;iz++){
  const x=-5.5+ix,y=5.47,z=-5.4+iz;
  add('佛龛·绿地天花格'+ix+'-'+iz,paintedBoard(.96,.08,.96),[x,y,z],'ceilingPattern','panel');
 }
 for(let i=0;i<=12;i++)box('佛龛·天花纵肋'+i,.055,.15,4.1,-6+i,5.48,-3.9,'shrineWood','rib');
 for(let i=0;i<=4;i++)box('佛龛·天花横肋'+i,12.05,.15,.055,0,5.48,-5.9+i,'shrineWood','rib');
 // A limited, source-visible flat coffered ceiling over the shrine front.
 // Extent is an interpretation; it does not assert that unseen areas are fully ceiled.
 for(let ix=0;ix<12;ix++)for(let iz=0;iz<2;iz++){
  const x=-5.5+ix,y=7.90,z=-1.8+iz*1.2;
  add('佛龛上方平棊·底板'+ix+'-'+iz,paintedBoard(.96,.08,1.16),[x,y,z],'ceilingPattern','panel');
 }
 for(let i=0;i<=12;i++)box('佛龛上方平棊·纵肋'+i,.06,.16,2.46,-6+i,7.89,-1.2,'shrineGreen','rib');
 for(let i=0;i<=2;i++)box('佛龛上方平棊·横肋'+i,12.06,.16,.06,0,7.89,-2.4+i*1.2,'shrineGreen','rib');
 // Visible suspension rods make the limited ceiling's support chain explicit.
 // These hidden hangers are construction interpretation, not surveyed fittings.
 for(const z of [-1.8,0])for(const x of [-5.95,-1.95,1.95,5.95]){
  const purlin=R.parts.find(p=>p.name==='悬山屋面·承椽圆檩 '+z),py=P.roofSurface?P.roofSurface(z)-.36:9;
  const rodBottom=7.94,rodTop=py-.11;
  const rod=box('平棊吊杆 '+x+','+z,.065,rodTop-rodBottom,.065,x,(rodTop+rodBottom)/2,z,'darkWood','suspension');
  const clamp=add('平棊挂檩箍 '+x+','+z,new THREE.TorusGeometry(.18,.03,10,32),[x,py,z],'bronze','suspension',[0,Math.PI/2,0]);
  rod.supportedBy=clamp.name;clamp.supportedBy=purlin?.name||'承椽圆檩';
  rod.connectionEvidence='上端嵌入闭合挂檩箍，下端穿入平棊肋30mm；属于隐藏构造推定。';
  const bridge=box('平棊吊杆底横托 '+x+','+z,.52,.065,.16,x,7.97,z,'darkWood','bearing');
  bridge.supportedBy=rod.name;
 }
 // Open upper gallery and the second carved lintel: high at the front, low rear avoids rafters.
 box('佛龛·上层底板',11.8,.13,1.05,0,6.165,-1.9,'shrineWood','balcony');
 for(let i=0;i<13;i++){
  const x=-5.5+i*11/12;
  add('佛龛·上层栏柱'+i,R.cylinder(.045,.055,.52,12),[x,6.49,-1.48],'shrineGilt','balcony');
 }
 for(const y of [6.25,6.73])box('佛龛·上层栏额'+y,11.8,.095,.15,0,y,-1.48,'shrineGilt','balcony');
 for(let i=0;i<4;i++)box('佛龛·上层支柱'+i,.13,.88,.15,xs[i],6.55,-1.95,'shrineGilt','bearing');
 box('佛龛·上层雕花通楣',11.9,.33,.28,0,7.04,-1.95,'shrineWood','tie');
 for(const y of [6.84,7.25])box('佛龛·上层檐边'+y,12.1,.09,.35,0,y,-1.95,'shrineGilt','moulding');
 for(let i=0;i<20;i++)scroll('上层额枋第'+i+'组',-5.65+i*11.3/19,7.04,-1.785,.5,.26);
 // Central Garuda uses layered feathered wings and a relief body; interpretation recorded.
 const gy=7.22,gz=-1.77;
 const crest=new THREE.Shape();crest.moveTo(-1.17,0);crest.bezierCurveTo(-1.24,.15,-.98,.38,-.76,.24);crest.bezierCurveTo(-.63,.22,-.56,.45,-.36,.43);crest.bezierCurveTo(-.20,.42,-.17,.61,0,.59);crest.bezierCurveTo(.17,.61,.20,.42,.36,.43);crest.bezierCurveTo(.56,.45,.63,.22,.76,.24);crest.bezierCurveTo(.98,.38,1.24,.15,1.17,0);crest.lineTo(-1.17,0);crest.closePath();
 const crestGeometry=new THREE.ExtrudeGeometry(crest,{depth:.08,bevelEnabled:false,curveSegments:10});crestGeometry.translate(0,0,-.04);
 add('佛龛·金翅鸟卷云背板（轮廓概括）',crestGeometry,[0,gy,-1.825],'shrineWood','crown');
 for(const side of [-1,1])scroll('金翅鸟旁卷云'+side,side*.86,gy+.20,-1.776,.42,.24);

 const body=G.loft([{y:0,rx:.09,rz:.045},{y:.12,rx:.16,rz:.085},{y:.30,rx:.12,rz:.07},{y:.39,rx:.045,rz:.035}],{segments:20,steps:3});
 add('佛龛·中央金翅鸟躯干（解释性）',body,[0,gy,gz],'shrineGilt','crown');
 const head=G.ellipsoid(.10,.11,.075,20,14);add('佛龛·金翅鸟头',head,[0,gy+.43,gz],'shrineGilt','crown');
 for(const side of [-1,1])for(let i=0;i<9;i++){
  const x=side*(.10+i*.08),h=.28+(8-i)*.018;
  const feather=G.loft([{y:0,rx:.035,rz:.018},{y:.08,rx:.06,rz:.022},{y:h*.78,rx:.028,rz:.015},{y:h,rx:0,rz:0}],{segments:12,steps:2});
  add('佛龛·金翅鸟'+side+'翼羽'+i,feather,[x,gy+.10+i*.021,gz],i%2?'shrineWood':'shrineGilt','crown',[0,0,-side*(.7+i*.06)]);
 }
 // Offering furniture with real legs, mortised apron and top, away from statues' seats.
 for(const x of [-3.65,0,3.65]){
  const n='供桌'+x;
  const top=box(n+'·台面',2.25,.12,.75,x,2.30,-.45,'shrineWood','case');
  for(const s of [-1,1])for(const z of [-.72,-.18])box(n+'·腿'+s+'-'+z,.12,1.04,.12,x+s*.93,1.72,z,'shrineWood','bearing');
  box(n+'·牙板',2.08,.22,.10,x,2.13,-.07,'shrineGilt','case');
  // Continuous hollow profiles: interior surface descends to a solid foot.
  const bowl=G.revolve([[0,0],[0,.11],[.025,.12],[.07,.19],[.16,.22],[.18,.23],[.18,.207],[.155,.20],[.075,.16],[.045,0]],32);
  for(let k=-1;k<=1;k++){const dish=add(n+'·白瓷供碗'+k,bowl,[x+k*.46,2.36,-.25],'offeringPorcelain','case');dish.supportedBy=top.name;touch(top,dish);}
  const vase=G.revolve([[0,0],[0,.08],[.035,.13],[.14,.14],[.25,.095],[.40,.055],[.53,.075],[.55,.075],[.55,.053],[.40,.035],[.24,.073],[.14,.115],[.045,0]],32);
  for(const side of [-1,1]){const v=add(n+'·细颈供瓶'+side,vase,[x+side*.86,2.36,-.52],'shrineGilt','case');v.supportedBy=top.name;touch(top,v);}
  const apron=box(n+'·横枨',1.90,.08,.08,x,1.48,-.68,'shrineWood','bearing');
  for(const side of [-1,1])box(n+'·侧枨'+side,.08,.08,.54,x+side*.93,1.48,-.45,'shrineWood','bearing');
  for(let j=0;j<4;j++)scroll(n+'牙板卷叶'+j,x-.74+j*.49,2.13,-.006,.42,.15);
 }
 // Red altar front and restrained gold lotus medallions are observed in the shrine photograph.
 const frontal=box('佛坛·红底帷幔数字分区',11.60,.42,.030,0,1.48,-1.381,'altarRed','panel');frontal.supportedBy=altar.name;
 for(let k=0;k<9;k++){
  const x=-5.1+k*1.275;
  for(let j=0;j<7;j++){const a=(j-3)*.38;add('佛坛帷幔·金莲纹'+k+'-'+j,G.loft([{y:0,rx:.008,rz:.005},{y:.05,rx:.032,rz:.007},{y:.12,rx:.028,rz:.007},{y:.20,rx:0,rz:0}],{segments:8,steps:2}),[x,1.35,-1.357],'shrineGilt','panel',[0,0,a]);}
 }

 P.interiorDiagnostics={parts:R.parts.length-start,contacts,evidence,uncertainties:['采用公开照片的双层佛龛关系、绿色方格顶；格数、卷叶纹样与柱上连续叶纹及全部尺寸为近似；不是原雕逐笔描摹。','金翅鸟作小型语义造型，未宣称复原全部原雕。','殿后泥塑韦力的额外造像因缺乏可辨背面照片暂未重建。']};return P.interiorDiagnostics;
};})();
