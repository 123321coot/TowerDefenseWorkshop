import { HarborBattle, Enemy, Emplacement } from "./HarborBattle";
import { Point, TowerKind, missions, reinforcements, towerOrder, towers, units } from "./HarborContent";

export const WIDTH = 750;
export const HEIGHT = 1334;
const board = { x: 24, y: 348, w: 702, h: 572 };
const paper = "#f5ead3";
const fade = "#9cafb6";
const mint = "#84e4cd";
const amber = "#ffc185";
const red = "#ff9789";
const navy = "#091822";
const step = 1 / 45;
type Rect = { x: number; y: number; w: number; h: number };
type Target = Rect & { act: () => void };
type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void };
type Best = { hull: number; kills: number };

export class HarborView {
    public battle = new HarborBattle(missions[0]);
    public missionIndex = 0;
    public selected = -1;
    public speed = 1;
    private menu: "missions" | "restart" | null = null;
    private nextMission = 0;
    private input: Target[] = [];
    private hoverSite = -1;
    private chosen: TowerKind = "bolt";
    private backdrop?: CanvasImageSource;
    private terrain?: CanvasImageSource;
    private base: HTMLCanvasElement;
    private dirty = true;
    private last = -1;
    private drawAt = -1;
    private accumulator = 0;
    private best: (Best | null)[] = [];
    private recorded = false;
    private storage?: Storage;
    private c: CanvasRenderingContext2D;

    constructor(c: CanvasRenderingContext2D, makeCanvas: (width: number, height: number) => HTMLCanvasElement,
        storage?: Storage) {
        this.c = c;
        this.base = makeCanvas(WIDTH, HEIGHT);
        this.storage = storage;
        try {
            const data = JSON.parse(storage?.getItem("mist-harbor-best-1") || "[]");
            if (Array.isArray(data)) {
                this.best = missions.map((mission, i) => {
                    const value = data[i];
                    return value && Number.isInteger(value.hull) && value.hull >= 1 && value.hull <= mission.hull
                        && Number.isInteger(value.kills) && value.kills >= 0 ? { hull: value.hull, kills: value.kills } : null;
                });
            }
        } catch { /* Records are optional. */ }
        this.paintBase();
    }

    public setArt(hero?: CanvasImageSource, terrain?: CanvasImageSource) {
        this.backdrop = hero || this.backdrop;
        this.terrain = terrain || this.terrain;
        this.paintBase();
        this.dirty = true;
    }

    public openMission(index: number) {
        this.battle = new HarborBattle(missions[index]);
        this.missionIndex = index;
        this.selected = -1;
        this.hoverSite = -1;
        this.speed = 1;
        this.menu = null;
        this.recorded = false;
        this.accumulator = 0;
        this.dirty = true;
        this.paintBase();
    }

    public press(x: number, y: number) {
        const hit = this.input.find(item => x >= item.x && x <= item.x + item.w && y >= item.y && y <= item.y + item.h);
        if (hit) hit.act();
        else if (!this.menu && !this.battle.choosingProtocol && this.battle.phase !== "victory" && this.battle.phase !== "defeat") {
            const site = this.siteAt(x, y);
            if (site >= 0) this.selected = site;
            else if (x > board.x && x < board.x + board.w && y > board.y && y < board.y + board.h) this.selected = -1;
        }
        this.dirty = true;
    }

    public move(x: number, y: number) {
        const site = this.siteAt(x, y);
        if (site !== this.hoverSite) {
            this.hoverSite = site;
            this.dirty = true;
        }
    }

    public key(action: string) {
        if (action === "Escape") {
            this.menu = null;
            this.selected = -1;
        } else if (!this.menu && !this.battle.choosingProtocol) {
            if (action === " " && this.battle.phase === "planning") this.battle.startWave();
            else if (action.toLowerCase() === "q") this.battle.pulse();
            else if (action.toLowerCase() === "f") this.toggleSpeed();
            else if (/^[1-3]$/.test(action)) this.useTower(towerOrder[Number(action) - 1]);
        }
        this.dirty = true;
    }

