// LAST CALL - COMP 360 Team Project (solo), Fall 2026
// Balraj Singh
//
// 3D bar simulation, first made with Processing (P3D) and ported to p5.js so it runs in a browser.
// You work a shift as the bartender:
//  - make drinks for the server tickets on the ticket rail before they time out
//  - look after the guests sitting at the bar top (take orders, serve drinks)
//  - run food from the kitchen window to the bar top guests
//  - finish tonight's side duty (picked randomly each shift)
// Ignored guests get impatient, then angry, and then they leave.
// At the end of the shift you get your sales, tips, server tipout and a sorted shift report.
//
// files (same as the Processing tabs):
//   people.js   Person -> Customer -> BarTopCustomer,  Person -> Staff -> Bartender / Server
//   tasks.js    Task <- DrinkTicket, FoodPickup, SideDuty,  Item, Glass
//   station.js, scene.js (BarScene), helpers.js, ui.js (Button, Slider, TextBox), report.js
//
// controls: WASD / arrows = move behind the bar, click a guest or a station = walk there and use it,
//           SPACE = use whatever you're standing next to, Q = dump the drink you're holding, P / ESC = pause

// ---------- game finite state machine ----------
const GS_START = 0;
const GS_BRIEFING = 1;
const GS_SERVICE = 2;
const GS_PAUSED = 3;
const GS_END = 4;
let gameState = GS_START;

// ---------- bar top guest states (each guest has its own small FSM) ----------
const G_WALK_IN = 0;
const G_WAITING = 1;
const G_IMPATIENT = 2;
const G_ANGRY = 3;
const G_DRINKING = 4;
const G_EATING = 5;
const G_LEAVING = 6;
const GUEST_STATE_NAMES = ['walking in', 'waiting', 'impatient', 'angry', 'drinking', 'eating', 'leaving'];

// what the guest needs from you right now
const NEED_ORDER = 0;
const NEED_DRINK = 1;
const NEED_FOOD = 2;

// station types
const ST_DRINK = 0;
const ST_WELL = 1;
const ST_KITCHEN = 2;
const ST_WASHER = 3;
const ST_DUTY = 4;
const ST_SINK = 5;

// bartender actions (things that take a second to do)
const ACT_NONE = 0;
const ACT_POUR = 1;
const ACT_WASH = 2;
const ACT_CHOP = 3;

// things you can carry
const ITEM_DRINK = 0;
const ITEM_PLATE = 1;

// ---------- static arrays: menu, side duties, what people say ----------
const DRINK_NAMES = ['Beer', 'Wine', 'Rye & Ginger', 'Caesar'];
const DRINK_PRICES = [7.5, 9.0, 8.25, 10.5];
const POUR_TIMES = [0.9, 1.0, 1.3, 1.8];   // caesars take longer, you have to rim the glass
let DRINK_COLORS;                          // filled in setup()

const FOOD_NAMES = ['Wings', 'Nachos', 'Burger', 'Poutine', 'Fish Tacos'];
const FOOD_PRICES = [16.0, 15.0, 18.5, 13.0, 17.0];

const SIDE_DUTIES = ['Prep large limes', 'Prep limes & lemons', 'Prep garnishes', 'Take out the recycling'];
const SIDE_DUTY_GOALS = [6, 8, 10, 4];

const MILD_COMPLAINTS = ['Excuse me...?', 'Um, hello?', '*taps on the bar*', 'Can I order sometime?'];
const ANGRY_COMPLAINTS = ['What do we need to do for a drink around here?', 'IM THIRSTY!!',
  'Is anyone even working tonight?', "I've been waiting FOREVER!"];
const SERVER_GRIPES = ['Bar! Where are my drinks?!', 'My table is asking about their drinks...', "Ticket died, they're mad."];
const GUEST_NAMES = ['Priya', 'Jordan', 'Gurpreet', 'Mike', 'Aisha', 'Tyler', 'Simran', 'Kevin',
  'Lena', 'Harjot', 'Chloe', 'Dev', 'Marcus', 'Navi', 'Sophie', 'Raj'];

// bar top seats - x position of each stool (static array)
const SEAT_X = [-250, -150, -50, 50, 150, 250];
const SEAT_Z = 72;

