// Pixel artwork has authored edges. Nine-slice sprites keep nails and bevels square.
import { bindPress, label, tintLabel } from "./CampaignPresentation";

export const ink = "#422d2a", brown = "#78412d", cream = "#fff3d9";
export const middle = cc.Label.HorizontalAlign.CENTER;
const requested = new WeakMap<cc.Node, string>();
let face: cc.Font = null;

export function useFont(root: cc.Node) {
    if (face && cc.isValid(face)) return;
    const match = root.getComponentsInChildren(cc.Label).find(item => item.font instanceof cc.TTFFont);
    if (match) face = match.font;
}

export function art(parent: cc.Node, key: string, x: number, y: number, w: number, h: number, name = key) {
    const n = new cc.Node(name);
    parent.addChild(n);
    n.setPosition(x,y);
    n.setContentSize(w,h);
    changeArt(n,key);
    return n;
}

export function changeArt(node: cc.Node, key: string) {
    if (requested.get(node) === key) return;
    requested.set(node,key);
    const sprite = node.getComponent(cc.Sprite) || node.addComponent(cc.Sprite);
    const url = "wharf/" + key;
    const apply = (frame: cc.SpriteFrame) => {
        if (!frame || !cc.isValid(sprite,true) || requested.get(node) !== key) return;
        sprite.sizeMode = cc.Sprite.SizeMode.CUSTOM;
        sprite.type = frame.insetTop ? cc.Sprite.Type.SLICED : cc.Sprite.Type.SIMPLE;
        sprite.trim = false;
        sprite.spriteFrame = frame;
    };
    const cached = cc.resources.get<cc.SpriteFrame>(url, cc.SpriteFrame);
    if (cached) apply(cached);
    else cc.resources.load(url, cc.SpriteFrame, (error, frame) => {
        if (error) cc.warn("Missing interface sprite", url);
        else apply(frame as cc.SpriteFrame);
    });
}

export function bare(node: cc.Node) {
    for (const render of [node.getComponent(cc.Graphics),node.getComponent(cc.Sprite)]) {
        if (render) render.enabled = false;
    }
    const inset = node.getChildByName("Inset");
    if (inset) inset.active = false;
}

export function skin(node: cc.Node, key: string, width = node.width, height = node.height) {
    let n = node.getChildByName("Skin");
    if (!n) {
        bare(node);
        n = art(node,key,0,0,width,height,"Skin");
        n.setSiblingIndex(0);
    } else {
        changeArt(n,key);
        n.setContentSize(width,height);
    }
    n.setPosition((.5-node.anchorX)*node.width,(.5-node.anchorY)*node.height);
    return n;
}

export function type(label: cc.Label, color: string, border = "", stroke = 1) {
    if (face && cc.isValid(face) && label.fontSize>=27) label.font = face;
    tintLabel(label,color);
    if (border) {
        const outline = label.node.getComponent(cc.LabelOutline) || label.node.addComponent(cc.LabelOutline);
        outline.color = cc.Color.fromHEX(new cc.Color(),border);
        outline.width = stroke;
    }
    return label;
}

export function lettering(parent: cc.Node, text: string, x: number, y: number, w: number, size: number,
    color = cream, border = "", align = middle) {
    const txt = label(parent,text,x,y,w,size,color,align,size>=33);
    return type(txt,color,border);
}

export function keycap(parent: cc.Node, name: string, text: string, x: number, y: number, w: number, h: number,
    action: () => void, key = "sea", size = 26) {
    const n = art(parent,key,x,y,w,h,name);
    const pale = key === "gold" || key === "chalk" || key === "ticket" || key === "dune";
    lettering(n,text,0,2,w-18,size,pale ? ink : cream,pale ? "" : "#392236");
    bindPress(n,action);
    return n;
}

export function sparkle(parent: cc.Node, x: number, y: number, size: number, delay: number) {
    const n = art(parent,"star",x,y,size,size);
    n.opacity = 0;
    cc.tween(n).repeatForever(cc.tween().delay(delay).to(.45,{opacity:237}).to(.65,{opacity:0}).delay(.68)).start();
    return n;
}
