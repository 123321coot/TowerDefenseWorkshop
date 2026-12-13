const monsterLooks: Readonly<Record<number, string>> = {
    10011: "crab",
    10021: "golem",
    10031: "spore",
    10111: "bat",
};

export function getMonsterPrefabPath(monsterId: number, levelId: number, waveNumber: number, preserveOriginal: boolean): string {
    const stage = Math.trunc(levelId) % 1000;
    const style = monsterLooks[monsterId];
    if (!preserveOriginal && stage >= 2 && stage <= 50 && style &&
        (stage + waveNumber + Math.floor(monsterId / 10)) % 3 === 0) {
        return "spine/monster-looks/" + style;
    }
    return "spine/monster/" + monsterId;
}