// ---------- objects ----------
let bartender;
let server;
const seats = new Array(6).fill(null);   // who is sitting on each stool
let guests = [];        // guests in the bar right now
let allGuests = [];     // everyone tonight (sorted by id)
let everyone = [];      // every person (movement report)
let openTasks = [];     // tickets, food orders, side duty
let allTickets = [];    // every ticket tonight (sorted by number)
let stations;           // class based object array
let cleanGlasses = [];  // clean glass rack (stack: push / pop)
let dirtyGlasses = [];  // bus tub of dirty glasses (stack)
let sideDuty;
let report;
let toasts = [];

// ---------- shift settings + timers ----------
let shiftLength = 180;   // seconds (slider on the briefing screen)
let rushLevel = 2;       // 1 chill, 2 normal, 3 slammed
const RUSH_NAMES = ['Chill Tuesday', 'Normal Friday', 'Slammed Saturday'];
let gameTime = 0;
let guestTimer, ticketTimer, recordTimer;
let lastCallAnnounced = false;
let nextGuestId = 1;
let nextTicketNum = 1;
let nextGlassId = 1;
let nameOffset = 0;   // so guest names are different every shift
let lastMillis;
let idleTime = 0;     // used to slowly spin the camera on the start screen

// keyboard
let keyUp = false, keyDown = false, keyLeft = false, keyRight = false;

// the 2D screens are made for 1280 x 720. if the window is bigger or smaller
// everything gets scaled and centered, so the buttons stay where they should be
const UI_W = 1280;
const UI_H = 720;
let uiScale = 1;
let uiOffX = 0;
let uiOffY = 0;

function preload() {
  loadModels();
}

function setup() {
  const cnv = createCanvas(windowWidth, windowHeight, WEBGL);
  setAttributes('antialias', true);
  pixelDensity(min(2, displayDensity()));
  cnv.elt.addEventListener('contextmenu', (e) => e.preventDefault());
  // 2D overlay for all the menus / HUD
  ui = createGraphics(windowWidth, windowHeight);
  ui.elt.id = 'ui';
  ui.elt.style.display = 'block';
  ui.elt.style.width = windowWidth + 'px';
  ui.elt.style.height = windowHeight + 'px';
  ui.textFont(UI_FONT);
  const loading = document.getElementById('loading');
  if (loading) loading.remove();

  textureMode(NORMAL);
  textureWrap(REPEAT);
  DRINK_COLORS = [color(240, 175, 40), color(120, 15, 40), color(185, 110, 45), color(200, 40, 35)];
  buildModels();
  setupUI();
  newShift();
  lastMillis = millis();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  ui.resizeCanvas(windowWidth, windowHeight);
  ui.elt.style.width = windowWidth + 'px';
  ui.elt.style.height = windowHeight + 'px';
  ui.textFont(UI_FONT);
}

function draw() {
  let dt = (millis() - lastMillis) / 1000.0;
  lastMillis = millis();
  dt = constrain(dt, 0, 0.1);   // so a lag spike doesnt teleport everyone
  updateUIScale();

  if (gameState === GS_SERVICE) {
    updateService(dt);
  } else {
    idleTime += dt;
    // (the end screen freezes the bar too, so the movement ranking stays in sorted order)
    if (gameState !== GS_PAUSED && gameState !== GS_END) updateBackground(dt);
  }

  drawScene();
  drawUI();
}

// ======================================================================
//  shift setup / state changes
// ======================================================================

// resets everything for a fresh shift (also used for the start screen backdrop)
function newShift() {
  guests = [];
  allGuests = [];
  everyone = [];
  openTasks = [];
  allTickets = [];
  toasts = [];
  for (let i = 0; i < seats.length; i++) seats[i] = null;
  cleanGlasses = [];
  dirtyGlasses = [];
  nextGlassId = 1;
  for (let i = 0; i < 8; i++) cleanGlasses.push(new Glass(nextGlassId++));

  bartender = new Bartender(0, -120);
  server = new Server(-200, 190);
  everyone.push(bartender);
  everyone.push(server);
  setupStations();

  // pick tonight's side duty at random from the static array
  const duty = randInt(SIDE_DUTIES.length);
  sideDuty = new SideDuty(duty);
  openTasks.push(sideDuty);

  report = new ShiftReport();
  gameTime = 0;
  guestTimer = 2;
  ticketTimer = 6;
  recordTimer = 0;
  lastCallAnnounced = false;
  nextGuestId = 1;
  nextTicketNum = 1;
  nameOffset = randInt(GUEST_NAMES.length);
  searchResult = '';
}

