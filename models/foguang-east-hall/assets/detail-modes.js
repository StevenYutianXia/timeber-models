/* Local assembly studies reuse the hall's registered parts at their installed positions. */
(function () {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const sumCenter = parts => {
    const b = new THREE.Box3();
    for (const p of parts) b.expandByPoint(p.base);
    return b.getCenter(new THREE.Vector3());
  };
  function doorOffset(p, parts) {
    const c = sumCenter(parts), x = p.base.x - c.x;
    switch (p.type) {
      case '门板': return V(x * .8, 0, 0);
      case '门梃': return V(Math.sign(x) * .94, 0, .28);
      case '门带': return V(x, (p.base.y - c.y) * .22, -1.05);
      case '门钉': return V(x * .8, (p.base.y - c.y) * .14, .82);
      case '环座垫片': return V(.10, .19, .48);
      case '环座销': return V(.18, .29, .78);
      case '门环系环': return V(.25, .21, 1.07);
      case '门环': return V(.35, 0, 1.42);
      default: return V(0, 0, 0);
    }
  }
  function statueOffset(p) {
    // Separate interpretive sculptural regions; accessory parts follow their body region.
    const type = p.type;
    if (type.startsWith('背光')) return V(0, .2, -2.6);
    if (['面部','颈部','耳部','面部彩绘','螺发','发髻'].includes(type)) return V(0, 1.9, .14);
    if (type === '莲瓣' || type === '莲座') return V(0,-.8,0);
    if (['手部','手指','袈裟袖'].includes(type)) {
      const side = p.name.includes('左') ? -1 : 1;
      return V(side * (type === '袈裟袖' ? 1.18 : 1.9),.4,.65);
    }
    if (['袈裟','袈裟领襟','衣领','衣褶'].includes(type)) return V(0,.25,1.78);
    return V(0,0,0);
  }
  function plaqueOffset(p) {
    if (p.type === '匾额题字') return V(p.base.x * 1.8,(p.base.y - 6.72) * .70,1.45);
    if (p.type === '雕框') return V(0,.4,.84);
    if (p.type === '挂架') return V(Math.sign(p.base.x) * .28,0,-.55);
    if (p.type === '挂梁') return V(Math.sign(p.base.x) * .28,.45,-.85);
    return V(0,0,0);
  }
  const member = name => K => K.parts.filter(p => p.assembly === name);
  window.foguangStudyModes = function () {
    const roof = window.FoguangRoofDetail, inner = window.FoguangInnerDetail, timber = window.FoguangTimberDetail;
    return {
      eave: {label:'檐口瓦作', hint:'沿坡看椽、望板、瓦泥和仰覆瓦的搭接', parts:roof.sample, lift:roof.lift, scatter:roof.scatter, dir:[.64,.38,1]},
      roof: {label:'四坡屋面', hint:'四坡分别揭层，沿坡面拉开相邻瓦件', parts:roof.all, lift:roof.lift, scatter:roof.scatter, dir:[.76,.65,1]},
      bracket: {label:'柱头铺作', hint:'从栌斗往上看华栱、泥道栱和下昂', parts:timber.bracket, lift:timber.offset, dir:[.68,.44,1]},
      frame: {label:'一榀梁架', hint:'沿梁栿、叉手向上追到脊槫', parts:timber.frame, lift:timber.offset, dir:[1,.48,.65]},
      ceiling: {label:'平闇格架', hint:'揭开嵌板，查看格条和下面的承枋', parts:inner.ceiling, lift:inner.offset, dir:[.77,.77,1]},
      altar: {label:'佛坛台身', hint:'移开坛面与沿口，查看台身与承托', parts:inner.altar, lift:inner.offset, dir:[.72,.52,1]},
      door: {label:'当心间板门', hint:'从门钉、门板看到背面的门带', parts:member('西立面 第4间 板门 1'), lift:doorOffset, dir:[.85,.28,1]},
      sculpture: {label:'主尊彩塑', hint:'按莲座、袍身、头手及背光观察数字分件', parts:member('释迦牟尼佛形制示意'), lift:statueOffset, dir:[.68,.26,1]},
      plaque: {label:'原匾题字', hint:'取下雕框和六字，查看木胎及背后挂架', parts:member('当心间 · 佛光真容禪寺匾额'), lift:plaqueOffset, dir:[.67,.17,1]}
    };
  };
})();
