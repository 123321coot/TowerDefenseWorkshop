export type HeroAttackPhase = "travel" | "impact";

type Ink = readonly [number, number, number];

const white: Ink = [255, 248, 228];
const ice: Ink = [105, 215, 255];
const thunder: Ink = [141, 139, 255];
const crimson: Ink = [248, 88, 143];
const violet: Ink = [182, 117, 255];
const leaf: Ink = [195, 239, 105];
const gold: Ink = [255, 192, 74];
const fire: Ink = [255, 114, 54];
const marsh: Ink = [101, 239, 164];
const ink: Ink = [38, 34, 78];
const pink: Ink = [252, 148, 186];
const copper: Ink = [219, 146, 85];
const wind: Ink = [160, 253, 224];

class AttackDrawing {
    constructor(private readonly g: cc.Graphics, private readonly x: number, private readonly y: number,
        private readonly forwardX: number, private readonly forwardY: number, private readonly alpha: number) {}

    private color(rgb: Ink) {
        return cc.color(rgb[0], rgb[1], rgb[2], this.alpha);
    }

    private xAt(along: number, across: number): number {
        return this.x + along * this.forwardX - across * this.forwardY;
    }

    private yAt(along: number, across: number): number {
        return this.y + along * this.forwardY + across * this.forwardX;
    }

    private trace(points: readonly number[]) {
        this.g.moveTo(this.xAt(points[0], points[1]), this.yAt(points[0], points[1]));
        for (let i = 2; i < points.length; i += 2) {
            this.g.lineTo(this.xAt(points[i], points[i + 1]), this.yAt(points[i], points[i + 1]));
        }
    }

    public stroke(rgb: Ink, width: number, ...points: number[]) {
        this.g.strokeColor = this.color(rgb);
        this.g.lineWidth = width;
        this.trace(points);
        this.g.stroke();
    }

    public polygon(rgb: Ink, ...points: number[]) {
        this.g.fillColor = this.color(rgb);
        this.trace(points);
        this.g.close();
        this.g.fill();
    }

    public curve(rgb: Ink, width: number, x: number, y: number, cx1: number, cy1: number,
        cx2: number, cy2: number, endX: number, endY: number) {
        this.g.strokeColor = this.color(rgb);
        this.g.lineWidth = width;
        this.g.moveTo(this.xAt(x, y), this.yAt(x, y));
        this.g.bezierCurveTo(this.xAt(cx1, cy1), this.yAt(cx1, cy1), this.xAt(cx2, cy2), this.yAt(cx2, cy2),
            this.xAt(endX, endY), this.yAt(endX, endY));
        this.g.stroke();
    }

    public dot(rgb: Ink, x: number, y: number, radius: number) {
        this.g.fillColor = this.color(rgb);
        this.g.circle(this.xAt(x, y), this.yAt(x, y), radius);
        this.g.fill();
    }

    public ring(rgb: Ink, width: number, x: number, y: number, radius: number) {
        this.g.strokeColor = this.color(rgb);
        this.g.lineWidth = width;
        this.g.circle(this.xAt(x, y), this.yAt(x, y), radius);
        this.g.stroke();
    }
}

