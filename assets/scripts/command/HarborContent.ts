export type Point = { x: number; y: number };
export type UnitKind = "scout" | "guard" | "swarm" | "boss";
export type TowerKind = "bolt" | "arc" | "frost";
export type Protocol = "capacitor" | "workshop" | "bulkhead";
export type Group = { kind: UnitKind; count: number; gap: number; lane: number };
export type Mission = {
    name: string; subtitle: string; funds: number; hull: number;
    routes: Point[][]; sites: Point[]; waves: Group[][];
};

export const units = {
    scout: { name: "快艇", hp: 49, speed: 103, reward: 9, leak: 1, armor: 0, color: "#f1a875" },
    guard: { name: "铁甲舰", hp: 143, speed: 55, reward: 16, leak: 2, armor: .18, color: "#e6c27d" },
    swarm: { name: "无人艇", hp: 35, speed: 125, reward: 6, leak: 1, armor: 0, color: "#f98b80" },
    boss: { name: "雾潮旗舰", hp: 600, speed: 42, reward: 70, leak: 6, armor: .2, color: "#e19bd2" },
};

export const towers = {
    bolt: { name: "穿甲弩塔", detail: "远程点杀 · 破甲", cost: 65, radius: 177, damage: 31, interval: .71, color: "#ffc27e" },
    arc: { name: "电弧线圈", detail: "连锁三艘 · 克制集群", cost: 80, radius: 154, damage: 22, interval: .92, color: "#75e0d3" },
    frost: { name: "潮汐磁塔", detail: "压制移速 · 留在火力区", cost: 55, radius: 153, damage: 10, interval: .55, color: "#91baff" },
};
export const towerOrder: TowerKind[] = ["bolt", "arc", "frost"];
export const reinforcements: { id: Protocol; name: string; detail: string; color: string }[] = [
    { id: "capacitor", name: "储潮电容", detail: "潮汐脉冲伤害 52 → 78，减速多持续 1 秒。", color: "#84e4cd" },
    { id: "workshop", name: "精工模组", detail: "本局后续升级费用降低 25%。", color: "#ffc185" },
    { id: "bulkhead", name: "封闭舱门", detail: "给核心增加 4 点护盾，优先承受漏怪伤害。", color: "#93bdff" },
];

const points = (...coords: number[]): Point[] => {
    const result: Point[] = [];
    for (let i = 0; i < coords.length; i += 2) result.push({ x: coords[i], y: coords[i + 1] });
    return result;
};
const group = (kind: UnitKind, count: number, gap: number, lane = 0): Group => ({ kind, count, gap, lane });

export const missions: Mission[] = [
    {
        name: "外港哨站", subtitle: "单航道 · 先在拐角建立交叉火力", funds: 140, hull: 12,
        routes: [points(0,109, 180,109, 244,168, 244,325, 397,325, 397,182, 542,182, 542,390, 662,458)],
        sites: points(117,174, 174,258, 313,230, 316,385, 474,235, 464,373, 611,319, 608,486),
        waves: [
            [group("scout",7,.72)],
            [group("swarm",12,.28)],
            [group("guard",4,.88), group("scout",6,.42)],
            [group("swarm",9,.26), group("guard",5,.67)],
            [group("scout",8,.39), group("boss",1,1), group("guard",4,.65)],
        ],
    },
    {
        name: "双闸渡口", subtitle: "双入口 · 两股敌队在中央汇合", funds: 150, hull: 13,
        routes: [
            points(0,105, 145,105, 226,194, 226,285, 345,285, 464,386, 655,386),
            points(0,425, 126,425, 201,360, 201,285, 345,285, 464,386, 655,386),
        ],
        sites: points(110,169, 280,181, 141,331, 278,345, 418,285, 471,455, 560,313, 604,454),
        waves: [
            [group("scout",6,.55), group("scout",6,.55,1)],
            [group("swarm",13,.26,1), group("guard",3,.85)],
            [group("guard",5,.62), group("swarm",9,.29,1)],
            [group("swarm",12,.24), group("scout",9,.37,1), group("guard",3,.69)],
            [group("guard",6,.57,1), group("guard",6,.57)],
            [group("boss",1,1,1), group("swarm",14,.22), group("guard",5,.64,1)],
        ],
    },
    {
        name: "黑礁灯塔", subtitle: "长短航道 · 旗舰破盾后会释放护卫艇", funds: 168, hull: 14,
        routes: [
            points(0,92, 166,92, 252,175, 252,328, 392,328, 474,222, 550,222, 659,334),
            points(0,460, 149,460, 230,397, 373,397, 470,495, 557,495, 615,431, 659,334),
        ],
        sites: points(111,154, 173,274, 320,237, 467,153, 535,305, 139,386, 327,462, 471,385, 600,490),
        waves: [
            [group("scout",8,.54,1),group("swarm",8,.28)],
            [group("swarm",15,.23),group("guard",5,.68,1)],
            [group("guard",8,.57),group("scout",8,.39,1)],
            [group("swarm",16,.23,1),group("swarm",15,.23),group("guard",4,.66)],
            [group("boss",1,.9),group("guard",6,.59,1)],
            [group("guard",10,.51,1),group("scout",12,.32)],
            [group("boss",1,.9,1),group("boss",1,.9),group("swarm",15,.21,1),group("guard",6,.51)],
        ],
    },
];
