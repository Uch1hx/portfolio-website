// Person - "ABSTRACT" grandparent class of everyone in the bar
//   Person -> Customer -> BarTopCustomer
//   Person -> Staff    -> Bartender, Server
//
// everybody is built out of boxes (roblox-ish style) as a hierarchy on the matrix stack:
//   body -> torso -> head
//                 -> shoulder -> upper arm -> elbow -> forearm -> hand -> held item
//        -> hip -> thigh (-> knee -> shin when sitting)
// push()/pop() keep every child attached to its parent, so when the shoulder
// rotates the forearm, hand and whatever is in the hand all move with it (gestures)

class Person {
  constructor(name, x, z) {
    this.id = 0;
    this.name = name;
    this.x = x;               // position on the floor (feet are always at y = 0)
    this.z = z;
    this.facing = 0;          // rotation around y, 0 = facing +z (towards the camera)
    this.moving = false;
    this.sx = -1000;          // where the person is on screen (set every frame)
    this.sy = -1000;
    this.walkCycle = 0;

    // gesture angles (radians) - subclasses change these every frame to animate
    this.rightArmUp = 0; this.rightElbow = 0;
    this.leftArmUp = 0; this.leftElbow = 0;
    this.headTilt = 0; this.headTurn = 0;

    // movement record for the shift report
    this.distanceTravelled = 0;
    this.path = [];

    // speech bubble
    this.bubble = '';
    this.bubbleTimer = 0;

    const skins = [color(255, 220, 180), color(224, 172, 125), color(198, 134, 66), color(141, 85, 36), color(90, 56, 37)];
    const hairs = [color(30, 20, 15), color(80, 50, 25), color(200, 160, 80), color(20, 20, 20), color(120, 40, 20)];
    this.skin = skins[randInt(skins.length)];
    this.hair = hairs[randInt(hairs.length)];
    this.shirt = color(random(40, 230), random(40, 230), random(40, 230));
    this.pants = color(random(20, 80), random(30, 80), random(60, 120));
  }

  // hooks for subclasses (empty by default)
  drawTorsoExtras() {}
  drawHeldItem() {}

  // moves the person and keeps track of how far they walked
  step(dx, dz) {
    this.x += dx;
    this.z += dz;
    const d = sqrt(dx * dx + dz * dz);
    this.distanceTravelled += d;
    this.walkCycle += d * 0.09;
    if (d > 0.01) {
      this.moving = true;
      // turn smoothly towards where we're walking
      const target = atan2(dx, dz);
      this.facing = lerpAngle(this.facing, target, 0.25);
    }
  }

  recordPosition() {
    this.path.push(createVector(this.x, this.z, gameTime));   // z of the vector holds the time
  }

  say(s) {
    this.bubble = s;
    this.bubbleTimer = 3.0;
  }

  updateBubble(dt) {
    if (this.bubbleTimer > 0) this.bubbleTimer -= dt;
  }

  // ---------------- hierarchical body ----------------
  drawBody(seated) {
    const swing = this.moving ? sin(this.walkCycle) * 0.6 : 0;
    pushMatrix();                       // 1. whole body
    translate(this.x, seated ? 2 : 0, this.z);
    rotateY(this.facing);
    noStroke();

    // legs (children of the hips)
    for (let side = -1; side <= 1; side += 2) {
      pushMatrix();
      translate(side * 11, -80, 0);     // hip joint
      fill(this.pants);
      if (seated) {
        rotateX(HALF_PI);               // thigh sticks forward
        translate(0, 20, 0);
        box(16, 40, 18);
        translate(0, 20, 0);            // knee joint
        rotateX(-HALF_PI);              // shin hangs down
        translate(0, 20, 0);
        box(15, 40, 16);
        translate(0, 20, 6);
        fill(30);
        box(16, 6, 24);                 // shoe
      } else {
        rotateX(swing * side);
        translate(0, 40, 0);
        box(16, 80, 18);
        translate(0, 38, 5);
        fill(30);
        box(17, 6, 26);                 // shoe
      }
      popMatrix();
    }

    // torso
    pushMatrix();                       // 2. torso
    translate(0, -110, 0);
    fill(this.shirt);
    box(44, 60, 24);
    this.drawTorsoExtras();

    // head (child of torso)
    pushMatrix();                       // 3. head
    translate(0, -47, 0);
    rotateY(this.headTurn);
    rotateZ(this.headTilt);
    fill(this.skin);
    box(30, 32, 28);
    // eyes + mouth on the front face
    fill(25);
    pushMatrix();
    translate(-7, -3, 14.5);
    box(4, 5, 1);
    translate(14, 0, 0);
    box(4, 5, 1);
    popMatrix();
    pushMatrix();
    translate(0, 8, 14.5);
    fill(150, 60, 60);
    box(10, 2, 1);
    popMatrix();
    // hair on top
    fill(this.hair);
    translate(0, -16, -1);
    box(32, 7, 30);
    popMatrix();                        // end head

    // arms (children of the torso)
    this.drawArm(-1, this.leftArmUp + (this.moving ? swing * 0.7 : 0), this.leftElbow, false);
    this.drawArm(1, this.rightArmUp - (this.moving && this.rightArmUp < 0.3 ? swing * 0.7 : 0), this.rightElbow, true);
    popMatrix();                        // end torso

    popMatrix();                        // end body
  }

