// Task - "INTERFACE" for every job the bartender has to do during a shift.
// DrinkTicket, FoodPickup and SideDuty all have the same methods, so the main loop can update
// all of them in one array without caring which kind it is:
//   update(dt), complete(), getTimeLeft(), isDone(), isExpired(), getLabel()
class Task {}

// ---------------------------------------------------------------
// a server ticket on the rail: make the drink and drop it at the service well before time runs out
class DrinkTicket extends Task {
  constructor(number, drinkType, timeLimit) {
    super();
    this.number = number;
    this.drinkType = drinkType;
    this.timeLimit = timeLimit;
    this.timeLeft = timeLimit;
    this.table = 10 + randInt(31);
    this.done = false;
    this.expired = false;
    this.createdAt = gameTime;
    this.finishedAt = -1;
  }

  update(dt) {
    if (this.done || this.expired) return;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.expired = true;
    }
  }

  complete() {
    this.done = true;
    this.finishedAt = gameTime;
    report.sales += DRINK_PRICES[this.drinkType];
    report.ticketSales += DRINK_PRICES[this.drinkType];
    report.ticketsDone++;
  }

  getTimeLeft() { return this.timeLeft; }
  isDone() { return this.done; }
  isExpired() { return this.expired; }
  getLabel() { return DRINK_NAMES[this.drinkType]; }

  status() {
    if (this.done) return 'made in ' + nf(this.finishedAt - this.createdAt, 0, 1) + 's';
    if (this.expired) return 'MISSED';
    return 'still open';
  }
}

// ---------------------------------------------------------------
// food for a bar top guest: kitchen cooks it, then you pick it up from the window and run it
class FoodPickup extends Task {
  constructor(guest, foodIndex, cookTime) {
    super();
    this.guest = guest;
    this.foodIndex = foodIndex;
    this.foodName = FOOD_NAMES[foodIndex];
    this.cookTime = cookTime;
    this.pickedUp = false;
    this.done = false;
    this.cancelled = false;
  }

  update(dt) {
    if (this.cookTime > 0) this.cookTime -= dt;
  }

  isReady() { return this.cookTime <= 0; }
  cancel() { this.cancelled = true; }
  complete() { this.done = true; }
  getTimeLeft() { return max(0, this.cookTime); }
  isDone() { return this.done || this.cancelled; }
  isExpired() { return false; }   // the guest's patience is the timer for food
  getLabel() { return this.foodName + ' (seat ' + (this.guest.seat + 1) + ')'; }
}

// ---------------------------------------------------------------
// tonight's side duty (picked at random from the static array). click the station a few times to finish
class SideDuty extends Task {
  constructor(index) {
    super();
    this.index = index;
    this.goal = SIDE_DUTY_GOALS[index];
    this.progress = 0;
    this.done = false;
  }

  update(dt) {}
  complete() { this.done = true; }
  getTimeLeft() { return max(0, shiftLength - gameTime); }   // due by the end of the shift
  isDone() { return this.done; }
  isExpired() { return false; }
  getLabel() { return SIDE_DUTIES[this.index]; }
  ratio() { return constrain(this.progress / this.goal, 0, 1); }
}

// ---------------------------------------------------------------
// Item - whatever the bartender is carrying (one thing at a time, like real life... kind of)
class Item {
  // new Item(drinkType, glass) = a drink,  new Item(foodPickup) = a plate of food
  constructor(a, b) {
    if (a instanceof FoodPickup) {
      this.kind = ITEM_PLATE;
      this.food = a;
      this.drinkType = -1;
    } else {
      this.kind = ITEM_DRINK;
      this.drinkType = a;
      this.glass = b;
    }
  }

  describe() {
    if (this.kind === ITEM_DRINK) return DRINK_NAMES[this.drinkType];
    return this.food.foodName + ' for seat ' + (this.food.guest.seat + 1);
  }
}

// Glass - one glass from the glass rack. the rack is a Stack (array push/pop): pouring pops a clean
// glass off the top, washing pops glasses off the dirty stack and pushes them back on the clean one
class Glass {
  constructor(id) {
    this.id = id;
    this.timesUsed = 0;
  }
}
