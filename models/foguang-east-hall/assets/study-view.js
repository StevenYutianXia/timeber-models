/* A study only adds display transforms. Manual edits always stay on the registered part. */
window.createFoguangStudy = function ({K, camera, controls, renderer, selectPart, redraw, frameParts, onEnter, onExit, setHallSpread, returnToHall}) {
  const el = id => document.getElementById(id);
  const modes = window.foguangStudyModes();
  const selector = el('study-scope'), filter = el('study-type');
  for (const [id, mode] of Object.entries(modes)) selector.add(new Option(mode.label, id));
  let state = null;
  function updateDock() {
    const mode = state && modes[state.id];
    selector.value = state?.id || '';
    el('study-types').hidden = !state;
    el('scatter-row').hidden = !!mode && !mode.scatter;
    el('operation-label').textContent = mode ? (mode.scatter ? '分层揭开' : '构件展开') : '构造分层';
    el('explode-hint').textContent = mode?.hint || '构造分层拉开上下层，同层散开拉开平面内的邻件';
    el('study-count').textContent = state ? `${state.parts.length.toLocaleString()} 件` : '';
    const lift = state ? state.lift : K.explosion * 100;
    const spread = state ? state.spread : K.hallSpread * 100;
    el('explode').value = lift;
    el('explode-output').innerHTML = `${Math.round(lift)}<span>%</span>`;
    el('scatter').value = spread;
    el('scatter-output').textContent = `${Math.round(spread)}%`;
  }
  function leave() {
    if (!state) return;
    K.studyOffsets.clear(); K.solo = null; state = null; updateDock();
    onExit();
  }
  function setFilter(type, fit=true) {
    if (!state) return;
    state.type = [...filter.options].some(o=>o.value === type) ? type : '';
    filter.value = state.type;
    K.solo = p => state.ids.has(p.id) && (!state.type || p.type === state.type);
    selectPart(null); K.update();
    if (fit) frameParts(state.parts);
    redraw();
  }
  function apply(lift, spread, fit=true) {
    if (!state) return;
    state.lift = Math.min(100, Math.max(0,lift || 0));
    state.spread = Math.min(100, Math.max(0,spread || 0));
    for (const rec of state.vectors) {
      const v = rec.delta.copy(rec.lift).multiplyScalar(state.lift / 100);
      if (rec.scatter) v.addScaledVector(rec.scatter, state.spread / 100);
      K.studyOffsets.set(rec.part.id, v); K.updatePart(rec.part);
    }
    updateDock(); if (fit) frameParts(state.parts);
    redraw();
  }
  function enter(id, options={}) {
    if (!id) {returnToHall();return;}
    if (!Object.hasOwn(modes,id)) throw Error('未知的拆解范围');
    leave();
    const mode = modes[id], parts = mode.parts(K);
    if (!parts.length) throw Error('未找到该组构件');
    onEnter();
    state = {id, parts, ids:new Set(parts.map(p=>p.id)), type:'', lift:0, spread:0,
      vectors:parts.map(p=>({part:p,lift:mode.lift(p,parts),scatter:mode.scatter?.(p,parts),delta:new THREE.Vector3()}))};
    K.hidden.clear(); K.section=false; el('section').checked=false;
    filter.replaceChildren(new Option('全部构件',''));
    const types = new Map();
    for (const p of parts) types.set(p.type,1+(types.get(p.type)||0));
    for (const [type,n] of types) filter.add(new Option(`${type} · ${n}`,type));
    el('view-label').textContent = mode.label; el('mode-label').textContent = '局部拆解';
    el('return-wrap').hidden=false;
    document.querySelectorAll('[data-view]').forEach(b=>b.classList.remove('active'));
    controls.target.set(0,0,0); camera.position.fromArray(mode.dir).multiplyScalar(12); controls.update();
    camera.userData.view='study';
    setFilter(options.type || '',false); apply(options.lift ?? 0,options.spread ?? 0);
  }
  selector.addEventListener('change',()=>enter(selector.value));
  filter.addEventListener('change',()=>setFilter(filter.value));
  el('scatter').addEventListener('input',e=>{
    if (state) apply(state.lift,+e.target.value);
    else setHallSpread(+e.target.value);
  });
  updateDock();
  return {enter,leave,apply,setFilter,syncDock:updateDock,get active(){return state;},snapshot:()=>state?{id:state.id,type:state.type,lift:state.lift,spread:state.spread}:null};
};