  // shoulder -> upper arm -> elbow -> forearm -> hand -> held item
  drawArm(side, up, elbow, right) {
    pushMatrix();
    translate(side * 28, -26, 0);       // shoulder joint
    rotateX(up);                        // positive = raise arm forward
    rotateZ(-side * 0.08);
    fill(this.shirt);
    translate(0, 15, 0);
    box(12, 30, 12);                    // upper arm
    translate(0, 15, 0);                // elbow joint
    rotateX(elbow);
    fill(this.skin);
    translate(0, 13, 0);
    box(10, 26, 10);                    // forearm
    translate(0, 15, 0);                // wrist
    box(11, 8, 11);                     // hand
    if (right) {
      // undo the arm rotations so the held item stays upright (drinks dont spill lol)
      rotateX(-(up + elbow));
      this.drawHeldItem();
    }
    popMatrix();
  }
}

// helper to rotate smoothly between two angles (takes the short way around)
function lerpAngle(a, b, t) {
  let diff = b - a;
  while (diff > PI) diff -= TWO_PI;
  while (diff < -PI) diff += TWO_PI;
  return a + diff * t;
}

// =====================================================================
// Customer - PARENT level (Person -> Customer -> BarTopCustomer)
// anyone who comes in to spend money. keeps track of patience, money spent and tips.
class Customer extends Person {
  constructor(name, x, z) {
    super(name, x, z);
    this.spent = 0;
    this.tip = 0;
    this.moodSum = 0;     // patience ratio added up every time they get served (for the tip)
    this.moodCount = 0;
    this.noiseSeed = random(1000);   // every guest drains patience a bit differently (perlin noise)
    this.maxPatience = random(38, 52);
    if (rushLevel === 1) this.maxPatience *= 1.25;
    if (rushLevel === 3) this.maxPatience *= 0.85;
    this.patience = this.maxPatience;
  }

  patienceRatio() {
    return constrain(this.patience / this.maxPatience, 0, 1);
  }

  // patience goes down at a slightly random rate using noise() so it feels more natural
  drainPatience(dt) {
    const rate = 0.75 + 0.5 * noise(this.noiseSeed + gameTime * 0.15);
    this.patience -= dt * rate;
  }

  refillPatience(amount) {
    this.patience = min(this.maxPatience, this.patience + amount);
  }

  // remember how happy they were at the moment we served them
  recordMood() {
    this.moodSum += this.patienceRatio();
    this.moodCount++;
  }

  // tip between 8% and 25% depending on how long they had to wait on average
  calculateTip() {
    if (this.moodCount === 0 || this.spent === 0) return 0;
    const avg = this.moodSum / this.moodCount;
    const pct = 0.08 + 0.17 * avg;
    return round(this.spent * pct * 100) / 100.0;
  }
}

// =====================================================================
// Staff - PARENT level (Person -> Staff -> Bartender / Server)
// people who work here: they wear the black uniform and can walk to a point
class Staff extends Person {
  constructor(name, position, x, z, speed) {
    super(name, x, z);
    this.position = position;   // job title
    this.speed = speed;
    this.shirt = color(25, 25, 30);   // all black uniform
    this.pants = color(35, 35, 40);
  }

  role() {
    return this.position;
  }

