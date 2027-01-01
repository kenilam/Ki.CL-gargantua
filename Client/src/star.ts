import * as orbit from './orbit';

/** A neutron star is about this wide from its middle to its surface whatever it weighs, in kilometres. */
const RADIUS = 12;

/** GM/c² of one solar mass, in kilometres. */
const SOLAR = 1.4766;

const TOTAL = orbit.MASSES[0] + orbit.MASSES[1];

/** Twice a star's own GM/c² over its radius: how strongly it bends the light that leaves it. */
const BENDS = orbit.MASSES.map((mass) => {
  return (2 * mass * SOLAR) / RADIUS;
});

/** How wide each looks, since its own gravity magnifies it, in the pair's GM/c². */
const LOOKS = BENDS.map((bends) => {
  return RADIUS / Math.sqrt(1 - bends) / (TOTAL * SOLAR);
});

export { BENDS, LOOKS };
