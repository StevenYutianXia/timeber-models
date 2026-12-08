/* Local semantic registry and two independent translations. Units: m. +Z south.
 * No change to the authored geometry, home pose, user transform, or visibility.
 * Each result is a fresh vector: assembled = home + layerOffset + spreadOffset.
 * Source IDs resolve in references/v2/evidence.json. No measured join is inferred
 * from a shared bbox. Offsets are inspection poses, not physical take-down paths. */
(function(root){'use strict';
const version='nanchan-layout-4',clamp=t=>Math.min(1,Math.max(0,Number(t)||0));
const def=(pattern,kind,course,support,lift=0)=>[pattern,kind,course,support,lift];
const types={
 roof:[def(/灰背/,'灰背坡面','灰背基层','承于本坡望板，托板瓦；按坡划分的连续基层观察区'),def(/脊座/,'脊座砖','脊座','骑跨两侧瓦面，承正脊筒瓦',1.75),def(/鸱尾.*浅肋/,'鸱尾浅肋','脊端表面','与鸱尾侧面叠合；数字观察分件',2.95),def(/鸱尾/,'鸱尾','脊端','坐于正脊端部；现存轮廓参照立面',2.7),def(/脊筒瓦/,'脊筒瓦','脊瓦','脊座或交坡瓦面承托，沿脊分节搭接',2.12),def(/滴水/,'滴水','檐端滴水','置于对应板瓦檐端',.65),def(/瓦当/,'瓦当','檐端瓦当','接对应筒瓦外端',1.46),def(/板瓦/,'板瓦','板瓦层','承于灰背，顺坡压茬，横向由筒瓦盖缝',.68),def(/筒瓦/,'筒瓦','筒瓦层','扣合在相邻板瓦搭口，沿坡压茬',1.38)],
 rafters:[def(/望板/,'望板','望板层','横向搭在同坡椽条上，上承灰背',.95),def(/角梁/,'角梁','斜向角梁','两坡交角的承椽构件'),def(/悬鱼/,'悬鱼','山花悬饰','悬于博风交点之下；形状参照现状照片',.92),def(/博风板/,'博风板','山花侧封','随山面斜椽封边，接垂脊',.82),def(/山花板/,'山花板','山花封板','立于山花下枋，两侧接博风板',.68),def(/山花下枋/,'山花下枋','山花底枋','托山花板'),def(/连檐/,'连檐','椽端封檐','沿檐口连接椽头',.42),def(/椽/,'椽','椽条层','下承槫或斜向角梁，上托望板',.25)],
 brackets:[def(/栌斗/,'栌斗','栌斗层','柱头或皿板承托，斗口接上部栱'),def(/交互斗/,'交互斗','出跳斗层','置于该跳华栱，托上层栱',.49),def(/散斗/,'散斗','散斗层','栱端或扶壁枋上托承件',.72),def(/垫木/,'垫木','承槫层','斗栱与橑檐槫间承压',.94),def(/皿板/,'皿板','斗底承接','贴栌斗与柱头接口'),def(/华栱/,'华栱','出跳拱臂','栌斗或交互斗上出跳承托',.25),def(/泥道|令栱|重栱|承枋栱/,'横栱','横栱层','落在斗口或扶壁层，栱端承散斗',.38),def(/枋/,'柱头枋','扶壁枋层','柱头铺作及泥道栱承托',.50),def(/驼峰/,'驼峰','承枋托座','立于柱头枋，上接散斗',.72),def(/耍头/,'耍头','出跳端头','与外跳构件交搭',.58)],
 frame:[def(/楔/,'梁端楔','梁端接口','嵌接梁端；隐藏接口为推定'),def(/垫木|下斗|皿板|承托枋/,'槫下承托件','垫托层','介于梁架节点与槫之间',.63),def(/驼峰/,'驼峰','驼峰层','坐在四椽栿上承平梁',.22),def(/叉手|斜撑/,'斜撑木','斜撑层','自平梁或栿起撑槫',.47),def(/平梁/,'平梁或联络枋','平梁层','由下部托座或平梁承托',.35),def(/槫/,'槫','槫层','受铺作、梁或叉手承托，托椽',.79),def(/栿|枋/,'栿枋','主梁层','由柱头铺作或相邻梁架承托')],
 columns:[def(/柱身/,'柱身','柱身','落于本柱柱础，顶承铺作'),def(/阑额/,'阑额','柱间阑额','连接两柱上端',.55),def(/.*/,'柱端构件','柱头接口','与柱身同轴交接',.32)],
 base:[def(/夯土/,'夯土芯','台明内芯','地面承托；承上部铺地与边砌'),def(/柱础/,'柱础','柱础','置于台明，托同轴柱身',.74),def(/铺地/,'铺地砖','铺地','台明承托，相邻砖留缝',.30),def(/踏|阶旁/,'踏道石','踏道','前阶基底承托',.18),def(/压面|门枕/,'压面或门枕石','台明压顶','压于边砌或承门轴',.44),def(/.*/,'台基面石','台基边砌','依台明逐层砌筑',.12)],
 walls:[def(/门钉|铜环|门环|铺首|轴钉|铰|铁件/,'门五金','门扇五金','附着于门板或门轴',.55),def(/砌砖|槛墙/,'墙砖','围护砌体','坐于台基或下层砖'),def(/窗棂|直棂/,'窗构件','窗扇与窗框','外框承棂条，框落在槛墙',.32),def(/门板|门扇|板门/,'门扇构件','门扇与门框','门框和门枕承扇，横带合板',.28),def(/.*/,'墙身构件','墙体与板壁','置于台明，在柱间围合',.19)]};
function silhouette(n){return /眉|目|耳|唇|鼻|螺发|额|发髻|短发|剃发|冠|鬃毛/.test(n)?['头面与冠发','面部饰件','头部连续塑体，作为数字观察分区',.48]:/掌|手腕|手指|袖/.test(n)?['手臂与衣袖','掌腕或衣袖','手掌经腕连袖，与躯干接合',.34]:/饰|帔|璎珞|衣纹|横褶|甲|领缘|浅肋|火焰|卷草/.test(n)?['表面浮塑','衣纹或饰带','附着于塑体表面；独立操作不等于历史泥层',.47]:/莲瓣|莲茎|莲碗|束腰|座台|须弥座|压面|夯土|框板|下枋|前踏/.test(n)?['坛座与莲座','承座构件','坛面→承座→莲台或造像（空莲座无现存供养像）',.10]:/背光|身光|头光/.test(n)?['舟形背光','背光数字分件','位于主尊背后，边饰贴身光底板',.53]:/象鼻|象牙|象耳|狮耳|四足|足|尾|鞍毯|坐骑|狮身|象身|狮首|象首/.test(n)?['坐骑与鞍毯','坐骑数字分件','足落坛面，躯干托鞍毯，鞍毯托莲座',.17]:['造像主体','造像数字分件','站像落坛或莲座；主尊承于中央莲台，骑像承于各自坐骑莲台',.20];}
function classify(p){
 const n=p.name||'',a=p.assembly||'',id=p.layer,sub=n.split(' · ').pop(),x=p.home.x,z=p.home.z;
 let dir=n.match(/^(西北|东北|西南|东南|北|南|东|西)/)?.[1]||a.match(/^(西北|东北|西南|东南|北|南|东|西)/)?.[1]||'';
 const corner=dir.length===2,ridge=/脊|鸱尾/.test(n)&&id==='roof';
 if(!dir&&id==='interior')dir=/文殊|青狮|右童/.test(a)?'西':/普贤|白象|左童/.test(a)?'东':'中';
 if(!dir)dir=Math.abs(x)+Math.abs(z)<.35?'中':Math.abs(x)>Math.abs(z)?(x>0?'东':'西'):(z>=0?'南':'北');
 let mod=a||'中轴',row='',column='';const pair=n.match(/(\d+)\s*[·－]\s*(\d+)\s*$/);
 if(pair){if(/板瓦|筒瓦|坡(?:圆)?椽|出檐(?:圆)?椽|下檐(?:圆)?椽/.test(n)){column=pair[1];row=pair[2];}else{row=pair[1];column=pair[2];}}
 if(id==='roof'||id==='rafters'){
   if(/^正脊/.test(n)||/鸱尾/.test(n))mod='正脊与两端鸱尾';else if(ridge)mod=dir+'角·垂戗脊';else if(corner)mod=dir+'隅·角梁';else if(/山花|博风|悬鱼/.test(n))mod=dir+'山·山花';else mod=dir+('东西'.includes(dir)?'山下檐坡':'檐坡');
 }else if(id==='base'&&a==='台明与踏道')mod=/夯土/.test(n)?'台明内芯':/踏|阶旁/.test(n)?'南面踏道':dir+'面台明';
 const raw=types[id]?.find(d=>d[0].test(n)),ic=id==='interior'?silhouette(sub):null;
 const kind=ic?ic[1]:raw?.[1]||sub,course=ic?ic[0]:raw?.[2]||'承接构件',support=ic?ic[2]:raw?.[3]||'与本模块相邻的同层构件交接，具体接口属解释性建模',lift=ic?ic[3]:raw?.[4]||0;
 const continuous=/灰背|灰泥|夯土芯|外墙第|柱轴扶壁泥墙/.test(n),sculpt=id==='interior'&&a!=='佛坛',interpret=sculpt||id==='roof'||id==='rafters'||id==='walls'||id==='base';
 const photoRoof=/赭红|外墙|悬鱼|山花|博风|圆椽/.test(n);
 const eid=photoRoof?'sidePhotos2024':sculpt?(/中央主尊|舟形背光/.test(a)?'cafa2020':'reporter2025'):'academic2022';
 return {meta:{system:({base:'台基',columns:'柱网',walls:'围护',interior:'佛坛与彩塑',brackets:'斗栱',frame:'梁架',rafters:'椽望',roof:'瓦作'})[id]||id,module:mod,moduleKey:id+'::'+mod,course,kind,evidenceId:eid,evidenceLevel:photoRoof?'照片参照 · 尺寸推定':sculpt?'照片参照 · 参数化解释':interpret?'整体形制有据 · 单件尺寸推定':'测绘形制/尺度参照 · 局部接口推定',partType:sculpt?'造像及承座的数字观察分件':continuous?'连续构造的数字观察分区':'历史构件类型 · 参数化实例',support,direction:dir,row,column,anchor:[],layoutVersion:version},lift};
}
function create(parts,P){const T=root.THREE,byId=new Map(),modules=new Map(),deltas=new Map(),internal=new Map(),lifts=new Map(P.layers.map(l=>[l.id,l.lift]));
 for(const p of parts){if(byId.has(p.id))throw new Error('Duplicate part ID '+p.id);const {meta,lift}=classify(p);byId.set(p.id,meta);const mod=modules.get(meta.moduleKey)||{key:meta.moduleKey,label:meta.module,system:meta.system,count:0};mod.count++;modules.set(meta.moduleKey,mod);const loc=internal.get(mod.key)||{sum:new T.Vector3(),list:[]};
  const center=p.geometry.boundingBox?.getCenter(new T.Vector3())||new T.Vector3();center.multiply(p.scale).applyQuaternion(p.quaternion).add(p.home);loc.sum.add(center);loc.list.push({p,meta,lift,center});internal.set(mod.key,loc);}
 for(const loc of internal.values()){
  const anchor=loc.sum.divideScalar(loc.list.length),coords=new Map();
  for(const {p,meta,lift,center} of loc.list){meta.anchor=anchor.toArray();const id=p.layer,d=meta.direction,n=p.name,x=center.x,y=center.y,z=center.z;
   const vx=(d.includes('东')?1:d.includes('西')?-1:0),vz=(d.includes('南')?1:d.includes('北')?-1:0);
   const rel=center.clone().sub(anchor),layer=new T.Vector3(0,(lifts.get(id)||0)+lift,0),spread=new T.Vector3();
   if(id==='roof'||id==='rafters'){
    // A single radial affine expansion keeps opposing hip edges outside one
    // another. Both along-course and across-ridge pitch grow; a 130 mm lap
    // cannot survive the final 2.25x drainage pitch. Specific edge pieces get
    // an additional outward clear zone and ridge pieces a separate height.
    spread.set(1.25*x,.42*rel.y,1.25*z);
    if(/灰背/.test(n))spread.set(1.25*x,-.35+.42*rel.y,1.25*z);
    else if(/板瓦|筒瓦/.test(n)&&!n.includes('脊'))spread.y+=n.includes('筒瓦')?.54:.05;
    else if(/脊|鸱尾/.test(n)){spread.y+=/鸱尾/.test(n)?2.06:1.22;}
    else if(/瓦当|滴水/.test(n)){spread.x+=vx*.42;spread.z+=vz*.42;spread.y+=/瓦当/.test(n)?.64:.14;}
    else if(/望板/.test(n)){spread.y+=.42;}
    // Upper roof, eave ends and pan/cover courses each receive distinct lifts.
   }else if(id==='interior'){
    // Maintain each figure's location relative to its chosen support while
    // revealing separately selectable head, arm, garment and base regions.
    spread.copy(rel).multiplyScalar(.79);spread.x+=anchor.x*.32;spread.z+=anchor.z*.34;spread.y+=lift*1.25;
    if(meta.course==='头面与冠发')spread.z+=.20;if(meta.course==='表面浮塑')spread.z+=.36;
    if(/背光/.test(p.assembly))spread.z-=.75;
   }else{
    const k=id==='brackets'?1.4:id==='walls'?.63:id==='base'?.30:.66;spread.copy(rel).multiplyScalar(k);spread.y+=lift*1.10;
    if(id==='walls'){layer.x+=vx*1.9;layer.z+=vz*1.9;spread.x+=vx*.74;spread.z+=vz*.74;}
    if(id==='brackets'||id==='columns'||id==='frame'){spread.x+=anchor.x*.16;spread.z+=anchor.z*.16;}
   }
   // Exact same-centre ornaments, end shoes or nested sleeve regions would
   // otherwise move together. Separate them in a deterministic axial fan.
   const key=[x,y,z].map(v=>Math.round(v*250)).join('/');const count=coords.get(key)||0;coords.set(key,count+1);
   if(count){spread.y+=.17*count;spread.x+=Math.cos(count*2.39996)*.12*count;spread.z+=Math.sin(count*2.39996)*.12*count;}
   deltas.set(p.id,{layer,spread});
  }
 }
 const get=(p,t,k)=>{const v=deltas.get(typeof p==='string'?p:p?.id)?.[k];return v?v.clone().multiplyScalar(clamp(t)):new T.Vector3();};
 // Resolve local support identity where the assembly explicitly determines it.
 // Empty supportPart means the textual bearing type is documented but no
 // one-to-one partner has been verified; never guess a hidden mortise/tenon.
 const surfaces={},panIndex=new Map(),referenceByName=new Map(parts.map(p=>[p.name,p.id]));
 for(const p of parts){const m=byId.get(p.id);m.supportPart='';const g=p.geometry.userData.roofPart;
  if(g?.zone)(surfaces[m.direction]||(surfaces[m.direction]=[])).push({zone:g.zone,id:p.id});
  if(m.kind==='板瓦')panIndex.set([m.direction,m.column,m.row].join('/'),p.id);
 }
 for(const p of parts){const m=byId.get(p.id),x=p.home.x,z=p.home.z;
  if(m.kind==='板瓦'){
   const D=P.roofHalfDepth,W=P.roofHalfWidth,G=P.gableX,S=P.shoulderZ,side=['东','西'].includes(m.direction);
   const R=root.NANCHAN_ROOF;
   const hZ=R.hipZ(x),xLim=R.xLimit(z);
   const uv=R.roofUV(x,z,side),u=clamp(uv[0]),v=clamp(uv[1]);
   m.supportBasis='按坡面坐标推导；压茬边瓦投影至边界，非逐件接触实测';
   const block=(surfaces[m.direction]||[]).find(({zone:a})=>u*a.nu>=a.u0-1e-8&&u*a.nu<=a.u1+1e-8&&v*a.nv>=a.v0-1e-8&&v*a.nv<=a.v1+1e-8);
   if(block)m.supportPart=block.id;
  }else if(m.kind==='筒瓦'){m.supportPart=[m.column,String(+m.column+1)].map(c=>panIndex.get([m.direction,c,m.row].join('/'))).filter(Boolean).join(', ');}
  else if(m.kind==='柱身'){m.supportPart=referenceByName.get(p.name.replace(/圆柱身|方柱身/,'八角柱础'))||'';}
  else if(p.layer==='interior'&&/站姿衣袍|盘坐袈裟/.test(p.name)){
    const seat=/中央主尊/.test(p.assembly)?'中央莲台 · 束腰莲座':/骑狮文殊/.test(p.assembly)?'文殊骑狮莲台 · 束腰莲座':/骑象普贤/.test(p.assembly)?'普贤骑象莲台 · 束腰莲座':p.assembly==='西侧胁侍菩萨'?'西侧胁侍莲座 · 束腰莲座':p.assembly==='东侧胁侍菩萨'?'东侧胁侍莲座 · 束腰莲座':'佛坛 · 压面';m.supportPart=referenceByName.get(seat)||'';}
 }
 const partIds=parts.filter(p=>{const m=byId.get(p.id);if(!['roof','rafters'].includes(p.layer)||m.direction!=='南'||!['板瓦','筒瓦','灰背坡面','望板','椽'].includes(m.kind))return false;const zone=p.geometry.userData.roofPart?.zone;if(zone)return zone.u0===12&&zone.u1===20&&zone.v1<=12;return Math.abs(p.home.x)<1.01&&p.home.z>0&&p.home.z<=P.shoulderZ;}).map(p=>p.id);
 const samples={southSlope:{key:'southSlope',label:'南坡明间屋面样段',partIds,bounds:[-1,0,1,P.shoulderZ],description:'南坡中央、正脊至第一道中槫。选择保留完整实体：边缘瓦件仍保留原始搭接与出界长度。'}};
 if(root.NanchanJoints)root.NanchanJoints.attach(byId);
 return {byId,modules,samples,layerOffset:(p,t)=>get(p,t,'layer'),spreadOffset:(p,t)=>get(p,t,'spread'),version};
}
root.NanchanDisassembly={create,version};
})(window);
