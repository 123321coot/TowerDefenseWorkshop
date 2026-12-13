import DLocal from "../data/DLocal";

export type Warship = {
    id: "patrol" | "breaker";
    title: string;
    hullMultiplier: number;
    attackIntervalMs: number;
    attackScale: number;
    unlockLevel: number;
    summary: string;
};

const selectedWarshipKey = "saveSelectedWarshipId";

export const defaultWarship: Warship = {
    id: "patrol",
    title: "巡防舰",
    hullMultiplier: 1,
    attackIntervalMs: 0,
    attackScale: 0,
    unlockLevel: 0,
    summary: "厚实舰体 · 专注防守",
};

export const warships: Warship[] = [
    defaultWarship,
    {
        id: "breaker",
        title: "破浪炮舰",
        hullMultiplier: 0.78,
        attackIntervalMs: 2250,
        attackScale: 0.85,
        unlockLevel: 10005,
        summary: "舰体 −22% · 自动炮击",
    },
];

export function isWarshipUnlocked(warship: Warship): boolean {
    return warship.unlockLevel === 0 || DLocal.getLevelReward(warship.unlockLevel) > 0;
}

export function getSelectedWarship(): Warship {
    const id = cc.sys.localStorage.getItem(selectedWarshipKey);
    const warship = warships.find(item => item.id === id);
    return warship && isWarshipUnlocked(warship) ? warship : defaultWarship;
}

export function selectWarship(warship: Warship): boolean {
    if (!isWarshipUnlocked(warship)) return false;
    cc.sys.localStorage.setItem(selectedWarshipKey, warship.id);
    return true;
}

export function getWarshipHull(baseHull: number, planMultiplier: number, warship: Warship): number {
    return Math.round(baseHull * planMultiplier * warship.hullMultiplier);
}
