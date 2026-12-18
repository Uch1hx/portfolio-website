// BarScene - the 3D bar itself: room, bar top, back bar with bottles, stools, floor tables,
// lights and the camera. models are OBJ files in /data (loadModel), with primitive backups
// in case a file is missing.

let floorTex = null, wallTex = null, woodTex = null;
let stoolShape = null, bottleShape = null, tapShape = null;
let objText = {};

// called from preload() so everything is ready before setup()
function loadModels() {
  floorTex = loadImage('data/floor_tile.png', null, () => (floorTex = null));
  wallTex = loadImage('data/wall_plaster.png', null, () => (wallTex = null));
  woodTex = loadImage('data/counter_wood.png', null, () => (woodTex = null));
  for (const f of ['stool.obj', 'stool.mtl', 'bottle.obj', 'tap_handle.obj']) {
    loadStrings('data/' + f, (r) => (objText[f] = r), () => (objText[f] = null));
  }
}

// called from setup(): turns the OBJ text into p5 geometry, one piece per material
function buildModels() {
  stoolShape = parseObj(objText['stool.obj'], parseMtl(objText['stool.mtl']));
  bottleShape = parseObj(objText['bottle.obj'], {});
  tapShape = parseObj(objText['tap_handle.obj'], {});
}

// tiny .mtl reader: material name -> diffuse colour (Kd) + specular (Ks)
function parseMtl(lines) {
  const mats = {};
  if (!lines) return mats;
  let cur = null;
  for (const raw of lines) {
    const t = raw.trim().split(/\s+/);
    if (t[0] === 'newmtl') cur = mats[t[1]] = { kd: [200, 200, 200], ks: 0 };
    else if (cur && t[0] === 'Kd') cur.kd = [+t[1] * 255, +t[2] * 255, +t[3] * 255];
    else if (cur && t[0] === 'Ks') cur.ks = +t[1] * 255;
  }
  return mats;
}

// tiny .obj reader (v, vn, f, usemtl). returns [{geom, mat}] - one entry per material
let objCount = 0;
function parseObj(lines, mats) {
  if (!lines) return null;
  const pos = [], nor = [];
  const parts = [];
  let part = null;
  const startPart = (name) => {
    part = { mat: mats[name] || null, geom: new p5.Geometry(), map: {} };
    part.geom.gid = 'obj_' + objCount++;
    parts.push(part);
  };
  startPart('');
  for (const raw of lines) {
    const t = raw.trim().split(/\s+/);
    if (t[0] === 'v') pos.push([+t[1], +t[2], +t[3]]);
    else if (t[0] === 'vn') nor.push([+t[1], +t[2], +t[3]]);
    else if (t[0] === 'usemtl') startPart(t[1]);
    else if (t[0] === 'f') {
      const idx = t.slice(1).map((v) => {
        if (part.map[v] !== undefined) return part.map[v];
        const [vi, , ni] = v.split('/');
        const p = pos[+vi - 1];
        const n = ni ? nor[+ni - 1] : [0, 1, 0];
        const g = part.geom;
        g.vertices.push(createVector(p[0], p[1], p[2]));
        g.vertexNormals.push(createVector(n[0], n[1], n[2]));
        g.uvs.push(0, 0);
        part.map[v] = g.vertices.length - 1;
        return part.map[v];
      });
      for (let i = 1; i < idx.length - 1; i++) part.geom.faces.push([idx[0], idx[i], idx[i + 1]]);
    }
  }
  return parts.filter((pt) => pt.geom.faces.length > 0);
}

// obj files are y-up, processing / p5 are y-down, so flip them and scale them up.
// keepColours = use the .mtl colours (like the stool), otherwise use the current fill()
function drawObj(parts, s, keepColours) {
  pushMatrix();
  rotateX(PI);
  scale(s);
  for (const pt of parts) {
    if (keepColours && pt.mat) {
      fill(pt.mat.kd[0], pt.mat.kd[1], pt.mat.kd[2]);
      if (pt.mat.ks > 100) {
        specular(pt.mat.ks);
        shininess(20);
      }
    }
    model(pt.geom);
  }
  popMatrix();
}

