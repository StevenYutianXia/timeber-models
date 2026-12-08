/* Portable layout for the Nanchan Hall viewer. Stored edits are relative to the assembled pose. */
(function (root) {
  'use strict';

  const FORMAT = 'nanchan-hall-layout';
  const SCHEMA = 1;
  const MODEL_VERSION = '4.0.0';
  const MAX_TEXT_LENGTH = 8 * 1024 * 1024;
  const VIEWS = ['hero', 'front', 'back', 'side', 'top', 'interior', 'altar'];
  const MODES = ['material', 'structure', 'white'];

  function requireValue(condition, explanation) {
    if (!condition) throw new Error('布局文件：' + explanation);
  }

  function checkKeys(object, expected, label) {
    requireValue(object && typeof object === 'object' && !Array.isArray(object), label + '应为对象');
    requireValue(Object.keys(object).length === expected.length &&
      expected.every(key => Object.prototype.hasOwnProperty.call(object, key)), label + '的字段缺失或无法识别');
  }

  function number(value, min, max, label) {
    requireValue(Number.isFinite(value) && value >= min && value <= max, label + '数值超出范围');
    return value;
  }

  function boolean(value, label) {
    requireValue(typeof value === 'boolean', label + '应为布尔值');
    return value;
  }

  function tuple(value, size, limit, label) {
    requireValue(Array.isArray(value) && value.length === size, label + '维数错误');
    return Array.from(value, item => number(item, -limit, limit, label));
  }

  function oneOf(value, options, label) {
    requireValue(options.includes(value), label + '无法识别');
    return value;
  }

  function reference(value, keys, label) {
    requireValue(typeof value === 'string' && keys.has(value), label + '不存在');
    return value;
  }

  function optionalReference(value, keys, label) {
    return value === null ? null : reference(value, keys, label);
  }

  function references(values, keys, label) {
    requireValue(Array.isArray(values) && values.length <= keys.size, label + '数量错误');
    const items = Array.from(values, value => reference(value, keys, label));
    requireValue(new Set(items).size === items.length, label + '重复');
    return items;
  }

  // This non-secret fingerprint detects accidental cross-model imports. JS-generated UUIDs
  // differ upon reopening, so use named parts, assembled poses and actual geometry instead.
  function makeHash() {
    let first = 2166136261, second = 5381;
    function integer(value) {
      first = Math.imul(first ^ value, 16777619);
      second = Math.imul(second, 33) ^ value;
    }
    function string(value) {
      integer(value.length);
      for (let i = 0; i < value.length; i++) integer(value.charCodeAt(i));
    }
    function numericList(values, precision) {
      integer(values.length);
      for (const value of values) integer(Math.round(value * precision));
    }
    function digest() {
      return [first, second].map(value => (value >>> 0).toString(16).padStart(8, '0')).join('');
    }
    return {string, numericList, digest};
  }

  function partSignature(parts, plan, modules, registry) {
    const hash = makeHash();
    const geometryHashes = new WeakMap();
    function geometrySignature(geometry) {
      if (!geometryHashes.has(geometry)) {
        const meshHash = makeHash();
        // Quantise local coordinates to 10 µm to tolerate engine rounding differences.
        meshHash.numericList(geometry.attributes.position.array, 100000);
        meshHash.numericList(geometry.index ? geometry.index.array : [], 1);
        geometryHashes.set(geometry, meshHash.digest());
      }
      return geometryHashes.get(geometry);
    }
    for (const layer of plan.layers) {
      hash.string(layer.id);
      hash.numericList([layer.lift], 100000);
    }
    for (const key of Array.from(modules).sort()) hash.string(key);
    for (const part of parts) {
      for (const key of ['id', 'layer', 'assembly', 'name']) hash.string(part[key]);
      hash.numericList(part.home.toArray(), 100000);
      hash.numericList(part.quaternion.toArray(), 1000000);
      hash.numericList(part.scale.toArray(), 1000000);
      hash.string(geometrySignature(part.geometry));
      // A file also describes automatic unfolding. A changed module or trajectory
      // must invalidate saved viewing positions even when the rest pose is identical.
      if (registry?.byId) {
        hash.string(registry.byId.get(part.id).moduleKey);
        hash.numericList(registry.layerOffset(part, 1).toArray(), 100000);
        hash.numericList(registry.spreadOffset(part, 1).toArray(), 100000);
      }
    }
    return hash.digest();
  }

  function create(parts, plan, registry) {
    const ids = new Set(parts.map(part => part.id));
    requireValue(ids.size === parts.length, '模型构件编号重复');
    const layers = new Set(plan.layers.map(layer => layer.id));
    const groups = new Set(parts.map(part => part.assembly));
    const modules = new Set(registry ? registry.modules.keys() : []);
    const isolationKeys = new Set([...ids, ...groups]);
    const signature = partSignature(parts, plan, modules, registry);

    function readSettings(value) {
      checkKeys(value, ['explode', 'spread', 'hiddenLayers', 'assemblies', 'isolated', 'selected',
        'filter', 'view', 'mode', 'wire', 'grid', 'cut', 'tool', 'camera'], '查看设置');
      checkKeys(value.filter, ['query', 'layer', 'module', 'sample'], '筛选');
      checkKeys(value.camera, ['position', 'target', 'zoom'], '镜头');
      const {query, layer, module, sample} = value.filter;
      requireValue(typeof query === 'string' && query.length <= 512, '搜索文字无效或过长');
      const position = tuple(value.camera.position, 3, 10000, '相机位置');
      const target = tuple(value.camera.target, 3, 10000, '观察中心');
      requireValue(Math.hypot(...position.map((v, i) => v - target[i])) > .00001, '相机位置与观察中心重合');
      return {
        explode: number(value.explode, 0, 1, '分层展开'),
        spread: number(value.spread, 0, 1, '同层散开'),
        hiddenLayers: references(value.hiddenLayers, layers, '隐藏层'),
        assemblies: references(value.assemblies, groups, '展开组合'),
        isolated: optionalReference(value.isolated, isolationKeys, '单看对象'),
        selected: optionalReference(value.selected, ids, '选中构件'),
        filter: {query, layer: optionalReference(layer, layers, '筛选层'),
          module: optionalReference(module, modules, '筛选模块'),
          sample: oneOf(sample, [null, 'roof', 'bracket', 'statue'], '典型样段')},
        view: oneOf(value.view, VIEWS, '观察方向'),
        mode: oneOf(value.mode, MODES, '观察材质'),
        wire: boolean(value.wire, '线框开关'),
        grid: boolean(value.grid, '标尺开关'),
        cut: number(value.cut, 0, 100, '剖切'),
        tool: oneOf(value.tool, ['translate', 'rotate'], '选择工具'),
        camera: {position, target, zoom: number(value.camera.zoom, .02, 10000, '镜头缩放')}
      };
    }

    function readEdit(edit) {
      checkKeys(edit, ['id', 'offset', 'rotationOffset', 'hidden'], '构件编辑');
      const rotationOffset = tuple(edit.rotationOffset, 4, 1.000001, '旋转四元数');
      requireValue(Math.abs(Math.hypot(...rotationOffset) - 1) <= .00001, '旋转四元数应为单位长度');
      return {id: reference(edit.id, ids, '编辑构件'), offset: tuple(edit.offset, 3, 10000, '用户位移'),
        rotationOffset, hidden: boolean(edit.hidden, '构件显隐')};
    }

    function encode(settings) {
      const edits = [];
      for (const part of parts) {
        const offset = part.offset.toArray();
        const rotationOffset = part.rotationOffset.toArray();
        const unchanged = offset.every(v => v === 0) && rotationOffset.slice(0, 3).every(v => v === 0)
          && Math.abs(rotationOffset[3]) === 1 && part.hidden === false;
        if (!unchanged) edits.push(readEdit({id: part.id, offset, rotationOffset, hidden: part.hidden}));
      }
      const file = {format: FORMAT, schemaVersion: SCHEMA, modelVersion: MODEL_VERSION,
        partCount: parts.length, partSignature: signature, settings: readSettings(settings), edits};
      return JSON.stringify(file);
    }

    function decode(raw) {
      requireValue(typeof raw === 'string' && raw.length <= MAX_TEXT_LENGTH, '布局文件过大或不是 JSON 文本');
      let file;
      try {file = JSON.parse(raw);} catch {throw new Error('布局文件：JSON 语法无效');}
      checkKeys(file, ['format', 'schemaVersion', 'modelVersion', 'partCount', 'partSignature', 'settings', 'edits'], '文件');
      requireValue(file.format === FORMAT && file.schemaVersion === SCHEMA, '文件格式或布局版本不兼容');
      requireValue(file.modelVersion === MODEL_VERSION && file.partCount === parts.length && file.partSignature === signature,
        '模型版本或构件签名不匹配');
      const settings = readSettings(file.settings);
      requireValue(Array.isArray(file.edits) && file.edits.length <= parts.length, '编辑记录数量错误');
      const seen = new Set();
      const edits = file.edits.map(entry => {
        const edit = readEdit(entry);
        requireValue(!seen.has(edit.id), '构件编号重复：' + edit.id);
        seen.add(edit.id);
        return edit;
      });
      return {settings, edits};
    }
    return {encode, decode};
  }
  root.NanchanLayout = {create};
})(window);
