import { art, skin, lettering, ink, cream } from "./Wharf";
import { BattleRate } from "./BattleClock";

export interface RecruitmentOfferView {
    name: string;
    quality: number;
    action: string;
    state: "merge" | "deploy" | "blocked";
    pinned: boolean;
    canPin: boolean;
}

interface Commands {
    node: cc.Node;
    plate: cc.Graphics;
    cost: cc.Label;
    title: cc.Label;
    key: string;
}

interface RecruitTile {
    plate: cc.Graphics;
    badge: cc.Graphics;
    name: cc.Label;
    action: cc.Label;
    portrait: cc.Node;
    portraitFrame: cc.Node;
    body: cc.Node;
    pin: cc.Node;
    pinPlate: cc.Graphics;
    pinText: cc.Label;
    key: string;
}

const COAL = "#0b1424";
const STEEL = "#101e32";
const NAVY = "#1c3048";
const SLATE = "#2f4a61";
const IVORY = "#fff4d9";
const BRASS = "#ffd388";
const TEAL = "#a1e3da";
const GREY = "#c4d6dd";
const RARITY = ["#93adb9", "#79be9f", "#7eabd9", "#b797dd", "#ffd388", "#f39375"];
const SLOT_X = [-228, 0, 228];
const DECK_WIDTH = 692;
const HEADER_Y = 35;
const HEADER_HEIGHT = 104;
const WAVE_METER_WIDTH = 116;
const WECHAT_MENU_GAP = 8;
const SLOT_WIDTH = 214;
const SLOT_HEIGHT = 109;
const TONE = { merge: BRASS, deploy: TEAL, blocked: "#d3a1a1" };

const tint = (hex: string, alpha = 255) => {
    const c = cc.Color.fromHEX(new cc.Color(), hex);
    c.a = alpha;
    return c;
};

function makeNode(parent: cc.Node, name: string, x: number, y: number): cc.Node {
    const node = new cc.Node(name);
    node.setPosition(x, y);
    parent.addChild(node);
    return node;
}

function platePath(g: cc.Graphics, width: number, height: number, cut: number, inset = 0) {
    const x = width / 2 - inset;
    const y = height / 2 - inset;
    const k = Math.max(0, cut - inset);
    g.moveTo(-x + k, y);
    g.lineTo(x - k, y);
    g.lineTo(x, y - k);
    g.lineTo(x, -y + k);
    g.lineTo(x - k, -y);
    g.lineTo(-x + k, -y);
    g.lineTo(-x, -y + k);
    g.lineTo(-x, y - k);
    g.close();
}

function paintPlate(g: cc.Graphics, width: number, height: number, cut: number,
    fill: string, edge: string, alpha = 255) {
    g.clear();
    g.fillColor = tint(fill, alpha);
    platePath(g, width, height, cut);
    g.fill();
    g.lineWidth = 1.5;
    g.strokeColor = tint(edge);
    platePath(g, width, height, cut);
    g.stroke();
    if (height >= 60) {
        g.lineWidth = 1;
        g.strokeColor = tint(edge, 88);
        platePath(g, width, height, cut, 5);
        g.stroke();
    }
}

function markCoin(g: cc.Graphics, size: number) {
    g.fillColor = tint("#7b503a");
    g.circle(0, -1, size);
    g.fill();
    g.lineWidth = 2;
    g.strokeColor = tint(BRASS);
    g.circle(0, 0, size);
    g.stroke();
    g.fillColor = tint(BRASS);
    g.moveTo(0, size * .56);
    g.lineTo(size * .43, 0);
    g.lineTo(0, -size * .56);
    g.lineTo(-size * .43, 0);
    g.close();
    g.fill();
}

export default class BattlePresentation {
    private header: cc.Node;
    private deck: cc.Node;
    private status: cc.Node;
    private title: cc.Label;
    private hull: cc.Node;
    private shield: cc.Node;
    private boss: cc.Node;
    private pause: cc.Node;
    private cardRack: cc.Node;
    private waiting: cc.Node;
    private wave: cc.Label;
    private waveMeter: cc.Graphics;
    private speedPlate: cc.Graphics;
    private speedLabel: cc.Label;
    private speed: BattleRate = 1;
    private money: cc.Label;
    private funds: cc.Node;
    private feedbackText: cc.Label;
    private commands: Commands[];
    private tiles: RecruitTile[];
    private font: cc.Font;
    private waveKey = "";
    private readonly usesWeChatHud = cc.sys.platform === cc.sys.WECHAT_GAME && typeof wx !== "undefined";

