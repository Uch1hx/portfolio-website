// UI - buttons, sliders, a text box, and every 2D screen drawn on top of the 3D bar
// (start screen, shift briefing, the in-game HUD, pause menu, end of shift report)
//
// Web port: the 2D layer is its own transparent canvas (`ui`) sitting on top of the 3D canvas,
// so text uses normal web fonts. Everything is still laid out for 1280 x 720 and scaled to fit.

let ui;   // 2D overlay (p5.Graphics)
const UI_FONT = 'sans-serif';   // the system's normal sans font (Helvetica / Segoe / Roboto)

class Button {
  constructor(label, x, y, w, h, col) {
    this.label = label;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.col = col;
  }

  over() {
    return mx() > this.x && mx() < this.x + this.w && my() > this.y && my() < this.y + this.h;
  }

  display() {
    const o = this.over();
    const g = ui;
    g.noStroke();
    g.fill(0, 100);
    g.rect(this.x + 3, this.y + 4, this.w, this.h, 10);
    g.fill(o ? lerpColor(this.col, color(255), 0.25) : this.col);
    g.rect(this.x, this.y - (o ? 2 : 0), this.w, this.h, 10);
    g.fill(255);
    g.textAlign(CENTER, CENTER);
    g.textSize(this.h * 0.42);
    g.text(this.label, this.x + this.w / 2, this.y + this.h / 2 - 2 - (o ? 2 : 0));
  }
}

class Slider {
  constructor(label, x, y, w, minV, maxV, value) {
    this.label = label;
    this.x = x;
    this.y = y;
    this.w = w;
    this.minV = minV;
    this.maxV = maxV;
    this.value = value;
    this.valueNames = null;   // optional names for whole number values
    this.unit = '';
    this.dragging = false;
  }

  knobX() {
    return map(this.value, this.minV, this.maxV, this.x, this.x + this.w);
  }

  press() {
    if (dist(mx(), my(), this.knobX(), this.y) < 16 || (mx() > this.x && mx() < this.x + this.w && abs(my() - this.y) < 12)) {
      this.dragging = true;
      this.drag();
    }
  }

  drag() {
    if (!this.dragging) return;
    this.value = map(constrain(mx(), this.x, this.x + this.w), this.x, this.x + this.w, this.minV, this.maxV);
    this.value = round(this.value);   // snap to whole numbers
  }

  release() {
    this.dragging = false;
  }

  display() {
    const g = ui;
    g.textAlign(LEFT, BOTTOM);
    g.textSize(16);
    g.fill(230);
    const v = this.valueNames != null ? this.valueNames[round(this.value) - this.minV] : round(this.value) + this.unit;
    g.text(this.label + ':  ' + v, this.x, this.y - 14);
    g.stroke(255, 60);
    g.strokeWeight(6);
    g.line(this.x, this.y, this.x + this.w, this.y);
    g.stroke(255, 90, 180);
    g.line(this.x, this.y, this.knobX(), this.y);
    g.noStroke();
    // tick marks
    g.fill(255, 120);
    for (let i = this.minV; i <= this.maxV; i++) {
      const tx = map(i, this.minV, this.maxV, this.x, this.x + this.w);
      g.ellipse(tx, this.y + 14, 4, 4);
    }
    g.fill(this.dragging ? color(255, 200, 230) : color(255));
    g.ellipse(this.knobX(), this.y, 22, 22);
  }
}

class TextBox {
  constructor(placeholder, x, y, w, h) {
    this.placeholder = placeholder;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.text = '';
    this.focused = false;
  }

  click() {
    this.focused = mx() > this.x && mx() < this.x + this.w && my() > this.y && my() < this.y + this.h;
  }

  // only numbers allowed (guest # / ticket #)
  type(k, code) {
    if (code === BACKSPACE) {
      if (this.text.length > 0) this.text = this.text.substring(0, this.text.length - 1);
    } else if (k.length === 1 && k >= '0' && k <= '9' && this.text.length < 4) {
      this.text += k;
      this.focused = true;
    }
  }