function goToBriefing() {
  newShift();
  gameState = GS_BRIEFING;
}

function startShift() {
  shiftLength = round(shiftSlider.value) * 60;
  rushLevel = round(rushSlider.value);
  newShiftKeepDuty();
  gameState = GS_SERVICE;
  toast("Doors are open! Tonight's side duty: " + sideDuty.getLabel());
}

// same as newShift but keeps the side duty the player already saw on the briefing
function newShiftKeepDuty() {
  const duty = sideDuty.index;
  newShift();
  openTasks.splice(openTasks.indexOf(sideDuty), 1);
  sideDuty = new SideDuty(duty);
  openTasks.push(sideDuty);
}

function endShift() {
  gameState = GS_END;
  report.finish();
  report.writeFile();
}

function isLastCall() {
  return gameTime > shiftLength - 25;
}

function rushFactor() {
  if (rushLevel === 1) return 0.7;
  if (rushLevel === 3) return 1.4;
  return 1.0;
}

// ======================================================================
//  main update while the shift is running
// ======================================================================
function updateService(dt) {
  gameTime += dt;

  bartender.update(dt);
  server.update(dt);

  // update guests backwards so we can remove the ones that walked out
  for (let i = guests.length - 1; i >= 0; i--) {
    const g = guests[i];
    g.update(dt);
    if (g.gone) guests.splice(i, 1);
  }

  // all the tasks share the same methods so one loop handles tickets, food and the side duty
  for (let i = openTasks.length - 1; i >= 0; i--) {
    const t = openTasks[i];
    t.update(dt);
    if (t.isExpired()) {
      if (t instanceof DrinkTicket) {
        report.ticketsMissed++;
        toast('Ticket #' + t.number + ' (' + t.getLabel() + ') died on the rail!');
        server.say(SERVER_GRIPES[randInt(SERVER_GRIPES.length)]);
      }
      openTasks.splice(i, 1);
    } else if (t.isDone() && !(t instanceof SideDuty)) {
      openTasks.splice(i, 1);
    }
  }

  // spawning (stops at last call)
  if (!isLastCall()) {
    guestTimer -= dt;
    if (guestTimer <= 0) {
      trySpawnGuest();
      guestTimer = random(8, 14) / rushFactor();
    }
    ticketTimer -= dt;
    if (ticketTimer <= 0) {
      spawnTicket();
      ticketTimer = random(9, 15) / rushFactor();
    }
  } else if (!lastCallAnnounced) {
    lastCallAnnounced = true;
    toast('LAST CALL!  No new guests or tickets - finish up!');
  }

  // record everyone's x,z every half second for the movement report
  recordTimer -= dt;
  if (recordTimer <= 0) {
    recordTimer = 0.5;
    bartender.recordPosition();
    server.recordPosition();
    for (const g of guests) g.recordPosition();
  }

  updateToasts(dt);

  if (gameTime >= shiftLength) endShift();
}

// on the start screen the bar still looks alive (server wanders, guests sit)
function updateBackground(dt) {
  server.update(dt);
  for (const g of guests) g.fidget(dt);
  updateToasts(dt);
}

function trySpawnGuest() {
  // find the empty stools (loop through the static seat array)
  const empty = [];
  for (let i = 0; i < seats.length; i++) {
    if (seats[i] == null) empty.push(i);
  }
  if (empty.length === 0) return;
  const seat = empty[randInt(empty.length)];
  const g = new BarTopCustomer(nextGuestId++, seat);
  seats[seat] = g;
  guests.push(g);
  allGuests.push(g);
  everyone.push(g);
}