    constructor(private root: cc.Node, private onPin: (index: number) => void, private onSpeed?: (rate: BattleRate) => void, reroll?: () => void) {
        const ct = root.getChildByName("ct");
        const upper = ct.getChildByName("nodeUp");
        const lower = ct.getChildByName("nodeDown");
        this.cardRack = lower.getChildByName("nodeHeroCard");
        this.title = upper.getChildByName("labLevelName").getComponent(cc.Label);
        this.hull = upper.getChildByName("nodePlayer");
        this.shield = upper.getChildByName("nodeShield");
        this.boss = upper.getChildByName("nodeBoss");
        upper.getChildByName("labTitle").active = false;
        upper.getChildByName("bgWave").active = false;
        lower.getChildByName("nodeMoney").active = false;
        this.pause = upper.getChildByName("btnSuspend");
        const pauseIcon=this.pause.getChildByName("Background");
        if(pauseIcon){
            skin(pauseIcon,"gold",63,65);
            const bars=new cc.Node("PauseMark");
            pauseIcon.addChild(bars);
            const graph=bars.addComponent(cc.Graphics);
            graph.fillColor=tint("#653d2a");
            graph.rect(-13,-12,9,29);graph.rect(4,-12,9,29);graph.fill();
        }
        this.font = this.title.font;

        this.header = makeNode(upper, "BattleHeader", 0, HEADER_Y);
        this.header.setSiblingIndex(upper.getChildByName("nodeFetter").getSiblingIndex() + 1);
        skin(this.header,"astrolabe",DECK_WIDTH+18,HEADER_HEIGHT+16);
        const divider = makeNode(this.header, "WaveDivider", 60, 0).addComponent(cc.Graphics);
        divider.fillColor = tint("#48687a", 215);
        divider.rect(0, -26, 1, 53);
        divider.fill();
        this.wave = this.label(this.header, "WaveCount", "", 125, 17, 118, 24, IVORY);
        this.waveMeter = makeNode(this.header, "WaveMeter", 125, -18).addComponent(cc.Graphics);
        const speedButton = makeNode(this.header, "BattleSpeed", 226, 0);
        speedButton.setContentSize(80, 72);
        this.speedPlate = speedButton.addComponent(cc.Graphics);
        this.speedLabel = this.label(speedButton, "SpeedMultiplier", "", 0, 0, 66, 28, IVORY);
        speedButton.on(cc.Node.EventType.TOUCH_END, () => {
            if (this.onSpeed) this.onSpeed(this.speed === 1 ? 2 : 1);
        });
        this.setSpeed(1, false);

        this.deck = makeNode(lower, "RecruitmentDeck", 0, 180);
        this.deck.setSiblingIndex(0);
        skin(this.deck,"deepCove",DECK_WIDTH+27,284);
        this.waiting = art(this.deck,"pearl",0,25,645,101,"ReserveNote");
        art(this.waiting,"relic4",-212,4,73,73);
        lettering(this.waiting,"点此刷新  ·  补充候选英雄",27,1,439,27,cream,ink);
        if(reroll) this.waiting.on(cc.Node.EventType.TOUCH_END,reroll);
        this.label(this.deck,"ReserveTitle","候补英雄",-305,108,148,24,IVORY,true);
        this.funds = makeNode(this.deck, "BattleFunds", 249, 106);
        this.funds.setContentSize(190, 40);
        const coin = makeNode(this.funds, "SilverMark", -78, 0).addComponent(cc.Graphics);
        markCoin(coin, 11);
        this.label(this.funds, "FundLabel", "银币", -62, 1, 56, 22, GREY, true);
        this.money = this.label(this.funds, "Funds", "", 26, 1, 126, 26, BRASS);

        this.commands = [
            this.makeCommand(lower.getChildByName("btnUnLock"), "升级战舰"),
            this.makeCommand(lower.getChildByName("btnRefresh"), "刷新招募"),
        ];
        this.tiles = SLOT_X.map((x, index) => this.makeTile(x, index));

        this.status = makeNode(lower, "BattleFeedback", 0, 346);
        skin(this.status,"inkCase",596,57);
        this.feedbackText = this.label(this.status, "FeedbackText", "", 0, 0, 552, 24, IVORY);
        this.clearFeedback();
        this.layout();
        this.setWave(0, 0);
        root.on(cc.Node.EventType.SIZE_CHANGED, this.layout, this);
        if (this.usesWeChatHud) cc.view.on("canvas-resize", this.layout, this);
    }

    public getRecruitmentTarget(index: number): cc.Node | null {
        return this.tiles[index]?.plate.node || null;
    }

