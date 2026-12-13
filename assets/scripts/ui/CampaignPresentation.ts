export const colors = {
    backdrop: "#0a1523", plate: "#101e32", raised: "#192b41", inset: "#111f32",
    ivory: "#f3e4c2", teal: "#74c9cf", brass: "#e7b66f", border: "#526b7e",
    muted: "#a3bdc5", ember: "#ef9c79", dark: "#192635", locked: "#253849",
};

export function paintPlate(node: cc.Node, fill: string, outline?: string, cut = 10) {
    const draw = node.getComponent(cc.Graphics) || node.addComponent(cc.Graphics);
    const x = node.width / 2;
    const y = node.height / 2;
    draw.clear();
    draw.fillColor = cc.Color.fromHEX(new cc.Color(), fill);
    const trace = () => {
        draw.moveTo(-x + cut, -y);
        draw.lineTo(x - cut, -y);
        draw.lineTo(x, -y + cut);
        draw.lineTo(x, y - cut);
        draw.lineTo(x - cut, y);
        draw.lineTo(-x + cut, y);
        draw.lineTo(-x, y - cut);
        draw.lineTo(-x, -y + cut);
        draw.close();
    };
    trace();
    draw.fill();
    if (outline) {
        draw.strokeColor = cc.Color.fromHEX(new cc.Color(), outline);
        draw.lineWidth = 2;
        trace();
        draw.stroke();
    }
}

export function plate(parent: cc.Node, name: string, x: number, y: number, w: number, h: number,
    fill: string, outline?: string, cut = 10) {
    const node = new cc.Node(name);
    node.setPosition(x, y);
    node.setContentSize(w, h);
    parent.addChild(node);
    paintPlate(node, fill, outline, cut);
    return node;
}

export function label(parent: cc.Node, text: string, x: number, y: number, width: number, size: number,
    tint: string, align = cc.Label.HorizontalAlign.LEFT, bold = false) {
    const node = new cc.Node();
    node.setPosition(x, y);
    node.setContentSize(width, size + 14);
    node.color = cc.Color.fromHEX(new cc.Color(), tint);
    parent.addChild(node);
    const output = node.addComponent(cc.Label);
    output.cacheMode = cc.Label.CacheMode.CHAR;
    output.fontSize = size;
    output.lineHeight = size + 5;
    output.overflow = cc.Label.Overflow.SHRINK;
    output.horizontalAlign = align;
    output.verticalAlign = cc.Label.VerticalAlign.CENTER;
    output.enableWrapText = false;
    (output as cc.Label & { enableBold: boolean }).enableBold = bold;
    node.setContentSize(width, size + 14);
    output.string = text;
    return output;
}

export function tintLabel(output: cc.Label, tint: string) {
    output.node.color = cc.Color.fromHEX(new cc.Color(), tint);
}

export function bindPress(node: cc.Node, action: () => void) {
    node.on(cc.Node.EventType.TOUCH_START, () => { node.scale = .985; });
    node.on(cc.Node.EventType.TOUCH_CANCEL, () => { node.scale = 1; });
    node.on(cc.Node.EventType.TOUCH_END, () => { node.scale = 1; action(); });
}

export function button(parent: cc.Node, name: string, text: string, x: number, y: number, w: number, h: number,
    action: () => void, kind: "normal" | "primary" = "normal") {
    const primary = kind === "primary";
    const node = plate(parent, name, x, y, w, h, primary ? colors.brass : colors.raised, colors.border, 8);
    label(node, text, 0, 0, w - 22, h < 48 ? 20 : h < 58 ? 23 : 26,
        primary ? colors.dark : colors.ivory, cc.Label.HorizontalAlign.CENTER, true);
    bindPress(node, action);
    return node;
}

