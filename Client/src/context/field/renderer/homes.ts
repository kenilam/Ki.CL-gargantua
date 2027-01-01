import { HOLE_GRAINS, WORDS_IN_FIVE } from './shared';

/** A pixel of the words fainter than this, out of 255, gets no grain. */
const FAINTEST = 40;

/** Grains to an inked pixel, at most, so a short title isn't a solid block once it's loose. */
const DENSEST = 1.3;

/** Chances that stay with each grain, so dust keeps its seat when the words change. */
const createSeats = (count: number) => {
  return Float32Array.from({ length: count * 3 }, () => {
    return Math.random();
  });
};

/**
 * Where each grain rests: a word's grain on one of its inked pixels, in that pixel's color, and a grain of dust
 * anywhere. `pixels` is the words' picture, its color multiplied by its alpha, top row first.
 */
const toHomes = ({
  count,
  pixels,
  ratio,
  seats,
  width,
}: {
  count: number;
  pixels: Uint8Array;
  ratio: number;
  seats: Float32Array;
  width: number;
}) => {
  const inked: number[] = [];

  for (let pixel = 0; pixel < pixels.length / 4; pixel += 1) {
    if (pixels[pixel * 4 + 3] > FAINTEST) {
      inked.push(pixel);
    }
  }

  const share = Math.min(
    1,
    (inked.length * DENSEST) / ((count * WORDS_IN_FIVE) / 5)
  );
  const homes = new Float32Array(count * 3);
  const colours = new Uint8Array(count * 4);

  for (let grain = 0; grain < count; grain += 1) {
    if (
      grain < HOLE_GRAINS ||
      grain % 5 >= WORDS_IN_FIVE ||
      seats[grain * 3 + 2] >= share
    ) {
      homes[grain * 3] = seats[grain * 3];
      homes[grain * 3 + 1] = seats[grain * 3 + 1];
      continue;
    }

    const pixel = inked[Math.floor(seats[grain * 3] * inked.length)];
    const alpha = pixels[pixel * 4 + 3] / 255;

    homes[grain * 3] = ((pixel % width) + 0.5) / ratio;
    homes[grain * 3 + 1] = (Math.floor(pixel / width) + 0.5) / ratio;
    homes[grain * 3 + 2] = 1;

    for (let channel = 0; channel < 3; channel += 1) {
      colours[grain * 4 + channel] = Math.min(
        255,
        pixels[pixel * 4 + channel] / alpha
      );
    }

    colours[grain * 4 + 3] = pixels[pixel * 4 + 3];
  }

  return { colours, homes };
};

export { createSeats, toHomes };
