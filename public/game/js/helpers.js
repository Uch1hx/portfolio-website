// Helpers - drawing functions used everywhere
// texBox + drawCylinder are from my Lab 7 (box with uv coords / cylinder processing doesn't have)
//
// Web port notes: p5.js redraws shapes made with beginShape() from scratch every frame,
// which is slow, so every shape here is built ONCE with buildGeometry() and reused.
// Cylinders/cones are built at size 1 and scaled, so one model works for every size.

// ---------- small Processing -> p5 helpers ----------
const pushMatrix = () => push();
const popMatrix = () => pop();
function emissive(...a) {
  if (a.length === 1 && a[0] === 0) p5.instance._renderer._useEmissiveMaterial = false;
  else emissiveMaterial(...a);
}
function specular(...a) {
  if (a.length === 1 && a[0] === 0) p5.instance._renderer._useSpecularMaterial = false;
  else specularMaterial(...a);
}
const randInt = (n) => floor(random(n));   // (int) random(n)

// ---------- geometry cache ----------
const geomCache = {};
function cachedModel(key, build) {
  let g = geomCache[key];
  if (!g) {
    g = buildGeometry(build);
    g.vertexColors = [];   // buildGeometry remembers the fill colour - clear it so fill() works every time
    geomCache[key] = g;
  }
  model(g);
}

// box with a repeating texture on every face (rx, ry = how many times it repeats)
function texBox(w, h, d, img, rx, ry, c) {
  if (img == null) {
    fill(c);
    box(w, h, d);
    return;
  }
  fill(255);
  texture(img);
  cachedModel(`tex_${w}_${h}_${d}_${rx}_${ry}`, () => {
    const x = w / 2, y = h / 2, z = d / 2;
    beginShape(QUADS);
    // front
    normal(0, 0, 1);
    vertex(-x, -y, z, 0, 0); vertex(x, -y, z, rx, 0); vertex(x, y, z, rx, ry); vertex(-x, y, z, 0, ry);
    // back
    normal(0, 0, -1);
    vertex(x, -y, -z, 0, 0); vertex(-x, -y, -z, rx, 0); vertex(-x, y, -z, rx, ry); vertex(x, y, -z, 0, ry);
    // right
    normal(1, 0, 0);
    vertex(x, -y, z, 0, 0); vertex(x, -y, -z, rx, 0); vertex(x, y, -z, rx, ry); vertex(x, y, z, 0, ry);
    // left
    normal(-1, 0, 0);
    vertex(-x, -y, -z, 0, 0); vertex(-x, -y, z, rx, 0); vertex(-x, y, z, rx, ry); vertex(-x, y, -z, 0, ry);
    // top (-y is up)
    normal(0, -1, 0);
    vertex(-x, -y, -z, 0, 0); vertex(x, -y, -z, rx, 0); vertex(x, -y, z, rx, ry); vertex(-x, -y, z, 0, ry);
    // bottom
    normal(0, 1, 0);
    vertex(-x, y, z, 0, 0); vertex(x, y, z, rx, 0); vertex(x, y, -z, rx, ry); vertex(-x, y, -z, 0, ry);
    endShape();
  });
}

// cylinder standing on y = 0 going up to y = -h
function drawCylinder(r, h, sides) {
  if (h <= 0.001) return;
  push();
  scale(r, h, r);
  cachedModel(`cyl_${sides}`, () => {
    beginShape(TRIANGLES);
    for (let i = 0; i < sides; i++) {
      const a0 = (TWO_PI * i) / sides, a1 = (TWO_PI * (i + 1)) / sides;
      const c0 = cos(a0), s0 = sin(a0), c1 = cos(a1), s1 = sin(a1);
      // side (two triangles)
      normal(c0, 0, s0); vertex(c0, 0, s0);
      normal(c1, 0, s1); vertex(c1, 0, s1);
      normal(c1, 0, s1); vertex(c1, -1, s1);
      normal(c0, 0, s0); vertex(c0, 0, s0);
      normal(c1, 0, s1); vertex(c1, -1, s1);
      normal(c0, 0, s0); vertex(c0, -1, s0);
      // top cap
      normal(0, -1, 0); vertex(0, -1, 0);
      normal(0, -1, 0); vertex(c0, -1, s0);
      normal(0, -1, 0); vertex(c1, -1, s1);
    }
    endShape();
  });
  pop();
}

// open cone (lamp shade) pointing down, top at y = 0
function drawCone(r, h, sides) {
  push();
  scale(r, h, r);
  cachedModel(`cone_${sides}`, () => {
    beginShape(TRIANGLES);
    for (let i = 0; i < sides; i++) {
      const a0 = (TWO_PI * i) / sides, a1 = (TWO_PI * (i + 1)) / sides;
      vertex(0, 0, 0);
      vertex(cos(a0), 1, sin(a0));
      vertex(cos(a1), 1, sin(a1));
    }
    endShape();
  });
  pop();
}

