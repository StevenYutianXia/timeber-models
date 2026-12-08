/* Authored 3-bay hall with intact opening voids and shared support datums. */
(function(){window.buildPagodaStructure=function(R,P){
const T=THREE,C=P.interfaceContracts,desc='E-ARCH / E-PHOTO：三间六椽、五铺作双下昂。尺度、隐蔽榫卯与墙内柱位为推定。';
const add=(n,g,pos,m='wood',c='beams',l=2)=>R.part({name:n,geometry:g,position:pos,material:m,category:c,level:l,description:desc,evidenceIds:['E-ARCH','E-PHOTO']});
const box=(n,w,h,d,x,y,z,m='wood',c='beams',l=2,b=.005)=>add(n,R.box(w,h,d,b),[x,y,z],m,c,l);
const touch=(a,b,gap=0)=>C.push({a:a.name,b:b.name,axis:'y',expectedGap:gap,tolerance:.003,kind:'bearing; shared height datum'});
const base=box('台基·石砌芯体',12.25,.48,10.30,0,.24,0,'stone','base',0,.008),paving=box('台基·压顶石板',12.36,.12,10.40,0,.54,0,'floorStone','base',0,.004);touch(base,paving);
for(const sign of [-1,1])for(let row=0;row<2;row++)for(let i=0;i<17;i++)box(`台基砌石·${sign}侧 ${row}-${i}`,12.25/17-.007,.236,.14,-6.125+(i+.5)*12.25/17,.12+row*.24,sign*5.105,'stone','base',0,.004);
for(const sign of [-1,1])for(let row=0;row<2;row++)for(let i=0;i<14;i++)box(`台基砌石·山面${sign} ${row}-${i}`,.14,.236,10.3/14-.007,sign*6.075,.12+row*.24,-5.15+(i+.5)*10.3/14,'stone','base',0,.004);
for(let i=0;i<3;i++){const h=(i+1)*.2,d=(3-i)*.34;box('石阶·第 '+(i+1)+' 级',3.25,h,d,0,h/2,5.2+d/2,'stone','base',0,.006);}
const posts=[];
for(let iz=0;iz<4;iz++)for(let ix=0;ix<4;ix++)if(ix===0||ix===3||iz===0||iz===3){const x=P.xGrid[ix],z=P.zGrid[iz],n=`檐柱 ${ix+1}-${iz+1}`;
const foot=add(n+'·覆盆石础',R.revolve([[0,0],[.35,0],[.35,.055],[.31,.12],[.255,.22],[0,.22]].map(a=>new T.Vector2(...a)),32),[x,.6,z],'stone','columns',1);touch(paving,foot);
const col=add(n+'·旧木柱身',R.cylinder(.22,.25,3.93,32),[x,2.785,z],'wood','columns',1);touch(foot,col);posts.push(col);}
for(const z of [-4.5,4.5])for(let i=0;i<3;i++)box(`阑额·${z>0?'南':'北'}檐 ${i+1}`,P.xGrid[i+1]-P.xGrid[i]+.04,.30,.25,(P.xGrid[i]+P.xGrid[i+1])/2,4.60,z);
for(const x of [-5.4,5.4])for(let i=0;i<3;i++)box(`阑额·${x>0?'东':'西'}山 ${i+1}`,.25,.30,P.zGrid[i+1]-P.zGrid[i]+.04,x,4.60,(P.zGrid[i]+P.zGrid[i+1])/2);
function bracket(x,z,yaw,label,col){const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw),origin=new T.Vector3(x,0,z);const loc=(n,g,px,y,pz)=>{const p=add(label+'·'+n,g,new T.Vector3(px,y,pz).applyQuaternion(rot).add(origin).toArray(),'wood','brackets');p.quaternion.copy(rot);return p;};
const dou=label.startsWith('转角侧面')?R.parts.find(p=>p.name===`柱头铺作 ${x}/${z}·栌斗`):loc('栌斗',R.extrude([[-.25,0],[.25,0],[.31,.20],[.31,.28],[-.31,.28],[-.31,.20]],.52,0),0,4.75,0);if(col)touch(col,dou);
const gong=(length)=>R.extrude([[-length/2,.10],[length/2,.10],[length/2,.025],[length*.35,-.10],[-length*.35,-.10],[-length/2,.025]],.19,.003);
loc('泥道栱',gong(1.28),0,5.08,0);for(const s of [-1,1])loc('泥道散斗 '+s,R.box(.24,.14,.23,.003),s*.49,5.25,0);
// The ang head and transverse gong share a 5.28 + tier*.31 bearing datum.
// The first ang tail seats on the mudao gong; these are interpretive housings,
// not a claim that hidden historic mortises have been surveyed.
for(let tier=0;tier<2;tier++){const depth=.57+tier*.38,y=5.30+tier*.31,headSeat=.08-.10,tailSeat=tier===0?-.117:-.01;
const angProfile=[[-.34,.13],[depth-.11,headSeat],[depth+.11,headSeat],[depth+.22,-.10],[depth+.30,-.17],[depth+.17,-.22],[.12,tailSeat],[-.34,tailSeat]];
const ang=loc('第'+(tier+1)+'下昂',R.extrude(angProfile,.18,0),0,y,0);ang.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI/2));
loc('第'+(tier+1)+'跳横栱',gong(1.38+tier*.18),0,y+.08,depth);for(const s of [-1,1])loc('第'+(tier+1)+'跳散斗 '+s,R.box(.25,.15,.24,.003),s*(.54+tier*.08),y+.25,depth);
loc('第'+(tier+1)+'跳交互斗',R.box(.24,.16,.24,.003),0,y+.26,depth);}
loc('耍头',R.extrude([[-.3,.07],[1.07,.07],[1.15,0],[1.03,-.1],[-.3,-.1]],.19,.002),0,5.88,0).quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI/2));
return loc('令栱上替木',R.box(1.75,.12,.26,.004),0,6.00,.95);}
for(const p of posts){const x=p.position.x,z=p.position.z;if(Math.abs(z)>4){bracket(x,z,z>0?0:Math.PI,`柱头铺作 ${x}/${z}`,p);if(Math.abs(x)>5)bracket(x,z,x>0?Math.PI/2:-Math.PI/2,`转角侧面铺作 ${x}/${z}`,null);}else bracket(x,z,x>0?Math.PI/2:-Math.PI/2,`山面铺作 ${x}/${z}`,p);}
// No interpolated bracket set is asserted as surviving original fabric.
for(const z of [-4.5,4.5])box(`梁架·柱头通枋 ${z}`,11.10,.24,.30,0,5.83,z);
for(const x of [-5.4,5.4])box(`梁架·山面通枋 ${x}`,.30,.24,9.30,x,5.83,0);
for(const x of P.columnXs)box('梁架·六椽栿 '+x,.38,.48,9.55,x,5.71,0);
const low=.6,high=4.57;
for(const s of [-1,1]){box(`${s>0?'东':'西'}山墙·砖砌芯体`,.48,high-low,9.0,s*5.4,(low+high)/2,0,'brickWall','walls',1);box(`${s>0?'东':'西'}山墙·内抹灰`,.024,high-low-.04,8.52,s*5.148,(low+high)/2,0,'plaster','walls',1,.001);box(`${s>0?'东':'西'}山墙·外土黄抹面`,.024,high-low-.48,9.0,s*5.652,(low+high+.48)/2,0,'plaster','walls',1,.001);}
box('后墙·砖芯',10.8,high-low,.48,0,(low+high)/2,-4.5,'brickWall','walls',1);for(const s of [-1,1])box('后墙·抹灰 '+s,10.32,high-low-.05,.024,0,(low+high)/2,-4.5+s*.252,'plaster','walls',1,.001);
// Infill follows the roof underside behind the timber brackets. It closes the
// otherwise false daylight strip while keeping brackets separately removable.
const rr=P.roof,roofY=z=>rr.eaveY+(rr.ridgeY-rr.eaveY)*Math.pow(Math.max(0,1-Math.abs(z)/rr.eaveHalfDepth),1.45),hipZ=x=>rr.hipJoinZ+(rr.eaveHalfDepth-rr.hipJoinZ)*Math.max(0,Math.min(1,(Math.abs(x)-rr.gableHalfWidth)/(rr.eaveHalfWidth-rr.gableHalfWidth)));
const frontTop=roofY(4.5)-.23;
for(const z of [-4.5,4.5])for(let i=0;i<3;i++)box('上檐墙带·'+z+'/'+i,P.xGrid[i+1]-P.xGrid[i],frontTop-high,.34,(P.xGrid[i]+P.xGrid[i+1])/2,(frontTop+high)/2,z-.32*Math.sign(z),'plaster','walls',1,.001);
for(const side of [-1,1])for(let i=0;i<12;i++){const a=-4.5+i*.75,b=a+.75,top=z=>roofY(Math.max(Math.abs(z),hipZ(5.4)))-.23;const poly=[[-.375,high],[.375,high],[.375,top(a)],[-.375,top(b)]];const p=add('山墙上部·随坡封护 '+side+'/'+i,R.extrude(poly,.34,0),[side*5.08,0,(a+b)/2],'plaster','walls',1);p.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2);}
// Front central door and two grille windows are actual open apertures.
for(const s of [-1,1]){const mid=3.65,ww=2.90,min=1.9,max=5.4,wl=mid-ww/2,wr=mid+ww/2;
box('前墙·次间窗下 '+s,max-min,1.35,.48,s*mid,1.275,4.5,'brickWall','walls',1);box('前墙·窗上 '+s,max-min,.92,.48,s*mid,4.11,4.5,'plaster','walls',1);
box('前墙·窗内侧 '+s,wl-min,1.7,.48,s*(min+wl)/2,2.8,4.5,'plaster','walls',1);box('前墙·窗外侧 '+s,max-wr,1.7,.48,s*(wr+max)/2,2.8,4.5,'plaster','walls',1);
for(const dx of [-ww/2,ww/2])box('窗框·竖梃 '+s+'/'+dx,.11,1.80,.15,s*mid+dx,2.8,4.65,'darkWood','walls',1);for(const y of [1.95,3.65])box('窗框·横档 '+s+'/'+y,ww,.10,.15,s*mid,y,4.65,'darkWood','walls',1);
for(let i=1;i<13;i++)box('窗棂·直棂 '+s+'/'+i,.045,1.65,.07,s*mid-ww/2+i*ww/13,2.80,4.67,'wood','walls',1,.002);for(const y of [2.22,3.34])box('窗棂·横枨 '+s+'/'+y,ww,.045,.07,s*mid,y,4.72,'wood','walls',1,.002);}
box('明间·门上墙',3.8,.82,.48,0,4.16,4.5,'plaster','walls',1);for(const s of [-1,1])box('明间·侧墙 '+s,.30,3.15,.48,s*1.75,2.175,4.5,'plaster','walls',1);
for(const s of [-1,1])box('木门框·门梃 '+s,.23,3.15,.34,s*1.58,2.175,4.63,'darkWood','walls',1);box('木门框·门楣',3.38,.23,.34,0,3.635,4.63,'darkWood','walls',1);box('石门槛',3.38,.16,.55,0,.68,4.56,'stone','walls',1);
for(const s of [-1,1]){const panel=box('板门·开启门扇 '+s,1.43,2.84,.075,s*1.58,2.12,3.85,'darkWood','walls',1);panel.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),s*Math.PI/2);for(const y of [.85,3.37])box('门轴 '+s+'/'+y,.08,.34,.08,s*1.58,y,4.47,'bronze','walls',1);}
// Small carved lintel visible in the reference, without an invented inscribed plaque.
// Shared rear datum: the board seats 5 mm into the wall face (interpretive fit).
const plaqueBack=4.74-.005;
box('门额·木雕花板底',3.15,.32,.12,0,3.91,plaqueBack+.06,'darkWood','plaques',1);
for(const y of [3.74,4.08])box('门额·上下载边 '+y,3.24,.06,.16,0,y,plaqueBack+.07,'wood','plaques',1);
for(const s of [-1,1])box('门额·侧框 '+s,.06,.38,.16,s*1.59,3.91,plaqueBack+.07,'wood','plaques',1);
for(let j=-3;j<=3;j++){const x=j*.43;add('门额·卷草简化浮雕 '+j,new T.TorusGeometry(.085,.018,7,24),[x,3.91,plaqueBack+.136],'wood','plaques',1);const sh=R.extrude([[-.12,0],[-.065,.055],[0,.02],[.065,.055],[.12,0],[.065,-.055],[0,-.02],[-.065,-.055]],.025,0);add('门额·花叶纹 '+j,sh,[x,3.91,plaqueBack+.141],'wood','plaques',1);}
C.push({a:'明间·门上墙',b:'门额·木雕花板底',axis:'z',expectedGap:-.005,tolerance:.001,kind:'wall mounting; interpretive 5 mm seat'});
P.structureDiagnostics={perimeterPosts:posts.length,wallOpenings:3,mainBeams:2,bracketType:'五铺作双下昂计心（比例推定）',knownLimits:'柱网尺度、侧角和升起量未取得测绘；本版柱身直立，隐蔽卯口未刻，现状墙面依影像概括。'};
};})();