// ---------------- camera + lights ----------------
function setGameCamera() {
  if (gameState === GS_START) {
    // slow orbit for the title screen
    const a = idleTime * 0.12;
    camera(sin(a) * 650, -380, 120 + cos(a) * 650, 0, -60, -40, 0, 1, 0);
  } else {
    // overcooked style view from the front, high up
    camera(0, -500, 470, 0, -45, -55, 0, 1, 0);
  }
  perspective(PI / 3.2, width / height, 10, 5000);
}

function setupLights() {
  ambientLight(70, 58, 52);
  directionalLight(90, 85, 80, 0.2, 1, -0.5);
  lightFalloff(1, 0.0015, 0);   // p5 uses one falloff for every point light, so it's set once
  // warm pendant lights over the bar top
  for (let i = -1; i <= 1; i++) {
    pointLight(255, 190, 120, i * 230, -230, 20);
  }
  // pink neon glow from the sign on the back wall
  pointLight(200, 40, 120, 0, -260, -230);
}

// ---------------- the room ----------------
function drawScene() {
  background(18, 14, 16);
  setGameCamera();
  setupLights();
  noStroke();

  drawRoom();
  drawBarCounter();
  drawBackBar();
  drawStools();
  drawFloorTables();
  for (const s of stations) s.display();

  // people
  server.display();
  for (const g of guests) g.display();
  bartender.display();
  drawPendants();

  // remember where everything is on screen for clicking and for the 2D overlay
  for (const s of stations) s.computeScreen();
  for (const g of guests) g.computeScreen();
  let p = screenPos(bartender.x, -200, bartender.z);
  bartender.sx = toUIx(p[0]);
  bartender.sy = toUIy(p[1]);
  p = screenPos(server.x, -200, server.z);
  server.sx = toUIx(p[0]);
  server.sy = toUIy(p[1]);
}

function drawRoom() {
  // floor
  pushMatrix();
  translate(0, 1, 0);
  texBox(1000, 2, 620, floorTex, 12, 8, color(120, 90, 70));
  popMatrix();
  // back wall
  pushMatrix();
  translate(0, -170, -282);
  texBox(1000, 340, 6, wallTex, 5, 1.6, color(110, 60, 50));
  popMatrix();
  // left wall with the kitchen window cut out (made out of 4 pieces)
  pushMatrix();
  translate(-455, 0, 0);
  pushMatrix();
  translate(0, -50, 0);
  texBox(6, 100, 620, wallTex, 3, 0.5, color(110, 60, 50));
  popMatrix();
  pushMatrix();
  translate(0, -255, 0);
  texBox(6, 170, 620, wallTex, 3, 0.8, color(110, 60, 50));
  popMatrix();
  pushMatrix();
  translate(0, -135, -240);
  texBox(6, 70, 140, wallTex, 1, 0.3, color(110, 60, 50));
  popMatrix();
  pushMatrix();
  translate(0, -135, 130);
  texBox(6, 70, 360, wallTex, 1.5, 0.3, color(110, 60, 50));
  popMatrix();
  // kitchen behind the window (bright)
  emissive(90, 80, 60);
  fill(200, 190, 170);
  translate(-40, -135, -110);
  box(4, 70, 120);
  emissive(0);
  popMatrix();
  // right wall with the front door
  pushMatrix();
  translate(455, -170, -60);
  texBox(6, 340, 440, wallTex, 2.5, 1.6, color(110, 60, 50));
  popMatrix();
  fill(70, 45, 30);
  pushMatrix();
  translate(452, -100, 205);
  box(6, 200, 90);   // door
  popMatrix();

  // neon sign
  pushMatrix();
  translate(0, -268, -278);
  fill(30);
  box(330, 70, 4);
  const neon = signTexture('LAST CALL', 46, color(255, 150, 210), color(30), 'rgba(255,60,160,1)');
  translate(0, 0, 2.2);
  drawSignPlane(neon, 330, 70);
  popMatrix();
}

