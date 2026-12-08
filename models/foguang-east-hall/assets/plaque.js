/* Photographed calligraphy and frame. Source, modifications and license travel with each mesh. */
(function () {
  'use strict';
  async function photoTexture(uri) {
    const image = new Image();
    image.src = uri;
    await image.decode();
    const texture = new THREE.Texture(image);
    texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    return texture;
  }

  function extrudePhotoMesh(kernel, key, mesh, depth, data) {
    const unit = data.metresPerPixel;
    const xs = mesh.vertices.map(p => p[0]);
    const ys = mesh.vertices.map(p => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const geometry = kernel.geometry('photographed-plaque-' + key, () => {
      const positions = [], uvs = [];
      function vertex(index, z) {
        const [x, y] = mesh.vertices[index];
        positions.push((x - cx) * unit, (cy - y) * unit, z);
        uvs.push(x / 800, 1 - y / 900);
      }
      for (const [a, b, c] of mesh.triangles) {
        vertex(a, depth); vertex(b, depth); vertex(c, depth);
        vertex(c, 0); vertex(b, 0); vertex(a, 0);
      }
      for (const [a, b] of mesh.boundary) {
        vertex(a, 0); vertex(b, 0); vertex(b, depth);
        vertex(a, 0); vertex(b, depth); vertex(a, depth);
      }
      const result = new THREE.BufferGeometry();
      result.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      result.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      result.computeVertexNormals();
      return result;
    });
    return {geometry, x: (cx - data.datum[0]) * unit, y: (data.datum[1] - cy) * unit};
  }

  window.buildPlaque = async function buildPlaque(kernel) {
    const data = window.FOGUANG_PLAQUE_PHOTO;
    const [atlas, substrate] = await Promise.all([photoTexture(data.atlas), photoTexture(data.substrate)]);
    const assembly = '当心间 · 佛光真容禪寺匾额';
    const centerY = 6.72, centerZ = 11.05, boardDepth = .12;
    const faceZ = centerZ + boardDepth / 2;
    const openingW = 320 * data.metresPerPixel, openingH = 500 * data.metresPerPixel;
    function add(geometry, material, position, name, type, support, info) {
      const metadata = {name, type, layer: 'walls', assembly, support, description: info,
        evidence: `原匾实拍轮廓与表面，Patrick20242023 摄于 2024-05-30，CC BY-SA 4.0。${data.credit.sourceURL}`,
        plaqueSource: data.credit};
      const p = kernel.add(geometry, material, position, null, null, metadata);
      // Keep the photographed colors consistent across reclaimed grain, lettering and frame.
      p.baseColor.setRGB(1, 1, 1);
    }
    function material(name, map) {
      const mat = new THREE.MeshStandardMaterial({color: 0xffffff, map, roughness: .94, metalness: 0});
      mat.name = name;
      mat.userData = {attribution: data.credit};
      return mat;
    }
    kernel.materials.plaqueSurface = material('原匾实拍 · 题字与雕框', atlas);
    kernel.materials.plaqueSubstrate = material('原匾木胎 · 题字下方补绘木纹', substrate);
    const board = kernel.geometry('photographed-plaque-wood-backing', () => {
      const geometry = kernel.box(openingW + .054, openingH + .054, boardDepth, .006).clone();
      const uv = [], position = geometry.attributes.position;
      for (let i = 0; i < position.count; i++) {
        uv.push(position.getX(i) / openingW + .5, position.getY(i) / openingH + .5);
      }
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      return geometry;
    });
    add(board, 'plaqueSubstrate', [0, centerY, centerZ], '佛光真容禪寺 · 匾心', '匾心', '背后挂架',
      '木胎正面的木缝及色泽取自实拍。被笔画遮住的位置用附近木纹补绘，移开字形可见。');
    const frame = extrudePhotoMesh(kernel, 'frame', data.frame, .083, data);
    add(frame.geometry, 'plaqueSurface', [frame.x, centerY + frame.y, faceZ - .059], '匾额卷云垂脚雕框', '雕框', '匾心',
      '沿原匾顶冠、侧缘与垂脚描形，框面采用原照云纹和残漆，厚度为展示设定。');
    for (const item of data.glyphs) {
      const glyph = extrudePhotoMesh(kernel, item.character, item, .009, data);
      add(glyph.geometry, 'plaqueSurface', [glyph.x, centerY + glyph.y, faceZ],
        `匾额题字「${item.character}」`, '匾额题字', '匾心', '逐字沿校正照片中的笔形描边，保留原有位置、残漆和笔画间的空处。九毫米为拆解展示厚度。');
    }
    for (const x of [-.54, .54]) add(kernel.box(.075, 1.9, .10, .005), 'timberDark', [x, 7.12, 10.945], '匾额背后挂架 ' + x, '挂架', '门上横披', '隐蔽挂架形制为推定。');
    for (const x of [-.54, .54]) add(kernel.box(.10, .12, 1.25, .005), 'timberDark', [x, 8.01, 10.43], '匾额上部悬挑挂梁 ' + x, '挂梁', '前檐罗汉枋', '挂梁与前檐构件浅嵌接。');
    kernel.notes.push({plaque: {text: '佛光真容禪寺', glyphs: 6, source: data.credit, reliefDepthM: .009}});
  };
})();
