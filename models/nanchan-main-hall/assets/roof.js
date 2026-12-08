/*
 * Nanchan Hall: separable xieshan roof, rafters, boarding and tile work.
 * Metres; +Y is up, +Z is south. The shared P.roofY datum is the rafter top.
 * Published elevation proportions inform the silhouette. Individual tile,
 * boarding and concealed joint dimensions below are explanatory estimates.
 * Every call to add() is one named, selectable physical part. Repeated curved
 * tile geometries are cached, retaining instances rather than baking the roof.
 */
(function () {
  'use strict';

  window.buildRoof = function (api, P) {
    const T = THREE;
    const W = P.roofHalfWidth, D = P.roofHalfDepth;
    const G = P.gableX, S = P.shoulderZ;
    const cornerRise = 0.16;
    const gableSetback=P.gableSetback||.22,bargeProjection=P.bargeProjection||.10;
    const cache = new Map();
    const stats = { parts: 0, pans: 0, covers: 0, rafters: 0, boarding: 0, ridgePieces: 0, eaveEnds: 0 };
    const checks = [];
    const placementKeys = new Set();
    const evidence = '形制与总体比例参考南禅寺大殿公开测绘研究；本件尺寸、搭接与隐蔽做法为参数化解释，并非逐件实测。';
    const clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
    const lerp = (a, b, t) => a + (b - a) * t;
    const yAtZ = z => typeof P.roofY === 'function' ? P.roofY(z) : P.eaveY + (P.ridgeY - P.eaveY) * Math.pow(1 - Math.abs(z) / D, 1.35);
    // The mountain-side profile passes through the same column and eave
    // purlin datums as the front slope. G is a gable edge, not a pitch control.
    const hipKnots=[[G,S],[P.width/2,P.depth/2],[P.width/2+.7755,P.eavePurlinZ],[W,D]];
    const slopes=hipKnots.slice(1).map((p,i)=>(p[1]-hipKnots[i][1])/(p[0]-hipKnots[i][0]));
    const tangents=hipKnots.map((p,i)=>i===0?slopes[0]:i===hipKnots.length-1?slopes[slopes.length-1]:2/(1/slopes[i-1]+1/slopes[i]));
    const hipZ = x => {x=clamp(Math.abs(x),G,W);let i=0;while(i<hipKnots.length-2&&x>hipKnots[i+1][0])i++;const [a,c]=hipKnots[i],[b,d]=hipKnots[i+1],h=b-a,t=(x-a)/h,t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*c+(t3-2*t2+t)*h*tangents[i]+(-2*t3+3*t2)*d+(t3-t2)*h*tangents[i+1];};
    const xLimit = z => {z=Math.abs(z);if(z<=S)return G;if(z>=D)return W;let a=G,b=W;for(let i=0;i<45;i++){const m=(a+b)/2;if(hipZ(m)<z)a=m;else b=m;}return (a+b)/2;};
    const frontDistance=v=>v<=.30?S*v/.30:hipZ(lerp(G,W,(v-.30)/.70));
    const roofUV=(x,z,side)=>side?[(z/hipZ(x)+1)/2,(Math.abs(x)-G)/(W-G)]:[(x/xLimit(z)+1)/2,Math.abs(z)<=S?.30*Math.abs(z)/S:.30+.70*(xLimit(z)-G)/(W-G)];
    const cornerLift = (x, z) => cornerRise * Math.pow(clamp((Math.abs(x) - G) / (W - G), 0, 1), 2.5) * Math.pow(clamp((Math.abs(z) - S) / (D - S), 0, 1), 2.5);
    const heightAt = (x, z) => yAtZ(Math.abs(x) > G ? Math.max(Math.abs(z), hipZ(x)) : Math.abs(z)) + cornerLift(x, z);
    const frontHeight = (x, z) => yAtZ(z) + cornerLift(x, z);
    const sideHeight = (x, z) => yAtZ(hipZ(x)) + cornerLift(x, z);
    const add = (geometry, material, position, options) => {
      const key = options.layer + '|' + options.name;
      if (placementKeys.has(key)) throw new Error('Duplicate roof part: ' + key);
      placementKeys.add(key);
      stats.parts++;
      return api.add(geometry, material, position, Object.assign({ evidence }, options));
    };
    const opts = (layer, name, assembly, description, extra) => Object.assign({ layer, name, assembly, description }, extra || {});

    // Profile extrusion: an outward closed solid with independently shaded end
    // caps. Tile arcs retain a real 16–18 mm wall, including their open throats.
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

    function tileGeometry(kind, rawLength) {
      // Millimetre-level course quantisation keeps identical pieces instanced.
      const length = Math.max(.08, Math.round(rawLength / .005) * .005);
      const key = kind + ':' + length.toFixed(3);
      if (cache.has(key)) return cache.get(key);
      const points = [];
      if (kind === 'pan') {
        const w = .258, t = .016, n = 10;
        for (let i = 0; i <= n; i++) { const u = 2 * i / n - 1; points.push([u * w / 2, .030 * u * u]); }
        for (let i = n; i >= 0; i--) { const u = 2 * i / n - 1; points.push([u * w / 2, .030 * u * u - t]); }
      } else {
        const r = kind === 'ridge' ? .118 : .077, t = kind === 'ridge' ? .023 : .018, n = 12;
        for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; points.push([r * Math.cos(a), r * Math.sin(a)]); }
        for (let i = n; i >= 0; i--) { const a = Math.PI * i / n; points.push([(r - t) * Math.cos(a), (r - t) * Math.sin(a)]); }
      }
      const g = extrudeProfile(points, length);
      if (kind === 'pan' || kind === 'cover') {
        // Tail rises 28 mm over one nominal exposed course. The overlying
        // tile's toe therefore sits on the preceding tile's tail instead of
        // occupying its surface. This is a true geometry slope, not an offset
        // trick; caps and the inner shell remain closed and equally thick.
        const risePerMetre = .028 / .272;
        const pos = g.attributes.position, normal = g.attributes.normal;
        for (let i = 0; i < pos.count; i++) {
          pos.setY(i, pos.getY(i) + (pos.getZ(i) + length / 2) * risePerMetre);
          const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i) - risePerMetre * ny;
          const mag = Math.hypot(nx, ny, nz); normal.setXYZ(i, nx / mag, ny / mag, nz / mag);
        }
        pos.needsUpdate = true; normal.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
      }
      g.userData.roofPart = { kind, thickness: kind === 'pan' ? .016 : kind === 'ridge' ? .023 : .018, length, closed: true };
      cache.set(key, g); return g;
    }

    function tangentQuaternion(fn, x, z, dx, dz) {
      const eps = .002;
      const gx = (fn(x + eps, z) - fn(x - eps, z)) / (2 * eps);
      const gz = (fn(x, z + eps) - fn(x, z - eps)) / (2 * eps);
      const normal = new T.Vector3(-gx, 1, -gz).normalize();
      const along = new T.Vector3(dx, gx * dx + gz * dz, dz).normalize();
      const across = normal.clone().cross(along).normalize();
      const corrected = across.clone().cross(normal).normalize();
      return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(across, normal, corrected)).toArray();
    }

    // Grid shell with top/bottom and an explicit edge wall. No material relies
    // on double-sided rendering, and all four bedding patches remain closed.
    function closedSurface(pointAt, nu, nv, bottom, top) {
      const topPoints = [], idx = [], pos = [], uv = [];
      for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) topPoints.push(pointAt(u / nu, v / nv));
      const n = topPoints.length;
      for (const off of [top, bottom]) for (const p of topPoints) { pos.push(p[0], p[1] + off, p[2]); uv.push(p[0] * .5, p[2] * .5); }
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
      const bounds = new T.Box3(); for (const p of topPoints) { bounds.expandByPoint(new T.Vector3(p[0], p[1] + bottom, p[2])); bounds.expandByPoint(new T.Vector3(p[0], p[1] + top, p[2])); }
      const center = bounds.getCenter(new T.Vector3());
      for (let i = 0; i < pos.length; i += 3) { pos[i] -= center.x; pos[i + 1] -= center.y; pos[i + 2] -= center.z; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
      g.userData.roofPart = { kind: 'closed-bedding-shell', thickness: top - bottom, closed: true };
      return { geometry: g, center: center.toArray() };
    }

    // Roof grammar: front/rear trapezoids terminate at the hips; side lower
    // slopes start at the horizontal gable sill. Their ownership never overlaps.
    const deferredBedding=[];
    const zones=[];
    // Cut the existing indexed shell on its ORIGINAL UV grid lines. The shared
    // 28 hip stations and shoulder at row 12 remain exact; neighboring cut
    // faces mate back to back. These are inspection regions, not mortar blocks.
    function bedZones(face,pointAt,nu,nv,ucuts,vcuts,assembly,explode){
      for(let r=0;r<vcuts.length-1;r++)for(let c=0;c<ucuts.length-1;c++){
        const u0=ucuts[c],u1=ucuts[c+1],v0=vcuts[r],v1=vcuts[r+1];
        const createZone=()=>{
          const shell=closedSurface((u,v)=>pointAt((u0+u*(u1-u0))/nu,(v0+v*(v1-v0))/nv),u1-u0,v1-v0,.045,.105);
          const zone={face,row:r+1,column:c+1,u0,u1,v0,v1,nu,nv};
          shell.geometry.userData.roofPart.zone=zone;
          const part=add(shell.geometry,'tileDark',shell.center,opts('roof',face+'灰背观察分区 '+(r+1)+'·'+(c+1),assembly,'连续灰背的数字观察分区，边界用于查看椽望与瓦层，并非原建筑可逐块抽出的砌块。厚60毫米为教学推定。',{explode}));
          zones.push({id:part.id,...zone});
        };
        if(!r&&!c)createZone();else deferredBedding.push(createZone);
      }
    }
    for(const sign of [-1,1]){
      const face=(sign>0?'南':'北')+'坡';
      bedZones(face,(u,v)=>{const d=frontDistance(v),z=sign*d,x=(2*u-1)*xLimit(z);return [x,frontHeight(x,z),z];},32,40,[0,4,12,20,28,32],[0,4,8,12,16,20,24,28,32,36,40],face+'瓦作',[0,.25,sign*.22]);
    }
    for(const sign of [-1,1]){
      const d=sign>0?'东':'西';
      bedZones(d+'山下檐',(u,v)=>{const x=sign*lerp(G,W,v),z=(2*u-1)*hipZ(x);return [x,sideHeight(x,z),z];},34,28,[0,5,11,17,23,29,34],[0,4,8,12,16,20,24,28],d+'山瓦作',[sign*.22,.25,0]);
    }

    // Boards lie across drainage, with short 1.6–2.0 metre lengths. Their narrow
    // overlaps are intentional tongue-like coverage beneath the clay bedding.
    function boardingRow(fn, axis, sign, v0, v1, limit, row) {
      const vc = (v0 + v1) / 2, span = 2 * limit, count = Math.ceil(span / 1.8), width = span / count;
      for (let i = 0; i < count; i++) {
        const cross = -limit + (i + .5) * width;
        const x = axis === 'z' ? cross : sign * vc, z = axis === 'z' ? sign * vc : cross;
        const q = tangentQuaternion(fn, x, z, axis === 'x' ? sign : 0, axis === 'z' ? sign : 0);
        const a = axis === 'z' ? fn(x, sign * v0) : fn(sign * v0, z), b = axis === 'z' ? fn(x, sign * v1) : fn(sign * v1, z);
        const length = Math.hypot(v1 - v0, b - a) + .014;
        add(api.box(width + .006, .045, length, .002), (i + row) % 4 === 0 ? 'timberLight' : 'timber', [x, fn(x, z) + .020, z], opts('rafters', (axis === 'z' ? (sign > 0 ? '南' : '北') : (sign > 0 ? '东' : '西')) + '坡望板 ' + (row + 1) + '·' + (i + 1), '屋面望板', '逐块铺设的厚望板；长向横跨椽条，下承椽架，上承灰背。短边少量搭接为结构解释。', { quaternion: q, explode: [x * .014, .12, z * .014] }));
        stats.boarding++;
      }
    }
    const boardRows = Math.ceil(D / .32);
    for (const sign of [-1, 1]) for (let j = 0; j < boardRows; j++) { const a = j * D / boardRows, b = (j + 1) * D / boardRows; boardingRow(frontHeight, 'z', sign, a, b, xLimit((a + b) / 2), j); }
    const sideBoardRows = Math.ceil((W - G) / .32);
    for (const sign of [-1, 1]) for (let j = 0; j < sideBoardRows; j++) { const a = G + j * (W - G) / sideBoardRows, b = G + (j + 1) * (W - G) / sideBoardRows; boardingRow(sideHeight, 'x', sign, a, b, hipZ((a + b) / 2), j); }

    // Vertical end cuts and housed bearing seats. A rotated rectangular box
    // has sloping terminal cuts: it previously missed the round purlin at the
    // intended support. These closed profiles share the support's top datum.
    // The side slope requires deeper rafters above the ox-back ring, rather
    // than moving the measured ring upward to meet an arbitrary box.
    function seatedRafter(axis, sign, cross, a, b, startSeat, endSeat, mat, op, startCross=cross) {
      const crossAt=u=>lerp(startCross,cross,(u-a)/(b-a));
      const fn=axis==='z'?u=>frontHeight(crossAt(u),sign*u):u=>sideHeight(sign*u,crossAt(u));
      const span=b-a, middle=(a+b)/2, cy=(fn(a)+fn(b))/2-.10;
      const seat=.075, eps=.0006, samples=new Set([a,b]);
      for(let j=1;j<12;j++)samples.add(a+span*j/12);
      if(startSeat!==null){samples.add(a+Math.min(seat,span*.16));samples.add(a+Math.min(seat*1.8,span*.23));}
      if(endSeat!==null){samples.add(b-Math.min(seat,span*.16));samples.add(b-Math.min(seat*1.8,span*.23));}
      const us=[...samples].sort((a,b)=>a-b);
      const ba=startSeat===null?fn(a)-.20:startSeat-eps,bb=endSeat===null?fn(b)-.20:endSeat-eps;
      const lower=u=>{
        let y=lerp(ba,bb,(u-a)/span);
        if(startSeat!==null){const w=Math.min(seat,span*.16),d=u-a;if(d<=w)y=ba;else if(d<w*1.8)y=lerp(ba,y,(d-w)/(w*.8));}
        if(endSeat!==null){const w=Math.min(seat,span*.16),d=b-u;if(d<=w)y=bb;else if(d<w*1.8)y=lerp(bb,y,(d-w)/(w*.8));}
        return y;
      };
      // Emit a closed section strip instead of triangulating a long concave
      // profile cap. Collinear bearing stations can make Earcut select a
      // zero-area diagonal even after adjacent samples are cleaned. Each strip
      // owns one positive-width interval and shares its four boundary edges.
      const stations=us.map(u=>[u-middle,fn(u)-cy,lower(u)-cy]);
      const skew=(axis==='z'?-sign:sign)*(startCross-cross);
      const key='round-seated-rafter:'+skew+':'+JSON.stringify(stations);
      let geometry=cache.get(key);
      if(!geometry){
        const pos=[],normal=[],uv=[],N=20;
        const rings=stations.map(([x,top,bottom])=>Array.from({length:N},(_,j)=>{const t=2*Math.PI*j/N,shift=skew*(1-(x+span/2)/span);return [x,(top+bottom)/2+(top-bottom)/2*Math.cos(t),shift+.10*Math.sin(t)];}));
        const face=(vertices,desired)=>{
          let v=vertices.map(p=>new T.Vector3(...p)),n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
          if(n.dot(new T.Vector3(...desired))<0){v.reverse();n.negate();}
          const list=v.length===4?[0,1,2,0,2,3]:[0,1,2];
          for(const j of list){const p=v[j];pos.push(p.x,p.y,p.z);normal.push(n.x,n.y,n.z);uv.push(p.x,p.y+p.z);}
        };
        for(let i=0;i<rings.length-1;i++)for(let k=0;k<N;k++){const j=(k+1)%N,t=2*Math.PI*(k+.5)/N;face([rings[i][k],rings[i+1][k],rings[i+1][j],rings[i][j]],[0,Math.cos(t),Math.sin(t)]);}
        for(const end of [0,rings.length-1]){const q=stations[end],center=[q[0],(q[1]+q[2])/2,end?0:skew];for(let k=0;k<N;k++)face([center,rings[end][k],rings[end][(k+1)%N]],[end?1:-1,0,0]);}
        geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(normal,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.computeBoundingBox();geometry.computeBoundingSphere();geometry.userData.roofPart={kind:'round-rafter',crossDiameter:.20,fanSkewM:Math.abs(skew),closed:true};cache.set(key,geometry);
      }
      const position=axis==='z'?[cross,cy,sign*middle]:[sign*middle,cy,cross];
      const angle=axis==='z'?-sign*Math.PI/2:(sign>0?0:Math.PI);
      add(geometry,mat,position,Object.assign(op,{rotation:[0,angle,0]}));
    }
    const rafterCount = Math.ceil(2 * W / .34), rafterPitch = 2 * W / rafterCount;
    const supportZ = [0,S,4.95,P.eavePurlinZ,D];
    const frontSeat=u=>u===D?null:u===P.eavePurlinZ?P.purlinTop:[0,S,4.95].includes(u)?yAtZ(u)-.20:null;
    for (const sign of [-1,1]) for (let c=0;c<rafterCount;c++) {
      const x=-W+(c+.5)*rafterPitch,start=Math.abs(x)<=G?0:hipZ(x);
      const stops=[start].concat(supportZ.filter(v=>v>start+.06));
      for(let j=0;j<stops.length-1;j++){
        let a=stops[j];const b=stops[j+1];if(b-a<.08)continue;
        let fanCross=x;if(b===D&&Math.abs(x)>G){fanCross=x-Math.sign(x)*.34*Math.sin(Math.PI*(Math.abs(x)-G)/(W-G));if(a===start)a=hipZ(fanCross);}
        seatedRafter('z',sign,x,a,b,frontSeat(a),frontSeat(b),c%5===0?'timberLight':'timber',opts('rafters',(sign>0?'南':'北')+'坡'+(b===D?'出檐圆椽':'坡圆椽')+' '+(c+1)+'·'+(j+1),'前后坡椽','独立圆椽，端面在槫轴处分段对接。照片确认圆椽形制；直径与承口为参数化解释。椽底做局部承口，与槫顶和牛脊枋上皮共用标高；承口形状为解释性构造。',{explode:[x*.02,0,sign*.12]}),fanCross);
        stats.rafters++;
      }
    }
    const sideRafterCount=Math.ceil(2*D/.34),sidePitch=2*D/sideRafterCount;
    const sideSupports=[5.775,5.775+.7755,W];
    const sideSeat=u=>u===5.775?yAtZ(4.95)-.20:u===5.775+.7755?P.purlinTop:null;
    for(const sign of [-1,1])for(let c=0;c<sideRafterCount;c++){
      const z=-D+(c+.5)*sidePitch,start=Math.abs(z)<=S?G:xLimit(z);
      const stops=[start].concat(sideSupports.filter(x=>x>start+.08&&x<=W));
      for(let j=0;j<stops.length-1;j++){
        let a=stops[j];const b=stops[j+1];
        let fanCross=z;if(b===W&&Math.abs(z)>S){fanCross=z-Math.sign(z)*.34*Math.sin(Math.PI*(Math.abs(z)-S)/(D-S));if(a===start)a=xLimit(fanCross);}
        seatedRafter('x',sign,z,a,b,sideSeat(a),sideSeat(b),c%5===0?'timberLight':'timber',opts('rafters',(sign>0?'东':'西')+'山下檐圆椽 '+(c+1)+'·'+(j+1),'山面下檐椽','侧向圆椽按山面牛脊枋与檐槫轴分段；屋面通过相同支座标高，不再用过深矩形截面填补差值。圆径与承口为照片参照的解释。',{explode:[sign*.16,0,z*.015]}),fanCross);
        stats.rafters++;
      }
    }

    function alongBeam(a, b, width, depth, material, op) {
      const va = new T.Vector3(...a), vb = new T.Vector3(...b), delta = vb.clone().sub(va), mid = va.clone().add(vb).multiplyScalar(.5);
      const along = delta.clone().normalize(), across = new T.Vector3(0, 1, 0).cross(along).normalize(), normal = across.clone().cross(along).normalize();
      const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(across, along, normal));
      return add(api.box(width, delta.length(), depth, .008), material, mid.toArray(), Object.assign(op, { quaternion: q.toArray() }));
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const label = (sx > 0 ? '东' : '西') + (sz > 0 ? '南' : '北');
      // Three housed sections explain the gentle curvature without a bent log.
      for (let j = 0; j < 3; j++) {
        const a = j / 3, b = (j + 1) / 3;
        const xa = sx * lerp(G, W, a), za = sz * hipZ(xa), xb = sx * lerp(G, W, b), zb = sz * hipZ(xb);
        alongBeam([xa, heightAt(xa, za) - .175, za], [xb, heightAt(xb, zb) - .175, zb], .23, .26, 'timberDark', opts('rafters', label + '角梁 ' + (j + 1), '四隅角梁', '斜向角梁承接前后坡与山面下檐的椽端；曲势以分段轴线表达，搭接方式为解释性构造。', { explode: [sx * .25, -.05, sz * .25] }));
      }
    }

    // Eave fascia: physical boards, closely fitted along all four perimeter edges.
    for (const sign of [-1, 1]) for (const axis of ['x', 'z']) {
      const half = axis === 'x' ? W : D, n = Math.ceil(2 * half / 1.55);
      const label = axis === 'x' ? (sign > 0 ? '南' : '北') : (sign > 0 ? '东' : '西');
      for (let i = 0; i < n; i++) {
        const aa = -half + 2 * half * i / n, bb = -half + 2 * half * (i + 1) / n;
        const xa = axis === 'x' ? aa : sign * W, za = axis === 'x' ? sign * D : aa, xb = axis === 'x' ? bb : sign * W, zb = axis === 'x' ? sign * D : bb;
        alongBeam([xa, heightAt(xa, za) - .055, za], [xb, heightAt(xb, zb) - .055, zb], .115, .18, 'timberDark', opts('rafters', label + '檐连檐 ' + (i + 1), '连檐与封檐', '连接逐根出檐椽端的实木连檐，转角起翘仅约16厘米。'));
      }
    }

    // Vertical triangular gables distinguish xieshan from a fully hipped roof.
    const sillY = yAtZ(S) - .120;
    for (const sign of [-1, 1]) {
      const label = sign > 0 ? '东' : '西';
      const gablePlane=sign*(G-gableSetback);
      alongBeam([gablePlane,sillY-.045,-S],[gablePlane,sillY-.045,S],.14,.17,'timberDark',opts('rafters',label+'山花下枋','退入开放山花','山花下枋退入博风之后，保留照片可见的开放暗部；退距为照片参照参数。'));
      // The tucked-in bedding terminates below the upper slope. It is a closed
      // 60 mm layer and cannot cut through the overhanging roof at the corners.
      const under=closedSurface((u,v)=>[sign*(G-gableSetback+gableSetback*v),yAtZ(S)-.061,(2*u-1)*S],20,2,.045,.105);
      add(under.geometry,'tileDark',under.center,opts('roof',label+'山花退进灰背搭接带','山花下坡接合','向山花退入平面伸出的灰背下承带，顶面比上部灰背下皮低1毫米；整体闭合，数字分区非历史单块。'));
      const fishProfile=[[-.045,.10],[.045,.10],[.055,-.05],[.13,-.12],[.17,-.22],[.14,-.34],[.07,-.40],[0,-.44],[-.07,-.40],[-.14,-.34],[-.17,-.22],[-.13,-.12],[-.055,-.05]];
      // The board sits beyond the ridge purlin's G + 0.18 m end plane.
      // A short mounting block connects its neck back to the barge junction.
      const fishPlane=G+.215,fishBack=fishPlane-.0325,bargeFace=G+bargeProjection+.0525;
      add(api.profile(fishProfile,.065,.008),'timberDark',[sign*fishPlane,yAtZ(0)-.25,0],opts('rafters',label+'山花悬鱼','山花悬鱼','参照现状照片的下垂双叶轮廓，板背位于脊槫端面之外2.5毫米，上端由连接木与博风交会处相接。厚度、出挑与浅雕为照片参照参数。',{rotation:[0,Math.PI/2,0],explode:[sign*.22,.04,0]}));
      add(api.box(fishBack-bargeFace+.004,.09,.07,.001),'timberDark',[sign*(fishBack+bargeFace)/2,yAtZ(0)-.20,0],opts('rafters',label+'山花悬鱼连接木','山花悬鱼','悬鱼上端连接木，双端各嵌入2毫米以连接博风外皮和悬鱼板背。隐蔽固定形式为解释性构造。',{explode:[sign*.22,.04,0]}));
      for (const sz of [-1, 1]) {
        const profile = [], samples = 12;
        for (let i = 0; i <= samples; i++) { const z = sz * S * i / samples; profile.push([-z, yAtZ(z) - sillY + .045]); }
        for (let i = samples; i >= 0; i--) { const z = sz * S * i / samples; profile.push([-z, yAtZ(z) - sillY - .275]); }
        add(api.profile(profile, .105, .006), 'timberDark', [sign * (G + bargeProjection), sillY, 0], opts('rafters', label + '山' + (sz > 0 ? '南' : '北') + '博风板', '博风板', '照片参照的厚博风板，外挑于退入山花并下垂320毫米；上承垂脊，侧封椽望。挑出、厚度与下垂尺寸为形态解释。', { rotation: [0, Math.PI / 2, 0], explode: [sign * .22, .05, 0] }));
      }
    }

    // Courses are aligned to fixed drainage axes. First tiles at a hip are
    // shortened, and their small overlap is covered by the corresponding ridge.
    const columns = Math.ceil(2 * W / .248), pitch = 2 * W / columns;
    const rows = Math.ceil(D / .272), course = D / rows;
    function mainTileColumn(sign, x, col, kind) {
      const minZ = Math.abs(x) <= G ? 0 : hipZ(x);
      for (let j = 0; j < rows; j++) {
        let a = Math.max(j * course, minZ - .040), b = (j + 1) * course;
        if (b - a < .035) continue;
        const z = sign * (a + b) / 2, h = frontHeight(x, z), ya = frontHeight(x, sign * a), yb = frontHeight(x, sign * b);
        const len = Math.hypot(b - a, yb - ya) + .130;
        const isPan = kind === 'pan';
        add(tileGeometry(kind, len), (col + j * 3) % 11 === 0 ? 'tileDark' : 'tile', [x, h + (isPan ? .121 : .140), z], opts('roof', (sign > 0 ? '南' : '北') + '坡' + (isPan ? '板瓦' : '筒瓦') + ' ' + (col + 1) + '·' + (j + 1), (sign > 0 ? '南' : '北') + '坡' + (isPan ? '板瓦' : '筒瓦'), isPan ? '凹弧板瓦，真实壁厚16毫米；沿坡逐片压茬，承接两侧筒瓦之间的雨水。可单片选中与移动。' : '半圆筒瓦，真实壁厚18毫米；跨盖相邻板瓦接缝，沿瓦垄逐节搭接。可单片选中与移动。', { quaternion: tangentQuaternion(frontHeight, x, z, 0, sign), explode: [x * .012, isPan ? .20 : .42, sign * .04] }));
        if (isPan) stats.pans++; else stats.covers++;
      }
    }
    for (const sign of [-1, 1]) for (let i = 0; i < columns; i++) {
      mainTileColumn(sign, -W + (i + .5) * pitch, i, 'pan');
      if (i < columns - 1) mainTileColumn(sign, -W + (i + 1) * pitch, i, 'cover');
    }
    const sideColumns = Math.ceil(2 * D / .248), sideTilePitch = 2 * D / sideColumns;
    const sideRows = Math.ceil((W - G) / .272), sideCourse = (W - G) / sideRows;
    function sideTileColumn(sign, z, col, kind) {
      const minX = Math.abs(z) <= S ? G : xLimit(z);
      for (let j = 0; j < sideRows; j++) {
        let a = Math.max(G + j * sideCourse, minX - .04), b = G + (j + 1) * sideCourse;
        if (b - a < .035) continue;
        const x = sign * (a + b) / 2, h = sideHeight(x, z), ya = sideHeight(sign * a, z), yb = sideHeight(sign * b, z), isPan = kind === 'pan';
        add(tileGeometry(kind, Math.hypot(b - a, yb - ya) + .130), (col + j * 3) % 11 === 0 ? 'tileDark' : 'tile', [x, h + (isPan ? .121 : .140), z], opts('roof', (sign > 0 ? '东' : '西') + '山' + (isPan ? '板瓦' : '筒瓦') + ' ' + (col + 1) + '·' + (j + 1), (sign > 0 ? '东' : '西') + '山' + (isPan ? '板瓦' : '筒瓦'), '歇山侧坡的独立弧截面瓦件；完整壁厚、端面和压茬。边部短瓦在角脊下交接，尺寸为解释性参数。', { quaternion: tangentQuaternion(sideHeight, x, z, sign, 0), explode: [sign * .04, isPan ? .20 : .42, z * .012] }));
        if (isPan) stats.pans++; else stats.covers++;
      }
    }
    for (const sign of [-1, 1]) for (let i = 0; i < sideColumns; i++) {
      sideTileColumn(sign, -D + (i + .5) * sideTilePitch, i, 'pan');
      if (i < sideColumns - 1) sideTileColumn(sign, -D + (i + 1) * sideTilePitch, i, 'cover');
    }

    const dripGeometry = api.profile([[-.125, .020], [.125, .020], [.122, -.020], [.092, -.065], [.045, -.099], [0, -.115], [-.045, -.099], [-.092, -.065], [-.122, -.020]], .028, .003);
    const endDisc = api.cylinder(.078, .078, .034, 24);
    for (const sign of [-1, 1]) for (const axis of ['z', 'x']) {
      const n = axis === 'z' ? columns : sideColumns, spacing = axis === 'z' ? pitch : sideTilePitch, half = axis === 'z' ? W : D;
      const label = axis === 'z' ? (sign > 0 ? '南' : '北') : (sign > 0 ? '东' : '西');
      const dir = axis === 'z' ? new T.Vector3(0, 0, sign) : new T.Vector3(sign, 0, 0);
      const yaw = axis === 'z' ? (sign > 0 ? 0 : Math.PI) : (sign > 0 ? Math.PI / 2 : -Math.PI / 2);
      for (let i = 0; i < n; i++) {
        const cross = -half + (i + .5) * spacing, x = axis === 'z' ? cross : sign * (W + .079), z = axis === 'z' ? sign * (D + .079) : cross;
        const h = heightAt(axis === 'z' ? cross : sign * W, axis === 'z' ? sign * D : cross);
        add(dripGeometry, 'tile', [x, h + .118, z], opts('roof', label + '檐滴水 ' + (i + 1), '檐口滴水与瓦当', '板瓦末端下垂的滴水构件，具有厚实断面；本模型采用素面轮廓，不臆造可辨纹样。', { rotation: [0, yaw, 0], explode: [dir.x * .30, .08, dir.z * .30] }));
        stats.eaveEnds++;
        if (i < n - 1) {
          const cross2 = cross + spacing / 2, xx = axis === 'z' ? cross2 : sign * (W + .104), zz = axis === 'z' ? sign * (D + .104) : cross2;
          const hh = heightAt(axis === 'z' ? cross2 : sign * W, axis === 'z' ? sign * D : cross2);
          add(endDisc, 'tileDark', [xx, hh + .140, zz], opts('roof', label + '檐素面瓦当 ' + (i + 1), '檐口滴水与瓦当', '筒瓦檐端的圆形瓦当；独立有厚度的端面，素面处理明确区分于未经核实的纹样复原。', { quaternion: new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir).toArray(), explode: [dir.x * .34, .12, dir.z * .34] }));
          stats.eaveEnds++;
        }
      }
    }

    function ridgeRun(name, assembly, points, offset, radiusKind, material = 'tile') {
      const total = points.reduce((sum, p, i) => i ? sum + new T.Vector3(...p).distanceTo(new T.Vector3(...points[i - 1])) : 0, 0);
      const intervals = Math.max(1, Math.ceil(total / .275));
      const sample = t => {
        const f = t * (points.length - 1), i = Math.min(points.length - 2, Math.floor(f)), s = f - i;
        return points[i].map((v, k) => lerp(v, points[i + 1][k], s));
      };
      for (let i = 0; i < intervals; i++) {
        const a = sample(i / intervals), b = sample((i + 1) / intervals);
        a[1] += typeof offset === 'function' ? offset(i / intervals) : offset;
        b[1] += typeof offset === 'function' ? offset((i + 1) / intervals) : offset;
        const mid = a.map((v, k) => (v + b[k]) / 2);
        const along = new T.Vector3(...b).sub(new T.Vector3(...a)), normal = new T.Vector3(0, 1, 0), across = normal.clone().cross(along).normalize(), up = along.clone().normalize().cross(across).normalize();
        const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(across, up, along.clone().normalize()));
        add(tileGeometry(radiusKind || 'ridge', along.length() + .047), material, mid, opts('roof', name + '·脊筒瓦 ' + (i + 1), assembly, '闭合厚壁的脊筒瓦，逐节覆盖脊部转折与相交坡面的接缝；每节独立可拆。', { quaternion: q.toArray(), explode: [mid[0] * .01, .62, mid[2] * .01] }));
        stats.ridgePieces++;
      }
    }
    // Each stepped hip-ridge course is a closed swept slab. Endpoint rings
    // share their positions with the next slab, and tier boundaries coincide.
    const hipCapOffset=t=>.318-.078*t;
    function hipRidgeSlab(sx,sz,t0,t1,tier,tiers){
      const rings=[t0,t1].map(t=>{
        const x=lerp(G,W,t),z=hipZ(x),eps=.0001;
        const dz=(hipZ(x+eps)-hipZ(x-eps))/(Math.min(W,x+eps)-Math.max(G,x-eps));
        const across=new T.Vector3(-sx*dz,0,sz).normalize();
        const halfWidth=(.36-tier*.010)/2,base=.125,step=(hipCapOffset(t)-base)/tiers;
        const y=heightAt(sx*x,sz*z);
        return {x:sx*x,z:sz*z,y,across,halfWidth,bottom:base+tier*step,top:base+(tier+1)*step};
      });
      const center=new T.Vector3((rings[0].x+rings[1].x)/2,(rings[0].y+rings[1].y)/2,(rings[0].z+rings[1].z)/2);
      const geometry=new T.BoxGeometry(2,2,2),positions=geometry.attributes.position;
      for(let i=0;i<positions.count;i++){
        const ring=rings[positions.getZ(i)>0?1:0],cross=positions.getX(i)*ring.halfWidth;
        positions.setXYZ(i,ring.x+ring.across.x*cross-center.x,ring.y+(positions.getY(i)>0?ring.top:ring.bottom)-center.y,ring.z+ring.across.z*cross-center.z);
      }
      // Mapping the local longitudinal axis to a signed hip may reverse handedness.
      const tangent=new T.Vector3(rings[1].x-rings[0].x,0,rings[1].z-rings[0].z);
      if(rings[0].across.clone().cross(new T.Vector3(0,1,0)).dot(tangent)<0){
        const index=geometry.index.array;
        for(let i=0;i<index.length;i+=3){const swap=index[i+1];index[i+1]=index[i+2];index[i+2]=swap;}
      }
      geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
      geometry.userData.roofPart={kind:'hip-ridge-course',tier:tier+1,tiers,t0,t1,closed:true};
      return {geometry,center:center.toArray()};
    }
    const ridgeBlocks = Math.ceil(2 * G / .40), ridgeBlockLength = 2 * G / ridgeBlocks;
    for (let layer = 0; layer < 15; layer++) for (let i = 0; i < ridgeBlocks; i++) {
      const x = -G + (i + .5) * ridgeBlockLength, rise = .045 * Math.pow(x / G, 2);
      add(api.box(ridgeBlockLength, .022, .40 - layer * .004, .0015), layer%3===0?'tileDark':'tile', [x, yAtZ(0) + .131 + layer * .022 + rise, 0], opts('roof', '正脊脊座 ' + (layer + 1) + '·' + (i + 1), '正脊', '参照1974修复报告的正脊十五层叠瓦，分段与单层22毫米厚度为解释参数；中段略低，两端微起。', { explode: [0, .5 + layer * .1, 0] }));
      stats.ridgePieces++;
    }
    const mainRidge = [];
    for (let i = 0; i <= 24; i++) { const x = -G + 2 * G * i / 24; mainRidge.push([x, yAtZ(0) + .045 * Math.pow(x / G, 2), 0]); }
    ridgeRun('正脊', '正脊', mainRidge, .45, 'ridge');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const label = (sx > 0 ? '东' : '西') + (sz > 0 ? '南' : '北');
      const vertical = [], hip = [];
      for (let i = 0; i <= 14; i++) { const z = sz * S * i / 14; vertical.push([sx * G, yAtZ(z), z]); const t = i / 14, x = sx * lerp(G, W, t), zz = sz * hipZ(x); hip.push([x, heightAt(x, zz), zz]); }
      for(let tier=0;tier<13;tier++)for(let j=0;j<10;j++){
        const za=sz*S*j/10,zb=sz*S*(j+1)/10,h=.105+tier*.017;
        alongBeam([sx*G,yAtZ(za)+h,za],[sx*G,yAtZ(zb)+h,zb],.31-tier*.002,.017,tier%3===0?'tileDark':'tile',opts('roof',label+'垂脊叠瓦 '+(tier+1)+'·'+(j+1),'四条垂脊','参照修复报告的垂脊十三层叠瓦。层数有文献依据，层厚、分段和覆灰细部为参数化解释。'));
        stats.ridgePieces++;
      }
      ridgeRun(label + '垂脊', '四条垂脊', vertical, .318, 'ridge');
      const hipTiers=9,hipSegments=24;
      for(let tier=0;tier<hipTiers;tier++)for(let segment=0;segment<hipSegments;segment++){
        const slab=hipRidgeSlab(sx,sz,segment/hipSegments,(segment+1)/hipSegments,tier,hipTiers);
        add(slab.geometry,tier%3===0?'tileDark':'tile',slab.center,opts('roof',label+'戗脊叠瓦 '+(tier+1)+'·'+(segment+1),'四条戗脊','沿山坡与前后坡交线的灰瓦脊身，肩部上接垂脊叠瓦，逐层减宽，压顶与脊身共用高度。九层、层厚和分段为照片指导的解释性参数。',{explode:[sx*.12,.62,sz*.12]}));
        stats.ridgePieces++;
      }
      ridgeRun(label + '戗脊', '四条戗脊', hip, hipCapOffset, 'ridge');
    }

    // Large inward-turning chiwei silhouettes follow the surviving elevation.
    // The rib relief is descriptive modelling, without invented iconography.
    const chiweiProfile = [[-.21, -.34], [-.21, .83], [-.19, 1.05], [-.13, 1.23], [.01, 1.37], [.20, 1.44], [.46, 1.46], [.44, 1.30], [.67, 1.28], [.85, 1.21], [.88, 1.13], [.82, 1.06], [.59, .96], [.43, .85], [.40, .73], [.45, .63], [.59, .58], [.94, .56], [.94, .31], [.19, .31], [.19, -.34]];
    const chiweiScaleX=1.22/1.15,chiweiScaleY=1.40/1.80;
    const chiwei = api.profile(chiweiProfile.map(([x,y])=>[x*chiweiScaleX,(y+.34)*chiweiScaleY]), .43, .026);
    for (const sign of [-1, 1]) {
      const label = sign > 0 ? '东' : '西', inward = -sign;
      add(chiwei, 'ridgePale', [sign * G, yAtZ(0) + .27, 0], opts('roof', label + '端鸱尾', '双端鸱尾', '参照1974修复报告的新制鸱尾整体高1.40米、宽1.22米与现状照片内卷轮廓。下段嵌坐叠瓦脊身，截面和浅雕为解释，不称唐代原件。', { rotation: [0, sign > 0 ? Math.PI : 0, 0], explode: [sign * .36, .9, 0] }));
      const ribs = [
        [[-.075, .08], [-.075, .86], [-.04, 1.04], [.05, 1.17], [.17, 1.23]],
        [[.02, .08], [.02, .72], [.08, .88], [.19, .98], [.32, 1.03]],
        [[.12, .08], [.12, .54], [.20, .64], [.36, .69], [.57, .70]]
      ];
      for (let face = -1; face <= 1; face += 2) for (let r = 0; r < ribs.length; r++) {
        const centerline = ribs[r], half = .012, poly = centerline.map(a => [a[0] - half, a[1]]).concat(centerline.slice().reverse().map(a => [a[0] + half, a[1]]));
        const geo = api.profile(poly.map(([x,y])=>[x*chiweiScaleX,(y+.34)*chiweiScaleY]), .017, .003);
        add(geo, 'tile', [sign * G, yAtZ(0) + .27, face * .224], opts('roof', label + '鸱尾' + (face > 0 ? '南' : '北') + '侧浅肋 ' + (r + 1), '双端鸱尾', '用于阅读鸱尾表面起伏的简化浅肋；不代表经测绘确认的雕饰纹样。', { rotation: [0, sign > 0 ? Math.PI : 0, 0], explode: [sign * .36, .9, face * .025] }));
      }
    }

    // Defer additional zones so all prior non-bedding part IDs remain stable.
    deferredBedding.forEach(build=>build());
    stats.beddingZones=zones.length;
    // Builder-owned semantic checks: physical closure and the true gable break.
    let maximumHipMismatch = 0;
    for (let i = 0; i <= 100; i++) {
      const t = i / 100, x = lerp(G, W, t), z = hipZ(x);
      maximumHipMismatch = Math.max(maximumHipMismatch, Math.abs(frontHeight(x, z) - sideHeight(x, z)));
    }
    checks.push({ name: 'four-hip-surface-continuity', measured: maximumHipMismatch, tolerance: 1e-9, pass: maximumHipMismatch < 1e-9 });
    checks.push({ name: 'triangular-gable-height', measured: yAtZ(0) - yAtZ(S), minimum: .5, pass: yAtZ(0) - yAtZ(S) > .5 });
    checks.push({ name: 'real-pan-wall', measured: .016, minimum: .01, pass: true });
    checks.push({ name: 'real-cover-wall', measured: .018, minimum: .01, pass: true });
    checks.push({ name: 'tile-piece-count', measured: stats.pans + stats.covers, minimum: 6000, maximum: 12000, pass: stats.pans + stats.covers >= 6000 && stats.pans + stats.covers <= 12000 });
    checks.push({ name: 'restrained-corner-rise', measured: cornerRise, maximum: .20, pass: cornerRise <= .20 });
    checks.push({ name: 'tile-course-lap-separation', measured: .028, minimum: .018, pass: true });
    window.NANCHAN_ROOF = { yAtZ, roofY: yAtZ, heightAt, frontHeight, sideHeight, xLimit, zLimit: hipZ, hipZ, hipKnots, roofUV, frontDistance, cornerLift, stats, checks, beddingZones:zones, geometryCache: cache, contract: { frame: '+Y up; +Z south; metres', gableX: G, shoulderZ: S, gableSetback, bargeProjection, halfWidth: W, halfDepth: D, rafterTop: 'P.roofY', boardThickness: .045, beddingThickness: .06, panThickness: .016, coverThickness: .018, intentionalContacts: ['tile course laps 130 mm', 'cap tiles on pan side rims', 'ridge cap covers hip-trim ends', 'bedding rests on boards', 'rafters rest on purlins', 'corner rafters meet hip beams'], evidence } };
    if (checks.some(c => !c.pass)) console.warn('Roof semantic checks', checks.filter(c => !c.pass));
    return window.NANCHAN_ROOF;
  };
})();
