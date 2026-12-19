// Draw the village once on a low-resolution backing canvas. Only the snow,
// stars and Santa need to be redrawn while the page is open.
(() => {
  const canvas = document.querySelector('#village');
  const screen = canvas.getContext('2d');
  const backdrop = document.createElement('canvas');
  const ctx = backdrop.getContext('2d');
  const header = document.querySelector('header');
  const motion = document.querySelector('#motion');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const themes = {
    neighborhood: { sky: ['#101439', '#253a81', '#846ab5', '#f6a4a2'], walls: ['#884059', '#3a5981', '#247078'], roof: '#5b3155' },
    alpine: { sky: ['#0c193c', '#175281', '#53acc1', '#ffc496'], walls: ['#ad6657', '#a74742', '#84626b'], roof: '#663450' },
    pagoda: { sky: ['#19133d', '#443877', '#b163a1', '#ffb592'], walls: ['#8f3548', '#733a54', '#ae4c40'], roof: '#213455' },
    city: { sky: ['#0b133a', '#263179', '#5964c9', '#fe92a4'], walls: ['#884659', '#4c4873', '#9a5147'], roof: '#3b3156' },
    clockwork: { sky: ['#101434', '#303262', '#8c5384', '#ffa261'], walls: ['#3d5966', '#874554', '#65516b'], roof: '#9a503e' },
  };
  const ink = '#141532', snow = '#f4fbff', ice = '#a9ceef', shade = '#668ac7';
  const bulbs = ['#ff4758', '#ffd544', '#45ec9b', '#66ccff', '#ff7961'];
  let scene, theme, w, h, horizon, flightCeiling, seed;
  let chimneys, flakes, stars;
  let paused = reducedMotion.matches, elapsed = 0, lastFrame = 0, frame;

  // Keep the layout stable on resize, including when mobile browser chrome moves.
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const int = n => Math.floor(random() * n);
  function rect(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  }
  function oval(x, y, rx, ry, color) {
    for (let i = -ry; i <= ry; i++) {
      const r = Math.round(rx * Math.sqrt(1 - (i / (ry + .35)) ** 2));
      rect(x - r, y + i, 2 * r + 1, 1, color);
    }
  }
  function glow(x, y, radius, color) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + '00');
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  function sparkle(x, y, r, color) {
    rect(x - r, y, 2 * r + 1, 1, color);
    rect(x, y - r, 1, 2 * r + 1, color);
    if (r >= 3) rect(x - 1, y - 1, 3, 3, color);
  }
  function sky() {
    const gradient = ctx.createLinearGradient(0, 0, 0, horizon);
    theme.sky.forEach((color, i) => gradient.addColorStop([0, .42, .7, .88][i], color));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < w * horizon / 220; i++) {
      const x = int(w), y = int(horizon * .74);
      rect(x, y, 1, 1, ['#d4e6ff99', '#d4e6ff44', '#fff4be'][int(3)]);
      if (i % 11 === 0) stars.push({ x, y });
    }
    // A stepped crescent and low ribbons of clouds.
    const x = Math.round(w * .135), y = w < 300 ? 18 : 27;
    glow(x, y, 38, '#ffda754d');
    for (let i = -12; i <= 12; i++) {
      const edge = Math.round(Math.sqrt(151 - i * i));
      const cut = Math.min(edge + 1, 6 - Math.round(Math.sqrt(Math.max(0, 124 - (i + 4) ** 2))));
      const width = (i > 7 ? edge + 1 : cut) + edge;
      if (width > 0) {
        rect(x - edge, y + i, width, 1, '#ffe493');
        if (width > 2) rect(x - edge + 1, y + i, width - 2, 1, '#fff8c5');
      }
    }
    sparkle(x + 10, y - 6, 2, '#fff1a9');
    for (let i = 0; i < w / 30; i++) {
      const cx = int(w), cy = horizon - 49 - int(24);
      for (let j = 0; j < 5; j++) {
        rect(cx - 24 + j * 7, cy - j * 2, 36 - j * 6 + int(15), 2, '#ffd5ee30');
      }
      rect(cx - 32, cy + 3, 27, 1, '#ffdae850');
    }
  }

  function mountains() {
    for (let x = -20; x < w + 60; x += 55 + int(42)) {
      const top = horizon - 55 - int(23);
      for (let i = -64; i <= 64; i++) {
        const slope = Math.floor(Math.abs(i) * .76 + Math.sin(i * .56) + int(2));
        const y = top + slope;
        rect(x + i, y, 1, 82, i < 0 ? '#6763a1' : '#4b528f');
        const cap = 11 - slope * .65 + Math.floor(3 * Math.cos(i * .65)) + int(3);
        if (cap > 0) rect(x + i, y, 1, cap, i < 0 ? '#f5c8e6' : '#988ac5');
      }
    }
  }
  function tower(x, y) {
    rect(x - 9, y, 19, 90, '#242751');
    if (scene === 'pagoda') {
      rect(x, y - 18, 1, 25, ink);
      for (let i = 0; i < 4; i++) {
        const base = y + i * 11;
        for (let j = -13 - i * 2; j <= 13 + i * 2; j++) {
          const row = Math.round(7 * Math.sin(Math.abs(j) * .16));
          rect(x + j, base - 9 + row, 1, 3, ink);
          rect(x + j, base - 10 + row, 1, 1, '#9499d8');
        }
        for (let j = -6; j <= 6; j += 3) rect(x + j, base + 1, 1, 4, '#ffa468');
      }
    } else if (scene === 'city') {
      rect(x - 6, y - 9, 13, 12, '#242751');
      rect(x - 3, y - 15, 7, 7, '#242751');
      rect(x, y - 26, 1, 14, '#242751');
      rect(x, y - 27, 1, 2, '#ff535f');
      for (let j = -6; j <= 6; j += 3) rect(x + j, y + Math.abs(j) - 7, 1, 36, '#ffcc92');
    } else {
      for (let i = 0; i < 23; i++) {
        const r = Math.floor(i / 2);
        rect(x - r, y - 22 + i, r * 2 + 1, 1, '#23234d');
        rect(x - r, y - 22 + i, 1, 1, '#bcbbec');
      }
      rect(x, y - 28, 1, 7, ink);
      sparkle(x, y - 27, 2, '#ffde74');
      oval(x, y + 10, 7, 7, '#ae5948');
      oval(x, y + 10, 5, 5, '#ffcf78');
      rect(x, y + 6, 1, 5, ink);
      rect(x, y + 10, 4, 1, ink);
      glow(x, y + 10, 15, '#ffb73a50');
    }
  }
  function skyline(buildingWidth) {
    const urban = scene === 'city' || scene === 'clockwork';
    if (!urban) mountains();
    for (let layer = 0; layer < 2; layer++) {
      const color = ['#41457d', '#302f63'][layer];
      for (let x = -10; x < w;) {
        const width = 9 + int(17);
        const y = horizon - 41 + layer * 13 - int(urban ? 35 : 14);
        rect(x, y, width, 90, color);
        if (urban) {
          const stack = scene === 'clockwork' && int(3) === 0 ? 17 : 4;
          rect(x + 3, y - stack, 4, stack, color);
          rect(x + 2, y - stack, 6, 2, color);
          if (stack > 4) {
            for (let i = 0; i < 4; i++) oval(x + 5 - i * 3, y - stack - i * 4 - 3, i + 2, i + 1, '#ffd6c927');
          }
        } else {
          for (let i = 0; i < width; i++) {
            const rise = Math.floor(Math.min(i, width - i) * .85);
            rect(x + i, y - rise, 1, rise + 1, color);
          }
        }
        for (let i = 2; i < width - 1; i += 4) {
          for (let j = 3; j < 41; j += 6) {
            if (random() < .42) rect(x + i, y + j, 2, 2, layer ? '#ffb272' : '#c5979b');
          }
        }
        x += width + int(5);
      }
      if (!layer && scene !== 'neighborhood') tower(Math.floor(w - buildingWidth / 2), horizon - 70);
    }
    for (let x = -5; x < w; x += 5 + int(10)) {
      const top = horizon - 26 - int(23);
      for (let i = 0; i < 44; i++) {
        const r = Math.floor(i * .24 - (8 - i % 8) * .21);
        if (r >= 0) rect(x - r, top + i, r * 2 + 1, 1, '#1a234b');
      }
    }
  }

  function light(x, y, color) {
    glow(x, y, 5, color + 'a0');
    rect(x - 1, y, 3, 2, color);
    rect(x, y - 1, 1, 4, color);
    rect(x, y, 1, 1, '#fffbd4');
  }
  function pine(x, y, size) {
    rect(x - 2, y, 5, size, ink);
    for (let level = 4; level >= 0; level--) {
      const r = Math.round(size * (.085 + level * .05));
      const top = y + Math.floor(size * .145 * level);
      for (let j = -r; j <= r; j++) {
        const slope = Math.floor(1.24 * Math.abs(j) + Math.sin(j / 2) + int(2));
        const depth = Math.round(r * 1.46) - slope + int(3);
        rect(x + j, top + slope, 1, depth + 4, ink);
        rect(x + j, top + slope, 1, depth, j > 0 ? '#0c4653' : '#14625d');
        rect(x + j, top + slope, 1, Math.min(depth, 4 + int(3)), j > 0 ? shade : ice);
        rect(x + j, top + slope, 1, 2 + int(2), j > 0 ? ice : snow);
      }
      for (let j = -r + 4; j < r; j += 6) {
        light(x + j, top + Math.floor(r * 1.38 - j * j / (r * 3)), bulbs[int(5)]);
      }
    }
    glow(x, y - 3, 13, '#ffb234a0');
    sparkle(x, y - 3, 4, '#ffc537');
    sparkle(x, y - 3, 2, '#fff4a4');
  }
  function windowPane(x, y, width, height) {
    const lit = random() > .14;
    rect(x - 3, y - 3, width + 6, height + 7, ink);
    rect(x - 1, y - 1, width + 2, height + 2, '#ae604e');
    rect(x, y, width, height, lit ? '#ff943d' : '#374673');
    rect(x + 1, y + 2, width - 2, height - 2, lit ? '#ffd667' : '#506498');
    if (lit) rect(x + 2, y + 4, width - 4, height - 5, '#fff7ae');
    const spacing = scene === 'pagoda' ? 4 : Math.floor(width / 2);
    for (let j = spacing; j < width - 1; j += spacing) rect(x + j, y, 1, height, '#552d42');
    rect(x, y + Math.floor(height * .42), width, 1, '#552d42');
    rect(x - 4, y + height + 2, width + 8, 3, ice);
    rect(x - 3, y + height + 1, width + 6, 2, snow);
    if (lit) glow(x + width / 2, y + height / 2, width * 1.65, '#ff9c3059');
  }
  function wreath(x, y) {
    oval(x, y, 7, 7, ink);
    oval(x, y, 6, 6, '#107655');
    oval(x, y, 3, 3, '#3a2640');
    for (let j = 0; j < 8; j++) rect(x + 5 * Math.sin(j * .79), y + 5 * Math.cos(j * .79), 2, 2, j % 2 ? '#ff4453' : '#ffda54');
    rect(x - 3, y - 7, 7, 3, '#cf2548');
    rect(x - 1, y - 6, 3, 3, '#ff5951');
  }
  function gear(x, y, r) {
    for (let i = 0; i < 12; i++) rect(x + r * Math.cos(i * Math.PI / 6) - 1, y + r * Math.sin(i * Math.PI / 6) - 1, 3, 3, '#f7a54e');
    oval(x, y, r, r, '#92432d');
    oval(x, y, r - 1, r - 1, '#ffc567');
    oval(x, y, r - 3, r - 3, '#622f42');
    rect(x - 1, y - r + 2, 3, 2 * r - 3, '#d58440');
    rect(x - r + 2, y - 1, 2 * r - 3, 3, '#d58440');
    oval(x, y, 2, 2, ink);
  }
  function facade(left, y, width, index) {
    const center = left + Math.floor(width / 2);
    rect(left, y, width, h - y, ink);
    rect(left + 3, y, width - 6, h - y, theme.walls[index % 3]);
    for (let row = y; row < h; row += 5) {
      rect(left + 3, row, width - 6, 1, '#1e173343');
      if (scene === 'city') {
        for (let j = 7 + row % 2 * 5; j < width - 3; j += 11) rect(left + j, row, 1, 5, '#1e173343');
      }
    }
    rect(left + 3, y, 6, h - y, '#13163766');
    rect(left + width - 9, y, 6, h - y, '#13163766');
    for (let row = y + 14; row < h; row += 38) {
      if (scene === 'alpine' || scene === 'pagoda') {
        rect(left, row - 9, width, 4, '#46233c');
        rect(center - 2, row - 8, 5, 39, '#46233c');
        for (let j = 0; j < 15; j++) {
          rect(left + j + 4, row + 24 - j, 4, 4, '#46233c');
          rect(left + width - j - 8, row + 24 - j, 4, 4, '#46233c');
        }
      }
      const panes = scene === 'city' ? 3 : 2;
      const paneWidth = Math.min(19, Math.floor(width / panes) - 12);
      for (let i = 0; i < panes; i++) {
        windowPane(Math.round(left + (i + .5) * width / panes - paneWidth / 2), row, paneWidth, 17);
      }
      if (scene === 'clockwork') {
        rect(left + 5, row - 14, 4, 38, '#ba6239');
        rect(left + 6, row - 14, 1, 38, '#ffbd67');
        gear(center, row + 6, 8);
        gear(center + 7, row + 17, 5);
      } else if (panes === 2 && width >= 72) wreath(center, row + 6);
    }
  }
  // The same stepped snowdrift sits in front of both the opening and Santa.
  function snowLip(g, x, y) {
    g.fillStyle = ice;
    g.fillRect(x - 10, y, 21, 3);
    g.fillStyle = snow;
    g.fillRect(x - 9, y, 19, 2);
    g.fillRect(x - 9, y - 1, 5, 2);
    g.fillRect(x - 8, y - 2, 3, 1);
    g.fillRect(x - 2, y - 1, 3, 1);
    g.fillRect(x + 5, y - 1, 5, 2);
    g.fillRect(x + 7, y - 2, 2, 1);
    g.fillRect(x - 7, y + 1, 2, 3);
  }
  function chimney(x, y, depth) {
    chimneys.push({ x, y });
    rect(x - 7, y, 15, depth, ink);
    rect(x - 6, y + 1, 13, depth - 3, '#ac4847');
    for (let j = 4; j < depth - 4; j += 4) {
      rect(x - 6, y + j, 13, 1, '#652a42');
      rect(x + (j % 8 ? -3 : 1), y + j, 1, 4, '#652a42');
      rect(x - 5, y + j + 1, 4, 1, '#da6251');
    }
    if (scene === 'clockwork') {
      rect(x - 6, y + 1, 13, depth - 3, '#a35733');
      rect(x - 5, y + 1, 5, depth - 3, '#e28c40');
      rect(x - 4, y + 1, 2, depth - 3, '#ffcb73');
      for (let j = 7; j < depth - 3; j += 10) {
        rect(x - 8, y + j, 17, 4, ink);
        rect(x - 7, y + j + 1, 15, 2, '#e08b40');
        for (let k = -6; k <= 6; k += 4) rect(x + k, y + j + 1, 1, 1, '#ffec95');
      }
    }
    rect(x + 3, y + 1, 4, depth - 3, '#311d4277');
    rect(x - 9, y, 19, 6, ink);
    rect(x - 8, y + 1, 17, 4, '#8b3646');
    rect(x - 9, y - 3, 19, 4, ice);
    rect(x - 8, y - 4, 17, 2, snow);
    rect(x - 7, y - 3, 15, 3, ink);
    snowLip(ctx, x, y);
  }
  function house(left, width, index) {
    const half = Math.floor(width / 2), center = left + half;
    const flat = scene === 'city';
    const curved = scene === 'pagoda';
    const side = w > 280 && index % 3 === 1 ? -1 : 1;
    const levels = flat ? [-13, -1, -21, 0] : [5, -5, 9, 0];
    const eave = horizon + levels[index % levels.length];
    const rise = flat ? 7 : scene === 'alpine' ? 36 : 27;
    facade(left, eave, width, index);
    // Trace each roof column to keep sloped tiles, snow caps and icicles crisp.
    function profile(dx) {
      const t = Math.abs(dx) / (half + 3);
      if (flat) return eave - rise;
      if (curved) return eave - rise + Math.round(rise * Math.sin(t * 2.1) - 11 * t ** 9);
      return eave - rise + Math.floor(rise * t);
    }
    for (let j = -half - 3; j <= half + 3; j++) {
      const x = center + j, top = profile(j);
      rect(x, top - 1, 1, eave - top + 6, ink);
      rect(x, top, 1, eave - top + 2, theme.roof);
      if (j > 0) rect(x, top, 1, eave - top + 1, '#17153c55');
      for (let k = top + 6; k <= eave; k++) {
        if (k % 5 === 0 || (x + Math.floor(k / 5) * 3) % 8 === 0) rect(x, k, 1, 1, '#100e303f');
      }
      const drift = Math.round(1.7 * Math.sin(x / 4)) + int(2);
      rect(x, top - 2, 1, 9 + drift, shade);
      rect(x, top - 3, 1, 8 + drift, ice);
      rect(x, top - 3, 1, 5 + drift, snow);
      if (int(7) === 0) rect(x, top + 3, 1, 3 + int(5), ice);
      rect(x, eave + 1, 1, 2, '#9c5255');
      rect(x, eave + 2, 1, 2 + int(2), ice);
      if (int(5) === 0) rect(x, eave + 3, 1, 2 + int(5), ice);
    }
    if (curved) {
      // A second, smaller tier with red posts and sweeping tiled eaves.
      rect(center - 13, eave - 30, 27, 17, ink);
      for (let j = -12; j <= 12; j += 4) {
        rect(center + j, eave - 25, 2, 12, '#ba3c43');
        rect(center + j + 2, eave - 22, 2, 6, '#ffb95a');
      }
      for (let j = -20; j <= 20; j++) {
        const y = eave - 37 + Math.round(12 * Math.sin(Math.abs(j) * .12));
        rect(center + j, y, 1, 5, ink);
        rect(center + j, y + 3, 1, 1, '#ef6345');
        rect(center + j, y - 1, 1, 3, ice);
        rect(center + j, y - 2, 1, 2, snow);
      }
      rect(center, eave - 45, 1, 7, ink);
      sparkle(center, eave - 45, 2, '#ffcb53');
      for (const dx of [-half + 9, half - 9]) {
        rect(center + dx, eave + 2, 1, 18, ink);
        oval(center + dx, eave + 12, 4, 6, '#da283b');
        rect(center + dx - 2, eave + 7, 2, 10, '#ff9250');
        glow(center + dx, eave + 12, 10, '#ff4a287f');
        rect(center + dx - 2, eave + 18, 5, 1, '#ffcd49');
      }
    } else if (flat && index % 2 === 0) {
      const tank = center - side * 10;
      for (const dx of [-8, 6]) rect(tank + dx, eave - 22, 3, 16, ink);
      rect(tank - 11, eave - 38, 23, 21, ink);
      for (let j = -9; j <= 9; j += 3) rect(tank + j, eave - 37, 2, 18, '#a8504a');
      for (let j = -12; j <= 12; j++) {
        const y = eave - 44 + Math.floor(Math.abs(j) * .5);
        rect(tank + j, y, 1, 8, '#514462');
        rect(tank + j, y - 1, 1, 3, snow);
      }
      wreath(tank, eave - 26);
    } else if (flat) {
      rect(center - 11, eave - 16, 23, 10, ink);
      rect(center - 10, eave - 15, 21, 8, '#783b55');
      rect(center - 12, eave - 17, 25, 3, snow);
    } else if (scene === 'clockwork') {
      gear(center, eave - 9, 8);
    } else {
      oval(center, eave - 8, 7, 7, ink);
      oval(center, eave - 8, 5, 5, '#ffbd4d');
      oval(center, eave - 8, 4, 4, '#ffec96');
      rect(center - 5, eave - 8, 11, 1, '#6c343c');
      rect(center, eave - 13, 1, 11, '#6c343c');
      glow(center, eave - 8, 13, '#ffa53670');
    }
    const offset = side * Math.floor(half * (curved ? .61 : .48));
    const top = eave - (flat ? 32 : rise + 12) - int(5);
    const base = profile(offset) + 5;
    chimney(center + offset, top, base - top);
    oval(center + offset, base, 9, 2, ice);
    oval(center + offset, base - 1, 8, 1, snow);
    for (let j = 0; j < width; j++) {
      const y = eave + 4 + Math.round(4 * Math.abs(Math.sin(j / width * 2 * Math.PI)));
      rect(left + j, y, 1, 1, ink);
      if (j % 6 === 3) light(left + j, y + 1, bulbs[(index + Math.floor(j / 6)) % bulbs.length]);
    }
  }

  function foreground() {
    const ground = Math.max(h - 42, horizon + 56);
    for (let x = 0; x < w; x++) {
      const y = ground + Math.round(4 * Math.sin(x / 20));
      rect(x, y, 1, 72, shade);
      rect(x, y, 1, 6, ice);
      rect(x, y, 1, 2 + int(2), snow);
    }
    for (let x = 6; x < w; x += 20) {
      rect(x, ground - 10, 5, 22, ink);
      rect(x + 1, ground - 9, 2, 19, '#6c415c');
      rect(x - 1, ground - 11, 7, 3, snow);
      rect(x + 4, ground - 4, 16, 5, '#492e50');
      rect(x + 4, ground - 4, 16, 1, ice);
    }
    for (let x = 0; x < w; x++) {
      const y = ground + 7 + Math.round(4 * Math.cos(x / 21));
      rect(x, y, 1, 48, ice);
      rect(x, y, 1, 5, snow);
      if (int(3) === 0) rect(x, y + int(36), int(5), 1, '#d8efff');
    }
    pine(2, ground - 92, 114);
    pine(w - 9, ground - 82, 107);
    if (w > 335) {
      const x = w - 46;
      oval(x, ground + 26, 16, 3, shade);
      oval(x, ground + 16, 11, 11, ice);
      oval(x - 1, ground + 15, 10, 10, snow);
      oval(x, ground, 8, 8, snow);
      rect(x - 5, ground - 14, 11, 8, ink);
      rect(x - 8, ground - 8, 17, 3, ink);
      rect(x - 5, ground - 10, 11, 2, '#d52942');
      rect(x - 5, ground - 2, 2, 2, ink);
      rect(x + 1, ground - 2, 2, 2, ink);
      rect(x - 10, ground + 1, 9, 2, '#f8752d');
      rect(x - 8, ground + 5, 16, 4, '#d42b42');
      rect(x + 3, ground + 8, 4, 9, '#d42b42');
      rect(x - 3, ground + 12, 2, 2, ink);
      rect(x - 3, ground + 18, 2, 2, ink);
    }
  }

  // The sprite faces right; all poses pivot around the soles of his boots.
  const palette = {
    '#': '#261734', r: '#e92d3f', R: '#aa1733', p: '#ff9781', s: '#ffcc94',
    w: '#fffdf0', b: '#b5d2f1', g: '#ffc536', o: '#ae572c', a: '#ee8b34',
    e: '#16b980', E: '#05785e', v: '#9476ff', V: '#5839ab', c: '#49cffa', C: '#2275bd',
  };
  const sprite = [
    '.........######',
    '.......##rrrrrr##',
    '......#rrrprrrrrr#',
    '.....#rrrRRrrrrrrr#',
    '....#rrR#rrrrrrrrr#',
    '...#ww#R############',
    '...#ww#bwwwwwwwwwww#',
    '....##.#bbwwwwwwwww#',
    '.......#wssssssssw#',
    '...##..#wsss#sss#s#',
    '..#aa#.#wwps#sps#p#',
    '...#og##wwwsspppsww#',
    '..#aaa#Rwwwww##wwww#',
    '.#aaga#rrbwwwwwwwwb#',
    '#aaaa#rrrRbbwwwwwb#',
    '#aaaao#rrr#bbbwwb#r#',
    '#aaaoo#Rrrrrrrbbrrr#',
    '#aaaoo#########gg###',
    '.#oooo#RRrrrR##gg#r#',
    '..####RRrrrrrrrrrrr#',
    '.....#bwwwwwwwwwwww#',
    '......#bbwwwwwwwwwb#',
    '.......#RRR#..#RRR#',
    '.......#####..#####',
    '.......######.######',
  ];
  function pixelArt(rows) {
    const art = document.createElement('canvas');
    art.width = Math.max(...rows.map(row => row.length));
    art.height = rows.length;
    const pixels = art.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((key, x) => {
      if (key === '.') return;
      pixels.fillStyle = palette[key];
      pixels.fillRect(x, y, 1, 1);
    }));
    return art;
  }
  const santa = pixelArt(sprite);
  const mitten = pixelArt(['.###.', '#rrr#', '#rrr#', '#www#', '#ggg#', '#ogg#', '.###.']);

  const presents = ['e', 'v', 'c'].map(color => pixelArt([
    '..##..##..',
    '.#gg##gg#.',
    '..#wggw#..',
    '##########',
    '#eeeggeee#',
    '#EEEggEEE#',
    '#eeeggeeE#',
    '#eeeggeeE#',
    '#eeeggeeE#',
    '#EEEggEEE#',
    '##########',
  ].map(row => row.replaceAll('e', color).replaceAll('E', color.toUpperCase()))));

  function drawDelivery({ reach, pull, pass, offer, gift }, arm) {
    // Meet at the belt, then let the front mitten lift the parcel on its palm.
    const backAngle = .08 + 1.94 * reach + .48 * pull - 3.34 * pass + .92 * offer;
    const frontAngle = arm - .72 * pass + 1.94 * offer;
    if (pull > 0) {
      screen.save();
      if (pull < 1) {
        // Only the portion above the mouth of the sack is visible.
        screen.beginPath();
        screen.rect(-6, -4, 16, 16);
        screen.clip();
      }
      // Keep the box upright as the grip moves from its side to underneath.
      const x = 3 + 11 * pass + 10.5 * offer;
      const y = 12 - 10 * pull + 9 * ease(pass * 1.5) - 7 * offer;
      screen.drawImage(gift, x - gift.width / 2, y);
      screen.restore();
    }
    screen.save();
    screen.translate(8.5, 14);
    screen.rotate(backAngle);
    screen.drawImage(mitten, -2.5, -1);
    screen.restore();
    screen.translate(19, 14);
    screen.rotate(-frontAngle);
    screen.drawImage(mitten, -2, -1);
  }

  function drawSanta({ x, y, facing, squash, squeeze, lean, arm, kick, blink, delivery }) {
    screen.save();
    screen.translate(x, y);
    screen.scale(facing * (1 + squash * .45 - squeeze), 1 - squash);
    screen.transform(1, 0, -lean, 1, 0, 0);
    screen.translate(-12, -santa.height);
    // Tuck the back boot and stretch the other one forward in midair.
    screen.drawImage(santa, 0, 0, santa.width, 22, 0, 0, santa.width, 22);
    screen.drawImage(santa, 7, 22, 6, 3, 7 - kick, 22 - kick, 6, 3);
    screen.drawImage(santa, 14, 22, 6, 3, 14 + kick, 22 - kick * .4, 6, 3);
    if (blink) {
      screen.fillStyle = palette.s;
      screen.fillRect(12, 9, 5, 1);
      screen.fillStyle = palette['#'];
      screen.fillRect(11, 10, 2, 1);
      screen.fillRect(15, 10, 2, 1);
    }
    drawDelivery(delivery, arm);
    screen.restore();
  }

  // A smooth ramp and a soft pulse for anticipation, landing and breathing.
  const clamp = t => Math.max(0, Math.min(1, t));
  function ease(t) {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  }
  const pulse = t => Math.sin(Math.PI * clamp(t)) ** 2;
  const visits = [
    { inside: .46, peek: 0, wave: .95, lift: 21 },
    { inside: .68, peek: .62, wave: 0, lift: 16 },
    { inside: .38, peek: 0, wave: 0, lift: 24 },
    { inside: .55, peek: .42, wave: .8, lift: 19 },
    { inside: .72, peek: 0, wave: 0, lift: 17 },
  ];
  let stop = 0, arrival = 0;
  function deliver(time) {
    const t = time - arrival;
    const visit = visits[stop % visits.length];
    const last = chimneys.length - 1;
    const leg = stop % (2 * last);
    const direction = leg < last ? 1 : -1;
    const index = leg < last ? leg : 2 * last - leg;
    const from = chimneys[index], to = chimneys[index + direction];
    const distance = Math.abs(to.x - from.x);
    const plunge = 2.85;
    const hidden = plunge + .56;
    // Reset the hand only once the hat has disappeared below the snow.
    const unpack = t < hidden ? t : 0;
    const reach = ease((unpack - .24) / .43);
    const pull = ease((unpack - .74) / .42);
    const pass = ease((unpack - 1.15) / .48);
    // Keep the present out through the crouch, then center it over the opening.
    const offer = ease((unpack - 1.63) / .38) - ease((unpack - plunge + .2) / .32);
    const rise = hidden + visit.inside;
    const outside = rise + .65 + visit.peek;
    const takeoff = outside + .55 + visit.wave;
    const flight = .85 + distance / 165;
    const jump = clamp((t - takeoff) / flight);

    // A tiny hop before dropping in. Some visits pause with just the eyes
    // and hat showing before Santa springs the rest of the way out.
    const down = ease((t - plunge) / (hidden - plunge));
    const up = visit.peek
      ? .51 * ease((t - rise) / .34) + .49 * ease((t - rise - .34 - visit.peek) / .31)
      : ease((t - rise) / .65);
    const dip = down - up;
    const peek = pulse((t - rise - .34) / (visit.peek || 1));
    const wave = visit.wave ? clamp((t - outside - .12) / visit.wave) : 0;
    const lift = Math.max(7, Math.min(visit.lift, Math.min(from.y, to.y) - flightCeiling));
    const arc = 4 * jump * (1 - jump);
    const travel = .7 * jump + .3 * ease(jump);
    const hop = 2.5 * pulse((t - plunge + .26) / .42) + 3 * pulse((t - outside + .12) / .36);
    const landing = .14 * pulse(t / .26) + .1 * pulse((t - outside - .19) / .23);
    const crouch = .12 * pulse((t - plunge + .45) / .28) + .17 * pulse((t - takeoff + .3) / .3);
    // Turn around inside the end chimneys, not abruptly on landing.
    const turning = stop > 0 && (index === 0 || index === last) && t < hidden;
    screen.save();
    if (dip > 0) {
      // Below the back edge, only the opening between the snowbanks is visible.
      screen.beginPath();
      screen.rect(from.x - 16, from.y - 36, 32, 32);
      screen.rect(from.x - 7, from.y - 4, 15, 4);
      screen.clip();
    }
    drawSanta({
      x: from.x + (to.x - from.x) * travel,
      y: from.y - 1 + (to.y - from.y) * travel - lift * arc - hop + (santa.height + 2) * dip,
      facing: turning ? -direction : direction,
      squash: landing + crouch + .08 * (reach - pull) + .02 * Math.sin(t * 5) - .05 * arc,
      squeeze: .22 * ease(dip / .32),
      lean: -.13 * (reach - pull) + .09 * (visit.peek ? peek : 0) + .11 * Math.sin(jump * Math.PI * 2) - .045 * pulse(wave),
      delivery: { reach, pull, pass, offer, gift: presents[stop % presents.length] },
      arm: .14 + arc * 1.5 + ease(wave * 5) * ease((1 - wave) * 5) * (2.15 + .43 * Math.sin(wave * 5 * Math.PI)),
      kick: 2.2 * arc,
      blink: (t > .36 && t < .48) || (visit.peek && peek > .94),
    });
    screen.restore();
    if (jump < .1) snowLip(screen, from.x, from.y);
    if (jump > .9) snowLip(screen, to.x, to.y);
    if (jump === 1) {
      stop++;
      arrival = time;
    }
  }
  function paint() {
    screen.drawImage(backdrop, 0, 0);
    const t = elapsed / 1000;
    stars.forEach(({x, y}, i) => {
      screen.fillStyle = i % 2 ? '#fff5ac' : snow;
      const r = Math.round(1.3 + Math.sin(t * 2 + i));
      screen.fillRect(x - r, y, r * 2 + 1, 1);
      screen.fillRect(x, y - r, 1, r * 2 + 1);
    });
    deliver(t);
    for (const flake of flakes) {
      const x = flake.x + 5 * Math.sin(t * .65 + flake.y) + w - (t * 2) % w;
      screen.fillStyle = flake.color;
      screen.fillRect(Math.floor(x % w), Math.floor((flake.y + t * flake.speed) % h), flake.size, flake.size);
    }
  }
  function build() {
    const scale = innerWidth <= 760 ? 2 : 3;
    // Keep the art chunky, but let Santa move one display pixel at a time.
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    screen.setTransform(scale, 0, 0, scale, 0, 0);
    screen.imageSmoothingEnabled = false;
    w = backdrop.width = Math.ceil(canvas.width / scale);
    h = backdrop.height = Math.ceil(canvas.height / scale);
    horizon = Math.round(header.offsetHeight / scale);
    seed = 31337;
    stars = [];
    chimneys = [];
    const title = header.querySelector('h1');
    flightCeiling = Math.ceil((title.offsetTop + title.offsetHeight) / scale) + santa.height + 4;
    const buildings = Math.max(2, Math.round(w / 94));
    const width = Math.ceil(w / buildings);
    sky();
    skyline(width);
    for (let i = 0; i < buildings; i++) {
      const edge = i * width;
      pine(edge, horizon - 55 - int(22), 79 + int(19));
    }
    pine(w - 1, horizon - 79, 95);
    for (let i = 0; i < buildings; i++) house(i * width, width, i);
    foreground();
    flakes = Array.from({ length: Math.floor(w * h / 500) }, () => ({
      x: int(w), y: int(h), speed: 6 + int(13), size: int(6) ? 1 : 2,
      color: ['#ffffff66', '#ffffff99', '#ffffffcc'][int(3)],
    }));
    paint();
  }
  function animate(now) {
    if (now - lastFrame >= 16) {
      elapsed += Math.min(100, now - lastFrame);
      lastFrame = now;
      paint();
    }
    frame = requestAnimationFrame(animate);
  }
  function setPaused(value) {
    paused = value;
    motion.classList.toggle('paused', paused);
    motion.title = paused ? 'Play animation' : 'Pause animation';
    motion.setAttribute('aria-label', motion.title);
    cancelAnimationFrame(frame);
    if (!paused) {
      lastFrame = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }
  function changeScene() {
    let previous = scene;
    try { previous ||= sessionStorage.getItem('village'); } catch {}
    const choices = Object.keys(themes).filter(key => key !== previous);
    scene = choices[Math.floor(Math.random() * choices.length)];
    try { sessionStorage.setItem('village', scene); } catch {}
    theme = themes[scene];
    stop = 0;
    arrival = 0;
    elapsed = 0;
    build();
  }
  changeScene();
  setPaused(paused);
  document.querySelector('.controls').hidden = false;
  document.querySelector('#change-scene').addEventListener('click', changeScene);
  motion.addEventListener('click', () => setPaused(!paused));
  reducedMotion.addEventListener('change', event => setPaused(event.matches));
  window.addEventListener('resize', build);
})();