  display() {
    const g = ui;
    g.fill(this.focused ? 255 : 230);
    g.stroke(this.focused ? color(255, 90, 180) : color(120));
    g.strokeWeight(2);
    g.rect(this.x, this.y, this.w, this.h, 6);
    g.noStroke();
    g.textAlign(LEFT, CENTER);
    g.textSize(16);
    if (this.text.length === 0) {
      g.fill(140);
      g.text(this.placeholder, this.x + 10, this.y + this.h / 2);
    } else {
      g.fill(20);
      g.text(this.text, this.x + 10, this.y + this.h / 2);
    }
    // blinking cursor
    if (this.focused && floor(frameCount / 30) % 2 === 0) {
      g.fill(20);
      g.rect(this.x + 12 + g.textWidth(this.text), this.y + 8, 2, this.h - 16);
    }
  }
}

let startBtn, fullBtn, letsGoBtn, backBtn, pauseBtn, resumeBtn, endEarlyBtn;
let findGuestBtn, findTicketBtn, againBtn, menuBtn, dumpBtn, saveReportBtn, saveCsvBtn;
let shiftSlider, rushSlider;
let searchBox;
let searchResult = '';

function setupUI() {
  const pink = color(220, 60, 140);
  const dark = color(70, 60, 80);
  startBtn = new Button('Start Shift', UI_W / 2 - 130, 430, 260, 60, pink);
  fullBtn = new Button('Full screen', UI_W / 2 - 130, 505, 260, 50, dark);   // was "Quit" (a web page can't quit)
  letsGoBtn = new Button("Let's go!", UI_W / 2 + 60, 590, 220, 56, pink);
  backBtn = new Button('Back', UI_W / 2 - 280, 590, 160, 56, dark);
  pauseBtn = new Button('II', UI_W - 62, 9, 46, 36, dark);
  dumpBtn = new Button('Dump (Q)', 250, UI_H - 122, 86, 26, color(200, 60, 50));
  resumeBtn = new Button('Resume', UI_W / 2 - 130, 330, 260, 56, pink);
  endEarlyBtn = new Button('End shift now', UI_W / 2 - 130, 400, 260, 50, dark);
  findGuestBtn = new Button('Find guest', 870, 600, 130, 40, pink);
  findTicketBtn = new Button('Find ticket', 1010, 600, 130, 40, color(60, 120, 200));
  againBtn = new Button('Play Again', 860, 660, 160, 44, pink);
  menuBtn = new Button('Menu', 1030, 660, 110, 44, dark);
  saveReportBtn = new Button('Save shift_report.txt', 60, 512, 230, 38, color(60, 120, 200));
  saveCsvBtn = new Button('Save movement_log.csv', 300, 512, 240, 38, dark);

  shiftSlider = new Slider('Shift length', UI_W / 2 - 260, 480, 220, 2, 5, 3);
  shiftSlider.unit = ' min';
  rushSlider = new Slider('How busy', UI_W / 2 + 40, 480, 220, 1, 3, 2);
  rushSlider.valueNames = RUSH_NAMES;
  searchBox = new TextBox('number...', 760, 600, 100, 40);
}

// ======================================================================
function drawUI() {
  const g = ui;
  g.clear();
  g.noStroke();
  // all the 2D stuff is laid out for a 1280 x 720 screen and then scaled to fit the window,
  // so it still lines up when the window is maximized / full screen
  g.push();
  g.translate(uiOffX, uiOffY);
  g.scale(uiScale);

  switch (gameState) {
    case GS_START: drawStartScreen(); break;
    case GS_BRIEFING: drawBriefing(); break;
    case GS_SERVICE: drawHUD(); break;
    case GS_PAUSED: drawHUD(); drawPauseMenu(); break;
    case GS_END: drawEndScreen(); break;
  }
  g.pop();
}

// dark see-through layer over the whole window (even the parts outside the 1280 x 720 area)
function coverScreen() {
  ui.rect(-uiOffX / uiScale, -uiOffY / uiScale, width / uiScale, height / uiScale);
}

// ---------------- 2D helpers for the overlay ----------------

// speech bubble with a little tail pointing down at (x, y)
function speechBubble(s, x, y, bg, fg) {
  const g = ui;
  g.textSize(14);
  const w = min(g.textWidth(s) + 20, 300);
  const h = g.textWidth(s) + 20 > 300 ? 46 : 28;
  const bx = constrain(x - w / 2, 6, UI_W - w - 6);
  const by = y - h - 12;
  g.noStroke();
  g.fill(0, 70);
  g.rect(bx + 3, by + 3, w, h, 10);
  g.fill(bg);
  g.rect(bx, by, w, h, 10);
  g.triangle(x - 7, by + h - 1, x + 7, by + h - 1, x, by + h + 10);
  g.fill(fg);
  g.textAlign(CENTER, CENTER);
  if (h > 30) {
    g.textLeading(16);
    g.text(s, bx + 8, by + 2, w - 16, h - 4);
  } else {
    g.text(s, bx + w / 2, by + h / 2 - 1);
  }
}

