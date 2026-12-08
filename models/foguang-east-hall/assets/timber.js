/* 佛光寺东大殿 · independent timber members. Metres, +Y up, +Z west/front.
 * Survey-controlled: column grid, purlin elevations and broad moon-beam height.
 * Profile, mortise, bracket interlock and hidden carpentry details are interpretive.
 * Each K.add call remains a movable, named physical member after render batching.
 */
(function () {
  'use strict';
  window.buildTimber = function (K, P) {
    const T = THREE, PI = Math.PI;
    const dims = { cai: .2086, douH: .20, projection: 1.974,
      eavePurlinY: 8.5645, midPurlinY: 10.9585, ridgePurlinY: 13.4155,
      eavePurlinZ: 10.794, midPurlinZ: P.roofProfile.middlePurlinRun, purlinRadius: .1575 };
    const startCount = K.parts ? K.parts.length : 0;
    let emitted = 0, externalSets = 0, infillSets = 0, innerSets = 0;
    const tally = Object.create(null), names = new Set();
    const evidence = '柱网与槫高依据公开测绘；构件截面、卷杀、斗口与榫卯为参数化近似。';
    function meta(name, type, assembly, support, description, layer, explode) {
      if (names.has(name)) throw Error('Duplicate timber member: ' + name);
      names.add(name); emitted++; tally[type] = (tally[type] || 0) + 1;
      return { name, type, assembly, support, description, layer: layer || 'brackets', evidence,
        explode: explode || [0,0,0] };
    }
    // Unit widths are scaled at placement; all repeated members reuse geometry.
    const unitBox = K.box(1,1,1,.012);
    const armProfile = [
      [-.5,.77],[-.5,1],[.5,1],[.5,.77],[.475,.70],[.438,.59],
      [.392,.43],[.335,.23],[.275,.10],[.205,.025],[.12,0],
      [-.12,0],[-.205,.025],[-.275,.10],[-.335,.23],[-.392,.43],
      [-.438,.59],[-.475,.70]
    ];
    // Normalize the continuous rolled-under silhouette; positive winding is
    // established by the profile helper. The high ends keep a flat bearing top.
    const gongG = K.profile(armProfile.slice().reverse(),1,.009);
    const moonProfile = [
      [-.5,.55],[-.5,.92],[-.43,1],[-.31,1.03],[.31,1.03],[.43,1],[.5,.92],[.5,.55],
      [.46,.44],[.38,.28],[.25,.08],[.12,0],[-.12,0],[-.25,.08],[-.38,.28],[-.46,.44]
    ];
    const moonG = K.profile(moonProfile.slice().reverse(),1,.012);
    // Lower-face bearing shoulders clear the four horns of each inner fourth-jump dou.
    // The original lower curve is recovered on both sides of each shallow housing.
    function moonWithSeats(span, beamY, height) {
      const lower = moonProfile.slice(7);
      const centre = 4.41 - 1.974;
      const ledgeY = (P.bracketTop - beamY) / height;
      const halfWidth = (.34 + .004) / 2;
      const cuts = [-1, 1].map(sign => [
        (sign * centre + halfWidth) / span, (sign * centre - halfWidth) / span
      ]);
      const xs = [...new Set([...lower.map(pt=>pt[0]), ...cuts.flat()])].sort((a,b)=>b-a);
      function originalY(x) {
        for (let i=0; i<lower.length-1; i++) {
          const [x0,y0]=lower[i], [x1,y1]=lower[i+1];
          if(x>=x1 && x<=x0) return y0+(y1-y0)*(x-x0)/(x1-x0);
        }
        return lower[lower.length-1][1];
      }
      const points=moonProfile.slice(0,7);
      for (const x of xs) {
        const cut = cuts.find(([right,left])=>x<=right && x>=left);
        if (!cut) points.push([x,originalY(x)]);
        else if (x===cut[0]) points.push([x,originalY(x)],[x,ledgeY]);
        else if (x===cut[1]) points.push([x,ledgeY],[x,originalY(x)]);
      }
      return K.profile(points.reverse(),1,0);
    }
    // Xia-ang owns its downward-sloping head, shoulder and long rising tail.
    // X is reach, Y is height; actual pitch comes from vertex coordinates.
    const angG = K.profile([
      [-1.36,.272],[-1.36,.49],[-1.05,.45],[1.974,-.155],
      [1.974,-.255],[1.85,-.385],[1.70,-.34]
    ].reverse(), dims.cai, .008);

    function quad(out,a,b,c,d) { out.push(...a,...b,...c,...a,...c,...d); }
    // One continuous closed solid: flared dou body and four horns surrounding
    // real crossed seats. No dark overlays, intersecting boxes or fake grooves.
    function douShape(seat=.62){ return K.geometry('timber-cross-notched-dou-v4-'+seat, function () {
      const p=[], g=[-.5,-.155,.155,.5], h=(i,j)=>(i===1||j===1)?seat:1;
      for(let i=0;i<3;i++) for(let j=0;j<3;j++){
        const y=h(i,j),x0=g[i],x1=g[i+1],z0=g[j],z1=g[j+1];
        quad(p,[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]);
        if(i<2 && y!==h(i+1,j)){
          const yl=h(i+1,j);
          if(y>yl) quad(p,[x1,yl,z0],[x1,y,z0],[x1,y,z1],[x1,yl,z1]);
          else quad(p,[x1,y,z0],[x1,y,z1],[x1,yl,z1],[x1,yl,z0]);
        }
        if(j<2 && y!==h(i,j+1)){
          const yl=h(i,j+1);
          if(y>yl) quad(p,[x0,yl,z1],[x1,yl,z1],[x1,y,z1],[x0,y,z1]);
          else quad(p,[x0,y,z1],[x0,yl,z1],[x1,yl,z1],[x1,y,z1]);
        }
      }
      // Continuous lower flared body. Segment sides at the same seat grid
      // coordinates so no T-junction is introduced at the top surface.
      for(let k=0;k<3;k++){
        const a=g[k],b=g[k+1];
        quad(p,[a*.66,0,-.33],[a,seat,-.5],[b,seat,-.5],[b*.66,0,-.33]);
        quad(p,[b*.66,0,.33],[b,seat,.5],[a,seat,.5],[a*.66,0,.33]);
        quad(p,[-.33,0,b*.66],[-.5,seat,b],[-.5,seat,a],[-.33,0,a*.66]);
        quad(p,[.33,0,a*.66],[.5,seat,a],[.5,seat,b],[.33,0,b*.66]);
        if(k!==1){
          quad(p,[a,seat,-.5],[a,1,-.5],[b,1,-.5],[b,seat,-.5]);
          quad(p,[b,seat,.5],[b,1,.5],[a,1,.5],[a,seat,.5]);
          quad(p,[-.5,seat,b],[-.5,1,b],[-.5,1,a],[-.5,seat,a]);
          quad(p,[.5,seat,a],[.5,1,a],[.5,1,b],[.5,seat,b]);
        }
      }
      // The floor is segmented along both axes to weld the perimeter exactly.
      for(let i=0;i<3;i++) for(let j=0;j<3;j++)
        quad(p,[g[i]*.66,0,g[j]*.66],[g[i+1]*.66,0,g[j]*.66],
          [g[i+1]*.66,0,g[j+1]*.66],[g[i]*.66,0,g[j+1]*.66]);
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
      geo.computeVertexNormals(); return geo;
    }); }

    function frame(x,z,yaw,y0=P.columnTop){
      const c=Math.cos(yaw),s=Math.sin(yaw);
      return { x,z,yaw,y0, at:(u,y,v)=>[x+c*u+s*v,y0+y,z-s*u+c*v] };
    }
    function boxAt(F,u,y,v,w,h,d,name,type,as,support,desc,layer='brackets',material='timber'){
      return K.add(unitBox,material,F.at(u,y,v),[0,F.yaw,0],[w,h,d],
        meta(name,type,as,support,desc,layer,[u*.5,.02,v*.5]));
    }
    function dou(F,u,y,v,w,h,name,as,support,type='散斗',layer='brackets'){
      const seat=type==='栌斗'?.81:name.endsWith('角交互斗')?.92:.62;
      return K.add(douShape(seat),'timberLight',F.at(u,y,v),[0,F.yaw,0],[w,h,w],
        meta(name,type,as,support,'斗底收杀，顶面有贯通的十字斗口与四角斗耳；承托相交栱材。',layer,[u*.5,.03,v*.5]));
    }
    function gong(F,u,y,v,len,h,axis,name,as,support,type='横栱'){
      return K.add(gongG,'timber',F.at(u,y,v),[0,F.yaw+(axis==='v'?-PI/2:0),0],
        [len,h,dims.cai],meta(name,type,as,support,'连续卷杀轮廓，两端上收；平顶承斗，中央腹部落实于下层斗口。','brackets',[u*.5,.03,v*.5]));
    }
    // The first perpendicular pair is cut through each member at half height.
    // Model allowances use the actual breadth of the mating timber in metres.
    function seatedCrossing(F, as, name, len, across) {
      const height = .235, centerGap = .003;
      const halfSlot = (dims.cai + centerGap) / (2 * len);
      const profile = [];
      for (const pt of armProfile) {
        profile.push(pt);
        if (across && pt[0] === -.5 && pt[1] === 1)
          profile.push([-halfSlot,1],[-halfSlot,.5],[halfSlot,.5],[halfSlot,1]);
        if (!across && pt[0] === .12 && pt[1] === 0)
          profile.push([halfSlot,0],[halfSlot,.5],[-halfSlot,.5],[-halfSlot,0]);
      }
      const geometry = K.profile(profile.reverse(), 1, 0);
      const cut = across ? '中央上开半槽' : '中央下开半槽';
      const type = across ? '泥道栱' : '华栱';
      // Both lower faces land on the same datum as the ludou's cross seat.
      const support = as + (across ? ' · 栌斗' : ' · 第一层泥道栱');
      return K.add(geometry,'timber',F.at(0,.35*.81,0),
        [0,F.yaw+(across?0:-PI/2),0],[len,height,dims.cai],
        meta(name,type,as,support,cut+'，半槽相叠后落入栌斗口。槽底和槽壁依据展示截面推定。',
          'brackets',[0,.03,0]));
    }
    function ang(F,projection,headTop,name,as,support,type='下昂'){
      const sy=1, sx=projection/dims.projection;
      // Local profile +X maps to facade-outward +Z.
      return K.add(angG,'timberDark',F.at(0,headTop+.155,0),[0,F.yaw-PI/2,0],[sx,sy,1],
        meta(name,type,as,support,'昂身由内侧高尾向檐外低头倾斜，昂头削成斜面；上部斗栱传力至昂头。','brackets',[0,.04,projection*.45]));
    }
    function branch(F,as,tag,scale=1,central=true){
      const m=(s)=>as+' · '+tag+s;
      // The four outsets terminate at the eave purlin line, not the tile edge.
      const reach=[.49,.985,1.48,1.974].map(v=>v*scale);
      if(central){
        seatedCrossing(F,as,m('第一层泥道栱'),1.23*scale,true);
        seatedCrossing(F,as,m('第一跳华栱'),1.25*scale,false);
      }
      dou(F,0,.510,reach[0],.33,.20,m('第一跳交互斗'),as,m('第一跳华栱'),'交互斗');
      // First jump is 偷心: no transverse gong and no detached end dou.
      // A second continuous projecting arm seats on the first cross-dou.
      gong(F,0,.705,.18*scale,1.69*scale,.255,'v',m('第二跳华栱'),as,m('第一跳交互斗'),'华栱');
      dou(F,0,.950,reach[1],.35,.20,m('第二跳交互斗'),as,m('第二跳华栱'),'交互斗');
      gong(F,0,1.135,reach[1],1.32*scale,.235,'u',m('第二跳瓜子栱'),as,m('第二跳交互斗'),'瓜子栱');
      for(const s of [-1,1]) dou(F,s*.49*scale,1.355,reach[1],.27,.185,m('第二跳下散斗'+s),as,m('第二跳瓜子栱'));
      gong(F,0,1.520,reach[1],1.72*scale,.235,'u',m('第二跳慢栱'),as,m('第二跳下散斗'),'慢栱');
      for(const s of [-1,1]) dou(F,s*.68*scale,1.740,reach[1],.27,.185,m('第二跳上散斗'+s),as,m('第二跳慢栱'));
      // First ang lower face at the second outset = 1.370m above the column.
      boxAt(F,0,1.3835,reach[1],.23,.027,.30,m('第一昂座垫木'),'昂座垫木',as,m('第二跳瓜子栱'),'二十七毫米厚的承托垫木，消除昂身与第二跳横栱之间的悬空。');
      ang(F,reach[2],1.505,m('第三跳第一下昂'),as,m('第一昂座垫木'));
      // Third jump is also 偷心. Its central dou carries the next ang.
      dou(F,0,1.505,reach[2],.33,.229,m('第三跳昂头交互斗'),as,m('第三跳第一下昂'),'交互斗');
      // Upper ang is pitched from the third-outset bearing to the fourth head.
      ang(F,reach[3],1.875,m('第四跳第二下昂'),as,m('第三跳昂头交互斗'));
      gong(F,0,1.875,reach[3],2.38*scale,.235,'u',m('第四跳令栱'),as,m('第四跳第二下昂'),'令栱');
      for(const s of [-1,0,1]) dou(F,s*.99*scale,2.095,reach[3],.30,.2045,m('第四跳承檐散斗'+s),as,m('第四跳令栱'));
      // Back-bearing blocks expose the lever action when the roof is hidden.
      dou(F,0,.515,-.48*scale,.34,.20,m('里转第一交互斗'),as,m('第一跳华栱'),'交互斗');
      gong(F,0,.700,-.48*scale,1.30*scale,.235,'u',m('里转第一横栱'),as,m('里转第一交互斗'));
      dou(F,0,.940,-.63*scale,.35,.22,m('里转第二交互斗'),as,m('第二跳华栱'),'交互斗');
      gong(F,0,1.145,-.63*scale,1.72*scale,.235,'u',m('里转第二横栱'),as,m('里转第二交互斗'));
      boxAt(F,0,1.610,-.75*scale,.27,.48,.35,m('昂尾托垫'), '昂尾托木',as,m('里转第二横栱'),'托住昂尾的内侧承托木；与昂尾留有明确的搭接深度。');
      boxAt(F,0,2.185,-.87*scale,.32,.23,.48,m('里转承枋垫木'),'承枋垫木',as,m('第四跳第二下昂'),'内侧承托梁枋的垫木；通过昂尾向内传力。');
    }
    function infillBracket(x,z,yaw,as){
      const F=frame(x,z,yaw); infillSets++;
      // Five-puzuo double horizontal projection: no ludou and no xia-ang.
      gong(F,0,.705,.10,1.22,.255,'v',as+' · 第一跳华栱',as,'第一层柱头枋','华栱');
      dou(F,0,.950,.49,.31,.20,as+' · 第一跳交互斗',as,as+' · 第一跳华栱','交互斗');
      gong(F,0,1.135,.49,1.34,.235,'u',as+' · 翼形横栱',as,as+' · 第一跳交互斗','翼形横栱');
      gong(F,0,1.135,.21,1.72,.235,'v',as+' · 第二跳华栱',as,as+' · 第一跳交互斗','华栱');
      dou(F,0,1.355,.985,.33,.20,as+' · 第二跳交互斗',as,as+' · 第二跳华栱','交互斗');
      gong(F,0,1.540,.985,1.80,.235,'u',as+' · 令栱',as,as+' · 第二跳交互斗','令栱');
      for(const side of [-1,1])dou(F,side*.72,1.760,.985,.27,.165,
        as+' · 罗汉枋散斗'+side,as,as+' · 令栱');
      gong(F,0,1.724,.20,1.96,.19,'v',as+' · 批竹耍头',as,as+' · 令栱','批竹耍头');
    }
    function bracket(x,z,yaw,as,variant,cornerYaw){
      if(variant==='infill'){infillBracket(x,z,yaw,as);return;}
      const F=frame(x,z,yaw), scale=1;
      dou(F,0,0,0,.68,.35,as+' · 栌斗',as,'柱头承托面','栌斗');
      branch(F,as,'',scale,true);
      if(cornerYaw!==undefined){
        const F2=frame(x,z,cornerYaw);
        // Both orthogonal faces share the same corner ludou. The second face
        // omits the coincident first cross to preserve a single physical owner.
        branch(F2,as,'山面 ',1,false);
        const D=frame(x,z,(yaw+cornerYaw)/2);
        gong(D,0,.285,0,1.56,.235,'v',as+' · 角华栱',as,as+' · 栌斗','角华栱');
        dou(D,0,.515,.66,.38,.22,as+' · 角交互斗',as,as+' · 角华栱','交互斗');
        gong(D,0,.720,.28,2.35,.255,'v',as+' · 第二跳角华栱',as,as+' · 角交互斗','角华栱');
        ang(D,2.08,1.60,as+' · 第一角昂',as,as+' · 第三跳第一下昂','角昂');
        ang(D,Math.sqrt(2)*dims.projection,2.06,as+' · 第二角昂',as,as+' · 第四跳第二下昂','角昂');
        gong(D,0,2.06,Math.sqrt(2)*dims.projection,1.60,.235,'u',as+' · 角令栱',as,as+' · 第二角昂','角令栱');
      }
      if(variant==='infill') infillSets++; else externalSets++;
    }
    // Independent placement plan: 22 outer columns, four true corners.
    const outside=[];
    for(let i=0;i<P.xs.length;i++) for(const sign of [-1,1]){
      const x=P.xs[i], z=sign*P.depth/2, yaw=sign>0?0:PI;
      const corner=i===0||i===P.xs.length-1;
      let sideYaw=i===0?-PI/2:PI/2;
      if(sign<0 && i===0) sideYaw=PI*1.5;
      outside.push({x,z,yaw,cornerYaw:corner?sideYaw:undefined,
        as:(sign>0?'前檐':'后檐')+'第'+(i+1)+'柱'+(corner?'转角铺作':'柱头铺作')});
    }
    for(const sign of [-1,1]) for(let j=1;j<P.zs.length-1;j++)
      outside.push({x:sign*P.width/2,z:P.zs[j],yaw:sign*PI/2,
        as:(sign>0?'南山':'北山')+'第'+(j+1)+'柱头铺作'});
    if(outside.length!==22) throw Error('Exterior column bracket plan must have 22 sets.');
    outside.forEach(q=>bracket(q.x,q.z,q.yaw,q.as,'column',q.cornerYaw));
    for(const sign of [-1,1]) for(let i=0;i<P.xs.length-1;i++)
      bracket((P.xs[i]+P.xs[i+1])/2,sign*P.depth/2,sign>0?0:PI,
        (sign>0?'前檐':'后檐')+'第'+(i+1)+'间补间铺作','infill');
    for(const sign of [-1,1]) for(let j=0;j<P.zs.length-1;j++)
      bracket(sign*P.width/2,(P.zs[j]+P.zs[j+1])/2,sign*PI/2,
        (sign>0?'南山':'北山')+'第'+(j+1)+'间补间铺作','infill');

    function innerBracket(x,z,yaw,as){
      const F=frame(x,z,yaw);innerSets++;
      dou(F,0,0,0,.71,.35,as+' · 栌斗',as,'内柱柱头','栌斗');
      // Four inward horizontal projections, all 偷心. The outward face has
      // one jump only; the projecting arm and every bearing dou remain distinct.
      const levels=[{r:.49,y:.285},{r:.985,y:.770},{r:1.48,y:1.255},{r:1.974,y:1.740}];
      levels.forEach((q,i)=>{
        const name=as+' · 向内第'+(i+1)+'跳华栱';
        const length=q.r+.59,center=(q.r-.59)/2;
        gong(F,0,q.y,center,length,.255,'v',name,as,i?as+' · 向内第'+i+'跳交互斗':as+' · 栌斗','内华栱');
        dou(F,0,q.y+.245,q.r,.34,i===3?.3145:i===2?.262:.25,
          as+' · 向内第'+(i+1)+'跳交互斗',as,name,'交互斗');
        // Through-column ties replace repeated transverse arms on the tips.
        boxAt(F,0,q.y+.125,0,1.20,.245,.23,
          as+' · 第'+(i+1)+'层柱头枋接头','柱头枋接头',as,name,
          '横向柱头枋贯穿柱心铺作；四跳出头不设横栱，保留偷心形制。');
      });
      dou(F,0,.530,-.49,.34,.25,as+' · 向外一跳交互斗',as,as+' · 向内第1跳华栱','交互斗');
      gong(F,0,.765,-.49,1.50,.255,'u',as+' · 向外承乳栿横栱',as,as+' · 向外一跳交互斗','乳栿承栱');
    }
    for(let i=1;i<P.xs.length-1;i++) for(const sign of [-1,1])
      innerBracket(P.xs[i],sign*4.41,sign>0?PI:0,(sign>0?'前内槽':'后内槽')+'第'+i+'柱铺作');
    for(const sign of [-1,1])innerBracket(sign*12.60,0,-sign*PI/2,(sign>0?'南内槽':'北内槽')+'中央柱铺作');

    // Continuous visible ties and recessed eave fascia; segmented at real bays.
    function straight(a,b,width,depth,name,type,as,support,desc,mat='timber'){
      return K.beam(a,b,width,depth,mat,meta(name,type,as,support,desc,'frame'));
    }
    for(const sign of [-1,1]) for(let i=0;i<P.xs.length-1;i++){
      const x0=P.xs[i],x1=P.xs[i+1],as=(sign>0?'前檐':'后檐')+'第'+(i+1)+'间梁枋';
      for(const tier of [{y:P.columnTop+.705,h:.22,z:sign*8.82,label:'第一层柱头枋'},
        {y:P.columnTop+1.925,h:.20,z:sign*9.805,label:'罗汉枋'},
        {y:P.bracketTop-.11,h:.22,z:sign*10.794,label:'撩檐枋'},
        {y:P.bracketTop-.34,h:.16,z:sign*7.95,label:'里转枋'}])
        straight([x0,tier.y,tier.z],[x1,tier.y,tier.z],tier.h,.26,as+' · '+tier.label,tier.label,as,'柱头与相邻铺作承托面','沿面阔逐间设置，端部与柱头或散斗交接。');
    }
    for(const sign of [-1,1]) for(let j=0;j<P.zs.length-1;j++){
      const z0=P.zs[j],z1=P.zs[j+1],as=(sign>0?'南山':'北山')+'第'+(j+1)+'间梁枋';
      for(const tier of [{y:P.columnTop+.705,h:.22,x:sign*17.01,label:'第一层柱头枋'},
        {y:P.columnTop+1.925,h:.20,x:sign*17.995,label:'罗汉枋'},
        {y:P.bracketTop-.11,h:.22,x:sign*18.984,label:'撩檐枋'}])
        straight([tier.x,tier.y,z0],[tier.x,tier.y,z1],.26,tier.h,as+' · '+tier.label,tier.label,as,'柱头与相邻铺作承托面','山面逐间梁枋，接头位于铺作中心。');
    }
    function moon(x,z0,z1,y,height,width,name,as,support){
      const inner = name.endsWith('四椽栿月梁');
      const section = inner ? moonWithSeats(z1-z0, y, height) : moonG;
      return K.add(section,'timberLight',[x,y,(z0+z1)/2],[0,-PI/2,0],[z1-z0,height,width],
        meta(name,'月梁',as,support,'上缘微拱、下缘卷杀的单根明栿；六十厘米级梁高。端部落在柱头铺作承托面。','frame'));
    }
    const principalXs=P.xs.slice(1,-1);
    principalXs.forEach((x,i)=>{
      const as='第'+(i+2)+'榀横向梁架';
      const beamBase=P.bracketTop-.33;
      moon(x,-4.41,4.41,beamBase,.60,.48,as+' · 四椽栿月梁',as,'前后内柱铺作');
      for(const s of [-1,1]){
        moon(x,s>0?4.41:-8.82,s>0?8.82:-4.41,beamBase,.60,.43,
          as+' · '+(s>0?'前':'后')+'乳栿',as,'内柱铺作与檐柱铺作');
        // Short struts spring from the visible beam, to a secondary coarse beam.
        const z=s*3.65;
        const topRatio = 1.03 - .03 * (Math.abs(z)/8.82-.31)/(.43-.31);
        const bottom = beamBase + .60 * topRatio;
        const coarseUnderside = dims.midPurlinY - dims.purlinRadius - .46;
        const douBottom = coarseUnderside - .22;
        const upper = douBottom + .002;
        straight([x,bottom,z],[x,upper,z],.36,.36,as+' · '+(s>0?'前':'后')+'蜀柱','蜀柱',as,
          as+' · 四椽栿月梁','短柱仅设于次级梁下；中央脊槫由叉手承托。');
        const F=frame(x,z,0,bottom);
        dou(F,0,douBottom-bottom,0,.57,.22,as+' · '+(s>0?'前':'后')+'梁下大斗',as,
          as+' · '+(s>0?'前':'后')+'蜀柱','大斗','frame');
        const braceBottom=[x,beamBase+.60*1.03,s*2.45], braceTop=[x,upper-.04,s*3.65];
        straight(braceBottom,braceTop,.18,.22,as+' · '+(s>0?'前':'后')+'托脚','托脚',as,
          as+' · 四椽栿月梁 / 蜀柱','斜向托脚把上部荷载分送到明栿，作为可独立移出的榫接构件。');
      }
      const coarseY=dims.midPurlinY-.1575-.23;
      straight([x,coarseY,-(dims.midPurlinZ+.18)],[x,coarseY,dims.midPurlinZ+.18],.43,.46,as+' · 四椽草栿','草栿',as,
        as+' · 前梁下大斗 / 后梁下大斗','位于平闇上方的草栿，两端承托中平槫；截面与榫头为结构解释性近似。');
      if(Math.abs(x)<P.ridgeHalf){
        const upperPurlinY=P.roofProfile.height(P.roofProfile.upperPurlinRun)-P.roofProfile.purlinToRoof;
        const pingTop=upperPurlinY-dims.purlinRadius,pingH=.34,pingY=pingTop-pingH/2;
        for(const s of [-1,1]){
          const z=s*1.90;
          straight([x,coarseY+.23,z],[x,pingTop-pingH,z],.38,.40,
            as+' · '+(s>0?'前':'后')+'叠梁承托','叠梁承托',as,as+' · 四椽草栿',
            '草栿上承托平梁的短木，展示分层叠梁关系；细部榫卯为解释性近似。');
        }
        straight([x,pingY,-2.385],[x,pingY,2.385],.42,pingH,
          as+' · 平梁','平梁',as,as+' · 叠梁承托','上层平梁承上平槫与叉手，和下方四椽草栿分件展示。');
        for(const s of [-1,1]){
          const base=[x,pingTop,s*1.90],tip=[x,dims.ridgePurlinY-.16,s*.06];
          straight(base,tip,.27,.31,as+' · '+(s>0?'前':'后')+'叉手','叉手',as,
            as+' · 平梁','成对叉手在屋脊下相交，直接承托脊槫；中央不设顶到脊槫的竖柱。');
        }
        // Ridge bearing pad top = ridge underside; fork apex enters its lower 20 mm.
        const F=frame(x,0,0,dims.ridgePurlinY-dims.purlinRadius-.06);
        boxAt(F,0,0,0,.53,.12,.42,as+' · 脊下合掌垫木','脊下垫木',as,
          as+' · 前叉手 / 后叉手','上表面与脊槫下缘共用标高；下缘以约二十毫米承插落实于成对叉手。','frame');
      }
    });

    function roofAtT(t){return P.roofProfile.height(t*P.roofHalfDepth);}
    function hipX(z){return P.roofProfile.hipHalfWidth(Math.abs(z));}
    function cylinderBetween(a,b,r,name,type,as,support){
      const A=new T.Vector3(...a),B=new T.Vector3(...b),dir=B.clone().sub(A),length=dir.length();
      const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize());
      return K.add(K.cylinder(1,1,1,24),'timberLight',A.add(B).multiplyScalar(.5).toArray(),q,[r,length,r],
        meta(name,type,as,support,'圆槫逐段分件；与椽子相接，槫高和位置依据公开剖面测绘。','frame'));
    }
    function dividedPurlin(a,b,label,support,n){
      const as=label+'系统';
      for(let i=0;i<n;i++){
        const s=i/n,t=(i+1)/n;
        const p=a.map((v,j)=>v+(b[j]-v)*s),q=a.map((v,j)=>v+(b[j]-v)*t);
        cylinderBetween(p,q,dims.purlinRadius,label+' · 第'+(i+1)+'段','槫',as,support);
      }
    }
    for(const s of [-1,1]){
      dividedPurlin([-18.984,dims.eavePurlinY,s*dims.eavePurlinZ],[18.984,dims.eavePurlinY,s*dims.eavePurlinZ],
        (s>0?'前檐':'后檐')+'檐槫','第四跳令栱及承檐散斗',9);
      dividedPurlin([s*18.984,dims.eavePurlinY,-dims.eavePurlinZ],[s*18.984,dims.eavePurlinY,dims.eavePurlinZ],
        (s>0?'南山':'北山')+'檐槫','转角铺作及山面承檐散斗',5);
      const mx=hipX(dims.midPurlinZ);
      dividedPurlin([-mx,dims.midPurlinY,s*dims.midPurlinZ],[mx,dims.midPurlinY,s*dims.midPurlinZ],
        (s>0?'前坡':'后坡')+'中平槫','草栿两端',7);
      dividedPurlin([s*mx,dims.midPurlinY,-dims.midPurlinZ],[s*mx,dims.midPurlinY,dims.midPurlinZ],
        (s>0?'南山':'北山')+'中平槫','山面草栿与斜向托脚',3);
    }
    dividedPurlin([-P.ridgeHalf,dims.ridgePurlinY,0],[P.ridgeHalf,dims.ridgePurlinY,0],
      '正脊脊槫','四榀成对叉手',5);
    // An intermediate structural rail follows the curved roof field; its
    // height is computed from the same roof polynomial, avoiding a second roof.
    for(const zabs of [2.205,6.615,8.820])for(const s of [-1,1]){
      const y=roofAtT(zabs/P.roofHalfDepth)-.4645,x=hipX(zabs),label=(s>0?'前坡':'后坡')+(zabs<5?'上':zabs<8?'下':'外')+'辅槫';
      dividedPurlin([-x,y,s*zabs],[x,y,s*zabs],label,'邻近梁架与斜向托脚（解释性补充）',zabs<5?5:7);
      for(const xx of principalXs.filter(v=>Math.abs(v)<x-.1)){
        let b;
        if(zabs<5 && Math.abs(xx)<P.ridgeHalf) b=[xx,dims.midPurlinY-.16,s*3.30];
        else b=[xx,P.bracketTop+.29,s*4.41];
        straight(b,[xx,y-.16,s*zabs],.19,.22,label+' · x'+xx+'托脚','托脚',label+'系统',
          zabs<5?'草栿与叉手节点':'乳栿与内槽明栿','辅槫下的独立斜撑，显露屋面荷载向主梁架的传递。');
      }
    }
    // Close each intermediate ring on both short slopes; the former model
    // emitted only the long faces, leaving the hip-side rafter joints unsupported.
    for(const run of [2.205,6.615,8.820])for(const side of [-1,1]){
      const x=side*hipX(run),y=P.roofProfile.purlinHeight(run);
      const label=(side>0?'南山':'北山')+(run<5?'上':run<8?'下':'外')+'辅槫';
      dividedPurlin([x,y,-run],[x,y,run],label,'山面承托斜木',3);
      for(const sign of [-1,0,1]){
        const z=sign*Math.min(4.0,run*.65);
        const baseX=side*12.60;
        straight([baseX,P.bracketTop+.29,z],[x,y-.16,z],.22,.26,
          label+' · 承托'+sign,'山面承托斜木',label+'系统','端榀明栿',
          '补齐山面圆槫的承托路径；隐蔽木材的斜率与断面为解释性尺寸。');
      }
    }
    // End hip frames: pairs of inclined ties support the hip-side purlins.
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const as=(sx>0?'南':'北')+(sz>0?'前':'后')+'山面斜架';
      straight([sx*12.6,P.bracketTop+.29,sz*4.41],
        [sx*hipX(dims.midPurlinZ),dims.midPurlinY-.16,sz*dims.midPurlinZ],.28,.32,
        as+' · 中槫斜撑','山面斜撑',as,'端榀明栿','支承庑殿侧坡中平槫，与山面梁架搭接。');
      straight([sx*12.6,dims.midPurlinY-.16,sz*3.65],
        [sx*P.ridgeHalf,dims.ridgePurlinY-.16,0],.26,.30,
        as+' · 脊端斜撑','脊端斜撑',as,'端榀草栿','从端榀向脊端收分的斜撑；用于说明庑殿山面荷载路径。');
    }
    if(externalSets!==22 || infillSets!==22 || innerSets!==14)
      throw Error('Timber placement plan count mismatch.');
    K.notes.push({module:'timber',parts:emitted,outerColumnSets:externalSets,
      intercolumnSets:infillSets,innerColumnSets:innerSets,types:tally,
      purlinDatums:dims,interpretation:'可拆卸解释性梁架；斗栱卷杀、斗口和内部榫卯尺寸为参数化近似。',
      loadPath:'瓦椽 → 槫 → 叉手/草栿/令栱 → 昂/华栱/斗 → 柱；中央脊槫不设竖柱。'});
  };
})();
