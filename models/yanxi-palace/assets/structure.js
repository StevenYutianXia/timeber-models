/* Lingzhao Pavilion: authored architectural kit, open apertures, independent solids.
 * Existing-state interpretation from DPM overview + 2013 metal study. No glass palace.
 * Plan ownership: core walls, exposed corner-pavilion faces, connected floors.
 */
(function(){
window.buildPagodaStructure=function(r,plan){
 const {part,box,cylinder,extrude,mesh,tube}=r,interfaces=[],P=plan.structure;
 let seq=0;
 const add=(id,name,g,pos,mat='stone',cat='walls',level=1,extra={})=>part({semanticId:'lingzhao.'+id,name,geometry:g,position:pos,material:mat,category:cat,level,system:cat,module:id.split('.')[0],layer:cat,evidenceIds:['DPM-photo','DPM-2013','model-proportion'],description:'依现存形态制作；尺寸为照片比例推定。可独立移动、隐藏和复位。',supportedBy:['lingzhao.foundation'],...extra});
 const B=(id,n,w,h,d,pos,mat='stone',cat='walls',level=1,extra={})=>add(id,n,box(w,h,d,Math.min(.012,w/12,h/12,d/12)),pos,mat,cat,level,extra);
 const joint=(lower,upper,axis='y',gap=0)=>interfaces.push({lower:lower.semanticId,upper:upper.semanticId,a:lower.semanticId,b:upper.semanticId,axis,expectedGap:gap});
 const V=a=>new THREE.Vector3(...a);
 function rod(id,name,a,b,rad,mat='iron',cat='ornament',level=3,n=8){const av=V(a),bv=V(b),p=add(id,name,cylinder(rad,rad,av.distanceTo(bv),n),av.clone().add(bv).multiplyScalar(.5).toArray(),mat,cat,level);p.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),bv.sub(av).normalize());return p;}
 function beam(id,name,a,b,w=.15,d=.15,mat='iron',cat='beams',level=2){let av=V(a),bv=V(b),p=add(id,name,box(w,av.distanceTo(bv),d,.006),av.clone().add(bv).multiplyScalar(.5).toArray(),mat,cat,level);p.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),bv.sub(av).normalize());return p;}
 function ibeam(id,a,b,w=.20,h=.26){let av=V(a),bv=V(b),len=av.distanceTo(bv),t=.024;w-=.004;h-=.004;const shape=[[-w/2,-h/2],[w/2,-h/2],[w/2,-h/2+t],[t/2,-h/2+t],[t/2,h/2-t],[w/2,h/2-t],[w/2,h/2],[-w/2,h/2],[-w/2,h/2-t],[-t/2,h/2-t],[-t/2,-h/2+t],[-w/2,-h/2+t]];let g=extrude(shape,len,.002);const p=add(id,'轧制工字钢梁',g,av.clone().add(bv).multiplyScalar(.5).toArray(),'iron','beams',2);p.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),bv.sub(av).normalize());return p;}
 function polySlab(id,n,points,y,thick,mat='stone',cat='ceiling',level=2){if(points.length<3)return null;const g=extrude(points,thick,0);g.rotateX(Math.PI/2);return add(id,n,g,[0,y+thick/2,0],mat,cat,level);}
 function clip(poly,axis,value,positive){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=(a[axis]-value)*(positive?1:-1),db=(b[axis]-value)*(positive?1:-1);if(da>=-1e-8)out.push(a);if((da>1e-8&&db< -1e-8)||(da< -1e-8&&db>1e-8)){const t=(value-a[axis])/(b[axis]-a[axis]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}return out;}
 function transform2(p,a){return [p[0]*Math.cos(a)+p[1]*Math.sin(a),-p[0]*Math.sin(a)+p[1]*Math.cos(a)];}
 function placeFacade(id,g,u,y,side,mat='stone',cat='walls',lev=1,depthOffset=0){const a=side*Math.PI/2,pt=transform2([u,P.coreHalf+depthOffset],a),p=add(id,'石砌立面 · '+id,g,[pt[0],y,pt[1]],mat,cat,lev);p.quaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),a);return p;}
 function profileSolid(id,pts,d,u,y,side,mat='stone',cat='walls',lev=1,off=0){return placeFacade(id,extrude(pts,d,0),u,y,side,mat,cat,lev,off);}
 function archShape(w,h,rise,spring,openingW,depth){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h);s.lineTo(-w/2,h);s.closePath();const path=new THREE.Path();path.moveTo(-openingW/2,.72);path.lineTo(-openingW/2,spring);for(let k=0;k<=24;k++){const a=Math.PI-k*Math.PI/24;path.lineTo(Math.cos(a)*openingW/2,spring+Math.sin(a)*rise);}path.lineTo(openingW/2,.72);path.closePath();s.holes.push(path);const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:24});g.translate(0,0,-depth/2);return g;}
 function arcBand(id,cx,baseY,rx,ry,thickness,depth,side,off=0,mat='stone',name='分块拱券'){for(let k=0;k<14;k++){const a=k*Math.PI/14,b=(k+1)*Math.PI/14,pts=[[Math.cos(a)*rx,baseY+Math.sin(a)*ry],[Math.cos(a)*(rx+thickness),baseY+Math.sin(a)*(ry+thickness)],[Math.cos(b)*(rx+thickness),baseY+Math.sin(b)*(ry+thickness)],[Math.cos(b)*rx,baseY+Math.sin(b)*ry]];const p=profileSolid(id+'.'+k,pts,depth,cx,0,side,mat,'brackets',1,off);p.name=name;}}
 // Outside grade and dry moat remain physically distinct; intentional pool cavity.
 const bed=B('foundation','干池池底基础',24,.18,24,[0,.09,0],'warmStone','base',0);
 for(let s=0;s<4;s++){const span=s%2?21.4:24,count=s%2?18:20,step=span/count,a=s*Math.PI/2,pos=transform2([0,11.35],a),p=B('bank.'+s,'池岸石砌挡壁',span,1.42,1.3,[pos[0],.89,pos[1]],'warmStone','base',0);p.quaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),a);
 for(let i=0;i<count;i++){const pp=transform2([-span/2+(i+.5)*step,11.35],a),q=B('bankCap.'+s+'.'+i,'池岸压顶石',step-.006,.12,1.3,[pp[0],1.66,pp[1]],'stone','base',0);q.quaternion.copy(p.quaternion);}
 }
 const floor=B('floor.lower','主层石楼板',11.4,.24,11.4,[0,1.98,0],'stone','base',1);joint(bed,floor,'y',1.68);
 // A lower masonry basement with real arched apertures around all four sides.
 for(let side=0;side<4;side++)for(let b=0;b<3;b++){const u=(b-1)*2.5,g=archShape(2.5,1.68,.34,.75,1.1,.42);const p=placeFacade('basement.'+side+'.'+b,g,u,.18,side,'warmStone','base',0);p.name='地下层矮拱窗石壁';for(let k=-2;k<=2;k++)placeFacade('basementGrille.'+side+'.'+b+'.'+k,box(.025,.59,.035,.003),u+k*.18,.78,side,'iron','ornament',0,.03);}
 // Main exterior: center open doorway and flanking round-headed windows.
 const floorY=2.1,wallH=3.52,centralW=3.4,opening=2.55;
 for(let side=0;side<4;side++){
 for(const sign of [-1,1]){placeFacade('doorJamb.'+side+'.'+sign,box((centralW-opening)/2,2.42,.48,.008),sign*(opening/2+(centralW-opening)/4),3.31,side);}
 const archPts=[[-1.7,5.62],[1.7,5.62],[1.7,4.52]];for(let k=0;k<=24;k++){const a=k*Math.PI/24;archPts.push([Math.cos(a)*1.275,4.52+Math.sin(a)*.48]);}archPts.push([-1.7,4.52]);profileSolid('doorArchWall.'+side,archPts,.48,0,0,side);
 arcBand('doorVoussoirs.'+side,0,4.52,1.275,.48,.13,.12,side,.30,'stone','中央低拱 · 券石');
 for(const sign of [-1,1]){
 const cx=sign*2.7;placeFacade('windowWall.'+side+'.'+sign,archShape(2,wallH,.58,2.10,1.18,.48),cx,floorY,side);
 arcBand('windowVoussoirs.'+side+'.'+sign,cx,4.2,.59,.58,.14,.13,side,.275,'stone','圆拱窗 · 券石');
 for(const ss of [-1,1])placeFacade('windowJamb.'+side+'.'+sign+'.'+ss,box(.14,1.38,.13,.01),cx+ss*.66,3.51,side,'stone','brackets',1,.275);
 placeFacade('windowSill.'+side+'.'+sign,box(1.53,.12,.66,.015),cx,2.82,side,'stone','brackets',1);
 for(const ss of [-1,1])placeFacade('windowIron.'+side+'.'+sign+'.'+ss,box(.044,1.90,.065,.003),cx+ss*.52,3.74,side,'iron','walls',1,.03);
 placeFacade('windowIronCross.'+side+'.'+sign,box(1.1,.045,.065,.003),cx,4.14,side,'iron','walls',1,.03);
 for(let k=-2;k<=2;k++)placeFacade('windowMullion.'+side+'.'+sign+'.'+k,box(.024,1.22,.028,.002),cx+k*.17,3.48,side,'iron','walls',1,.03);
 // Molded frame and restrained floral relief; recognizable floral class, no invented iconographic claims.
 for(const yy of [2.36,5.37])placeFacade('stringCourse.'+side+'.'+sign+'.'+yy,box(2,.065,.11,.006),cx,yy,side,'warmStone','brackets',1,.29);
 for(const yy of [3.15,3.6,4.05,4.5])for(const ss of [-1,1]){const u=cx+ss*.86;for(let leaf=0;leaf<3;leaf++){const pts=[[-.07,0],[0,.13],[.07,0],[0,-.04]];const q=profileSolid('leaf.'+side+'.'+sign+'.'+yy+'.'+ss+'.'+leaf,pts,.035,u+(leaf-1)*.055,yy,side,'stone','brackets',1,.30);q.name='石壁植物浅浮雕 · 形态简化';}}
 }
 // Lintel, lower sill and floor-level bands are continuous and structurally seated.
 placeFacade('cornice.'+side,box(7.4,.16,.62,.012),0,5.70,side,'stone','brackets',1);
 const rimA=transform2([-3.7,P.coreHalf],side*Math.PI/2),rimB=transform2([3.7,P.coreHalf],side*Math.PI/2);const rim=ibeam('perimeterBeam.'+side,[rimA[0],5.84,rimA[1]],[rimB[0],5.84,rimB[1]],.20,.12);joint(r.parts.find(p=>p.semanticId==='lingzhao.cornice.'+side),rim);
 placeFacade('sillBand.'+side,box(7.4,.14,.66,.012),0,2.17,side,'stone','brackets',1);
 // 4 facade cast columns per side: socket/base, shaft, annulets and capitals.
 for(const [i,u] of [-3.7,-1.7,1.7,3.7].entries()){
 const base=placeFacade('columnBase.'+side+'.'+i,box(.36,.28,.36,.02),u,2.24,side,'warmStone','columns',1,.43);base.name='铸铁柱石座';
 const sh=placeFacade('columnShaft.'+side+'.'+i,cylinder(.105,.125,2.98,18),u,3.87,side,'iron','columns',1,.43);sh.name='外檐铸铁柱 · 非主承重';joint(base,sh);
 for(const yy of [2.42,2.57,3.10,3.17,5.26,5.32])placeFacade('columnRing.'+side+'.'+i+'.'+yy,cylinder(.15,.15,.05,18),u,yy,side,'rust','columns',1,.43);
 const cap=placeFacade('columnCap.'+side+'.'+i,box(.36,.26,.36,.014),u,5.49,side,'iron','columns',1,.43);joint(sh,cap);
 }
 // Porcelain interior lining: rows fitted around actual openings, 8 mm grouted joints are deliberate.
 for(let row=0;row<22;row++)for(let col=0;col<49;col++){
 const u=-3.7+(col+.5)*7.4/49,y=2.1+(row+.5)*.15,w=7.4/49-.004,h=.146;
 const xmin=u-w/2,xmax=u+w/2,ymin=y-h/2,ymax=y+h/2;
 let blocked=false;for(let j=0;j<=3;j++)for(let k=0;k<=3;k++){const xx=xmin+(xmax-xmin)*j/3,yy=ymin+(ymax-ymin)*k/3;
 if(Math.abs(xx)<1.275&&yy<4.52+.48*Math.sqrt(Math.max(0,1-(xx/1.275)**2)))blocked=true;
 for(const cx of [-2.7,2.7])if(Math.abs(xx-cx)<.59&&yy>2.82&&yy<4.2+.58*Math.sqrt(Math.max(0,1-((xx-cx)/.59)**2)))blocked=true;}
 if(!blocked){const p=placeFacade('tileWall.'+side+'.'+row+'.'+col,box(w,h,.018,.002),u,y,side,(row===2||row===18)?'tileBlue':'porcelain','stage',4,-.249);p.name='德国瓷砖内衬 · 排布推定';}
 }
 }
 // Inner arched-window ceramic surrounds and upper floral tile band (2019 ceramic study, fig. 2).
 for(let side=0;side<4;side++){
 for(const cx of [-2.7,2.7]){
 arcBand('insideBlueArch.'+side+'.'+cx,cx,4.2,.595,.585,.075,.024,side,-.252,'tileBlue','拱窗蓝色釉面瓷砖边框');
 for(const sg of [-1,1])placeFacade('insideBlueJamb.'+side+'.'+cx+'.'+sg,box(.075,1.38,.024,.002),cx+sg*.635,3.51,side,'tileBlue','stage',4,-.252);
 }
 for(let k=0;k<24;k++){const cx=-3.55+k*7.1/23;
 for(const sg of [-1,1]){const pts=[[-.042,0],[-.065,.042],[0,.078],[.065,.042],[.042,0],[0,-.025]];const tile=profileSolid('flowerTile.'+side+'.'+k+'.'+sg,pts,.006,cx+sg*.045,5.22,side,'tileBlue','stage',4,-.261);tile.name='上沿花纹瓷砖 · 纹样几何示意';}
 }
 }
 // Uninscribed stone tablets survive above the north/south doors. No speculative lettering.
 for(const side of [0,2]){
 const label=side===0?'front':'rear';const plaque=placeFacade('stonePlaque.'+label,box(2.60,.38,.065,.012),0,5.37,side,'stone','plaques',1,.2725);plaque.name='灵沼轩无字石匾 · '+(side===0?'南':'北');plaque.description='据北京市文物局2025年资料，石匾未来得及刻字；本模型有意留白。边饰按六龙对称关系作几何简化，不是原物雕刻扫描。';plaque.evidenceIds=['BJA-2025-uninscribed-plaque','DPM-photo'];
 for(const sign of [-1,1])for(let k=0;k<3;k++){
 const cx=sign*(.70+k*.20),points=[];for(let j=0;j<=20;j++){const t=j/20,xx=cx+sign*.095*Math.cos(t*Math.PI*1.76),yy=5.35+.14*Math.sin(t*Math.PI*1.76);points.push([xx,yy,.326]);}
 const pts=points.map(v=>{const pt=transform2([v[0],P.coreHalf+v[2]],side*Math.PI/2);return [pt[0],v[1],pt[1]];});const p=add('stonePlaqueDragon.'+label+'.'+sign+'.'+k,'无字匾六龙边饰 · 简化龙身',tube(pts,.024,7),[0,0,0],'stone','plaques',1);p.description='每侧三条卷龙具有曲身、吻部、角和爪，均与石匾底板贴合；细纹按图像类别解释，不是原物扫描。';
 const end=points[points.length-1],hx=end[0],hy=end[1];
 const head=profileSolid('stoneDragonHead.'+label+'.'+sign+'.'+k,[[-.047,-.014],[-.028,.033],[.020,.040],[.052,.020],[.066,-.006],[.029,-.022],[0,-.028]],.034,hx,hy,side,'stone','plaques',1,.318);head.name='石匾卷龙 · 龙首与吻部';
 for(const q of [-1,1]){
 const horn=profileSolid('stoneDragonHorn.'+label+'.'+sign+'.'+k+'.'+q,[[-.010,0],[.008,0],[.018,.055],[-.002,.038]],.022,hx+q*.024,hy+.024,side,'stone','plaques',1,.315);horn.name='石匾卷龙 · 双角';
 const claw=profileSolid('stoneDragonClaw.'+label+'.'+sign+'.'+k+'.'+q,[[-.016,0],[.009,.010],[.039,.043],[.032,.051],[.010,.035],[.015,.056],[.005,.061],[-.008,.031],[-.023,.042],[-.031,.036]],.020,cx+q*.070,5.36,side,'stone','plaques',1,.314);claw.name='石匾卷龙 · 附板爪饰';
 }

 }
 }
 // Internal floor tiles; continuous underlying slab visible only through narrow mortar joints.
 for(let x=0;x<20;x++)for(let z=0;z<20;z++)B('tileFloor.'+x+'.'+z,'室内地砖 · 分块',.552,.025,.552,[-5.42+x*.57,2.1125,-5.42+z*.57],(x+z)%7===0?'warmStone':'porcelain','stage',4);
 // Structural ceiling: actual I sections, rows of secondary beams and bolt plates.
 for(const x of [-3.7,0,3.7])ibeam('primaryBeam.x.'+x,[x,5.75,-5.7],[x,5.75,5.7],.24,.30);
 for(const z of [-3.7,0,3.7])ibeam('primaryBeam.z.'+z,[-5.7,5.75,z],[5.7,5.75,z],.24,.30);
 for(let i=0;i<12;i++)ibeam('secondaryBeam.'+i,[-5.7,5.66,-5.22+i*.95],[5.7,5.66,-5.22+i*.95],.10,.12);
 for(const x of [-1.9,1.9])for(const z of [-1.9,1.9]){
 const base=B('insideBase.'+x+'.'+z,'室内柱脚钢板',.40,.08,.40,[x,2.165,z],'iron','columns',2);
 const shaft=add('insideColumn.'+x+'.'+z,'室内金属支柱',cylinder(.105,.105,3.395,16),[x,3.9025,z],'iron','columns',2);joint(base,shaft);
 const cap=B('insideCap.'+x+'.'+z,'室内柱顶承板',.42,.15,.42,[x,5.675,z],'iron','columns',2);joint(shaft,cap);
 const connector=ibeam('insideCarry.'+x+'.'+z,[x,5.825,z-1.8],[x,5.825,z+1.8],.19,.15);joint(cap,connector);
 for(const dx of [-.14,0,.14])for(const dz of [-.14,0,.14]){if(dx===0&&dz===0)continue;const bolt=add('baseBolt.'+x+'.'+z+'.'+dx+'.'+dz,'六角柱脚螺母',cylinder(.028,.028,.026,6),[x+dx,2.218,z+dz],'rust','ornament',4);}
 }
 // Four interior coiled-dragon columns: attached relief bodies, heads and paired claws.
 // The dragon motif is documented; exact anatomy and turn count are interpretive.
 for(const x of [-1.9,1.9])for(const z of [-1.9,1.9]){
 const key=x+'.'+z,points=[];for(let i=0;i<=96;i++){const t=i/96,a=t*Math.PI*5.6;points.push([x+.122*Math.cos(a),2.48+2.65*t,z+.122*Math.sin(a)]);}
 const body=add('dragonColumn.'+key,'室内铸铁蟠龙柱 · 绕柱龙身',tube(points,.037,8),[0,0,0],'iron','ornament',4,{supportedBy:['lingzhao.insideColumn.'+key],description:'四根室内金属柱附蟠龙纹，具体盘绕和头爪为依据图像的解释性几何。龙身浅嵌于柱面，保持贴合。'});
 const end=points[points.length-1],a=Math.PI*5.6;
 const head=add('dragonHead.'+key,'蟠龙柱 · 龙首',new THREE.SphereGeometry(1,12,8),[end[0],end[1]+.035,end[2]],'iron','ornament',4,{scale:[.085,.07,.12],supportedBy:[body.semanticId]});head.quaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),-a);
 for(const sg of [-1,1]){const xx=end[0]+sg*.055,zz=end[2];add('dragonHorn.'+key+'.'+sg,'蟠龙柱 · 角',tube([[xx,5.18,zz],[xx+sg*.026,5.26,zz-.02],[xx+sg*.015,5.32,zz-.045]],.012,6),[0,0,0],'iron','ornament',4);}
 for(let level=0;level<3;level++){const t=.18+level*.28,aa=t*Math.PI*5.6,px=x+.122*Math.cos(aa),pz=z+.122*Math.sin(aa),yy=2.48+2.65*t;for(const sg of [-1,1]){const pts=[[px,yy,pz],[x+.20*Math.cos(aa+sg*.4),yy+.08,z+.20*Math.sin(aa+sg*.4)],[x+.14*Math.cos(aa+sg*.85),yy+.17,z+.14*Math.sin(aa+sg*.85)]];add('dragonClaw.'+key+'.'+level+'.'+sg,'蟠龙柱 · 附柱爪',tube(pts,.018,7),[0,0,0],'iron','ornament',4);}}
 }
 B('deck.core','石层上平台 · 底板',11.4,.08,11.4,[0,5.94,0],'rust','ceiling',2);
 // Stepped access crosses the intentionally dry pool; no invented water/glass.
 const entrySteps=[];for(let s=0;s<4;s++){const top=1.72+(s+1)*.095,height=top-.18,z=10.15-s*1.10;const p=B('entryBridge.'+s,'南向石阶桥 · 四级踏步',2.65,height,1.10,[0,.18+height/2,z],'warmStone','base',0);entrySteps.push(p);joint(bed,p,'y',0);if(s>0)joint(p,entrySteps[s-1],'z',0);}
 const threshold=B('entryThreshold','主门门槛石',2.55,.10,.80,[0,2.05,5.9],'stone','base',1);joint(threshold,entrySteps[3],'z',0);
 joint(entrySteps[0],r.parts.find(p=>p.semanticId==='lingzhao.bank.0'),'z',0);
 // Corner polygon bays. Floors are clipped against core square to eliminate coplanar overlays.
 const cornerPlans=[{x:-5.7,z:5.7,n:6,name:'西南',roof:true},{x:5.7,z:5.7,n:6,name:'东南',roof:true},{x:-5.7,z:-5.7,n:8,name:'西北',roof:false},{x:5.7,z:-5.7,n:8,name:'东北',roof:false}];
 function pavilionFoot(cp,idx){const {x,z,n,name}=cp,rad=2;const points=Array.from({length:n},(_,i)=>[x+rad*Math.cos(i*2*Math.PI/n),z+rad*Math.sin(i*2*Math.PI/n)]),sx=Math.sign(x),sz=Math.sign(z);
 for(const [slice,pol] of [clip(points,0,x,sx>0),clip(clip(points,0,x,sx<0),1,z,sz>0)].entries())for(const [yy,th,mat] of [[1.86,.24,'stone'],[5.9,.08,'rust']])polySlab('cornerFloor.'+idx+'.'+slice+'.'+yy,name+'角楼楼板分区',pol,yy,th,mat,yy<3?'base':'ceiling',yy<3?1:2);
 // Only exposed polygon edges receive stone wall kits. Rear-facing edges inside the core stay open.
 for(let e=0;e<n;e++){let A=points[e],C=points[(e+1)%n],mx=(A[0]+C[0])/2,mz=(A[1]+C[1])/2;if(Math.abs(mx)<P.coreHalf-.01&&Math.abs(mz)<P.coreHalf-.01)continue;
 const dx=C[0]-A[0],dz=C[1]-A[1],L=Math.hypot(dx,dz),rot=-Math.atan2(dz,dx);const g=archShape(L,3.52,.48,2.1,Math.min(1.1,L*.6),.46);const wall=add('cornerWall.'+idx+'.'+e,name+'角楼圆拱石窗',g,[mx,2.1,mz],'stone','walls',1);wall.quaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),rot);
 for(const yy of [2.2,5.76]){const p=B('cornerBand.'+idx+'.'+e+'.'+yy,name+'石壁线脚',L,yy>5?.28:.14,.60,[mx,yy,mz],'stone','brackets',1);p.quaternion.copy(wall.quaternion);}
 const basal=B('cornerBasement.'+idx+'.'+e,name+'角楼地下石壁',L,1.68,.46,[mx,1.02,mz],'warmStone','base',0);basal.quaternion.copy(wall.quaternion);
 // relief panels include a fitted frame and foliate geometry rather than opaque window overlays.
 for(const t of [.12,.88]){const p0=[A[0]+dx*t,3.9,A[1]+dz*t];const relief=add('cornerRelief.'+idx+'.'+e+'.'+t,name+'外壁叶饰 · 简化',extrude([[-.09,0],[-.06,.32],[0,.48],[.06,.32],[.09,0],[0,-.08]],.045,0),[p0[0]+Math.sin(rot)*.255,p0[1],p0[2]+Math.cos(rot)*.255],'stone','brackets',1);relief.quaternion.copy(wall.quaternion);}
 }
 buildPavilion('corner'+idx,name+'角亭',x,z,n,1.76,5.98,2.55,cp.roof,false);
 }
 // Polygon framing with identifiable corner-post/rail/eave interfaces and one shared roof datum.
 function buildPavilion(id,name,cx,cz,n,rad,y0,h,hasRoof,central){
 const pts=Array.from({length:n},(_,i)=>[cx+rad*Math.cos(i*2*Math.PI/n),cz+rad*Math.sin(i*2*Math.PI/n)]),yt=y0+h;
 for(let i=0;i<n;i++){const [x,z]=pts[i];const foot=B(id+'.postBase.'+i,name+'柱脚',.25,.10,.25,[x,y0+.05,z],'iron','rafters',3);
 const post=B(id+'.post.'+i,name+'铸钢角柱',.115,h-.25,.115,[x,y0+.1+(h-.25)/2,z],'iron','rafters',3);joint(foot,post);
 const cap=B(id+'.postCap.'+i,name+'柱顶连接块',.25,.15,.25,[x,yt-.075,z],'rust','rafters',3);joint(post,cap);
 for(const yy of [y0+.16,y0+1.02,y0+1.22,yt-.22]){const j=(i+1)%n,aa=[x,yy,z],bb=[pts[j][0],yy,pts[j][1]];beam(id+'.rail.'+i+'.'+yy,name+'铁横枋',aa,bb,.085,.10,'iron','rafters',3);}
 // Solid waist panels survive on southern pavilions and center; north uncompleted frame left open.
 if(hasRoof){const A=pts[i],C=pts[(i+1)%n],mx=(A[0]+C[0])/2,mz=(A[1]+C[1])/2,L=Math.hypot(A[0]-C[0],A[1]-C[1]);const p=B(id+'.waist.'+i,name+'下槛钢板',L-.13,.67,.045,[mx,y0+.60,mz],'rust','ceiling',3);p.quaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),-Math.atan2(C[1]-A[1],C[0]-A[0]));}
 for(const yy of [y0+.17,yt-.22]){const bolt=add(id+'.bolt.'+i+'.'+yy,name+'连接六角螺栓',cylinder(.028,.028,.14,6),[x,yy,z],'rust','ornament',3);bolt.quaternion.setFromAxisAngle(new THREE.Vector3(0,0,1),Math.PI/2);}
 }
 for(let i=0;i<n;i++){const A=pts[i];beam(id+'.eaveBracket.'+i,name+'连续檐口斜托',[A[0],yt-.035,A[1]],[cx+(A[0]-cx)*1.18,yt+.32,cz+(A[1]-cz)*1.18],.11,.11,'iron','rafters',3);}
 for(let i=0;i<n;i++){const j=(i+1)%n,A=pts[i],C=pts[j];for(const [yy,rr,w] of [[yt,1.05,.15],[yt+.18,1.12,.10],[yt+.32,1.18,.10]]){const aa=[cx+(A[0]-cx)*rr,yy,cz+(A[1]-cz)*rr],bb=[cx+(C[0]-cx)*rr,yy,cz+(C[1]-cz)*rr];beam(id+'.eave.'+i+'.'+yy,name+'檐口圈梁',aa,bb,w,.15,'iron','rafters',3);}
 // roof ribs connect corners to an upper crown ring; north towers keep only exposed perimeter frames.
 if(hasRoof&&!central){const outer=[cx+(A[0]-cx)*1.13,yt+.32,cz+(A[1]-cz)*1.13],inner=[cx+(A[0]-cx)*.38,yt+.96,cz+(A[1]-cz)*.38];beam(id+'.rib.'+i,name+'盔顶铁肋',outer,inner,.075,.075,'iron','rafters',3);
 if(!central){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;const vs=[[cx+rad*1.1*Math.cos(a),yt+.34,cz+rad*1.1*Math.sin(a)],[cx+rad*1.1*Math.cos(b),yt+.34,cz+rad*1.1*Math.sin(b)],[cx+rad*.38*Math.cos(b),yt+.97,cz+rad*.38*Math.sin(b)],[cx+rad*.38*Math.cos(a),yt+.97,cz+rad*.38*Math.sin(a)]];
 // Some southern sheet segments are missing in the photographic ruin, left genuinely open.
 if(i!==1&&i!==4){const thick=.035,vv=vs.concat(vs.map(v=>[v[0],v[1]-thick,v[2]]));add(id+'.roofSheet.'+i,name+'残存盔顶钢板',mesh(vv,[[0,1,2,3],[7,6,5,4],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]]),[0,0,0],'rust','roof',3);}
 }
 }
 }
 if(central){ // Lower eave balcony around the taller octagonal core, not a tiled Chinese roof.
 for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;const r0=rad*.92,r1=rad*1.35,poly=[[cx+r0*Math.cos(a),cz+r0*Math.sin(a)],[cx+r1*Math.cos(a),cz+r1*Math.sin(a)],[cx+r1*Math.cos(b),cz+r1*Math.sin(b)],[cx+r0*Math.cos(b),cz+r0*Math.sin(b)]];polySlab(id+'.balcony.'+i,'中央亭下檐挑台',poly,yt+.2,.06,'iron','ceiling',3);const A=[cx+r1*Math.cos(a),yt+.26,cz+r1*Math.sin(a)],C=[cx+r1*Math.cos(b),yt+.26,cz+r1*Math.sin(b)];beam(id+'.balconyTop.'+i,'中央亭下檐栏杆扶手',[A[0],A[1]+.6,A[2]],[C[0],C[1]+.6,C[2]],.055,.055,'iron','ceiling',3);for(let k=0;k<5;k++){const t=k/4,x=A[0]*(1-t)+C[0]*t,z=A[2]*(1-t)+C[2]*t;rod(id+'.baluster.'+i+'.'+k,'中央亭下檐小栏柱',[x,A[1],z],[x,A[1]+.6,z],.022,'iron','ceiling',3);}}
 }
 return yt;
 }
 cornerPlans.forEach(pavilionFoot);
 const centralTop=buildPavilion('central','中央八角亭',0,0,8,1.9,5.98,2.64,true,true);
 // Upper octagonal lantern: columns, ornamental panels, flower grilles and zinc helmet.
 const n=8,rr=1.37,low=9.03,high=10.72;
 polySlab('centralUpperFloor','中央上层八角承台',Array.from({length:8},(_,i)=>[2.24*Math.cos(i*Math.PI/4),2.24*Math.sin(i*Math.PI/4)]),8.94,.09,'iron','ceiling',3);
 for(let i=0;i<n;i++){const a=i*Math.PI/4,b=(i+1)*Math.PI/4,A=[rr*Math.cos(a),rr*Math.sin(a)],C=[rr*Math.cos(b),rr*Math.sin(b)];B('lanternPost.'+i,'中央上层铸钢角柱',.13,high-low,.13,[A[0],(low+high)/2,A[1]],'iron','rafters',3);
 beam('lanternRoofBracket.'+i,'中央锌顶下承托',[A[0],high-.03,A[1]],[1.69*Math.cos(a),10.88,1.69*Math.sin(a)],.10,.10,'iron','rafters',3);
 for(const yy of [low,low+.18,high])beam('lanternRing.'+i+'.'+yy,'中央上层八角圈梁',[A[0],yy,A[1]],[C[0],yy,C[1]],.12,.12,'iron','rafters',3);
 for(let k=1;k<5;k++){const t=k/5,x=A[0]*(1-t)+C[0]*t,z=A[1]*(1-t)+C[1]*t;rod('lanternGrille.'+i+'.'+k,'中央上层花枝窗竖棂',[x,low+.2,z],[x,high-.2,z],.018,'iron','ornament',3);}
 // Arced cast-iron branches across each upper bay.
 const mid=[(A[0]+C[0])/2,(A[1]+C[1])/2];for(const sign of [-1,1]){const points=[];for(let k=0;k<=14;k++){const t=k/14,ang=t*Math.PI*1.5;const u=sign*(.11+.13*Math.cos(ang)),yy=9.7+.22*Math.sin(ang);const dx=C[0]-A[0],dz=C[1]-A[1],len=Math.hypot(dx,dz);points.push([mid[0]+dx/len*u,yy,mid[1]+dz/len*u]);}add('scroll.'+i+'.'+sign,'铸铁花枝 · 卷草形态简化',tube(points,.021,8),[0,0,0],'iron','ornament',3);}
 }
 // Eight sloping zinc panels with a curved profile. Each is a closed mesh, no double planes.
 for(let i=0;i<8;i++){const a=i*Math.PI/4,b=(i+1)*Math.PI/4,vs=[],rows=8;for(let k=0;k<=rows;k++){const t=k/rows,R=1.68*(1-t)+.20*t,Y=10.92+.90*Math.sin(t*Math.PI/2);vs.push([R*Math.cos(a),Y,R*Math.sin(a)],[R*Math.cos(b),Y,R*Math.sin(b)]);}const count=vs.length;for(let k=0;k<count;k++)vs.push([vs[k][0],vs[k][1]-.035,vs[k][2]]);const f=[];for(let k=0;k<rows;k++){const q=2*k;f.push([q,q+1,q+3,q+2],[count+q+2,count+q+3,count+q+1,count+q],[q,q+2,count+q+2,count+q],[q+1,count+q+1,count+q+3,q+3]);}f.push([0,count,count+1,1],[count-2,count-1,2*count-1,2*count-2]);add('zincPanel.'+i,'中央银白锌盔顶 · 分片',mesh(vs,f),[0,0,0],'zinc','roof',3);
 beam('zincEave.'+i,'中央锌顶檐口',[1.69*Math.cos(a),10.88,1.69*Math.sin(a)],[1.69*Math.cos(b),10.88,1.69*Math.sin(b)],.17,.19,'zinc','roof',3);
 // Applied floral crest is schematic because the research photo cannot resolve every bird/floral form.
 const x=1.67*Math.cos(a),z=1.67*Math.sin(a);rod('zincFinialStem.'+i,'锌饰角尖支杆',[x,10.94,z],[x,11.32,z],.025,'zinc','roof',3);for(let leaf=0;leaf<3;leaf++){const g=extrude([[-.05,0],[-.08,.10],[0,.23],[.08,.10],[.05,0]],.03,0),p=add('zincLeaf.'+i+'.'+leaf,'锌花叶饰 · 简化',g,[x+(leaf-1)*.08,11.12,z],'zinc','roof',3);p.quaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),-a);}
 }
 // Overlapping scale pattern on the surviving zinc dome: individually closed shallow tiles.
 // Elliptical shingles sit into the dome skin by 6 mm, a deliberate cladding overlap.
 for(let row=0;row<9;row++){
 const t=(row+.45)/9,R=1.68*(1-t)+.20*t,Y=10.92+.90*Math.sin(t*Math.PI/2),count=Math.max(8,Math.round(2*Math.PI*R/.22));
 for(let j=0;j<count;j++){
 const a=(j+(row%2)*.5)/count*2*Math.PI;
 // Dome is octagonal: radius correction places shingles on the actual planar wedge instead of hovering on a circle.
 const segment=Math.floor(a/(Math.PI/4)),mid=(segment+.5)*Math.PI/4,polarR=R*Math.cos(Math.PI/8)/Math.cos(a-mid),x=polarR*Math.cos(a),z=polarR*Math.sin(a);
 const profile=[];for(let k=0;k<16;k++){const b=k*2*Math.PI/16;profile.push([.122*Math.cos(b),.145*Math.sin(b)]);}
 const g=extrude(profile,.018,0),p=add('zincScale.'+row+'.'+j,'锌盔顶鱼鳞片 · 示意排布',g,[x,Y+.008,z],'zinc','roof',3);
 const dr=-1.48,dy=.9*Math.PI/2*Math.cos(t*Math.PI/2),normal=new THREE.Vector3(dy*Math.cos(a),-dr,dy*Math.sin(a)).normalize();p.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
 }
 }
 // Wing silhouettes under the eight corners retain the documented bird-ornament class.
 for(let i=0;i<8;i++){const a=i*Math.PI/4,x=1.74*Math.cos(a),z=1.74*Math.sin(a),shape=[[-.38,.05],[-.19,.10],[-.06,.03],[0,-.14],[.06,.03],[.19,.10],[.38,.05],[.23,-.10],[.07,-.14],[.04,-.30],[-.04,-.30],[-.07,-.14],[-.23,-.10]];const p=add('zincBird.'+i,'檐角锌鸟翼饰 · 简化',extrude(shape,.035,0),[x,10.83,z],'zinc','roof',3);p.quaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI/2-a);}
 add('zincCrown','中央锌饰宝顶',cylinder(.07,.18,.32,16),[0,11.98,0],'zinc','roof',3);
 add('zincCrownBall','中央顶饰圆珠',new THREE.SphereGeometry(.115,12,8),[0,12.18,0],'zinc','roof',3);
 // Deck perimeter parapets across gaps between corner pavilions; walkway entry left open.
 for(let side=0;side<4;side++){for(const yy of [6.12,6.87])placeFacade('deckRail.'+side+'.'+yy,box(7.4,.065,.065,.005),0,yy,side,'iron','ceiling',2);
 for(let j=0;j<22;j++){const u=-3.6+j*7.2/21;placeFacade('deckBaluster.'+side+'.'+j,box(.035,.75,.035,.003),u,6.495,side,'iron','ceiling',2);}}
 for(let side=0;side<4;side++)joint(r.parts.find(p=>p.semanticId==='lingzhao.perimeterBeam.'+side),r.parts.find(p=>p.semanticId==='lingzhao.deck.core'));
 for(const p of r.parts.filter(p=>p.semanticId.startsWith('lingzhao.cornerBand.')&&p.position.y>5)){
 const id=p.semanticId.split('.');const wall=r.parts.find(q=>q.semanticId==='lingzhao.cornerWall.'+id[2]+'.'+id[3]);if(wall)joint(wall,p);
 }
 r.interfaces=(r.interfaces||[]).concat(interfaces);plan.interfaces=interfaces;return {interfaces,cornerPlans,measurements:{floorY,wallTop:5.62,deckY:5.98,crownY:12.295},counts:r.counts};
};
})();
