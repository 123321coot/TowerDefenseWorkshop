export type Theatre = { name: string; first: number; last: number; resource: string | null };

export const theatres: Theatre[] = [
    { name: "潮汐灯塔港", first: 1, last: 10, resource: "map/theatre/coast" },
    { name: "沉鲸珊瑚滩", first: 11, last: 20, resource: "map/theatre/frost" },
    { name: "绯樱夜渡", first: 21, last: 30, resource: "map/theatre/ember" },
    { name: "冰川沉船湾", first: 31, last: 40, resource: "map/theatre/ruins" },
    { name: "熔岩黑礁港", first: 41, last: 50, resource: "map/theatre/dusk" },
];

export function getBattleTheatre(levelId: number): Theatre {
    const stage = Math.trunc(levelId) % 1000;
    return theatres.find(theatre => stage >= theatre.first && stage <= theatre.last) || theatres[0];
}

type TheatreState = {
    sprite: cc.Sprite;
    base: cc.SpriteFrame;
    visible: cc.SpriteFrame | null;
    resource: string | null;
    requested: string | null;
};
const states = new WeakMap<cc.Node, TheatreState>();

export function setBattleTheatre(node: cc.Node, levelId: number, isCopy = false) {
    const sprite = cc.find("bg/bgmain1", node)?.getComponent(cc.Sprite);
    if (!sprite) return;
    let state = states.get(node);
    if (!state) {
        state = { sprite, base: sprite.spriteFrame, visible: null, resource: null, requested: null };
        states.set(node, state);
    }
    const resource = isCopy ? null : getBattleTheatre(levelId).resource;
    if (state.requested === resource) return;
    state.requested = resource;
    if (state.resource === resource) return;

    const apply = (frame: cc.SpriteFrame | null) => {
        const previous = state.visible;
        if (frame) frame.addRef();
        sprite.spriteFrame = frame || state.base;
        state.visible = frame;
        state.resource = frame ? resource : null;
        if (previous) previous.decRef();
    };
    const cached = resource && cc.resources.get<cc.SpriteFrame>(resource, cc.SpriteFrame);
    if (cached) {
        apply(cached);
        return;
    }
    if (state.visible) apply(null);
    if (!resource) return;
    cc.resources.load(resource, cc.SpriteFrame, (error, asset) => {
        if (!cc.isValid(sprite, true) || state.requested !== resource || state.resource === resource) return;
        if (error || !asset) {
            state.requested = null;
        } else {
            apply(asset as cc.SpriteFrame);
        }
    });
}

export function releaseBattleTheatre(node: cc.Node) {
    const state = states.get(node);
    if (!state) return;
    state.requested = null;
    if (cc.isValid(state.sprite, true)) state.sprite.spriteFrame = state.base;
    if (state.visible) state.visible.decRef();
    states.delete(node);
}