    public enemyEntryY(parent: cc.Node, boss: boolean): number {
        const bottom = this.header.convertToWorldSpaceAR(cc.v2(0, -HEADER_HEIGHT / 2));
        const y = parent.convertToNodeSpaceAR(bottom).y - (boss ? 178 : 110);
        return Math.min(0, Math.max(-320, y));
    }

    public getFundsTarget(): cc.Node {
        return this.funds;
    }

    public clearFeedback() {
        cc.Tween.stopAllByTarget(this.status);
        this.status.active = false;
    }

    public dispose() {
        this.root.off(cc.Node.EventType.SIZE_CHANGED, this.layout, this);
        if (this.usesWeChatHud) cc.view.off("canvas-resize", this.layout, this);
    }

    public setOffers(offers: (RecruitmentOfferView | null)[]) {
        const empty = !offers.some(Boolean);
        this.waiting.active = empty;
        this.tiles.forEach((tile, index) => {
            tile.plate.node.active = !empty;
            const offer = offers[index] || null;
            const key = offer ? [offer.name, offer.action, offer.quality, offer.state, offer.pinned, offer.canPin].join("¬") : "empty";
            if (tile.key === key) return;
            const priorOffer = tile.key !== "" && tile.key !== "empty";
            tile.key = key;
            tile.name.string = offer ? offer.name : "候补空位";
            tile.action.string = offer ? offer.action : "刷新补充";
            if (!offer) tile.action.node.color = tint(GREY);
            tile.body.active = !!offer;
            if (offer) tile.action.node.color = tint(TONE[offer.state]);
            tile.pin.active = !!(offer && (offer.canPin || offer.pinned));
            tile.pinText.string = offer && offer.pinned ? "已保留" : "保留";
            tile.pinText.node.color = tint(offer && offer.pinned ? COAL : GREY);
            if (tile.pin.active) {
                paintPlate(tile.pinPlate, 81, 28, 4, offer.pinned ? BRASS : NAVY, offer.pinned ? IVORY : "#5f7f92");
            }
            const rarity = offer ? RARITY[Math.max(0, Math.min(RARITY.length - 1, Math.floor(Number(offer.quality) || 0)))] : "#415b71";
            const edge = offer && offer.pinned ? BRASS : rarity;
            skin(tile.plate.node,!offer ? "stone" : offer.pinned ? "brass" : offer.state === "merge" ? "jade":"sea", SLOT_WIDTH+3,SLOT_HEIGHT+4);
            tile.badge.clear();
            if (!offer) {
                tile.badge.fillColor = tint(SLATE);
                tile.badge.moveTo(0, 16); tile.badge.lineTo(13, 0); tile.badge.lineTo(0, -16);
                tile.badge.lineTo(-13, 0); tile.badge.close(); tile.badge.fill();
                return;
            }
            tile.badge.fillColor = tint(COAL, 208);
            tile.badge.rect(-33, -33, 66, 66);
            tile.badge.fill();
            tile.badge.strokeColor = tint(edge, 205);
            tile.badge.lineWidth = 1;
            tile.badge.rect(-33, -33, 66, 66);
            tile.badge.stroke();
            if (offer && !priorOffer) {
                const plateNode = tile.plate.node;
                cc.Tween.stopAllByTarget(plateNode);
                plateNode.opacity = 200;
                cc.tween(plateNode).to(.14, { opacity: 255 }).start();
            }
        });
    }

    public setEconomy(funds: number, refreshCost: number, shipCost: number, canRefresh: boolean, canUpgrade: boolean) {
        const money = String(funds);
        if (this.money.string !== money) this.money.string = money;
        this.updateCommand(this.commands[0], shipCost, canUpgrade, false);
        this.updateCommand(this.commands[1], refreshCost, canRefresh, true);
    }

    public setWave(current: number, total: number) {
        const limit = Math.max(0, total || 0);
        const elapsed = limit ? Math.min(Math.max(0, current || 0), limit) : current;
        const text = limit ? `波次 ${elapsed}/${limit}` : `第 ${elapsed} 波`;
        if (this.waveKey === text) return;
        this.waveKey = text;
        this.wave.string = text;
        const g = this.waveMeter;
        g.clear();
        g.fillColor = tint(COAL);
        g.roundRect(-WAVE_METER_WIDTH / 2, -4, WAVE_METER_WIDTH, 8, 3);
        g.fill();
        // Endless voyages measure a five-wave route to the next boss.
        if (elapsed) {
            g.fillColor = tint(TEAL);
            g.roundRect(-WAVE_METER_WIDTH / 2, -4, WAVE_METER_WIDTH * (limit ? elapsed / limit : ((elapsed - 1) % 5 + 1) / 5), 8, 3);
            g.fill();
        }
    }