  // walks towards a point, returns true once we arrive
  walkToward(tx, tz, dt) {
    const dx = tx - this.x;
    const dz = tz - this.z;
    const d = sqrt(dx * dx + dz * dz);
    if (d < 4) return true;
    const s = min(this.speed * dt, d);
    this.step((dx / d) * s, (dz / d) * s);
    return d - s < 4;
  }
}

// =====================================================================
// Bartender - CHILD level (Person -> Staff -> Bartender), this is the player
// moves with WASD/arrows inside the area behind the bar. clicking a guest or a station
// makes him walk over there on his own and use it once he arrives.
class Bartender extends Staff {
  constructor(x, z) {
    super('You', 'bartender', x, z, 185);
    this.holding = null;            // drink or plate in his right hand
    // timed action (pouring, washing, chopping)
    this.action = ACT_NONE;
    this.actionTimer = 0;
    this.actionLength = 1;
    this.actionStation = null;
    // auto walk target from a mouse click
    this.targetStation = null;
    this.targetGuest = null;
    // the area behind the bar he is allowed to walk in
    this.MIN_X = -405; this.MAX_X = 405; this.MIN_Z = -182; this.MAX_Z = -58;
    this.facing = PI;
    this.shirt = color(20, 20, 24);
    this.skin = color(198, 134, 66);
    this.hair = color(15, 12, 10);
  }

  update(dt) {
    this.moving = false;
    this.updateBubble(dt);

    // relax the arms back to the idle pose (or the carrying pose)
    const idleUp = this.holding != null ? 1.25 : 0.1;
    const idleElbow = this.holding != null ? 0.35 : 0.15;
    this.rightArmUp = lerp(this.rightArmUp, idleUp, 0.2);
    this.rightElbow = lerp(this.rightElbow, idleElbow, 0.2);
    this.leftArmUp = lerp(this.leftArmUp, 0.1, 0.2);
    this.leftElbow = lerp(this.leftElbow, 0.15, 0.2);

    // busy doing something - can't move until it's done
    if (this.action !== ACT_NONE) {
      this.actionTimer -= dt;
      this.animateAction();
      if (this.actionTimer <= 0) {
        const a = this.action;
        this.action = ACT_NONE;
        finishAction(a, this.actionStation);
      }
      return;
    }

    // keyboard movement (screen up = towards the back bar = -z)
    // poll the keys directly each frame instead of trusting keyPressed/keyReleased
    // flags - a missed keyReleased (focus change, iframe) left him running into a wall
    let vx = 0, vz = 0;
    if (keyIsDown(LEFT_ARROW) || keyIsDown(65)) vx -= 1;    // left / A
    if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) vx += 1;   // right / D
    if (keyIsDown(UP_ARROW) || keyIsDown(87)) vz -= 1;      // up / W
    if (keyIsDown(DOWN_ARROW) || keyIsDown(83)) vz += 1;    // down / S

    // smooth velocity: ease in and out instead of instant full speed / dead stop
    if (this.velX === undefined) { this.velX = 0; this.velZ = 0; }
    let tx = 0, tz = 0;
    if (vx !== 0 || vz !== 0) {
      const len = sqrt(vx * vx + vz * vz);
      const sprint = keyIsDown(16) ? 1.8 : 1;   // hold Shift to sprint
      tx = (vx / len) * this.speed * sprint;
      tz = (vz / len) * this.speed * sprint;
    }
    const ease = min(1, dt * 14);
    this.velX = lerp(this.velX, tx, ease);
    this.velZ = lerp(this.velZ, tz, ease);
    if (abs(this.velX) < 1) this.velX = 0;
    if (abs(this.velZ) < 1) this.velZ = 0;