function travel(d: AttackDrawing, type: number, t: number) {
    switch (type) {
        case 1: // 雪女 · 冰梭带碎晶
            d.polygon(ice, -20, 0, -2, -8, 15, 0, -2, 8);
            d.polygon(white, -14, 0, 1, 1, 15, 0, 0, -4);
            d.polygon(ice, -31, 6, -24, 8, -23, 13, -30, 11);
            d.polygon(white, -40, -8, -31, -8, -35, -4);
            break;
        case 2: { // 雷麟 · 折电与跳火
            const jump = 4 + Math.sin(t * Math.PI * 8) * 3;
            d.stroke(thunder, 7, -53, -6, -38, 7, -29, -jump, -16, 7, -8, -3, 9, 0);
            d.stroke(white, 2.5, -53, -6, -38, 7, -29, -jump, -16, 7, -8, -3, 9, 0);
            d.stroke(thunder, 3, -29, -jump, -20, -14, -12, -10);
            break;
        }
        case 3: // 小恶魔 · 血月刃
            d.curve(crimson, 9, -15, -11, 9, -12, 17, 5, -11, 11);
            d.curve(white, 2, -13, -12, 13, -12, 14, 4, -9, 9);
            d.polygon(crimson, -33, -5, -18, -4, -21, 1);
            break;
        case 4: { // 大法师 · 转动的秘法印
            const corner = 9 * Math.cos(t * Math.PI * 2);
            d.ring(violet, 3, 1, 0, 13);
            d.stroke(white, 2.5, -corner, -9, -9, corner, corner, 9, 9, -corner, -corner, -9);
            d.dot(violet, 0, 0, 4);
            d.dot(white, -22, 0, 2.5);
            break;
        }
        case 5: // 狂野萨满 · 带叶木矛
            d.stroke(copper, 4, -27, 0, 11, 0);
            d.polygon(leaf, 16, 0, 3, 6, 5, 0, 3, -6);
            d.polygon(leaf, -28, 0, -31, 10, -18, 7, -13, 0);
            d.polygon(white, -17, 0, -24, -6, -12, -4, -6, 0);
            break;
        case 6: // 狂暴萨满 · 齿重锤
            d.stroke(fire, 4, -33, -7, -9, -7);
            d.stroke(gold, 4, -37, 7, -8, 7);
            d.polygon(gold, -12, -9, 4, -9, 13, -5, 13, 5, 4, 9, -12, 9);
            d.polygon(white, -5, -3, 6, -3, 10, 0, 6, 3, -5, 3);
            break;
        case 7: { // 火女 · 拖焰火弹
            const licking = Math.sin(t * Math.PI * 6);
            d.polygon(fire, -43, 4, -24, -7, -31, -9, 1, -8, 12, 0, 2, 9, -22, 10 + licking * 5);
            d.polygon(gold, -29, 2, 0, -5, 9, 0, 1, 6);
            d.dot(white, 3, 0, 4.5);
            break;
        }
        case 8: { // 沼泽巫女 · 浮沫与毒滴
            const bubble = 8 + Math.sin(t * Math.PI * 4) * 3;
            d.dot(ink, 0, 0, 11);
            d.dot(marsh, 1, 0, 8.5);
            d.dot(white, 3, 3, 2.5);
            d.ring(marsh, 2.5, -17, bubble, 4);
            d.ring(marsh, 2.5, -27, -bubble, 3);
            break;
        }
        case 9: // 恐惧灵法 · 幽瞳
            d.polygon(ink, 16, 0, 0, 11, -18, 0, 0, -11);
            d.stroke(violet, 3, -13, 1, 0, 10, 14, 1);
            d.polygon(white, 4, 0, 0, -6, -4, 0, 0, 6);
            d.stroke(violet, 2.5, -31, -8, -23, 0, -31, 8);
            break;
        case 10: // 猫团 · 肉垫弹
            d.dot(pink, -4, 0, 8);
            d.dot(white, 5, -8, 3);
            d.dot(white, 9, -2.5, 3.5);
            d.dot(white, 9, 3.5, 3.5);
            d.dot(white, 5, 9, 3);
            d.dot(pink, -22, 3, 2.5);
            break;
        case 11: // 铜灵囚徒 · 锁链镖
            d.ring(copper, 3, -27, 0, 5);
            d.ring(gold, 2.5, -17, 0, 5);
            d.ring(copper, 3, -7, 0, 5);
            d.polygon(copper, 15, 0, 6, 9, -3, 7, -3, -7, 6, -9);
            d.stroke(white, 2.5, 8, -5, 13, 0, 8, 5);
            break;
        default: // 风之女巫 · 双弧风刃
            d.curve(wind, 6, -34, -10, -19, -15, 2, -17, 12, 3);
            d.curve(white, 3, -20, 12, -9, -1, 3, -3, 10, 3);
            d.curve(wind, 2, -40, 3, -36, 10, -27, 13, -21, 13);
            break;
    }
}

