// ShiftReport - keeps the numbers for the shift, then at the end:
//   - SORTS the guests by how long they waited (insertion sort)
//   - SORTS everyone by how far they walked (selection sort) -> movement ranking
//   - SEARCHES for the longest waiting guest (linear search)
//   - SEARCHES for a guest / ticket by number from the text box (binary search)
//   - builds shift_report.txt + movement_log.csv (downloaded from the end screen on the web)

class ShiftReport {
  constructor() {
    this.sales = 0;
    this.ticketSales = 0;
    this.tips = 0;
    this.tipout = 0;
    this.drinksServed = 0;
    this.foodServed = 0;
    this.ticketsDone = 0;
    this.ticketsMissed = 0;
    this.guestsHappy = 0;
    this.guestsLost = 0;
    this.glassesWashed = 0;
    this.drinksDumped = 0;
    this.sortedByWait = [];
    this.movementRanking = [];
    this.reportLines = [];
    this.csvLines = [];
  }

  finish() {
    this.tipout = round(this.ticketSales * 0.05 * 100) / 100.0;   // servers tip the bar 5% of their drink sales
    this.sortedByWait = this.sortByWait(allGuests);
    this.movementRanking = this.sortByDistance(everyone);
  }

  // ---------- insertion sort: longest wait first ----------
  sortByWait(list) {
    const arr = list.slice();
    for (let i = 1; i < arr.length; i++) {
      const key = arr[i];
      let j = i - 1;
      while (j >= 0 && arr[j].waitTotal < key.waitTotal) {
        arr[j + 1] = arr[j];
        j--;
      }
      arr[j + 1] = key;
    }
    return arr;
  }

  // ---------- selection sort: furthest walked first ----------
  sortByDistance(list) {
    const arr = list.slice();
    for (let i = 0; i < arr.length - 1; i++) {
      let maxIndex = i;
      for (let j = i + 1; j < arr.length; j++) {
        if (arr[j].distanceTravelled > arr[maxIndex].distanceTravelled) maxIndex = j;
      }
      const temp = arr[i];
      arr[i] = arr[maxIndex];
      arr[maxIndex] = temp;
    }
    return arr;
  }

  // ---------- linear search: guest who waited the longest ----------
  findLongestWait() {
    let best = null;
    for (let i = 0; i < allGuests.length; i++) {
      const g = allGuests[i];
      if (best == null || g.waitTotal > best.waitTotal) best = g;
    }
    return best;
  }

  // ---------- binary search: guests are added in id order, so the list is already sorted ----------
  binarySearchGuest(id) {
    let lo = 0;
    let hi = allGuests.length - 1;
    while (lo <= hi) {
      const mid = floor((lo + hi) / 2);
      const midId = allGuests[mid].id;
      if (midId === id) return allGuests[mid];
      if (midId < id) lo = mid + 1;
      else hi = mid - 1;
    }
    return null;
  }

  binarySearchTicket(num) {
    let lo = 0;
    let hi = allTickets.length - 1;
    while (lo <= hi) {
      const mid = floor((lo + hi) / 2);
      const midNum = allTickets[mid].number;
      if (midNum === num) return allTickets[mid];
      if (midNum < num) lo = mid + 1;
      else hi = mid - 1;
    }
    return null;
  }

  stars() {
    let s = 5;
    s -= this.guestsLost * 0.75;
    s -= this.ticketsMissed * 0.5;
    if (!sideDuty.isDone()) s -= 1;
    if (this.drinksServed + this.ticketsDone === 0) s = 1;
    return constrain(round(s), 1, 5);
  }

  verdict() {
    const s = this.stars();
    if (s === 5) return 'Manager says: you can close every night.';
    if (s === 4) return 'Solid shift. The regulars like you.';
    if (s === 3) return 'Not bad, but a few people were left hanging.';
    if (s === 2) return 'Rough night... the reviews are gonna hurt.';
    return 'The GM wants to talk to you tomorrow.';
  }

