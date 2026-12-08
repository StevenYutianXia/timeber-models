/* Nanchan Hall interior, metres, +Y up, +Z facing the south entrance.
   Named closed solids; sculptural surfaces are authored section lofts, not
   overlapping sphere/capsule placeholders. Public photographs guide forms,
   not a photogrammetric or conservation-grade duplicate of the sculptures. */
(function(){'use strict';
window.buildInterior=function(api,P){
 const T=THREE, PI=Math.PI, TAU=2*PI, parts=[], figures=[], diagnostics=[];
 const evidence='依据2022年《建筑史学刊》像设研究、公开佛坛照片作形态细化示意；非彩塑扫描、非逐件实测，衣纹、面相、设色及残损细节为解释性塑造。';
 const floor=P.floorY, altarY=floor+.72;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const lerp=(a,b,t)=>a+(b-a)*t;
 const cache=new Map(),sleeveTips=new Map();
 function mesh(vertices,faces,label){
  let hashA=2166136261,hashB=0x9e3779b9;for(const v of vertices)for(const n of v){const k=Math.round(n*1e7);hashA=Math.imul(hashA^k,16777619);hashB=Math.imul(hashB+k,2246822519);}const key=vertices.length+':'+faces.length+':'+(hashA>>>0)+':'+(hashB>>>0);if(cache.has(key)){const a=cache.get(key);return {g:a.g,c:a.c.slice()};}
  // Repair a complete closed mesh by signed volume, never by flipping normals.
  let volume=0;for(const f of faces){const a=vertices[f[0]],b=vertices[f[1]],c=vertices[f[2]];volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;}
  if(volume<0)faces.forEach(f=>{const x=f[1];f[1]=f[2];f[2]=x;});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));g.setIndex(faces.flat());g.computeVertexNormals();
  const uv=vertices.flatMap(v=>[v[0]*.6,v[1]*.6]);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeBoundingBox();const c=g.boundingBox.getCenter(new T.Vector3());g.translate(-c.x,-c.y,-c.z);g.computeBoundingBox();g.computeBoundingSphere();g.userData.interior={label,closed:true,localCenter:c.toArray(),volume:Math.abs(volume)};cache.set(key,{g,c:c.toArray()});return {g,c:c.toArray()};
 }
 function loft(rings,segments=40,label='闭合截面塑体'){
  const v=[],f=[];rings.forEach(r=>{for(let j=0;j<segments;j++){const a=TAU*j/segments, ripple=(r.fold||0)*(Math.cos(a*(r.folds||12)+(r.phase||0))+.28*Math.cos(a*7));let x=r.x+r.rx*Math.cos(a)*(1+ripple),z=r.z+r.rz*Math.sin(a)*(1+ripple),y=r.y;if(r.deform){const d=r.deform(a,y);x+=d[0]||0;y+=d[1]||0;z+=d[2]||0;}v.push([x,y,z]);}});
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){const a=i*segments+j,b=i*segments+(j+1)%segments,c=b+segments,d=a+segments;f.push([a,b,c],[a,c,d]);}
  for(const end of [0,rings.length-1]){const r=rings[end],c=v.length;v.push([r.x,r.y,r.z]);for(let j=0;j<segments;j++){const a=end*segments+j,b=end*segments+(j+1)%segments;f.push(end===0?[c,b,a]:[c,a,b]);}}
  return mesh(v,f,label);
 }
 function smoothSections(sections,steps=4){
  const out=[];for(let i=0;i<sections.length-1;i++)for(let j=0;j<steps;j++){const t=j/steps,a=sections[Math.max(0,i-1)],b=sections[i],c=sections[i+1],d=sections[Math.min(sections.length-1,i+2)],r=[lerp(b[0],c[0],t)];for(let k=1;k<5;k++){const aa=a[k]||0,bb=b[k]||0,cc=c[k]||0,dd=d[k]||0;const n=.5*((2*bb)+(-aa+cc)*t+(2*aa-5*bb+4*cc-dd)*t*t+(-aa+3*bb-3*cc+dd)*t*t*t);r[k]=k<3?Math.max(.005,n):n;}out.push(r);}out.push(sections[sections.length-1]);return out;
 }
 function body(sections,fold=.02,label='连续衣袍塑体'){
  sections=smoothSections(sections,3);
  return loft(sections.map(r=>({y:r[0],rx:r[1],rz:r[2],x:r[3]||0,z:r[4]||0,fold,phase:r[0]*1.6})),48,label);
 }
 function swept(points,radii,segments=10,label='闭合曲线浮塑'){
  const pts=points.map(p=>new T.Vector3(...p)),v=[],f=[];
  const closed=pts.length>3&&pts[0].distanceTo(pts[pts.length-1])<1e-8;if(closed)pts.pop();
  pts.forEach((p,i)=>{const tangent=pts[closed?(i+1)%pts.length:Math.min(pts.length-1,i+1)].clone().sub(pts[closed?(i+pts.length-1)%pts.length:Math.max(0,i-1)]).normalize();const ref=Math.abs(tangent.y)<.9?new T.Vector3(0,1,0):new T.Vector3(1,0,0);const x=ref.clone().cross(tangent).normalize(),z=tangent.clone().cross(x).normalize(),r=Array.isArray(radii)?radii[i]:radii;for(let j=0;j<segments;j++){const a=TAU*j/segments,q=p.clone().addScaledVector(x,Math.cos(a)*r).addScaledVector(z,Math.sin(a)*r);v.push(q.toArray());}});
  for(let i=0;i<(closed?pts.length:pts.length-1);i++)for(let j=0;j<segments;j++){const a=i*segments+j,b=i*segments+(j+1)%segments,k=(i+1)%pts.length,c=k*segments+(j+1)%segments,d=k*segments+j;f.push([a,b,c],[a,c,d]);}
  if(!closed)for(const end of [0,pts.length-1]){const c=v.length;v.push(pts[end].toArray());for(let j=0;j<segments;j++){const a=end*segments+j,b=end*segments+(j+1)%segments;f.push(end===0?[c,b,a]:[c,a,b]);}}
  return mesh(v,f,label);
 }
 function smoothPath(points,n=30){return new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))).getPoints(n).map(p=>p.toArray());}
 function line(points,r,label){return swept(smoothPath(points,Math.max(10,points.length*6)),r,10,label);}
 function raw(g){return {g,c:[0,0,0]};}
 function add(shape,material,name,assembly,origin=[0,0,0],scale=1,rot=0,description){
  const c=shape.c||[0,0,0],co=Math.cos(rot),si=Math.sin(rot),pos=[origin[0]+scale*(c[0]*co+c[2]*si),origin[1]+scale*c[1],origin[2]+scale*(-c[0]*si+c[2]*co)];
  const p=api.add(shape.g,material,pos,{layer:'interior',name,assembly,description:description||'独立可移动的彩塑细部。'+evidence,evidence,rotation:[0,rot,0],scale:[scale,scale,scale],explode:[origin[0]*.04,.1,origin[2]*.025]});parts.push(p);return p;
 }
 function shapePart(shape,mat,n,ctx,desc){return add(shape,mat,ctx.name+' · '+n,ctx.name,ctx.pos,ctx.s,ctx.rot,desc);}
 function box(w,h,d,pos,mat,name,asm){return add(raw(api.box(w,h,d,.012)),mat,name,asm,pos);}
 function ellipseLine(rx,ry,z,cy,thick){const points=[];for(let j=0;j<=96;j++){const a=TAU*j/96;points.push([rx*Math.cos(a),cy+ry*Math.sin(a),z]);}return swept(points,thick,10,'闭合背光圆环');}
 function revolve(profile,segments=64,label){return loft(profile.map(p=>({y:p[1],rx:p[0],rz:p[0],x:0,z:0})),segments,label||'旋转莲座');}
 function petal(){
  const v=[],f=[],n=18,m=10;for(let i=0;i<=n;i++){const t=i/n,w=.012+.19*Math.pow(Math.sin(PI*t),.75);for(let j=0;j<m;j++){const a=TAU*j/m;v.push([w*Math.cos(a),t*.42,(.004+.032*Math.sin(PI*t))*Math.sin(a)+.095*Math.sin(PI*t)]);}}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m;f.push([a,b,b+m],[a,b+m,a+m]);}for(const end of [0,n]){const c=v.length;v.push([0,end*.42/n,0]);for(let j=0;j<m;j++)f.push(end===0?[c,end*m+(j+1)%m,end*m+j]:[c,end*m+j,end*m+(j+1)%m]);}return mesh(v,f,'厚壳卷尖莲瓣');
 }
 const petalShape=petal();
 function lotus(ctx,r=.65,height=.54){
  const sc=r/.65;
  shapePart(revolve([[.50*sc,0],[.60*sc,.05*sc],[.60*sc,.11*sc],[.42*sc,.15*sc],[.38*sc,.26*sc],[.58*sc,.38*sc],[.67*sc,.43*sc],[.65*sc,.49*sc]],64,'束腰仰覆莲座'),'clayOchre','束腰莲座',ctx);
  for(let row=0;row<2;row++)for(let j=0;j<18;j++){
   const a=TAU*(j+row*.5)/18,rr=(row?.51:.50)*sc;const pctx={...ctx,pos:[ctx.pos[0]+ctx.s*rr*Math.sin(a),ctx.pos[1]+ctx.s*(row?.18:.02)*sc,ctx.pos[2]+ctx.s*rr*Math.cos(a)],s:ctx.s*sc,rot:a};shapePart(petalShape,row?'clayRed':'clayGreen',(row?'仰':'覆')+'莲瓣 '+(j+1),pctx);
  }
  return .49*sc;
 }
 // Altar is a rectangular, substantial platform, not a piece of furniture.
 const ax=9.45,az=4.2,acz=-1.65;
 box(ax,.12,az,[0,floor+.06,acz],'stoneDark','佛坛 · 下枋','佛坛');
 box(ax-.18,.48,az-.18,[0,floor+.36,acz],'clayRed','佛坛 · 夯土砖芯','佛坛');
 box(ax+.08,.12,az+.08,[0,floor+.66,acz],'stoneDark','佛坛 · 压面','佛坛');
 for(let i=0;i<23;i++){const x=-ax/2+(i+.5)*ax/23;box(ax/23-.025,.30,.055,[x,floor+.36,acz+az/2-.025],i%3?'clayOchre':'clayRed','佛坛 · 前沿框板 '+(i+1),'佛坛');}
 // Low central step, nested stone mouldings and brick corner edging remain
 // individually selectable. No invented incense, sutras or offerings are added.
 box(2.5,.18,.7,[0,floor+.09,acz+az/2+.35],'stone','佛坛 · 前踏第一层','佛坛');
 box(2.3,.18,.42,[0,floor+.27,acz+az/2+.20],'stone','佛坛 · 前踏第二层','佛坛');

 function face(ctx,cy,rx=.245,rz=.215,kind='bodhisattva'){
  const h=.57,skin=ctx.skin||'claySkin';const sections=[[0,.055,.09],[.055,.135,.15],[.14,.20,.19],[.24,.245,.215],[.35,.255,.205],[.46,.23,.18],[.55,.15,.12],[.59,.03,.035]];
  rx*=.93;
  const head=loft(smoothSections(sections,5).map(s=>({y:cy+s[0],rx:s[1]*rx/.245,rz:s[2]*rz/.215,x:0,z:.01,fold:0,deform:(a,y)=>{const front=Math.max(0,Math.sin(a)),u=Math.cos(a),v=(y-cy)/h;const nose=.068*Math.exp(-Math.pow(u/.17,2)-Math.pow((v-.43)/.22,2));const cheeks=.018*Math.exp(-Math.pow((Math.abs(u)-.50)/.28,2)-Math.pow((v-.38)/.20,2));const eyes=-.020*Math.exp(-Math.pow((Math.abs(u)-.45)/.17,2)-Math.pow((v-.59)/.07,2));return [0,0,(nose+cheeks+eyes)*Math.pow(front,7)];}})),56,'连续面部：颏、颊、鼻梁、眉弓');
  shapePart(head,skin,'面部连续塑体',ctx);
  for(const side of [-1,1]){
   const ear=body([[cy+.08,.026,.045,side*rx,.0],[cy+.16,.055,.06,side*(rx+.018),.0],[cy+.30,.055,.056,side*(rx+.027),.0],[cy+.40,.038,.046,side*(rx+.01),.0],[cy+.43,.012,.018,side*rx,.0]],0,'长耳垂');shapePart(ear,skin,(side<0?'左':'右')+'耳垂',ctx);
   shapePart(line([[side*.065,cy+.348,rz+.024],[side*.115,cy+.352,rz+.018],[side*.165,cy+.347,rz-.004]],.0055,'半垂目眼睑'),'clayDark',(side<0?'左':'右')+'半垂目',ctx);
   shapePart(line([[side*.057,cy+.405,rz+.008],[side*.115,cy+.413,rz+.004],[side*.177,cy+.402,rz-.016]],.007,'弧形眉'),'clayDark',(side<0?'左':'右')+'眉弓',ctx);
   shapePart(line([[side*.008,cy+.234,rz+.081],[side*.040,cy+.228,rz+.066],[side*.052,cy+.240,rz+.035]],.009,'鼻翼边缘'),skin,(side<0?'左':'右')+'鼻翼',ctx);
  }
  shapePart(line([[-.056,cy+.153,rz+.019],[-.024,cy+.156,rz+.031],[0,cy+.152,rz+.036],[.024,cy+.156,rz+.031],[.056,cy+.153,rz+.019]],.007,'闭唇上缘'),'clayOchre','上唇',ctx);
  shapePart(line([[-.049,cy+.140,rz+.021],[0,cy+.136,rz+.036],[.049,cy+.140,rz+.021]],.008,'闭唇下缘'),skin,'下唇',ctx);
  if(kind==='buddha'){
   shapePart(body([[cy+.46,.23,.185],[cy+.54,.215,.17],[cy+.62,.17,.14],[cy+.66,.11,.10],[cy+.75,.09,.08],[cy+.79,.025,.025]],.025,'肉髻与螺发基体'),'clayDark','螺发与肉髻',ctx);
   for(let row=0;row<5;row++){const n=20-row*2,yy=cy+.47+row*.041,rr=.232-row*.019;for(let j=0;j<n;j++){const a=TAU*(j+.5*(row%2))/n,points=[];for(let k=0;k<=16;k++){const t=k/16,ang=t*TAU*1.15,rad=.026*(1-t*.62);points.push([rr*Math.cos(a)+rad*Math.cos(ang),yy+.006*t+rad*Math.sin(ang),rr*.80*Math.sin(a)+.014]);}shapePart(swept(points,.006,6,'螺发卷线'),'clayDark','螺发卷 '+row+'-'+j,ctx);}}
  }else if(kind==='child'||kind==='handler'){
   shapePart(body([[cy+.45,.23,.18],[cy+.54,.19,.15],[cy+.61,.10,.085],[cy+.66,.025,.025]],.035,'短发头顶'),'clayDark','短发头顶',ctx);
   if(kind==='child')for(const side of [-1,1])shapePart(body([[cy+.51,.045,.05,side*.19],[cy+.59,.07,.06,side*.20],[cy+.67,.04,.035,side*.19],[cy+.70,.012,.01,side*.18]],.02,'童子双髻'),'clayDark',(side<0?'左':'右')+'童髻',ctx);
  }else if(kind!=='disciple') crown(ctx,cy+.49);
  else shapePart(body([[cy+.47,.217,.17],[cy+.54,.17,.135],[cy+.59,.028,.025]],0,'僧人剃发头顶'),skin,'剃发头顶',ctx);
 }
 function crown(ctx,y){
  shapePart(revolve([[.22,y],[.24,y+.055],[.23,y+.10],[.18,y+.12]],40,'冠带'),'goldOld','冠带',ctx);
  for(let j=0;j<5;j++){const a=(j-2)*.46,xx=.21*Math.sin(a),zz=.20*Math.cos(a);const p=[[xx-.055,y+.05],[xx-.07,y+.17],[xx,y+.35-(Math.abs(j-2))*.035],[xx+.07,y+.17],[xx+.055,y+.05]];shapePart(raw(api.profile(p,.028,.003)),'goldOld','花叶冠 '+(j+1),{...ctx,pos:[ctx.pos[0],ctx.pos[1],ctx.pos[2]+ctx.s*zz]});}
  shapePart(body([[y+.05,.16,.13],[y+.20,.13,.10],[y+.36,.09,.08],[y+.43,.03,.025]],.035,'高髻'),'clayDark','高髻',ctx);
 }
 function hand(ctx,pos,scale=.9,gesture='open',angle=0){
  const outline=gesture==='open'?[[-.065,-.09],[-.095,.015],[-.15,.09],[-.14,.13],[-.10,.12],[-.065,.08],[-.066,.25],[-.043,.27],[-.025,.25],[-.023,.295],[.003,.30],[.022,.275],[.027,.285],[.05,.278],[.065,.245],[.075,.252],[.095,.239],[.09,.11],[.071,-.075]]:[[-.09,-.06],[-.13,.03],[-.10,.10],[-.04,.13],[.04,.125],[.11,.08],[.11,.03],[.07,-.07]];
  const tips=sleeveTips.get(ctx.name)||[];if(tips.length){const tip=tips.slice().sort((a,b)=>new T.Vector3(...a.end).distanceTo(new T.Vector3(...pos))-new T.Vector3(...b.end).distanceTo(new T.Vector3(...pos)))[0];const toward=new T.Vector3(...tip.end).sub(new T.Vector3(...tip.before)).normalize();const start=new T.Vector3(...tip.end).addScaledVector(toward,-.028);shapePart(swept([start.toArray(),tip.end,pos],.048*scale,14,'衣袖内伸出的腕部'),ctx.skin||'claySkin','手腕承接',ctx);}
  const off=new T.Vector3(...pos).applyAxisAngle(new T.Vector3(0,1,0),ctx.rot);
  const ctx2={...ctx,pos:[ctx.pos[0]+off.x*ctx.s,ctx.pos[1]+off.y*ctx.s,ctx.pos[2]+off.z*ctx.s],s:ctx.s*scale,rot:ctx.rot+angle};shapePart(raw(api.profile(outline,.068,.006)),'claySkin',gesture==='open'?'施无畏印手掌':'手掌',ctx2);
  for(let j=0;j<3;j++)shapePart(line([[-.058+j*.045,.08,.042],[-.055+j*.044,.14,.042],[-.050+j*.042,.23-j*.02,.038]],.004,'指缝浅线'),'clayOchre','手指分界 '+j,ctx2);
 }
 function sleeve(ctx,pts,width=.18,mat='clayRed',name='衣袖'){
  pts=pts.map(p=>p.slice());pts[0][0]*=.80;pts[0][1]+=.035;
  const tips=sleeveTips.get(ctx.name)||[];tips.push({end:pts[pts.length-1],before:pts[pts.length-2],name});sleeveTips.set(ctx.name,tips);
  const path=smoothPath(pts,32),r=path.map((_,i)=>width*(1.04+.14*Math.sin(i/32*PI)-.31*i/32));shapePart(swept(path,r,24,'连续折弯衣袖'),mat,name,ctx);
  for(let j=0;j<4;j++){const p=path.map((a,i)=>[a[0],a[1]-.04-j*.045*Math.sin(i/24*PI),a[2]+r[i]*.84]);shapePart(swept(p,.009,8,'袖外折线'),mat,name+'衣褶 '+j,ctx);}
 }
 function necklaces(ctx,y,z=.23){
  for(let j=0;j<3;j++)shapePart(line([[-.28,y+.13,z-.05],[-.21,y-.08-j*.09,z+.06],[0,y-.19-j*.12,z+.13],[.21,y-.08-j*.09,z+.06],[.28,y+.13,z-.05]],.012,'璎珞弧带'),'goldOld','璎珞弧带 '+(j+1),ctx);
  const p=[[-.04,y-.38],[0,y-.46],[.04,y-.38],[0,y-.32]];shapePart(raw(api.profile(p,.033,.003)),'clayRed','胸前垂饰',{...ctx,pos:[ctx.pos[0],ctx.pos[1],ctx.pos[2]+ctx.s*(z+.17)]});
 }
 function standing(ctx,kind='bodhisattva',color='clayRed'){
  figures.push({name:ctx.name,pos:ctx.pos,kind});if(kind==='handler')ctx={...ctx,skin:'clayDark'};
  const robe=body([[0,.25,.18],[.07,.32,.21],[.19,.31,.20],[.55,.245,.18,-.025],[.91,.22,.16,.035],[1.20,.25,.18,.025],[1.48,.34,.20],[1.62,.31,.18],[1.70,.16,.125],[1.78,.135,.115]],kind==='king'?.045:.065,'连续站姿衣袍与肩颈');shapePart(robe,color,'站姿衣袍',ctx);
  // Authored long folds are attached to the front surface and end in hems.
  for(let j=0;j<9;j++){const x=(j-4)*.064;shapePart(line([[x*.75,1.15,.175],[x+.02,.75,.19],[x-.015,.40,.205],[x*1.20,.07,.19]],.012,'纵向衣纹'),j%3?'clayOchre':color,'垂裳衣纹 '+(j+1),ctx);}
  shapePart(line([[-.29,1.57,.15],[-.12,1.34,.22],[.10,1.13,.22],[.24,1.05,.13]],.029,'交领襟缘'),'clayOchre','交领襟缘',ctx);
  sleeve(ctx,[[-.29,1.54,0],[-.40,1.12,.11],[-.15,.99,.27]],.15,color,'左袖');
  sleeve(ctx,[[.29,1.53,0],[.41,1.17,.10],[.15,1.09,.28]],.15,color,'右袖');
  hand(ctx,[-.12,1.02,.30],.65,'fold');hand(ctx,[.11,1.10,.31],.65,'fold');
  face(ctx,1.76,.23,.19,kind==='disciple'?'disciple':kind);
  if(kind==='handler'){shapePart(body([[.92,.22,.17],[1.15,.25,.18],[1.46,.34,.21],[1.62,.28,.18],[1.70,.15,.12]],.012,'驭象者裸露上躯'),'clayDark','裸露胸肩',ctx);}
  if(kind==='bodhisattva'){necklaces(ctx,1.46);for(const side of [-1,1])shapePart(line([[side*.29,1.61,.05],[side*.48,1.38,.06],[side*.41,.83,.15],[side*.52,.25,.12],[side*.34,.08,.17]],.025,'绕臂帔帛'),side<0?'clayGreen':'clayOchre',(side<0?'左':'右')+'帔帛',ctx);}
  if(kind==='king'){
   shapePart(body([[.97,.27,.19],[1.10,.29,.20],[1.40,.38,.23],[1.56,.32,.21]],.055,'天王胸腹甲'),'clayGreen','胸腹甲',ctx);
   for(let r=0;r<4;r++)for(let j=0;j<7;j++){const x=(j-3)*.072,y=.54+r*.10;shapePart(raw(api.profile([[x-.033,y],[x+.033,y],[x+.04,y+.08],[x,y+.12],[x-.04,y+.08]],.025,.002)),r%2?'clayOchre':'clayGreen','甲裙札片 '+r+'-'+j,{...ctx,pos:[ctx.pos[0],ctx.pos[1],ctx.pos[2]+ctx.s*.22]});}
   for(const side of [-1,1]){shapePart(body([[.02,.12,.20,side*.18,.04],[.14,.12,.19,side*.18,.06],[.28,.10,.13,side*.18,.01]],0,'革靴'),'clayDark',(side<0?'左':'右')+'革靴',ctx);}
  }
 }
 function seated(ctx,main=false,armored=false){
  ctx={...ctx,skin:'goldOld'};
  figures.push({name:ctx.name,pos:ctx.pos,kind:main?'主佛':armored?'骑狮文殊':'骑象普贤'});
  const color=main?'clayOchre':armored?'clayGreen':'clayRed';
  shapePart(body([[0,.70,.39],[.08,.89,.47],[.19,.95,.48],[.32,.83,.43],[.44,.57,.35],[.60,.43,.29],[.90,.46,.30],[1.19,.55,.31],[1.36,.58,.27],[1.43,.54,.26],[1.49,.44,.23],[1.55,.28,.18],[1.60,.17,.14],[1.68,.15,.13]],.035,'盘坐袈裟与上躯连续塑体'),color,'盘坐袈裟',ctx);
  // Crossed lower legs are one continuous folded profile across the lap.
  shapePart(body([[.12,.75,.19,0,.31],[.22,.84,.23,0,.33],[.33,.64,.18,-.03,.34],[.40,.40,.12,-.10,.31]],.035,'交叠跏趺衣褶'),color,'跏趺衣褶',ctx);
  for(let j=0;j<8;j++){const y=.13+j*.036;shapePart(line([[-.78+j*.028,y,.48],[0,y-.035,.56],[.78-j*.028,y+.045,.46]],.011,'腿面横向袈裟折线'),j===0?'clayRed':color,'跏趺横褶 '+(j+1),ctx);}
  for(let j=0;j<8;j++){const d=j*.032;shapePart(line([[-.47,1.40-d,.19],[-.35,1.15-d,.30],[-.02,.89-d,.35],[.38,.92-d,.29]],.014,'斜披袈裟褶脊'),main?(j===0?'clayRed':color):'clayOchre','斜披袈裟衣纹 '+(j+1),ctx);}
  if(!main)sleeve(ctx,[[-.48,1.37,0],[-.64,.91,.12],[-.53,.65,.37]],.21,color,'左垂袖');
  if(main){
   sleeve(ctx,[[-.42,1.39,0],[-.61,1.14,.10],[-.61,1.02,.24],[-.54,1.01,.38]],.20,color,'残损举臂衣袖');
   sleeve(ctx,[[.42,1.39,0],[.58,1.05,.13],[.60,.86,.25],[.52,.67,.39]],.21,color,'垂膝衣袖');
   const damaged=[[-.09,-.10],[-.11,.11],[-.085,.21],[-.072,.15],[-.049,.29],[-.033,.17],[-.015,.34],[.002,.21],[.020,.26],[.038,.12],[.075,.16],[.082,.04],[.065,-.09]];
   shapePart(raw(api.profile(damaged,.055,.003)),'clayOchre','举臂残掌',{...ctx,pos:[ctx.pos[0]-.54*ctx.s,ctx.pos[1]+1.08*ctx.s,ctx.pos[2]+.39*ctx.s]},'参照现状近照保留举臂手掌残损轮廓；断口形态为示意，未虚构完整施印手指。');hand(ctx,[.51,.62,.42],1.05,'fold');
  }
  else {sleeve(ctx,[[.48,1.35,0],[.65,.91,.08],[.30,.66,.35]],.20,color,'右曲袖');hand(ctx,[.29,.67,.39],.9,'fold');hand(ctx,[-.50,.67,.40],.9,'fold');necklaces(ctx,1.28,.29);}
  if(main){
   shapePart(line([[.37,1.48,.20],[.40,1.23,.29],[.34,.91,.34],[.18,.65,.37],[-.18,.48,.42]],.032,'袈裟领缘'),'clayRed','右袈裟领缘',ctx);
   shapePart(line([[-.37,1.48,.20],[-.42,1.23,.27],[-.39,.94,.32],[-.28,.69,.37]],.029,'袈裟领缘'),'clayOchre','左袈裟领缘',ctx);
  }
  face(ctx,1.65,.265,.23,main?'buddha':'bodhisattva');
  if(armored){shapePart(body([[.77,.43,.29],[.93,.48,.33],[1.22,.54,.34],[1.36,.49,.29]],.01,'护国文殊胸腹甲'),'clayGreen','螺旋纹胸腹甲',ctx);for(const side of [-1,1]){const pts=[];for(let i=0;i<=64;i++){const a=i/64*TAU*1.5,r=.19*(1-i/80);pts.push([side*.22+r*Math.cos(a),1.13+r*Math.sin(a),.355]);}shapePart(swept(pts,.014,8,'胸甲螺旋纹'),'goldOld',(side<0?'左':'右')+'胸甲旋纹',ctx);}shapePart(line([[0,1.42,.32],[0,1.14,.37],[0,.80,.34]],.023,'丁字甲绊'),'clayRed','丁字形甲绊',ctx);}
 }
 function animal(ctx,type){
  const elephant=type==='elephant',mat=elephant?'stone':'clayOchre';
  // Rotate a variable elliptical section body from vertical to horizontal.
  const torso=body([[-.62,.13,.14],[-.54,.34,.38],[-.27,.44,.48],[.10,.46,.49],[.38,.40,.43],[.60,.26,.31],[.68,.10,.12]],.012,'坐骑连续躯干');
  torso.g=torso.g.clone();torso.g.rotateX(PI/2);const cc=torso.c;torso.c=[cc[0],-cc[2]+.68,cc[1]];
  shapePart(torso,mat,elephant?'象身连续塑体':'狮身连续塑体',ctx);
  for(const side of [-1,1])for(const fore of [-1,1]){
   const xx=side*.30,zz=fore*.39;shapePart(body([[0,.14,.17,xx,zz],[.08,.17,.19,xx,zz],[.15,.145,.15,xx,zz],[.43,.12,.13,xx*.96,zz*.95],[.69,.18,.19,xx*.92,zz*.89]],.018,'承重四足'),mat,(side<0?'左':'右')+(fore>0?'前':'后')+'足',ctx);
   for(let j=0;j<3;j++){const p=[xx+(j-1)*.065,.065,zz+.14];shapePart(body([[p[1]-.026,.028,.020,p[0],p[2]],[p[1],.035,.025,p[0],p[2]],[p[1]+.038,.020,.017,p[0],p[2]]],0,'足趾'),elephant?'clayOchre':'clayDark','足趾 '+side+' '+fore+' '+j,ctx);}
  }
  if(elephant){
   shapePart(body([[.68,.20,.22,0,.53],[.85,.32,.30,0,.57],[1.04,.34,.31,0,.53],[1.20,.28,.25,0,.49],[1.29,.15,.14,0,.46]],.01,'象首额部'),'stone','象首',ctx);
   shapePart(swept(smoothPath([[0,1.04,.80],[0,.80,.93],[0,.47,1.02],[0,.17,1.06],[.06,.14,1.23],[.13,.27,1.27]],42),Array.from({length:43},(_,i)=>lerp(.14,.055,i/42)),20,'象鼻连续转折'),'stone','卷曲长鼻',ctx);
   for(const side of [-1,1]){
    const ear=body([[.72,.035,.035,side*.31,.54],[.78,.15,.045,side*.38,.52],[.94,.20,.04,side*.41,.48],[1.10,.19,.04,side*.37,.46],[1.20,.11,.03,side*.32,.44],[1.23,.02,.02,side*.30,.44]],.018,'扇形象耳');shapePart(ear,'stone',(side<0?'左':'右')+'象耳',ctx);
    shapePart(swept(smoothPath([[side*.20,.86,.75],[side*.28,.78,1.02],[side*.29,.86,1.20],[side*.24,.95,1.28]],28),Array.from({length:29},(_,i)=>lerp(.055,.006,i/28)),12,'弧形象牙'),'claySkin',(side<0?'左':'右')+'象牙',ctx);
    shapePart(line([[side*.20,1.08,.80],[side*.25,1.085,.76],[side*.28,1.06,.70]],.014,'象目'),'clayDark',(side<0?'左':'右')+'象目',ctx);
   }
  }else{
   shapePart(body([[.68,.20,.19,0,.54],[.80,.35,.25,0,.57],[.97,.41,.29,0,.59],[1.16,.33,.25,0,.57],[1.25,.18,.14,0,.53]],.065,'狮鬃与首连续体'),'clayGreen','狮首鬃毛基体',ctx);
   shapePart(body([[.75,.16,.13,0,.83],[.80,.23,.16,0,.85],[.88,.26,.17,0,.84],[.95,.18,.13,0,.81]],.015,'狮口鼻梁'),'clayOchre','狮口鼻',ctx);
   shapePart(line([[-.20,.81,.99],[0,.77,1.035],[.20,.81,.99]],.024,'狮口唇'),'clayRed','狮口',ctx);
   for(const side of [-1,1]){
    shapePart(line([[side*.12,1.04,.84],[side*.20,1.075,.84],[side*.28,1.04,.79]],.021,'狮眉'),'clayDark',(side<0?'左':'右')+'狮眉目',ctx);
    shapePart(body([[1.11,.07,.06,side*.25,.54],[1.21,.10,.055,side*.27,.52],[1.30,.055,.025,side*.28,.51],[1.34,.01,.015,side*.28,.51]],.015,'狮耳'),'clayOchre',(side<0?'左':'右')+'狮耳',ctx);
   }
   for(let j=0;j<20;j++){const a=TAU*j/20,pts=[];for(let i=0;i<22;i++){const b=i/21*TAU*.85,r=.095*(1-i/30);pts.push([.34*Math.cos(a)+r*Math.cos(b),.98+.25*Math.sin(a)+r*Math.sin(b),.68+.10*Math.sin(a)]);}shapePart(swept(pts,.022,10,'鬃毛回卷'),'clayGreen','鬃毛卷 '+(j+1),ctx);}
  }
  shapePart(line([[0,.90,-.58],[.14,.69,-.83],[.24,.31,-.87],[.12,.16,-.83]],.045,'坐骑尾部'),mat,'尾部',ctx);
  // Saddle blanket is a thick shaped cloth, following the torso rather than a
  // floating flat slab. Embroidered borders are separate relief ribbons.
  shapePart(body([[.94,.48,.47],[1.02,.50,.48],[1.11,.46,.45],[1.20,.35,.36]],.025,'鞍毯厚壳'),'clayRed','鞍毯',ctx);
  for(const side of [-1,1])shapePart(line([[side*.43,.91,-.37],[side*.49,.76,-.25],[side*.49,.70,.20],[side*.40,.89,.38]],.025,'鞍毯缘饰'),'goldOld',(side<0?'左':'右')+'鞍毯缘饰',ctx);
 }
 function halo(ctx){
  const outline=[[-.49,.04],[-.95,.56],[-1.16,1.32],[-1.29,2.13],[-1.31,2.85],[-1.19,3.42],[-.91,3.76],[-.43,4.00],[0,4.26],[.43,4.00],[.91,3.76],[1.19,3.42],[1.31,2.85],[1.29,2.13],[1.16,1.32],[.95,.56],[.49,.04]];
  shapePart(raw(api.profile(outline,.12,.012)),'clayRed','舟形身光底板',ctx,'公开点云照片可见的舟形大背光；整体轮廓参考照片，飞天纹样以简化浮塑卷线表达，非精确复制。');
  shapePart(raw(api.profile([[-.49,.05],[-.95,.56],[-1.16,1.32],[-1.25,1.90],[1.25,1.90],[1.16,1.32],[.95,.56],[.49,.05]],.014,.002)),'clayDark','背光下部暗色域',{...ctx,pos:[ctx.pos[0],ctx.pos[1],ctx.pos[2]+ctx.s*.075]});
  for(let k=0;k<3;k++){const q=outline.map(p=>[p[0]*(1-k*.05),p[1]*(1-k*.025)+k*.04,.077+k*.006]);q.push(q[0]);shapePart(line(q,.047-k*.010,'身光边框'),k===0?'clayOchre':k===1?'clayGreen':'clayDark','身光边框 '+(k+1),ctx);}
  shapePart(ellipseLine(.59,.68,.091,2.86,.022),'clayGreen','头光外圈',ctx);
  shapePart(ellipseLine(.50,.59,.094,2.86,.012),'clayOchre','头光内圈',ctx);
  // A restrained flame/floral scroll relief. It deliberately avoids claiming
  // identities or attributes for the small weathered figures in the original.
  for(const side of [-1,1])for(let j=0;j<6;j++){
   const y=.45+j*.50,x=side*(.58+.43*Math.sin((j+1)/7*PI));const pp=[];for(let i=0;i<=28;i++){const t=i/28,a=t*TAU*1.2,r=.19*(1-t*.8);pp.push([x+side*r*Math.cos(a),y+r*Math.sin(a),.09]);}shapePart(swept(pp,.018,10,'身光卷草纹'),'clayOchre','身光卷草 '+side+'-'+j,ctx);
   shapePart(line([[x,y-.15,.09],[x+side*.16,y+.02,.10],[x+side*.15,y+.21,.09],[x+side*.05,y+.13,.09]],.023,'火焰形浮塑'),'clayRed','身光火焰 '+side+'-'+j,ctx);
  }
 }
 // Placement register. Source fixes three principal groups and a 0.72 m altar;
 // x/z offsets below are inspectable photographic estimates, not survey data.
 const mainBase={name:'中央佛座',pos:[0,altarY,-2.18],s:1.12,rot:0};
 shapePart(revolve([[.98,0],[1.07,.045],[1.07,.12],[.99,.17],[.87,.20],[.87,.49],[.99,.54],[1.07,.58],[1.07,.64]],8,'中央束腰须弥座'),'clayOchre','须弥座',mainBase);
 for(let j=0;j<8;j++){
  const a=TAU*(j+.5)/8,px=.87*Math.sin(a),pz=.87*Math.cos(a),c={...mainBase,pos:[mainBase.pos[0]+px*mainBase.s,mainBase.pos[1]+.19*mainBase.s,mainBase.pos[2]+pz*mainBase.s],s:mainBase.s,rot:a};
  shapePart(raw(api.profile([[-.24,.025],[.24,.025],[.24,.22],[.15,.29],[-.15,.29],[-.24,.22]],.035,.003)),'clayDark','束腰凹面 '+(j+1),c);
  for(const side of [-1,1]){const cc={...c,pos:[c.pos[0]+side*.28*mainBase.s*Math.cos(a),c.pos[1],c.pos[2]-side*.28*mainBase.s*Math.sin(a)]};shapePart(revolve([[.045,0],[.060,.03],[.040,.07],[.032,.23],[.045,.27],[.065,.31]],12,'束腰立柱'),'clayGreen','束腰立柱 '+j+'-'+side,cc);}
  shapePart(line([[-.18,.08,.028],[-.09,.20,.036],[.01,.23,.036],[.11,.16,.036],[.18,.08,.028]],.018,'座下卷草浮塑'),'clayOchre','座下卷草 '+j,c);
 }
 const throneHeight=.64*1.12, mainLotusHeight=.49*(.82/.65)*1.12, mainStart=throneHeight+mainLotusHeight;
 const mainLotus={name:'中央莲台',pos:[0,altarY+throneHeight,-2.18],s:1.12,rot:0};lotus(mainLotus,.82);
 const main={name:'中央主尊 · 毗卢遮那佛示意',pos:[0,altarY+mainStart,-2.18],s:(3.986-mainStart)/2.44,rot:0};seated(main,true);
 halo({name:'主尊舟形背光',pos:[0,altarY,-2.96],s:5.195/4.26,rot:0});
 for(const side of [-1,1]){
  const prefix=side<0?'西侧':'东侧';
  const dctx={name:prefix+'弟子像',pos:[side*1.61,altarY,-1.96],s:(side<0?2.135:1.976)/2.35,rot:-side*.10};standing(dctx,'disciple',side<0?'clayGreen':'clayRed');
  const bctx={name:prefix+'胁侍菩萨',pos:[side*2.37,altarY,-1.45],s:((side<0?2.393:2.439)-.49*.55)/2.68,rot:-side*.12};lotus({...bctx,name:prefix+'胁侍莲座',s:.55},.65);bctx.pos[1]+=.49*.55;standing(bctx,'bodhisattva',side<0?'clayRed':'clayGreen');
  const animalCtx={name:side<0?'文殊青狮座':'普贤白象座',pos:[side*3.42,altarY,-1.77],s:.90,rot:-side*.06};animal(animalCtx,side<0?'lion':'elephant');
  const seatCtx={name:side<0?'文殊骑狮莲台':'普贤骑象莲台',pos:[side*3.42,altarY+1.08,-1.77],s:.78,rot:0};lotus(seatCtx,.72);
  const rider={name:side<0?'骑狮文殊 · 护国装束示意':'骑象普贤 · 菩萨装束示意',pos:[side*3.42,altarY+1.08+.49*(.72/.65)*.78,-1.77],s:((side<0?3.026:3.065)-(1.08+.49*(.72/.65)*.78))/2.57,rot:-side*.06};seated(rider,false,side<0);
  const kctx={name:prefix+'天王像',pos:[side*4.18,altarY,-.18],s:(side<0?2.719:2.864)/2.68,rot:-side*.20};standing(kctx,'king',side<0?'clayRed':'clayGreen');
 }
 // Additional attendants are registered separately so research can supply an
 // exact surviving-figure roster without altering the sculptural kernel.
 const attendantConfigs=[
  {name:'文殊组合 · 侍立菩萨',pos:[-4.15,altarY,-2.70],s:2.576/2.68,rot:.14,type:'bodhisattva',color:'clayOchre'},
  {name:'普贤组合 · 侍立菩萨',pos:[4.15,altarY,-2.70],s:2.647/2.68,rot:-.14,type:'bodhisattva',color:'clayRed'},
  {name:'坛前右童子 · 现存唐塑',pos:[-1.20,altarY,-.17],s:.988/2.46,rot:.18,type:'child',color:'clayGreen'},
  {name:'坛前左童子 · 现存唐塑',pos:[1.20,altarY,-.17],s:1.021/2.46,rot:-.18,type:'child',color:'clayRed'},
  {name:'普贤组合 · 昆仑奴驭象者',pos:[2.80,altarY,-.24],s:1.220/2.42,rot:-.25,type:'handler',color:'clayOchre'}
 ];
 for(const c of attendantConfigs)standing(c,c.type,c.color);
 // The two offering figures stolen in 1999 are absent; their surviving
 // empty flower seats are modelled, independently from the fourteen figures.
 for(const side of [-1,1]){
  const c={name:(side<0?'西':'东')+'前空莲座 · 供养菩萨已佚',pos:[side*1.68,altarY,.16],s:1,rot:0};
  shapePart(revolve([[.44,0],[.49,.08],[.44,.15],[.30,.21]],8,'八角空莲座台阶'),'stone','八角座台',c);
  shapePart(revolve([[.22,.19],[.16,.29],[.13,.47],[.20,.56]],32,'空莲座束茎'),'clayGreen','莲茎',c);
  const bowl={...c,pos:[c.pos[0],c.pos[1]+.48,c.pos[2]]};
  shapePart(revolve([[.18,0],[.33,.07],[.47,.18],[.51,.28],[.49,.30],[.44,.19],[.31,.10],[.08,.075]],56,'敞口空莲座厚碗'),'claySkin','敞口莲碗',bowl);
  for(let j=0;j<18;j++){const a=TAU*j/18,cc={...c,pos:[c.pos[0]+.39*Math.sin(a),c.pos[1]+.51,c.pos[2]+.39*Math.cos(a)],s:.58,rot:a};shapePart(petalShape,j%3?'claySkin':'clayRed','浅碗莲瓣 '+j,cc);}
 }
 const totalTriangles=parts.reduce((n,p)=>n+(p.geometry.index?p.geometry.index.count:p.geometry.attributes.position.count)/3,0);
 window.NANCHAN_INTERIOR={parts:parts.length,figures,figureCount:figures.length,triangles:totalTriangles,altar:{height:.72,width:ax,depth:az,centerZ:acz,topY:altarY},evidence,diagnostics,shapeVocabulary:['closed ring loft','continuous facial surface','variable-section curved drapery','thick petal shell','profiled palm and fingers','turned lotus seat','continuous animal body'],limitations:['群像位置与逐尊尺寸为公开照片推估','残损和缺失塑像须以研究清单为准','身光小像未虚构具体身份或表情','现状色彩为低饱和示意，不是原彩数字采样']};
 return window.NANCHAN_INTERIOR;
};})();
