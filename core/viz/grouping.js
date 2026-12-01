import { Mesh, MeshBasicMaterial } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Picture, answerText, POP, ROW_TOTAL_SIZE } from './picture.js';
import { gridSlots, STEP, growBounds, emptyBounds } from './group-layout.js';
import { moveTo, popIn, pulse, ease, after } from './tween.js';
import { countStep } from './counting.js';

const PILE_COLS = 10;
const PAN_PAD = 0.5;
const PAN_GAP = 0.6;
const PAN_DEPTH = 0.2;
const PAN_Z = -0.65;
const GLOW_GROW = 0.5;
const PILE_GAP = 1.4;
const DEAL_TIME = 0.4;
const DEAL_SPREAD = 0.7;
const DEAL_ARC = 0.8;
// Room on the right of an array row for its running total.
const ROW_LABEL = { gap: 0.95, room: 1.9 };
const ROW_STEP = 0.28;
const ROW_SPREAD = 1;

// One rounded plate, stretched to each group's size.
const panGeometry = new RoundedBoxGeometry(1, 1, PAN_DEPTH, 2, 0.1);
const glowMaterials = new Map();

function glowMaterial(colour) {
  if (!glowMaterials.has(colour)) glowMaterials.set(colour, new MeshBasicMaterial({ color: colour }));
  return glowMaterials.get(colour);
}

/** rows x cols grid for times tables; solved: row by row, counting in steps of cols. */
export class ArrayPicture extends Picture {
  build() {
    const { rows, cols } = this.spec;
    const layout = gridSlots(rows * cols, cols);
    this.cells = layout.slots.map((slot, i) => ({ obj: this.place(this.kit.unit(Math.floor(i / cols) % 2 ? 'b' : 'a'), slot.x, slot.y), ...slot }));
    this.setBounds({ ...layout.bounds, maxX: layout.bounds.maxX + ROW_LABEL.room });
    return this.cells.map((cell) => cell.obj);
  }

  value() {
    return this.spec.rows * this.spec.cols;
  }

  payoff(problem, speed) {
    const { rows, cols } = this.spec;
    const step = Math.min(ROW_STEP, ROW_SPREAD / rows) / speed;
    const labelX = (cols - 1) * STEP + ROW_LABEL.gap;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) pulse(this.tweens, this.cells[r * cols + c].obj, POP, r * step);
      this.label((r + 1) * cols, 'good', labelX, -r * STEP, ROW_TOTAL_SIZE, r * step);
    }
    const end = rows * step;
    this.total(answerText(problem), end);
    return end + POP;
  }
}

/** n counters dealt one by one into `groups` plates; solved: the deal plays and the asked plates count. */
export class SharePicture extends Picture {
  build() {
    const { n, groups } = this.spec;
    const per = Math.ceil(n / groups);
    const cols = Math.ceil(Math.sqrt(per));
    const pile = gridSlots(n, Math.min(n, PILE_COLS));
    const plate = gridSlots(per, cols).bounds;
    const panW = plate.maxX - plate.minX + PAN_PAD;
    const panH = plate.maxY - plate.minY + PAN_PAD;
    const rowWidth = groups * panW + (groups - 1) * PAN_GAP;
    const pileCentre = (pile.bounds.minX + pile.bounds.maxX) / 2;
    const top = pile.bounds.minY - PILE_GAP;
    this.pans = [];
    for (let g = 0; g < groups; g++) {
      const x = pileCentre - rowWidth / 2 + g * (panW + PAN_GAP) + panW / 2;
      const pan = this.place(new Mesh(panGeometry, this.kit.material('pan')), x, top - panH / 2, PAN_Z);
      pan.scale.set(panW, panH, 1);
      // Where this plate's first counter sits.
      this.pans.push({ obj: pan, x0: x - (plate.maxX + plate.minX) / 2, y0: top - PAN_PAD / 2 - plate.maxY, w: panW, h: panH });
    }
    this.cols = cols;
    this.dealt = false;
    this.glowing = new Set();
    this.items = pile.slots.map((slot) => ({ obj: this.place(this.kit.unit('a'), slot.x, slot.y), ...slot }));
    const bounds = growBounds({ ...pile.bounds }, { minX: pileCentre - rowWidth / 2, maxX: pileCentre + rowWidth / 2, minY: top - panH, maxY: top });
    this.setBounds(bounds);
    return [...this.pans.map((pan) => pan.obj), ...this.items.map((item) => item.obj)];
  }

  // Deals the pile onto the plates once; returns when the last counter lands (0 if already dealt).
  deal(speed) {
    if (this.dealt) return 0;
    this.dealt = true;
    const { groups } = this.spec;
    const time = DEAL_TIME / speed;
    const gap = DEAL_SPREAD / speed / Math.max(1, this.items.length);
    this.items.forEach((item, i) => {
      const pan = this.pans[i % groups];
      const k = Math.floor(i / groups);
      item.group = i % groups;
      item.x = pan.x0 + (k % this.cols) * STEP;
      item.y = pan.y0 - Math.floor(k / this.cols) * STEP;
      moveTo(this.tweens, item.obj, item.x, item.y, 0, time, { delay: i * gap, arc: DEAL_ARC, ease: ease.inOut });
    });
    const dealt = time + this.items.length * gap;
    // Once dealt, the picture is just the plates; the pile's room is no longer needed.
    after(this.tweens, dealt, () => this.setBounds(this.platesBounds(), true));
    return dealt;
  }

  glow(g, delay) {
    if (this.glowing.has(g)) return;
    this.glowing.add(g);
    const pan = this.pans[g];
    const glow = this.place(new Mesh(panGeometry, glowMaterial(this.kit.tints.good)), pan.obj.position.x, pan.obj.position.y, PAN_Z - PAN_DEPTH);
    glow.scale.set(pan.w + GLOW_GROW, pan.h + GLOW_GROW, 1);
    popIn(this.tweens, glow, POP, delay);
  }

  // An explanation step with the same pile: deal it and light up plate `pick`.
  fits(spec, from = this.spec) {
    return spec.n === from.n && spec.groups === from.groups;
  }

  apply(spec, speed) {
    this.spec = spec;
    const dealt = this.deal(speed);
    if (spec.pick !== undefined) this.glow(spec.pick, dealt);
  }

  changeTime(from, spec, speed) {
    return (DEAL_TIME + DEAL_SPREAD + POP) / speed;
  }

  payoff(problem, speed) {
    const dealt = this.deal(speed);
    const counted = [];
    for (const g of this.chosenGroups(problem)) {
      this.glow(g, dealt);
      for (const item of this.items) if (item.group === g) counted.push({ ...item, value: counted.length + 1 });
    }
    const end = this.countUp(counted, dealt, countStep(counted, speed));
    this.total(answerText(problem), end, this.platesBounds());
    return end + POP;
  }

  // The plate `pick`, or the first k plates when the answer is k plates' worth (3/4 of 12 is 3 plates).
  chosenGroups(problem) {
    const { n, groups, pick = 0 } = this.spec;
    const plates = (problem?.answer?.value ?? 0) / (n / groups);
    if (Number.isInteger(plates) && plates > 1 && plates <= groups) return Array.from({ length: plates }, (_, g) => g);
    return [pick];
  }

  platesBounds() {
    return this.pans.reduce((box, pan) => growBounds(box, {
      minX: pan.obj.position.x - pan.w / 2,
      maxX: pan.obj.position.x + pan.w / 2,
      minY: pan.obj.position.y - pan.h / 2,
      maxY: pan.obj.position.y + pan.h / 2,
    }), emptyBounds());
  }
}
