import { bindPress, colors as c, plate, tintLabel } from "./CampaignPresentation";
import { captains, logbook } from "./Voyage";
import { captainRoom, picture, putArt } from "./VoyageView";
import { NoticeBoard } from "./Commissions";
import { art, skin, type, lettering, ink, cream, sparkle, useFont } from "./Wharf";
import DLocal from "../data/DLocal";

const center = cc.Label.HorizontalAlign.CENTER;
const left = cc.Label.HorizontalAlign.LEFT;

export function safeSpace() {
    let top = 0, bottom = 0;
    try {
        if (typeof wx !== "undefined" && cc.sys.platform === cc.sys.WECHAT_GAME) {
            const info = wx.getWindowInfo?.() || wx.getSystemInfoSync?.();
            const k = cc.Canvas.instance.node.height / info.windowHeight;
            top = Math.max(0, (info.safeArea?.top || info.statusBarHeight || 0) * k);
            bottom = Math.max(0, (info.windowHeight - (info.safeArea?.bottom || info.windowHeight)) * k);
            const capsule = wx.getMenuButtonBoundingClientRect?.();
            if (capsule && capsule.bottom > 0) top = Math.max(top, capsule.bottom * k - 83);
        }
    } catch { /* A browser preview has no system capsule. */ }
    return { top: Math.max(8, Math.min(150, top || 0)), bottom: Math.min(78, bottom || 0) };
}

export function interior(root: cc.Node, scrollName: string) {
    const bg = root.getChildByName("bg");
    const ct = root.getChildByName("ct");
    bg.getChildByName("bgmain").active = false;
    ct.getChildByName("bgAction1").active = ct.getChildByName("bgAction2").active = false;
    useFont(root);
    const safe = safeSpace();
    const scroll = ct.getChildByName(scrollName);
    const widget = scroll.getComponent(cc.Widget);
    const book = scrollName === "scrollHero", shop = scrollName === "scrollShop";
    const canvas = cc.Canvas.instance.node;
    art(bg,shop ? "market" : "timber",0,0,Math.max(750,canvas.width),canvas.height+4);
    const sheetHeight = canvas.height-262-safe.top-safe.bottom;
    if (shop) {
        art(ct,"awning",0,canvas.height/2-safe.top-94,Math.max(750,canvas.width),244).setSiblingIndex(0);
        const content = scroll.getComponent(cc.ScrollView).content;
        const first = content.getChildByName("nodeshop1");
        const frame = (n: cc.Node,key: string) => {
            const sprite = n.getComponent(cc.Sprite);
            if (sprite) sprite.enabled = false;
            const a = art(n,key,0,0,n.width,n.height);
            a.setSiblingIndex(0);
        };
        for (const section of content.children) {
            const header = section.getChildByName("bgTitle");
            if (header) frame(header,"plaque");
            for(const n of section.getComponentsInChildren(cc.Sprite)) {
                if (["imgJxGoods","btnGold","btnDiamond"].includes(n.node.name)) frame(n.node,"cabin");
            }
        }
        const one = first.getChildByName("nodebox1");
        frame(one.getChildByName("bgGoods"),"night");
        one.getChildByName("labExplain1").active = one.getChildByName("labExplain2").active = false;
        lettering(one,"十连招募",133,-262,300,30,cream,ink);
        const sign = one.getChildByName("labTitle");
        sign.x = 117;
        type(sign.getComponent(cc.Label),"#ffe6a5","#63263c",4);
        skin(one.getChildByName("btnTenDrawCard").getChildByName("Background"),"gold");
        for (let i = 2; i <= 3; i++) {
            const box = first.getChildByName("nodebox"+i);
            const bg = box.getChildByName("New Sprite");
            bg.width = 302;
            frame(bg,i===2?"jade":"brass");
            const heading = box.getChildByName("labTitle");
            heading.y = 67;
            type(heading.getComponent(cc.Label),cream,ink);
            skin(box.getChildByName(i===2?"btnAdDrawCard":"btnOneDrawCard").getChildByName("Background"),"gold");
        }
    } else {
        const paper = art(ct,book?"ledger":"chart",0,(safe.bottom-safe.top)/2,book?749:728,sheetHeight);
        paper.setSiblingIndex(0);
        if (book) {
            art(paper,"guild",14,sheetHeight/2-53,440,95);
            lettering(paper,"船 员 名 册",14,sheetHeight/2-46,324,36,cream,ink);
            scroll.x = 17;
        }
    }
    widget.top = (book?242:shop?202:159) + safe.top;
    widget.bottom = (shop?140:169) + safe.bottom;
    widget.updateAlignment();
}