function spawnTicket() {
  let open = 0;
  for (const t of openTasks) {
    if (t instanceof DrinkTicket) open++;
  }
  if (open >= 6) return;   // rail is full
  const drink = randInt(DRINK_NAMES.length);
  let limit = random(34, 46);
  if (rushLevel === 3) limit *= 0.85;
  if (rushLevel === 1) limit *= 1.2;
  const t = new DrinkTicket(nextTicketNum++, drink, limit);
  openTasks.push(t);
  allTickets.push(t);
  toast('Ticket #' + t.number + ': ' + DRINK_NAMES[drink] + ' for table ' + t.table);
}

// ======================================================================
//  interactions (called by the bartender once he walks up to something)
// ======================================================================
function useStation(s) {
  const holding = bartender.holding;
  switch (s.type) {
    case ST_DRINK:
      if (holding != null) {
        toast('Your hands are full!  (Q to dump a drink)');
      } else if (cleanGlasses.length === 0) {
        toast('Out of clean glasses! Wash some at the glass washer.');
      } else {
        bartender.startAction(ACT_POUR, POUR_TIMES[s.drinkType], s);
      }
      break;

    case ST_WELL: {
      if (holding == null || holding.kind !== ITEM_DRINK) {
        toast('The service well is where you drop drinks for server tickets.');
        break;
      }
      const t = findOldestTicket(holding.drinkType);   // linear search through the rail
      if (t == null) {
        toast('No ticket is waiting on a ' + DRINK_NAMES[holding.drinkType] + '.');
      } else {
        t.complete();
        dirtyGlasses.push(holding.glass);   // server will bring the glass back dirty
        bartender.holding = null;
        server.goPickUp();
        toast('Ticket #' + t.number + ' done! +$' + nf(DRINK_PRICES[t.drinkType], 0, 2));
      }
      break;
    }

    case ST_KITCHEN: {
      if (holding != null) {
        toast('Your hands are full!');
        break;
      }
      const ready = findFood(true);
      if (ready != null) {
        ready.pickedUp = true;
        bartender.holding = new Item(ready);
        toast('Picked up ' + ready.foodName + ' for seat ' + (ready.guest.seat + 1));
      } else {
        const cooking = findFood(false);
        if (cooking == null) toast('Nothing in the window.');
        else toast('Kitchen: "' + ceil(cooking.getTimeLeft()) + ' more seconds on the ' + cooking.foodName + '!"');
      }
      break;
    }

    case ST_WASHER:
      if (holding != null) toast('Your hands are full!');
      else if (dirtyGlasses.length === 0) toast('No dirty glasses right now.');
      else bartender.startAction(ACT_WASH, 1.6, s);
      break;

    case ST_DUTY:
      if (sideDuty.isDone()) toast('Side duty is already done. Nice!');
      else if (holding != null) toast('Your hands are full!');
      else bartender.startAction(ACT_CHOP, 0.6, s);
      break;

    case ST_SINK:
      if (holding == null) toast('Made a drink wrong? Bring it here to dump it (or press Q).');
      else dumpHeldItem();
      break;
  }
}

// true if a ticket or a waiting guest wants this drink (used for the sink hint)
function drinkIsWanted(drinkType) {
  if (findOldestTicket(drinkType) != null) return true;
  for (const g of guests) {
    if (g.isWaitingOnBar() && g.need === NEED_DRINK && g.drinkWanted === drinkType) return true;
  }
  return false;
}

// called when a timed action (pour / wash / chop) finishes
function finishAction(action, s) {
  if (action === ACT_POUR) {
    const g = cleanGlasses.pop();
    bartender.holding = new Item(s.drinkType, g);
    toast('Poured a ' + DRINK_NAMES[s.drinkType] + '.');
  } else if (action === ACT_WASH) {
    let n = 0;
    while (dirtyGlasses.length > 0 && n < 6) {
      cleanGlasses.push(dirtyGlasses.pop());
      n++;
    }
    report.glassesWashed += n;
    toast('Washed ' + n + ' glasses.');
  } else if (action === ACT_CHOP) {
    sideDuty.progress++;
    if (sideDuty.progress >= sideDuty.goal) {
      sideDuty.complete();
      toast('Side duty done: ' + sideDuty.getLabel() + '!');
    }
  }
}

