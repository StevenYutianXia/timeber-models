/* Tiantai An: structural members and full-thickness walls. No universal pudpai tie. */
(function(){window.buildPagodaStructure=function(R,P){
 const T=THREE,C=P.interfaceContracts;
 const desc='E-2026 / E-2024：现状影像参照；本件截面、节点与分间尺度为建模推定。';
 function add(n,g,pos,m,c='beams',l=2){return R.part({name:n,geometry:g,position:pos,material:m,category:c,level:l,description:desc});}
 function box(n,w,h,d,x,y,z,m='wood',c='beams',l=2,b=.006){return add(n,R.box(w,h,d,b),[x,y,z],m,c,l);}
 const touch=(a,b,axis='y',gap=0,kind='bearing')=>C.push({a:a.name,b:b.name,axis,expectedGap:gap,tolerance:.003,kind});
 const base=box('台基·石砌承台',10.25,.90,9.80,0,.45,0,'stone','base',0,.015);
 const paving=box('台基·台明压顶',10.36,.10,9.91,0,.95,0,'floorStone','base',0,.01);touch(base,paving);
 // Mottled individual blocks are seated within the core: no floating facade sheets.
 for(let row=0;row<3;row++)for(let i=0;i<13;i++){
  const w=10.25/13,x=-5.125+(i+.5)*w;
  box(`台基·南立面砌石 ${row+1}-${i+1}`,w-.009,.295,.18,x,.15+row*.30,4.84,'stone','base',0,.01);
 }
 for(const side of [-1,1])for(let row=0;row<3;row++)for(let i=0;i<12;i++)box(`台基·侧立面砌石 ${side}/${row}/${i}`,.18,.295,9.8/12-.009,side*5.06,.15+row*.3,-4.9+(i+.5)*9.8/12,'stone','base',0,.01);
 for(let i=0;i<5;i++){const h=(i+1)*.2,d=(5-i)*.36;box('踏跺·石阶 '+(i+1),2.65,h,d,0,h/2,4.92+d/2,'stone','base',0,.012);}
 // Twelve perimeter posts, separate from later reinforcement props.
 const posts=[];
 for(let iz=0;iz<4;iz++)for(let ix=0;ix<4;ix++)if(ix===0||ix===3||iz===0||iz===3){
  const x=P.xGrid[ix],z=P.zGrid[iz],n=`檐柱 ${ix+1}-${iz+1}`;
  const foot=add(n+'·覆盆柱础',R.revolve([new T.Vector2(0,0),new T.Vector2(.31,0),new T.Vector2(.31,.055),new T.Vector2(.27,.13),new T.Vector2(.22,.18),new T.Vector2(0,.18)],32),[x,1,z],'stone','columns',1);touch(paving,foot);
  const col=add(n+'·旧木柱身',R.cylinder(.185,.22,P.columnTop-P.columnBase,32),[x,(P.columnTop+P.columnBase)/2,z],'wood','columns',1);touch(foot,col);posts.push(col);
  col.evidenceIds=['E-PLAN','E-2026'];col.interpretation='周边12柱，墙中柱隐蔽部分及柱高推定';
 }
 for(const z of [-3.56,3.56])for(let i=0;i<3;i++)box(`阑额·${z>0?'南':'北'}檐 ${i+1}`,P.xGrid[i+1]-P.xGrid[i]+.08,.24,.22,(P.xGrid[i]+P.xGrid[i+1])/2,4.0,z,'wood');
 for(const x of [-3.575,3.575])for(let i=0;i<3;i++)box(`阑额·${x>0?'东':'西'}山 ${i+1}`,.22,.24,P.zGrid[i+1]-P.zGrid[i]+.08,x,4.0,(P.zGrid[i]+P.zGrid[i+1])/2,'wood');
 // Sparse one-step bracket arms; no multipled layers or invented ang.
 function bracket(x,z,angle,label,col){
  const origin=new T.Vector3(x,0,z),rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle);
  function local(n,g,px,y,pz,m='wood'){const v=new T.Vector3(px,y,pz).applyQuaternion(rot).add(origin),p=add(label+'·'+n,g,v.toArray(),m,'brackets');p.quaternion.copy(rot);return p;}
  const dou=label.startsWith('转角正身')?R.parts.find(p=>p.name===`转角铺作 ${x}/${z}·栌斗`):local('栌斗',R.extrude([[-.24,0],[.24,0],[.29,.19],[.29,.27],[-.29,.27],[-.29,.19]],.48,0),0,4.12,0,'darkWood');if(col)touch(col,dou);
  const gong=R.extrude([[-.71,.19],[-.71,.10],[-.55,-.015],[-.34,-.11],[.34,-.11],[.55,-.015],[.71,.10],[.71,.19]],.18,.004);
  local('泥道横栱',gong,0,4.35,0);
  for(const s of [-1,1])local('散斗 '+s,R.box(.23,.13,.21,.005),s*.51,4.60,0);
  const arm=local('一跳华栱',R.extrude([[-.38,-.05],[1.03,-.05],[1.03,-.13],[.90,-.22],[.55,-.28],[-.38,-.25]],.18,.004),0,4.57,0);arm.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI/2));
  local('跳头斗',R.box(.23,.19,.24,.004),0,4.62,.83);
  const repl=local('承檐替木',R.extrude([[-.55,0],[.55,0],[.73,.13],[.73,.20],[-.73,.20],[-.73,.13]],.24,.004),0,4.715,.83);return repl;
 }
 for(const col of posts){const x=col.position.x,z=col.position.z;const isCorner=Math.abs(x)>3&&Math.abs(z)>3;
  if(isCorner){bracket(x,z,z>0?0:Math.PI,`转角铺作 ${x}/${z}`,col);bracket(x,z,x>0?Math.PI/2:-Math.PI/2,`转角正身 ${x}/${z}`,null);}
  else bracket(x,z,Math.abs(z)>3?(z>0?0:Math.PI):(x>0?Math.PI/2:-Math.PI/2),`柱头铺作 ${x}/${z}`,col);
 }
 bracket(0,3.56,0,'南檐明间·补间斗口跳',null);
 // Column-head longitudinal ties, not a broad continuous plate beneath brackets.
 for(const sign of [-1,1])box(`柱头枋·${sign>0?'南':'北'}檐`,7.54,.20,.23,0,4.695,sign*3.56,'wood');
 for(const sign of [-1,1])box(`柱头枋·${sign>0?'东':'西'}山`,.23,.20,7.50,sign*3.575,4.695,0,'wood');
 for(const x of P.columnXs){
  const beam=box('梁架·四椽栿 '+x,.34,.40,7.38,x,4.72,0,'wood');
  for(const sign of [-1,1]){const p=posts.find(p=>p.position.x===x&&p.position.z===sign*3.56);C.push({a:p.name,b:beam.name,axis:'y',expectedGap:.40,tolerance:.003,kind:'bracket-chain (not direct contact)'});}
 }
 // Enclosure with actual window and doorway voids. Side/rear plastered masonry.
 const low=1.0,high=3.92;
 for(const s of [-1,1]){box(`${s>0?'东':'西'}山墙·砌体`,.46,high-low,7.12,s*3.575,(low+high)/2,0,'brickWall','walls',1);box(`${s>0?'东':'西'}山墙·室内灰抹面`,.025,high-low-.08,6.78,s*3.3325,(low+high)/2,0,'plaster','walls',1,.001);}
 box('北墙·青灰砌体',7.15,high-low,.46,0,(low+high)/2,-3.56,'brickWall','walls',1);
 box('北墙·室内灰抹面',6.76,high-low-.08,.025,0,(low+high)/2,-3.3175,'plaster','walls',1,.001);
 // Each side bay has a simple vertical grille, opening 0.96 x 1.10 m.
 for(const s of [-1,1]){
  const min=1.04,max=3.575,xc=s*2.40,ww=1.04,wl=2.40-ww/2,wr=2.40+ww/2;
  box(`南墙·${s}次间窗下墙`,max-min,1.15,.46,s*(max+min)/2,1.575,3.56,'brickWall','walls',1);
  box(`南墙·${s}窗上墙`,max-min,.67,.46,s*(max+min)/2,3.585,3.56,'brickWall','walls',1);
  box(`南墙·${s}内窗间墙`,wl-min,1.10,.46,s*(min+wl)/2,2.70,3.56,'brickWall','walls',1);
  box(`南墙·${s}外窗间墙`,max-wr,1.10,.46,s*(wr+max)/2,2.70,3.56,'brickWall','walls',1);
  for(const dx of [-ww/2,ww/2])box(`窗棂·${s}竖框 ${dx}`,.09,1.18,.14,xc+dx,2.70,3.59,'darkWood','walls',1);
  for(const y of [2.15,3.25])box(`窗棂·${s}横框 ${y}`,ww,.08,.14,xc,y,3.59,'darkWood','walls',1);
  for(let k=1;k<8;k++)box(`窗棂·${s}直棂 ${k}`,.038,1.05,.055,xc-ww/2+k*ww/8,2.70,3.60,'wood','walls',1,.003);
  box(`窗棂·${s}横枨`,ww,.045,.055,xc,2.65,3.63,'wood','walls',1,.003);
 }
 box('门额·明间墙体',2.08,.62,.46,0,3.61,3.56,'brickWall','walls',1);
 for(const s of [-1,1])box('门框·侧梃 '+s,.13,2.30,.24,s*.97,2.15,3.64,'wood','walls',1);
 box('门框·过梁',2.10,.15,.25,0,3.27,3.64,'wood','walls',1);
 box('门框·石门槛',2.08,.13,.34,0,1.065,3.56,'stone','walls',1);
 // Open leaf panels retain a usable entry instead of covering it with a black plane.
 for(const s of [-1,1]){
  const door=box('板门·内开门扇 '+s,.84,2.04,.065,s*.97,2.15,3.12,'darkWood','walls',1);door.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),s*Math.PI/2);
  for(const y of [1.38,2.88])box('板门·门轴 '+s+'/'+y,.075,.28,.075,s*.97,y,3.53,'bronze','walls',1);
 }
 P.structureDiagnostics={perimeterPosts:posts.length,wallOpenings:3,hasPupaiFang:false,mainBeams:2,knownLimits:'12柱及斗口跳体系有依据；尺寸、接头、墙体厚度推定。后加内支柱与外擎檐柱另列。'};
};})();