    if (vx !== 0 || vz !== 0) {
      this.targetStation = null;   // keyboard cancels the click-to-walk
      this.targetGuest = null;
      this.step(this.velX * dt, this.velZ * dt);
    } else if (this.velX !== 0 || this.velZ !== 0) {
      this.step(this.velX * dt, this.velZ * dt);   // glide to a stop
    } else if (this.targetStation != null) {
      if (this.walkToward(this.targetStation.standX(), this.targetStation.standZ(), dt)) {
        const s = this.targetStation;
        this.targetStation = null;
        this.faceTowards(s.x, s.z);
        useStation(s);
      }
    } else if (this.targetGuest != null) {
      const g = this.targetGuest;
      if (!g.isSeated()) {
        this.targetGuest = null;
      } else if (this.walkToward(g.seatX, this.MAX_Z, dt)) {
        this.targetGuest = null;
        this.facing = 0;
        serveGuest(g);
      }
    }
  }

  // keeps him behind the bar
  step(dx, dz) {
    const nx = constrain(this.x + dx, this.MIN_X, this.MAX_X);
    const nz = constrain(this.z + dz, this.MIN_Z, this.MAX_Z);
    super.step(nx - this.x, nz - this.z);
  }

  faceTowards(tx, tz) {
    this.facing = atan2(tx - this.x, tz - this.z);
  }

  setTarget(s, g) {
    if (this.action !== ACT_NONE) {
      toast("Busy! Finish what you're doing first.");
      return;
    }
    this.targetStation = s;
    this.targetGuest = g;
  }

  startAction(a, seconds, s) {
    this.action = a;
    this.actionTimer = seconds;
    this.actionLength = seconds;
    this.actionStation = s;
  }

  actionProgress() {
    return 1 - this.actionTimer / this.actionLength;
  }

  // gestures for each action - just changing joint angles, the hierarchy does the rest
  animateAction() {
    const t = this.actionProgress();
    if (this.action === ACT_POUR) {
      this.rightArmUp = 1.9 + sin(t * PI) * 0.4;
      this.rightElbow = 0.5;
      this.leftArmUp = 1.2;
      this.leftElbow = 0.8;
    } else if (this.action === ACT_WASH) {
      this.rightArmUp = 1.3 + sin(t * 30) * 0.25;
      this.leftArmUp = 1.3 + cos(t * 30) * 0.25;
      this.rightElbow = this.leftElbow = 0.6;
    } else if (this.action === ACT_CHOP) {
      this.rightArmUp = 1.1 + abs(sin(t * TWO_PI * 2)) * 0.9;
      this.rightElbow = 0.9;
      this.leftArmUp = 1.1;
      this.leftElbow = 0.6;
    }
  }

  // SPACE key - use whatever is closest and in reach
  useNearest() {
    if (this.action !== ACT_NONE) return;
    let best = 70;
    let bestS = null;
    let bestG = null;
    for (const s of stations) {
      const d = dist(this.x, this.z, s.standX(), s.standZ());
      if (d < best) {
        best = d;
        bestS = s;
      }
    }
    for (const g of guests) {
      if (!g.isSeated()) continue;
      const d = dist(this.x, this.z, g.seatX, this.MAX_Z);
      if (d < best) {
        best = d;
        bestG = g;
        bestS = null;
      }
    }
    if (bestG != null) {
      this.facing = 0;
      serveGuest(bestG);
    } else if (bestS != null) {
      this.faceTowards(bestS.x, bestS.z);
      useStation(bestS);
    } else {
      toast('Nothing in reach. Walk up to a guest or a station.');
    }
  }

  // apron + name tag drawn on the torso (so it moves with the body)
  drawTorsoExtras() {
    pushMatrix();
    translate(0, 25, 12.5);
    fill(140, 30, 35);
    box(40, 50, 2);       // apron
    translate(9, -45, 0);
    fill(235);
    box(10, 5, 2);        // name tag
    popMatrix();
  }

  drawHeldItem() {
    if (this.holding == null) {
      if (this.action === ACT_CHOP) {
        fill(200);
        translate(0, 0, 10);
        box(3, 3, 22);    // knife
      }
      return;
    }
    if (this.holding.kind === ITEM_DRINK) {
      translate(0, -4, 0);
      drawGlass(this.holding.drinkType, 1, 1);
    } else {
      translate(0, -2, 8);
      drawPlate(this.holding.food.foodName, 1);
    }
  }

  display() {
    this.drawBody(false);
    // little ring on the floor so you can always find yourself
    pushMatrix();
    translate(this.x, -0.6, this.z);
    rotateX(HALF_PI);
    noFill();
    stroke(255, 210, 80);
    strokeWeight(2);
    ellipse(0, 0, 60, 60);
    noStroke();
    popMatrix();
  }
}

// =====================================================================
// Server - CHILD level (Person -> Staff -> Server)
// NPC who works the floor. wanders between tables with random() targets and a noise() speed,
// and comes to the service well to pick up drinks when you finish one of her tickets.
class Server extends Staff {
  constructor(x, z) {
    super('Jas', 'server', x, z, 120);
    this.wanderTimer = 0;
    this.goingToWell = false;
    this.carryTimer = 0;
    this.shirt = color(25, 25, 30);
    this.hair = color(40, 25, 15);
    this.noiseSeed = random(100);
    this.pickNewSpot();
  }