// horizontal progress bar
function progressBar(x, y, w, h, ratio, c) {
  const g = ui;
  g.noStroke();
  g.fill(0, 150);
  g.rect(x - 1, y - 1, w + 2, h + 2, h / 2);
  g.fill(c);
  g.rect(x, y, w * constrain(ratio, 0, 1), h, h / 2);
}

function panel(x, y, w, h) {
  const g = ui;
  g.noStroke();
  g.fill(0, 90);
  g.rect(x + 4, y + 5, w, h, 14);
  g.fill(22, 18, 24, 235);
  g.rect(x, y, w, h, 14);
  g.stroke(255, 90, 180, 120);
  g.strokeWeight(2);
  g.noFill();
  g.rect(x, y, w, h, 14);
  g.noStroke();
}

function money(v) {
  return '$' + nf(v, 0, 2);
}

// 9:00 PM to 2:00 AM squeezed into the shift length
function clockString() {
  const minutes = floor(map(constrain(gameTime, 0, shiftLength), 0, shiftLength, 0, 300));
  const h = (21 + floor(minutes / 60)) % 24;
  const m = minutes % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  let h12 = h % 12;
  if (h12 === 0) h12 = 12;
  return h12 + ':' + nf(m, 2) + ' ' + ampm;
}

// ---------------- start ----------------
function drawStartScreen() {
  const g = ui;
  g.fill(0, 120);
  coverScreen();
  g.textAlign(CENTER, CENTER);
  g.textStyle(BOLD);
  // title with a neon glow (draw it a few times bigger + transparent)
  for (let i = 4; i >= 1; i--) {
    g.fill(255, 60, 160, 30);
    g.textSize(110 + i * 3);
    g.text('LAST CALL', UI_W / 2, 230);
  }
  g.fill(255, 210, 235);
  g.textSize(110);
  g.text('LAST CALL', UI_W / 2, 230);
  g.textStyle(NORMAL);
  g.fill(230);
  g.textSize(22);
  g.text('a bartending simulation  -  survive the shift, keep the bar top happy', UI_W / 2, 320);
  g.fill(180);
  g.textSize(15);
  g.text('COMP 360 Team Project  -  Balraj Singh  -  Fall 2026', UI_W / 2, 360);
  startBtn.display();
  fullBtn.label = fullscreen() ? 'Exit full screen' : 'Full screen';
  fullBtn.display();
  g.fill(160);
  g.textSize(13);
  g.text('ENTER to start', UI_W / 2, 580);
}

// ---------------- shift briefing ----------------
function drawBriefing() {
  const g = ui;
  g.fill(0, 110);
  coverScreen();
  const px = UI_W / 2 - 330;
  const py = 70;
  panel(px, py, 660, 600);
  g.textAlign(CENTER, TOP);
  g.fill(255, 150, 210);
  g.textSize(36);
  g.text('Shift Briefing', UI_W / 2, py + 22);

  g.fill(255);
  g.textSize(19);
  g.text("Tonight's side duty:  " + sideDuty.getLabel() + '  (' + sideDuty.goal + 'x)', UI_W / 2, py + 80);

  g.textAlign(LEFT, TOP);
  g.textSize(14);   // (15 in Processing - web fonts are a bit wider, so 14 keeps each tip on one line)
  g.fill(215);
  const tips = [
    '-  WASD / arrow keys walk behind the bar. Click a guest or station to walk there and use it.',
    '-  SPACE uses whatever you\'re next to. Made a drink wrong? Dump it in the SINK or press Q.',
    '-  Bar top guests: click to take their order, pour it at the back bar, click them to serve.',
    '-  Server tickets show up on the rail. Pour the drink and drop it at the SERVICE WELL (right).',
    '-  Food comes out of the KITCHEN WINDOW (left). Bring it to the right seat number.',
    '-  Every drink uses a clean glass. Wash the dirty ones at the GLASS WASHER.',
    '-  Ignore a guest too long and they get impatient, then angry, then they leave.',
    '-  Finish your side duty at the prep table (back left) before last call.',
  ];
  for (let i = 0; i < tips.length; i++) {
    g.text(tips[i], px + 34, py + 130 + i * 30, 600, 40);
  }

  shiftSlider.display();
  rushSlider.display();
  backBtn.display();
  letsGoBtn.display();
}

