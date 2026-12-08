/* White Horse Temple Daxiong Hall. Frame and envelopes are an interpretation of
 * published dimensions and photographs, not a measured timber schedule. */
(function(){'use strict';window.buildPagodaStructure=function(R,P){
 const start=R.parts.length,contacts=[],T=THREE,W=P.width/2,D=P.depth/2,Y=P.baseY;
 const evidence='五间悬山大雄殿参照现状；柱网分配、梁架截面、隐藏节点与砖石分块为建模推定。';
 const add=(name,g,pos,material='wood',category='beams',level=2,rotation=[0,0,0])=>R.part({name,geometry:g,position:pos,material,category,level,rotation,description:evidence});
 const box=(name,w,h,d,x,y,z,m='wood',c='beams',l=2,b=.008)=>add(name,R.box(w,h,d,b),[x,y,z],m,c,l);
 const contact=(a,b,axis='y',expectedGap=0)=>contacts.push({a:a.name,b:b.name,axis,expectedGap,tolerance:.001,kind:'declared axial support'});
 const ground=box('台基·连续夯土石包承台',24.7,1.08,16.1,0,.54,0,'stone','base',0,.01);
 const floor=box('台基·连续墁地承托层',24.9,.12,16.3,0,1.14,0,'floorStone','base',0,.008);contact(ground,floor);
 // Individual paving stones cover the datum; fine joints are intentional.
 for(let i=0;i<24;i++)for(let j=0;j<15;j++)box(`台基·地面铺石${i+1}-${j+1}`,1.03,.025,1.08,(i-11.5)*1.035,1.2125,(j-7)*1.085,'floorStone','base',0,.002);
 // Six-sided moon terrace: rear edge, two side edges, clipped front corners.
 const outline=[[-8.7,7.8],[8.7,7.8],[8.7,11.7],[5.8,14.0],[-5.8,14.0],[-8.7,11.7]];
 const shape=new T.Shape(outline.map(p=>new T.Vector2(p[0],p[1])));shape.closePath();
 const terrace=new T.ExtrudeGeometry(shape,{depth:1.2,bevelEnabled:false,steps:1});terrace.rotateX(Math.PI/2);terrace.translate(0,1.2,0);
 add('月台·六边形石筑台体',terrace,[0,0,0],'stone','base',0);
 for(let j=0;j<6;j++){const a=outline[j],b=outline[(j+1)%6],len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(len/1.15);for(let i=0;i<n;i++){const t=(i+.5)/n;const p=box(`月台·边沿压顶${j+1}-${i+1}`,len/n,.11,.28,a[0]+(b[0]-a[0])*t,1.245,a[1]+(b[1]-a[1])*t,'stone','base',0,.008);p.quaternion.setFromEuler(new T.Euler(0,-Math.atan2(b[1]-a[1],b[0]-a[0]),0));}}
 for(let j=0;j<6;j++)box(`月台·中央石阶${j+1}`,5.7,.2*(j+1),.54,0,.1*(j+1),16.77-j*.50,'stone','base',0,.008);
 contact(R.parts.find(p=>p.name==='月台·六边形石筑台体'),R.parts.find(p=>p.name==='月台·中央石阶6'),'z');
 // Two stone cheek blocks flank the flight, never across the central path.
 for(const s of [-1,1]){const g=R.extrude([[-1.65,0],[1.65,0],[1.65,1.28],[-1.65,.12]],.28,.006);const p=add((s<0?'西':'东')+'月台·阶旁垂带石',g,[s*3.05,0,15.1],'stone','base',0,[0,Math.PI/2,0]);}
 // Main perimeter and two side interior frame lines. Central shrine stays clear.
 const grid=[];P.xGrid.forEach((x,ix)=>P.zGrid.forEach((z,iz)=>{if(iz===0||iz===4||ix===0||ix===5||(Math.abs(x)===7.1&&(iz===1||iz===3)))grid.push({x,z,ix,iz});}));
 const columns=[],caps=[];for(const {x,z,ix,iz} of grid){const prefix=`柱网${ix+1}-${iz+1}`;
 const base=add(prefix+'·方形柱础',R.box(.68,.255,.68,.035),[x,1.3525,z],'stone','columns',1);contact(floor,base,'y',.025);
 const col=add(prefix+'·收分木柱',R.cylinder(.22,.265,P.columnTop-P.columnBase,28),[x,(P.columnTop+P.columnBase)/2,z],'redWood','columns',1);contact(base,col);columns.push(col);
 const cap=box(prefix+'·柱头坐斗',.58,.22,.58,x,5.66,z,'darkWood','brackets',2);contact(col,cap);caps.push(cap);
 }
 // Ring ties sit against the column heads with intentional shallow housing.
 for(const sz of [-1,1])for(let i=0;i<5;i++){const x=(P.xGrid[i]+P.xGrid[i+1])/2,w=P.xGrid[i+1]-P.xGrid[i];
 box(`${sz>0?'南':'北'}檐·额枋${i+1}`,w+.03,.42,.30,x,5.50,sz*D,'redWood','beams',2);
 box(`${sz>0?'南':'北'}檐·青绿彩画枋${i+1}`,w-.12,.34,.025,x,5.52,sz*(D+.163),'paintGreen','beams',2,.003);
 for(const y of [5.38,5.66])box(`${sz>0?'南':'北'}檐·彩画边线${i+1}-${y}`,w-.17,.016,.016,x,y,sz*(D+.181),'gilt','beams',2,.002);
 for(let k=0;k<5;k++){const xx=x+(k-2)*(w-.5)/5;const geo=new T.TorusGeometry(.09,.008,6,20);add(`${sz>0?'南':'北'}檐·彩画圆纹${i+1}-${k+1}`,geo,[xx,5.52,sz*(D+.185)],'paintBlue','beams',2,[0,sz>0?0:Math.PI,0]);}
 }
 for(const sx of [-1,1])for(let j=0;j<4;j++){const z=(P.zGrid[j]+P.zGrid[j+1])/2,d=P.zGrid[j+1]-P.zGrid[j];box(`${sx>0?'东':'西'}山·柱头联系枋${j+1}`,.34,.42,d+.03,sx*W,5.5,z,'wood','beams',2);}
 // Compact three-tier brackets. Each arm and block bears on the preceding tier.
 for(const sz of [-1,1])for(let j=0;j<15;j++){
 const x=-11.15+j*22.3/14,label=`${sz>0?'南':'北'}檐承托${j+1}`;
 box(label+'·底托',.28,.16,.40,x,5.79,sz*7.1,'darkWood','brackets',2);
 for(let k=0;k<3;k++){const y=5.92+k*.19;
 const arm=R.extrude([[-.42,0],[-.30,-.06],[-.13,-.10],[.13,-.10],[.30,-.06],[.42,0],[.42,.09],[-.42,.09]],.17,.008);
 add(label+`·横栱${k+1}`,arm,[x,y,sz*(7.1+k*.12)],'paintGreen','brackets',2);
 for(const xx of [-.28,.28])box(label+`·升斗${k+1}-${xx}`, .20,.10,.22,x+xx,y+.14,sz*(7.1+k*.12),'darkWood','brackets',2);
 const behindPlaque=sz>0&&Math.abs(x)<1.9;
 box(label+`·出挑承托${k+1}`,.15,.18,behindPlaque?.46:.50+k*.22,x,y+.035,sz*(behindPlaque?7.12:7.15+k*.13),'wood','brackets',2);
 box(label+`·横栱边线${k+1}`,.72,.016,.008,x,y+.05,sz*(7.1+k*.12+.091),'paintBlue','brackets',2,.001);
 }
 }
 // Side primary frames avoid passing through the double shrine.
 for(const x of [-W,-7.1,7.1,W]){
 // The outer round purlin originally buried 103 mm into a rectangular
 // main beam. Cut the beam's real upper seat to the lower purlin polygon.
 const roofY=z=>P.roof.eaveY+(P.roof.ridgeY-P.roof.eaveY)*Math.pow(Math.max(0,1-Math.abs(z)/P.roof.eaveHalfDepth),1.55),stops=[-7.1,0,7.1];
 const circle=Array.from({length:13},(_,j)=>({z:.16*Math.cos(j*Math.PI/12),y:-.16*Math.sin(j*Math.PI/12)})).sort((a,b)=>a.z-b.z);
 const lower=z=>{let value=6.22;for(const station of [-7.1,7.1]){const q=z-station;for(let j=0;j<12;j++)if(q>=circle[j].z-1e-8&&q<=circle[j+1].z+1e-8){const a=circle[j],b=circle[j+1];value=Math.min(value,roofY(station)-.36+a.y+(b.y-a.y)*(q-a.z)/(b.z-a.z));}}return value;};
 for(const station of [-7.1,7.1])for(const v of circle){const z=station+v.z;if(z>-7.1+1e-6&&z<7.1-1e-6)stops.push(z);}
 stops.sort((a,b)=>a-b);const roots=[];for(let j=0;j<stops.length-1;j++){const a=stops[j],b=stops[j+1],ya=lower(a),yb=lower(b);if((ya<6.219999&&yb>=6.219999)||(yb<6.219999&&ya>=6.219999)){let l=a,h=b;for(let k=0;k<30;k++){const m=(l+h)/2;if((lower(m)<6.219999)===(ya<6.219999))l=m;else h=m;}roots.push((l+h)/2);}}
 const all=stops.concat(roots).sort((a,b)=>b-a).filter((z,j,a)=>!j||a[j-1]-z>1e-5),profile=[[-7.1,5.77],[7.1,5.77],...all.map(z=>[z,lower(z)])];
 const frame=add(`梁架·通进深主梁${x}`,R.extrude(profile,.35,0),[x,0,0],'wood','beams',2,[0,Math.PI/2,0]);frame.description+=' 两端承圆檩处为真实实体凹口，非重叠木块；凹口是解释性节点处理。';
 for(const z of [-3.55,3.55]){const p=caps.find(p=>Math.abs(p.position.x-x)<.01&&Math.abs(p.position.z-z)<.01);if(p)contact(p,frame);}
 }
 // Brick skin is rendered as independent courses, with continuous cores behind.
 const sideCore=[];for(const sx of [-1,1]){const a=box(`${sx>0?'东':'西'}山墙·连续砖墙芯`,.42,4.25,14.2,sx*W,3.325,0,'wallRed','walls',1,.005);sideCore.push(a);
 for(let j=0;j<24;j++)for(let k=0;k<27;k++){const z=-7.1+(k+.5)*14.2/27;box(`${sx>0?'东':'西'}山墙·砖${j+1}-${k+1}`,.025,.166,14.2/27-.012,sx*(W+.223),1.2+(j+.5)*4.25/24,z,j<5?'stone':'wallRed','walls',1,.002);}
 }
 box('北墙·连续砖墙芯',22.8,4.25,.42,0,3.325,-7.1,'wallRed','walls',1,.005);
 for(let j=0;j<24;j++)for(let k=0;k<42;k++)box(`北墙·砖${j+1}-${k+1}`,22.8/42-.012,.166,.025,-11.4+(k+.5)*22.8/42,1.2+(j+.5)*4.25/24,-7.323,j<5?'stone':'wallRed','walls',1,.002);
 // Front: closed end bays, two lattice bays, a three-opening central doorway.
 for(const sx of [-1,1]){
 const side=sx>0?'东':'西',edge=(7.1+11.4)/2;
 box(side+'前梢间·砖墙芯',4.30,4.25,.42,sx*edge,3.325,7.1,'wallRed','walls',1);
 for(let j=0;j<24;j++)for(let k=0;k<9;k++)box(`${side}前梢间·砖${j+1}-${k+1}`,4.3/9-.012,.166,.025,sx*edge-2.15+(k+.5)*4.3/9,1.2+(j+.5)*4.25/24,7.323,j<5?'stone':'wallRed','walls',1,.002);
 const cx=sx*4.8;
 box(side+'次间·灰砖窗下墙',4.6,1.04,.42,cx,1.72,7.1,'stone','walls',1);
 box(side+'次间·窗台压石',4.6,.12,.50,cx,2.30,7.1,'stone','walls',1);
 const w=4.35/6;
 for(let leaf=0;leaf<6;leaf++){const xx=cx-4.35/2+(leaf+.5)*w,prefix=side+'次间·窗扇'+(leaf+1);
 for(const sign of [-1,1])box(prefix+`·边梃${sign}`,.064,2.92,.11,xx+sign*(w/2-.032),3.82,7.15,'redWood','walls',1,.006);
 for(const [y,h] of [[2.48,.24],[2.70,.08],[4.77,.08],[5.10,.30]])box(prefix+`·横框${y}`,w-.10,h,.11,xx,y,7.15,'redWood','walls',1,.005);
 box(prefix+'·裙板',w-.12,.18,.045,xx,2.48,7.15,'redWood','walls',1,.002);
 box(prefix+'·上绦环板',w-.12,.24,.045,xx,5.10,7.15,'redWood','walls',1,.002);
 for(let q=0;q<6;q++)box(prefix+`·直棂${q+1}`,.021,1.99,.035,xx+(q-2.5)*(w-.18)/5,3.735,7.15,'redWood','walls',1,.002);
 for(const y of [2.86,3.00,3.64,3.78,4.48,4.62])box(prefix+`·横棂${y}`,w-.12,.018,.035,xx,y,7.15,'redWood','walls',1,.001);
 }
 }
 for(const x of [-2.38,-.82,.82,2.38])box(`明间·门框立梃${x}`,.12,4.17,.20,x,3.285,7.14,'redWood','walls',1,.008);
 box('明间·门框上槛',4.88,.22,.20,0,5.26,7.14,'redWood','walls',1,.008);
 box('明间·低门槛',4.88,.09,.27,0,1.245,7.14,'redWood','walls',1,.008);
 // Low barrier leaves are hinged to the real doorway stiles and rotated
 // 90 degrees inward. Clearance under the leaf is intentional; hinges carry it.
 for(const sx of [-1,1]){
 const x=sx*2.38,zmid=6.54,label=`明间·内开低栏${sx}`;
 const jamb=R.parts.find(p=>p.name===`明间·门框立梃${x}`);
 const hingeStile=box(label+'·铰侧端梃',.085,.92,.08,x,1.76,7.00,'redWood','walls',1,.004);
 const freeStile=box(label+'·自由端梃',.085,.92,.08,x,1.76,6.06,'redWood','walls',1,.004);
 const rails=[];for(const y of [1.35,2.15])rails.push(box(label+`·横档${y}`,.085,.07,1.00,x,y,zmid,'redWood','walls',1,.004));
 for(let j=0;j<6;j++){const spindle=box(label+`·短棂${j+1}`,.045,.73,.045,x,1.75,6.19+j*.155,'redWood','walls',1,.003);contact(rails[0],spindle);contact(spindle,rails[1]);}
 for(const y of [1.45,2.05]){
 const pintle=add(label+`·铁枢轴${y}`,R.cylinder(.025,.025,.16,12),[x,y,7.04],'bronze','walls',1);
 const keeper=box(label+`·枢轴座${y}`,.11,.06,.08,x,y,7.02,'bronze','walls',1,.003);
 keeper.supportedBy=jamb.name;pintle.supportedBy=keeper.name;hingeStile.supportedBy=pintle.name;
 }
 // Leaf endpoint meets the doorway's inner face at z=7.04 m.
 contact(hingeStile,jamb,'z');
 }
 P.structureDiagnostics={parts:R.parts.length-start,columns:columns.length,contacts,scope:'参数柱础-木柱-坐斗与台基连接；其余互搭为解释性做法，非全模型碰撞证明。',uncertainties:['柱网、梁架截面、分间尺寸及石月台尺寸未取得测绘图。','墙芯连续，外砖以数字观察分区表达；砖缝为设计留缝。']};
 return P.structureDiagnostics;
};})();