    public frame(now: number): boolean {
        const elapsed = this.last < 0 ? 0 : Math.min(.11, Math.max(0, (now - this.last) / 1000));
        this.last = now;
        const phase = this.battle.phase;
        const notice = this.battle.notice;
        const effectCount = this.battle.effects.length;
        if (!this.menu) {
            this.accumulator += elapsed * (this.battle.phase === "fighting" ? this.speed : 1);
            while (this.accumulator >= step) {
                this.battle.step(step);
                this.accumulator -= step;
            }
        }
        if (phase !== this.battle.phase || notice !== this.battle.notice ||
            (effectCount > 0 && this.battle.effects.length === 0)) this.dirty = true;
        if (this.battle.phase === "victory" && !this.recorded) this.recordVictory();
        const active = !this.menu && (this.battle.phase === "fighting" || this.battle.effects.length > 0);
        if (!this.dirty && (!active || now - this.drawAt < 1000 / 30)) return false;
        this.draw();
        this.drawAt = now;
        this.dirty = false;
        return true;
    }

    private recordVictory() {
        this.recorded = true;
        const old = this.best[this.missionIndex];
        if (!old || this.battle.hull > old.hull || (this.battle.hull === old.hull && this.battle.kills > old.kills)) {
            this.best[this.missionIndex] = { hull: this.battle.hull, kills: this.battle.kills };
            try { this.storage?.setItem("mist-harbor-best-1", JSON.stringify(this.best)); } catch { /* Optional. */ }
        }
        this.dirty = true;
    }

    private siteAt(x: number, y: number) {
        return this.battle.mission.sites.findIndex(site => (site.x + board.x - x) ** 2 + (site.y + board.y - y) ** 2 <= 37 ** 2);
    }

    private useTower(kind: TowerKind) {
        this.chosen = kind;
        if (this.selected >= 0 && !this.battle.emplacements[this.selected]) this.battle.build(this.selected, kind);
        else if (this.selected < 0) this.battle.notify("先点海图上的空塔位。");
    }

    private toggleSpeed() { this.speed = this.speed === 1 ? 2 : 1; }

