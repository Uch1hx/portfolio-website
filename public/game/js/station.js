// Station - a spot behind the bar you can walk up to and use
// (drink stations on the back bar, service well, kitchen window, glass washer, side duty board)

class Station {
  constructor(name, type, x, z) {
    this.name = name;
    this.type = type;
    this.drinkType = -1;
    this.x = x;
    this.z = z;
    this.sx = -1000;   // screen position (for mouse picking), off screen until the first frame
    this.sy = -1000;
  }

  // where the bartender stands to use it (clamped into the area behind the bar)
  standX() { return constrain(this.x, bartender.MIN_X, bartender.MAX_X); }
  standZ() { return constrain(this.z, bartender.MIN_Z, bartender.MAX_Z); }

  inReach() {
    return dist(bartender.x, bartender.z, this.standX(), this.standZ()) < 70;
  }

  mouseOver() {
    return dist(mx(), my(), this.sx, this.sy) < 55;
  }

  computeScreen() {
    const p = screenPos(this.x, -125, this.z);
    this.sx = toUIx(p[0]);
    this.sy = toUIy(p[1]);
  }

  display() {
    pushMatrix();
    translate(this.x, 0, this.z);
    switch (this.type) {
      case ST_DRINK: this.drawDrinkStation(); break;
      case ST_WELL: this.drawWell(); break;
      case ST_KITCHEN: this.drawKitchenWindow(); break;
      case ST_WASHER: this.drawWasher(); break;
      case ST_DUTY: this.drawDutyBoard(); break;
      case ST_SINK: this.drawSink(); break;
    }
    popMatrix();
  }

  // everything on the back bar top sits at y = -92
  drawDrinkStation() {
    translate(0, -92, 0);
    if (this.drinkType === 0) {
      // beer taps: tower + 3 handles (tap_handle.obj)
      fill(190, 190, 200);
      specular(255);
      shininess(20);
      pushMatrix();
      translate(0, -30, 0);
      box(70, 60, 14);
      popMatrix();
      const hc = [color(200, 40, 40), color(30, 120, 60), color(230, 180, 40)];
      for (let i = -1; i <= 1; i++) {
        pushMatrix();
        translate(i * 22, -48, 9);
        fill(hc[i + 1]);
        if (tapShape != null) drawObj(tapShape, 26, false);
        else {
          translate(0, -12, 0);
          box(7, 26, 7);
        }
        popMatrix();
      }
      specular(0);
      fill(40);
      pushMatrix();
      translate(0, -2, 18);
      box(70, 4, 18);   // drip tray
      popMatrix();
    } else if (this.drinkType === 1) {
      // wine fridge with bottles lying inside
      fill(50, 50, 55);
      pushMatrix();
      translate(0, -32, 0);
      box(80, 64, 34);
      popMatrix();
      fill(255, 230, 190);
      emissive(60, 50, 30);
      pushMatrix();
      translate(0, -32, 17.5);
      box(68, 52, 1);   // glass door glow
      popMatrix();
      emissive(0);
      for (let i = 0; i < 3; i++) {
        pushMatrix();
        translate(-20 + i * 20, -40, 19);
        fill(i === 1 ? color(220, 210, 160) : color(100, 10, 30));
        drawCylinder(6, 4, 8);
        popMatrix();
      }
    } else if (this.drinkType === 2) {
      // rye bottle + ginger ale soda gun
      drawBottle(-14, 0, color(170, 100, 40), 1.0);
      fill(160);
      pushMatrix();
      translate(22, -10, 0);
      box(16, 20, 16);
      translate(0, -14, 0);
      fill(40);
      box(10, 8, 22);   // soda gun
      popMatrix();
    } else {
      // caesar: clamato, celery, rim salt
      drawBottle(-18, 0, color(190, 45, 35), 1.0);
      fill(230, 220, 210);
      pushMatrix();
      translate(18, 0, 0);
      drawCylinder(14, 6, 14);   // rimmer
      popMatrix();
      fill(120, 190, 70);
      for (let i = 0; i < 3; i++) {
        pushMatrix();
        translate(2 + i * 5, -16, 10);
        box(3, 32, 3);   // celery sticks
        popMatrix();
      }
    }
  }

  drawWell() {
    sign3D('SERVICE WELL', 0, -175, 0, 0);
    // stainless service bar at the end of the bar
    fill(170, 172, 178);
    specular(200);
    shininess(10);
    pushMatrix();
    translate(0, -52, 0);
    box(110, 104, 62);
    popMatrix();
    specular(0);
    // ticket printer + rail
    fill(240);
    pushMatrix();
    translate(-30, -116, -18);
    box(24, 20, 20);
    popMatrix();
    fill(60);
    pushMatrix();
    translate(15, -130, -28);
    box(80, 4, 4);   // ticket rail
    popMatrix();
    // little paper tickets hanging on the rail (one per open ticket)
    let n = 0;
    for (const t of openTasks) {
      if (t instanceof DrinkTicket && !t.isDone()) {
        pushMatrix();
        translate(-15 + n * 14, -120, -26);
        fill(250, 250, 235);
        box(11, 16, 1);
        popMatrix();
        n++;
        if (n > 5) break;
      }
    }
  }

