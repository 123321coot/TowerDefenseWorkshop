import { RewardType } from "../common/GameEnum";
import Utils from "../utils/Utils";
import DLocal from "./DLocal";

type BattleReward = { id: number; count: number; rewardType: RewardType };

type BattleRewardSlot = {
    weight: number;
    quality: number;
    minCount: number;
    maxCount: number;
    heroIds: number[];
};

type HeroRewardConfig = {
    cgqz: number;
    gdyx_id: number;
    yxpj: number;
    yxmin_num: number;
    yxmax_num: number;
};

type StartingHero = { yxid: number; yx_pj: number };

export function getBattleRewardPool(levelId: number, copy = false): BattleRewardSlot[] {
    const chapter = DLocal.GetCfgData("zongguanqia")?.[levelId];
    if (!chapter) return [];

    const start = copy ? chapter.fbjl_cid : chapter.zxjl_cid;
    const end = copy ? chapter.fbjl_mid : chapter.zxjl_mid;
    const table: Record<number, HeroRewardConfig> = DLocal.GetCfgData("gqjiangli") || {};
    const heroes: StartingHero[] = DLocal.getAllOneLevelHero();
    const pool: BattleRewardSlot[] = [];
    for (let id = start; id <= end; id++) {
        const row = table[id];
        if (!row || !Number.isFinite(row.cgqz) || row.cgqz <= 0 ||
            !Number.isSafeInteger(row.yxmin_num) || row.yxmin_num <= 0 ||
            !Number.isSafeInteger(row.yxmax_num) || row.yxmax_num < row.yxmin_num) continue;

        const eligible = row.gdyx_id > 0
            ? heroes.filter(hero => hero.yxid === row.gdyx_id)
            : heroes.filter(hero => hero.yx_pj === row.yxpj);
        if (!eligible.length) continue;

        pool.push({ weight: row.cgqz, quality: eligible[0].yx_pj, minCount: row.yxmin_num,
            maxCount: row.yxmax_num, heroIds: eligible.map(hero => hero.yxid) });
    }
    return pool;
}

export function calculateBattleRewards(levelId: number, copy = false): BattleReward[] {
    const chapter = DLocal.GetCfgData("zongguanqia")?.[levelId];
    if (!chapter) return [];

    const rewards: BattleReward[] = [];
    if (copy) {
        rewards.push({ id: chapter.fb_cgjl1, count: chapter.god_num, rewardType: RewardType.currency });
        rewards.push({ id: chapter.fb_cgjl2, count: chapter.zs_num, rewardType: RewardType.currency });
    } else {
        rewards.push({ id: chapter.cg_type, count: chapter.cg_num, rewardType: RewardType.currency });
        if (!DLocal.getLevelReward(levelId)) {
            rewards.push({ id: chapter.st_type, count: chapter.st_num, rewardType: RewardType.currency });
        }
    }

    const pool = getBattleRewardPool(levelId, copy);
    const totalWeight = pool.reduce((sum, slot) => sum + slot.weight, 0);
    if (totalWeight === 0) return rewards;

    const drawCount = copy ? chapter.fb_cgjl3_num : chapter.sy_type2;
    for (let draw = 0; draw < drawCount; draw++) {
        const roll = Math.random() * totalWeight;
        let upperBound = 0;
        for (const slot of pool) {
            upperBound += slot.weight;
            if (roll >= upperBound) continue;

            const heroId = slot.heroIds[Utils.getRandomInt(0, slot.heroIds.length - 1)];
            const count = Utils.getRandomInt(slot.minCount, slot.maxCount);
            rewards.push({ id: heroId, count, rewardType: RewardType.Hero });
            break;
        }
    }
    return rewards;
}
