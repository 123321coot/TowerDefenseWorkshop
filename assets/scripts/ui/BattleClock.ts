export type BattleRate = 1 | 2;

interface BattleTimer {
    owner: object;
    due: number;
    interval: number;
    callback: () => void;
}

export default class BattleClock {
    private speed: BattleRate = 1;
    private elapsedMs = 0;
    private nextTimerId = 1;
    private readonly timers = new Map<number, BattleTimer>();
    private readonly skeletonRates = new Map<sp.Skeleton, number>();

    public get rate(): BattleRate {
        return this.speed;
    }

    public get nowMs(): number {
        return this.elapsedMs;
    }

    public setRate(rate: BattleRate) {
        if (this.speed === rate) return;
        this.speed = rate;
        this.skeletonRates.forEach((base, skeleton) => {
            if (cc.isValid(skeleton, true)) skeleton.timeScale = base * rate;
            else this.skeletonRates.delete(skeleton);
        });
    }

    public after(owner: object, callback: () => void, milliseconds: number): number {
        return this.addTimer(owner, callback, milliseconds, 0);
    }

    public every(owner: object, callback: () => void, milliseconds: number): number {
        const interval = Math.max(1, milliseconds);
        return this.addTimer(owner, callback, interval, interval);
    }

    public cancel(id: number | null) {
        if (id !== null) this.timers.delete(id);
    }

    public cancelFor(owner: object) {
        this.timers.forEach((timer, id) => {
            if (timer.owner === owner) this.timers.delete(id);
        });
    }

    public advance(dt: number) {
        if (!Number.isFinite(dt) || dt <= 0) return;
        this.elapsedMs += dt * this.speed * 1000;
        const nextTimerId = this.nextTimerId;
        this.timers.forEach((timer, id) => {
            if (id >= nextTimerId || timer.due > this.elapsedMs) return;
            if (timer.interval) timer.due += timer.interval;
            else this.timers.delete(id);
            try {
                timer.callback();
            } catch (error) {
                cc.error("Battle timer failed", error);
            }
        });
    }

    public trackSkeleton(skeleton: sp.Skeleton | null) {
        if (!skeleton || this.skeletonRates.has(skeleton)) return;
        this.setSkeletonRate(skeleton, skeleton.timeScale);
    }

    public setSkeletonRate(skeleton: sp.Skeleton, base: number) {
        this.skeletonRates.set(skeleton, base);
        skeleton.timeScale = base * this.speed;
    }

    public untrackSkeleton(skeleton: sp.Skeleton | null) {
        if (!skeleton) return;
        const base = this.skeletonRates.get(skeleton);
        if (base === undefined) return;
        this.skeletonRates.delete(skeleton);
        if (cc.isValid(skeleton, true)) skeleton.timeScale = base;
    }

    public reset() {
        this.timers.clear();
        this.elapsedMs = 0;
        this.setRate(1);
        this.skeletonRates.clear();
    }

    private addTimer(owner: object, callback: () => void, delay: number, interval: number): number {
        const id = this.nextTimerId++;
        this.timers.set(id, {
            owner,
            due: this.elapsedMs + Math.max(0, delay),
            interval,
            callback,
        });
        return id;
    }
}
