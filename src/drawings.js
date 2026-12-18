// Pencil illustrations, drawn with rough.js. Each takes (rc, add, svg).
import { pencil, hand, INK, GRAPHITE, BLUE, YELLOW } from './Sketch.jsx';

const soft = (o) => pencil({ stroke: GRAPHITE, strokeWidth: 1, ...o });

// Hero: a help-desk workstation with a tower, monitor, sticky note and a cocktail.
export function desk(rc, add, svg) {
  // desk
  add(rc.line(20, 300, 640, 300, pencil({ strokeWidth: 1.8, seed: 2 })));
  add(rc.line(40, 302, 40, 380, soft({ seed: 3 })));
  add(rc.line(620, 302, 620, 380, soft({ seed: 4 })));

  // tower PC
  add(rc.rectangle(60, 150, 90, 150, pencil({ seed: 5 })));
  add(rc.line(74, 172, 136, 172, soft({ seed: 6 })));
  add(rc.line(74, 186, 136, 186, soft({ seed: 7 })));
  add(rc.circle(105, 222, 16, pencil({ seed: 8 })));
  for (let i = 0; i < 4; i++) add(rc.line(80, 248 + i * 10, 130, 248 + i * 10, soft({ seed: 20 + i, roughness: 0.8 })));

  // cable from tower to monitor
  add(rc.path('M150 270 C 190 330, 260 330, 320 296', soft({ seed: 9, roughness: 1 })));

  // monitor
  add(rc.rectangle(200, 60, 280, 180, pencil({ strokeWidth: 1.6, seed: 10 })));
  add(
    rc.rectangle(214, 74, 252, 150, pencil({ seed: 11, stroke: GRAPHITE, fill: BLUE, fillStyle: 'hachure', hachureGap: 9, fillWeight: 0.5, hachureAngle: -50 }))
  );
  add(rc.rectangle(326, 240, 28, 46, pencil({ seed: 12 })));
  add(rc.ellipse(340, 292, 120, 14, pencil({ seed: 13 })));

  // terminal on screen
  const term = [
    [232, 100, 330],
    [232, 122, 400],
    [232, 144, 360],
    [232, 166, 300],
  ];
  term.forEach(([x, y, x2], i) => add(rc.line(x, y, x2, y, pencil({ seed: 30 + i, strokeWidth: 2, roughness: 0.9 }))));
  hand(svg, 232, 206, '> ping 8.8.8.8  ✓', { size: 22, fill: INK });

  // sticky note
  add(
    rc.polygon(
      [
        [440, 34],
        [524, 42],
        [516, 114],
        [434, 106],
      ],
      pencil({ seed: 14, fill: YELLOW, fillStyle: 'hachure', hachureGap: 5, fillWeight: 0.6, stroke: GRAPHITE })
    )
  );
  hand(svg, 456, 70, 'reboot', { size: 20, rotate: 6 });
  hand(svg, 454, 92, 'first?', { size: 20, rotate: 6 });

  // keyboard
  add(
    rc.polygon(
      [
        [250, 312],
        [440, 312],
        [452, 330],
        [238, 330],
      ],
      pencil({ seed: 15 })
    )
  );
  for (let i = 0; i < 9; i++) add(rc.line(258 + i * 21, 318, 262 + i * 21, 326, soft({ seed: 40 + i, roughness: 0.6 })));

  // cocktail (a nod to the bartending years)
  add(
    rc.polygon(
      [
        [530, 190],
        [602, 190],
        [566, 236],
      ],
      pencil({ seed: 16, fill: BLUE, fillStyle: 'hachure', hachureGap: 6, fillWeight: 0.5, stroke: INK })
    )
  );
  add(rc.line(566, 236, 566, 292, pencil({ seed: 17 })));
  add(rc.ellipse(566, 295, 52, 10, pencil({ seed: 18 })));
  add(rc.line(548, 176, 584, 214, pencil({ seed: 19 })));
  add(rc.circle(578, 206, 12, pencil({ seed: 21, fill: INK, fillStyle: 'solid' })));
}

// Big scribbled underline for the name.
export function scribble(rc, add) {
  add(rc.path('M6 22 C 80 6, 200 10, 300 14 S 380 20, 394 12', pencil({ stroke: BLUE, strokeWidth: 3, roughness: 1.6, seed: 4 })));
  add(rc.path('M40 30 C 140 20, 260 22, 360 26', pencil({ stroke: BLUE, strokeWidth: 2, roughness: 1.6, seed: 9 })));
}