// ---------------- in game HUD ----------------
function drawHUD() {
  const g = ui;
  drawWorldOverlays();

  // top bar
  g.fill(12, 10, 14, 215);
  g.rect(-uiOffX / uiScale, -uiOffY / uiScale, width / uiScale, 54 + uiOffY / uiScale);   // top bar always touches the top of the window
  g.textAlign(LEFT, CENTER);
  g.fill(255);
  g.textSize(24);
  g.text(clockString(), 18, 22);
  progressBar(18, 40, 130, 6, gameTime / shiftLength, isLastCall() ? color(255, 80, 80) : color(255, 90, 180));
  g.textSize(17);
  g.fill(150, 230, 150);
  g.text('Sales ' + money(report.sales), 175, 27);
  g.fill(255, 215, 100);
  g.text('Tips ' + money(report.tips), 330, 27);
  g.fill(255, 120, 120);
  g.text('Lost guests ' + report.guestsLost, 465, 27);
  g.fill(200, 170, 255);
  g.text('Missed tickets ' + report.ticketsMissed, 610, 27);
  pauseBtn.display();

  drawTicketRail();
  drawBottomPanel();

  // LAST CALL banner
  if (isLastCall()) {
    const a = 160 + 90 * sin(millis() * 0.008);
    g.fill(0, 170);
    g.rect(UI_W / 2 - 140, 126, 280, 50, 25);
    g.fill(255, 60, 140, a);
    g.textAlign(CENTER, CENTER);
    g.textSize(40);
    g.text('LAST CALL!', UI_W / 2, 148);
  }

  // toasts
  g.textAlign(CENTER, CENTER);
  for (let i = 0; i < toasts.length; i++) {
    const t = toasts[i];
    const alpha = constrain(t.life * 255, 0, 230);
    const ty = UI_H - 40 - (toasts.length - 1 - i) * 34;
    g.textSize(16);
    const tw = g.textWidth(t.msg) + 30;
    g.fill(0, alpha * 0.75);
    g.rect(UI_W / 2 - tw / 2, ty - 14, tw, 28, 14);
    g.fill(255, alpha);
    g.text(t.msg, UI_W / 2, ty - 1);
  }

  // controls reminder
  g.textAlign(RIGHT, BOTTOM);
  g.textSize(12);
  g.fill(200, 160);
  g.text('WASD move  |  click / SPACE use  |  Q or sink = dump drink  |  P pause', UI_W - 12, UI_H - 8);
}

