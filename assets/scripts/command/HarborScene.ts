import { HarborView, HEIGHT, WIDTH } from "./HarborView";

const { ccclass } = cc._decorator;

function makeCanvas(width: number, height: number): HTMLCanvasElement {
    const platform = typeof wx === "undefined" ? null : wx as {
        createOffscreenCanvas?: (settings: { type: string; width: number; height: number }) => HTMLCanvasElement;
        createCanvas?: () => HTMLCanvasElement;
    };
    const canvas = platform?.createOffscreenCanvas?.({ type: "2d", width, height })
        || platform?.createCanvas?.() || document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
}

@ccclass
export default class HarborScene extends cc.Component {
    private screen: cc.Node;
    private view: HarborView;
    private texture: cc.Texture2D;
    private frame: cc.SpriteFrame;
    private surface: HTMLCanvasElement;
    private textureUpdate: Parameters<cc.Texture2D["update"]>[0];
    private elapsed = 0;

    start() {
        this.surface = makeCanvas(600, Math.round(HEIGHT * .8));
        this.view = new HarborView(this.surface.getContext("2d")!, makeCanvas, cc.sys.localStorage);
        this.view.frame(0);
        this.texture = new cc.Texture2D();
        this.texture.initWithElement(this.surface);
        if (!this.texture.loaded) this.texture.handleLoadedTexture();
        this.textureUpdate = { image: this.surface } as Parameters<cc.Texture2D["update"]>[0];
        this.frame = new cc.SpriteFrame(this.texture);
        this.screen = new cc.Node("Harbor Battlefield");
        this.node.addChild(this.screen);
        const sprite = this.screen.addComponent(cc.Sprite);
        sprite.sizeMode = cc.Sprite.SizeMode.CUSTOM;
        sprite.spriteFrame = this.frame;
        this.screen.setContentSize(WIDTH, HEIGHT);
        this.screen.on(cc.Node.EventType.TOUCH_END, this.tap, this);
        this.screen.on(cc.Node.EventType.MOUSE_MOVE, this.hover, this);
        this.screen.on(cc.Node.EventType.MOUSE_LEAVE, this.leave, this);
        cc.systemEvent.on(cc.SystemEvent.EventType.KEY_DOWN, this.key, this);
        cc.resources.load("command/hero", cc.Texture2D, (error, asset) => {
            if (!error && cc.isValid(this.node)) this.view.setArt((asset as cc.Texture2D).getHtmlElementObj());
        });
        cc.resources.load("command/terrain", cc.Texture2D, (error, asset) => {
            if (!error && cc.isValid(this.node)) this.view.setArt(undefined, (asset as cc.Texture2D).getHtmlElementObj());
        });
    }

    update(dt: number) {
        this.elapsed += dt * 1000;
        if (this.view?.frame(this.elapsed)) this.texture.update(this.textureUpdate);
    }

    private tap(event: cc.Event.EventTouch) {
        const point = this.screen.convertToNodeSpaceAR(event.getLocation());
        this.view.press(point.x + WIDTH / 2, HEIGHT / 2 - point.y);
    }

    private hover(event: cc.Event.EventMouse) {
        const point = this.screen.convertToNodeSpaceAR(event.getLocation());
        this.view.move(point.x + WIDTH / 2, HEIGHT / 2 - point.y);
    }

    private leave() { this.view.move(-1, -1); }

    private key(event: cc.Event.EventKeyboard) {
        const key = { 32: " ", 27: "Escape", 49: "1", 50: "2", 51: "3", 70: "f", 81: "q" }[event.keyCode];
        if (key) this.view.key(key);
    }

    onDestroy() {
        cc.systemEvent.off(cc.SystemEvent.EventType.KEY_DOWN, this.key, this);
        this.frame?.destroy();
        this.texture?.destroy();
    }
}