  // ---------- file output (same text as the Processing version wrote) ----------
  writeFile() {
    const stamp = year() + '-' + nf(month(), 2) + '-' + nf(day(), 2) + ' ' + nf(hour(), 2) + ':' + nf(minute(), 2);
    const out = [];
    out.push('LAST CALL - SHIFT REPORT');
    out.push('generated ' + stamp);
    out.push('shift length: ' + round(shiftLength / 60) + ' min   rush: ' + RUSH_NAMES[rushLevel - 1]);
    out.push('side duty: ' + sideDuty.getLabel() + ' -> ' + (sideDuty.isDone() ? 'done' : 'NOT done (' + sideDuty.progress + '/' + sideDuty.goal + ')'));
    out.push('rating: ' + this.stars() + '/5  ' + this.verdict());
    out.push('');
    out.push('---- MONEY ----');
    out.push('total sales:      ' + money(this.sales));
    out.push('ticket sales:     ' + money(this.ticketSales));
    out.push('bar top tips:     ' + money(this.tips));
    out.push('server tipout:    ' + money(this.tipout));
    out.push('take home:        ' + money(this.tips + this.tipout));
    out.push('');
    out.push('---- SERVICE ----');
    out.push('drinks served at the bar top: ' + this.drinksServed);
    out.push('food run: ' + this.foodServed);
    out.push('tickets done / missed: ' + this.ticketsDone + ' / ' + this.ticketsMissed);
    out.push('guests happy / lost: ' + this.guestsHappy + ' / ' + this.guestsLost);
    out.push('glasses washed: ' + this.glassesWashed + '   drinks dumped: ' + this.drinksDumped);
    out.push('');

    out.push('---- BAR TOP GUESTS SORTED BY TOTAL WAIT (insertion sort, longest first) ----');
    out.push('rank  guest#  name        seat  seat(x,z)     wait(s)  longest(s)  outcome           spent    tip');
    for (let i = 0; i < this.sortedByWait.length; i++) {
      const g = this.sortedByWait[i];
      out.push(pad('' + (i + 1), 6) + pad('#' + g.id, 8) + pad(g.name, 12) + pad('' + (g.seat + 1), 6)
        + pad('(' + round(g.seatX) + ',' + round(g.seatZ) + ')', 14) + pad(nf(g.waitTotal, 0, 1), 9)
        + pad(nf(g.longestSingleWait, 0, 1), 12) + pad(g.outcome, 18) + pad(money(g.spent), 9) + money(g.tip));
    }
    const longest = this.findLongestWait();
    if (longest != null) {
      out.push('longest wait (linear search): ' + longest.name + ' #' + longest.id + ' at seat ' + (longest.seat + 1) + ' - ' + nf(longest.waitTotal, 0, 1) + 's');
    }
    out.push('');

    out.push('---- MOVEMENT RANKING (selection sort by distance walked) ----');
    out.push('rank  name        role             distance   samples  start(x,z)     end(x,z)');
    for (let i = 0; i < this.movementRanking.length; i++) {
      const p = this.movementRanking[i];
      let start = '-', end = '-';
      if (p.path.length > 0) {
        const a = p.path[0];
        const b = p.path[p.path.length - 1];
        start = '(' + round(a.x) + ',' + round(a.y) + ')';
        end = '(' + round(b.x) + ',' + round(b.y) + ')';
      }
      out.push(pad('' + (i + 1), 6) + pad(p.name, 12) + pad(p.role(), 17) + pad('' + round(p.distanceTravelled), 11)
        + pad('' + p.path.length, 9) + pad(start, 15) + end);
    }
    out.push('');

    out.push('---- SERVER TICKETS ----');
    for (const t of allTickets) {
      out.push('#' + t.number + '  table ' + t.table + '  ' + pad(t.getLabel(), 14) + t.status());
    }
    out.push('');
    out.push('(every recorded x,z position is in movement_log.csv)');
    this.reportLines = out;

    // full movement log as a csv (one row per sample)
    const csv = ['name,role,sample,time_s,x,z'];
    for (const p of everyone) {
      for (let i = 0; i < p.path.length; i++) {
        const v = p.path[i];
        csv.push(p.name + ',' + p.role() + ',' + i + ',' + nf(v.z, 0, 1) + ',' + round(v.x) + ',' + round(v.y));
      }
    }
    this.csvLines = csv;
  }

  download(csv) {
    if (csv) saveStrings(this.csvLines, 'movement_log', 'csv');
    else saveStrings(this.reportLines, 'shift_report', 'txt');
  }
}

// pads a string with spaces so the columns line up in the text file
function pad(s, n) {
  while (s.length < n - 1) s += ' ';
  return s + ' ';
}
