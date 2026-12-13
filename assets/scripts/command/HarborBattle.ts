import { Mission, Point, Protocol, TowerKind, UnitKind, towers, units } from "./HarborContent";

export type Phase = "planning" | "fighting" | "victory" | "defeat";
export type Emplacement = { kind: TowerKind; rank: number; cooldown: number; paid: number; angle: number };
export type Enemy = {
    kind: UnitKind; lane: number; segment: number; offset: number; progress: number;
    x: number; y: number; angle: number; hp: number; max: number; slow: number; split: boolean;
};
export type Effect = { kind: "shot" | "burst" | "pulse"; x: number; y: number;
    x2: number; y2: number; color: string; age: number; life: number };
type Segment = { a: Point; dx: number; dy: number; length: number; angle: number };

const squareDistance = (x: number, y: number, x2: number, y2: number) => (x - x2) ** 2 + (y - y2) ** 2;

export class HarborBattle {
    public readonly mission: Mission;
    public readonly emplacements: (Emplacement | null)[];
    public readonly enemies: Enemy[] = [];
    public readonly effects: Effect[] = [];
    public readonly routeLengths: number[];
    public funds: number;
    public hull: number;
    public charge = 0;
    public shield = 0;
    public protocol: Protocol | null = null;
    public surge = 0;
    public wave = 0;
    public phase: Phase = "planning";
    public kills = 0;
    public incoming = 0;
    public time = 0;
    public notice = "";
    private noticeUntil = 0;
    private routes: Segment[][];
    private effectsPool: Effect[] = [];
    private enemiesPool: Enemy[] = [];
    private groupIndex = 0;
    private groupCount = 0;
    private spawnIn = 0;
    private startingEnemies = 0;

    constructor(mission: Mission) {
        this.mission = mission;
        this.funds = mission.funds;
        this.hull = mission.hull;
        this.emplacements = mission.sites.map(() => null);
        this.routes = mission.routes.map(points => points.slice(0, -1).map((a, i) => {
            const dx = points[i + 1].x - a.x;
            const dy = points[i + 1].y - a.y;
            return { a, dx, dy, length: Math.sqrt(dx * dx + dy * dy), angle: Math.atan2(dy, dx) };
        }));
        this.routeLengths = this.routes.map(route => route.reduce((sum, item) => sum + item.length, 0));
    }

    public notify(text: string, seconds = 3.2) {
        this.notice = text;
        this.noticeUntil = this.time + seconds;
    }

    public get waveProgress() {
        return this.startingEnemies > 0
            ? 1 - Math.min(1, (this.enemies.length + this.incoming) / this.startingEnemies) : 0;
    }

    public radius(tower: Emplacement) {
        return towers[tower.kind].radius + (tower.rank - 1) * 17;
    }

    public upgradeCost(tower: Emplacement) {
        return Math.floor((49 + (tower.rank - 1) * 27) * (this.protocol === "workshop" ? .75 : 1));
    }
    public sellValue(tower: Emplacement) { return Math.floor(tower.paid * .68); }
    private get canEdit() { return this.phase === "planning" || this.phase === "fighting"; }
    public get choosingProtocol() { return this.phase === "planning" && this.wave === 2 && this.protocol === null; }

    public chooseProtocol(protocol: Protocol) {
        if (!this.choosingProtocol) return false;
        this.protocol = protocol;
        if (protocol === "bulkhead") this.shield = 4;
        this.notify("增援已接入。", 2.5);
        return true;
    }

    public build(site: number, kind: TowerKind) {
        if (!this.canEdit || !this.mission.sites[site] || this.emplacements[site]) return false;
        const row = towers[kind];
        if (row.cost > this.funds) { this.notify("银币不足。"); return false; }
        this.funds -= row.cost;
        this.emplacements[site] = { kind, rank: 1, cooldown: .12, paid: row.cost, angle: -Math.PI / 2 };
        this.fx("burst", this.mission.sites[site].x, this.mission.sites[site].y, 0, 0, row.color, .56);
        this.notify(`${row.name}已部署。`);
        return true;
    }

    public upgrade(site: number) {
        const tower = this.emplacements[site];
        if (!this.canEdit || !tower || tower.rank >= 3) return false;
        const cost = this.upgradeCost(tower);
        if (cost > this.funds) { this.notify("银币不足。"); return false; }
        tower.rank++;
        this.funds -= cost;
        tower.paid += cost;
        this.fx("burst", this.mission.sites[site].x, this.mission.sites[site].y, 0, 0, towers[tower.kind].color, .66);
        this.notify(`${towers[tower.kind].name}升至 ${tower.rank} 级。`);
        return true;
    }