// guest bubbles, patience bars, station labels (2D, placed using the screen positions from the 3D pass)
function drawWorldOverlays() {
  const g = ui;
  // stations
  for (const s of stations) {
    const hover = s.mouseOver();
    const reach = s.inReach() && bartender.action === ACT_NONE;
    let label = s.name;
    if (s.type === ST_KITCHEN) {
      const f = findFood(true);
      if (f != null) label = 'ORDER UP! ' + f.foodName;
    }
    if (s.type === ST_WASHER) label = 'Glass washer (' + dirtyGlasses.length + ' dirty)';
    if (s.type === ST_DUTY) label = sideDuty.getLabel() + ' ' + sideDuty.progress + '/' + sideDuty.goal;
    if (s.type === ST_DRINK) label = 'Pour ' + s.name;
    if (s.type === ST_SINK) label = 'Sink (dump drink)';
    let important = (s.type === ST_KITCHEN && findFood(true) != null) || (s.type === ST_WASHER && cleanGlasses.length <= 2 && dirtyGlasses.length > 0);
    // light up the sink if you're holding a drink nobody wants
    const h = bartender.holding;
    if (s.type === ST_SINK && h != null && h.kind === ITEM_DRINK && !drinkIsWanted(h.drinkType)) important = true;
    if (hover || reach || important) {
      g.textSize(13);
      const w = g.textWidth(label) + 16;
      g.fill(important ? color(230, 70, 40, 230) : reach ? color(255, 90, 180, 230) : color(0, 180));
      g.rect(s.sx - w / 2, s.sy - 12, w, 22, 11);
      g.fill(255);
      g.textAlign(CENTER, CENTER);
      g.text(label, s.sx, s.sy - 1);
      if (reach) {
        g.textSize(10);
        g.fill(255, 220);
        g.text('SPACE', s.sx, s.sy + 18);
      }
    }
  }

  // guests
  for (const gu of guests) {
    if (!gu.isSeated()) continue;
    // patience bar + seat number
    if (gu.isWaitingOnBar()) {
      progressBar(gu.hx - 28, gu.hy - 4, 56, 7, gu.patienceRatio(), gu.moodColor());
    }
    g.fill(255, 200);
    g.textAlign(CENTER, CENTER);
    g.textSize(11);
    g.text('seat ' + (gu.seat + 1), gu.hx, gu.hy + 12);

    // what they need (icon bubble)
    if (gu.isWaitingOnBar() && gu.bubbleTimer <= 0) {
      let needText = '?';
      let c = color(255);
      if (gu.need === NEED_ORDER) needText = 'Ready to order';
      if (gu.need === NEED_DRINK) {
        needText = DRINK_NAMES[gu.drinkWanted];
        c = DRINK_COLORS[gu.drinkWanted];
      }
      if (gu.need === NEED_FOOD) {
        needText = gu.foodWanted;
        c = color(255, 200, 120);
      }
      g.textSize(13);
      const w = g.textWidth(needText) + 34;
      g.fill(255, 245);
      g.rect(gu.hx - w / 2, gu.hy - 38, w, 26, 13);
      g.fill(c);
      g.stroke(0, 80);
      g.strokeWeight(1);
      g.ellipse(gu.hx - w / 2 + 14, gu.hy - 25, 13, 13);
      g.noStroke();
      g.fill(30);
      g.textAlign(LEFT, CENTER);
      g.text(needText, gu.hx - w / 2 + 25, gu.hy - 25);
    }
    // speech bubble
    if (gu.bubbleTimer > 0) {
      const bg = gu.state === G_ANGRY ? color(230, 60, 50) : color(255);
      const fg = gu.state === G_ANGRY ? color(255) : color(20);
      speechBubble(gu.bubble, gu.hx, gu.hy - 8, bg, fg);
    }
  }

  // walking-out guests still talk
  for (const gu of guests) {
    if (gu.state === G_LEAVING && gu.bubbleTimer > 0) speechBubble(gu.bubble, gu.hx, gu.hy, color(255), color(20));
  }

  // server bubble
  if (server.bubbleTimer > 0) speechBubble('Jas: ' + server.bubble, server.sx, server.sy, color(255, 240, 200), color(20));

  // action progress over the bartender
  if (bartender.action !== ACT_NONE) {
    progressBar(bartender.sx - 35, bartender.sy - 20, 70, 9, bartender.actionProgress(), color(100, 220, 255));
  }
}

function drawTicketRail() {
  const g = ui;
  const y = 8;
  let shown = 0;
  for (const t of openTasks) {
    if (!(t instanceof DrinkTicket) || t.isDone()) continue;
    const cx = UI_W - 86 - shown * 76;   // newest tickets stack to the left
    // paper ticket
    g.fill(250, 248, 235);
    g.rect(cx, y + 50, 70, 64, 3);
    g.fill(40);
    g.textAlign(CENTER, TOP);
    g.textSize(11);
    g.text('#' + t.number + '  T' + t.table, cx + 35, y + 54);
    g.fill(DRINK_COLORS[t.drinkType]);
    g.ellipse(cx + 35, y + 78, 14, 14);
    g.fill(20);
    g.textSize(11);
    g.text(t.getLabel(), cx + 35, y + 88);
    const r = t.getTimeLeft() / t.timeLimit;
    const c = r > 0.5 ? color(80, 190, 90) : r > 0.25 ? color(240, 180, 40) : color(230, 50, 40);
    progressBar(cx + 6, y + 105, 58, 5, r, c);
    shown++;
    if (shown >= 6) break;
  }
  g.fill(255, 200);
  g.textAlign(RIGHT, CENTER);
  g.textSize(13);
  g.text(shown === 0 ? 'ticket rail: empty' : 'server tickets (' + shown + ')', UI_W - 76, 27);
}