// The original click nodes and tutorial anchors remain intact across tab changes.
export class PortTabs {
    private tags: cc.Label[] = [];
    private selected: cc.Node;
    private badge: cc.Sprite;
    private captainName: cc.Label;
    private current = -1;
    constructor(root: cc.Node, private icons: cc.Node[], tabs: cc.Node[], texts: cc.Label[]) {
        useFont(root);
        const ct = root.getChildByName("ct");
        const top = ct.getChildByName("nodeup");
        const bottom = ct.getChildByName("nodedown");
        const safe = safeSpace();
        top.getComponent(cc.Widget).top = 75 + safe.top;
        bottom.getComponent(cc.Widget).bottom = safe.bottom;
        for (const key of ["zybk_bg","bgIcon","nodeHero","bgDiamonds"]) top.getChildByName(key).active = false;
        const frame = art(top, "plaque", -245, 0, 218, 90, "Wallet");
        frame.setSiblingIndex(0);
        art(top,"iron",-303,1,114,114);
        this.badge = picture(top, "Portrait", -303, 5, 92, "voyage/chief" + logbook().captain);
        this.captainName = lettering(top, "", -194, 15, 93, 26, cream,ink);
        lettering(top, "舰长室", -194,-17,94,20,"#ffe091",ink);
        const open = new cc.Node("OpenCaptain");
        top.addChild(open);
        open.setPosition(-252, 0);
        open.setContentSize(208, 98);
        bindPress(open, () => captainRoom(() => this.refresh()));
        ["Gold", "Diamonds"].forEach((key,i) => {
            const x = -62 + i * 155;
            const holder = art(top,"slate",x,0,150,65,"Purse");
            holder.setSiblingIndex(1);
            const icon = top.getChildByName(key === "Gold" ? "imgIcon" : "imgDiamonds");
            icon.setPosition(x - 49, 0);
            icon.scale = .83;
            const btn = top.getChildByName("btn" + key);
            btn.setPosition(x, 0);
            btn.setContentSize(148, 77);
            btn.getChildByName("Background").setPosition(56, -15);
            const value = texts[i];
            value.node.setPosition(x + 9, 0);
            value.fontSize = 26;
            value.lineHeight = 35;
            value.overflow = cc.Label.Overflow.SHRINK;
            value.node.setContentSize(86, 42);
            value.horizontalAlign = center;
            value.verticalAlign = cc.Label.VerticalAlign.CENTER;
            tintLabel(value, i === 0 ? "#ffdb8e" : "#9ce9ff");
        });
        const nodes = bottom.getChildByName("node1");
        for (const child of nodes.children) if (child.getComponent(cc.Sprite)) child.active = false;
        const strip = art(bottom,"rail",0,65-safe.bottom/2,Math.max(750,cc.Canvas.instance.node.width),132+safe.bottom,"Dock");
        strip.setSiblingIndex(0);
        const shade = plate(strip,"Shadow",0,-13,strip.width,strip.height-26,"#2b192b",undefined,0);
        shade.opacity = 189;
        this.selected = art(nodes,"pendant",0,72,131,151,"Selected");
        this.selected.setSiblingIndex(0);
        const names = ["商城","英雄","港口","副本","无尽"];
        icons.forEach((icon,i) => {
            const x = (i - 2) * 148;
            tabs[i].active = false;
            icon.setPosition(x, 81);
            if (i===2 || i===4) skin(icon,i===2?"sail":"whirl",83,83);
            icon.scale = .78;
            const btn = nodes.getChildByName(["btnShop","btnHero","btnMain","btnCopy","btnEndless"][i]);
            btn.setPosition(x, 66);
            btn.setContentSize(142, 125);
            this.tags.push(lettering(bottom,names[i],x,29,114,24,cream,"#241225"));
        });
        this.refresh();
    }

    refresh() {
        const id = logbook().captain;
        if (this.current === id) return;
        this.current = id;
        putArt(this.badge, "voyage/chief" + id);
        this.captainName.string = captains[id].name;
    }

    show(index: number) {
        this.selected.x = (index - 2) * 148;
        this.tags.forEach((tag,i) => {
            tintLabel(tag, index === i ? "#ffe597" : "#edceab");
            this.icons[i].scale = i === index ? .94 : .76;
            this.icons[i].y = i === index ? 91 : 80;
        });
        this.refresh();
    }
}

