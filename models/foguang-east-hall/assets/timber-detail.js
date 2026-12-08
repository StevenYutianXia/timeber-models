/* West eave bracket and central transverse frame, composed from native model parts. */
(function () {
  'use strict';
  const bracketAssembly = '前檐第4柱柱头铺作';
  const frameAssembly = '第4榀横向梁架';
  const frameAxis = -2.52;
  const bracketPrefix = bracketAssembly + ' · ';
  const stages = new Map([
    ['栌斗',0], ['第一层泥道栱',1], ['第一跳华栱',2],
    ['里转第一交互斗',3], ['里转第一横栱',4], ['里转第二交互斗',5],
    ['里转第二横栱',6], ['昂尾托垫',8], ['里转承枋垫木',12],
    ['第一跳交互斗',3], ['第二跳华栱',4], ['第二跳交互斗',5],
    ['第二跳瓜子栱',6], ['第一昂座垫木',7], ['第二跳慢栱',8],
    ['第三跳第一下昂',8], ['第三跳昂头交互斗',9], ['第四跳第二下昂',10],
    ['第四跳令栱',11]
  ]);

  function bracketRank(part) {
    const key = part.name.slice(bracketPrefix.length);
    if (stages.has(key)) return stages.get(key);
    if (key.startsWith('第二跳下散斗')) return 7;
    if (key.startsWith('第二跳上散斗')) return 9;
    if (key.startsWith('第四跳承檐散斗')) return 12;
    throw Error('柱头样段有未定位构件：' + part.name);
  }

  function bracket(K) {
    return K.parts.filter(p => p.assembly === bracketAssembly);
  }

  function modelBounds(part) {
    const matrix = new THREE.Matrix4().compose(part.base, part.quaternion, part.scale);
    return part.geometry.boundingBox.clone().applyMatrix4(matrix);
  }

  function frame(K) {
    const bearings = new Set(['前','后'].map(side => side+'内槽第3柱铺作 · 向内第4跳交互斗'));
    return K.parts.filter(part => {
      if (part.assembly === frameAssembly) return !part.name.endsWith('乳栿');
      if (bearings.has(part.name)) return true;
      if (part.type !== '槫' || !/正脊脊槫|[前后]坡(上辅槫|中平槫)/.test(part.assembly)) return false;
      const bounds = modelBounds(part);
      return bounds.min.x < frameAxis && bounds.max.x > frameAxis;
    });
  }

  function frameRank(part) {
    if (part.type === '槫') return part.name.includes('正脊') ? 9 : part.name.includes('中平') ? 5 : 7;
    const ranks = {'交互斗':0,'月梁':1,'蜀柱':2,'托脚':2,'大斗':3,'草栿':4,
      '叠梁承托':5,'平梁':6,'叉手':7,'脊下垫木':8};
    return ranks[part.type];
  }

  function initialDisplacement(part, onBracket) {
    if (onBracket) {
      const name = part.name.slice(bracketPrefix.length);
      const out = (part.base.z-8.82)*.56;
      let cross = (part.base.x-frameAxis)*.72;
      // Rear-bearing timbers follow the inner lane; the two long ang tails take a parallel lane.
      if (name.startsWith('里转') || name.startsWith('昂尾')) cross -= .78;
      if (part.type === '下昂' || part.type === '昂座垫木') cross += .85;
      return new THREE.Vector3(cross, bracketRank(part)*.21, out);
    }
    const side = Math.sign(part.base.z);
    const forkSide = part.type === '叉手' ? side*.48 : 0;
    return new THREE.Vector3(part.type === '托脚' ? -.62 : part.type === '槫' ? .68 : 0,
      frameRank(part)*.38, part.base.z*.15 + forkSide);
  }

  const arrangements = new WeakMap();
  function plan(parts) {
    const onBracket = parts.every(p => p.assembly === bracketAssembly);
    const rank = onBracket ? bracketRank : frameRank;
    const ordered = parts.slice().sort((a,b) => rank(a)-rank(b) || a.base.y-b.base.y || a.id-b.id);
    const result = new Map(), placed = [];
    for (const part of ordered) {
      const step = initialDisplacement(part, onBracket);
      const box = modelBounds(part).translate(step);
      // A 4 cm clearance on each envelope gives at least 8 cm between the boxes at full spread.
      box.expandByScalar(.04);
      for (;;) {
        const overlap = placed.filter(b => b.intersectsBox(box));
        if (!overlap.length) break;
        const lift = Math.max(...overlap.map(b=>b.max.y)) - box.min.y + .001;
        step.y += lift;
        box.translate(new THREE.Vector3(0,lift,0));
      }
      placed.push(box);
      result.set(part,step);
    }
    return result;
  }

  function offset(part, parts) {
    if (!arrangements.has(parts)) arrangements.set(parts,plan(parts));
    return arrangements.get(parts).get(part).clone();
  }
  window.FoguangTimberDetail = {bracket, frame, offset};
})();