  pickNewSpot() {
    this.tx = random(-390, 390);
    this.tz = random(150, 235);
    this.wanderTimer = random(3, 7);
  }

  goPickUp() {
    this.goingToWell = true;
  }

  update(dt) {
    this.moving = false;
    this.updateBubble(dt);
    const t = gameTime + idleTime;
    // walking speed drifts up and down with perlin noise
    this.speed = 80 + 90 * noise(this.noiseSeed + t * 0.3);

    if (this.carryTimer > 0) this.carryTimer -= dt;
    this.rightArmUp = lerp(this.rightArmUp, this.carryTimer > 0 ? 1.45 : 0.05, 0.15);
    this.rightElbow = lerp(this.rightElbow, this.carryTimer > 0 ? 0.2 : 0.1, 0.15);

    if (this.goingToWell) {
      if (this.walkToward(400, 45, dt)) {
        this.goingToWell = false;
        this.carryTimer = 6;
        this.pickNewSpot();
      }
    } else {
      this.wanderTimer -= dt;
      if (this.walkToward(this.tx, this.tz, dt) || this.wanderTimer <= 0) {
        if (this.wanderTimer <= 0) this.pickNewSpot();
        else this.headTurn = sin(t * 2) * 0.3;   // looking around at her tables
      }
    }
  }

  drawTorsoExtras() {
    // half apron with a notepad
    pushMatrix();
    translate(0, 30, 12.5);
    fill(240);
    box(40, 22, 2);
    translate(-12, 0, 1.5);
    fill(250, 245, 200);
    box(8, 10, 2);
    popMatrix();
  }

  drawHeldItem() {
    if (this.carryTimer > 0) {
      // tray with two drinks on it
      translate(0, -2, 10);
      fill(60);
      pushMatrix();
      rotateX(HALF_PI);
      ellipse(0, 0, 40, 40);
      popMatrix();
      pushMatrix();
      translate(-8, -1, 0);
      drawGlass(0, 0.8, 1);
      translate(16, 0, 0);
      drawGlass(3, 0.8, 1);
      popMatrix();
    }
  }

  display() {
    this.drawBody(false);
  }
}

// =====================================================================
// BarTopCustomer - CHILD level (Person -> Customer -> BarTopCustomer)
// a guest who sits on one of the 6 stools at the bar top.
// has its own finite state machine:
//   WALK_IN -> WAITING -> IMPATIENT -> ANGRY -> LEAVING (if you ignore them)
//   WAITING -> DRINKING -> (orders another / orders food / pays) -> EATING -> LEAVING
class BarTopCustomer extends Customer {
  constructor(id, seat) {
    super(GUEST_NAMES[(id - 1 + nameOffset) % GUEST_NAMES.length], 470, 170);  // they come in the front door
    this.id = id;
    this.seat = seat;
    this.state = G_WALK_IN;
    this.need = NEED_ORDER;
    this.drinkWanted = -1;
    this.foodWanted = '';
    this.hadFood = false;
    this.drinksHad = 0;
    this.waitTotal = 0;          // total seconds spent waiting on the bartender (for sorting)
    this.longestSingleWait = 0;
    this.currentWait = 0;
    this.activityTimer = 0;      // drinking / eating timer
    this.complainTimer = 0;
    this.gone = false;
    this.outcome = 'still at the bar';
    this.glass = null;           // the glass they're drinking from
    this.seatX = SEAT_X[seat];
    this.seatZ = SEAT_Z;
    this.fidgetOffset = 0;
    this.arrivedAt = gameTime;
    // head position on screen (sx, sy come from Person)
    this.hx = -1000;
    this.hy = -1000;
  }

  role() {
    return 'bar top guest';
  }

  isSeated() {
    return this.state !== G_WALK_IN && this.state !== G_LEAVING;
  }

  isWaitingOnBar() {
    return this.state === G_WAITING || this.state === G_IMPATIENT || this.state === G_ANGRY;
  }

