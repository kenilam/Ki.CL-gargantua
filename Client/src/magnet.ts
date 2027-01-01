import * as star from './star';

/*
 * The magnetic field of two neutron stars. Each has a dipole, and the field at any place is the sum of both, so a line
 * that leaves one star may come back to it, end on the other, or run off into space. Which one it does changes as the
 * stars turn and circle. Lengths are in GM/c², in the plane of the orbit, with z along its axis.
 */

/** How each star turns: radians in a second, where it starts, and how far its magnetic north leans from that axis. */
const SPINS = [
  { from: 0, lean: 0.85, turns: 0.9 },
  { from: 1.9, lean: 1.1, turns: 1.3 },
];

/** Where lines leave each pole: degrees from it, and how many go round. Nearer the pole they reach further. */
const RINGS = [13, 24, 40];
const ROUND = 11;

const LINES = 2 * 2 * RINGS.length * ROUND;
const POINTS = 72;

/** Further out than this a line is open. */
const OUT = 48;

/** Out there the field can't keep up with the stars and is swept back: radians for each unit past the first number. */
const SWEEPS = { back: 0.035, past: 9 };

/** What becomes of a line. */
const ENDS = { linked: 1, open: 2, own: 0 };

/** The way each star's magnetic north points, `time` in seconds. */
const northAt = (time: number) => {
  return SPINS.flatMap(({ from, lean, turns }) => {
    const turn = time * turns + from;

    return [
      Math.sin(lean) * Math.cos(turn),
      Math.sin(lean) * Math.sin(turn),
      Math.cos(lean),
    ];
  });
};

/**
 * Follows every line from its star and writes its points to `lines`, four numbers each: the place, and what becomes of
 * the line. `holes` has the middle of each star, as the timeline gives them.
 */
const trace = (
  holes: readonly number[],
  norths: readonly number[],
  lines: Float32Array
) => {
  /* The way of the field at a place, in `x`, `y` and `z`. */
  let x = 0;
  let y = 0;
  let z = 0;

  const aim = (atX: number, atY: number, atZ: number) => {
    x = 0;
    y = 0;
    z = 0;

    for (let own = 0; own < 2; own += 1) {
      const offX = atX - holes[own * 3];
      const offY = atY - holes[own * 3 + 1];
      const square = offX * offX + offY * offY + atZ * atZ;
      const near = 1 / (square * square * Math.sqrt(square));
      const along =
        3 *
        (offX * norths[own * 3] +
          offY * norths[own * 3 + 1] +
          atZ * norths[own * 3 + 2]);

      x += (along * offX - square * norths[own * 3]) * near;
      y += (along * offY - square * norths[own * 3 + 1]) * near;
      z += (along * atZ - square * norths[own * 3 + 2]) * near;
    }

    const length = Math.hypot(x, y, z) || 1;

    x /= length;
    y /= length;
    z /= length;
  };

  for (let line = 0; line < LINES; line += 1) {
    const own = line % 2;
    const pole = Math.floor(line / 2) % 2 ? -1 : 1;
    const ring = Math.floor(line / 4) % RINGS.length;
    const round =
      ((Math.floor(line / 4 / RINGS.length) + ring / RINGS.length) / ROUND) *
      2 *
      Math.PI;
    const angle = (RINGS[ring] * Math.PI) / 180;
    const [northX, northY, northZ] = norths.slice(own * 3, own * 3 + 3);
    const flat = Math.hypot(northX, northY);
    /* Two ways across the star's magnetic axis. */
    const sideX = -northY / flat;
    const sideY = northX / flat;
    const crossX = -northZ * sideY;
    const crossY = northZ * sideX;
    const crossZ = northX * sideY - northY * sideX;
    const out = Math.sin(angle) * star.LOOKS[own];
    const up = Math.cos(angle) * star.LOOKS[own] * pole;
    const cos = Math.cos(round) * out;
    const sin = Math.sin(round) * out;
    let atX = holes[own * 3] + northX * up + sideX * cos + crossX * sin;
    let atY = holes[own * 3 + 1] + northY * up + sideY * cos + crossY * sin;
    let atZ = northZ * up + crossZ * sin;
    let ends = -1;

    for (let point = 0; point < POINTS; point += 1) {
      const place = (line * POINTS + point) * 4;
      const wide = Math.hypot(atX, atY);
      const swept = -SWEEPS.back * Math.max(0, wide - SWEEPS.past);

      lines[place] = atX * Math.cos(swept) - atY * Math.sin(swept);
      lines[place + 1] = atX * Math.sin(swept) + atY * Math.cos(swept);
      lines[place + 2] = atZ;

      if (ends < 0) {
        const nearest = Math.min(
          Math.hypot(atX - holes[0], atY - holes[1], atZ),
          Math.hypot(atX - holes[3], atY - holes[4], atZ)
        );
        const step = pole * Math.min(2.2, 0.2 * nearest);

        aim(atX, atY, atZ);
        aim(atX + (x * step) / 2, atY + (y * step) / 2, atZ + (z * step) / 2);
        atX += x * step;
        atY += y * step;
        atZ += z * step;

        for (let other = 0; other < 2; other += 1) {
          const into = Math.hypot(
            atX - holes[other * 3],
            atY - holes[other * 3 + 1],
            atZ
          );

          if (into < star.LOOKS[other]) {
            ends = other === own ? ENDS.own : ENDS.linked;
          }
        }

        if (Math.hypot(atX, atY, atZ) > OUT) {
          ends = ENDS.open;
        }
      }
    }

    for (let point = 0; point < POINTS; point += 1) {
      lines[(line * POINTS + point) * 4 + 3] = ends < 0 ? ENDS.open : ends;
    }
  }
};

export { ENDS, LINES, POINTS, northAt, trace };