    public sell(site: number) {
        const tower = this.emplacements[site];
        if (this.phase !== "planning" || !tower) return false;
        this.funds += this.sellValue(tower);
        this.emplacements[site] = null;
        this.notify("塔位已回收。");
        return true;
    }

    public startWave() {
        if (this.phase !== "planning" || this.choosingProtocol) return false;
        if (!this.emplacements.some(tower => !!tower)) { this.notify("先选择一个塔位部署防御塔。"); return false; }
        this.phase = "fighting";
        this.groupIndex = 0;
        this.groupCount = 0;
        this.spawnIn = .42;
        this.incoming = this.mission.waves[this.wave].reduce((count, group) => count + group.count, 0);
        this.startingEnemies = this.incoming;
        this.notify(`第 ${this.wave + 1} 波，敌队进港。`, 2.3);
        return true;
    }

    public pulse() {
        if (this.phase !== "fighting" || this.charge < 100 || !this.enemies.length) return false;
        this.charge = 0;
        const gate = this.mission.routes[0][this.mission.routes[0].length - 1];
        const amplified = this.protocol === "capacitor";
        this.fx("pulse", gate.x, gate.y, 0, 0, "#79f5da", .84);
        for (const enemy of this.enemies) {
            enemy.slow = Math.max(enemy.slow, amplified ? 3.1 : 2.1);
            this.damage(enemy, amplified ? 78 : 52, true);
        }
        this.notify("潮汐脉冲已释放。");
        return true;
    }

    public step(dt: number) {
        this.time += dt;
        this.surge = Math.max(0, this.surge - dt);
        if (this.notice && this.noticeUntil > 0 && this.time >= this.noticeUntil) this.notice = "";
        for (let i = this.effects.length - 1; i >= 0; i--) {
            this.effects[i].age += dt;
            if (this.effects[i].age >= this.effects[i].life) this.recycleEffect(i);
        }
        if (this.phase !== "fighting") return;
        this.spawn(dt);
        this.move(dt);
        if (this.hull === 0) {
            this.phase = "defeat";
            return;
        }
        this.fire(dt);
        this.collectDestroyed();
        if (this.incoming === 0 && this.enemies.length === 0) this.clearWave();
    }

    private spawn(dt: number) {
        if (this.incoming <= 0) return;
        this.spawnIn -= dt;
        const groups = this.mission.waves[this.wave];
        while (this.spawnIn <= 0 && this.groupIndex < groups.length) {
            const group = groups[this.groupIndex];
            this.addEnemy(group.kind, group.lane);
            this.groupCount++;
            this.incoming--;
            this.spawnIn += group.gap;
            if (this.groupCount >= group.count) {
                this.groupIndex++;
                this.groupCount = 0;
                this.spawnIn += .38;
            }
        }
    }

    private addEnemy(kind: UnitKind, lane: number, segment = 0, offset = 0, progress = 0) {
        const path = this.routes[lane][segment];
        const hp = Math.round(units[kind].hp * (1 + this.wave * .105));
        const enemy = this.enemiesPool.pop() || {} as Enemy;
        Object.assign(enemy, {
            kind, lane, segment, offset, progress, x: path.a.x + path.dx * offset / path.length,
            y: path.a.y + path.dy * offset / path.length, angle: path.angle, hp, max: hp, slow: 0, split: false,
        });
        this.enemies.push(enemy);
    }