  update(dt) {
    this.moving = false;
    this.updateBubble(dt);
    // relax the gestures a bit every frame, the states below push them where they need to be
    this.rightArmUp = lerp(this.rightArmUp, 1.2, 0.1);
    this.rightElbow = lerp(this.rightElbow, 0.4, 0.1);
    this.leftArmUp = lerp(this.leftArmUp, 1.2, 0.1);
    this.leftElbow = lerp(this.leftElbow, 0.4, 0.1);
    this.headTilt = lerp(this.headTilt, 0, 0.1);

    switch (this.state) {
      case G_WALK_IN:
        this.rightArmUp = this.leftArmUp = 0;
        this.rightElbow = this.leftElbow = 0;
        if (this.walkTo(this.seatX, this.seatZ + 25, dt)) {
          this.x = this.seatX;
          this.z = this.seatZ;
          this.facing = PI;   // face the bar
          this.state = G_WAITING;
          this.need = NEED_ORDER;
          this.say('Hi! Can I grab a drink?');
        }
        break;

      case G_WAITING:
      case G_IMPATIENT:
      case G_ANGRY:
        this.drainPatience(dt);
        this.waitTotal += dt;
        this.currentWait += dt;
        this.longestSingleWait = max(this.longestSingleWait, this.currentWait);
        this.updateMood(dt);
        if (this.patience <= 0) this.leaveAngry();
        this.fidget(dt);
        break;

      case G_DRINKING: {
        this.activityTimer -= dt;
        // take a sip every few seconds (raise the glass to the mouth)
        const sip = sin(this.activityTimer * 1.6);
        if (sip > 0.6) {
          this.rightArmUp = 2.2;
          this.rightElbow = 1.4;
          this.headTilt = 0;
        }
        this.fidget(dt);
        if (this.activityTimer <= 0) this.finishDrink();
        break;
      }

      case G_EATING:
        this.activityTimer -= dt;
        this.rightArmUp = 1.3 + 0.4 * abs(sin(this.activityTimer * 4));   // fork up and down
        this.rightElbow = 0.9;
        this.fidget(dt);
        if (this.activityTimer <= 0) this.leaveHappy();
        break;

      case G_LEAVING:
        this.rightArmUp = this.leftArmUp = 0;
        this.rightElbow = this.leftElbow = 0;
        if (this.walkTo(470, 170, dt)) {
          this.gone = true;
          this.recordPosition();
        }
        break;
    }
  }

  // switch between waiting / impatient / angry depending on how much patience is left
  updateMood(dt) {
    const r = this.patienceRatio();
    let newState = G_WAITING;
    if (r < 0.25) newState = G_ANGRY;
    else if (r < 0.55) newState = G_IMPATIENT;

    if (newState !== this.state) {
      if (newState === G_IMPATIENT) this.say(MILD_COMPLAINTS[randInt(MILD_COMPLAINTS.length)]);
      if (newState === G_ANGRY) this.say(ANGRY_COMPLAINTS[randInt(ANGRY_COMPLAINTS.length)]);
      this.state = newState;
      this.complainTimer = 6;
    }
    this.complainTimer -= dt;
    if (this.state === G_ANGRY) {
      // shake a fist at the bartender + complain again every few seconds
      this.rightArmUp = 2.6 + sin(gameTime * 14) * 0.25;
      this.rightElbow = 0.5;
      if (this.complainTimer <= 0) {
        this.say(ANGRY_COMPLAINTS[randInt(ANGRY_COMPLAINTS.length)]);
        this.complainTimer = 6;
      }
    } else if (this.state === G_IMPATIENT) {
      // drum fingers on the bar + tilt head
      this.leftElbow = 0.4 + abs(sin(gameTime * 9)) * 0.3;
      this.headTilt = 0.15;
    }
  }

  // small random movement on the stool using noise() (also shows up in the movement report)
  fidget(dt) {
    const target = (noise(this.noiseSeed * 2 + idleTime * 0.4 + gameTime * 0.4) - 0.5) * 10;
    const dx = (target - this.fidgetOffset) * 0.1;
    this.fidgetOffset += dx;
    this.x = this.seatX + this.fidgetOffset;
    this.distanceTravelled += abs(dx);
  }

  // walk in a straight line, true when we got there
  walkTo(tx, tz, dt) {
    const dx = tx - this.x;
    const dz = tz - this.z;
    const d = sqrt(dx * dx + dz * dz);
    if (d < 3) return true;
    const s = min(110 * dt, d);
    this.step((dx / d) * s, (dz / d) * s);
    return false;
  }