    private path(points: Point[]) {
        const c = this.c;
        c.beginPath();
        c.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) c.lineTo(points[i].x, points[i].y);
    }

    private shape(points: number[][], fill: string, edge?: string) {
        const c = this.c;
        c.beginPath();
        c.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length; i++) c.lineTo(points[i][0], points[i][1]);
        c.closePath();
        c.fillStyle = fill;
        c.fill();
        if (edge) { c.strokeStyle = edge; c.lineWidth = 1.6; c.stroke(); }
    }

    private box(x: number, y: number, w: number, h: number, color: string, outline?: string, radius = 12) {
        const c = this.c;
        const r = Math.min(radius, w / 2, h / 2);
        if (w <= 0 || h <= 0) return;
        c.beginPath();
        c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
        c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
        c.closePath();
        c.fillStyle = color;
        c.fill();
        if (outline) { c.strokeStyle = outline; c.lineWidth = 1.5; c.stroke(); }
    }

    private circle(x: number, y: number, r: number, color?: string | CanvasGradient, outline?: string, width = 1) {
        const c = this.c;
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        if (color) { c.fillStyle = color; c.fill(); }
        if (outline) { c.strokeStyle = outline; c.lineWidth = width; c.stroke(); }
    }

    private text(value: string, x: number, y: number, size: number, color = paper, weight = 550,
        align: CanvasTextAlign = "left", serif = false, maxWidth?: number) {
        const c = this.c;
        c.font = `${weight} ${size}px ${serif ? '"STSong", "SimSun", "Songti SC", serif' : '"Microsoft YaHei", "PingFang SC", system-ui, sans-serif'}`;
        c.textBaseline = "middle";
        c.textAlign = align;
        c.fillStyle = color;
        if (maxWidth) c.fillText(value, x, y, maxWidth); else c.fillText(value, x, y);
    }

    private button(rect: Rect, label: string, act?: () => void, primary = false) {
        this.box(rect.x, rect.y + 4, rect.w, rect.h, "#09111a", undefined, 13);
        this.box(rect.x, rect.y, rect.w, rect.h, primary && act ? "#f1b97b" : "#172c3a",
            primary && act ? "#ffdaaa" : (act ? "#54757b" : "#2c4855"), 13);
        this.text(label, rect.x + rect.w / 2, rect.y + rect.h / 2, rect.h >= 60 ? 26 : 22,
            primary && act ? "#17242c" : (act ? paper : fade), 730, "center", false, rect.w - 18);
        if (act) this.input.push({ ...rect, act });
    }

    private paintBase() {
        const old = this.c;
        const c = this.c = this.base.getContext("2d")!;
        c.fillStyle = "#0c1a26";
        c.fillRect(0, 0, WIDTH, HEIGHT);
        if (this.backdrop) c.drawImage(this.backdrop, 0, 55, 1536, 690, 0, 0, WIDTH, 337);
        const shade = c.createLinearGradient(0, 0, 0, 324);
        shade.addColorStop(0, "rgba(8,19,30,.28)");
        shade.addColorStop(.55, "rgba(8,20,29,.34)");
        shade.addColorStop(1, "#0c1a26");
        c.fillStyle = shade; c.fillRect(0, 0, WIDTH, 337);
        const left = c.createLinearGradient(0, 0, WIDTH, 120);
        left.addColorStop(0, "rgba(8,20,29,.90)");
        left.addColorStop(.7, "rgba(8,20,29,.15)");
        left.addColorStop(1, "rgba(8,20,29,0)");
        c.fillStyle = left; c.fillRect(0, 0, WIDTH, 285);

        this.box(board.x, board.y, board.w, board.h, "#183242", "#5a7b80", 18);
        c.save();
        c.clip();
        if (this.terrain) {
            const image = this.terrain as HTMLImageElement;
            const half = image.width / 2;
            c.globalAlpha = .60;
            c.drawImage(image, (this.missionIndex % 2) * half, Math.floor(this.missionIndex / 2) * half,
                half, half, board.x, board.y, board.w, board.h);
            c.globalAlpha = 1;
        }
        c.translate(board.x, board.y);
        this.drawMap();
        c.restore();
        this.c = old;
    }

    private drawMap() {
        const c = this.c, { mission } = this.battle;
        c.strokeStyle = "rgba(149,211,212,.10)";
        c.lineWidth = 1;
        c.beginPath();
        for (let x = 12; x < board.w; x += 38) { c.moveTo(x, 0); c.lineTo(x, board.h); }
        for (let y = 13; y < board.h; y += 38) { c.moveTo(0, y); c.lineTo(board.w, y); }
        c.stroke();
        c.lineCap = "round";
        c.lineJoin = "round";
        for (const route of mission.routes) {
            this.path(route);
            c.strokeStyle = "#0a1d2b"; c.lineWidth = 39; c.stroke();
            c.strokeStyle = "#49747b"; c.lineWidth = 30; c.stroke();
            c.strokeStyle = "#244850"; c.lineWidth = 25; c.stroke();
            c.strokeStyle = "#91b2ac"; c.lineWidth = 1.7; c.setLineDash([11, 12]); c.stroke(); c.setLineDash([]);
            const start = route[0];
            this.shape([[5, start.y - 13],[23, start.y],[5, start.y + 13]], red);
            // Equal-spaced direction chevrons on straight stretches.
            for (let i = 0; i < route.length - 1; i++) {
                const a = route[i], b = route[i + 1];
                const angle = Math.atan2(b.y - a.y, b.x - a.x);
                const len = Math.hypot(b.x - a.x, b.y - a.y);
                c.save(); c.translate((a.x + b.x) / 2, (a.y + b.y) / 2); c.rotate(angle);
                if (len > 85) this.shape([[-6,-6],[3,0],[-6,6],[-1,0]], "#b5dbd3");
                c.restore();
            }
        }
        const gate = mission.routes[0][mission.routes[0].length - 1];
        this.lighthouse(gate.x - 4, gate.y - 2);
        this.box(18, 17, 152, 32, "rgba(15,34,43,.87)", "#466a72", 5);
        this.text("航道布防图", 33, 33, 18, "#d4e9df", 650);
        this.text("敌方入口", 24, mission.routes[0][0].y - 32, 15, red);
    }

    private lighthouse(x: number, y: number) {
        const g = this.c.createRadialGradient(x, y - 30, 0, x, y - 30, 72);
        g.addColorStop(0, "rgba(255,190,105,.45)"); g.addColorStop(1, "rgba(255,190,105,0)");
        this.circle(x, y - 30, 72, g);
        this.circle(x, y + 7, 32, "#102b3a", "#e5c58d", 2);
        this.shape([[x-17,y+12],[x-10,y-34],[x+10,y-34],[x+17,y+12]], "#819fa0", "#c9bc97");
        this.box(x-13,y-42,26,15,"#f9c886","#ffeccd",3);
        this.shape([[x-17,y-42],[x,y-55],[x+17,y-42]], "#5d777c", "#e8c689");
        this.box(x-5,y-3,10,14,"#123346",undefined,2);
        this.text("核心", x, y + 52, 18, paper, 700, "center");
    }

    private draw() {
        const c = this.c;
        c.save();
        c.setTransform(c.canvas.width / WIDTH, 0, 0, c.canvas.height / HEIGHT, 0, 0);
        c.drawImage(this.base, 0, 0, WIDTH, HEIGHT);
        this.input.length = 0;
        this.header();
        c.save();
        c.translate(board.x, board.y);
        this.drawBattlefield();
        c.restore();
        this.actionDeck();
        if (this.menu || this.battle.choosingProtocol || this.battle.phase === "victory" || this.battle.phase === "defeat") this.overlay();
        c.restore();
    }

    private header() {
        const b = this.battle;
        this.text("雾港防线", 32, 77, 62, paper, 760, "left", true);
        this.text(b.mission.name, 36, 141, 33, mint, 700);
        this.text(b.mission.subtitle, 36, 185, 23, "#c3d4d1", 550, "left", false, 680);
        this.button({ x: 567, y: 31, w: 148, h: 54 }, "战区", () => { this.menu = "missions"; });
        this.button({ x: 596, y: 102, w: 119, h: 44 }, "重开", () => {
            this.nextMission = this.missionIndex;
            this.menu = "restart";
        });
        const info = [
            { x: 24, w: 214, title: b.shield ? `核心耐久  ·  盾 ${b.shield}` : "核心耐久",
              value: `${b.hull} / ${b.mission.hull}`, tint: b.hull <= 4 ? red : mint },
            { x: 252, w: 214, title: "可用银币", value: String(b.funds), tint: amber },
            { x: 480, w: 246, title: "敌袭波次", value: `${Math.min(b.wave + 1,b.mission.waves.length)} / ${b.mission.waves.length}`, tint: paper },
        ];
        for (const stat of info) {
            this.box(stat.x, 228, stat.w, 100, stat.x === 24 && b.surge > 0 ? "#4c3038" : "rgba(15,35,48,.91)", "#41616a", 12);
            this.box(stat.x + 17, 252, 5, 44, stat.tint, undefined, 2);
            this.text(stat.title, stat.x + 36, 251, 19, "#bbd0d2", 600);
            this.text(stat.value, stat.x + 35, 291, 37, stat.tint, 780);
        }
    }

    private drawBattlefield() {
        const c = this.c, b = this.battle;
        c.save();
        c.beginPath(); c.rect(3, 3, board.w - 6, board.h - 6); c.clip();
        const rangeSite = this.hoverSite >= 0 ? this.hoverSite : this.selected;
        if (rangeSite >= 0) {
            const p = b.mission.sites[rangeSite], tower = b.emplacements[rangeSite];
            const spec = towers[tower ? tower.kind : this.chosen];
            this.circle(p.x, p.y, tower ? b.radius(tower) : spec.radius, "rgba(117,230,211,.075)", spec.color, 1.4);
        }
        for (let i = 0; i < b.mission.sites.length; i++) {
            const site = b.mission.sites[i], tower = b.emplacements[i];
            const isSelected = this.selected === i;
            if (tower) this.turret(site.x, site.y, tower, isSelected);
            else {
                this.circle(site.x, site.y + 3, 27, "#0b2030");
                c.setLineDash([4, 5]);
                this.circle(site.x, site.y, 27, "#1e414b", isSelected ? amber : "#8cbabe", isSelected ? 3 : 1.6);
                c.setLineDash([]);
                this.text("+", site.x, site.y - 1, 31, isSelected ? amber : "#aed4ce", 500, "center");
            }
        }
        for (const enemy of b.enemies) this.enemy(enemy);
        for (const effect of b.effects) {
            const t = effect.age / effect.life;
            c.globalAlpha = 1 - t;
            if (effect.kind === "pulse") this.circle(effect.x, effect.y, 34 + t * 730, undefined, effect.color, 13 - t * 9);
            else if (effect.kind === "burst") {
                this.circle(effect.x, effect.y, 5 + t * 37, undefined, effect.color, 3.5);
                this.circle(effect.x, effect.y, 3 + t * 10, effect.color);
                for (let i = 0; i < 6; i++) {
                    const angle = i * Math.PI / 3 + .35;
                    const radius = 6 + t * (i % 2 ? 33 : 22);
                    this.circle(effect.x + Math.cos(angle) * radius, effect.y + Math.sin(angle) * radius,
                        1.4 + (1 - t) * 2.2, effect.color);
                }
            } else this.shot(effect.x, effect.y, effect.x2, effect.y2, effect.color, t);
        }
        c.globalAlpha = 1;
        c.restore();
    }

    private shot(x: number, y: number, x2: number, y2: number, color: string, progress: number) {
        const c = this.c;
        const dx = x2 - x, dy = y2 - y;
        const opacity = c.globalAlpha;
        if (color === towers.bolt.color) {
            const tip = Math.min(1, progress * 1.7 + .22);
            const tail = Math.max(0, tip - .34);
            c.beginPath();
            c.moveTo(x + dx * tail, y + dy * tail);
            c.lineTo(x + dx * tip, y + dy * tip);
            c.strokeStyle = "#ffad71";
            c.lineWidth = 5;
            c.stroke();
            this.circle(x + dx * tip, y + dy * tip, 2.2, "#fff3c7");
            return;
        }
        const cold = color === towers.frost.color;
        const bend = cold ? 1.2 : 7;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + dx * .33 - bend, y + dy * .33 + bend);
        c.lineTo(x + dx * .55 + bend, y + dy * .55 - bend);
        c.lineTo(x2, y2);
        c.globalAlpha = opacity * .35;
        c.strokeStyle = color; c.lineWidth = cold ? 15 : 11; c.stroke();
        c.globalAlpha = opacity;
        c.lineWidth = 5 * (1 - progress) + 1; c.stroke();
        c.strokeStyle = "#fff6df"; c.lineWidth = 1; c.stroke();
        this.circle(x2, y2, 4 + progress * 7, color);
        if (cold) this.circle(x2, y2, 13 + progress * 11, undefined, "#b9dcff", 2.5);
    }

    private turret(x: number, y: number, tower: Emplacement, selected: boolean) {
        const c = this.c, color = towers[tower.kind].color;
        this.circle(x + 2, y + 8, 30, "#091926");
        this.circle(x, y, 29, "#294654", selected ? amber : "#6a9497", selected ? 3 : 1.8);
        this.circle(x, y, 22, "#112d3b", color, 1.2);
        c.save();
        c.translate(x, y);
        c.rotate(tower.angle);
        if (tower.kind === "bolt") {
            this.shape([[-12,-15],[11,-11],[26,-7],[27,7],[11,11],[-12,15]], "#a47851", "#efd5a2");
            this.box(6,-3,26,6,color,"#fff0ca",2);
            this.box(-10,-10,16,20,"#293a41",undefined,4);
        } else if (tower.kind === "arc") {
            this.shape([[-17,0],[-8,-13],[14,-13],[21,0],[14,13],[-8,13]], "#4e9297", "#b1ebd9");
            this.circle(5, 0, 9, color, "#e2fff0", 2);
            this.box(13,-2,13,4,"#daffea",undefined,1);
        } else {
            this.shape([[-17,0],[0,-15],[18,0],[0,15]], "#527b9b", "#c2dbfb");
            this.shape([[-5,0],[0,-8],[12,0],[0,8]], color);
        }
        c.restore();
        for (let i = 0; i < tower.rank; i++) this.circle(x - (tower.rank-1)*5 + i*10, y + 25, 2.6, color);
    }

    private enemy(enemy: Enemy) {
        const c = this.c, color = units[enemy.kind].color;
        const radius = enemy.kind === "boss" ? 27 : enemy.kind === "guard" ? 16 : 11;
        const length = radius * 1.38;
        c.save();
        c.translate(enemy.x, enemy.y);
        c.rotate(enemy.angle);
        this.shape([[-length-10,-radius*.47],[-length-15,0],[-length-10,radius*.47],[-length+3,0]],
            enemy.slow > 0 ? "#9fcdfd" : "#95b8ab");
        this.shape([[-length,-radius*.65],[length*.34,-radius*.73],[length,0],[length*.34,radius*.73],[-length,radius*.65]],
            enemy.kind === "boss" ? "#61495f" : enemy.kind === "guard" ? "#765f47" : "#ac694e", "#152633");
        this.shape([[-length*.52,-radius*.40],[length*.22,-radius*.47],[length*.6,0],[length*.22,radius*.47],[-length*.52,radius*.40]], color);
        this.circle(-3, 0, radius*.24, "#ffe0ab");
        c.restore();
        if (enemy.hp < enemy.max || enemy.kind === "boss") {
            this.box(enemy.x-radius,enemy.y-radius-8,radius*2,4,"#0b1924",undefined,2);
            this.box(enemy.x-radius,enemy.y-radius-8,radius*2*Math.max(0,enemy.hp/enemy.max),4,color,undefined,2);
        }
        if (enemy.kind === "boss" && !enemy.split) {
            this.circle(enemy.x, enemy.y, 40, "rgba(235,151,215,.10)", "#e19bd2", 2);
        }
    }

    private actionDeck() {
        const b = this.battle, selectedTower = this.selected < 0 ? null : b.emplacements[this.selected];
        const live = b.phase === "fighting";
        const complete = b.phase === "victory" || b.phase === "defeat";
        const wave = b.mission.waves[b.wave] || [];
        if (live) {
            this.text(`当前敌舰 ${b.enemies.length}   ·   尚未入港 ${b.incoming}`, 27, 947, 22, fade, 650);
            this.box(541, 942, 184, 9,"#243d48",undefined,4);
            this.box(541, 942, 184 * Math.max(0, b.waveProgress), 9, mint,undefined,4);
        } else {
            const forecast = wave.map(item => `${units[item.kind].name}×${item.count}`).join("   ");
            this.text(complete ? (b.phase === "victory" ? "防线坚守成功" : "核心失守") : "即将入港   " + forecast,
                27, 947, 22, wave.some(item => item.kind === "boss") ? red : fade, 650, "left", false, 690);
        }
        this.box(24, 977, 702, 208, "#132632", "#304f5c", 16);
        if (selectedTower) this.selectedTower(selectedTower);
        else {
            this.text(this.selected >= 0 ? `空塔位 ${String(this.selected + 1).padStart(2,"0")}   ·   选择一座塔建造`
                : "布防   ·   先点地图上带 ＋ 的塔位", 44, 1006, 23, paper, 650);
            towerOrder.forEach((kind, i) => {
                const spec = towers[kind], x = 42+i*228;
                const enough = b.funds >= spec.cost;
                this.box(x,1037,210,120,enough ? "#1c3543" : "#172b35",kind === this.chosen ? spec.color : "#3f5e67",10);
                this.box(x+14,1058,5,31,spec.color,undefined,2);
                this.text(spec.name,x+28,1069,23,paper,740);
                this.text(spec.detail,x+14,1106,18,fade,560,"left",false,186);
                this.text(`${spec.cost} 银币`,x+14,1136,19,enough ? amber : red,700);
                if (!complete) this.input.push({ x, y: 1037, w: 210, h: 120, act: () => this.useTower(kind) });
            });
        }
        const ready = live && b.charge >= 100 && b.enemies.length > 0;
        this.button({x:24,y:1206,w:99,h:73}, `${this.speed}×`, () => this.toggleSpeed());
        this.button({x:135,y:1206,w:230,h:73}, ready ? "释放潮汐脉冲" : `潮汐脉冲 ${b.charge}%`, ready ? () => b.pulse() : undefined);
        this.button({x:377,y:1206,w:349,h:73}, live ? "交火中" : `开始第 ${b.wave+1} 波  ›`,
            b.phase === "planning" ? () => b.startWave() : undefined, true);
        const status = b.notice || (live ? "击沉敌舰可获得银币和脉冲充能。" : "点已建的塔可以升级。");
        this.text(status,375,1311,20,fade,550,"center",false,690);
    }

    private selectedTower(tower: Emplacement) {
        const b = this.battle, spec = towers[tower.kind];
        this.box(43, 1010, 6, 112, spec.color, undefined, 3);
        this.text(`${spec.name}  ·  ${tower.rank} 级`, 63, 1026, 28, spec.color, 750);
        this.text(spec.detail, 63, 1070, 23, paper);
        this.text(`射程 ${b.radius(tower)}  ·  攻击 ${Math.round(spec.damage*(1+(tower.rank-1)*.66))}`, 63, 1112, 19, fade);
        const cost = b.upgradeCost(tower);
        this.button({x:478,y:1000,w:226,h:60},tower.rank === 3 ? "已最高级" : `升级 · ${cost}`,
            tower.rank < 3 && b.funds >= cost ? () => b.upgrade(this.selected) : undefined, true);
        this.button({x:478,y:1075,w:226,h:60},`回收 · +${b.sellValue(tower)}`,
            b.phase === "planning" ? () => b.sell(this.selected) : undefined);
    }

    private overlay() {
        const b = this.battle, c = this.c;
        this.input.length = 0;
        c.fillStyle = "rgba(3,13,21,.79)"; c.fillRect(0, 0, WIDTH, HEIGHT);
        const big = this.menu === "missions" || b.choosingProtocol;
        this.box(49, 299, 652, big ? 726 : 572, "#132a39", "#78928e", 25);
        this.box(77, 329, 596, 3, amber, undefined, 1);
        if (b.choosingProtocol) {
            this.text("选择一项增援", 84, 387, 43, paper, 760, "left", true);
            this.text("完成第二波后可选，本局持续生效。", 85, 441, 23, fade);
            reinforcements.forEach((item, index) => {
                const x = 79, y = 486 + index * 158;
                this.box(x, y, 592, 132, "#1b3a48", item.color, 14);
                this.box(x + 21, y + 26, 6, 32, item.color, undefined, 3);
                this.text(item.name, x + 42, y + 42, 31, paper, 750);
                this.text(item.detail, x + 22, y + 89, 21, "#c0d0d2", 550, "left", false, 541);
                this.text("›", x + 553, y + 42, 35, item.color, 650, "center");
                this.input.push({x,y,w:592,h:132,act:()=>b.chooseProtocol(item.id)});
            });
            return;
        }
        if (this.menu === "missions") {
            this.text("选择战区", 84, 387, 43, paper, 760, "left", true);
            missions.forEach((mission, index) => {
                const y = 452 + index * 146;
                const result = this.best[index];
                this.box(79,y,592,124,"#1b3a48",index === this.missionIndex ? mint : "#4b7078",14);
                this.text(mission.name,103,y+30,33,paper,750);
                this.text(mission.subtitle,103,y+72,22,fade,550,"left",false,548);
                this.text(result ? `最佳耐久 ${result.hull}/${mission.hull}` : `${mission.waves.length} 波`,
                    648,y+32,19,amber,650,"right");
                this.input.push({x:79,y,w:592,h:124,act:()=>{
                    if (index === this.missionIndex && b.phase !== "victory" && b.phase !== "defeat") {
                        this.menu = null;
                    } else if (b.phase === "fighting" || (b.phase === "planning" && b.emplacements.some(tower => !!tower))) {
                        this.nextMission = index;
                        this.menu = "restart";
                    } else {
                        this.openMission(index);
                    }
                }});
            });
            this.button({x:79,y:919,w:592,h:72},"返回战场",()=>{this.menu=null;});
            return;
        }
        if (this.menu === "restart") {
            const switching = this.nextMission !== this.missionIndex;
            this.text(switching ? "切换战区？" : "重新布防？", 90, 406, 49, paper, 760, "left", true);
            this.text(switching ? "切换后，本局的塔位和波次将重置。" : "重置本战区的部署和当前波次。", 90, 500, 25, fade);
            this.button({x:90,y:673,w:248,h:78},"继续本局",()=>{this.menu=null;});
            this.button({x:354,y:673,w:306,h:78},switching ? "切换战区" : "重开本局",()=>this.openMission(this.nextMission),true);
            return;
        }
        const victory = b.phase === "victory";
        this.text(victory ? "守住了雾港" : "核心失守", 86, 414, 54, victory ? mint : red, 800, "left", true);
        this.text(`${b.mission.name}   ·   已守住 ${b.wave} / ${b.mission.waves.length} 波`, 89, 505, 28, paper);
        this.text(`剩余耐久 ${b.hull}   ·   击沉 ${b.kills} 艘`, 89, 564, 26, fade);
        this.button({x:89,y:699,w:248,h:83},"选择战区",()=>{this.menu="missions";});
        const next = victory && this.missionIndex + 1 < missions.length;
        this.button({x:355,y:699,w:307,h:83},next ? "前往下一战区  ›" : "再战一次",
            ()=>this.openMission(next ? this.missionIndex + 1 : this.missionIndex),true);
    }
}
