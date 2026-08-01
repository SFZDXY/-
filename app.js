(function () {
  'use strict';

  var state = {
    roomW: 8,
    roomD: 6,
    roomH: 3,
    mode: 'reference',
    sourceImage: null,
    sourceDataUrl: '',
    floorPlanTexture: null,
    palette: null,
    defaultWallDef: null,
    defaultFloorDef: null,
    defaultCeilingDef: null,
    defaultSofaDef: null,
    defaultCurtainDef: null,
    currentCategory: '墙面',
    currentTarget: 'wall',
    selectedTarget: 'wall',
    day: true,
    autoRotate: true,
    generated: false,
    customMaterials: { '墙面': [], '地面': [], '布艺/家具': [], '金属/装饰': [] }
  };

  var scene, camera, renderer, controls, roomGroup, uidCounter = 0;
  var raycaster = new THREE.Raycaster();
  var pointer = new THREE.Vector2();

  function el(id) {
    return document.getElementById(id);
  }

  function makeCanvas(size) {
    var canvas = document.createElement('canvas');
    canvas.width = size || 512;
    canvas.height = size || 512;
    return canvas;
  }

  function drawNoise(ctx, base, colorA, colorB) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    for (var i = 0; i < 2200; i++) {
      var x = Math.random() * ctx.canvas.width;
      var y = Math.random() * ctx.canvas.height;
      var c = Math.random() > 0.5 ? colorA : colorB;
      ctx.fillStyle = c;
      ctx.globalAlpha = 0.03 + Math.random() * 0.04;
      ctx.fillRect(x, y, 1.4, 1.4);
    }
    ctx.globalAlpha = 1;
  }

  function drawWood(ctx) {
    var w = ctx.canvas.width;
    var h = ctx.canvas.height;
    ctx.fillStyle = '#b9784a';
    ctx.fillRect(0, 0, w, h);
    for (var y = 0; y < h; y += 7) {
      var lightness = 38 + Math.random() * 16;
      ctx.fillStyle = 'hsl(' + (22 + Math.random() * 8) + ',' + (45 + Math.random() * 12) + '%,' + lightness + '%)';
      ctx.globalAlpha = 0.18 + Math.random() * 0.2;
      ctx.fillRect(0, y, w, 3 + Math.random() * 4);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(72,39,18,0.28)';
    for (var i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.random() * w, 0);
      ctx.bezierCurveTo(Math.random() * w, h * 0.33, Math.random() * w, h * 0.66, Math.random() * w, h);
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
  }

  function drawDarkWood(ctx) {
    var w = ctx.canvas.width;
    var h = ctx.canvas.height;
    ctx.fillStyle = '#563722';
    ctx.fillRect(0, 0, w, h);
    for (var y = 0; y < h; y += 8) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(38,20,10,0.35)' : 'rgba(150,95,55,0.16)';
      ctx.globalAlpha = 0.35;
      ctx.fillRect(0, y, w, 2 + Math.random() * 5);
    }
    ctx.globalAlpha = 1;
  }

  function drawWallpaper(ctx) {
    var w = ctx.canvas.width;
    var h = ctx.canvas.height;
    drawNoise(ctx, '#e8e0d0', '#d9cdb8', '#f2ecdf');
    ctx.strokeStyle = 'rgba(160,140,110,0.45)';
    ctx.lineWidth = 1;
    for (var y = 0; y < h; y += 72) {
      for (var x = 0; x < w; x += 72) {
        ctx.strokeRect(x + 10, y + 10, 52, 52);
      }
    }
    ctx.fillStyle = 'rgba(130,105,75,0.22)';
    for (var i = 0; i < 60; i++) {
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  }

  function drawMarble(ctx) {
    var w = ctx.canvas.width;
    var h = ctx.canvas.height;
    ctx.fillStyle = '#f2f0eb';
    ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < 14; i++) {
      ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(142,132,118,0.22)' : 'rgba(180,171,158,0.2)';
      ctx.lineWidth = 1 + Math.random() * 3;
      ctx.beginPath();
      var x = Math.random() * w;
      var y = Math.random() * h;
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + (Math.random() - 0.5) * 80, y + (Math.random() - 0.5) * 100, x + (Math.random() - 0.5) * 100, y + (Math.random() - 0.5) * 80, x + (Math.random() - 0.5) * 160, y + (Math.random() - 0.5) * 160);
      ctx.stroke();
    }
  }

  function drawTile(ctx) {
    var w = ctx.canvas.width;
    var h = ctx.canvas.height;
    drawNoise(ctx, '#dce1e4', '#c8d0d5', '#eef2f4');
    ctx.strokeStyle = 'rgba(90,105,115,0.35)';
    ctx.lineWidth = 2;
    var tile = 128;
    for (var x = 0; x <= w; x += tile) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (var y = 0; y <= h; y += tile) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  function drawTerrazzo(ctx) {
    var w = ctx.canvas.width;
    var h = ctx.canvas.height;
    drawNoise(ctx, '#e6e1d7', '#cfc7b8', '#f4efe5');
    var colors = ['#9a8170', '#6e7f6d', '#b08c70', '#555f5e', '#d4b48a'];
    for (var i = 0; i < 900; i++) {
      ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
      ctx.globalAlpha = 0.22 + Math.random() * 0.25;
      var s = 1 + Math.random() * 4;
      ctx.fillRect(Math.random() * w, Math.random() * h, s, s);
    }
    ctx.globalAlpha = 1;
  }

  function drawMetal(ctx) {
    var w = ctx.canvas.width;
    var h = ctx.canvas.height;
    ctx.fillStyle = '#9ba2a8';
    ctx.fillRect(0, 0, w, h);
    for (var y = 0; y < h; y += 4) {
      var lightness = 54 + Math.random() * 18;
      ctx.fillStyle = 'hsl(' + (200 + Math.random() * 20) + ',8%,' + lightness + '%)';
      ctx.globalAlpha = 0.3;
      ctx.fillRect(0, y, w, 1 + Math.random() * 2);
    }
    ctx.globalAlpha = 1;
  }

  function textureFromCanvas(canvas, rx, ry) {
    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx || 1, ry || 1);
    tex.anisotropy = 4;
    return tex;
  }

  function textureFromImage(image, rx, ry) {
    var canvas = makeCanvas(1024);
    var ctx = canvas.getContext('2d');
    var ratio = Math.min(canvas.width / image.width, canvas.height / image.height);
    var w = Math.max(1, image.width * ratio);
    var h = Math.max(1, image.height * ratio);
    ctx.drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    return textureFromCanvas(canvas, rx, ry);
  }

  function colorCanvas(color, draw) {
    var canvas = makeCanvas(256);
    var ctx = canvas.getContext('2d');
    if (draw) {
      draw(ctx);
    } else {
      drawNoise(ctx, color, '#ffffff', '#222222');
    }
    return canvas;
  }

  function libDef(name, opts) {
    var def = {
      uid: 'lib-' + (uidCounter++),
      name: name,
      kind: opts.kind || 'color',
      color: opts.color || '#eeeeee',
      roughness: opts.roughness !== undefined ? opts.roughness : 0.9,
      metalness: opts.metalness !== undefined ? opts.metalness : 0,
      transparent: !!opts.transparent,
      opacity: opts.opacity !== undefined ? opts.opacity : 1,
      repeatX: opts.repeatX || 1,
      repeatY: opts.repeatY || 1,
      draw: opts.draw || null
    };
    var canvas = colorCanvas(def.color, def.draw);
    def.texture = def.draw ? textureFromCanvas(canvas, def.repeatX, def.repeatY) : null;
    def.swatch = canvas.toDataURL('image/png');
    return def;
  }

  var MATERIAL_LIB = {
    '墙面': [
      libDef('暖白乳胶漆', { color: '#f3eee4', roughness: 0.96 }),
      libDef('浅灰艺术漆', { color: '#d9d9d4', roughness: 0.95 }),
      libDef('米黄墙纸', { kind: 'texture', draw: drawWallpaper, roughness: 0.92, repeatX: 2, repeatY: 2 }),
      libDef('木饰面', { kind: 'texture', draw: drawWood, roughness: 0.78, repeatX: 2, repeatY: 1 }),
      libDef('大理石纹', { kind: 'texture', draw: drawMarble, roughness: 0.38, repeatX: 1, repeatY: 1 })
    ],
    '地面': [
      libDef('原木地板', { kind: 'texture', draw: drawWood, roughness: 0.8, repeatX: 3, repeatY: 3 }),
      libDef('深色木地板', { kind: 'texture', draw: drawDarkWood, roughness: 0.74, repeatX: 3, repeatY: 3 }),
      libDef('浅灰瓷砖', { kind: 'texture', draw: drawTile, roughness: 0.32, repeatX: 2, repeatY: 2 }),
      libDef('大理石地砖', { kind: 'texture', draw: drawMarble, roughness: 0.25, repeatX: 2, repeatY: 2 }),
      libDef('水磨石', { kind: 'texture', draw: drawTerrazzo, roughness: 0.45, repeatX: 2, repeatY: 2 })
    ],
    '布艺/家具': [
      libDef('米色布艺', { color: '#d9c5a8', roughness: 0.95 }),
      libDef('墨绿绒布', { color: '#35524a', roughness: 0.9 }),
      libDef('浅灰棉麻', { color: '#b8b8b0', roughness: 0.95 }),
      libDef('棕色皮革', { color: '#7b4b2a', roughness: 0.6 })
    ],
    '金属/装饰': [
      libDef('拉丝金属', { kind: 'texture', draw: drawMetal, color: '#9ba2a8', roughness: 0.3, metalness: 0.85, repeatX: 1, repeatY: 1 }),
      libDef('黑色金属', { color: '#2a2c2e', roughness: 0.45, metalness: 0.7 }),
      libDef('黄铜', { color: '#b5823c', roughness: 0.35, metalness: 0.9 }),
      libDef('玻璃', { color: '#bcd4d8', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.62 })
    ]
  };

  function getAllMaterialItems(category) {
    return MATERIAL_LIB[category].concat(state.customMaterials[category] || []);
  }

  function buildMeshMaterial(def, side) {
    var params = {
      roughness: def.roughness,
      metalness: def.metalness,
      transparent: def.transparent,
      opacity: def.opacity,
      side: side || THREE.FrontSide
    };
    if (def.kind === 'texture' && def.texture) {
      params.map = def.texture;
    } else {
      params.color = new THREE.Color(def.color);
    }
    return new THREE.MeshStandardMaterial(params);
  }

  function colorToCss(color) {
    return 'rgb(' + Math.round(color.r) + ',' + Math.round(color.g) + ',' + Math.round(color.b) + ')';
  }

  function lightenColor(c, amount) {
    return {
      r: Math.min(255, c.r + (255 - c.r) * amount),
      g: Math.min(255, c.g + (255 - c.g) * amount),
      b: Math.min(255, c.b + (255 - c.b) * amount)
    };
  }

  function samplePalette(image) {
    var canvas = makeCanvas(96);
    canvas.height = 72;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, 96, 72);
    var data = ctx.getImageData(0, 0, 96, 72).data;
    var total = { r: 0, g: 0, b: 0, n: 0 };
    var bottom = { r: 0, g: 0, b: 0, n: 0 };
    var top = { r: 0, g: 0, b: 0, n: 0 };
    var accent = { r: 0, g: 0, b: 0, score: -1 };
    for (var y = 0; y < 72; y++) {
      for (var x = 0; x < 96; x++) {
        var i = (y * 96 + x) * 4;
        var r = data[i];
        var g = data[i + 1];
        var b = data[i + 2];
        total.r += r; total.g += g; total.b += b; total.n++;
        if (y > 52) { bottom.r += r; bottom.g += g; bottom.b += b; bottom.n++; }
        if (y < 18) { top.r += r; top.g += g; top.b += b; top.n++; }
        var max = Math.max(r, g, b);
        var min = Math.min(r, g, b);
        var sat = max === 0 ? 0 : (max - min) / max;
        if (sat * (max + min) > accent.score) {
          accent.score = sat * (max + min);
          accent.r = r; accent.g = g; accent.b = b;
        }
      }
    }
    function avg(c) {
      return { r: Math.round(c.r / c.n), g: Math.round(c.g / c.n), b: Math.round(c.b / c.n) };
    }
    var totalAvg = avg(total);
    var bottomAvg = avg(bottom);
    var topAvg = avg(top);
    return {
      wall: avg({ r: totalAvg.r * 0.45 + accent.r * 0.55, g: totalAvg.g * 0.45 + accent.g * 0.55, b: totalAvg.b * 0.45 + accent.b * 0.55 }),
      floor: lightenColor(bottomAvg, 0.18),
      ceiling: lightenColor(topAvg, 0.62),
      accent: lightenColor(accent, 0.2)
    };
  }

  function defFromColor(name, color, roughness) {
    return {
      uid: 'pal-' + (uidCounter++),
      name: name,
      kind: 'color',
      color: colorToCss(color),
      roughness: roughness || 0.9,
      metalness: 0,
      transparent: false,
      opacity: 1,
      swatch: colorCanvas(color).toDataURL('image/png')
    };
  }

  function applyPaletteToDefaults() {
    var p = state.palette;
    if (!p) { return; }
    state.defaultWallDef = defFromColor('参考图墙面', p.wall, 0.92);
    state.defaultFloorDef = defFromColor('参考图地面', p.floor, 0.86);
    state.defaultCeilingDef = defFromColor('参考图天花', p.ceiling, 0.95);
    state.defaultSofaDef = defFromColor('参考图家具', p.accent, 0.9);
    state.defaultCurtainDef = defFromColor('参考图布艺', lightenColor(p.accent, 0.15), 0.92);
  }

  function resetDefaults() {
    state.defaultWallDef = MATERIAL_LIB['墙面'][0];
    state.defaultFloorDef = MATERIAL_LIB['地面'][0];
    state.defaultCeilingDef = libDef('白色天花', { color: '#f4f2ed', roughness: 0.95 });
    state.defaultSofaDef = MATERIAL_LIB['布艺/家具'][0];
    state.defaultCurtainDef = MATERIAL_LIB['布艺/家具'][2];
  }

  function initThree() {
    var container = el('threeContainer');
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
    renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xffffff, 0.85));
    var dir = new THREE.DirectionalLight(0xffffff, 1.15);
    dir.position.set(4, 8, 5);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    scene.add(dir);
    var point = new THREE.PointLight(0xffe7b8, 0.5, 16);
    point.position.set(0, 2.4, 0.8);
    scene.add(point);
    dir.name = 'dirLight';
    point.name = 'pointLight';
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.2;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI * 0.92;
    controls.autoRotate = state.autoRotate;
    controls.autoRotateSpeed = 0.8;
    scene.background = new THREE.Color('#e9f1f2');
    resetDefaults();
    buildRoom();
    resize();
    window.addEventListener('resize', resize);
    renderer.domElement.addEventListener('pointerdown', onCanvasPointerDown);
    animate();
  }

  function resize() {
    var container = el('threeContainer');
    var w = container.clientWidth || 800;
    var h = container.clientHeight || 600;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }

  function addPart(group, target, w, h, d, x, y, z, material) {
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.userData.target = target;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function buildRoom() {
    if (roomGroup) {
      scene.remove(roomGroup);
      roomGroup = null;
    }
    roomGroup = new THREE.Group();
    roomGroup.name = 'room';

    var W = state.roomW;
    var D = state.roomD;
    var H = state.roomH;

    var wallMat = buildMeshMaterial(state.defaultWallDef || MATERIAL_LIB['墙面'][0], THREE.DoubleSide);
    var ceilMat = buildMeshMaterial(state.defaultCeilingDef || MATERIAL_LIB['墙面'][0], THREE.DoubleSide);
    var floorMat;
    if (state.floorPlanTexture) {
      floorMat = new THREE.MeshStandardMaterial({ map: state.floorPlanTexture, roughness: 0.82, metalness: 0, side: THREE.FrontSide });
    } else {
      floorMat = buildMeshMaterial(state.defaultFloorDef || MATERIAL_LIB['地面'][0], THREE.FrontSide);
    }
    var baseMat = buildMeshMaterial(libDef('踢脚线', { color: '#5e5044', roughness: 0.7 }), THREE.FrontSide);

    addPart(roomGroup, 'floor', W + 0.2, 0.12, D + 0.2, 0, 0.06, 0, floorMat);
    addPart(roomGroup, 'ceiling', W, 0.1, D, 0, H + 0.05, 0, ceilMat);
    addPart(roomGroup, 'wall', W, H, 0.2, 0, H / 2, -D / 2 - 0.1, wallMat);
    addPart(roomGroup, 'wall', W, H, 0.2, 0, H / 2, D / 2 + 0.1, wallMat);
    addPart(roomGroup, 'wall', D, H, 0.2, -W / 2 - 0.1, H / 2, 0, wallMat);
    addPart(roomGroup, 'wall', D, H, 0.2, W / 2 + 0.1, H / 2, 0, wallMat);

    addPart(roomGroup, 'wall', W, 0.16, 0.08, 0, 0.08, -D / 2 - 0.14, baseMat);
    addPart(roomGroup, 'wall', W, 0.16, 0.08, 0, 0.08, D / 2 + 0.14, baseMat);
    addPart(roomGroup, 'wall', D, 0.16, 0.08, -W / 2 - 0.14, 0.08, 0, baseMat);
    addPart(roomGroup, 'wall', D, 0.16, 0.08, W / 2 + 0.14, 0.08, 0, baseMat);

    buildRug(W, D);
    buildSofa();
    buildCoffeeTable();
    buildTvUnit(W);
    buildLamp();
    buildPlant();
    buildCurtains(W, D, H);

    scene.add(roomGroup);
    camera.position.set(0, H * 0.72, Math.max(1.5, D * 0.42));
    controls.target.set(0, H * 0.45, 0);
    controls.update();
    state.generated = true;
    updateHud();
  }

  function buildRug(W, D) {
    var def = MATERIAL_LIB['布艺/家具'][0];
    var mat = buildMeshMaterial(def, THREE.FrontSide);
    var rugW = Math.min(4.4, W * 0.55);
    var rugD = Math.min(3.0, D * 0.5);
    addPart(roomGroup, 'rug', rugW, 0.06, rugD, -0.6, 0.13, 0.7, mat);
  }

  function buildSofa() {
    var sofaDef = state.defaultSofaDef || MATERIAL_LIB['布艺/家具'][0];
    var mat = buildMeshMaterial(sofaDef, THREE.FrontSide);
    var sofa = new THREE.Group();
    sofa.name = 'sofa';
    addPart(sofa, 'sofa', 2.2, 0.42, 1.0, 0, 0.4, 0, mat);
    addPart(sofa, 'sofa', 2.2, 0.72, 0.24, 0, 0.68, -0.38, mat);
    addPart(sofa, 'sofa', 0.26, 0.56, 1.0, -1.08, 0.56, 0, mat);
    addPart(sofa, 'sofa', 0.26, 0.56, 1.0, 1.08, 0.56, 0, mat);
    addPart(sofa, 'sofa', 1.8, 0.16, 0.82, 0, 0.56, -0.03, mat);
    sofa.position.set(-1.5, 0, 1.2);
    roomGroup.add(sofa);
  }

  function buildCoffeeTable() {
    var wood = libDef('胡桃木', { color: '#5f4634', roughness: 0.55 });
    var mat = buildMeshMaterial(wood, THREE.FrontSide);
    var table = new THREE.Group();
    table.name = 'table';
    addPart(table, 'table', 1.2, 0.06, 0.72, 0, 0.46, 0, mat);
    addPart(table, 'table', 0.06, 0.42, 0.06, -0.52, 0.23, -0.28, mat);
    addPart(table, 'table', 0.06, 0.42, 0.06, 0.52, 0.23, -0.28, mat);
    addPart(table, 'table', 0.06, 0.42, 0.06, -0.52, 0.23, 0.28, mat);
    addPart(table, 'table', 0.06, 0.42, 0.06, 0.52, 0.23, 0.28, mat);
    table.position.set(0.75, 0, 0.85);
    roomGroup.add(table);
  }

  function buildTvUnit(W) {
    var wood = libDef('哑光柜体', { color: '#3d4145', roughness: 0.68 });
    var mat = buildMeshMaterial(wood, THREE.FrontSide);
    var unit = new THREE.Group();
    unit.name = 'tv';
    addPart(unit, 'tv', Math.min(3, W * 0.38), 0.52, 0.42, 0, 0.3, 0, mat);
    var screenMat = buildMeshMaterial(libDef('屏幕', { color: '#0d1117', roughness: 0.3, metalness: 0.2 }), THREE.FrontSide);
    addPart(unit, 'tv', Math.min(2.6, W * 0.32), 1.32, 0.06, 0, 1.22, -0.2, screenMat);
    unit.position.set(0, 0, -state.roomD / 2 + 0.65);
    roomGroup.add(unit);
  }

  function buildLamp() {
    var metalMat = buildMeshMaterial(MATERIAL_LIB['金属/装饰'][1], THREE.FrontSide);
    var lamp = new THREE.Group();
    lamp.name = 'lamp';
    addPart(lamp, 'metal', 0.08, 1.45, 0.08, 0, 0.76, 0, metalMat);
    addPart(lamp, 'metal', 0.38, 0.22, 0.38, 0, 0.16, 0, metalMat);
    addPart(lamp, 'metal', 0.48, 0.16, 0.48, 0, 1.58, 0, metalMat);
    addPart(lamp, 'decor', 0.28, 0.2, 0.28, 0, 1.74, 0, buildMeshMaterial(libDef('灯罩', { color: '#e8d8b2', roughness: 0.9, transparent: true, opacity: 0.92 }), THREE.FrontSide));
    lamp.position.set(2.35, 0, 1.9);
    roomGroup.add(lamp);
  }

  function buildPlant() {
    var potMat = buildMeshMaterial(libDef('陶盆', { color: '#8a6a4e', roughness: 0.85 }), THREE.FrontSide);
    var leafMat = buildMeshMaterial(libDef('绿植', { color: '#3c6b46', roughness: 0.9 }), THREE.FrontSide);
    var plant = new THREE.Group();
    plant.name = 'plant';
    addPart(plant, 'decor', 0.5, 0.42, 0.5, 0, 0.23, 0, potMat);
    addPart(plant, 'decor', 0.72, 0.9, 0.72, 0, 0.88, 0, leafMat);
    plant.position.set(2.6, 0, -1.7);
    roomGroup.add(plant);
  }

  function buildCurtains(W, D, H) {
    var def = state.defaultCurtainDef || MATERIAL_LIB['布艺/家具'][2];
    var mat = buildMeshMaterial(def, THREE.FrontSide);
    var metalMat = buildMeshMaterial(MATERIAL_LIB['金属/装饰'][1], THREE.FrontSide);
    var cw = Math.min(1.15, W * 0.14);
    var ch = H * 0.74;
    var z = -D / 2 + 0.14;
    addPart(roomGroup, 'curtain', cw, ch, 0.08, -W / 2 + 0.9, H * 0.42, z, mat);
    addPart(roomGroup, 'curtain', cw, ch, 0.08, W / 2 - 0.9, H * 0.42, z, mat);
    addPart(roomGroup, 'metal', Math.min(W * 0.68, 5.2), 0.06, 0.06, 0, H * 0.82, z - 0.02, metalMat);
  }

  function selectTarget(target) {
    state.currentTarget = target;
    var select = el('targetSelect');
    if (select) { select.value = target; }
    updateHud();
  }

  function targetLabel(target) {
    var labels = {
      wall: '墙面',
      floor: '地面',
      ceiling: '天花板',
      sofa: '沙发',
      table: '茶几',
      tv: '电视柜',
      rug: '地毯',
      curtain: '窗帘',
      metal: '金属',
      decor: '装饰',
      all: '全部'
    };
    return labels[target] || target;
  }

  function updateHud() {
    var hud = el('selectionHud');
    if (hud) {
      hud.textContent = '当前对象：' + targetLabel(state.currentTarget);
    }
  }

  function applyMaterialToTarget(target, def) {
    if (!roomGroup) {
      toast('请先生成模型');
      return;
    }
    roomGroup.traverse(function (obj) {
      if (!obj.isMesh) { return; }
      if (target !== 'all' && obj.userData.target !== target) { return; }
      var side = (target === 'wall' || target === 'ceiling' || target === 'all') ? THREE.DoubleSide : THREE.FrontSide;
      obj.material = buildMeshMaterial(def, side);
      obj.material.needsUpdate = true;
    });
    toast('已应用到' + targetLabel(target));
  }

  function onCanvasPointerDown(event) {
    if (!roomGroup) { return; }
    var rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    var hits = raycaster.intersectObjects(roomGroup.children, true);
    if (hits.length) {
      var obj = hits[0].object;
      var target = obj.userData.target || obj.name || 'all';
      selectTarget(target);
    }
  }

  function renderMaterials() {
    var grid = el('matGrid');
    grid.innerHTML = '';
    var items = getAllMaterialItems(state.currentCategory);
    items.forEach(function (def) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mat-btn';
      btn.dataset.uid = def.uid;
      var swatch = document.createElement('span');
      swatch.className = 'swatch';
      swatch.style.backgroundImage = "url('" + def.swatch + "')";
      var name = document.createElement('span');
      name.className = 'mat-name';
      name.textContent = def.name;
      btn.appendChild(swatch);
      btn.appendChild(name);
      grid.appendChild(btn);
    });
  }

  function renderCategoryTabs() {
    var tabs = el('matCats');
    tabs.innerHTML = '';
    Object.keys(MATERIAL_LIB).forEach(function (cat) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-btn' + (cat === state.currentCategory ? ' active' : '');
      btn.textContent = cat;
      btn.addEventListener('click', function () {
        state.currentCategory = cat;
        renderCategoryTabs();
        renderMaterials();
      });
      tabs.appendChild(btn);
    });
  }

  function toast(message) {
    var box = el('toast');
    box.textContent = message;
    box.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () {
      box.classList.remove('show');
    }, 2200);
  }

  function setMode(mode) {
    state.mode = mode;
    el('btnModeReference').classList.toggle('active', mode === 'reference');
    el('btnModePlan').classList.toggle('active', mode === 'plan');
  }

  function readImageFile(file, callback) {
    var reader = new FileReader();
    reader.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        callback(img, e.target.result);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function updateRoomFromPlan() {
    var img = state.sourceImage;
    if (!img) { return; }
    var canvas = makeCanvas(256);
    canvas.height = 256;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, 256, 256);
    var data = ctx.getImageData(0, 0, 256, 256).data;
    var minX = 256, minY = 256, maxX = 0, maxY = 0, found = false;
    for (var y = 0; y < 256; y++) {
      for (var x = 0; x < 256; x++) {
        var i = (y * 256 + x) * 4;
        var lum = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
        if (lum < 180) {
          found = true;
          if (x < minX) { minX = x; }
          if (x > maxX) { maxX = x; }
          if (y < minY) { minY = y; }
          if (y > maxY) { maxY = y; }
        }
      }
    }
    var bw = found ? Math.max(0.5, maxX - minX) : 256;
    var bh = found ? Math.max(0.5, maxY - minY) : 256;
    var aspect = bw / bh;
    if (aspect >= 1) {
      state.roomW = 8;
      state.roomD = Math.min(6, Math.max(2.5, Math.round(8 / aspect * 10) / 10));
    } else {
      state.roomD = 6;
      state.roomW = Math.min(10, Math.max(2.5, Math.round(6 * aspect * 10) / 10));
    }
    el('roomW').value = state.roomW;
    el('roomD').value = state.roomD;
    el('roomWLabel').textContent = state.roomW.toFixed(1) + 'm';
    el('roomDLabel').textContent = state.roomD.toFixed(1) + 'm';
  }

  function generateModel() {
    if (state.sourceImage) {
      if (state.mode === 'plan') {
        state.floorPlanTexture = textureFromImage(state.sourceImage, 1, 1);
        updateRoomFromPlan();
        state.palette = samplePalette(state.sourceImage);
        applyPaletteToDefaults();
      } else {
        state.floorPlanTexture = null;
        state.palette = samplePalette(state.sourceImage);
        applyPaletteToDefaults();
      }
    } else {
      state.floorPlanTexture = null;
      state.palette = null;
      resetDefaults();
    }
    buildRoom();
    var note = el('generationNote');
    note.textContent = state.sourceImage
      ? '已生成 ' + state.roomW.toFixed(1) + 'm × ' + state.roomD.toFixed(1) + 'm × ' + state.roomH.toFixed(1) + 'm 模型'
      : '未上传图片，已生成默认样板间';
    toast(state.sourceImage ? '模型已生成' : '默认样板间已生成');
  }

  function captureImage() {
    if (!state.generated) {
      toast('请先生成模型');
      return;
    }
    var w = renderer.domElement.width;
    var h = renderer.domElement.height;
    renderer.setSize(1600, 1000, false);
    camera.aspect = 1600 / 1000;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    var dataUrl = renderer.domElement.toDataURL('image/png');
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    el('resultImage').src = dataUrl;
    el('resultPanel').classList.remove('hidden');
    window._resultUrl = dataUrl;
  }

  function bindUI() {
    var imageInput = el('imageInput');
    var uploadZone = el('uploadZone');
    var previewWrap = el('imagePreview');

    el('btnModeReference').addEventListener('click', function () { setMode('reference'); });
    el('btnModePlan').addEventListener('click', function () { setMode('plan'); });
    uploadZone.addEventListener('click', function () { imageInput.click(); });
    uploadZone.addEventListener('dragover', function (e) { e.preventDefault(); uploadZone.classList.add('drag'); });
    uploadZone.addEventListener('dragleave', function () { uploadZone.classList.remove('drag'); });
    uploadZone.addEventListener('drop', function (e) {
      e.preventDefault();
      uploadZone.classList.remove('drag');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        readImageFile(e.dataTransfer.files[0], showSourceImage);
      }
    });
    imageInput.addEventListener('change', function () {
      if (imageInput.files && imageInput.files[0]) {
        readImageFile(imageInput.files[0], showSourceImage);
      }
    });
    el('btnRemoveImage').addEventListener('click', function () {
      state.sourceImage = null;
      state.sourceDataUrl = '';
      imageInput.value = '';
      previewWrap.classList.add('hidden');
      uploadZone.classList.remove('hidden');
    });

    function showSourceImage(img, dataUrl) {
      state.sourceImage = img;
      state.sourceDataUrl = dataUrl;
      var preview = el('previewImage');
      preview.src = dataUrl;
      previewWrap.classList.remove('hidden');
      uploadZone.classList.add('hidden');
      toast('图片已导入');
    }

    el('btnGenerate').addEventListener('click', generateModel);
    el('roomW').addEventListener('input', function () {
      state.roomW = parseFloat(this.value);
      el('roomWLabel').textContent = state.roomW.toFixed(1) + 'm';
    });
    el('roomD').addEventListener('input', function () {
      state.roomD = parseFloat(this.value);
      el('roomDLabel').textContent = state.roomD.toFixed(1) + 'm';
    });
    el('roomH').addEventListener('input', function () {
      state.roomH = parseFloat(this.value);
      el('roomHLabel').textContent = state.roomH.toFixed(1) + 'm';
    });

    el('targetSelect').addEventListener('change', function () {
      state.currentTarget = this.value;
      updateHud();
    });
    el('btnPickTarget').addEventListener('click', function () {
      toast('点击 3D 场景中的任意部件');
    });

    el('matGrid').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-uid]');
      if (!btn) { return; }
      var uid = btn.dataset.uid;
      var def = null;
      Object.keys(MATERIAL_LIB).concat(Object.keys(state.customMaterials)).forEach(function (cat) {
        getAllMaterialItems(cat).forEach(function (item) {
          if (item.uid === uid) { def = item; }
        });
      });
      if (def) {
        applyMaterialToTarget(state.currentTarget, def);
      }
    });

    var materialInput = el('materialInput');
    el('btnUploadMaterial').addEventListener('click', function () { materialInput.click(); });
    materialInput.addEventListener('change', function () {
      if (!materialInput.files || !materialInput.files[0]) { return; }
      readImageFile(materialInput.files[0], function (img, dataUrl) {
        var def = {
          uid: 'custom-' + (uidCounter++),
          name: '自定义材质',
          kind: 'texture',
          texture: textureFromImage(img, 2, 2),
          swatch: dataUrl,
          roughness: 0.75,
          metalness: 0,
          transparent: false,
          opacity: 1
        };
        state.customMaterials[state.currentCategory].unshift(def);
        materialInput.value = '';
        renderMaterials();
        applyMaterialToTarget(state.currentTarget, def);
      });
    });

    el('btnAutoRotate').addEventListener('click', function () {
      state.autoRotate = !state.autoRotate;
      controls.autoRotate = state.autoRotate;
      this.classList.toggle('active', state.autoRotate);
    });
    el('btnDayNight').addEventListener('click', function () {
      state.day = !state.day;
      this.classList.toggle('active', !state.day);
      var hemi = scene.children.find(function (o) { return o.isHemisphereLight; });
      var dir = scene.getObjectByName('dirLight');
      var point = scene.getObjectByName('pointLight');
      if (hemi) { hemi.intensity = state.day ? 0.85 : 0.18; }
      if (dir) { dir.intensity = state.day ? 1.15 : 0.32; }
      if (point) { point.intensity = state.day ? 0.5 : 1.15; }
      scene.background = state.day ? new THREE.Color('#e9f1f2') : new THREE.Color('#0b1220');
      toast(state.day ? '日间模式' : '夜间模式');
    });

    el('btnScreenshot').addEventListener('click', captureImage);
    el('btnDownloadPng').addEventListener('click', function () {
      if (!window._resultUrl) { return; }
      var a = document.createElement('a');
      a.href = window._resultUrl;
      a.download = '装修效果图.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    });
    el('btnCloseResult').addEventListener('click', function () {
      el('resultPanel').classList.add('hidden');
    });

    renderCategoryTabs();
    renderMaterials();
    updateHud();
  }

  initThree();
  bindUI();
})();