    public setSpeed(rate: BattleRate, available = true) {
        this.speed = rate;
        this.speedPlate.node.active = available && !!this.onSpeed;
        if (!this.speedPlate.node.active) return;
        this.speedLabel.string = rate + "×";
        this.speedLabel.node.color = tint(rate === 2 ? COAL : IVORY);
        skin(this.speedPlate.node,rate===2?"gold":"sea",75,65);
    }

    public feedback(message: string, kind: "positive" | "warning" = "positive") {
        if (!message) return;
        const node = this.status;
        cc.Tween.stopAllByTarget(node);
        this.feedbackText.string = message;
        this.feedbackText.node.color = tint(kind === "warning" ? "#ffd2be" : IVORY);
        node.active = true;
        node.opacity = 255;
        node.y = 327;
        cc.tween(node).to(.11, { y: 342 }).delay(1.25).to(.23, { opacity: 0 }).call(() => {
            node.active = false;
        }).start();
    }

    private label(parent: cc.Node, name: string, content: string, x: number, y: number,
        width: number, fontSize: number, color: string, left = false): cc.Label {
        const node = makeNode(parent, name, x, y);
        node.anchorX = left ? 0 : .5;
        node.setContentSize(width, fontSize + 9);
        node.color = tint(color);
        const label = node.addComponent(cc.Label);
        label.fontSize = fontSize;
        label.lineHeight = fontSize + 7;
        label.enableWrapText = false;
        label.overflow = cc.Label.Overflow.SHRINK;
        label.horizontalAlign = left ? cc.Label.HorizontalAlign.LEFT : cc.Label.HorizontalAlign.CENTER;
        label.verticalAlign = cc.Label.VerticalAlign.CENTER;
        if (this.font && fontSize>=27) label.font = this.font;
        label.string = content;
        return label;
    }

    private makeCommand(node: cc.Node, text: string): Commands {
        node.getChildByName("Background").active = false;
        const graphic = makeNode(node, "ConsoleButton", 0, 0);
        const plate = graphic.addComponent(cc.Graphics);
        const title = this.label(graphic, "Action", text, -114, 2, 160, 27, IVORY, true);
        const cost = this.label(graphic, "Cost", "", 92, 2, 91, 25, BRASS);
        return { node, plate, cost, title, key: "" };
    }

    private updateCommand(command: Commands, amount: number, enabled: boolean, primary: boolean) {
        const value = amount >= 0 ? String(amount) : "满级";
        const key = [value, enabled, primary].join("/");
        if (key === command.key) return;
        command.key = key;
        command.cost.string = value;
        command.title.node.color = tint(enabled && primary ? COAL : enabled ? IVORY : GREY);
        command.cost.node.color = tint(enabled && primary ? "#503828" : enabled ? BRASS : GREY);
        skin(command.plate.node,!enabled?"stone":primary?"gold":"jade",318,71);
    }

    private makeTile(x: number, index: number): RecruitTile {
        const suffix = index + 1;
        const portrait = this.cardRack.getChildByName("btnHeroCard" + suffix);
        const portraitFrame = this.cardRack.getChildByName("bgHeroCard" + suffix);
        const tile = makeNode(this.cardRack, "RecruitOffer" + suffix, x, 0);
        tile.setContentSize(SLOT_WIDTH, SLOT_HEIGHT);
        tile.setSiblingIndex(0);
        const plate = tile.addComponent(cc.Graphics);
        const badge = makeNode(tile, "PortraitPlate", -63, 0).addComponent(cc.Graphics);
        const name = this.label(tile, "HeroName", "", -20, 27, 121, 24, IVORY, true);
        const action = this.label(tile, "HeroAction", "", -20, -2, 121, 21, TEAL, true);
        const body = makeNode(tile, "RecruitTouch", 0, 0);
        body.setContentSize(SLOT_WIDTH, SLOT_HEIGHT);
        const button = portrait.getComponent(cc.Button);
        body.on(cc.Node.EventType.TOUCH_END, () => {
            if (!button.enabled || !button.interactable || !portrait.activeInHierarchy) return;
            cc.Component.EventHandler.emitEvents(button.clickEvents, { currentTarget: portrait });
        });
        const pin = makeNode(tile, "KeepOffer", 55, -34);
        pin.setContentSize(93, 36);
        const pinPlate = pin.addComponent(cc.Graphics);
        const pinText = this.label(pin, "KeepOfferLabel", "", 0, 0, 75, 20, GREY);
        pin.on(cc.Node.EventType.TOUCH_END, (event: cc.Event.EventTouch) => {
            event.stopPropagation();
            this.onPin(index);
        });
        return { plate, badge, name, action, portrait, portraitFrame, body, pin, pinPlate, pinText, key: "" };
    }

