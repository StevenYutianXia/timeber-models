/* Kunning Palace: planned bay placements -> semantic members -> independent solid meshes. */
(function(){window.buildKunningStructure=function(R,P=window.PAGODA_PLAN){
const T=THREE,interfaces=[],B=P.baseY,S=P.structure,placements=[],columns=[];
const add=(id,name,cat,g,pos,mat='wood',rot=[0,0,0],extra={})=>R.part({semanticId:id,name,category:cat,system:cat,module:id.split('.')[0],layer:cat,level:cat==='base'?0:['columns','walls'].includes(cat)?1:['stage','ceiling'].includes(cat)?4:2,geometry:g,position:pos,material:mat,rotation:rot,evidenceIds:['E-001','E-ASSUMED'],description:'清代留存形制的解释性构件；尺寸、隐蔽节点及装饰为推定，支持单件拆解。',...extra});
const box=(id,n,c,w,h,d,x,y,z,m='wood',extra={})=>add(id,n,c,R.box(w,h,d,Math.min(.014,h*.1,d*.1,w*.1)),[x,y,z],m,[0,0,0],extra);
const beam=(id,n,a,b,w=.26,d=.3,m='wood',cat='beams',extra={})=>{const av=new T.Vector3(...a),bv=new T.Vector3(...b),p=add(id,n,cat,R.box(w,av.distanceTo(bv),d,.012),av.clone().add(bv).multiplyScalar(.5).toArray(),m,[0,0,0],extra);p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bv.sub(av).normalize());return p;};
const support=(a,b)=>{b.supportedBy.push(a.semanticId);interfaces.push({lower:a.semanticId,upper:b.semanticId,expectedGap:0});};
const base=box('base.core','台基 · 砖石台体','base',35.6,1.22,14.8,0,.61,0,'stone');
const cap=box('base.cap','台基 · 压顶石','base',35.9,.28,15.1,0,1.36,0,'stone');support(base,cap);
for(let i=0;i<40;i++)for(let j=0;j<16;j++)box(`base.floor.${i}.${j}`,'台面 · 方砖','base',.875,.035,.92,-17.55+i*.9,1.5175,-7.03+j*.9375,'brick',{supportedBy:['base.cap']});
for(const z of [-7.58,7.58])for(let i=0;i<36;i++)box(`base.facing.${z}.${i}`,'台基 · 石砌面','base',.98,.72,.08,-17.5+i,.79,z,'stone');
for(const x of [-11.1,3.7,11.1])for(let i=0;i<8;i++)box(`base.stair.${x}.${i}`,'踏道 · 独立石阶','base',2.7,(i+1)*.1875,.42,x,(i+1)*.09375,10.7-i*.42,'stone');
// Perimeter includes two end galleries. Interior front posts omitted in the ritual hall.
S.outerX.forEach((x,i)=>[-6,6].forEach((z,j)=>placements.push({id:`outer.${i}.${j}`,x,z,top:6.9,name:'外廊檐柱'})));
for(const x of [-16.65,16.65])for(const z of [-4.5,-1.5,1.5,4.5])placements.push({id:`outer.side.${x}.${z}`,x,z,top:6.9,name:'山面廊柱'});
S.bodyX.forEach((x,i)=>[-4.5,4.5].forEach((z,j)=>placements.push({id:`body.${i}.${j}`,x,z,top:10.15,name:'殿身通高柱'})));
for(const x of [-9.25,-5.55,-1.85,1.85,5.55,9.25])placements.push({id:`inner.north.${x}`,x,z:-1.5,top:10.15,name:'后部内柱（保留）'});
for(const x of [5.55,9.25])placements.push({id:`inner.east.${x}`,x,z:1.5,top:10.15,name:'暖阁内柱'});
for(const c of placements){
 const foot=add(c.id+'.foot',c.name+' · 覆盆柱础','base',R.cylinder(.38,.48,.245,24),[c.x,B+.1225,c.z],'stone');
 const collar=add(c.id+'.collar',c.name+' · 柱础上盘','base',R.cylinder(.34,.38,.035,24),[c.x,B+.2625,c.z],'stone');support(foot,collar);
 const p=add(c.id,c.name,'columns',R.cylinder(.275,.33,c.top-P.columnBase,24),[c.x,(c.top+P.columnBase)/2,c.z],'redWood');support(collar,p);columns.push(p);
}
// Solid stepped bracket arms, each dou/gong a separate semantic component.
const gong=l=>R.extrude([[-l/2,.085],[l/2,.085],[l/2,.01],[l*.39,-.065],[l*.23,-.13],[-l*.23,-.13],[-l*.39,-.065],[-l/2,.01]],.17,.006);
function bracket(id,x,z,y,ang=0){const loc=(a,b,c)=>[x+a*Math.cos(ang)+c*Math.sin(ang),y+b,z-a*Math.sin(ang)+c*Math.cos(ang)];
 const q=(s,g,p,m='paintGreen',rot=0)=>add(id+'.'+s,'斗栱 · '+s,'brackets',g,loc(...p),m,[0,ang+rot,0],{supportedBy:[id.startsWith('lower.mid.')?id.replace('lower.mid.','lower.tie.').replace('.bracket','.beam'):id.split('.bracket')[0]],description:'斗栱为层级与承托关系示意；未逐攒测绘、未制作真实卯口。'});
 q('坐斗',R.box(.47,.18,.47,.012),[0,.09,0],'paintBlue');
 for(let k=0;k<3;k++){q('翘'+k,gong(.84+k*.28),[0,.25+k*.18,.10+k*.13],'paintGreen',Math.PI/2);q('拱'+k,gong(.80+k*.26),[0,.25+k*.18,.26+k*.13],k%2?'paintBlue':'paintGreen');for(const sx of [-1,1])q('散斗'+k+'.'+sx,R.box(.18,.10,.18,.009),[sx*(.26+k*.13),.385+k*.18,.26+k*.13],'gilt');}
}
for(const c of placements.filter(c=>c.id.startsWith('outer')||c.id.startsWith('body'))){const a=Math.abs(c.z)>3?(c.z>0?0:Math.PI):(c.x>0?Math.PI/2:-Math.PI/2);bracket(c.id+'.bracket',c.x,c.z,c.top,a);}
function paintedBay(id,x1,x2,z,y,out=1){const len=x2-x1;box(id+'.beam','檐额枋 · 承托枋','beams',len,.48,.38,(x1+x2)/2,y,z,'redWood');
 box(id+'.paint','彩画 · 蓝地观察分区','ornament',len-.18,.28,.018,(x1+x2)/2,y,z+out*.199,'paintBlue',{description:'彩画采用几何分色示意，不声称复刻原有龙凤纹样或实物浮雕。'});
 for(const sy of [-1,1])box(id+'.edge.'+sy,'彩画 · 金色边线（示意）','ornament',len-.24,.018,.008,(x1+x2)/2,y+sy*.113,z+out*.214,'gilt');
 const diamond=R.extrude([[-.42,0],[0,.095],[.42,0],[0,-.095]],.008,0);add(id+'.lozenge','彩画 · 画心分区（示意）','ornament',diamond,[(x1+x2)/2,y,z+out*.219],'paintGreen');
}
for(const z of [-6,6])for(let i=0;i<S.outerX.length-1;i++){const a=S.outerX[i],b=S.outerX[i+1];paintedBay(`lower.tie.${z}.${i}`,a,b,z,6.62,Math.sign(z));bracket(`lower.mid.${z}.${i}.bracket`,(a+b)/2,z,6.9,z>0?0:Math.PI);}
for(const z of [-4.5,4.5])for(let i=0;i<S.bodyX.length-1;i++)paintedBay(`upper.tie.${z}.${i}`,S.bodyX[i],S.bodyX[i+1],z,9.91,Math.sign(z));
for(const x of [-16.65,16.65])for(let i=0;i<S.outerZ.length-1;i++)beam(`side.tie.${x}.${i}`,'侧廊 · 额枋',[x,6.62,S.outerZ[i]],[x,6.62,S.outerZ[i+1]],.38,.48,'redWood');
// Raised roof framing: transverse ties supported by through columns. Rear struts retained; open front hall below.
for(const x of S.bodyX){box(`frame.main.${x}`,'屋架 · 通长抬梁','beams',.4,.52,9.6,x,10.41,0,'darkWood',{supportedBy:[`body.${S.bodyX.indexOf(x)}.0`,`body.${S.bodyX.indexOf(x)}.1`]});
}
// Front and rear independent doors/window frames, with actual openings between solid members.
function windowBay(id,x,z,w=3.12,front=true){const out=Math.sign(z),extra={supportedBy:[id+'.sill']};
 box(id+'.dado','窗下 · 红墙裙板','walls',w,1.12,.20,x,2.12,z,'redWood');
 box(id+'.sill','吊搭窗 · 下槛','walls',w+.12,.16,.28,x,2.76,z,'redWood');
 box(id+'.top','吊搭窗 · 上槛','walls',w+.12,.16,.28,x,5.76,z,'redWood');
 for(const sx of [-1,1])box(id+'.jamb.'+sx,'吊搭窗 · 抱框','walls',.13,2.84,.23,x+sx*(w/2-.065),4.26,z,'redWood');
 // Four leaves: thin paper backed by real separate slats; no painted fake holes.
 const leafCount=id==='south.window.0'?2:4;for(let leaf=0;leaf<leafCount;leaf++){const xx=x-w/2+(leaf+.5)*w/leafCount,lw=w/leafCount-.04;
 box(id+'.paper.'+leaf,'吊搭窗 · 外糊纸（示意）','walls',lw-.08,2.62,.012,xx,4.26,z+out*.035,'paper');
 for(const sy of [-1,1])box(id+'.leafRail.'+leaf+'.'+sy,'吊搭窗 · 窗扇横框','walls',lw,.065,.075,xx,4.26+sy*1.34,z+out*.065,'redWood');
 for(const sx of [-1,1])box(id+'.leafStile.'+leaf+'.'+sx,'吊搭窗 · 窗扇边梃','walls',.055,2.62,.075,xx+sx*(lw/2-.028),4.26,z+out*.065,'redWood');
 for(let k=0;k<5;k++)box(id+'.slat.'+leaf+'.'+k,'吊搭窗 · 独立直棂','walls',.026,2.62,.04,xx+(k-2)*(lw-.15)/5,4.26,z+out*.09,'redWood',extra);
 }
 box(id+'.header','窗上 · 红板','walls',w,.63,.18,x,6.155,z,'redWood');
}
for(let i=0;i<7;i++){const x=(S.bodyX[i]+S.bodyX[i+1])/2;windowBay('north.window.'+i,x,-4.5);if(i!==4)windowBay('south.window.'+i,x,4.5);}
const dx=S.doorX;
for(const sx of [-1,1]){box('door.jamb.'+sx,'东一次间门 · 抱框','walls',.20,4.73,.30,dx+sx*1.60,3.9,4.5,'redWood');
box('door.leaf.'+sx,'东一次间门 · 双扇板门','walls',1.44,4.35,.135,dx+sx*.74,3.735,4.5,'redWood');
for(let j=0;j<3;j++)box('door.rail.'+sx+'.'+j,'板门 · 背面穿带','walls',1.37,.12,.10,dx+sx*.74,2.2+j*1.3,4.39,'darkWood');
add('door.handle.'+sx,'板门 · 铜拉环','walls',new T.TorusGeometry(.11,.018,8,24),[dx+sx*.22,3.6,4.59],'bronze');
}
box('door.lintel','东一次间门 · 上槛','walls',3.45,.22,.32,dx,6.22,4.5,'redWood');
box('door.threshold','东一次间门 · 门槛','walls',3.20,.12,.35,dx,1.60,4.5,'darkWood');
// End walls and upper eaves band.
for(const x of [-12.95,12.95])box('wall.end.'+x,'山面 · 红墙','walls',.28,4.9,8.82,x,4.0,0,'redWood');
for(const z of [-4.5,4.5])for(let i=0;i<7;i++){const x=(S.bodyX[i]+S.bodyX[i+1])/2;box(`upper.panel.${z}.${i}`,'重檐间 · 红色围护板','walls',3.34,1.15,.14,x,9.06,z,'redWood');paintedBay(`upper.band.${z}.${i}`,S.bodyX[i]+.12,S.bodyX[i+1]-.12,z,9.16,Math.sign(z));}
for(const x of [-12.95,12.95])box('upper.end.'+x,'重檐间 · 侧面围护','walls',.16,1.15,8.8,x,9.06,0,'redWood');
// Non-centred interior partitions. Leave door apertures in both partitions.
function partition(id,x,doorZ){for(const [a,b] of [[-4.35,doorZ-.7],[doorZ+.7,4.35]])if(b>a)box(id+'.panel.'+a,'内部分隔 · 木板墙','stage',.14,4.7,b-a,x,3.90,(a+b)/2,'redWood');box(id+'.header','内门 · 过梁','stage',.16,1.25,1.4,x,5.625,doorZ,'redWood');for(const sz of [-1,1])box(id+'.jamb.'+sz,'内门 · 门框','stage',.20,3.45,.12,x,3.175,doorZ+sz*.70,'darkWood');}
partition('interior.westStore',-9.25,1.65);partition('interior.eastWarm',5.55,1.65);
// Three-sided kang in ritual hall; wooden surface boards retain independent identities.
function kang(id,x,z,w,d){const p=box(id+'.body','祭祀通殿 · 炕体','stage',w,.65,d,x,1.86,z,'redWood');for(let i=0;i<Math.ceil(w/.55);i++){const n=Math.ceil(w/.55);box(id+'.board.'+i,'炕面 · 独立面板','stage',w/n-.008,.07,d-.04,x-w/2+(i+.5)*w/n,2.22,z,'darkWood',{supportedBy:[p.semanticId]});}}
kang('interior.kang.north',-3.7,-3.65,10.8,1.45);kang('interior.kang.south',-3.7,3.65,10.8,1.45);kang('interior.kang.west',-8.50,0,1.45,5.78);
// North-side kitchen. Stove body contains true cut-out rings around the iron bowls.
box('interior.kitchen.screen','门对面 · 灶间隔屏','stage',3.3,2.6,.13,3.70,2.835,-1.85,'darkWood');
const potXs=[2.405,3.65,4.95],radii=[.525,.68,.58];
const shape=new T.Shape([new T.Vector2(-1.85,-1.08),new T.Vector2(1.85,-1.08),new T.Vector2(1.85,1.08),new T.Vector2(-1.85,1.08)]);
for(let k=0;k<3;k++){const hole=new T.Path(),r=radii[k]+.005,c=potXs[k]-3.7;hole.moveTo(c+r,0);for(let j=1;j<72;j++){const a=-j/72*Math.PI*2;hole.lineTo(c+r*Math.cos(a),r*Math.sin(a));}hole.closePath();shape.holes.push(hole);}
const stove=new T.ExtrudeGeometry(shape,{depth:.43,bevelEnabled:false,curveSegments:36});stove.rotateX(-Math.PI/2);
add('interior.stove','后檐锅灶 · 三孔灶体','stage',stove,[3.62,1.535,-3.2],'brick',[0,0,0],{evidenceIds:['D-001','E-ASSUMED'],description:'灶南北宽2.16米、地上高0.43米采用文献；东西沿后窗通面阔，本版3.7米及孔序推定，整组西移0.08米避让东隔墙。未建地下烟道火坑。'});
for(let k=0;k<3;k++){const r=radii[k],profile=[];for(let j=0;j<=12;j++){const a=j/12*Math.PI/2;profile.push(new T.Vector2(Math.max(.018,r*Math.sin(a)),-.37*Math.cos(a)));}for(let j=12;j>=0;j--){const a=j/12*Math.PI/2;profile.push(new T.Vector2(Math.max(.008,(r-.025)*Math.sin(a)),-.345*Math.cos(a)+.005));}profile.push(profile[0].clone());const pot=new T.LatheGeometry(profile,36);add('interior.pot.'+k,'祭祀锅灶 · 铁锅 '+(k+1),'stage',pot,[potXs[k]-.08,1.965,-3.2],'bronze',[0,0,0],{evidenceIds:['D-001','E-ASSUMED'],description:'锅径采用文献记载1.05/1.36/1.16米；锅深简化，东西锅序推定。'});}
// West storage: freestanding shrine cabinet without speculative deity figures.
box('interior.store.plinth','西端藏神亭室 · 底座','stage',2.35,.30,1.8,-11.1,1.685,-2.8,'darkWood');
for(const sx of [-1,1])box('interior.store.post.'+sx,'藏神亭 · 立框','stage',.13,2.9,.13,-11.1+sx*1.05,3.285,-2.1,'redWood');
box('interior.store.back','藏神亭 · 背板','stage',2.2,2.9,.10,-11.1,3.285,-3.60,'redWood');box('interior.store.top','藏神亭 · 顶板','stage',2.48,.16,1.8,-11.1,4.815,-2.8,'darkWood');
for(let j=0;j<2;j++)box('interior.store.shelf.'+j,'藏神亭 · 层板','stage',2.2,.08,1.5,-11.1,2.75+j*1.15,-2.82,'wood');
// East bridal chamber, distinct bed frame, floor-standing screen and table.
const bx=11.1,bz=-3.0;box('interior.bed.platform','东暖阁 · 喜床床座','stage',2.7,.55,2.1,bx,1.81,bz,'redWood');box('interior.bed.mattress','东暖阁 · 红色床面','stage',2.48,.12,1.9,bx,2.145,bz,'cabinet');
for(const sx of [-1,1])for(const sz of [-1,1])box(`interior.bed.post.${sx}.${sz}`,'喜床 · 帐架立柱','stage',.12,2.85,.12,bx+sx*1.25,3.63,bz+sz*.95,'redWood');
for(const sz of [-1,1])box('interior.bed.top.'+sz,'喜床 · 帐架横梁','stage',2.66,.16,.16,bx,5.135,bz+sz*.95,'gilt');
for(const sx of [-1,1])box('interior.bed.side.'+sx,'喜床 · 帐架纵梁','stage',.16,.16,2.06,bx+sx*1.25,5.135,bz,'gilt');
box('interior.bed.back','喜床 · 背围','stage',2.6,1.0,.10,bx,2.7,bz-.92,'redWood');
for(const sx of [-1,1])box('interior.bed.curtain.'+sx,'喜床 · 帘幔（数字分件）','stage',.48,2.70,.055,bx+sx*1.02,3.64,bz+.96,'cabinet');
box('interior.warm.table','东暖阁 · 案面','stage',2.1,.14,1.0,7.8,2.47,1.7,'darkWood');
for(const x of [6.9,8.7])for(const z of [1.3,2.1])box(`interior.warm.tableleg.${x}.${z}`,'暖阁案 · 足','stage',.12,.865,.12,x,1.9675,z,'redWood');
// Flat panel ceiling on an explicit beam grid; revealable separately from roofs.
for(let i=0;i<7;i++)for(let j=0;j<3;j++){const x=(S.bodyX[i]+S.bodyX[i+1])/2,z=-3+j*3;box(`ceiling.panel.${i}.${j}`,'室内 · 天花数字观察分区','ceiling',3.38,.08,2.67,x,6.61,z,'ceilingPaint');}
for(const x of S.bodyX)box('ceiling.grid.x.'+x,'天花 · 纵向承托枋','ceiling',.25,.25,9,x,6.46,0,'redWood');for(const z of [-4.5,-1.5,1.5,4.5])box('ceiling.grid.z.'+z,'天花 · 横向承托枋','ceiling',25.9,.25,.25,0,6.46,z,'redWood');
window.completeKunningStructure=function(R,P,report){
// Roof-driven supports use the exact generated purlin underside as the common datum.
for(const rec of report.supportPoints){const id=rec.requiredSupport,isX=Math.abs(rec.b[0]-rec.a[0])>.1,y=rec.bottomY,h=.24;
const low=rec.a,high=rec.b,len=new T.Vector3(...low).distanceTo(new T.Vector3(...high));
const carrier=box(id,'屋架 · 承檩枋','beams',isX?len:.32,h,isX?.32:len,(low[0]+high[0])/2,y-h/2,(low[2]+high[2])/2,'darkWood');
interfaces.push({lower:id,upper:rec.id,expectedGap:0});
if(id.includes('lower')&&id.includes('outer')){
 const anchors=isX?S.outerX:S.outerZ.filter(z=>z>=low[2]&&z<=high[2]);
 anchors.forEach((v,i)=>{const x=isX?v:low[0],z=isX?low[2]:v,bottom=7.695,top=y-h;if(top>bottom)box(id+'.pad.'+i,'斗栱上 · 承托垫木','beams',.34,top-bottom,.34,x,(bottom+top)/2,z,'wood');});
}else if(id.includes('upper')&&id.includes('long.')){
 const z=low[2],xs=S.bodyX.filter(x=>x>low[0]+.20&&x<high[0]-.20),top=y-h;
 xs.forEach((x,i)=>{const bottom=10.67;const p=box(id+'.post.'+i,'屋架 · 承檩瓜柱','beams',.30,top-bottom,.30,x,(bottom+top)/2,z,'wood',{supportedBy:[`frame.main.${x}`]});carrier.supportedBy.push(p.semanticId);interfaces.push({lower:p.semanticId,upper:id,expectedGap:0});});
}else{
 // Tie-back corbels or low posts bear on the through-column frame. The concealed joints are interpretive.
 const bottom=id.includes('lower')?6.9:10.67,top=y-h;
 const anchors=isX?S.bodyX.filter(x=>x>=low[0]&&x<=high[0]):[-3,0,3].filter(z=>z>=low[2]&&z<=high[2]);
 anchors.forEach((v,i)=>{const x=isX?v:low[0],z=isX?low[2]:v;if(top>bottom){const p=box(id+'.post.'+i,'屋架 · 檩下承托柱','beams',.28,top-bottom,.28,x,(bottom+top)/2,z,'wood');carrier.supportedBy.push(p.semanticId);interfaces.push({lower:p.semanticId,upper:id,expectedGap:0});}
 if(!isX){const nearX=Math.sign(x)*12.95;box(id+'.cross.'+i,'屋架 · 山面伸出梁','beams',Math.abs(x-nearX)+.28,.30,.30,(x+nearX)/2,bottom-.15,z,'darkWood');}
 });
}
}
P.structureDiagnostics.parts=R.parts.filter(p=>p.system!=='roof').length;
};
P.structureDiagnostics={columns:columns.length,interfaces,placementCount:placements.length,reducedColumns:true,parts:R.parts.length,limitations:['Overall metric dimensions inferred','No authentic mortise geometry','Interior exhibits are spatial approximations','No full assembly collision proof']};return P.structureDiagnostics;
};})();