// thin open ring (the rim of a glass), y from 0 to 2
function drawRing(r) {
  push();
  scale(r, 1, r);
  cachedModel('ring_10', () => {
    beginShape(TRIANGLES);
    for (let i = 0; i < 10; i++) {
      const a0 = (TWO_PI * i) / 10, a1 = (TWO_PI * (i + 1)) / 10;
      const c0 = cos(a0), s0 = sin(a0), c1 = cos(a1), s1 = sin(a1);
      normal(c0, 0, s0); vertex(c0, 0, s0);
      normal(c1, 0, s1); vertex(c1, 0, s1);
      normal(c1, 0, s1); vertex(c1, 2, s1);
      normal(c0, 0, s0); vertex(c0, 0, s0);
      normal(c1, 0, s1); vertex(c1, 2, s1);
      normal(c0, 0, s0); vertex(c0, 2, s0);
    }
    endShape();
  });
  pop();
}

// a glass standing on y = 0. drinkType -1 = empty. amount = how full (0..1)
function drawGlass(drinkType, sc, amount) {
  pushMatrix();
  scale(sc);
  let h = 20;
  let r = 6;
  if (drinkType === 1) {
    // wine glass: stem + bowl
    fill(220, 230, 235);
    drawCylinder(5, 1.5, 10);
    drawCylinder(1, 10, 6);
    translate(0, -10, 0);
    h = 11;
    r = 6.5;
  }
  if (drinkType >= 0 && amount > 0) {
    fill(DRINK_COLORS[drinkType]);
    drawCylinder(r - 0.6, h * amount, 10);
    if (drinkType === 0) {
      // foam on the beer
      fill(250, 245, 230);
      pushMatrix();
      translate(0, -h * amount, 0);
      drawCylinder(r - 0.5, 3, 10);
      popMatrix();
    }
    if (drinkType === 3) {
      // celery stick in the caesar
      fill(120, 190, 70);
      pushMatrix();
      translate(2, -h - 4, 0);
      rotateZ(0.2);
      box(2, 14, 2);
      popMatrix();
    }
  }
  // the glass itself (a thin rim so you can see the drink inside)
  fill(210, 225, 235);
  pushMatrix();
  translate(0, -h, 0);
  drawRing(r);
  popMatrix();
  if (drinkType < 0 || amount <= 0) {
    fill(200, 215, 225);
    drawCylinder(r, h * 0.15, 10);   // glass base
  }
  popMatrix();
}

// plate of food standing on y = 0, amount = how much is left
function drawPlate(food, amount) {
  fill(245);
  drawCylinder(14, 2, 14);
  const n = max(1, round(5 * constrain(amount, 0, 1)));
  let c = color(190, 110, 50);
  if (food === 'Nachos') c = color(240, 190, 60);
  if (food === 'Burger') c = color(150, 90, 40);
  if (food === 'Poutine') c = color(230, 200, 120);
  if (food === 'Fish Tacos') c = color(230, 210, 160);
  for (let i = 0; i < n; i++) {
    pushMatrix();
    const a = i * 1.3;
    translate(cos(a) * 6, -4, sin(a) * 6);
    fill(c);
    box(7, 5, 6);
    popMatrix();
  }
}

// ---------- screenX / screenY (p5 doesn't have them) ----------
// projects a world point through the current camera, the same way the GPU does
function screenPos(x, y, z) {
  const r = p5.instance._renderer;
  const V = r.uViewMatrix.mat4;
  const P = r.uPMatrix.mat4;
  const vx = V[0] * x + V[4] * y + V[8] * z + V[12];
  const vy = V[1] * x + V[5] * y + V[9] * z + V[13];
  const vz = V[2] * x + V[6] * y + V[10] * z + V[14];
  const vw = V[3] * x + V[7] * y + V[11] * z + V[15];
  const cx = P[0] * vx + P[4] * vy + P[8] * vz + P[12] * vw;
  const cy = P[1] * vx + P[5] * vy + P[9] * vz + P[13] * vw;
  const cw = P[3] * vx + P[7] * vy + P[11] * vz + P[15] * vw;
  if (cw <= 0) return [-1000, -1000];
  return [((cx / cw + 1) / 2) * width, ((1 - cy / cw) / 2) * height];
}

// ---------- text signs (WebGL can't draw text without a font file, so signs are textures) ----------
const signCache = {};
function signTexture(s, size, fg, bg, glow) {
  const k = s + size;
  if (signCache[k]) return signCache[k];
  const S = 4; // draw at 4x so it stays sharp
  ui.push();
  ui.textSize(size);
  ui.textStyle(BOLD);
  const tw = ui.textWidth(s);
  ui.pop();
  const w = tw + 16;
  const h = size * 1.5;
  const g = createGraphics(ceil(w * S), ceil(h * S));
  g.pixelDensity(1);
  g.background(bg);
  g.textFont(UI_FONT);
  g.textStyle(BOLD);
  g.textAlign(CENTER, CENTER);
  g.textSize(size * S);
  if (glow) {
    g.drawingContext.shadowColor = glow;
    g.drawingContext.shadowBlur = 18 * S;
  }
  g.fill(fg);
  g.text(s, g.width / 2, g.height / 2 + S);
  // copy it into a plain image so WebGL uploads it once instead of every frame
  const img = g.get();
  g.remove();
  signCache[k] = { g: img, w, h };
  return signCache[k];
}

// draws a sign texture on a flat plane, unlit so it glows
function drawSignPlane(sign, w, h) {
  push();
  noLights();
  noStroke();
  texture(sign.g);
  plane(w, h);
  pop();
}
