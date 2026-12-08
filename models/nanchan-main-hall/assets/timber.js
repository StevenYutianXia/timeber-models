/*
 * 南禅寺大殿 / named architectural timber kit. Metres; Y up; south = +Z.
 * Structural contract: twelve perimeter columns; no internal columns and no
 * inter-column bracket sets. Main transverse four-rafter beams sit at X=±2.475.
 * The model uses the published 2022 ideal modular reconstruction; shafts are
 * ideal modular dimensions, with the three extant square west-wall shafts.
 * Column foot/head, eave purlin and roof purlin datums come from contract.js.
 * Contact chain: platform→stone base→column→slotted ludou→cross-lapped gong;
 * dou/gong→four-rafter beam→camelback→flat beam→large fork struts→ridge purlin.
 * Slots are actual cut surfaces. Gong, camelback, beam-end and base profiles
 * are closed solids. Mortise embedment of beam tenons is intentional; hidden
 * historic joint dimensions are interpretive, not measured archaeological data.
 */
(function(){
'use strict';
window.buildTimber = function(api,P){
  const PI=Math.PI, T=THREE, cache=new Map(), before=api.parts.length;
  const fact='据2022年数字测绘研究理想复原与材分分析', infer='结构解释性建模；细部截面、榫卯尺寸为参数推定';
  const sx=P.width/2, sz=P.depth/2, foot=P.columnBase, head=P.columnTop;
  const columnR=.198, mat='redwood';
  const assemblies=[];
  function cg(key,maker){if(!cache.has(key)){const g=maker();g.computeBoundingBox();g.computeBoundingSphere();g.userData.key='timber:'+key;cache.set(key,g);}return cache.get(key);}
  function add(g,m,p,layer,name,assembly,description,extra={}){
    return api.add(g,m,p,{layer,name,assembly,description,evidence:infer,...extra});
  }
  function box(w,h,d,p,layer,name,assembly,m=mat,description='独立木构件；边缘有微小倒棱。',extra={}){
    return add(api.box(w,h,d,.006),m,p,layer,name,assembly,description,extra);
  }
  function faceGeometry(polygons){
    const positions=[],normals=[],uvs=[];
    polygons.forEach(poly=>{
      const vs=poly.v.map(v=>new T.Vector3(...v));
      let n=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])).normalize();
      if(poly.n && n.dot(new T.Vector3(...poly.n))<0){vs.reverse();n=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])).normalize();}
      for(let i=1;i<vs.length-1;i++)for(const v of [vs[0],vs[i],vs[i+1]]){
        positions.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);uvs.push(v.x+v.z,v.y);
      }
    });
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));return g;
  }
  // Ring loft with explicit solid end caps; no duplicated polar triangles.
  function turned(rings,segments=32,phase=0,lobes=0){return cg('loft'+JSON.stringify([rings,segments,phase,lobes]),()=>{
    const faces=[],pts=rings.map(([r,y])=>Array.from({length:segments},(_,j)=>{const a=2*PI*j/segments+phase;const rr=r*(1+lobes*Math.cos(a*8));return [rr*Math.cos(a),y,rr*Math.sin(a)];}));
    for(let k=0;k<rings.length-1;k++)for(let j=0;j<segments;j++){
      const q=(j+1)%segments,a=(j+.5)*2*PI/segments+phase;
      faces.push({v:[pts[k][j],pts[k][q],pts[k+1][q],pts[k+1][j]],n:[Math.cos(a),0,Math.sin(a)]});
    }
    for(let j=0;j<segments;j++){
      const q=(j+1)%segments;
      faces.push({v:[[0,rings[0][1],0],pts[0][j],pts[0][q]],n:[0,-1,0]});
      faces.push({v:[[0,rings.at(-1)[1],0],pts.at(-1)[q],pts.at(-1)[j]],n:[0,1,0]});
    }
    return faceGeometry(faces);
  });}
  // A carved dou is one solid: tapered body, open cross/single slot and ears.
  // Topography is emitted as a watertight union, never as intersecting blocks.
  function dou(w,d,h,slot=.183,cross=true){return cg('dou'+[w,d,h,slot,cross],()=>{
    const xx=[-w/2,-slot/2,slot/2,w/2],zz=[-d/2,-slot/2,slot/2,d/2];
    const low=h*(h>.25?(.1815/.297):(.1155/.1815))-h/2,mid=h*.27-h/2,y0=-h/2,high=h/2,faces=[];
    const ht=(i,j)=>(j===1 || (cross&&i===1))?low:high;
    const q=(v,n)=>faces.push({v,n});
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      const a=xx[i],b=xx[i+1],c=zz[j],d0=zz[j+1],top=ht(i,j);
      q([[a,top,c],[b,top,c],[b,top,d0],[a,top,d0]],[0,1,0]);
      q([[a*.7,y0,c*.7],[b*.7,y0,c*.7],[b*.7,y0,d0*.7],[a*.7,y0,d0*.7]],[0,-1,0]);
      if(i<2 && top!==ht(i+1,j))q([[b,Math.min(top,ht(i+1,j)),c],[b,Math.min(top,ht(i+1,j)),d0],[b,Math.max(top,ht(i+1,j)),d0],[b,Math.max(top,ht(i+1,j)),c]],[top>ht(i+1,j)?1:-1,0,0]);
      if(j<2 && top!==ht(i,j+1))q([[a,Math.min(top,ht(i,j+1)),d0],[b,Math.min(top,ht(i,j+1)),d0],[b,Math.max(top,ht(i,j+1)),d0],[a,Math.max(top,ht(i,j+1)),d0]],[0,0,top>ht(i,j+1)?1:-1]);
      const segments=[[y0,mid,.7,1],[mid,low,1,1],...(top>low?[[low,high,1,1]]:[])];
      for(const [lo,hi,s0,s1] of segments){
        if(i===0)q([[a*s0,lo,c*s0],[a*s0,lo,d0*s0],[a*s1,hi,d0*s1],[a*s1,hi,c*s1]],[-1,0,0]);
        if(i===2)q([[b*s0,lo,c*s0],[b*s0,lo,d0*s0],[b*s1,hi,d0*s1],[b*s1,hi,c*s1]],[1,0,0]);
        if(j===0)q([[a*s0,lo,c*s0],[b*s0,lo,c*s0],[b*s1,hi,c*s1],[a*s1,hi,c*s1]],[0,0,-1]);
        if(j===2)q([[a*s0,lo,d0*s0],[b*s0,lo,d0*s0],[b*s1,hi,d0*s1],[a*s1,hi,d0*s1]],[0,0,1]);
      }
    }
    return faceGeometry(faces);
  });}
  // Curved underside, a level bearing top, and an actual lap rebate at centre.
  function gong(L,H,D,notch='none',notchX=0,topSlots=[]){
    const top=H/2,bot=-H/2,half=.094,depth=Math.min(H*.5,.124);
    const pts=[[-L/2,top]];
    const slots=topSlots.slice();if(notch==='top')slots.push({x:notchX,w:half*2,d:depth});
    slots.sort((a,b)=>a.x-b.x).forEach(s=>pts.push([s.x-s.w/2,top],[s.x-s.w/2,top-s.d],[s.x+s.w/2,top-s.d],[s.x+s.w/2,top]));
    pts.push([L/2,top],[L/2,H*.1],[L*.493,-H*.05],[L*.479,-H*.20],[L*.453,-H*.33],[L*.414,-H*.43],[L*.355,bot]);
    if(notch==='bottom')pts.push([notchX+half,bot],[notchX+half,bot+depth],[notchX-half,bot+depth],[notchX-half,bot]);
    pts.push([-L*.355,bot],[-L*.414,-H*.43],[-L*.453,-H*.33],[-L*.479,-H*.2],[-L*.493,-H*.05],[-L/2,H*.1]);
    return api.profile(pts,D,.003);
  }
  function tenonBeam(L,H,D,t=.13){
    const a=L/2,b=a-t,n=H*.24;
    return api.profile([[-a,-n],[-b,-n],[-b,-H/2],[b,-H/2],[b,-n],[a,-n],[a,n],[b,n],[b,H/2],[-b,H/2],[-b,n],[-a,n]],D,.004);
  }
  // A ring beam owns an exact end plane. At corners the plane is a 45-degree
  // mitre shared with the perpendicular member; intermediate segments butt on
  // their bearing axis. These are joint interfaces, not overlapping solid
  // tongues. The 3 mm edge bevel remains inside each member's ownership.
  function ringBeam(L,H,D,startSlope=0,endSlope=0){return cg('ringBeam'+[L,H,D,startSlope,endSlope],()=>{
    const p=[[-L/2-startSlope*D/2,-D/2],[L/2-endSlope*D/2,-D/2],[L/2+endSlope*D/2,D/2],[-L/2+startSlope*D/2,D/2]],b=.003;
    const inside=p.map((v,i)=>{
      const a=p[(i+3)%4],c=p[(i+1)%4],u=[v[0]-a[0],v[1]-a[1]],w=[c[0]-v[0],c[1]-v[1]],ul=Math.hypot(...u),wl=Math.hypot(...w);
      const aa=[v[0]-u[1]*b/ul,v[1]+u[0]*b/ul],bb=[v[0]-w[1]*b/wl,v[1]+w[0]*b/wl],cross=u[0]*w[1]-u[1]*w[0],t=((bb[0]-aa[0])*w[1]-(bb[1]-aa[1])*w[0])/cross;
      return [aa[0]+u[0]*t,aa[1]+u[1]*t];
    });
    const rings=[[-H/2,inside],[-H/2+b,p],[H/2-b,p],[H/2,inside]].map(([y,ps])=>ps.map(v=>[v[0],y,v[1]])),faces=[];
    for(let k=0;k<3;k++)for(let j=0;j<4;j++){const n=(j+1)%4,dx=p[n][0]-p[j][0],dz=p[n][1]-p[j][1];faces.push({v:[rings[k][j],rings[k][n],rings[k+1][n],rings[k+1][j]],n:[dz,0,-dx]});}
    faces.push({v:rings[0],n:[0,-1,0]},{v:rings[3],n:[0,1,0]});return faceGeometry(faces);
  });}
  function miterPurlin(L,r,startSlope=0,endSlope=0){return cg('miterPurlin'+[L,r,startSlope,endSlope],()=>{
    const rings=[[-L/2,startSlope],[L/2,endSlope]].map(([x,s])=>Array.from({length:32},(_,j)=>{const a=2*PI*j/32,y=r*Math.cos(a),z=r*Math.sin(a);return[x+s*z,y,z];})),faces=[];
    for(let j=0;j<32;j++){const k=(j+1)%32,a=(j+.5)*2*PI/32;faces.push({v:[rings[0][j],rings[1][j],rings[1][k],rings[0][k]],n:[0,Math.cos(a),Math.sin(a)]});}
    faces.push({v:rings[0],n:[-1,0,startSlope]},{v:rings[1],n:[1,0,-endSlope]});return faceGeometry(faces);
  });}
  const perimeter=[];
  P.xs.forEach((x,i)=>[-1,1].forEach(s=>perimeter.push({x,z:s*sz,label:(s===1?'南':'北')+'檐第'+(i+1)+'柱',dir:s===1?0:PI,corner:i===0||i===3})));
  [-1,1].forEach(s=>P.zs.slice(1,3).forEach((z,i)=>perimeter.push({x:s*sx,z,label:(s===1?'东':'西')+'山第'+(i+1)+'柱',dir:s===1?PI/2:-PI/2,corner:false})));
  function world(c,t,y,o){const sn=Math.sin(c.dir),cs=Math.cos(c.dir);return [c.x+t*cs+o*sn,y,c.z-t*sn+o*cs];}
  function radialRotation(c){return [0,c.dir-PI/2,0];}

  // PLATFORM: individual paving and facing stones remain removable.
  const baseA='台明与踏道',pw=P.width+2.45,pd=P.depth+2.25;
  box(pw-.35,P.floorY-.16,pd-.35,[0,(P.floorY-.16)/2,0],'base','台明夯土芯',baseA,'stoneDark','台明承重芯；外侧砖石贴面、压面石与铺地各自独立。');
  const nx=22,nz=19,tw=(pw-.48)/nx,td=(pd-.48)/nz;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)box(tw-.009,.10,td-.009,[-(pw-.48)/2+tw*(i+.5),P.floorY-.05,-(pd-.48)/2+td*(j+.5)],'base',`铺地砖 ${i+1}－${j+1}`,'台明铺地',((i*7+j*3)%11===0?'stoneDark':'stone'),'台明面层的独立铺地砖；细缝与边缘倒棱可在近景检查。');
  // Perimeter facing stones; south centre reserves the stair opening.
  for(const s of [-1,1]){
    const n=18,w=pw/n;
    for(let i=0;i<n;i++){
      const x=-pw/2+(i+.5)*w;if(s===1&&Math.abs(x)<1.40)continue;
      for(let k=0;k<3;k++)box(w-.012,(P.floorY-.18)/3-.009,.23,[x,(k+.5)*(P.floorY-.18)/3,s*(pd/2-.13)],'base',`${s===1?'南':'北'}台明面石 ${k+1}－${i+1}`,baseA,'stone');
      box(w-.008,.12,.38,[x,P.floorY-.10,s*(pd/2-.14)],'base',`${s===1?'南':'北'}台明压面 ${i+1}`,baseA,'stone');
    }
  }
  for(const s of [-1,1]){
    const n=15,w=(pd-.50)/n;
    for(let i=0;i<n;i++){
      for(let k=0;k<3;k++)box(.23,(P.floorY-.18)/3-.009,w-.012,[s*(pw/2-.13),(k+.5)*(P.floorY-.18)/3,-(pd-.50)/2+(i+.5)*w],'base',`${s===1?'东':'西'}台明面石 ${k+1}－${i+1}`,baseA,'stone');
      box(.38,.12,w-.008,[s*(pw/2-.14),P.floorY-.10,-(pd-.50)/2+(i+.5)*w],'base',`${s===1?'东':'西'}台明压面 ${i+1}`,baseA,'stone');
    }
  }
  for(let i=0;i<6;i++){
    const h=P.floorY/6,z=pd/2+.20+(5-i)*.30;
    box(2.70,h*(i+1),.32,[0,h*(i+1)/2,z],'base',`前阶第${i+1}踏步`,baseA,'stone','前檐中央六级石踏道；高差按台明标高分配。');
  }
  for(const s of [-1,1])add(api.profile([[-1.03,0],[1.03,0],[1.03,P.floorY],[-1.03,.10]],.22,.009),'stone',[s*1.49,0,pd/2+.87],'base',`${s===1?'东':'西'}阶旁垂带石`,baseA,'踏道两侧连续斜面垂带石。',{rotation:[0,PI/2,0]});

  // COLUMNS, bases and the continuous perimeter tie beams.
  const ch=head-foot;
  const shaftRings=[[.198,-ch/2],[.198,-ch/2+.12],[.198,-ch/2+ch*.23],[.196,-ch/2+ch*.47],[.190,-ch/2+ch*.70],[.184,-ch/2+ch*.88],[.182,ch/2]];
  const shaft=turned(shaftRings,36,PI/36);
  const squareShaft=turned([[columnR*Math.SQRT2,-ch/2],[columnR*Math.SQRT2,ch/2]],4,PI/4);
  const isSquare=c=>c.x===-sx&&c.z!==sz;
  perimeter.forEach((c,i)=>{
    const a=c.label+' · 柱与铺作';assemblies.push(a);c.assembly=a;
    const bh=foot-P.floorY;
    add(turned([[.29,-bh/2],[.30,-bh/2+.016],[.30,bh*.12],[.265,bh/2]],8,PI/8),'stone',[c.x,P.floorY+bh/2,c.z],'base',c.label+'八角柱础',a,'柱础简化为八角收分石座；具体覆盆与瓣式细节无实测依据，未增加装饰。');
    add(isSquare(c)?squareShaft:shaft,mat,[c.x,(head+foot)/2,c.z],'columns',c.label+(isSquare(c)?'方柱身':'圆柱身'),a,isSquare(c)?'现状西北角及西山中间两柱采用方截面。截面边长暂取0.396米以接续柱头模数；方柱逐根实测尺寸未知。':'圆柱最大直径0.396米，柱高3.900米，上段渐收至0.364米；卷杀轮廓为解释性建模。全殿十二根周边柱，无内柱。',{evidence:fact});
    // Endgrain plug represents the detachable top tenon, buried in the ludou.
    add(api.cylinder(.075,.075,.16,16),'timberLight',[c.x,head+.06,c.z],'columns',c.label+'柱顶榫',a,'柱顶竖榫嵌入栌斗底座；隐蔽榫尺寸为解释性推定。');
  });
  function perimeterBeams(zdir){
    const arr=zdir?P.zs:P.xs,fixed=zdir?sx:sz;
    [-1,1].forEach(s=>{for(let i=0;i<arr.length-1;i++){
      const L=arr[i+1]-arr[i],mid=(arr[i+1]+arr[i])/2,p=zdir?[s*fixed,head-.18,mid]:[mid,head-.18,s*fixed];
      // Stop each tongue 110 mm before the column centre. It still enters the
      // approx. 190 mm-radius column, but neither meets the opposite tongue nor
      // overlaps a perpendicular corner tongue within the same core.
      add(tenonBeam(L-.22,.32,.18,.09),mat,p,'columns',`${zdir?(s===1?'东':'西'):(s===1?'南':'北')}阑额第${i+1}段`,'柱网阑额','阑额以收窄榫头进入柱头，榫端停在柱心前110毫米；两向榫头在柱内错让，避免贯穿重叠。隐蔽榫尺寸为解释性推定。',{rotation:[0,zdir?PI/2:0,0],evidence:fact});
      // Two layers of column-head ties begin beyond the gong shoulders, leaving
      // the carved gong itself as the bracket bearing segment at each column.
      // The separate tie's narrow end tongue enters the common-body gong by
      // 18–20 mm. Its 157 mm thickness gives a readable 4 mm shoulder on either
      // face of the 165 mm gong. This is an explicit interpretive tongue-and-
      // shoulder joint, rather than two coextensive 165 mm solids whose side
      // faces z-fight. Only the reduced tongue penetrates the receiving body.
      for(const [k,h0,gh] of [[1,.528,.2475],[2,.8745,.2475]]){
        const trim=k===1?.942:.578,len=L-2*trim;
        if(len>.05)add(tenonBeam(len+.04,gh,.157,.04),mat,zdir?[s*fixed,head+h0+gh/2,mid]:[mid,head+h0+gh/2,s*fixed],'brackets',`${zdir?(s===1?'东':'西'):(s===1?'南':'北')}柱头枋第${k}道·${i+1}`,'柱头枋圈层','柱头枋与隐刻栱共身段分别可拆：枋身两侧各收4毫米，收窄榫舌入栱端约18至20毫米。该可读肩口与隐蔽榫接为解释性细部，避免共身段重复实体。',{rotation:[0,zdir?PI/2:0,0]});
      }
    }});
  }
  perimeterBeams(false);perimeterBeams(true);

  // BRACKETS: 12 sets only. Five-puzuo, two projecting tiers, open-heart.
  const ludou=dou(.4785,.429,.297,.185,true),sandou=dou(.28,.255,.1815,.171,false),jiaohudou=dou(.28,.255,.1815,.171,true);
  function putDou(c,t,y,o,name,options={}){
    add(options.large?ludou:(options.cross?jiaohudou:sandou),mat,world(c,t,head+y+(options.large?.297:.1815)/2,o),'brackets',c.label+' · '+name,c.assembly,'斗身有收分，斗耳与斗口为同一闭合实体；斗口真实开槽，可拆下观察。',{rotation:[0,c.dir+(options.turn||0),0],evidence:fact});
  }
  function putGong(c,L,H,D,y,o,name,opt={}){
    add(gong(L,H,D,opt.notch||'none',opt.notchX||0,opt.topSlots||[]),opt.material||mat,world(c,opt.t||0,head+y+H/2,o),'brackets',c.label+' · '+name,c.assembly,'栱身由弧曲收杀剖面拉伸；承托端、斗口与十字交搭构件分开保留。',{rotation:opt.radial?radialRotation(c):[0,c.dir,0],evidence:fact});
  }
  perimeter.forEach(c=>{
    putDou(c,0,0,0,'栌斗',{large:true});
    putGong(c,1.155,.2475,.165,.1815,0,'泥道栱',{notch:'top'});
    putGong(c,1.287,.3465,.1815,.1815,0,'第一跳华栱',{radial:true,notch:'bottom',topSlots:[{x:-.4455,w:.205,d:.1155},{x:.4455,w:.205,d:.1155}]});
    [-.438,0,.438].forEach((t,j)=>putDou(c,t,.4125,0,'泥道栱上散斗'+(j+1),{cross:t===0}));
    [-.4455,.4455].forEach((o,j)=>putDou(c,0,.4125,o,'第一跳交互斗'+(j+1),{turn:PI/2}));
    putGong(c,1.881,.2475,c.corner?.1815:.165,.528,0,c.corner?'转角共身隐刻重栱':'隐刻重栱',{notch:'top'});
    putGong(c,1.815,.3465,.1815,.528,0,'第二跳华栱',{radial:true,notch:'bottom',topSlots:[{x:.7755,w:.205,d:.1155},...(Math.abs(c.x)===sx&&!c.corner?[{x:-.7755,w:.205,d:.1155}]:[])]});
    [-.800,0,.800].forEach((t,j)=>{
      const sideBearing=c.corner&&Math.sign(t)===Math.sign(c.x)*Math.sign(Math.cos(c.dir));
      putDou(c,sideBearing?Math.sign(t)*.7755:t,.759,0,sideBearing?'转角共身栱上山面交互斗':'隐刻重栱上散斗'+(j+1),{cross:t===0||sideBearing});
    });
    putDou(c,0,.759,.7755,'第二跳交互斗',{turn:PI/2});
    // No横栱 at first projected jump: the open gap is the defining 偷心.
    if(!c.corner)putGong(c,1.155,.2475,.165,.8745,0,'柱心承枋栱',{notch:'top'});
    putGong(c,1.155,.2475,.165,.8745,.7755,c.corner?'转角鸳鸯交手令栱（正面）':'外转令栱',{notch:'top'});
    [-.438,0,.438].forEach((t,j)=>putDou(c,t,1.122,.7755,'令栱上散斗'+(j+1)));
    const tip=1.255,inward=-.69,H=.2475;
    const shua=api.profile([[inward,-H/2],[-.0885,-H/2],[-.0885,0],[.0885,0],[.0885,-H/2],[.687,-H/2],[.687,0],[.864,0],[.864,-H/2],[tip,-H/2],[tip-.30,H/2],[inward,H/2]],.165,.003);
    if(!c.corner)add(shua,mat,world(c,0,head+.8745+H/2,0),'brackets',c.label+' · 耍头',c.assembly,'第二跳上出耍头，斜收外端；尾部与里转构件联系，端形按测绘图作解释性剖面。',{rotation:radialRotation(c),evidence:fact});
    // The pillow fits the seat of the single-channel dou; top equals the
    // eave purlin underside: 1.5675 - 0.264 = 1.3035 above column head.
    box(1.10,.066,.158,world(c,0,head+1.2705,.7755),'brackets',c.label+'橑檐槫垫木',c.assembly,mat,'令栱顶承檐槫垫木，与檐槫下皮共用1.3035米标高。',{rotation:[0,c.dir,0]});
    // A single internal jump takes the transverse four-rafter beam; mountain
    // side brackets carry their 丁栿 on two inner projecting tiers.
    if(Math.abs(c.x)===sx && !c.corner)putDou(c,0,.759,-.7755,'山面第二里转承丁栿斗',{turn:PI/2});
    // Small hump + dish board supports the ox-back beam above the column axis.
    const oxBottom=P.roofY(sz)-P.roofOffset-.30, humpH=oxBottom-head-.1155-.055-1.122;
    const hump=api.profile([[-.32,-humpH/2],[.32,-humpH/2],[.28,-humpH*.14],[.19,humpH*.035],[.13,humpH*.37],[.08,humpH/2],[-.08,humpH/2],[-.13,humpH*.37],[-.19,humpH*.035],[-.28,-humpH*.14]],.165,.003);
    add(hump,mat,world(c,0,head+1.122+humpH/2,0),'brackets',c.label+' · 柱头小驼峰',c.assembly,'柱轴上小驼峰承皿板、散斗与牛脊枋，外转令栱另承橑檐槫。',{rotation:[0,c.dir,0],evidence:fact});
    box(.33,.055,.23,world(c,0,head+1.122+humpH+.0275,0),'brackets',c.label+' · 皿板',c.assembly,mat,'驼峰顶木皿板。',{rotation:[0,c.dir,0]});
    putDou(c,0,oxBottom-head-.1155,0,'牛脊枋下散斗');
    if(c.corner){
      // Corner receives a perpendicular ling-gong and one diagonal tail.
      // The tangential heavy gong is shared with the mountain-side projection:
      // do not overlay a second complete huagong on the same solid body.
      // The diagonal tail replaces (not overlays) the ordinary shuatou and
      // central upper gong. No duplicate diagonal sandou are added at the
      // existing outer ling-gong's bearing seats.
      const handed=c.x>0?1:-1,cornerDir=Math.atan2(Math.sign(c.x),Math.sign(c.z));
      const cc={...c,dir:cornerDir};
      add(api.profile([[-.34,-.12375],[1.36,-.12375],[1.08,.12375],[-.34,.12375]],.165,.003),mat,world(cc,0,head+.99825,0),'brackets',c.label+' · 斜耍头',c.assembly,'转角铺作只出一根斜耍头，承柱心小驼峰；替代正身耍头，不与另一根同位叠置。',{rotation:radialRotation(cc),evidence:fact});
      const side={...c,dir:handed*PI/2};
      putGong(side,1.155,.2475,.165,.8745,.7755,'转角鸳鸯交手令栱（山面）',{notch:'top'});
      [-.438,.438].forEach((t,j)=>putDou(side,t,1.122,.7755,'转角山面令栱散斗'+(j+1)));
      box(1.10,.066,.158,world(side,0,head+1.2705,.7755),'brackets',c.label+'山面檐槫垫木',c.assembly,mat,'转角山面槫垫木。',{rotation:[0,side.dir,0]});
    }
  });

  // ENCLOSURE: source-backed front door + straight-mullion windows. The sides
  // and back are separate wall panels so the complete perimeter can be peeled.
  // Enclosure tops meet the actual beveled lower surface of the 320 mm lan'e.
  // profile() expands its XY silhouette by 4 mm, hence the -0.344 datum.
  const wallBottom=P.floorY,wallTop=head-.344;
  // Scribe the two ends of a wall panel against the same 36-sided, tapered
  // column used above. This is a closed wall solid with curved end surfaces,
  // not an enlarged box passing through the columns. A 0.6 mm lime-plaster
  // bedding allowance is the only intentional penetration. Both shallow and
  // deep face stations and every shaft taper station are retained as topology.
  function scribedWall(span,y0,y1,offset,miters=[false,false],inside=1,squares=[false,false]){return cg('scribedWall'+[span,y0,y1,offset,...miters,inside,...squares],()=>{
    const radiusAt=y=>{
      const yy=y-(head+foot)/2;
      for(let i=1;i<shaftRings.length;i++)if(yy<=shaftRings[i][1]){
        const a=shaftRings[i-1],b=shaftRings[i],t=Math.max(0,(yy-a[1])/(b[1]-a[1]));return a[0]+(b[0]-a[0])*t;
      }
      return shaftRings.at(-1)[0];
    };
    const extent=(r,z)=>{
      const hits=[];
      for(let j=0;j<36;j++){
        const a=PI/36+2*PI*j/36,b=PI/36+2*PI*(j+1)/36;
        const za=r*Math.sin(a),zb=r*Math.sin(b);
        if(z>=Math.min(za,zb)-1e-10&&z<=Math.max(za,zb)+1e-10&&Math.abs(zb-za)>1e-10){const t=(z-za)/(zb-za);hits.push(r*Math.cos(a)+(r*Math.cos(b)-r*Math.cos(a))*t);}
      }
      return Math.max(0,...hits);
    };
    const ys=[y0,...shaftRings.map(v=>v[1]+(head+foot)/2).filter(y=>y>y0&&y<y1),y1];
    // 64 depth stations keep the scribe within 0.6 mm even where a facet's
    // transverse boundary changes between successive taper rings.
    const zs=Array.from({length:65},(_,i)=>-.16+.32*i/64),verts=[];
    for(const y of ys){const r=radiusAt(y);verts.push(zs.map(z=>{const e=extent(r,z+offset)-.0006,m=inside*(z+offset),left=squares[0]?columnR-.0006:e,right=squares[1]?columnR-.0006:e;return[[-span/2+(miters[0]?Math.max(left,m):left),y-(y0+y1)/2,z],[span/2-(miters[1]?Math.max(right,m):right),y-(y0+y1)/2,z]];}));}
    const faces=[],q=(v,n)=>faces.push({v,n});
    for(let i=0;i<ys.length-1;i++)for(let j=0;j<zs.length-1;j++){
      q([verts[i][j][0],verts[i+1][j][0],verts[i+1][j+1][0],verts[i][j+1][0]],[-1,0,0]);
      q([verts[i][j][1],verts[i][j+1][1],verts[i+1][j+1][1],verts[i+1][j][1]],[1,0,0]);
    }
    for(let i=0;i<ys.length-1;i++)for(const j of [0,zs.length-1])q([verts[i][j][0],verts[i][j][1],verts[i+1][j][1],verts[i+1][j][0]],[0,0,j===0?-1:1]);
    for(let j=0;j<zs.length-1;j++)for(const i of [0,ys.length-1])q([verts[i][j][0],verts[i][j+1][0],verts[i][j+1][1],verts[i][j][1]],[0,i===0?-1:1,0]);
    return faceGeometry(faces);
  });}
  function brickSkirt(a,b,fixed,side,label,height=1.20){
    const len=b-a,n=Math.ceil(len/.48),bw=len/n,rows=Math.max(2,Math.round(height/.17)),bh=height/rows;
    for(let r=0;r<rows;r++)for(let k=0;k<n;k++){
      const p=(a+(k+.5)*bw),xyz=side?[fixed,wallBottom+(r+.5)*bh,p]:[p,wallBottom+(r+.5)*bh,fixed];
      box(side?.34:bw-.006,bh-.007,side?bw-.006:.34,xyz,'walls',label+`砌砖 ${r+1}－${k+1}`,label,'stoneDark','围护基脚的独立灰砖；砌缝与砖角可见，结构木柱不被砖面替代。');
    }
  }
  // Side and back infill: each bay owns its wall, so no concealed duplicates.
  for(const sign of [-1,1])for(let i=0;i<3;i++){
    const a=P.zs[i]+.215,b=P.zs[i+1]-.215,h=.77,label=(sign===1?'东':'西')+'山墙第'+(i+1)+'间';
    brickSkirt(a,b,sign*(sx-.025),true,label,h);
    add(scribedWall(P.zs[i+1]-P.zs[i],wallBottom+h,wallTop,-sign*.025,[false,i===0],-sign,sign<0?[i!==2,true]:[false,false]),'plaster',[sign*(sx-.025),(wallTop+wallBottom+h)/2,(a+b)/2],'walls',label+'抹灰墙心',label,'山面非承重围护墙；两端分别贴合现状方柱或圆柱卷杀，墙顶收至阑额下皮。灰缝嵌合量0.6毫米，后角与后墙斜接，可整块移开。',{rotation:[0,PI/2,0]});
    box(.37,.095,b-a,[sign*(sx-.025),wallBottom+h+.0475,(a+b)/2],'walls',label+'木槛',label,mat);
  }
  for(let i=0;i<3;i++){
    const a=P.xs[i]+.215,b=P.xs[i+1]-.215,h=.77,label='北后檐第'+(i+1)+'间';
    brickSkirt(a,b,-sz+.025,false,label,h);
    add(scribedWall(P.xs[i+1]-P.xs[i],wallBottom+h,wallTop,.025,[i===0,i===2],1,[i===0,false]),'plaster',[(a+b)/2,(wallTop+wallBottom+h)/2,-sz+.025],'walls',label+'抹灰墙心',label,'后檐独立围护墙端分别贴合现状方柱或圆柱卷杀，后角与山墙斜接，墙顶接阑额下皮；灰缝嵌合量0.6毫米。拆除后保留木构承重体系。');
    box(b-a,.095,.37,[(a+b)/2,wallBottom+h+.0475,-sz+.025],'walls',label+'木槛',label,mat);
  }
  function frontBands(a,b,label){
    const y0=wallBottom+3.06;
    box(b-a,.16,.18,[(a+b)/2,y0,sz-.025],'walls',label+'额槛',label,mat);
    const upperY=wallTop-.075;
    box(b-a,.15,.18,[(a+b)/2,upperY,sz-.025],'walls',label+'上槛',label,mat,'前檐上槛与阑额下皮对接；横披板同步延伸，消除原111毫米非设计性通缝。');
    const transH=upperY-.075-y0-.08;
    if(transH>.02){
      const n=Math.round((b-a)/.55),bw=(b-a)/n;
      for(let j=0;j<n;j++)box(bw-.008,transH,.055,[a+(j+.5)*bw,y0+.08+transH/2,sz-.055],'walls',label+'横披板'+(j+1),label,mat);
      for(let j=1;j<4;j++)box(.048,transH,.09,[a+(b-a)*j/4,y0+.08+transH/2,sz+.018],'walls',label+'横披短棂'+j,label,'timberDark');
    }
  }
  [-1,1].forEach(sign=>{
    const x0=sign<0?P.xs[0]:P.xs[2],x1=sign<0?P.xs[1]:P.xs[3],a=x0+.22,b=x1-.22,mid=(a+b)/2,label=(sign<0?'西':'东')+'次间直棂窗';
    brickSkirt(a,b,sz-.025,false,label,1.20);
    const bottom=wallBottom+1.32,top=wallBottom+2.80,W=1.84,sideW=((b-a)-W)/2;
    box(b-a,.12,.27,[mid,wallBottom+1.26,sz-.015],'walls',label+'下槛',label,mat);
    for(const s of [-1,1]){
      box(sideW-.006,top-bottom,.10,[mid+s*(W/2+sideW/2),(bottom+top)/2,sz-.045],'walls',label+(s<0?'左':'右')+'夹板',label,mat);
      box(.11,top-bottom+.14,.18,[mid+s*(W/2+.055),(bottom+top)/2,sz+.005],'walls',label+(s<0?'左':'右')+'窗颊',label,mat);
    }
    for(const [suffix,y] of [['上',top],['下',bottom]])box(W,.10,.16,[mid,y,sz+.01],'walls',label+suffix+'框',label,'timberDark');
    const count=9,step=W/(count+1);
    for(let j=0;j<count;j++)box(.047,top-bottom-.10,.072,[mid-W/2+step*(j+1),(bottom+top)/2,sz+.025],'walls',label+'直棂'+(j+1),label,'timberLight','每窗九根破子棂，两端入上下槛、两侧余塞板。数量据修缮报告及现状照片；木棂截面尺寸为推定。');
    box(b-a,.18,.09,[mid,wallBottom+2.94,sz-.045],'walls',label+'上夹板',label,mat);frontBands(a,b,label);
  });
  const doorA='明间板门',doorW=2.52,doorB=wallBottom+.13,doorT=wallBottom+2.91,doorZ=sz+.015;
  const left=P.xs[1]+.22,right=P.xs[2]-.22;
  for(const sign of [-1,1]){
    const sideW=(right-left-doorW-.22)/2,mid=sign*(doorW/2+.11+sideW/2);
    // Separate flush panels, each clipped to its bay rather than covering posts.
    for(let k=0;k<3;k++){
      const h=(doorT-wallBottom-.11)/3;
      box(sideW-.008,h-.012,.085,[mid,wallBottom+.055+(k+.5)*h,doorZ-.065],'walls',doorA+(sign<0?'西':'东')+'侧板'+(k+1),doorA,mat);
    }
    box(.14,doorT-wallBottom+.12,.21,[sign*(doorW/2+.07),(wallBottom+doorT)/2,doorZ],'walls',doorA+(sign<0?'左':'右')+'门颊',doorA,mat);
    for(const y of [wallBottom+.16,wallBottom+1.25,doorT-.05])box(sideW,.09,.12,[mid,y,doorZ+.003],'walls',doorA+(sign<0?'西':'东')+'侧横枋'+y.toFixed(2),doorA,mat);
  }
  box(doorW+.42,.17,.28,[0,wallBottom+.085,doorZ],'walls','明间门槛',doorA,'timberDark','门槛独立可拆；门轴与上下门枕位置对应。');
  box(doorW+.42,.16,.25,[0,doorT+.08,doorZ],'walls','明间门额',doorA,mat);
  const leafW=(doorW-.022)/2,leafH=doorT-doorB;
  const stud=turned([[.026,-.009],[.029,0],[.021,.016],[.009,.024]],12),ring=cg('handle-ring',()=>new T.TorusGeometry(.085,.011,8,28));
  [-1,1].forEach(sign=>{
    const mid=sign*(leafW/2+.008),asm=(sign<0?'西':'东')+'扇板门',n=6,pw=leafW/n;
    for(let j=0;j<n;j++)box(pw-.003,leafH,.075,[mid-leafW/2+(j+.5)*pw,(doorB+doorT)/2,doorZ],'walls',asm+'门板'+(j+1),asm,mat,'六块厚木板拼成一扇板门，每块与后背穿带单独保留。');
    for(let r=0;r<3;r++){
      const y=doorB+.34+r*(leafH-.68)/2;
      box(leafW-.08,.14,.065,[mid,y,doorZ-.070],'walls',asm+'背面穿带'+(r+1),asm,'timberDark','门后穿带横向拉结板缝；门钉与穿带位置对应。');
      for(let k=0;k<9;k++)add(stud,'bronze',[mid-leafW/2+.105+k*(leafW-.21)/8,y,doorZ+.050],'walls',asm+'第'+(r+1)+'排门钉'+(k+1),asm,'依正立面图布置三道横向门钉；半圆钉帽与门板分离。',{rotation:[PI/2,0,0],evidence:fact});
    }
    const hx=mid-sign*(leafW*.32),hy=doorB+leafH*.56;
    add(turned([[.073,-.008],[.080,0],[.070,.014],[.025,.026]],16),'bronze',[hx,hy,doorZ+.050],'walls',asm+'铺首底座',asm,'圆形门环座；兽面细节无可靠测量资料，未作臆造。',{rotation:[PI/2,0,0]});
    add(ring,'bronze',[hx,hy-.070,doorZ+.087],'walls',asm+'门环',asm,'独立环形铺首门环，可单独移出检查。');
    const pivotX=mid+sign*(leafW/2-.037);
    add(api.cylinder(.040,.040,leafH+.16,16),'timberDark',[pivotX,(doorB+doorT)/2,doorZ-.055],'walls',asm+'门轴',asm,'贯通门轴；顶端入门额、底端落门枕。');
    for(const [j,y] of [doorB+.05,doorT-.05].entries()){
      box(.16,.14,.16,[pivotX,y,doorZ-.065],'walls',asm+'门轴座'+(j+1),asm,'timberDark');
      box(.21,.07,.018,[pivotX-sign*.07,y,doorZ+.05],'walls',asm+'铰接铁叶'+(j+1),asm,'bronze','门轴邻接窄铁叶；细部为可拆装结构示意。');
    }
  });
  frontBands(left,right,doorA);
  for(const s of [-1,1])box(.25,.23,.36,[s*(doorW/2+.10),wallBottom+.115,doorZ+.06],'base',`${s<0?'西':'东'}门枕石`,doorA,'stone','门枕石承接板门轴脚。');

  // MAIN FRAME: transverse beams span all three depth bays without interior
  // floor columns. The short ridge post removed during the 1970s repair is
  // intentionally absent; the ridge is carried by the large fork-struts.
  const fourBottom=head+.528,fourH=.594,fourTop=fourBottom+fourH;
  const midTop=P.roofY(P.shoulderZ)-P.roofOffset,midR=.148;
  const flatTop=midTop-2*midR-.1755,flatH=.38,flatBottom=flatTop-flatH;
  function moonBeam(L,H,D){
    return api.profile([[-L/2,-H*.22],[-L/2+.18,-H*.22],[-L/2+.28,-H*.50],[-L*.40,-H*.50],[-L*.32,-H*.39],[L*.32,-H*.39],[L*.40,-H*.50],[L/2-.28,-H*.50],[L/2-.18,-H*.22],[L/2,-H*.22],[L/2,H*.25],[L/2-.18,H*.25],[L/2-.25,H*.50],[-L/2+.25,H*.50],[-L/2+.18,H*.25],[-L/2,H*.25]],D,.006);
  }
  const humpHeight=flatBottom-fourTop;
  const camW=1.44,cam=api.profile([[-camW/2,0],[camW/2,0],[camW*.45,humpHeight*.18],[camW*.34,humpHeight*.24],[camW*.29,humpHeight*.48],[camW*.18,humpHeight*.52],[camW*.12,humpHeight*.78],[camW*.07,humpHeight],[-camW*.07,humpHeight],[-camW*.12,humpHeight*.78],[-camW*.18,humpHeight*.52],[-camW*.29,humpHeight*.48],[-camW*.34,humpHeight*.24],[-camW*.45,humpHeight*.18]],.34,.006);
  const trussXs=[P.xs[1],P.xs[2]];
  trussXs.forEach((x,i)=>{
    const asm=(i===0?'西':'东')+'缝四椽栿梁架';
    add(moonBeam(P.depth+1.33,fourH,.44),'timber',[x,fourBottom+fourH/2,0],'frame',asm+' · 四椽栿',asm,'横跨进深三间的四椽栿；两端由柱头里转铺作承托，殿内不设落地柱。',{rotation:[0,PI/2,0],evidence:fact});
    for(const s of [-1,1]){
      add(cam,'timber',[x,fourTop,s*P.shoulderZ],'frame',asm+' · '+(s<0?'北':'南')+'驼峰',asm,'大驼峰立在四椽栿上，阶曲轮廓托举平梁；轮廓按横剖面关系解释。',{rotation:[0,PI/2,0],evidence:fact});
      box(.39,.055,.40,[x,flatBottom+.025,s*P.shoulderZ],'frame',asm+'驼峰顶皿板'+s,asm,'timberLight','平梁底与驼峰顶共享承压标高。');
      api.beam([x,fourTop-.015,s*4.18],[x,flatTop-.04,s*2.58],.18,.22,'timber',{layer:'frame',name:asm+'檐侧斜撑'+s,assembly:asm,description:'四椽栿外段与平梁端之间的斜向支承；端部嵌入梁身。',evidence:fact});
    }
    add(moonBeam(P.shoulderZ*2+.60,flatH,.35),'timber',[x,(flatBottom+flatTop)/2,0],'frame',asm+' · 平梁',asm,'驼峰承平梁，梁端托中平槫；平梁上设大叉手承脊。',{rotation:[0,PI/2,0],evidence:fact});
    for(const s of [-1,1]){
      add(dou(.31,.28,.1815,.19,false),'timber',[x,flatTop+.09075,s*P.shoulderZ],'frame',asm+'中平槫下斗'+s,asm,'平梁端的槫下支承斗；槽内承垫木。',{rotation:[0,PI/2,0]});
      box(.38,.060,.185,[x,midTop-2*midR-.03,s*P.shoulderZ],'frame',asm+'中平槫垫木'+s,asm,'timberLight');
    }
    const ridgeBottom=P.roofY(0)-P.roofOffset-.31;
    for(const s of [-1,1])api.beam([x,flatTop-.015,s*(P.shoulderZ-.11)],[x,ridgeBottom-.085,s*.10],.21,.24,'timber',{layer:'frame',name:asm+' · 大叉手'+(s<0?'北':'南'),assembly:asm,description:'成对大叉手从平梁斜上承脊槫；不增设现状已拆除的脊下短柱与驼峰。',evidence:fact});
    box(.39,.17,.38,[x,ridgeBottom-.085,0],'frame',asm+'脊槫承托枋',asm,'timberDark','大叉手交会处的短承托枋，与脊槫下皮相接。');
    for(const s of [-1,1]){
      const wedge=api.profile([[-.13,-.025],[.13,-.025],[.08,.025],[-.13,.025]],.045,.001);
      add(wedge,'timberLight',[x+.23,fourBottom+.22,s*4.77],'frame',asm+'梁端楔'+s,asm,'梁端楔子作为榫头锁固关系的解释性展示。',{rotation:[0,PI/2,0]});
    }
  });
  // Mountain-side short beams join the primary transverse beams, not a forest
  // of invented central supports. Four 丁栿 attach to the two side middle posts.
  for(const sign of [-1,1])for(const z of P.zs.slice(1,3)){
    const x0=sign*sx,x1=sign*2.475,L=Math.abs(x0-x1)+.65,asm=(sign<0?'西':'东')+'山丁栿'+(z<0?'北':'南');
    add(moonBeam(L,.43,.32),'timber',[(x0+x1)/2,head+.8745+.215,z],'frame',asm,asm,'山面中柱里转两跳承丁栿，丁栿内端联系四椽栿梁架。',{evidence:fact});
    add(dou(.33,.30,.20,.19,false),'timber',[x1,head+1.30,z],'frame',asm+'交接斗',asm,'丁栿与纵向枋交接处支承斗。',{rotation:[0,PI/2,0]});
  }
  // Longitudinal members / purlins. Each bay segment can be removed separately.
  function xPurlin(z,top,r,ends,label,cornerSign=0){
    for(let i=0;i<ends.length-1;i++){
      const a=ends[i],b=ends[i+1];
      if(cornerSign)add(miterPurlin(b-a,r,i===0?-cornerSign:0,i===ends.length-2?cornerSign:0),'timber',[(a+b)/2,top-r,z],'frame',label+'第'+(i+1)+'段',label,'圆檐槫按柱头分段，转角与山面槫共用轴点并斜接；实体端面不在角部留断口。',{evidence:fact});
      else api.roundBeam([a,top-r,z],[b,top-r,z],r,'timber',{layer:'frame',name:label+'第'+(i+1)+'段',assembly:label,description:'圆槫按支承点分段；上皮与椽底基准共享，非漂浮装饰圆木。',evidence:fact});
    }
  }
  for(const sign of [-1,1]){
    xPurlin(sign*P.eavePurlinZ,P.purlinTop,.132,[-sx-.7755,...P.xs.slice(1,3),sx+.7755],sign<0?'北橑檐槫':'南橑檐槫',sign);
    xPurlin(sign*P.shoulderZ,midTop,.148,[-P.gableX-.18,...trussXs,P.gableX+.18],sign<0?'北中平槫':'南中平槫');
    const y=P.roofY(sz)-P.roofOffset-.15;
    for(let i=0;i<3;i++)add(ringBeam(P.xs[i+1]-P.xs[i],.30,.20,i===0?-sign:0,i===2?sign:0),'timber',[(P.xs[i+1]+P.xs[i])/2,y,sign*sz],'frame',(sign<0?'北':'南')+'牛脊枋第'+(i+1)+'段','柱轴牛脊枋','牛脊枋承椽，斗座柱轴处按共同端面对接，四角与山面枋斜接；倒棱向构件内部收3毫米。隐蔽连接为解释性做法。',{evidence:fact});
    for(let i=0;i<3;i++)add(ringBeam(P.zs[i+1]-P.zs[i],.30,.20,i===0?sign:0,i===2?-sign:0),'timber',[sign*sx,y,(P.zs[i+1]+P.zs[i])/2],'frame',(sign<0?'西':'东')+'山牛脊枋第'+(i+1)+'段','柱轴牛脊枋','山面牛脊枋与柱头斗座共用标高；端部精确对接，四角斜接，不叠加实体榫舌。隐蔽连接为解释性做法。',{rotation:[0,-PI/2,0],evidence:fact});
    // Mountain-side eave purlins are at exactly the same supporting datum.
    const sideEnds=[-P.eavePurlinZ,P.zs[1],P.zs[2],P.eavePurlinZ];
    for(let i=0;i<3;i++)add(miterPurlin(sideEnds[i+1]-sideEnds[i],.132,i===0?sign:0,i===2?-sign:0),'timber',[sign*(sx+.7755),P.purlinTop-.132,(sideEnds[i]+sideEnds[i+1])/2],'frame',(sign<0?'西':'东')+'山橑檐槫第'+(i+1)+'段','山面橑檐槫','山面檐槫延至前后檐槫共有角点，圆截面斜接。修复原端部775.5毫米非设计性断口；不改变柱头铺作偷心。',{rotation:[0,-PI/2,0],evidence:fact});
  }
  xPurlin(0,P.roofY(0)-P.roofOffset,.155,[-P.gableX-.18,...trussXs,P.gableX+.18],'脊槫');
  // Ties below intermediate purlins connect the two principal frame bents.
  for(const z of [-P.shoulderZ,P.shoulderZ])add(tenonBeam(P.xs[2]-P.xs[1],.20,.17,.15),'timber',[(P.xs[1]+P.xs[2])/2,flatTop-.10,z],'frame',(z<0?'北':'南')+'平梁间纵向联络枋','梁架纵向联络','联络枋跨明间连接两缝平梁；榫入梁侧。');

  // Clay infill belongs to the interior column-axis wall band. It closes the
  // actual enclosure above the lintels while leaving the external open-heart
  // bracket projections visible. Wood crossing this strip is embedded in mud.
  // Append after the existing kit to retain prior component IDs.
  const infillBottom=head-.035,infillTop=P.roofY(sz)-P.roofOffset-.30+.0006;
  const wallAxisInset=.11,wallThickness=.14;
  for(const side of [false,true])for(const sign of [-1,1]){
    const axes=side?P.zs:P.xs,fixed=sign*((side?sx:sz)-wallAxisInset);
    for(let i=0;i<3;i++){
      const a=axes[i]+(i===0?wallAxisInset:0),b=axes[i+1]-(i===2?wallAxisInset:0);
      const name=(side?(sign<0?'西':'东'):(sign<0?'北':'南'))+'檐柱轴扶壁泥墙第'+(i+1)+'段';
      const startSlope=i===0?(side?sign:-sign):0,endSlope=i===2?(side?-sign:sign):0;
      const geo=ringBeam(b-a,infillTop-infillBottom,wallThickness,startSlope,endSlope);
      add(geo,'plaster',side?[fixed,(infillTop+infillBottom)/2,(a+b)/2]:[(a+b)/2,(infillTop+infillBottom)/2,fixed],
        'walls',name,'柱轴扶壁泥墙','阑额以上沿柱轴内侧的扶壁泥墙，填至牛脊枋下皮；局部与柱头枋相交处表达木构嵌入泥墙。外伸华栱的偷心部位保留。墙厚与内退尺寸为照片参照推定。',
        {rotation:[0,side?-PI/2:0,0]});
    }
  }

  // Present-day side/back walls have a continuous red exterior render. These
  // thin finish solids cover the middle shafts, while the light interior wall
  // and each historic timber remain separate removable objects.
  const brickTop=wallBottom+.68,skinTop=head-.02;
  for(const side of [true,false])for(const sign of side?[-1,1]:[-1]){
    const axes=side?P.zs:P.xs;
    for(let i=0;i<3;i++){
      const label=(side?(sign<0?'西山':'东山'):'北后檐')+'外墙第'+(i+1)+'区';
      const startSlope=i===0?(side?sign:-sign):0,endSlope=i===2&&!side?sign:0;
      for(const [bottom,top,material,suffix,skinOffset,skinThickness] of [[wallBottom,brickTop,'stone','露砖脚',.215,.20],[brickTop,skinTop,'wallRed','赭红抹灰',.175,.12]]){
        const fixed=sign*((side?sx:sz)+skinOffset),a=axes[i]-(i===0?skinOffset:0),b=axes[i+1]+(i===2?(side?-.03:skinOffset):0);
        const geo=ringBeam(b-a,top-bottom,skinThickness,startSlope,endSlope);
        add(geo,material,side?[fixed,(bottom+top)/2,(a+b)/2]:[(a+b)/2,(bottom+top)/2,fixed],
          'walls',label+suffix,label,'现状照片所见连续外墙饰面；外包山面中柱，室内侧保留浅色墙心。分区供数字观察及拆解，灰层厚度与砖脚高度为照片参照推定。',
          {rotation:[0,side?-PI/2:0,0]});
      }
    }
  }

  const result={partCount:api.parts.length-before,columnCount:perimeter.length,bracketSetCount:perimeter.length,mainTrussCount:trussXs.length,datums:{columnFoot:foot,columnHead:head,fourBottom,fourTop,flatBottom,flatTop,midPurlinTop:midTop,eavePurlinTop:P.purlinTop,ridgePurlinTop:P.roofY(0)-P.roofOffset},assumptions:['九圆三方柱采用现状截面类型，柱径与柱网沿用论文理想模数，方柱尺寸为推定','全殿无补间铺作、无内柱','隐蔽榫卯与门扇五金尺寸为解释性推定','不添加1970年代拆除的脊下短柱与驼峰']};
  window.NANCHAN_TIMBER_REPORT=result;return result;
};
})();
