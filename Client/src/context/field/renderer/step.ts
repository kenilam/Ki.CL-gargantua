import { PAIR } from './pair';
import { SHARED } from './shared';
import { SKY } from './sky';

/**
 * Moves every grain by one frame. At home a grain's place is on the page, in CSS pixels. Once caught it's in the disk's
 * own frame, in GM/c² with speeds in c, and a grain of the hole itself is in the view.
 */
const STEP = `${SHARED}
${SKY}
${PAIR}
layout(location = 0) in vec4 aSpot;
layout(location = 1) in vec4 aMotion;
layout(location = 2) in vec3 aHome;

uniform float uDelta;
uniform float uHeld;
uniform float uPlace;
/* Whether the story runs backward. */
uniform float uRewinding;
/* Where the mouse has the sheet of dust turned to, from -1 to 1 each way. */
uniform vec2 uLean;
/* How far each hole went this frame. */
uniform vec2 uFirst;
uniform vec2 uSecond;

/* Its place, and whether it's at home (0), falling (1), part of the disk (2), part of the hole (3) or in a jet (4). */
out vec4 vSpot;
/* Its speed, and how visible it is. */
out vec4 vMotion;

/* Dust carried by waves, each bent by the ones before it. Where they fold it over itself, it brightens into threads. */
vec2 dustAt(vec2 seat, float time, float loose) {
  /* Past the page by more than the waves carry it, so no edge of the dust shows. */
  vec2 at = seat * (uSize + 600.0) - 300.0;
  float height = 0.0;
  for (int i = 0; i < 6; i++) {
    float n = float(i);
    float angle = n * 2.4 + 0.6;
    float wave = 1250.0 / (1.0 + n * 0.7);
    mat2 facing = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
    vec2 q = transpose(facing) * at / wave * 2.0 * PI;
    float pace = time * (0.12 + 0.05 * n) + n * 1.7;
    /* Across the wave it slides, which bends the next one; along it, it gathers. */
    vec2 moved = vec2(0.55 * sin(q.x + pace) + 0.5 * sin(q.y * 1.3 - pace), 1.15 * sin(q.x * 0.8 + pace * 0.7 + 2.0));
    at += facing * moved * wave / (2.0 * PI) * (0.7 + 0.6 * loose);
    height += sin(q.x + pace) * wave / (2.0 * PI);
  }
  /* The sheet has hills where the waves are, and turns a little: what's nearer grows and slides further. */
  vec2 from = at - uSize * 0.5;
  vec2 turned = uLean * 0.22;
  return at - turned * height + from * dot(from, turned) / (uSize.x + uSize.y);
}

/* Sets where the last stable orbit is, at three times this from the hole (after Paczynski and Wiita 1980). */
float edgeOf(float mass) {
  return mix(2.0, STABLE / 3.0, uGrown) * mass;
}

vec3 pullOf(vec3 away, float mass) {
  float d = max(length(away), 0.01);
  float inner = max(d - edgeOf(mass), 0.35 * mass);
  return -away / d * mass / (inner * inner);
}

/* What both holes do to a grain that circles the pair. */
vec3 gravityAt(vec3 q) {
  vec3 sum = pullOf(q - vec3(uHoles[0].xy, 0.0), uHoles[0].z);
  return uHoles[1].z > 0.01 ? sum + pullOf(q - vec3(uHoles[1].xy, 0.0), uHoles[1].z) : sum;
}

/*
 * What they do to one that moves along with its own hole: that hole's pull, and the tide of the other, which pulls the
 * near side of a disk harder than the hole in the middle.
 */
vec3 gravityBy(vec3 q, int own) {
  float mass = shareOf(own);
  vec3 sum = pullOf(q, mass);
  float other = 1.0 - mass;
  if (other > 0.01) {
    vec3 across = vec3(own == 0 ? uHoles[1].xy - uHoles[0].xy : uHoles[0].xy - uHoles[1].xy, 0.0);
    /* Only near its hole does a grain go along with it, so only there is there a tide. */
    float near = 1.0 - smoothstep(0.7, 1.3, length(q) / length(across));
    sum += (pullOf(q - across, other) - pullOf(-across, other)) * near;
  }
  return sum;
}

/* The speed at which gravity and a grain's turning balance. */
float circling(float r, float mass) {
  float edge = edgeOf(mass);
  float safe = max(r, 3.0 * edge);
  return sqrt(mass * safe) / (safe - edge);
}

/* Most of the gas is close in, where it shines. The rest carries the waves across the page. */
float ringAt(float a, float inner) {
  return inner + (a < 0.72 ? 18.0 * pow(a / 0.72, 1.5) : 18.0 + 96.0 * pow((a - 0.72) / 0.28, 1.15));
}

void main() {
  uint id = uint(gl_VertexID);
  float a = chance(id * 4u + 1u);
  float b = chance(id * 4u + 2u);
  float c = chance(id * 4u + 3u);
  float e = chance(id * 4u + 4u);
  bool word = aHome.z > 0.5;
  bool core = float(gl_VertexID) < uCore;
  vec2 home = word ? aHome.xy : dustAt(aHome.xy, uTime, c);
  vec3 at = aSpot.xyz;
  vec3 speed = aMotion.xyz;
  float state = aSpot.w;
  float seen = aMotion.w;
  float turn = b * 2.0 * PI;
  float loose = word ? loosens(aHome.xy * uRatio) : 0.0;

  /* Going back, each grain leaves for home about when it came, and the hole's own a little sooner than the gas. */
  float joined = word ? loose : core ? 0.4 + 1.8 * a : 0.6 + 1.7 * b;

  int own = ownOf(id);
  bool bound = boundTo(id, word);
  float mass = bound ? shareOf(own) : 1.0;
  vec2 centre = bound ? (own == 0 ? uHoles[0].xy : uHoles[1].xy) : vec2(0.0);

  /*
   * A disk grain's own orbit: a circle, tipped a little, so the disk has a thickness. While there are two holes, each
   * disk reaches as far as the other hole's pull lets it.
   */
  float ring = ringAt(a, uPlace > 1.5 ? STABLE - 0.6 : uCavity);
  if (bound && uPlace < 1.5) {
    /* No closer than its star reaches. */
    float inner = max(5.6 * mass, LOOKS[own] * 1.3 * (1.0 - uGrown));
    float outer = max(uApart * (own == 0 ? 0.5 : 0.4), inner + 1.0);
    /* Once they're close there's no room between them, and new gas settles further out, where it lasts. */
    float shared = max(uGrown, smoothstep(9.0, 4.5, uApart) * smoothstep(3.0, 4.0, uReached));
    ring = mix(
      mix(inner, outer, pow(chance(id * 4u + 11u), 1.3)),
      ringAt(a, mix(inner, STABLE - 0.6, uGrown)),
      shared
    );
  }
  vec3 seat = vec3(ring * cos(turn), ring * sin(turn), ring * 0.085 * (c + e - 1.0));
  vec3 orbit = vec3(-sin(turn), cos(turn), 0.0) * circling(ring, mass);

  if (uPlace > 1.5) {
    at = core ? vec3(shadowAt(id).xy, 0.0) : seat;
    speed = core ? vec3(0.0) : orbit;
    seen = 1.0;
    state = core ? 3.0 : 2.0;
  } else if (uPlace > 0.5) {
    at = vec3(home, 0.0);
    speed = vec3(0.0);
    seen = 1.0;
    state = 0.0;
  } else if (uHeld < 0.0 || (word && uHeld < loose) || (uRewinding > 0.5 && uHeld < joined)) {
    if (state > 0.5) {
      /* On its way home: it's back on the page where it was seen, thrown out from the middle. */
      vec3 from = toView(state > 3.5 ? at : ripple(at, e, bound ? uGrown : 1.0));
      vec2 view = state > 2.5 && state < 3.5 ? at.xy : bend(from, false, state > 3.5 ? 0.0 : 1.0);
      vec2 going = state > 2.5 && state < 3.5
        ? view / SHADOW * (4.0 + 16.0 * e) + (vec2(a, b) - 0.5) * 7.0
        : toView(speed).xy * LIGHT + view / (4.0 + length(view)) * 9.0 * e;
      at = vec3(state > 2.5 && state < 3.5 ? toPage(view) : pageOf(from, view), 0.0);
      speed = vec3((toPage(going) - uHole), 0.0);
      state = 0.0;
      /* At home this is how far it has cooled. */
      seen = 0.0;
    }
    /* Followed at its own pace, or each grain would trail the folds by a different amount and blur them. */
    vec2 homeward = word || uDelta <= 0.0 ? vec2(0.0) : (home - dustAt(aHome.xy, uTime - uDelta, c)) / uDelta;
    float pull = word ? 16.0 + 22.0 * c : 1.4 + 2.2 * c;
    speed.xy += ((home - at.xy) * pull - (speed.xy - homeward) * 1.9 * sqrt(pull)) * uDelta;
    at.xy += speed.xy * uDelta;
    seen = min(1.0, seen + uDelta * 0.65);
  } else {
    float falling = uHeld - loose;

    if (state < 0.5) {
      vec2 view = fromPage(at.xy);
      state = core ? 3.0 : 1.0;
      at = core ? vec3(view, 0.0) : fromView(vec3(view, 0.0));
      speed = vec3(0.0);
    }

    if (state > 3.5) {
      /* The jets stop when the story goes back past them, and what was in them is gas again. */
      at = seat + vec3(centre, 0.0);
      speed = orbit;
      seen = 0.0;
      state = 2.0;
    }

    if (state > 2.5) {
      /* What makes the hole comes from all over the page to its own hole, and stays with it from then on. */
      float grip = 0.4 + 9.0 * smoothstep(0.1 + 1.2 * a, 2.6, falling) + 400.0 * smoothstep(2.6, 3.4, falling);
      at.xy = mix(shadowAt(id).xy, at.xy, exp(-uDelta * grip));
      seen = 1.0;
    } else {
      vec3 middle = vec3(centre, 0.0);
      if (bound) {
        /* It goes along with its hole, less so the further off it is. */
        vec2 went = own == 0 ? uFirst : uSecond;
        float held = 1.0 - smoothstep(0.55, 1.4, distance(at.xy, centre - went) / max(uApart, 6.0));
        at.xy += went * mix(held, 1.0, uGrown);
      }
      float r = max(distance(at, middle), 0.01);

      /*
       * A fall from across the page takes about a minute, so a falling grain is filmed faster the further out it is.
       * Its path is the one gravity gives it.
       */
      float haste = state < 1.5 ? clamp(pow(r / 5.0, 1.5), 1.0, 45.0) : 1.0 + 5.0 * uGrown * smoothstep(1.02, 1.3, r / ring);
      float tick = min(uDelta * LIGHT * haste, 60.0) / 4.0;

      for (int i = 0; i < 4; i++) {
        vec3 q = at - middle;
        float flat_ = max(length(q.xy), 0.05);
        vec2 along = vec2(-q.y, q.x) / flat_;
        float pace = circling(flat_, mass);
        float rate = pace / flat_;

        speed += (bound ? gravityBy(q, own) : gravityAt(at)) * tick;

        if (state < 1.5) {
          /* The turning gas sweeps it up and drags it into the plane, a little too slow to stay out. */
          vec3 gas = vec3(along * pace * (0.62 + 0.36 * c), -at.z * rate * 0.9);
          speed = mix(gas, speed, exp(-tick * rate * 0.75));
        } else if (flat_ > ring * 1.02) {
          /* Friction takes some of its speed until it reaches its own orbit. From there the orbit holds it. */
float slow = 1.0 - 0.22 * clamp(2.0 * (flat_ / ring - 1.0), 0.0, 1.0);
          speed.xy = mix(along * pace * slow, speed.xy, exp(-tick * rate * 0.5));
        } else if (flat_ > 3.0 * edgeOf(mass)) {
          /* Rubbing against its neighbours keeps its path round. */
          speed.xy = mix(along * pace, speed.xy, exp(-tick * rate * (0.05 + 6.0 * uGrown * (1.0 - uGrown))));
        }

        at += speed * tick;
      }

      if (word) {
        seen = 1.0;
        state = falling > 5.0 || distance(at, middle) < 9.0 ? 2.0 : state;
      } else if (state < 1.5) {
        seen = 1.0 - smoothstep(0.65, 1.0, falling / (0.6 + 1.7 * b));
      } else {
        seen = min(1.0, seen + uDelta * (0.8 + 8.0 * uGrown * (1.0 - uGrown)));
      }

      /* Dust that has fallen in is the gas the holes start with. */
      bool gone = !word && state < 1.5 && falling > 0.6 + 1.7 * b;

      for (int i = 0; i < 2; i++) {
        float swallows = uHoles[i].z;
        gone = gone || (swallows > 0.01 && falling > 0.3 && distance(at, vec3(uHoles[i].xy, 0.0)) < mix(2.0, HORIZON, uGrown) * swallows);
      }

      /* Past a horizon nothing comes back, so other gas takes its place in the disk. */
      if (gone) {
        /* It starts outside its orbit, so a disk is seen to gather. */
        at = middle + seat * (bound ? 1.0 + (0.25 + 0.8 * c) * (1.0 - uGrown) : 1.0);
        speed = orbit * mix(0.85, 1.0, uGrown);
        seen = 0.0;
        state = 2.0;
      }
    }
  }

  /* The jets start just outside the horizon, round the poles, and open like a funnel, fast in the middle. */
  /* They run by the clock, so they keep flowing while the story stands still. */
  float flows = fract(uTime / 1.3 + b);
  if (jetOf(id, word) && uHeld >= 0.0 && uPlace != 1.0 && uReached - uMerger - JETS > 1.3 * flows) {
    float far = 58.0 * flows;
float wide = (0.5 + 0.42 * sqrt(far) + 0.02 * far) * sqrt(-log(max(c, 0.02))) * 0.8;
    float twist = e * 2.0 * PI + far * 0.35 - uTime * 5.0;
    float side = chance(id * 4u + 12u) < 0.5 ? -1.0 : 1.0;
    at = vec3(wide * cos(twist), wide * sin(twist), side * (HORIZON + 0.1 + far));
    speed = vec3(0.0, 0.0, side * 0.95);
    state = 4.0;
    seen = 1.0;
  }

  vSpot = vec4(at, state);
  vMotion = vec4(speed, seen);
  gl_Position = vec4(0.0);
}
`;

const STEP_FRAGMENT = `#version 300 es
precision highp float;
void main() {}
`;

export { STEP, STEP_FRAGMENT };
