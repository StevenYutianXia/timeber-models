/* Serialize the same geometry and two-stage part registry as the offline viewer. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const qa = path.join(root, 'qa', 'v4');
fs.mkdirSync(qa, {recursive: true});

const ctx = {console, performance, Float32Array, Uint16Array, Uint32Array, ArrayBuffer, TextDecoder, TextEncoder};
ctx.window = ctx;
ctx.self = ctx;
vm.createContext(ctx);
for (const file of [
  'vendor/three.min.js', 'contract.js', 'palette.js', 'geometry.js',
  'timber.js', 'roof.js', 'interior.js', 'joints.js', 'disassembly.js'
]) {
  // Bootstrap fresh IDs before rebuilding sampled connections after geometry edits.
  if (file === 'joints.js' && process.argv.includes('--without-joints')) continue;
  const code = fs.readFileSync(path.join(root, 'assets', file), 'utf8');
  vm.runInContext(code, ctx, {filename: file});
}
vm.runInContext(`
  api = createModelAPI();
  buildTimber(api, NANCHAN_PLAN);
  buildRoof(api, NANCHAN_PLAN);
  buildInterior(api, NANCHAN_PLAN);
  finishModelMaterials(api);
  registry = NanchanDisassembly.create(api.parts, NANCHAN_PLAN);
`, ctx);

const sourceList = JSON.parse(fs.readFileSync(path.join(root, 'references/v2/evidence.json'), 'utf8')).sources;
const sources = new Map(sourceList.map(source => [source.id, source]));
const recordFields = [
  'system', 'module', 'moduleKey', 'course', 'kind', 'evidenceId', 'evidenceLevel',
  'support', 'supportPart', 'direction', 'row', 'column', 'partType', 'layoutVersion'
];
const requiredFields = recordFields.filter(key => !['direction', 'row', 'column', 'supportPart'].includes(key));
const geometries = {};
const geometryKeys = new Map();
const ids = new Set();
let triangles = 0;

function vector(value, label) {
  const numbers = Array.isArray(value) ? Array.from(value) : value?.toArray?.();
  if (numbers?.length !== 3 || numbers.some(n => !Number.isFinite(n))) {
    throw Error('Invalid vector ' + label);
  }
  return numbers;
}

function geometryKey(buffer) {
  if (geometryKeys.has(buffer.uuid)) return geometryKeys.get(buffer.uuid);
  const key = 'g' + geometryKeys.size;
  const position = buffer.attributes.position;
  geometries[key] = {
    positions: Array.from(position.array),
    indices: buffer.index ? Array.from(buffer.index.array) : Array.from({length: position.count}, (_, i) => i),
    normals: Array.from(buffer.attributes.normal?.array || []),
    uv: Array.from(buffer.attributes.uv?.array || [])
  };
  geometryKeys.set(buffer.uuid, key);
  return key;
}

const parts = ctx.api.parts.map(part => {
  if (ids.has(part.id)) throw Error('Duplicate ID ' + part.id);
  ids.add(part.id);
  const record = ctx.registry.byId.get(part.id);
  if (!record) throw Error('Missing registry entry for ' + part.id);
  const meta = Object.fromEntries(recordFields.map(key => [key, record[key] ?? '']));
  for (const key of requiredFields) {
    if (!String(meta[key]).trim()) throw Error('Empty ' + key + ' for ' + part.id);
  }
  const source = sources.get(meta.evidenceId);
  if (!source?.url) throw Error('Unresolved evidence ' + meta.evidenceId);
  const geometry = geometryKey(part.geometry);
  triangles += geometries[geometry].indices.length / 3;
  const {layerOffset, spreadOffset} = ctx.registry;
  for (const delta of [layerOffset(part, 0), spreadOffset(part, 0)]) {
    if (Math.hypot(...vector(delta, part.id)) > 1e-7) throw Error('Nonzero rest offset at ' + part.id);
  }
  return {
    id: part.id, name: part.name, layer: part.layer, assembly: part.assembly, material: part.material, geometry,
    position: part.home.toArray(), quaternion: part.quaternion.toArray(), scale: part.scale.toArray(),
    description: part.description, evidence: part.evidence, ...meta, evidenceTitle: source.title, evidenceURL: source.url,
    connections: record.connections || [], anchor: vector(record.anchor, part.id),
    layerOffset: vector(layerOffset(part, 1), part.id), spreadOffset: vector(spreadOffset(part, 1), part.id)
  };
});
for (const part of parts) {
  for (const support of part.supportPart.split(',').map(s => s.trim()).filter(Boolean)) {
    if (!ids.has(support)) throw Error('Unresolved inferred support ID: ' + support);
  }
  for (const connection of part.connections) {
    if (!ids.has(connection.id) || !String(connection.relation || '').trim()) {
      throw Error('Invalid connection on ' + part.id + ': ' + JSON.stringify(connection));
    }
  }
}

const plan = ctx.NANCHAN_PLAN;
const summary = {
  parts: parts.length, geometries: geometryKeys.size, triangles,
  layers: Object.fromEntries(plan.layers.map(layer => [layer.id, parts.filter(part => part.layer === layer.id).length])),
  inferredSupportParts: parts.filter(part => part.supportPart).length,
  linkedParts: parts.filter(part => part.connections.length).length,
  connections: parts.reduce((count, part) => count + part.connections.length, 0),
  modules: new Set(parts.map(part => part.moduleKey)).size,
  courses: new Set(parts.map(part => part.course)).size
};
const inventory = parts.map(({geometry, quaternion, scale, description, ...record}) => ({
  ...record, assembly_quaternion_xyzw: quaternion, original_scale: scale
}));
fs.writeFileSync(path.join(__dirname, 'model-data.json'), JSON.stringify({plan, palette: ctx.NANCHAN_PALETTE, geometries, parts}));
fs.writeFileSync(path.join(root, 'qa', 'model-summary.json'), JSON.stringify(summary, null, 2));
fs.writeFileSync(path.join(qa, 'component-inventory.json'), JSON.stringify({
  schema: 'nanchan-part-inventory-v4', unit: 'metre', sourceAxes: 'Y up; +Z south',
  evidenceSources: sourceList.filter(source => parts.some(part => part.evidenceId === source.id)),
  stages: {
    assembled: 1, construction: 80, spread: 140,
    positions: '1: position; 80: position+layerOffset; 140: position+layerOffset+spreadOffset'
  }, summary, parts: inventory
}));
console.log(JSON.stringify(summary, null, 2));
