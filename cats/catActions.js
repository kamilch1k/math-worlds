import * as THREE from 'three';

// Pounce timeline in seconds: wind-up wiggle, leap, catch, fall back, proud pose.
export const POUNCE = { windup: 0.5, catch: 0.9, land: 1.22, release: 1.9, end: 2.15 };
const HOP_TIME = 0.5;
const TURN_TIME = 0.35;

const arc = (f) => 4 * f * (1 - f);
const smooth = (f) => f * f * (3 - 2 * f);

function angleLerp(a, b, f) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * f;
}

/**
 * Leap at a toy. reach is the body offset at the catch, low pounces stay near the floor.
 * toy.position is watched the whole time; onCatch and onRelease fire once each.
 */
export function pounce({ reach, low = false, height = 0.45, watch, onCatch, onRelease }) {
  let caught = false;
  let released = false;
  return {
    update(cat, t) {
      const T = cat.target;
      cat.look = caught ? null : watch;
      if (t < POUNCE.windup) {
        Object.assign(T, { crouch: 1, widen: 1, wiggle: 1 });
        cat.tailSpeed = 4;
      } else if (t < POUNCE.catch) {
        const f = smooth((t - POUNCE.windup) / (POUNCE.catch - POUNCE.windup));
        Object.assign(T, { crouch: 0, wiggle: 0, widen: 1, pawsUp: low ? 0 : 1, reach: low ? 1 : 0, stand: low ? 0.5 : 0.15 });
        cat.offset.copy(reach).multiplyScalar(f);
        cat.offset.y += height * arc(f) * (low ? 0.6 : 0.3);
      } else if (t < POUNCE.land) {
        if (!caught) {
          caught = true;
          onCatch?.();
        }
        const f = (t - POUNCE.catch) / (POUNCE.land - POUNCE.catch);
        Object.assign(T, { pawsUp: 0.2, reach: 0, stand: 0, widen: 0, squint: 0.6, tailUp: 1 });
        cat.offset.copy(reach).multiplyScalar(1 - smooth(f));
        cat.offset.y = reach.y * (1 - f * f);
      } else {
        cat.offset.set(0, 0, 0);
        Object.assign(T, { pawsUp: 0, crouch: t < POUNCE.land + 0.14 ? 0.8 : 0, squint: 1, tailUp: 1 });
        cat.tailSpeed = 2.5;
      }
      if (!released && t >= POUNCE.release) {
        released = true;
        onRelease?.();
      }
      return t >= POUNCE.end;
    },
  };
}

/** A few happy hops, optionally with a full spin on each one. */
export function hop({ count = 2, height = 0.4, delay = 0, spin = false, onHop }) {
  let hops = 0;
  return {
    update(cat, t) {
      const T = cat.target;
      const local = t - delay;
      if (local < 0) return false;
      const n = Math.floor(local / HOP_TIME);
      if (n >= count) {
        cat.offset.y = 0;
        cat.group.rotation.y = cat.homeYaw;
        return true;
      }
      if (n >= hops) {
        hops = n + 1;
        onHop?.(n);
      }
      const f = (local % HOP_TIME) / HOP_TIME;
      const air = THREE.MathUtils.clamp((f - 0.2) / 0.7, 0, 1);
      Object.assign(T, { squint: 1, tailUp: 1, crouch: f < 0.2 || f > 0.9 ? 0.7 : 0, pawsUp: air > 0 ? 0.35 : 0 });
      cat.offset.y = height * arc(air);
      cat.group.rotation.y = cat.homeYaw + (spin ? Math.PI * 2 * smooth(air) : 0);
      return false;
    },
  };
}

/** Puzzled head tilt for a wrong answer. */
export function tilt(duration = 1.5) {
  return {
    update(cat, t) {
      Object.assign(cat.target, { tilt: t < duration - 0.3 ? 1 : 0, widen: 0.5 });
      return t >= duration;
    },
  };
}

export function groom(duration = 3.6) {
  return {
    update(cat, t) {
      Object.assign(cat.target, { groom: t < duration - 0.4 ? 1 : 0 });
      return t >= duration;
    },
  };
}

export function yawn() {
  return {
    update(cat, t) {
      Object.assign(cat.target, { yawn: t > 0.15 && t < 1.5 ? 1 : 0, squint: t >= 1.5 ? 0.8 : 0 });
      return t >= 2.3;
    },
  };
}

/** Trots to `to` (hopping up or down at the end if the height differs) and turns to `yaw`. */
export function trotTo({ to, yaw = 0, speed = 2.3, onArrive }) {
  let from = null;
  let walk = 0;
  return {
    update(cat, t) {
      if (!from) {
        from = cat.home.clone().add(cat.offset);
        cat.offset.set(0, 0, 0);
        walk = Math.max(0.3, Math.hypot(to.x - from.x, to.z - from.z) / speed);
      }
      const T = cat.target;
      if (t < walk) {
        const f = t / walk;
        Object.assign(T, { stand: 1, tailUp: 1 });
        cat.home.set(THREE.MathUtils.lerp(from.x, to.x, f), from.y, THREE.MathUtils.lerp(from.z, to.z, f));
        const climb = Math.abs(to.y - from.y) > 0.05;
        const jump = climb ? THREE.MathUtils.clamp((f - 1) * walk / 0.45 + 1, 0, 1) : 0;
        cat.home.y = THREE.MathUtils.lerp(from.y, to.y, smooth(jump)) + (climb ? 0.5 * arc(jump) : 0);
        cat.offset.y = 0.05 * Math.abs(Math.sin(t * 13));
        cat.group.rotation.y = angleLerp(cat.group.rotation.y, Math.atan2(to.x - from.x, to.z - from.z), 0.2);
        return false;
      }
      cat.home.copy(to);
      cat.offset.y = 0;
      Object.assign(T, { stand: 0, tailUp: 0.4 });
      const f = Math.min(1, (t - walk) / TURN_TIME);
      cat.group.rotation.y = angleLerp(cat.group.rotation.y, yaw, f);
      if (f < 1) return false;
      cat.homeYaw = yaw;
      onArrive?.();
      return true;
    },
  };
}