    private wechatHeaderOffset(scale: number): number {
        if (!this.usesWeChatHud) return 0;

        const { height } = cc.view.getFrameSize();
        const pixelRatio = cc.view.getDevicePixelRatio();
        const viewScale = cc.view.getScaleY();
        if (![height, pixelRatio, viewScale].every(value => Number.isFinite(value) && value > 0)) return 0;

        const upper = this.header.parent;
        upper.getComponent(cc.Widget)?.updateAlignment();
        // WeChat coordinates start at the top of the window. Cocos screen coordinates start at the bottom.
        const canvasY = (height - this.wechatTopInset(height)) * pixelRatio;
        const screenY = (canvasY - cc.view.getViewportRect().y) / viewScale;
        const screenPoint = cc.v2(cc.view.getVisibleSize().width / 2, screenY);
        const camera = cc.Camera.findCamera(upper);
        const worldPoint = camera ? camera.getScreenToWorldPoint(screenPoint, cc.v2()) : screenPoint;
        const safeTop = upper.convertToNodeSpaceAR(worldPoint).y;
        const plateTop = HEADER_Y + HEADER_HEIGHT / 2 * scale;
        return Number.isFinite(safeTop) ? Math.max(0, plateTop - safeTop) : 0;
    }

    private wechatTopInset(height: number): number {
        try {
            const menu = wx.getMenuButtonBoundingClientRect?.();
            if (menu && Number.isFinite(menu.top) && Number.isFinite(menu.bottom) &&
                menu.top >= 0 && menu.bottom > menu.top && menu.bottom < height / 2) {
                return menu.bottom + WECHAT_MENU_GAP;
            }
        } catch {
            // Some older or desktop WeChat runtimes do not expose the capsule rectangle.
        }
        try {
            const info = wx.getWindowInfo?.() || wx.getSystemInfoSync?.();
            if (Number.isFinite(info?.statusBarHeight) && info.statusBarHeight >= 0) {
                return Math.min(height / 4, info.statusBarHeight + 40);
            }
        } catch {
            // A modest fallback also covers versions without window metrics.
        }
        return Math.min(height / 4, 60);
    }

    private layout = () => {
        const upperWidth = this.root.width || 750;
        const s = Math.max(.45, Math.min(1, (upperWidth - 26) / DECK_WIDTH));
        const headerOffset = this.wechatHeaderOffset(s);
        this.header.y = HEADER_Y - headerOffset;
        this.header.setScale(s);
        this.deck.setScale(s);
        this.status.setScale(s);
        this.title.node.setPosition(-128 * s, 53 - headerOffset);
        this.title.node.setContentSize(390, 42);
        this.title.node.setScale(s);
        this.title.fontSize = 32;
        this.title.lineHeight = 39;
        this.title.enableWrapText = false;
        this.title.overflow = cc.Label.Overflow.SHRINK;
        this.title.horizontalAlign = cc.Label.HorizontalAlign.LEFT;
        this.title.node.color = tint(IVORY);
        this.pause.setPosition(302 * s, 36 - headerOffset);
        this.pause.setScale(Math.max(.73, s));
        this.hull.setPosition(-274 * s, 11 - headerOffset);
        this.hull.setScale(.82 * s);
        this.shield.setPosition(49, -61 - headerOffset);
        this.boss.setPosition(-97, -88 - headerOffset);
        this.cardRack.setPosition(0, 210);
        this.cardRack.setScale(s);
        this.commands.forEach(({ node }, index) => {
            node.setPosition((index ? 169 : -169) * s, 98);
            node.setContentSize(316, 60);
            node.setScale(s);
        });
        this.tiles.forEach((tile, index) => {
            const x = SLOT_X[index] - 63;
            const portrait = tile.portrait.getComponent(cc.Sprite);
            portrait.sizeMode = cc.Sprite.SizeMode.CUSTOM;
            portrait.trim = false;
            tile.portraitFrame.getComponent(cc.Sprite).sizeMode = cc.Sprite.SizeMode.CUSTOM;
            tile.portrait.setPosition(x, 0);
            tile.portraitFrame.setPosition(x, 0);
            tile.portrait.setContentSize(62, 62);
            tile.portraitFrame.setContentSize(68, 68);
        });
    };
}