function drawBarCounter() {
  // front of the bar (wood texture)
  pushMatrix();
  translate(0, -52, 0);
  texBox(620, 104, 50, woodTex, 7, 1, color(110, 65, 35));
  popMatrix();
  // bar top slab
  pushMatrix();
  translate(0, -107, 6);
  texBox(650, 6, 74, woodTex, 8, 1, color(140, 85, 45));
  popMatrix();
  // brass foot rail
  fill(200, 160, 70);
  specular(255, 220, 150);
  shininess(12);
  pushMatrix();
  translate(0, -18, 30);
  box(620, 5, 5);
  popMatrix();
  specular(0);
  // bar mats + napkins in front of each seat
  for (let i = 0; i < SEAT_X.length; i++) {
    pushMatrix();
    translate(SEAT_X[i], -110.5, 22);
    fill(30);
    box(36, 1, 26);
    popMatrix();
  }
}

let bottleColors;
function drawBackBar() {
  // lower cabinet
  pushMatrix();
  translate(0, -45, -245);
  texBox(640, 90, 60, woodTex, 7, 1, color(90, 55, 30));
  popMatrix();
  // mirror on the wall
  fill(60, 70, 80);
  specular(255);
  shininess(40);
  pushMatrix();
  translate(0, -175, -278);
  box(600, 100, 2);
  popMatrix();
  specular(0);
  // two shelves of bottles in front of the mirror
  if (!bottleColors) {
    bottleColors = [color(40, 110, 50), color(150, 90, 30), color(200, 200, 210), color(120, 30, 30),
      color(220, 180, 60), color(30, 60, 120), color(90, 50, 20)];
  }
  for (let shelf = 0; shelf < 2; shelf++) {
    const sy = -140 - shelf * 55;
    fill(70, 45, 25);
    pushMatrix();
    translate(0, sy + 3, -262);
    box(600, 6, 26);
    popMatrix();
    for (let i = 0; i < 16; i++) {
      const bx = -280 + i * 37;
      // noise() so the bottles aren't all the same height
      const sc = 0.85 + noise(i * 0.7, shelf * 5) * 0.4;
      drawBottleAt(bx, sy, -262, bottleColors[(i + shelf * 3) % bottleColors.length], sc);
    }
  }
}

function drawBottleAt(bx, by, bz, c, sc) {
  pushMatrix();
  translate(bx, by, bz);
  drawBottle(0, 0, c, sc);
  popMatrix();
}

// bottle standing on y = 0 (uses the OBJ model if it loaded)
function drawBottle(bx, bz, c, sc) {
  pushMatrix();
  translate(bx, 0, bz);
  fill(c);
  specular(220);
  shininess(30);
  if (bottleShape != null) {
    scale(sc);
    drawObj(bottleShape, 44, false);
  } else {
    drawCylinder(7 * sc, 28 * sc, 10);
    translate(0, -28 * sc, 0);
    drawCylinder(2.5 * sc, 14 * sc, 8);
  }
  specular(0);
  popMatrix();
}

function drawStools() {
  for (let i = 0; i < SEAT_X.length; i++) {
    pushMatrix();
    translate(SEAT_X[i], 0, SEAT_Z);
    if (stoolShape != null) {
      drawObj(stoolShape, 26, true);
    } else {
      fill(170);
      drawCylinder(4, 70, 8);
      translate(0, -70, 0);
      fill(150, 20, 20);
      drawCylinder(24, 8, 16);
    }
    popMatrix();
  }
}

// a few tables on the floor where the server walks around
function drawFloorTables() {
  const tables = [[-300, 210], [-80, 230], [150, 215], [340, 200]];
  for (let i = 0; i < tables.length; i++) {
    pushMatrix();
    translate(tables[i][0], 0, tables[i][1]);
    fill(60, 40, 28);
    drawCylinder(5, 72, 8);
    translate(0, -72, 0);
    fill(95, 60, 38);
    drawCylinder(34, 4, 18);
    // candle
    emissive(255, 170, 60);
    fill(255, 200, 120);
    translate(0, -4, 0);
    drawCylinder(3, 8, 8);
    emissive(0);
    popMatrix();
  }
}

function drawPendants() {
  for (let i = -1; i <= 1; i++) {
    pushMatrix();
    translate(i * 230, -260, 10);
    fill(20);
    box(1, 80, 1);   // cord
    translate(0, 40, 0);
    fill(30);
    drawCone(18, 22, 12);
    emissive(255, 210, 140);
    fill(255, 230, 180);
    sphere(6);
    emissive(0);
    popMatrix();
  }
}