export class PortHome {
    private portName: cc.Label;
    private stageName: cc.Label;
    private board: NoticeBoard;
    private grade: cc.Label;
    constructor(root: cc.Node, title: cc.Label, stage: cc.Label, functions: cc.Node, open: () => void) {
        useFont(root);
        const bg = root.getChildByName("bg");
        const ct = root.getChildByName("ct");
        const safe = safeSpace();
        const size = cc.Canvas.instance.node.getContentSize();
        bg.getChildByName("bgmain").active = false;
        plate(bg, "Sea", 0, 0, 1500, 2500, c.backdrop, undefined, 0);
        const harbor = picture(bg, "Harbor", 0, 0, 750, "voyage/harbor").node;
        const layout = () => {
            const height = root.height || size.height;
            harbor.setContentSize(Math.max(root.width || size.width, height * .525), Math.max(height, 1210));
            harbor.y = 0;
        };
        layout();
        root.on(cc.Node.EventType.SIZE_CHANGED, layout);
        ct.getChildByName("bgAction1").active = ct.getChildByName("bgAction2").active = false;
        const menu = functions.parent;
        menu.getComponent(cc.Widget).top = 202 + safe.top;
        menu.getChildByName("tgFunc").active = false;
        functions.getComponent(cc.Mask).enabled = false;
        functions.setPosition(330, 0);
        const gulls = art(harbor, "gulls", -77, 349, 95, 44);
        cc.tween(gulls).repeatForever(cc.tween().by(4,{x:127,y:23},{easing:"sineInOut"}).by(5,{x:-127,y:-23},{easing:"sineInOut"})).start();
        sparkle(harbor,124,-101,33,.6);
        sparkle(harbor,-87,-163,27,1.1);
        sparkle(harbor,209,-160,22,.22);
        const ordered = ["btnSign","btnHangUp","btnBox","btnCardDrawing","btnTask","btnHandbook","btnSet"];
        ordered.forEach((key,i) => {
            const target = functions.getChildByName(key);
            const column = i < 3 ? -1 : 1;
            target.setPosition(column * 308,-(i < 3 ? i : i - 3) * 110);
            target.setContentSize(106,106);
            const plaque = art(target,"cabin",0,1,100,105);
            plaque.setSiblingIndex(0);
            const icon = target.getChildByName("Background");
            icon.getComponent(cc.Widget).enabled = false;
            icon.scale = .88;
        });
        ct.getChildByName("nodeTop").active = false;
        const mid = ct.getChildByName("nodeMiddle");
        mid.getChildByName("img1").active = false;
        const more = Object.keys(DLocal.GetCfgData("zhuxian-baoxiang")).some(key => DLocal.GetCfgData("zhuxian-baoxiang")[key].kq_tj >= 20000);
        mid.active = more;
        const deck = ct.getChildByName("nodebox");
        deck.getComponent(cc.Widget).bottom = 308 + safe.bottom;
        const panel = art(deck, "plaque",0,25,713,362,"PortBoard");
        panel.setSiblingIndex(0);
        art(panel,"iron",0,7,674,129);
        art(panel,"flag",-116,130,462,110);
        art(panel,"relic1",-291,137,78,78);
        deck.getChildByName("bgBox").active = false;
        deck.getChildByName("labConsumeTip").active = false;
        const scroll = deck.getChildByName("scrollBox");
        scroll.y = 32;
        this.portName = lettering(deck,title.string,-101,161,278,37,cream,"#662132");
        this.stageName = lettering(deck,stage.string,-102,128,292,22,"#ffe196","#662132");
        const diff = deck.getChildByName("nodeDifficultySelect");
        diff.setPosition(212, 154);
        const switcher = diff.getChildByName("btnDifficulty");
        switcher.setPosition(0, 0);
        switcher.setContentSize(202, 72);
        switcher.getChildByName("Background").active = false;
        skin(switcher,"sea");
        this.grade = lettering(switcher,"普通",0,1,176,26,cream,ink);
        const chooser = diff.getChildByName("nodeDifficulty");
        chooser.setPosition(-220, 130);
        chooser.scale = .83;
        const underlay = art(chooser,"iron",200,0,412,144,"Tray");
        underlay.setSiblingIndex(0);
        diff.zIndex = 5;
        const enter = deck.getChildByName("btnEnterLevel");
        enter.getChildByName("Background").active = false;
        enter.setContentSize(368, 99);
        enter.setPosition(149, -94);
        skin(enter,"gold");
        art(enter,"relic0",-100,7,65,65);
        lettering(enter,"进入航线",27,5,220,36,ink);
        const fast = art(deck,"mint",-194,-94,281,99,"QuickSail");
        bindPress(fast,open);
        lettering(fast,"直接备战",0,5,238,30,cream,ink);
        this.board = new NoticeBoard(deck, -168, 275);
    }
    update(title: string, stage: string, mode: number) {
        this.portName.string = title;
        this.stageName.string = stage;
        this.grade.string = ["普通", "精英", "困难"][mode - 1] + "难度";
        this.refresh();
    }
    refresh() {
        this.board.refresh();
    }
}
