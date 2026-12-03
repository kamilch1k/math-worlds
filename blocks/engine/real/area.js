// An area problem as a plot on the ground: unit squares to count, its sides measured by signposts.
import { RealObject, USE_TIME } from './object.js';
import { createGroup, createPieces, shade, tintOf } from './parts.js';
import { areaStory } from './words.js';

const PITCH = { x: 1.08, z: 1.14 };
const TILE = { w: 0.96, h: 0.18, d: 1.0 };
const POST = { out: 0.95, h: 0.8, w: 0.16 };
// From the middle of a row's last square to its board, so the board covers no square.
const SIGN_OUT = 1.3;
const FILL = { step: 0.07, spread: 1.3 };
const REVEAL = { step: 0.16, spread: 2.8 };
const MARK_TINT = 1.2;

// Cells in fill order, as core's shape picture: rect by rect, rows from the near side, left to right.
function cellsOf(rects) {
  return rects.flatMap((rect, part) => Array.from({ length: rect.h }, (_, row) => (
    Array.from({ length: rect.w }, (__, col) => ({ cx: rect.x + col, cy: rect.y + row, part, rowEnd: col === rect.w - 1 }))
  )).flat());
}

function build(rig, rects) {
  const { palette } = rig;
  const pieces = createPieces(rig.atlas);
  const minX = Math.min(...rects.map((r) => r.x));
  const maxX = Math.max(...rects.map((r) => r.x + r.w));
  const maxY = Math.max(...rects.map((r) => r.y + r.h));
  // Cell coordinates (y up on paper) to the ground: up on paper is away from the camera.
  const x = (cx) => (cx - (minX + maxX) / 2) * PITCH.x;
  const z = (cy) => (maxY / 2 - cy) * PITCH.z;

  const cells = cellsOf(rects).map((cell, i) => {
    const group = createGroup();
    const at = { x: x(cell.cx + 0.5), z: z(cell.cy + 0.5) };
    const born = 0.15 + i * 0.006;
    const tone = shade((cell.cy % 2 ? 0.8 : 1) * (cell.part ? 1.15 : 1));
    pieces.box(at.x, 0, at.z, TILE.w, TILE.h, TILE.d, cell.part ? palette.sand : palette.soil, { group, born, tint: tone });
    // Marked squares get a bright slab; harvest time puts a flower on every square.
    const mark = createGroup();
    pieces.box(at.x, -0.2, at.z, 0.74, 0.2, 0.78, 'plain', { group: mark, born, tint: tintOf(palette.mark), glow: 0.08 });
    const petals = tintOf(palette.flowers[cell.cy % palette.flowers.length]);
    pieces.box(at.x, TILE.h, at.z, 0.1, 0.3, 0.1, 'plain', { group, tint: tintOf(palette.sprout), part: 'bloom' });
    pieces.box(at.x, TILE.h + 0.3, at.z, 0.46, 0.2, 0.46, 'plain', { group, tint: petals, glow: palette.cropGlow, part: 'bloom' });
    return { ...cell, ...at, group, mark };
  });

  const posts = rects.flatMap((rect, part) => {
    const front = part === 0;
    const width = { key: `w${part}`, dim: 'w', part, value: rect.w, x: x(rect.x + rect.w / 2), z: front ? z(rect.y) + POST.out : z(rect.y + rect.h) - POST.out };
    const height = { key: `h${part}`, dim: 'h', part, value: rect.h, x: x(rect.x) - POST.out, z: z(rect.y + rect.h / 2) };
    return [width, height];
  });
  for (const post of posts) pieces.box(post.x, 0, post.z, POST.w, POST.h, POST.w, palette.frame, { born: 0.25, tint: shade(0.8) });

  const x0 = x(minX) - POST.out - 0.75;
  const x1 = x(maxX) + SIGN_OUT + 0.25;
  const z0 = z(maxY) - (rects.length > 1 ? POST.out + 0.4 : 0.1);
  const z1 = z(Math.min(...rects.map((r) => r.y))) + POST.out + 0.4;
  return {
    add: pieces,
    pieces: pieces.list,
    groups: cells.flatMap((cell) => [cell.group, cell.mark]),
    cells,
    posts,
    view: 'flat',
    use: 'bloom',
    box: { x0, x1, y0: 0, y1: 1.4, z0, z1 },
    ground: { x0: x0 - 0.2, x1: x1 + 0.2, z0: z0 - 0.3, z1: z1 + 0.2 },
    signSize: 0.82,
    hop: [0, 0.55, 0],
  };
}

export class AreaObject extends RealObject {
  constructor(rig, problem) {
    super(rig, problem);
    const { rects, ask } = problem.viz;
    Object.assign(this, { rects, ask });
    this.story = areaStory(rects.length, ask);
    this.hint = 0;
    this.marked = 0;
  }

  build() {
    return build(this.rig, this.rects);
  }

  reset() {
    this.marked = 0;
    this.postSigns();
  }

  // The sides of every part; the asked one stays '?' until the answer may be written.
  postSigns() {
    for (const post of this.layout.posts) {
      const asked = this.ask === post.dim && post.part === 0 && !this.open;
      this.sign(post.key, [post.x, POST.h + 0.5, post.z], asked ? '?' : post.value, { style: asked ? 'ask' : 'side' });
    }
  }

  // Marks squares up to `count`, writing the running total at the end of every finished row.
  fill(count, { step, spread }) {
    const { cells } = this.layout;
    const upTo = Math.min(count, cells.length);
    const gap = Math.min(step, spread / Math.max(1, upTo - this.marked));
    let delay = 0;
    for (let i = this.marked; i < upTo; i++) {
      const cell = cells[i];
      const total = i + 1;
      this.at(delay, () => {
        cell.mark.offset.y = TILE.h + 0.02;
        cell.group.litGoal = MARK_TINT;
      });
      this.hop(cell.group, delay);
      this.hop(cell.mark, delay);
      if (cell.rowEnd) {
        if (this.canWrite(total)) {
          this.sign(`row${i}`, [cell.x + SIGN_OUT, 0.6, cell.z], total, { style: total === this.answer ? 'total' : 'row', delay });
        }
        this.tick(cell.cy, delay);
      }
      delay += gap;
    }
    this.marked = Math.max(this.marked, upTo);
    return delay;
  }

  // One row hops and shows how many squares it has.
  wrong() {
    const rows = this.layout.cells.filter((cell) => cell.rowEnd);
    const end = rows[this.hint % rows.length];
    this.hint += 1;
    const row = this.layout.cells.filter((cell) => cell.part === end.part && cell.cy === end.cy);
    for (const cell of row) {
      this.light(cell.group);
      this.hop(cell.group);
      this.hop(cell.group, 0.55);
    }
    if (this.canWrite(row.length)) this.sign(`row${this.layout.cells.indexOf(end)}`, [end.x + SIGN_OUT, 0.6, end.z], row.length);
  }

  step(spec, step, index) {
    this.restart();
    this.open = index === this.steps - 1;
    this.postSigns();
    this.fill(spec.fill ?? 0, FILL);
  }

  tally(pace) {
    this.restart();
    this.open = true;
    const done = this.fill(this.layout.cells.length, pace);
    // The asked side turns from '?' into its number.
    if (this.ask) this.at(done, () => this.postSigns());
    return done;
  }

  solved() {
    const done = this.tally(FILL) + 0.6;
    this.at(done, () => this.use());
    this.rig.delayHouse(done + USE_TIME * 0.6);
    return done + USE_TIME + 0.2;
  }

  reveal() {
    return this.tally(REVEAL) + 1.4;
  }
}