function drawBottomPanel() {
  const g = ui;
  const x = 14;
  const y = UI_H - 128;
  g.fill(12, 10, 14, 215);
  g.rect(x, y, 330, 114, 12);
  g.textAlign(LEFT, CENTER);
  g.textSize(15);
  g.fill(255);
  const holdingText = bartender.holding == null ? 'nothing' : bartender.holding.describe();
  g.text('Holding: ' + holdingText, x + 14, y + 20);
  if (bartender.holding != null && bartender.holding.kind === ITEM_DRINK) {
    g.fill(DRINK_COLORS[bartender.holding.drinkType]);
    g.ellipse(x + 22 + g.textWidth('Holding: ' + holdingText), y + 21, 12, 12);
    dumpBtn.display();   // click to dump a wrong drink
    g.textAlign(LEFT, CENTER);   // the button changes the alignment, so set it back
  }
  // glass stacks
  g.fill(200);
  g.textSize(13);
  g.text('Clean glasses', x + 14, y + 48);
  for (let i = 0; i < cleanGlasses.length; i++) {
    g.fill(170, 210, 240);
    g.rect(x + 115 + i * 12, y + 40, 9, 16, 2);
  }
  if (cleanGlasses.length === 0) {
    g.fill(255, 90, 90);
    g.text('EMPTY - go wash!', x + 115, y + 48);
  }
  g.fill(200);
  g.text('Dirty: ' + dirtyGlasses.length, x + 250, y + 48);
  // side duty
  g.fill(200);
  g.text(sideDuty.getLabel(), x + 14, y + 78);
  progressBar(x + 14, y + 92, 240, 9, sideDuty.ratio(), sideDuty.isDone() ? color(80, 200, 90) : color(255, 160, 60));
  g.fill(255);
  g.textSize(13);
  g.text(sideDuty.isDone() ? 'DONE' : sideDuty.progress + '/' + sideDuty.goal, x + 266, y + 96);
}

// ---------------- pause ----------------
function drawPauseMenu() {
  const g = ui;
  g.fill(0, 160);
  coverScreen();
  panel(UI_W / 2 - 200, 220, 400, 260);
  g.fill(255);
  g.textAlign(CENTER, CENTER);
  g.textSize(40);
  g.text('Paused', UI_W / 2, 275);
  resumeBtn.display();
  endEarlyBtn.display();
}

// ---------------- end of shift ----------------
function drawEndScreen() {
  const g = ui;
  g.fill(0, 150);
  coverScreen();
  panel(30, 24, UI_W - 60, UI_H - 48);

  g.textAlign(LEFT, TOP);
  g.fill(255, 150, 210);
  g.textSize(38);
  g.text('End of Shift', 60, 44);
  // star rating
  const stars = report.stars();
  g.textSize(30);
  for (let i = 0; i < 5; i++) {
    g.fill(i < stars ? color(255, 210, 60) : color(80));
    g.text('*', 330 + i * 26, 50);
  }
  g.fill(200);
  g.textSize(15);
  g.text(report.verdict(), 470, 58);

  // stats column
  const labels = ['Total sales', 'Tips from bar top', 'Server tipout (5% of ticket sales)', 'Take home tonight',
    'Drinks to bar top / tickets done', 'Food run', 'Guests happy / lost', 'Tickets missed', 'Glasses washed',
    'Side duty', 'Longest wait (search)'];
  const longest = report.findLongestWait();
  const values = [money(report.sales), money(report.tips), money(report.tipout), money(report.tips + report.tipout),
    report.drinksServed + ' / ' + report.ticketsDone, '' + report.foodServed,
    report.guestsHappy + ' / ' + report.guestsLost, '' + report.ticketsMissed, '' + report.glassesWashed,
    sideDuty.isDone() ? 'done' : 'NOT done (' + sideDuty.progress + '/' + sideDuty.goal + ')',
    longest == null ? '-' : longest.name + ' #' + longest.id + ', ' + nf(longest.waitTotal, 0, 1) + 's'];
  g.textSize(16);
  for (let i = 0; i < labels.length; i++) {
    const ly = 120 + i * 31;
    g.fill(190);
    g.textAlign(LEFT, TOP);
    g.text(labels[i], 60, ly);
    g.fill(i === 3 ? color(150, 240, 150) : color(255));
    g.textAlign(RIGHT, TOP);
    g.text(values[i], 560, ly);
  }

  // bar graph of the sorted wait times
  drawWaitGraph(610, 110, 560, 210);

  // movement ranking
  g.textAlign(LEFT, TOP);
  g.fill(255, 150, 210);
  g.textSize(17);
  g.text('Movement ranking (distance walked, sorted)', 610, 360);
  g.textSize(13);
  const ranked = report.movementRanking;
  for (let i = 0; i < min(5, ranked.length); i++) {
    const p = ranked[i];
    g.fill(230);
    const last = p.path.length > 0 ? p.path[p.path.length - 1] : null;
    const end = last ? '  last (x,z) = (' + round(last.x) + ', ' + round(last.y) + ')' : '';
    g.text(i + 1 + '. ' + p.name + ' (' + p.role() + ')  ' + round(p.distanceTravelled) + ' units' + end, 610, 388 + i * 22);
  }

  // search
  g.fill(255, 150, 210);
  g.textSize(17);
  g.text('Search the shift (binary search by number)', 610, 515);
  g.fill(200);
  g.textSize(13);
  g.text('type a guest # or ticket # then click a button', 610, 540);
  g.fill(255);
  g.textSize(16);
  g.text('#', 740, 610);
  searchBox.display();
  findGuestBtn.display();
  findTicketBtn.display();
  g.fill(255, 230, 150);
  g.textSize(14);
  g.textAlign(LEFT, TOP);
  g.text(searchResult, 610, 562, 560, 34);

  // the Processing version wrote these files to the sketch folder; on the web you download them
  g.fill(150, 220, 150);
  g.textSize(13);
  g.textAlign(LEFT, TOP);
  g.text('The full report (sorted guests, movement ranking, every ticket) and the movement log:', 60, 478, 500, 30);
  saveReportBtn.display();
  saveCsvBtn.display();
  againBtn.display();
  menuBtn.display();
}

