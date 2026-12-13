export type BattlePlan = {
    id: string;
    title: string;
    advantage: string;
    tradeoff: string;
    funds: number;
    hull: number;
    bounty: number;
    enemySpeed: number;
};

export const battlePlans: BattlePlan[] = [
    { id: "standard", title: "均衡部署", advantage: "沿用标准资源", tradeoff: "按默认节奏出战",
        funds: 1, hull: 1, bounty: 1, enemySpeed: 1 },
    { id: "supply", title: "先遣补给", advantage: "开局银币 +40%", tradeoff: "战舰生命 −15%",
        funds: 1.4, hull: 0.85, bounty: 1, enemySpeed: 1 },
    { id: "armor", title: "战舰重装", advantage: "战舰生命 +30%", tradeoff: "开局银币 −20%",
        funds: 0.8, hull: 1.3, bounty: 1, enemySpeed: 1 },
    { id: "rush", title: "悬赏拦截", advantage: "击杀银币 +30%", tradeoff: "敌军移速 +20%",
        funds: 1, hull: 1, bounty: 1.3, enemySpeed: 1.2 },
];

export function getBattlePlan(id: string): BattlePlan {
    return battlePlans.find(plan => plan.id === id) || battlePlans[0];
}

type Wave = {
    guai01_id: number; guai01_min: number; guai01_max: number;
    guai02_id: number; guai02_min: number; guai02_max: number;
    guai01_atk_fw: number; guai02_atk_fw: number;
    cg_jiange: number; boss_id: number; guanqia: number;
};

export type WaveGroup = { monsterId: number; min: number; max: number; ranged: boolean };
export type WaveIntel = {
    index: number; enemies: string; interval: string; commander: boolean;
    count: number; bossId: number; groups: WaveGroup[]; missing: boolean;
};

export function describeWaves(first: number, last: number, table: Record<number, Wave>): WaveIntel[] {
    const waves: WaveIntel[] = [];
    if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last) || first <= 0 || last < first) return waves;
    for (let id = first; id <= last; id++) {
        const wave = table && table[id];
        if (!wave) {
            waves.push({ index: id - first + 1, enemies: "暂无记录", interval: "—", commander: false,
                bossId: 0, count: 0, groups: [], missing: true });
            continue;
        }
        const groups: WaveGroup[] = [];
        addGroup(groups, wave.guai01_id, wave.guai01_min, wave.guai01_max, wave.guai01_atk_fw);
        addGroup(groups, wave.guai02_id, wave.guai02_min, wave.guai02_max, wave.guai02_atk_fw);
        const min = groups.reduce((sum, group) => sum + group.min, 0);
        const max = groups.reduce((sum, group) => sum + group.max, 0);
        const bossId = id === last && Number(wave.guanqia) !== 1 ? nonNegative(wave.boss_id) : 0;
        waves.push({
            index: id - first + 1,
            enemies: countRange(min, max) + (bossId ? " + 首领" : " 名"),
            interval: id > first ? "清场后立即" : wave.cg_jiange > 0 ? `开战后 ${wave.cg_jiange} 秒` : "开战即入场",
            commander: bossId > 0,
            bossId,
            groups,
            count: max + Number(bossId > 0),
            missing: false,
        });
    }
    return waves;
}

export function countRange(min: number, max: number): string {
    return min === max ? String(min) : `${min}–${max}`;
}

function addGroup(groups: WaveGroup[], monsterId: number, rawMin: number, rawMax: number, attackRange: number) {
    const min = nonNegative(rawMin);
    const max = Math.max(min, nonNegative(rawMax));
    if (Number(monsterId) > 0 && max > 0) {
        groups.push({ monsterId: Number(monsterId), min, max, ranged: Number(attackRange || 0) !== 0 });
    }
}

function nonNegative(value: number): number {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, Math.trunc(number)) : 0;
}