// Archive automation: messy stack of scans → gear → neat folder.
export function archive(rc, add) {
  add(rc.rectangle(10, 30, 50, 60, pencil({ seed: 1 })));
  add(rc.rectangle(18, 22, 50, 60, soft({ seed: 2 })));
  add(rc.rectangle(26, 14, 50, 60, pencil({ seed: 3, fill: '#faf8f3', fillStyle: 'solid' })));
  add(rc.line(34, 30, 66, 30, soft({ seed: 4 })));
  add(rc.line(34, 42, 60, 42, soft({ seed: 5 })));
  add(rc.path('M90 52 L 122 52', pencil({ seed: 6, strokeWidth: 1.6 })));
  add(rc.path('M114 44 L 124 52 L 114 60', pencil({ seed: 7, strokeWidth: 1.6 })));
  add(rc.circle(150, 52, 26, pencil({ seed: 8 })));
  for (let a = 0; a < 8; a++) {
    const r1 = 14,
      r2 = 20,
      t = (a / 8) * Math.PI * 2;
    add(rc.line(150 + r1 * Math.cos(t), 52 + r1 * Math.sin(t), 150 + r2 * Math.cos(t), 52 + r2 * Math.sin(t), pencil({ seed: 10 + a, strokeWidth: 2 })));
  }
  add(rc.path('M178 52 L 206 52', pencil({ seed: 20, strokeWidth: 1.6 })));
  add(rc.path('M198 44 L 208 52 L 198 60', pencil({ seed: 21, strokeWidth: 1.6 })));
  add(
    rc.path(
      'M216 34 L 236 34 L 242 42 L 284 42 L 284 92 L 216 92 Z',
      pencil({ seed: 22, fill: YELLOW, fillStyle: 'hachure', hachureGap: 6, fillWeight: 0.6 })
    )
  );
}

// Bar game: shaker + glass + a game controller.
export function barGame(rc, add) {
  add(rc.polygon([[20, 20], [56, 20], [50, 96], [26, 96]], pencil({ seed: 1 })));
  add(rc.rectangle(24, 6, 28, 14, pencil({ seed: 2 })));
  add(rc.line(26, 44, 50, 44, soft({ seed: 3 })));
  add(rc.polygon([[80, 40], [130, 40], [105, 70]], pencil({ seed: 4, fill: BLUE, fillStyle: 'hachure', hachureGap: 6, fillWeight: 0.5 })));
  add(rc.line(105, 70, 105, 96, pencil({ seed: 5 })));
  add(rc.ellipse(105, 98, 36, 7, pencil({ seed: 6 })));
  // controller
  add(rc.path('M160 52 C 160 36, 270 36, 270 52 L 282 86 C 284 100, 262 102, 252 88 L 244 78 L 186 78 L 178 88 C 168 102, 146 100, 148 86 Z', pencil({ seed: 7 })));
  add(rc.line(184, 56, 204, 56, pencil({ seed: 8, strokeWidth: 2 })));
  add(rc.line(194, 46, 194, 66, pencil({ seed: 9, strokeWidth: 2 })));
  add(rc.circle(240, 52, 9, pencil({ seed: 10, fill: INK, fillStyle: 'solid' })));
  add(rc.circle(254, 62, 9, pencil({ seed: 11 })));
}

// Home lab: a server talking to a laptop.
export function homeLab(rc, add) {
  add(rc.rectangle(20, 8, 70, 92, pencil({ seed: 1 })));
  [26, 50, 74].forEach((y, i) => {
    add(rc.line(30, y, 80, y, soft({ seed: 2 + i })));
    add(rc.circle(36, y + 10, 5, pencil({ seed: 6 + i, fill: i === 0 ? BLUE : INK, fillStyle: 'solid' })));
  });
  add(rc.path('M92 60 C 130 30, 160 90, 196 60', pencil({ seed: 10, stroke: BLUE, strokeWidth: 1.6, strokeLineDash: [6, 6] })));
  add(rc.rectangle(200, 30, 76, 50, pencil({ seed: 11 })));
  add(rc.polygon([[190, 82], [286, 82], [294, 96], [182, 96]], pencil({ seed: 12 })));
  add(rc.line(212, 46, 252, 46, soft({ seed: 13 })));
  add(rc.line(212, 60, 240, 60, soft({ seed: 14 })));
}

// Placeholder while the game isn't web-ready.
export function gameSoon(rc, add, svg) {
  add(rc.line(80, 250, 520, 250, pencil({ strokeWidth: 1.8, seed: 1 })));
  // bar stools
  [160, 300, 440].forEach((x, i) => {
    add(rc.ellipse(x, 262, 70, 14, pencil({ seed: 10 + i })));
    add(rc.line(x - 20, 268, x - 30, 330, soft({ seed: 20 + i })));
    add(rc.line(x + 20, 268, x + 30, 330, soft({ seed: 30 + i })));
    add(rc.line(x - 26, 306, x + 26, 306, soft({ seed: 40 + i })));
  });
  // glass on bar
  add(rc.polygon([[270, 170], [330, 170], [300, 208]], pencil({ seed: 2, fill: BLUE, fillStyle: 'hachure', hachureGap: 6, fillWeight: 0.5 })));
  add(rc.line(300, 208, 300, 244, pencil({ seed: 3 })));
  add(rc.ellipse(300, 247, 44, 8, pencil({ seed: 4 })));
  hand(svg, 300, 110, 'the bar is getting set up…', { size: 34, anchor: 'middle' });
  hand(svg, 300, 146, 'playable version coming soon', { size: 24, anchor: 'middle', fill: GRAPHITE });
}

// Arrow doodle used next to small notes.
export function arrow(rc, add) {
  add(rc.path('M4 10 C 30 36, 60 40, 90 26', pencil({ seed: 3, stroke: BLUE, strokeWidth: 1.6 })));
  add(rc.path('M78 18 L 92 25 L 80 36', pencil({ seed: 5, stroke: BLUE, strokeWidth: 1.6 })));
}