  drawKitchenWindow() {
    sign3D('KITCHEN', 10, -205, 0, HALF_PI);
    // pass shelf + heat lamps in the left wall
    fill(160, 162, 168);
    pushMatrix();
    translate(-8, -100, 0);
    box(36, 6, 120);   // shelf
    popMatrix();
    emissive(255, 90, 30);
    fill(255, 120, 60);
    for (let i = -1; i <= 1; i += 2) {
      pushMatrix();
      translate(-10, -185, i * 30);
      box(18, 6, 26);   // heat lamps
      popMatrix();
    }
    emissive(0);
    // plates waiting in the window
    let n = 0;
    for (const t of openTasks) {
      if (t instanceof FoodPickup) {
        if (t.isReady() && !t.pickedUp && !t.isDone()) {
          pushMatrix();
          translate(-8, -104, -40 + n * 40);
          drawPlate(t.foodName, 1);
          popMatrix();
          n++;
        }
      }
    }
  }

  drawWasher() {
    sign3D('GLASSES', 0, -175, 0, 0);
    // glass washer cabinet
    fill(150, 155, 160);
    pushMatrix();
    translate(0, -45, 0);
    box(80, 90, 50);
    popMatrix();
    // clean glass rack on top: one glass per item in the clean stack
    for (let i = 0; i < cleanGlasses.length; i++) {
      pushMatrix();
      translate(-28 + (i % 4) * 18, -92 - floor(i / 4) * 22, -8 + (i % 2) * 6);
      drawGlass(-1, 0.75, 0);
      popMatrix();
    }
    // bus tub with the dirty ones in front
    fill(60, 60, 65);
    pushMatrix();
    translate(0, -100, 30);
    box(60, 16, 24);
    popMatrix();
    for (let j = 0; j < min(dirtyGlasses.length, 6); j++) {
      pushMatrix();
      translate(-20 + j * 8, -108, 30);
      rotateZ(0.5);
      fill(150, 160, 140);
      drawCylinder(4, 14, 6);
      popMatrix();
    }
  }

  drawSink() {
    translate(0, -92, 0);
    // steel basin sunk into the back bar
    fill(175, 178, 185);
    specular(220);
    shininess(15);
    pushMatrix();
    translate(0, -3, 0);
    box(70, 6, 40);
    popMatrix();
    fill(60, 65, 75);
    pushMatrix();
    translate(0, -6.5, 0);
    box(58, 1, 30);   // dark inside of the sink
    popMatrix();
    // faucet
    fill(190, 192, 200);
    pushMatrix();
    translate(0, 0, -16);
    drawCylinder(3, 30, 8);
    translate(0, -30, 8);
    box(5, 5, 18);
    popMatrix();
    specular(0);
  }

  drawDutyBoard() {
    sign3D('PREP', 0, -175, 0, 0);
    // prep table - shows something different for each side duty
    fill(120, 80, 50);
    pushMatrix();
    translate(0, -45, 0);
    box(80, 90, 50);
    popMatrix();
    if (sideDuty.index === 3) {
      // recycling bins (they disappear as you haul them out)
      const left = sideDuty.goal - sideDuty.progress;
      for (let i = 0; i < left; i++) {
        pushMatrix();
        translate(-30 + i * 20, -105, 0);
        fill(40, 90, 200);
        box(18, 26, 18);
        popMatrix();
      }
    } else {
      // cutting board with cut fruit piling up
      fill(220, 200, 160);
      pushMatrix();
      translate(0, -92, 0);
      box(60, 3, 34);
      popMatrix();
      const fruit = sideDuty.index === 2 ? color(200, 40, 50) : color(120, 200, 60);
      for (let i = 0; i < sideDuty.progress; i++) {
        pushMatrix();
        translate(-24 + (i % 5) * 12, -97, -8 + floor(i / 5) * 14);
        fill(i % 2 === 0 || sideDuty.index !== 1 ? fruit : color(240, 220, 60));
        sphere(5);
        popMatrix();
      }
    }
  }
}

// small black sign with text so you can find things (ry turns it to face the room)
function sign3D(s, sx, sy, sz, ry) {
  const sign = signTexture(s, 16, color(255, 220, 120), color(15), 'rgba(255,190,60,0.9)');
  pushMatrix();
  translate(sx, sy, sz);
  rotateY(ry);
  fill(15);
  box(sign.w, 24, 2);
  translate(0, 0, 1.1);
  drawSignPlane(sign, sign.w, 24);
  popMatrix();
}

function setupStations() {
  stations = [];
  for (let i = 0; i < 4; i++) {
    stations[i] = new Station(DRINK_NAMES[i], ST_DRINK, -245 + i * 122, -218);
    stations[i].drinkType = i;
  }
  stations[4] = new Station('Service well', ST_WELL, 372, -20);
  stations[5] = new Station('Kitchen window', ST_KITCHEN, -432, -110);
  stations[6] = new Station('Glass washer', ST_WASHER, 372, -222);
  stations[7] = new Station('Side duty', ST_DUTY, -372, -222);
  stations[8] = new Station('Sink', ST_SINK, 245, -218);   // dump drinks you made wrong
}