    private move(dt: number) {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            if (enemy.hp <= 0) continue;
            const speed = units[enemy.kind].speed * (enemy.slow > 0 ? .62 : 1);
            enemy.slow -= dt;
            enemy.offset += speed * dt;
            enemy.progress += speed * dt;
            const route = this.routes[enemy.lane];
            let section = route[enemy.segment];
            while (section && enemy.offset >= section.length) {
                enemy.offset -= section.length;
                section = route[++enemy.segment];
            }
            if (!section) {
                const damage = units[enemy.kind].leak;
                const absorbed = Math.min(this.shield, damage);
                this.shield -= absorbed;
                this.hull = Math.max(0, this.hull - (damage - absorbed));
                this.surge = .32;
                this.fx("burst", enemy.x, enemy.y, 0, 0, "#ff9075", .62);
                this.recycleEnemy(i);
                continue;
            }
            const fraction = enemy.offset / section.length;
            enemy.x = section.a.x + section.dx * fraction;
            enemy.y = section.a.y + section.dy * fraction;
            enemy.angle = section.angle;
        }
    }

    private fire(dt: number) {
        for (let i = 0; i < this.emplacements.length; i++) {
            const tower = this.emplacements[i];
            if (!tower) continue;
            tower.cooldown = Math.max(0, tower.cooldown - dt);
            if (tower.cooldown > 0) continue;
            const site = this.mission.sites[i];
            const target = this.target(site, this.radius(tower));
            if (!target) continue;
            const spec = towers[tower.kind];
            tower.angle = Math.atan2(target.y - site.y, target.x - site.x);
            tower.cooldown = spec.interval / (1 + (tower.rank - 1) * .16);
            const damage = spec.damage * (1 + (tower.rank - 1) * .66);
            this.damage(target, damage, tower.kind !== "arc");
            this.fx("shot", site.x, site.y, target.x, target.y, spec.color, .18);
            if (tower.kind === "frost") target.slow = 1.3 + tower.rank * .24;
            if (tower.kind === "arc") this.chain(target, damage);
        }
    }

    private target(site: Point, radius: number) {
        let best: Enemy = null;
        let closestToGate = -1;
        const radiusSq = radius * radius;
        for (const enemy of this.enemies) {
            if (enemy.hp <= 0 || squareDistance(site.x, site.y, enemy.x, enemy.y) > radiusSq) continue;
            const progress = enemy.progress / this.routeLengths[enemy.lane];
            if (progress > closestToGate) {
                closestToGate = progress;
                best = enemy;
            }
        }
        return best;
    }

    private chain(from: Enemy, damage: number) {
        let second: Enemy = null;
        let third: Enemy = null;
        let secondDistance = 95 * 95;
        let thirdDistance = secondDistance;
        for (const enemy of this.enemies) {
            if (enemy === from || enemy.hp <= 0) continue;
            const distance = squareDistance(from.x, from.y, enemy.x, enemy.y);
            if (distance < secondDistance) {
                third = second;
                thirdDistance = secondDistance;
                second = enemy;
                secondDistance = distance;
            } else if (distance < thirdDistance) {
                third = enemy;
                thirdDistance = distance;
            }
        }
        if (second) {
            this.damage(second, damage * .74, false);
            this.fx("shot", from.x, from.y, second.x, second.y, towers.arc.color, .2);
        }
        if (third) {
            this.damage(third, damage * .52, false);
            this.fx("shot", from.x, from.y, third.x, third.y, towers.arc.color, .2);
        }
    }

    private damage(enemy: Enemy, amount: number, piercing: boolean) {
        const armor = enemy.kind === "boss" && enemy.split ? 0 : units[enemy.kind].armor;
        enemy.hp -= amount * (piercing ? 1 : 1 - armor);
        if (enemy.kind === "boss" && !enemy.split && enemy.hp > 0 && enemy.hp <= enemy.max * .46) {
            enemy.split = true;
            this.addEnemy("swarm", enemy.lane, enemy.segment, Math.max(0, enemy.offset - 12), enemy.progress);
            this.addEnemy("swarm", enemy.lane, enemy.segment, Math.max(0, enemy.offset - 34), enemy.progress);
            this.notify("旗舰破盾，护卫艇脱离。");
        }
    }

    private collectDestroyed() {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            if (enemy.hp > 0) continue;
            this.funds += units[enemy.kind].reward;
            this.charge = Math.min(100, this.charge + (enemy.kind === "guard" ? 15 : 9));
            this.kills++;
            this.fx("burst", enemy.x, enemy.y, 0, 0, units[enemy.kind].color, .43);
            this.recycleEnemy(i);
        }
    }

    private clearWave() {
        this.wave++;
        if (this.wave === this.mission.waves.length) {
            this.phase = "victory";
            this.notify("航道恢复通行。");
            return;
        }
        const reward = 22 + this.wave * 7;
        this.funds += reward;
        this.phase = "planning";
        this.notify(`航道暂时安全，补给 +${reward} 银币。`, 5);
    }

    private recycleEnemy(i: number) {
        const enemy = this.enemies[i];
        this.enemies[i] = this.enemies[this.enemies.length - 1];
        this.enemies.pop();
        this.enemiesPool.push(enemy);
    }

    private fx(kind: Effect["kind"], x: number, y: number, x2: number, y2: number, color: string, life: number) {
        if (this.effects.length >= 72) this.recycleEffect(0);
        const effect = this.effectsPool.pop() || {} as Effect;
        Object.assign(effect, { kind, x, y, x2, y2, color, age: 0, life });
        this.effects.push(effect);
    }

    private recycleEffect(i: number) {
        const effect = this.effects[i];
        this.effects[i] = this.effects[this.effects.length - 1];
        this.effects.pop();
        this.effectsPool.push(effect);
    }
}
