/* Two-slope overhanging-gable (xuanshan) roof. All boards, bedding partitions,
 * pan/cap tiles and ridge members are individually registered closed solids. */
(function(){'use strict';window.buildPagodaRoofs=function(R,P){
 const T=THREE,start=R.parts.length,rr=P.roof,W=rr.eaveHalfWidth,D=rr.eaveHalfDepth,contacts=[];
 const evidence='白马寺大雄殿悬山灰瓦屋面参照实拍；弧线、隐蔽支承、瓦分件和脊饰轮廓为解释性推定，非测绘或逐纹样复刻。';
 const yAt=z=>rr.eaveY+(rr.ridgeY-rr.eaveY)*Math.pow(Math.max(0,1-Math.abs(z)/D),1.55);
 P.roofSurface=yAt;
 function add(name,g,pos,mat='wood',layer='rafter',rot=[0,0,0]){const p=R.part({name:'悬山屋面·'+name,geometry:g,position:pos,material:mat,category:['sheathing','rafter','gable','purlin','fascia'].includes(layer)?'rafters':'roof',level:3,rotation:rot,description:evidence});p.roofAssembly={face:pos[2]>=0?'south':'north',layer,outward:[0,0,Math.sign(pos[2])],observationPartition:layer==='bedding'};return p;}
 const box=(n,w,h,d,x,y,z,m='wood',layer='rafter',b=.005)=>add(n,R.box(w,h,d,b),[x,y,z],m,layer);
 const contact=(a,b,expectedGap=0)=>contacts.push({a:a.name,b:b.name,axis:'y',expectedGap,tolerance:.002,kind:'declared purlin support'});
    function extrudeProfile(input, length) {
      let p = input.map(a => new T.Vector2(a[0], a[1]));
      let area = 0;
      for (let i = 0; i < p.length; i++) area += p[i].x * p[(i + 1) % p.length].y - p[(i + 1) % p.length].x * p[i].y;
      if (area < 0) p.reverse();
      const positions = [], normals = [], uv = [], indices = [];
      const faceN = p.map((a, i) => { const b = p[(i + 1) % p.length]; return new T.Vector3(b.y - a.y, a.x - b.x, 0).normalize(); });
      const push = (x, y, z, n, u, v) => { const id = positions.length / 3; positions.push(x, y, z); normals.push(n.x, n.y, n.z); uv.push(u, v); return id; };
      for (let i = 0; i < p.length; i++) {
        const j = (i + 1) % p.length, a = p[i], b = p[j], fn = faceN[i];
        const prev = faceN[(i + p.length - 1) % p.length], next = faceN[j];
        const na = prev.dot(fn) > .72 ? prev.clone().add(fn).normalize() : fn;
        const nb = next.dot(fn) > .72 ? next.clone().add(fn).normalize() : fn;
        const ia = push(a.x, a.y, -length / 2, na, a.x * 4, 0);
        const ib = push(b.x, b.y, -length / 2, nb, b.x * 4, 0);
        const ic = push(b.x, b.y, length / 2, nb, b.x * 4, length * 4);
        const id = push(a.x, a.y, length / 2, na, a.x * 4, length * 4);
        indices.push(ia, ib, ic, ia, ic, id);
      }
      const tris = T.ShapeUtils.triangulateShape(p, []);
      for (const sign of [-1, 1]) {
        const ids = p.map(a => push(a.x, a.y, sign * length / 2, new T.Vector3(0, 0, sign), a.x * 4, a.y * 4));
        for (const tri of tris) {
          if (sign > 0) indices.push(ids[tri[0]], ids[tri[1]], ids[tri[2]]);
          else indices.push(ids[tri[2]], ids[tri[1]], ids[tri[0]]);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(indices); g.computeBoundingBox(); g.computeBoundingSphere();
      return g;
    }

    const closedCache=new Map();
    function closedSurface(pointAt, nu, nv, bottom, top) {
      const topPoints = [], idx = [], pos = [], uv = [];
      for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) topPoints.push(pointAt(u / nu, v / nv));
      const n = topPoints.length;
      for (const off of [top, bottom]) for (const p of topPoints) { pos.push(p[0], p[1] + (typeof off==='function'?off(p[0],p[2]):off), p[2]); uv.push(p[0] * .5, p[2] * .5); }
      const edgeMap = new Map();
      const triangle = (a, b, c) => {
        const pa = topPoints[a], pb = topPoints[b], pc = topPoints[c];
        const ny = (pb[2] - pa[2]) * (pc[0] - pa[0]) - (pb[0] - pa[0]) * (pc[2] - pa[2]);
        if (ny < 0) { const q = b; b = c; c = q; }
        idx.push(a, b, c, c + n, b + n, a + n);
        for (const pair of [[a, b], [b, c], [c, a]]) {
          const key = Math.min(pair[0], pair[1]) + ':' + Math.max(pair[0], pair[1]);
          if (edgeMap.has(key)) edgeMap.delete(key); else edgeMap.set(key, pair);
        }
      };
      for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const a = v * (nu + 1) + u, b = a + 1, d = a + nu + 1, c = d + 1; triangle(a, b, c); triangle(a, c, d); }
      for (const [a, b] of edgeMap.values()) idx.push(b, a, a + n, b, a + n, b + n);
      const bounds = new T.Box3(); for (const p of topPoints) { bounds.expandByPoint(new T.Vector3(p[0], p[1] + (typeof bottom==='function'?bottom(p[0],p[2]):bottom), p[2])); bounds.expandByPoint(new T.Vector3(p[0], p[1] + (typeof top==='function'?top(p[0],p[2]):top), p[2])); }
      const center = bounds.getCenter(new T.Vector3());
      for (let i = 0; i < pos.length; i += 3) { pos[i] -= center.x; pos[i + 1] -= center.y; pos[i + 2] -= center.z; }
      const shapeKey=nu+','+nv+':'+pos.map(v=>Math.round(v*1e5)).join(',');
      if(closedCache.has(shapeKey))return {geometry:closedCache.get(shapeKey),center:center.toArray()};
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const flat=g.toNonIndexed();flat.computeVertexNormals();flat.computeBoundingBox();flat.computeBoundingSphere();
      flat.userData.roofPart = { kind: 'closed-bedding-shell', thickness: typeof bottom==='function'?'fitted underside':top - bottom, closed: true };
      closedCache.set(shapeKey,flat);return { geometry: flat, center: center.toArray() };
    }

 // Stacked support datum: main side beams -> posts -> round purlins -> rafters.
 const stations=[-7.1,-5.3,-3.55,-1.8,0,1.8,3.55,5.3,7.1],purlins=[];
 for(const z of stations){
 const py=yAt(z)-.36,p=add('承椽圆檩 '+z,R.cylinder(.16,.16,W*2,24),[0,py,z],'darkWood','purlin',[0,0,Math.PI/2]);purlins.push(p);
 for(const x of [-11.4,-7.1,7.1,11.4]){
 const bottom=6.22,top=py-.16,h=top-bottom;
 if(h>.03){const post=box(`承檩短柱 ${x},${z}`,.26,h,.26,x,(bottom+top)/2,z,'wood','purlin');contact(post,p);
 const beam=R.parts.find(a=>a.name===`梁架·通进深主梁${x}`);if(beam)contact(beam,post);
 }else {const beam=R.parts.find(a=>a.name===`梁架·通进深主梁${x}`);if(beam)contact(beam,p,top-bottom);}
 }
 }
 // Seat each rafter against the actual 24-sided round-purlin skin. Only
 // the local bearing seat is cut; the upper datum and the 200 mm body remain.
 const circle=Array.from({length:13},(_,i)=>{const a=Math.PI*i/12;return {z:.16*Math.cos(a),y:.16*Math.sin(a)};}).sort((a,b)=>a.z-b.z);
 function purlinUpper(z){let y=-Infinity;for(const st of stations){const q=z-st;if(q<-.160001||q>.160001)continue;for(let k=0;k<12;k++)if(q>=circle[k].z-1e-7&&q<=circle[k+1].z+1e-7){const a=circle[k],b=circle[k+1],v=a.y+(b.y-a.y)*(q-a.z)/(b.z-a.z);y=Math.max(y,yAt(st)-.36+v);break;}}return y;}
 const seatBottom=(x,z)=>Math.max(-.20,purlinUpper(z)-yAt(z));
 function seatStations(a,b){const lo=Math.min(a,b),hi=Math.max(a,b),out=[];
 for(let j=0;j<=8;j++)out.push(lo+(hi-lo)*j/8);
 for(const st of stations)for(const v of circle){const z=st+v.z;if(z>lo+1e-6&&z<hi-1e-6)out.push(z);}
 out.sort((a,b)=>a-b);const unique=out.filter((x,i)=>!i||x-out[i-1]>1e-6),roots=[];
 for(let j=0;j<unique.length-1;j++){let a=unique[j],b=unique[j+1],fa=purlinUpper(a)-(yAt(a)-.20),fb=purlinUpper(b)-(yAt(b)-.20);if(Number.isFinite(fa)&&Number.isFinite(fb)&&fa*fb<0){for(let n=0;n<28;n++){const m=(a+b)/2,fm=purlinUpper(m)-(yAt(m)-.20);if(fa*fm<=0){b=m;fb=fm;}else{a=m;fa=fm;}}roots.push((a+b)/2);}}
 return unique.concat(roots).sort((a,b)=>a-b).filter((x,i,arr)=>!i||x-arr[i-1]>1e-5);
 }
 // Gable masonry reaches the rafter soffit; sloping timber boards overlay edges.
 for(const sx of [-1,1]){
 const profile=[[-7.1,5.45],[7.1,5.45]];for(let j=0;j<=32;j++){const z=7.1-j*14.2/32;profile.push([z,yAt(z)-.22]);}
 add((sx>0?'东':'西')+'山花·连续砖芯',R.extrude(profile,.40,.001),[sx*11.4,0,0],'wallRed','gable',[0,Math.PI/2,0]);
 for(const s of [-1,1])for(let j=0;j<20;j++){
 const z0=s*D*j/20,z1=s*D*(j+1)/20;
 const data=closedSurface((u,v)=>[sx*12.48+(u-.5)*.16,yAt(z0+(z1-z0)*v),z0+(z1-z0)*v],1,3,-.32,.055);
 add((sx>0?'东':'西')+`博风板${s}-${j+1}`,data.geometry,data.center,'darkWood','gable');
 }
 }
 // Roof layers have the same analytic boundary, with zero gap at interfaces.
 let boards=0,bedding=0,rafters=0,pans=0,covers=0;
 for(const s of [-1,1]){
 const label=s>0?'南':'北';
 for(const layer of ['sheathing','bedding']){
 const nx=layer==='sheathing'?23:12,nz=layer==='sheathing'?21:8;
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
 const x0=-W+2*W*i/nx,x1=-W+2*W*(i+1)/nx,z0=s*D*j/nz,z1=s*D*(j+1)/nz;
 const data=closedSurface((u,v)=>[x0+(x1-x0)*u,yAt(z0+(z1-z0)*v),z0+(z1-z0)*v],1,4,layer==='sheathing'?0:.045,layer==='sheathing'?.045:.10);
 add(label+(layer==='sheathing'?'坡·望板':'坡·灰背分区')+`${j+1}-${i+1}`,data.geometry,data.center,layer==='sheathing'?'wood':'tile',layer);layer==='sheathing'?boards++:bedding++;
 }
 }
 const nraf=82,stops=[0,1.8,3.55,5.3,7.1,D];
 for(let i=0;i<nraf;i++)for(let j=0;j<stops.length-1;j++){
 const x=-W+(i+.5)*2*W/nraf,z0=s*stops[j],z1=s*stops[j+1];
 const zs=seatStations(z0,z1);
 const data=closedSurface((u,v)=>{const z=zs[Math.round(v*(zs.length-1))];return [x+(u-.5)*.105,yAt(z),z];},1,zs.length-1,seatBottom,0);
 add(label+`坡·独立椽${i+1}-${j+1}`,data.geometry,data.center,'wood','rafter');rafters++;
 }
 box(label+'檐·连檐木',W*2,.14,.14,0,rr.eaveY-.11,s*D,'darkWood','fascia');
 // Tiles have closed arced sections. Each course follows the shared curve.
 const ncols=74,pitch=2*W/ncols,nrows=24,course=D/nrows;
 for(let row=0;row<nrows;row++){
 const startZ=row===0?.28:row*course-.009,endZ=(row+1)*course+.009,center=(startZ+endZ)/2,len=endZ-startZ;
 function tile(kind){
 const profile=[],segments=12,r=kind==='cap'?.092:pitch*.51,t=kind==='cap'?.018:.018;
 if(kind==='pan'){
 for(let k=0;k<=segments;k++){const u=2*k/segments-1;profile.push([u*r,.043*u*u]);}
 for(let k=segments;k>=0;k--){const u=2*k/segments-1;profile.push([u*r,.043*u*u-t]);}
 }else{
 // Follow the actual piecewise-linear pan crown at both feet, including
 // any pan vertex crossed by the 18 mm cap wall. This removes the former
 // constant-height 23 mm air gap, without inserting floating filler strips.
 const panR=pitch*.51;
 function footY(x){const local=Math.abs(x)-pitch/2,u=local/panR,f=(u+1)*segments/2,i=Math.max(0,Math.min(segments-1,Math.floor(f))),q=f-i,a=2*i/segments-1,b=2*(i+1)/segments-1;return .118+.043*(a*a*(1-q)+b*b*q);}
 const breaks=[];for(let k=0;k<=segments;k++){const x=pitch/2+panR*(2*k/segments-1);if(x>r-t+1e-8&&x<r-1e-8)breaks.push(x);}
 for(let k=0;k<=segments;k++){const a=k*Math.PI/segments,x=Math.cos(a)*r;profile.push([x,Math.sin(a)*r+footY(x)]);}
 for(const x of breaks.slice().reverse())profile.push([-x,footY(x)]);
 for(let k=segments;k>=0;k--){const a=k*Math.PI/segments,x=Math.cos(a)*(r-t);profile.push([x,Math.sin(a)*(r-t)+footY(x)]);}
 for(const x of breaks)profile.push([x,footY(x)]);
 }
 const g=extrudeProfile(profile,len),p=g.attributes.position,n=g.attributes.normal;
 for(let k=0;k<p.count;k++){
 const z=center+p.getZ(k),zClamp=Math.max(0,Math.min(D,z));
 const grad=zClamp>=D?0:-(rr.ridgeY-rr.eaveY)*1.55/D*Math.pow(1-zClamp/D,.55);
 p.setY(k,p.getY(k)+yAt(zClamp)-yAt(center));
 const nn=new T.Vector3(n.getX(k),n.getY(k),n.getZ(k)-grad*n.getY(k)).normalize();n.setXYZ(k,nn.x,nn.y,nn.z);
 }
 g.computeBoundingBox();return g;
 }
 const pan=tile('pan'),cap=tile('cap');
 // Verge caps have no outside pan. A closed lime-bedding strip returns over
 // the bargeboard; its top follows the very same pan-foot polygon as the cap.
 const panR=pitch*.51,foot=(x)=>{const q=(Math.abs(x)-pitch/2)/panR,f=(q+1)*6,i=Math.max(0,Math.min(11,Math.floor(f))),a=i/6-1,b=(i+1)/6-1;return .118+.043*(a*a*(1-f+i)+b*b*(f-i));};
 const breaks=[-.096,-.092,-.074,0,.074,.092,.096];for(let k=0;k<=12;k++){const x=pitch/2+panR*(k/6-1);if(x>0&&x<.096)breaks.push(-x,x);}breaks.sort((a,b)=>a-b);
 const profile=[[-.096,.045],[.096,.045],...breaks.slice().reverse().map(x=>[x,foot(x)])];
 const verge=extrudeProfile(profile,len),vp=verge.attributes.position,vn=verge.attributes.normal;
 for(let k=0;k<vp.count;k++){const z=Math.max(0,Math.min(D,center+vp.getZ(k))),grad=z>=D?0:-(rr.ridgeY-rr.eaveY)*1.55/D*Math.pow(1-z/D,.55);vp.setY(k,vp.getY(k)+yAt(z)-yAt(center));const n=new T.Vector3(vn.getX(k),vn.getY(k),vn.getZ(k)-grad*vn.getY(k)).normalize();vn.setXYZ(k,n.x,n.y,n.z);}verge.computeBoundingBox();
 for(const sx of [-1,1]){const v=add(label+`坡·${sx>0?'东':'西'}侧封边坐浆${row+1}`,verge,[sx*W,yAt(center),s*center],'tile','bedding',[0,s>0?0:Math.PI,0]);v.supportedBy=(sx>0?'东':'西')+'博风板与望板边缘';v.description+=' 封边坐浆为解释性支承，跨搭博风板，不将空隙藏成悬空筒瓦。';}

 for(let i=0;i<ncols;i++){
 add(label+`坡·板瓦${row+1}-${i+1}`,pan,[-W+(i+.5)*pitch,yAt(center)+.118,s*center],'tile','panTile',[0,s>0?0:Math.PI,0]);pans++;
 }
 for(let i=0;i<=ncols;i++){
 add(label+`坡·筒瓦${row+1}-${i+1}`,cap,[-W+i*pitch,yAt(center),s*center],'tile','capTile',[0,s>0?0:Math.PI,0]);covers++;
 }
 }
 for(let i=0;i<=ncols;i++){
 const x=-W+i*pitch;
 add(label+`檐·圆瓦当${i+1}`,R.cylinder(.096,.096,.032,20),[x,rr.eaveY+.15,s*(D+.018)],i%17===0?'paintGreen':'tile','eaveTile',[Math.PI/2,0,0]);
 const flower=new T.TorusGeometry(.054,.010,5,16);add(label+`檐·瓦当花心${i+1}`,flower,[x,rr.eaveY+.15,s*(D+.037)],'tile','eaveTile',[0,s>0?0:Math.PI,0]);
 }
 }
 // Broad decorated ridge; relief panels retain physical thickness and no coplanar paint.
 const ridgeY=rr.ridgeY+.12;
 for(const side of [-1,1]){const d=closedSurface((u,v)=>[-W+u*2*W,yAt(side*.28*v),side*.28*v],1,12,.10,(x,z)=>ridgeY-yAt(z));add((side>0?'南':'北')+'正脊·闭合坐浆承托',d.geometry,d.center,'tile','bedding');}

 box('正脊·连续脊座',W*2,.17,.42,0,ridgeY+.085,0,'tile','ridge');
 box('正脊·线脚下',W*2,.08,.53,0,ridgeY+.21,0,'tile','ridge');
 const np=42,pw=2*W/np;
 for(let i=0;i<np;i++){
 const x=-W+(i+.5)*pw;
 box(`正脊·浮雕板${i+1}`,pw-.012,.43,.29,x,ridgeY+.455,0,'tile','ridge');
 for(const s of [-1,1]){
 if(s===1&&[7,17,26,36].includes(i+1))continue; // Reserved for 2025 photograph-derived inscription panels.
 for(const y of [ridgeY+.27,ridgeY+.64])box(`正脊·板框${i+1}-${s}-${y}`,pw-.025,.025,.018,x,y,s*.153,'stone','ridge',.002);
 const ring=new T.TorusGeometry(.105,.018,8,24);add(`正脊·卷云环${i+1}-${s}`,ring,[x,ridgeY+.45,s*.162],'stone','ridge',[0,s>0?0:Math.PI,0]);
 for(let q=0;q<6;q++){const a=q*Math.PI/3;add(`正脊·花瓣${i+1}-${s}-${q}`,R.cylinder(.025,.025,.018,10),[x+Math.cos(a)*.16,ridgeY+.45+Math.sin(a)*.14,s*.153],'stone','ridge',[Math.PI/2,0,0]);}
 }
 }
 box('正脊·压顶',W*2+.10,.12,.43,0,ridgeY+.73,0,'tile','ridge');
 // Two photographed curled end finials: silhouette interpreted, fine dragon scales omitted.
 for(const s of [-1,1]){
 const poly=[[0,0],[.50,.05],[.63,.34],[.59,.67],[.41,.94],[.10,1.10],[-.12,1.01],[-.19,.81],[-.05,.67],[.15,.72],[.23,.84],[.34,.69],[.29,.46],[.08,.34],[-.06,.15]];
 add((s>0?'东':'西')+'脊端·卷尾吻轮廓',R.extrude(poly,.34,.012),[s*(W-.32),ridgeY+.49,0],'tile','ridge',[0,s>0?0:Math.PI,0]);
 for(const z of [-.181,.181]){add(`${s}脊吻·卷尾环${z}`,new T.TorusGeometry(.16,.025,6,24),[s*(W-.15),ridgeY+1.25,z],'stone','ridge');}
 }
 // Central round sun/jewel with fine rays, recognizable in the licensed 2019 image.
 add('正脊中央·宝珠圆盘',R.cylinder(.48,.48,.12,48),[0,ridgeY+1.03,0],'stone','ridge',[Math.PI/2,0,0]);
 for(let j=0;j<18;j++){const a=j/17*Math.PI,xa=Math.cos(a)*.468,ya=ridgeY+1.03+Math.sin(a)*.468,xb=Math.cos(a)*.72,yb=ridgeY+1.03+Math.sin(a)*.72;
 const p=R.beam('悬山屋面·宝珠光芒'+(j+1),'roof',3,[xa,ya,0],[xb,yb,0],.017,.017,'bronze',evidence);p.roofAssembly={face:'ridge',layer:'ridge',outward:[0,0,0]};}
 for(const s of [-1,1])add('宝珠·莲瓣'+s,R.extrude([[-.52,0],[-.35,-.20],[0,-.30],[.35,-.20],[.52,0],[0,-.13]],.17,.006),[0,ridgeY+.80,s*.16],'tile','ridge');
 P.roofAssemblyContracts={vergeCapFeet:{gap:0,tolerance:.0001,coverage:'both feet on all 96 verge caps'},vergeMortarBargeboard:{housing:[.005,.012],interpretation:'lime bedding housed over timber verge'},rafterPurlin:{gap:0,tolerance:.00012,bearing:'local cut seats; free clearance outside the seat is measured separately'},ridgeFaceRelief:{housing:.001,tolerance:.0002},ridgeInscriptionReservedPanels:[7,17,26,36]};
 P.roofDiagnostics={parts:R.parts.length-start,boards,bedding,rafters,pans,covers,contacts,shape:'two-slope xuanshan',purlinStations:stations,layerDatum:'rafter top = yAt; boarding 0..45mm; bedding 45..100mm; pan floor 100mm; cap feet conform to actual pan-section upper faces, including pan vertices',uncertainties:['屋面曲率、瓦作规格、梁柱节点为照片比例推定。','灰背为数字分区；脊饰仅按照片轮廓和层次作几何解释，未复刻每幅原雕。'],scope:'独立闭合层片、檩梁接口；另由audit-assembly-extended.mjs测量边筒瓦坐浆、椽底承檩面、正脊饰物、门窗及墙体接口。非全模型自交证明。',bearingSeat:'椽底按实际24边圆檩表面开局部承檩口，属解释性装配处理。'};
 return P.roofDiagnostics;
};})();