function serveGuest(g) {
  const holding = bartender.holding;
  if (g.state === G_WALK_IN || g.state === G_LEAVING) return;
  if (g.state === G_DRINKING || g.state === G_EATING) {
    g.say("I'm good for now, thanks!");
    return;
  }
  switch (g.need) {
    case NEED_ORDER:
      g.takeOrder();
      break;
    case NEED_DRINK:
      if (holding != null && holding.kind === ITEM_DRINK) {
        if (holding.drinkType === g.drinkWanted) {
          g.serveDrink(holding.glass);
          bartender.holding = null;
        } else {
          g.say("That's not what I ordered!");
          toast('Wrong drink! Dump it in the sink or press Q.');
        }
      } else {
        g.say('Still waiting on my ' + DRINK_NAMES[g.drinkWanted] + '!');
      }
      break;
    case NEED_FOOD:
      if (holding != null && holding.kind === ITEM_PLATE) {
        if (holding.food.guest === g) {
          holding.food.complete();
          g.serveFood();
          bartender.holding = null;
        } else {
          g.say("That's not mine, that's for seat " + (holding.food.guest.seat + 1) + '.');
        }
      } else {
        g.say('Any update on my ' + g.foodWanted + '?');
      }
      break;
  }
}

// linear search: oldest open ticket that wants this drink
function findOldestTicket(drinkType) {
  let best = null;
  for (const t of openTasks) {
    if (t instanceof DrinkTicket) {
      if (!t.isDone() && !t.isExpired() && t.drinkType === drinkType) {
        if (best == null || t.number < best.number) best = t;
      }
    }
  }
  return best;
}

// finds a food order in the window. ready=true -> cooked and not picked up yet
function findFood(ready) {
  for (const t of openTasks) {
    if (t instanceof FoodPickup) {
      if (t.pickedUp || t.isDone()) continue;
      if (ready && t.isReady()) return t;
      if (!ready && !t.isReady()) return t;
    }
  }
  return null;
}

function dumpHeldItem() {
  const h = bartender.holding;
  if (h == null) return;
  if (h.kind === ITEM_PLATE) {
    toast("You can't throw out someone's food! Bring it to seat " + (h.food.guest.seat + 1) + '.');
    return;
  }
  dirtyGlasses.push(h.glass);
  bartender.holding = null;
  report.drinksDumped++;
  toast('Dumped the ' + DRINK_NAMES[h.drinkType] + ' down the sink.');
}

// ======================================================================
//  input
// ======================================================================
function keyPressed() {
  if (keyCode === ESCAPE) {
    if (gameState === GS_SERVICE) gameState = GS_PAUSED;
    else if (gameState === GS_PAUSED) resumeGame();
    return false;
  }
  if (gameState === GS_END) {
    searchBox.type(key, keyCode);
    if (keyCode === ENTER) doSearch(true);
    return false;
  }
  if (keyCode === UP_ARROW) keyUp = true;
  if (keyCode === DOWN_ARROW) keyDown = true;
  if (keyCode === LEFT_ARROW) keyLeft = true;
  if (keyCode === RIGHT_ARROW) keyRight = true;

  const k = key.length === 1 ? key.toLowerCase() : '';
  if (k === 'w') keyUp = true;
  if (k === 's') keyDown = true;
  if (k === 'a') keyLeft = true;
  if (k === 'd') keyRight = true;

  if (gameState === GS_SERVICE) {
    if (k === ' ') bartender.useNearest();
    if (k === 'q') dumpHeldItem();
    if (k === 'p') gameState = GS_PAUSED;
  } else if (gameState === GS_PAUSED) {
    if (k === 'p') resumeGame();
  } else if (gameState === GS_START) {
    if (keyCode === ENTER || k === ' ') goToBriefing();
  } else if (gameState === GS_BRIEFING) {
    if (keyCode === ENTER) startShift();
  }
  return false;   // stops the arrow keys / space from scrolling the page
}

function keyReleased() {
  if (keyCode === UP_ARROW) keyUp = false;
  if (keyCode === DOWN_ARROW) keyDown = false;
  if (keyCode === LEFT_ARROW) keyLeft = false;
  if (keyCode === RIGHT_ARROW) keyRight = false;
  const k = key.length === 1 ? key.toLowerCase() : '';
  if (k === 'w') keyUp = false;
  if (k === 's') keyDown = false;
  if (k === 'a') keyLeft = false;
  if (k === 'd') keyRight = false;
  return false;
}

