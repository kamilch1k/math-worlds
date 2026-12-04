// The fill-in sheet's fact as a calm wheat field: the terrace and the camera frame stay while the facts
// fit them, and only the clumps that differ from the last fact come or go.
import { RealObject } from './object.js';
import { FIELD } from './flat.js';

// Room is made for this many rows or columns at a time. A phone's sheet leaves a very short strip of
// world, so one 10 x 10 frame for everything would put the small facts too far away to see.
const BLOCK = 5;
const roomFor = (n) => Math.ceil(n / BLOCK) * BLOCK;

export class SheetField extends RealObject {
  // seen: { rows, cols } of the fact shown before this one, if any.
  constructor(rig, problem, seen) {
    super(rig, problem);
    this.seen = seen;
  }

  build() {
    const { rows, cols } = this.problem.viz;
    return FIELD.build(this.rig, rows, cols, { frame: { rows: roomFor(rows), cols: roomFor(cols) }, seen: this.seen });
  }
}
