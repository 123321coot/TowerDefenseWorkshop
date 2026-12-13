import { RewardType } from "../common/GameEnum";
import DLocal from "../data/DLocal";
import Utils from "../utils/Utils";

type Hero = { yxid: number; yx_type: number; yx_pj: number; level: number; name: string };
type DrawRow = { ck_gl: number; yxpz: number; yxmin_num: number; yxmax_num: number };

export function getShopDrawPool() {
    const heroes = Object.values(DLocal.GetCfgData("tfyingxiong") || {}) as Hero[];
    const starterByType = new Map(heroes.filter(hero => hero.level === 1).map(hero => [hero.yx_type, hero]));
    const rows = Object.values(DLocal.GetCfgData("sd-chouka") || {}) as DrawRow[];
    return rows.filter(row => row.ck_gl > 0).map(row => ({
        quality: row.yxpz,
        weight: Math.round(row.ck_gl * 10),
        min: row.yxmin_num,
        max: row.yxmax_num,
        heroes: heroes.filter(hero => hero.yx_pj === row.yxpz && starterByType.has(hero.yx_type))
            .map(hero => starterByType.get(hero.yx_type)),
    })).filter(row => row.weight > 0 && row.heroes.length > 0);
}

export type ShopDrawPool = ReturnType<typeof getShopDrawPool>;

export function rollShopDraw(pool: ShopDrawPool, guaranteedOrange = false) {
    let row = pool.find(item => item.quality === 4);
    if (!guaranteedOrange) {
        const total = pool.reduce((sum, item) => sum + item.weight, 0);
        if (total <= 0) return null;
        let ticket = Utils.getRandomInt(0, total - 1);
        row = pool.find(item => {
            ticket -= item.weight;
            return ticket < 0;
        });
    }
    if (!row) return null;
    const hero = row.heroes[Utils.getRandomInt(0, row.heroes.length - 1)];
    return { id: hero.yxid, count: guaranteedOrange ? 1 : Utils.getRandomInt(row.min, row.max), rewardType: RewardType.Hero };
}