  takeOrder() {
    this.drinkWanted = randInt(DRINK_NAMES.length);
    this.need = NEED_DRINK;
    this.refillPatience(this.maxPatience * 0.35);
    this.currentWait = 0;
    this.say('Can I get a ' + DRINK_NAMES[this.drinkWanted] + '?');
  }

  serveDrink(g) {
    this.glass = g;
    this.recordMood();
    this.spent += DRINK_PRICES[this.drinkWanted];
    report.sales += DRINK_PRICES[this.drinkWanted];
    report.drinksServed++;
    this.state = G_DRINKING;
    this.activityTimer = random(10, 16);
    this.currentWait = 0;
    this.say('Thanks!');
  }

  finishDrink() {
    this.drinksHad++;
    if (this.glass != null) dirtyGlasses.push(this.glass);   // empty glass goes to the bus tub
    this.glass = null;
    this.patience = this.maxPatience * 0.9;
    const r = random(1);
    if (isLastCall()) {
      this.leaveHappy();
    } else if (r < 0.35 && this.drinksHad < 3) {
      this.need = NEED_ORDER;
      this.state = G_WAITING;
      this.say('Ready for another one!');
    } else if (r < 0.7 && !this.hadFood) {
      this.orderFood();
    } else {
      this.leaveHappy();
    }
  }

  orderFood() {
    this.hadFood = true;
    const f = randInt(FOOD_NAMES.length);
    this.foodWanted = FOOD_NAMES[f];
    this.need = NEED_FOOD;
    this.state = G_WAITING;
    this.patience = this.maxPatience;
    const order = new FoodPickup(this, f, random(7, 12));
    openTasks.push(order);
    this.say('Can I also get the ' + this.foodWanted + '?');
  }

  serveFood() {
    this.recordMood();
    let f = 0;
    for (let i = 0; i < FOOD_NAMES.length; i++) {
      if (FOOD_NAMES[i] === this.foodWanted) f = i;
    }
    this.spent += FOOD_PRICES[f];
    report.sales += FOOD_PRICES[f];
    report.foodServed++;
    this.state = G_EATING;
    this.activityTimer = random(10, 14);
    this.currentWait = 0;
    this.say('Ooh that looks good!');
  }

  leaveHappy() {
    this.tip = this.calculateTip();
    report.tips += this.tip;
    report.guestsHappy++;
    this.outcome = 'left happy';
    this.say(this.tip > 0 ? "Thanks! Here's a tip." : 'Night!');
    this.leaveSeat();
  }

  leaveAngry() {
    this.tip = 0;
    report.guestsLost++;
    this.outcome = 'LEFT ANGRY';
    this.say("Forget it, I'm outta here!");
    toast(this.name + ' (seat ' + (this.seat + 1) + ') got sick of waiting and left!');
    // if they were waiting on food, the kitchen order gets thrown out
    for (const t of openTasks) {
      if (t instanceof FoodPickup && t.guest === this) t.cancel();
    }
    this.leaveSeat();
  }

  leaveSeat() {
    this.state = G_LEAVING;
    seats[this.seat] = null;
    if (this.glass != null) dirtyGlasses.push(this.glass);
    this.glass = null;
    // if the bartender is carrying this guest's food it just gets tossed
    const h = bartender.holding;
    if (h != null && h.kind === ITEM_PLATE && h.food.guest === this) {
      bartender.holding = null;
    }
  }

  // ---------------- drawing ----------------
  display() {
    this.drawBody(this.isSeated());
    // plate of food sits on the bar in front of them
    if (this.state === G_EATING) {
      pushMatrix();
      translate(this.seatX, -110, 14);
      drawPlate(this.foodWanted, this.activityTimer / 14.0);
      popMatrix();
    }
  }

  drawHeldItem() {
    if (this.state === G_DRINKING && this.glass != null) {
      translate(0, -4, 0);
      drawGlass(this.drinkWanted, 1, constrain(this.activityTimer / 14.0, 0.15, 1));
    }
  }

  computeScreen() {
    let p = screenPos(this.x, -105, this.z);
    this.sx = toUIx(p[0]);
    this.sy = toUIy(p[1]);
    p = screenPos(this.x, -195, this.z);
    this.hx = toUIx(p[0]);
    this.hy = toUIy(p[1]);
  }

  moodColor() {
    const r = this.patienceRatio();
    if (r > 0.55) return color(80, 200, 90);
    if (r > 0.25) return color(240, 190, 40);
    return color(230, 50, 40);
  }
}