// if the window loses focus mid-walk, don't keep walking forever
window.addEventListener('blur', () => {
  keyUp = keyDown = keyLeft = keyRight = false;
});

function resumeGame() {
  gameState = GS_SERVICE;
  lastMillis = millis();
  keyUp = keyDown = keyLeft = keyRight = false;
}

function mousePressed() {
  window.focus();   // inside the website's frame, make sure the keyboard comes to the game
  switch (gameState) {
    case GS_START:
      if (startBtn.over()) goToBriefing();
      else if (fullBtn.over()) fullscreen(!fullscreen());
      break;
    case GS_BRIEFING:
      shiftSlider.press();
      rushSlider.press();
      if (letsGoBtn.over()) startShift();
      else if (backBtn.over()) gameState = GS_START;
      break;
    case GS_SERVICE:
      if (pauseBtn.over()) {
        gameState = GS_PAUSED;
        return;
      }
      if (bartender.holding != null && bartender.holding.kind === ITEM_DRINK && dumpBtn.over()) {
        dumpHeldItem();
        return;
      }
      clickWorld();
      break;
    case GS_PAUSED:
      if (resumeBtn.over()) resumeGame();
      else if (endEarlyBtn.over()) endShift();
      break;
    case GS_END:
      searchBox.click();
      if (findGuestBtn.over()) doSearch(true);
      else if (findTicketBtn.over()) doSearch(false);
      else if (saveReportBtn.over()) report.download(false);
      else if (saveCsvBtn.over()) report.download(true);
      else if (againBtn.over()) goToBriefing();
      else if (menuBtn.over()) {
        newShift();
        gameState = GS_START;
      }
      break;
  }
}

function mouseDragged() {
  if (gameState === GS_BRIEFING) {
    shiftSlider.drag();
    rushSlider.drag();
  }
}

function mouseReleased() {
  shiftSlider.release();
  rushSlider.release();
}

// mouse picking: every guest + station stores where it ended up on screen (screenPos)
// so we just find whatever is closest to the mouse
function clickWorld() {
  let bestD = 9999;
  let bestStation = null;
  let bestGuest = null;
  for (const s of stations) {
    const d = dist(mx(), my(), s.sx, s.sy);
    if (d < 55 && d < bestD) {
      bestD = d;
      bestStation = s;
    }
  }
  for (const g of guests) {
    if (!g.isSeated()) continue;
    const d = min(dist(mx(), my(), g.sx, g.sy), dist(mx(), my(), g.hx, g.hy + 20));
    if (d < 50 && d < bestD) {
      bestD = d;
      bestGuest = g;
      bestStation = null;
    }
  }
  if (bestGuest != null) bartender.setTarget(null, bestGuest);
  else if (bestStation != null) bartender.setTarget(bestStation, null);
}

// ======================================================================
//  UI scaling
// ======================================================================
function updateUIScale() {
  uiScale = min(width / UI_W, height / UI_H);
  uiOffX = (width - UI_W * uiScale) / 2;
  uiOffY = (height - UI_H * uiScale) / 2;
}

// mouse position in the 1280 x 720 UI space
function mx() { return (mouseX - uiOffX) / uiScale; }
function my() { return (mouseY - uiOffY) / uiScale; }

// turns a real screen position into the UI space
function toUIx(px) { return (px - uiOffX) / uiScale; }
function toUIy(py) { return (py - uiOffY) / uiScale; }

// ======================================================================
//  toasts (little messages at the bottom of the screen)
// ======================================================================
class Toast {
  constructor(m) {
    this.msg = m;
    this.life = 3.5;
  }
}

function toast(m) {
  toasts.push(new Toast(m));
  if (toasts.length > 4) toasts.shift();
}

function updateToasts(dt) {
  for (let i = toasts.length - 1; i >= 0; i--) {
    toasts[i].life -= dt;
    if (toasts[i].life <= 0) toasts.splice(i, 1);
  }
}
