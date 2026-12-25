/**
 * Small drawing kit for the picture exercises. House style: thin off-white
 * line-art on the dark surface, one orange object per picture, no shading or
 * text. Everything is an SVG path on a 320 × 200 canvas.
 */
export interface Shape {
    d: string;
    /** Filled with the background colour, so it hides what's behind it. */
    solid?: boolean;
    /** The picture's one orange object. */
    accent?: boolean;
}

export type Point = [number, number];

export const WIDTH = 320;
export const HEIGHT = 200;
/** Where people stand. */
export const GROUND = 176;

const round = (value: number) => Math.round(value * 10) / 10;
const at = ([x, y]: Point) => `${round(x)} ${round(y)}`;

export const line = (d: string): Shape => ({ d });
export const solid = (d: string): Shape => ({ d, solid: true });
export const through = (...points: Point[]): Shape => line(`M${points.map(at).join('L')}`);

const circlePath = (x: number, y: number, r: number) =>
    `M${round(x - r)} ${round(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
export const ring = (x: number, y: number, r: number): Shape => line(circlePath(x, y, r));
export const disc = (x: number, y: number, r: number): Shape => solid(circlePath(x, y, r));
export const box = (x: number, y: number, w: number, h: number): Shape => solid(`M${x} ${y}h${w}v${h}h${-w}z`);

export const accent = (...shapes: Shape[]): Shape[] => shapes.map(shape => ({ ...shape, accent: true }));
export const ground = (from = 12, to = 308): Shape => line(`M${from} ${GROUND}H${to}`);

/** The joint between two limb bones of the given length. `bend` picks the side. */
const joint = ([ax, ay]: Point, [bx, by]: Point, bone: number, bend: number): Point => {
    const dx = bx - ax;
    const dy = by - ay;
    const distance = Math.hypot(dx, dy) || 1;
    const out = Math.sqrt(Math.max(0, bone * bone - (distance * distance) / 4));
    return [ax + dx / 2 - (dy / distance) * out * bend, ay + dy / 2 + (dx / distance) * out * bend];
};

type Hair = 'short' | 'long' | 'bun' | 'spiky' | 'curly';

interface Person {
    x: number;
    /** 1 faces right, -1 faces left, 0 faces us. */
    facing?: 1 | -1 | 0;
    hair?: Hair;
    /** Where each hand is, in canvas coordinates. */
    hands: [Point, Point];
    /** Which way each elbow bends. */
    elbows?: [number, number];
    /** Where each foot is. Standing still by default. */
    feet?: [Point, Point];
    sitting?: boolean;
    /** Children are smaller. */
    scale?: number;
    /** Ground, or whatever they're standing on. */
    base?: number;
    skirt?: boolean;
    /** Leans the head and shoulders forward. */
    lean?: number;
}

const hairPath = (style: Hair, x: number, y: number, f: number, s: number): string => {
    const p = (dx: number, dy: number) => `${round(x + dx * s * f)} ${round(y + dy * s)}`;
    switch (style) {
        case 'short': return `M${p(-11, 1)}Q${p(-10, -10)} ${p(0, -12)}Q${p(7, -12)} ${p(10, -6)}`;
        case 'long': return `M${p(6, -11)}Q${p(-13, -16)} ${p(-13, 0)}Q${p(-13, 9)} ${p(-17, 16)}`;
        case 'bun': return `M${p(8, -9)}Q${p(-2, -8)} ${p(-10, -6)}M${p(-9, -8)}Q${p(-18, -10)} ${p(-15, -16)}Q${p(-9, -20)} ${p(-5, -11)}`;
        case 'spiky': return `M${p(-6, -11)}L${p(-8, -17)}M${p(0, -12)}L${p(0, -18)}M${p(6, -11)}L${p(8, -16)}`;
        case 'curly': return `M${p(-11, 2)}Q${p(-18, -3)} ${p(-12, -7)}Q${p(-13, -15)} ${p(-5, -13)}Q${p(0, -19)} ${p(5, -13)}Q${p(13, -14)} ${p(11, -5)}`;
    }
};

export const person = ({
    x, facing = 1, hair = 'short', hands, elbows = [1, 1], feet, sitting = false, scale: s = 1, base = GROUND, skirt = false, lean = 0,
}: Person): Shape[] => {
    const f = facing || 1;
    const hip: Point = [x, base - (sitting ? 34 : 48) * s];
    const neck: Point = [x + lean, hip[1] - 46 * s];
    const shoulder: Point = [x + lean * 0.8, neck[1] + 10 * s];
    const head: Point = [neck[0] + lean * 0.3, neck[1] - 12 * s];
    const r = round(12 * s);

    const face = facing === 0
        ? `M${at([head[0] - 4 * s, head[1] - 2 * s])}v.5M${at([head[0] + 4 * s, head[1] - 2 * s])}v.5M${at([head[0] - 4 * s, head[1] + 4 * s])}q${round(4 * s)} ${round(4 * s)} ${round(8 * s)} 0`
        : `M${at([head[0] + 5 * s * f, head[1] - 2 * s])}v.5M${at([head[0] + 2 * s * f, head[1] + 5 * s])}q${round(3 * s * f)} ${round(2 * s)} ${round(6 * s * f)} ${round(-1 * s)}`;

    const legs = sitting
        ? [
            through(hip, [x + 30 * s * f, hip[1] + 2 * s], [x + 30 * s * f, base], [x + 37 * s * f, base]),
            through(hip, [x + 24 * s * f, hip[1] + 5 * s], [x + 21 * s * f, base], [x + 28 * s * f, base]),
        ]
        : (feet ?? [[x - 8 * s, base], [x + 8 * s, base]] as [Point, Point]).map(foot =>
            through(hip, joint(hip, foot, 24.6 * s, -f), foot, [foot[0] + 6 * s * f, foot[1]]));

    return [
        through(neck, hip),
        ...legs,
        ...(skirt ? [solid(`M${at([x - 5 * s, hip[1] - 12 * s])}L${at([x - 14 * s, hip[1] + 18 * s])}H${round(x + 14 * s)}L${at([x + 5 * s, hip[1] - 12 * s])}z`)] : []),
        ...hands.map((hand, index) => through(shoulder, joint(shoulder, hand, 20 * s, elbows[index]), hand)),
        disc(head[0], head[1], r),
        line(face),
        line(hairPath(hair, head[0], head[1], f, s)),
    ];
};

/** A side-on chair. `facing` is the way the sitter looks. */
export const chair = (x: number, facing: 1 | -1 = 1): Shape => {
    const back = x - 14 * facing;
    const front = x + 12 * facing;
    return line(`M${back} ${GROUND - 68}V${GROUND}M${back} ${GROUND - 30}H${front}V${GROUND}`);
};

export const table = (from: number, to: number, y = GROUND - 44): Shape[] => [
    line(`M${from} ${y}H${to}M${from + 8} ${y}V${GROUND}M${to - 8} ${y}V${GROUND}`),
];

export const roundTable = (from: number, to: number, y = GROUND - 44): Shape => {
    const middle = (from + to) / 2;
    return line(`M${from} ${y}H${to}M${middle} ${y}V${GROUND}M${middle - 13} ${GROUND}h26`);
};

export const sun = (x: number, y: number): Shape[] => [
    ring(x, y, 12),
    line(Array.from({ length: 8 }, (_, index) => {
        const angle = (index * Math.PI) / 4;
        const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
        return `M${at([x + dx * 19, y + dy * 19])}L${at([x + dx * 25, y + dy * 25])}`;
    }).join('')),
];

export const cloud = (x: number, y: number): Shape =>
    solid(`M${x} ${y}q-14 -2 -10 -14q4 -10 16 -7q6 -14 22 -9q10 3 11 12q15 -2 15 9q0 9 -11 9z`);

export const tree = (x: number, s = 1): Shape[] => {
    const n = (value: number) => round(value * s);
    return [
        line(`M${x} ${GROUND}V${round(GROUND - 60 * s)}M${x} ${round(GROUND - 44 * s)}l${n(-12)} ${n(-13)}M${x} ${round(GROUND - 52 * s)}l${n(12)} ${n(-11)}`),
        solid(`M${round(x - 22 * s)} ${round(GROUND - 64 * s)}q${n(-18)} ${n(-4)} ${n(-12)} ${n(-21)}q${n(-6)} ${n(-18)} ${n(12)} ${n(-22)}q${n(6)} ${n(-18)} ${n(24)} ${n(-14)}q${n(20)} ${n(-6)} ${n(24)} ${n(13)}q${n(16)} ${n(6)} ${n(9)} ${n(22)}q${n(4)} ${n(18)} ${n(-14)} ${n(21)}q${n(-10)} ${n(8)} ${n(-21)} ${n(2)}q${n(-12)} ${n(7)} ${n(-22)} ${n(-1)}z`),
    ];
};

export const windowPane = (x: number, y: number, w = 56, h = 44): Shape =>
    line(`M${x} ${y}h${w}v${h}h${-w}zM${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`);

/** Side-on dog. (x, y) is the back of its feet on the ground. */
export const dog = (x: number, f: 1 | -1 = 1, y = GROUND): Shape[] => {
    const n = (value: number) => value * f;
    return [
        solid(`M${x} ${y - 32}H${x + n(34)}L${x + n(40)} ${y - 44}l${n(12)} -2l${n(4)} 6l${n(10)} 3l${n(-2)} 6l${n(-13)} 3l${n(-7)} 12h${n(-38)}z`),
        line(`M${x + n(42)} ${y - 45}l${n(-3)} -9l${n(9)} 7M${x + n(57)} ${y - 40}v.5M${x} ${y - 32}q${n(-9)} -4 ${n(-10)} -15M${x + n(8)} ${y - 16}l${n(-3)} 16M${x + n(14)} ${y - 16}l${n(1)} 16M${x + n(38)} ${y - 16}l${n(-1)} 16M${x + n(43)} ${y - 16}l${n(3)} 16`),
    ];
};

/** A cat sitting up, seen from the side. (x, y) is the middle of its base. */
export const cat = (x: number, y = GROUND, f: 1 | -1 = 1): Shape[] => {
    const n = (value: number) => value * f;
    return [
        solid(`M${x + n(8)} ${y}V${y - 18}Q${x - n(12)} ${y - 18} ${x - n(12)} ${y}z`),
        line(`M${x - n(12)} ${y}q${n(-12)} 0 ${n(-10)} -13`),
        solid(`M${x - n(1)} ${y - 21}v-13l${n(5)} 4h${n(6)}l${n(5)} -4v13q${n(-8)} 8 ${n(-16)} 0z`),
        line(`M${x + n(4)} ${y - 24}v.5M${x + n(10)} ${y - 24}v.5M${x + n(6)} ${y - 20}h${n(2)}`),
    ];
};

export const mug = (x: number, y: number): Shape[] => [
    solid(`M${x - 7} ${y}h14v7q0 7 -7 7t-7 -7z`),
    line(`M${x + 7} ${y + 2}q6 1 0 7`),
];

export const suitcase = (x: number, y = GROUND): Shape[] => [
    box(x, y - 34, 26, 30),
    line(`M${x + 8} ${y - 34}v-12h10v12M${x + 8} ${y - 26}v14M${x + 18} ${y - 26}v14M${x + 5} ${y - 4}v4M${x + 21} ${y - 4}v4`),
];