function impact(d: AttackDrawing, type: number, expand: number) {
    const size = 14 + 15 * expand;
    switch (type) {
        case 1:
            for (let i = 0; i < 6; i++) {
                const angle = i * Math.PI / 3;
                const x = size * Math.cos(angle);
                const y = size * Math.sin(angle);
                d.stroke(ice, 3, x * .22, y * .22, x, y);
                d.stroke(white, 2, x * .72 + y * .22, y * .72 - x * .22, x * .63, y * .63,
                    x * .72 - y * .22, y * .72 + x * .22);
            }
            break;
        case 2:
            d.stroke(thunder, 5, -size, -13, -7, -6, -11, 1, 0, 0, 6, 10, size, 11);
            d.stroke(white, 3, -8, size, 0, 6, 6, 8, 3, -5, 16, -size);
            break;
        case 3:
            d.curve(crimson, 6, -size, -14, -8, 2, 7, 12, size, 13);
            d.curve(pink, 4, -size + 7, -19, -4, -5, 8, 4, size - 4, 6);
            break;
        case 4:
            d.ring(violet, 3, 0, 0, size);
            d.stroke(white, 2.5, 0, -size * .73, size * .73, 0, 0, size * .73, -size * .73, 0, 0, -size * .73);
            d.dot(violet, 0, 0, 4);
            break;
        case 5:
            d.stroke(copper, 3, -size * .53, 0, 13, 0);
            d.curve(leaf, 4, -2, 0, 6, 5, 6, 14, size * .4, size);
            d.curve(leaf, 4, -1, 0, 5, -4, 5, -14, size * .45, -size);
            d.polygon(leaf, size * .4, size, 4, size * .6, 1, size * .82);
            d.polygon(white, size * .45, -size, 3, -size * .63, 1, -size * .82);
            break;
        case 6:
            d.polygon(gold, 0, 0, size, -2, size * .6, 5, size * .7, 10);
            d.polygon(gold, 0, 0, -size * .5, size * .83, -size * .08, size * .61, 4, size * .54);
            d.polygon(fire, 0, 0, -size, -size * .63, -size * .42, -size * .51, -size * .5, -5);
            d.dot(white, 0, 0, 6);
            break;
        case 7:
            d.polygon(fire, -11, -15, 4, -21, size, -10, 10, -4, size + 7, 4, 10, 8, size - 2, 17, 2, 20, -11, 11);
            d.polygon(gold, -8, -8, 7, -12, size * .75, 1, 5, 11, -8, 9);
            d.dot(white, 2, 0, 5);
            break;
        case 8:
            d.ring(marsh, 3, size * .35, -size * .55, size * .52);
            d.ring(marsh, 3, -size * .31, size * .45, size * .5);
            d.ring(white, 2, size * .45, size * .57, size * .27);
            break;
        case 9:
            d.polygon(ink, size * .8, 0, 0, -11, -size, 0, 0, 11);
            d.stroke(violet, 3, -size, -12, 0, -21, size, -12);
            d.stroke(violet, 3, -size, 12, 0, 21, size, 12);
            d.polygon(white, 6, 0, 0, -7, -6, 0, 0, 7);
            break;
        case 10:
            for (const spread of [-9, 0, 9]) {
                d.curve(pink, 4, -size, spread - 4, -5, spread + 9, 5, spread + 7, size, spread - 4);
            }
            break;
        case 11:
            d.stroke(copper, 5, size * .63, -5, size * .63, -size * .6, -size * .63, -size * .6, -size * .63, -5);
            d.stroke(gold, 5, -size * .63, 5, -size * .63, size * .6, size * .63, size * .6, size * .63, 5);
            d.stroke(white, 3, -6, 0, 6, 0);
            break;
        default:
            d.curve(wind, 4, -size, -5, -size * .55, -21, size * .58, -15, size, 4);
            d.curve(white, 3, -size, 5, -size * .22, 23, size * .62, 15, size, -5);
            break;
    }
}

/** Draw one purely visual attack frame in the graphics node's local space. */
export function drawHeroAttack(g: cc.Graphics, heroType: number, origin: cc.Vec2, target: cc.Vec2,
    progress: number, phase: HeroAttackPhase): void {
    g.clear();
    const t = Math.min(1, Math.max(0, progress));
    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const forwardX = distance ? dx / distance : 0;
    const forwardY = distance ? dy / distance : 1;
    if (phase === "impact") {
        impact(new AttackDrawing(g, target.x, target.y, forwardX, forwardY, Math.round(255 * (1 - t))), heroType, t);
        return;
    }
    const sway = Math.sin(Math.PI * t) * (heroType === 3 ? 16 : heroType === 12 ? -18 : 0);
    travel(new AttackDrawing(g, origin.x + dx * t - forwardY * sway, origin.y + dy * t + forwardX * sway,
        forwardX, forwardY, 255), heroType, t);
}
