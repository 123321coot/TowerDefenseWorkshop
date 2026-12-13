export interface RecruitmentHero {
    id: number;
    type: number;
}

export interface ReservedOffer {
    index: number;
    id: number;
}

export function recruitmentCost(base: number, reserved: boolean): number {
    return reserved ? base + Math.max(2, Math.ceil(base * .2)) : base;
}

// Keeps the reserved card in place and guarantees at least one different hero
// when the roster has a candidate outside the visible offers.
export function drawRecruitment(
    pool: RecruitmentHero[], slots: number, reserve: ReservedOffer | null,
    previous: (number | null)[], roll: (count: number) => number,
): (number | null)[] {
    const offers: (number | null)[] = Array(slots).fill(null);
    const reserved = reserve && reserve.index >= 0 && reserve.index < slots
        ? pool.find(hero => hero.id === reserve.id) : null;
    if (reserved) offers[reserve.index] = reserved.id;
    let available = pool.filter(hero => !reserved || hero.type !== reserved.type);
    const open = offers.map((offer, i) => offer === null ? i : -1).filter(i => i >= 0);
    const fresh = previous.length > 0 ? available.filter(hero => previous.indexOf(hero.id) < 0) : [];

    if (fresh.length > 0 && open.length > 0) {
        const hero = fresh[roll(fresh.length)];
        offers[open.splice(roll(open.length), 1)[0]] = hero.id;
        available = available.filter(candidate => candidate.type !== hero.type);
    }
    for (const index of open) {
        if (available.length === 0) break;
        const hero = available[roll(available.length)];
        offers[index] = hero.id;
        available = available.filter(candidate => candidate.type !== hero.type);
    }
    return offers;
}