export function modal(name: string, width: number, height: number, parent: cc.Node) {
    const canvas = cc.Canvas.instance.node;
    const shade = new cc.Node(name);
    shade.setContentSize(canvas.width + 30, canvas.height + 30);
    shade.zIndex = 9999;
    parent.addChild(shade);
    const draw = shade.addComponent(cc.Graphics);
    draw.fillColor = cc.color(8, 17, 27, 225);
    draw.rect(-shade.width / 2, -shade.height / 2, shade.width, shade.height);
    draw.fill();
    shade.addComponent(cc.BlockInputEvents);
    const body = plate(shade, "Body", 0, 0, width, height, colors.plate, colors.brass, 19);
    const layout = () => {
        if (!cc.isValid(shade, true) || !shade.parent) return;
        let top = 16, bottom = 16;
        if (typeof wx !== "undefined" && cc.sys.platform === cc.sys.WECHAT_GAME) {
            try {
                const info = wx.getWindowInfo?.() || wx.getSystemInfoSync?.();
                const h = Number(info?.windowHeight);
                if (h > 0) {
                    const menu = wx.getMenuButtonBoundingClientRect?.();
                    const inset = menu?.bottom || (info.statusBarHeight || 0) + 40;
                    const k = canvas.height / h;
                    top = Math.max(top, Math.min(h / 3, inset + 5) * k);
                    bottom = Math.max(bottom, Math.min(h / 5, h - (info.safeArea?.bottom || h) + 5) * k);
                }
            } catch { /* Keep the design margins when window metrics are unavailable. */ }
        }
        // UIBase animates the dialog from 30% scale. Only the stable scene layer contributes an inset.
        let layer = parent;
        while (layer && layer !== canvas && layer.parent !== canvas) layer = layer.parent;
        const centerY = top > 16 && layer && layer !== canvas ? -layer.y : 0;
        const scale = Math.min(1, (canvas.width - 28) / width, (canvas.height - top - bottom) / height);
        const room = (canvas.height - height * scale) / 2;
        body.scale = scale;
        body.setPosition(0, centerY + Math.min(room - top, Math.max(0, bottom - room)));
    };
    layout();
    const realign = () => cc.director.once(cc.Director.EVENT_BEFORE_DRAW, layout, shade);
    realign();
    canvas.on(cc.Node.EventType.SIZE_CHANGED, realign, shade);
    const detach = (child: cc.Node) => {
        if (child !== shade) return;
        canvas.off(cc.Node.EventType.SIZE_CHANGED, realign, shade);
        parent.off(cc.Node.EventType.CHILD_REMOVED, detach, shade);
    };
    parent.on(cc.Node.EventType.CHILD_REMOVED, detach, shade);
    plate(body, "Inset", 0, 0, width - 14, height - 14, colors.plate, colors.border, 14);
    return { shade, body };
}

export class CampaignArtwork {
    private sprite: cc.Sprite;
    private resource: string = null;
    private source: cc.SpriteFrame = null;
    private crop: cc.SpriteFrame = null;

    constructor(parent: cc.Node, private width: number, private height: number) {
        const node = new cc.Node("TerrainArtwork");
        parent.addChild(node);
        node.setContentSize(width, height);
        this.sprite = node.addComponent(cc.Sprite);
        this.sprite.sizeMode = cc.Sprite.SizeMode.CUSTOM;
    }

    show(resource: string) {
        if (this.resource === resource) return;
        this.clear();
        if (!resource) return;
        this.resource = resource;
        cc.resources.load(resource, cc.SpriteFrame, (error, source: cc.SpriteFrame) => {
            if (error || !source || !cc.isValid(this.sprite, true) || this.resource !== resource || this.crop) return;
            const area = source.getRect();
            const height = Math.min(area.height, Math.round(area.width * this.height / this.width));
            this.source = source.addRef() as cc.SpriteFrame;
            this.crop = new cc.SpriteFrame(source.getTexture(), cc.rect(area.x,
                area.y + Math.floor((area.height - height) * .42), area.width, height));
            this.sprite.spriteFrame = this.crop;
        });
    }

    clear() {
        this.resource = null;
        if (this.crop) {
            if (cc.isValid(this.sprite, true)) this.sprite.spriteFrame = null;
            this.crop.destroy();
            this.crop = null;
        }
        if (this.source) {
            this.source.decRef();
            this.source = null;
        }
    }
}
