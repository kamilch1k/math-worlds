import { Vector3 } from 'three';

const BACK = 1.70158;
const TINY_SCALE = 0.001;

export const ease = {
  linear: (k) => k,
  out: (k) => 1 - (1 - k) ** 3,
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
  in: (k) => k * k * k,
  outBack: (k) => 1 + (BACK + 1) * (k - 1) ** 3 + BACK * (k - 1) ** 2,
  inBack: (k) => (BACK + 1) * k * k * k - BACK * k * k,
};

/**
 * A list of running animations. Each tween calls apply(easedK) every frame for its duration.
 * When a tween starts, older running tweens on the same target and channel stop, so a new move
 * simply takes over. Tweens are made on events; update() itself allocates nothing.
 */
export function createTweens() {
  const list = [];

  function stopOthers(tween) {
    for (const other of list) {
      if (other !== tween && other.started && other.target === tween.target && other.channel === tween.channel) other.dead = true;
    }
  }

  return {
    add(target, channel, duration, apply, { delay = 0, ease: curve = ease.inOut, start = null, done = null } = {}) {
      const tween = { target, channel, duration, apply, curve, start, done, time: -delay, started: false, dead: false };
      list.push(tween);
      return tween;
    },
    update(dt) {
      for (let i = 0; i < list.length; i++) {
        const tween = list[i];
        if (tween.dead) continue;
        tween.time += dt;
        if (tween.time < 0) continue;
        if (!tween.started) {
          tween.started = true;
          if (tween.target) stopOthers(tween);
          tween.start?.();
        }
        const k = tween.duration > 0 ? Math.min(1, tween.time / tween.duration) : 1;
        tween.apply(tween.curve(k));
        if (k >= 1) {
          tween.dead = true;
          tween.done?.();
        }
      }
      let kept = 0;
      for (let i = 0; i < list.length; i++) if (!list[i].dead) list[kept++] = list[i];
      list.length = kept;
    },
    get busy() {
      return list.length > 0;
    },
  };
}

const noop = () => {};

export function after(tweens, delay, fn) {
  return tweens.add(null, null, 0, noop, { delay, done: fn });
}

// Moves to (x, y, z); `arc` lifts the path in the middle (and towards the camera) like a throw.
export function moveTo(tweens, obj, x, y, z, duration, { arc = 0, ...options } = {}) {
  const from = new Vector3();
  return tweens.add(
    obj,
    'position',
    duration,
    (k) => {
      const lift = arc * Math.sin(Math.PI * k);
      obj.position.set(from.x + (x - from.x) * k, from.y + (y - from.y) * k + lift, from.z + (z - from.z) * k + lift * 0.5);
    },
    { ...options, start: () => from.copy(obj.position) },
  );
}

// Scales are a factor of the object's own first scale, so stretched pieces keep their shape.
function baseScale(obj) {
  obj.userData.baseScale ??= obj.scale.clone();
  return obj.userData.baseScale;
}

function setFactor(obj, factor) {
  obj.scale.copy(baseScale(obj)).multiplyScalar(Math.max(TINY_SCALE, factor));
}

function scaleTo(tweens, obj, factor, duration, options = {}) {
  let from = 1;
  return tweens.add(obj, 'scale', duration, (k) => setFactor(obj, from + (factor - from) * k), {
    ...options,
    start: () => {
      from = obj.scale.x / baseScale(obj).x;
    },
  });
}

export function spinTo(tweens, obj, axis, angle, duration, options = {}) {
  let from = 0;
  return tweens.add(obj, `rotation.${axis}`, duration, (k) => {
    obj.rotation[axis] = from + (angle - from) * k;
  }, {
    ...options,
    start: () => {
      from = obj.rotation[axis];
    },
  });
}

// Grows from nothing with a small overshoot.
export function popIn(tweens, obj, duration, delay = 0) {
  setFactor(obj, 0);
  return scaleTo(tweens, obj, 1, duration, { delay, ease: ease.outBack });
}

// Shrinks away, then leaves its parent.
export function popOut(tweens, obj, duration, delay = 0) {
  return scaleTo(tweens, obj, 0, duration, { delay, ease: ease.inBack, done: () => obj.removeFromParent() });
}

// A short bump in size, for "this one counts now".
export function pulse(tweens, obj, duration, delay = 0, amount = 0.3) {
  return tweens.add(obj, 'scale', duration, (k) => setFactor(obj, 1 + amount * Math.sin(Math.PI * k)), { delay, ease: ease.linear });
}