function drawWaitGraph(x, y, w, h) {
  const g = ui;
  g.textAlign(LEFT, TOP);
  g.fill(255, 150, 210);
  g.textSize(17);
  g.text('Bar top guests sorted by total wait time', x, y);
  const sorted = report.sortedByWait;
  if (sorted.length === 0) {
    g.fill(200);
    g.textSize(14);
    g.text('No guests tonight.', x, y + 40);
    return;
  }
  const n = min(sorted.length, 10);
  const maxWait = max(1, sorted[0].waitTotal);
  const barW = (w - 20) / n;
  const baseY = y + h;
  g.stroke(255, 60);
  g.strokeWeight(1);
  g.line(x, baseY, x + w, baseY);
  g.noStroke();
  for (let i = 0; i < n; i++) {
    const gu = sorted[i];
    const bh = map(gu.waitTotal, 0, maxWait, 0, h - 60);
    const c = gu.outcome === 'LEFT ANGRY' ? color(230, 60, 50) : gu.outcome === 'left happy' ? color(90, 200, 110) : color(160);
    g.fill(c);
    g.rect(x + 10 + i * barW, baseY - bh, barW - 8, bh, 3, 3, 0, 0);
    g.fill(255);
    g.textAlign(CENTER, BOTTOM);
    g.textSize(11);
    g.text(round(gu.waitTotal) + 's', x + 10 + i * barW + (barW - 8) / 2, baseY - bh - 2);
    g.textAlign(CENTER, TOP);
    g.text(gu.name + '\n#' + gu.id, x + 10 + i * barW + (barW - 8) / 2, baseY + 4);
  }
  g.textAlign(LEFT, TOP);
  g.textSize(11);
  g.fill(90, 200, 110);
  g.text('green = left happy', x + w - 250, y + 24);
  g.fill(230, 60, 50);
  g.text('red = left angry', x + w - 130, y + 24);
}

function doSearch(guest) {
  if (searchBox.text.length === 0) {
    searchResult = 'Type a number first.';
    return;
  }
  const n = parseInt(searchBox.text, 10);
  if (guest) {
    const gu = report.binarySearchGuest(n);
    if (gu == null) searchResult = 'No guest #' + n + ' tonight (' + allGuests.length + ' guests total).';
    else searchResult = 'Guest #' + gu.id + ' ' + gu.name + ': seat ' + (gu.seat + 1) + ' at (x=' + round(gu.seatX) + ', z=' + round(gu.seatZ)
      + '), waited ' + nf(gu.waitTotal, 0, 1) + 's, ' + gu.outcome + ', spent ' + money(gu.spent) + ', tip ' + money(gu.tip);
  } else {
    const t = report.binarySearchTicket(n);
    if (t == null) searchResult = 'No ticket #' + n + ' tonight (' + allTickets.length + ' tickets total).';
    else searchResult = 'Ticket #' + t.number + ': ' + t.getLabel() + ' for table ' + t.table + ' - ' + t.status();
  }
}
