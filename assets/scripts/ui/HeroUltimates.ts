export const HERO_ULTIMATE_UNLOCK_LEVEL = 3;

export type UltimateEnemy = {
    id: string;
    x: number;
    y: number;
    health: number;
    boss: boolean;
};

export type UltimateContext = {
    attack: number;
    maxHull: number;
    hull: number;
    /** Living, targetable enemies ordered from nearest to the ship to farthest. */
    enemies: readonly UltimateEnemy[];
    damage(id: string, points: number): void;
    slow(id: string, multiplier: number, durationMs: number): void;
    heal(points: number): void;
    shield(points: number, durationMs: number): void;
    rechargeAllies(milliseconds: number): boolean;
    gainSilver(points: number): void;
};

export type HeroUltimate = {
    name: string;
    description: string;
    cooldownMs: number;
    color: string;
};

type UltimateDefinition = HeroUltimate & { cast(context: UltimateContext): boolean };

function hit(context: UltimateContext, enemy: UltimateEnemy, multiplier: number) {
    context.damage(enemy.id, Math.max(1, Math.round(context.attack * multiplier)));
}

function distanceSquared(a: UltimateEnemy, b: UltimateEnemy): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy;
}

const ultimates: Record<number, UltimateDefinition> = {
    1: {
        name: "霜潮封航", description: "打击前方至多4敌，短暂大幅减速。", cooldownMs: 20000, color: "#a4e9ff",
        cast(context) {
            const enemies = context.enemies.slice(0, 4);
            for (const enemy of enemies) {
                context.slow(enemy.id, enemy.boss ? .65 : .25, 2200);
                hit(context, enemy, 1.8);
            }
            return enemies.length > 0;
        },
    },
    2: {
        name: "引雷贯阵", description: "雷电在相邻敌人间跳跃，最多命中4敌。", cooldownMs: 19000, color: "#c3b0ff",
        cast(context) {
            let enemy: UltimateEnemy | undefined = context.enemies[0];
            if (!enemy) return false;
            const remaining = context.enemies.slice(1);
            for (const multiplier of [3.2, 2.4, 1.8, 1.35]) {
                if (!enemy) break;
                hit(context, enemy, multiplier);
                const anchor = enemy;
                let closest = 260 * 260;
                let next = -1;
                for (let i = 0; i < remaining.length; i++) {
                    const distance = distanceSquared(anchor, remaining[i]);
                    if (distance < closest) {
                        closest = distance;
                        next = i;
                    }
                }
                enemy = next < 0 ? undefined : remaining.splice(next, 1)[0];
            }
            return true;
        },
    },
    3: {
        name: "噬影裁决", description: "重创前排最虚弱的敌人，残血时伤害提高。", cooldownMs: 18000, color: "#ed9cba",
        cast(context) {
            const target = context.enemies.slice(0, 5).sort((a, b) => a.health - b.health)[0];
            if (!target) return false;
            hit(context, target, target.health <= context.attack * 6 ? 7 : 5.1);
            return true;
        },
    },
    4: {
        name: "星序回响", description: "让正在冷却的其他英雄大招缩短4秒。", cooldownMs: 27000, color: "#ad9cff",
        cast(context) {
            return context.rechargeAllies(4000);
        },
    },
    5: {
        name: "猎潮号令", description: "打击前方至多3敌，每命中一名赚3银币。", cooldownMs: 22000, color: "#e6bd70",
        cast(context) {
            const enemies = context.enemies.slice(0, 3);
            if (!enemies.length) return false;
            context.gainSilver(enemies.length * 3);
            for (const enemy of enemies) hit(context, enemy, 1.2);
            return true;
        },
    },
    6: {
        name: "怒鼓破阵", description: "在前排寻找血量最高的两名敌人并重击。", cooldownMs: 20000, color: "#f59370",
        cast(context) {
            const enemies = context.enemies.slice(0, 6).sort((a, b) => b.health - a.health).slice(0, 2);
            for (const enemy of enemies) hit(context, enemy, 3.4);
            return enemies.length > 0;
        },
    },
    7: {
        name: "落烬陨星", description: "重创最靠前的敌人，溅伤附近至多4敌。", cooldownMs: 22000, color: "#ff9b6a",
        cast(context) {
            const [target, ...others] = context.enemies;
            if (!target) return false;
            hit(context, target, 5.2);
            const splash = others.filter(enemy => distanceSquared(target, enemy) <= 235 * 235).slice(0, 4);
            for (const enemy of splash) hit(context, enemy, 2.1);
            return true;
        },
    },
    8: {
        name: "泥潮截流", description: "打击后方至多5敌，并延缓他们靠近战舰。", cooldownMs: 23000, color: "#a9dd8c",
        cast(context) {
            const enemies = context.enemies.slice(-5);
            for (const enemy of enemies) {
                context.slow(enemy.id, enemy.boss ? .72 : .40, 4200);
                hit(context, enemy, 1.15);
            }
            return enemies.length > 0;
        },
    },
    9: {
        name: "摄魂护幕", description: "打击前方至多4敌，每击中一名就增强战舰护盾。", cooldownMs: 24000, color: "#cfb4ed",
        cast(context) {
            const enemies = context.enemies.slice(0, 4);
            if (!enemies.length) return false;
            context.shield(Math.ceil(context.maxHull * (2 + enemies.length * 1.25) / 100), 3800);
            for (const enemy of enemies) hit(context, enemy, 1.4);
            return true;
        },
    },
    10: {
        name: "流星连爪", description: "追击战场上血量最低的至多3名敌人。", cooldownMs: 19000, color: "#fcd69b",
        cast(context) {
            const enemies = [...context.enemies].sort((a, b) => a.health - b.health).slice(0, 3);
            for (const enemy of enemies) hit(context, enemy, 2.9);
            return enemies.length > 0;
        },
    },
    11: {
        name: "铜门禁行", description: "长时间减速最靠前的两名敌人并施加重击。", cooldownMs: 23000, color: "#edb889",
        cast(context) {
            const enemies = context.enemies.slice(0, 2);
            for (const enemy of enemies) {
                context.slow(enemy.id, enemy.boss ? .55 : .25, 3900);
                hit(context, enemy, 2.9);
            }
            return enemies.length > 0;
        },
    },
    12: {
        name: "回风救援", description: "修复战舰上限12%的舰体，舰体完好时无需使用。", cooldownMs: 25000, color: "#89f2d2",
        cast(context) {
            const points = Math.min(context.maxHull - context.hull, Math.ceil(context.maxHull * 12 / 100));
            if (points <= 0) return false;
            context.heal(points);
            return true;
        },
    },
};

export function getHeroUltimate(heroType: number): HeroUltimate | undefined {
    return ultimates[heroType];
}

export function castHeroUltimate(heroType: number, context: UltimateContext): boolean {
    const ultimate = ultimates[heroType];
    return ultimate ? ultimate.cast(context) : false;
}
