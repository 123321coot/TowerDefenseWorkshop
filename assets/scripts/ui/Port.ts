import { bindPress, colors as c, plate, tintLabel } from "./CampaignPresentation";
import { captains, logbook } from "./Voyage";
import { captainRoom, picture, putArt } from "./VoyageView";
import { NoticeBoard } from "./Commissions";
import { art, skin, type, lettering, ink, cream, useFont, changeArt } from "./Wharf";
import { wakeBook, writeWake } from "./StarWake";
import { nightChart } from "./NightHarbor";
import UIManager from "../manage/UIManager";
import { UIPath } from "../common/UIPath";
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
        const frame = art(top, "inkCase", -250, 0, 214, 92, "Wallet");
        frame.setSiblingIndex(0);
        this.badge = picture(top, "Portrait", -306, 8, 97, "voyage/chief" + logbook().captain);
        this.captainName = lettering(top, "", -202, 16, 101, 28, cream);
        lettering(top, "舰长室", -202,-17,104,23,"#a4d9d5");
        const open = new cc.Node("OpenCaptain");
        top.addChild(open);
        open.setPosition(-252, 0);
        open.setContentSize(208, 98);
        bindPress(open, () => captainRoom(() => this.refresh()));
        ["Gold", "Diamonds"].forEach((key,i) => {
            const x = -56 + i * 157;
            const holder = art(top,"slateBlue",x,0,150,65,"Purse");
            holder.setSiblingIndex(1);
            const icon = top.getChildByName(key === "Gold" ? "imgIcon" : "imgDiamonds");
            icon.setPosition(x - 49, 0);
            skin(icon,"portIcon"+(13+i),43,43);
            icon.scale=1;
            const btn = top.getChildByName("btn" + key);
            btn.setPosition(x, 0);
            btn.setContentSize(148, 77);
            btn.getChildByName("Background").active=false;
            lettering(btn,"+",57,1,25,25,"#95d6c4");
            const value = texts[i];
            value.node.setPosition(x + 6, 1);
            value.fontSize = 27;
            const rim=value.node.getComponent(cc.LabelOutline);
            if(rim)rim.enabled=false;
            value.lineHeight = 35;
            value.overflow = cc.Label.Overflow.SHRINK;
            value.node.setContentSize(86, 42);
            value.horizontalAlign = center;
            value.verticalAlign = cc.Label.VerticalAlign.CENTER;
            tintLabel(value, i === 0 ? "#ffdb8e" : "#9ce9ff");
        });
        const nodes = bottom.getChildByName("node1");
        for (const child of nodes.children) if (child.getComponent(cc.Sprite)) child.active = false;
        const strip = plate(bottom,"Dock",0,65-safe.bottom/2,Math.max(750,cc.Canvas.instance.node.width),132+safe.bottom,"#112c3e",undefined,0);
        strip.setSiblingIndex(0);
        plate(strip,"DockEdge",0,strip.height/2-1,strip.width,3,"#759693",undefined,0);
        this.selected = art(nodes,"deepCove",0,69,132,125,"Selected");
        plate(this.selected,"Mark",0,59,88,5,"#efbc74",undefined,2);
        this.selected.setSiblingIndex(0);
        const names = ["商城","英雄","港口","副本","无尽"];
        icons.forEach((icon,i) => {
            const x = (i - 2) * 148;
            tabs[i].active = false;
            icon.setPosition(x, 81);
            skin(icon,"portIcon"+i,73,73);
            icon.scale = .78;
            const btn = nodes.getChildByName(["btnShop","btnHero","btnMain","btnCopy","btnEndless"][i]);
            btn.setPosition(x, 66);
            btn.setContentSize(142, 125);
            this.tags.push(lettering(bottom,names[i],x,26,114,25,cream));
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
            tintLabel(tag, index === i ? "#ffcf83" : "#c7ddde");
            this.icons[i].scale = i === index ? .91 : .76;
            this.icons[i].y = i === index ? 84 : 79;
        });
        this.refresh();
    }
}

export class PortHome {
    public fold: () => void;
    private officer:cc.Sprite;
    private lastPilot=-1;
    private dispatch:cc.Label;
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
        const book=wakeBook();
        const harbor = picture(bg, "Harbor", 0, 0, 750, book.daylight?"voyage/harbor":"voyage/whales").node;
        const layout = () => {
            const height = root.height || size.height;
            // The artwork is 2:3. Keep the subject above the controls even on 16:9 screens.
            const visible = height-625-safe.bottom;
            const w=Math.ceil(Math.max(root.width||size.width,(height-safe.bottom-448)/1.5));
            harbor.setContentSize(w,Math.ceil(w*1.5));
            harbor.y=Math.round(height/2-harbor.height/2+Math.max(0,harbor.height*.694-visible));
        };
        layout();
        root.on(cc.Node.EventType.SIZE_CHANGED, layout);
        ct.getChildByName("bgAction1").active = ct.getChildByName("bgAction2").active = false;
        const menu = functions.parent;
        menu.getComponent(cc.Widget).top = 202 + safe.top;
        menu.getChildByName("tgFunc").active = false;
        functions.getComponent(cc.Mask).enabled = false;
        functions.setPosition(330, 0);
        // Small streaks of reflected sunlight below the waterline.
        if(!logbook().light){
            for(let i=0;i<7;i++){
                const fleck=plate(harbor,"Ripple",(i%3-1)*87+(i%2?17:-47),-harbor.height*(.17+.022*i),9+i%4*4,2,"#fee6be",undefined,0);
                fleck.opacity=0;
                cc.tween(fleck).repeatForever(cc.tween().delay(.55+i*.28)
                    .to(.76,{opacity:96,scaleX:1.33},{easing:"sineInOut"})
                    .to(1.18,{opacity:0,scaleX:.46},{easing:"sineInOut"})).start();
            }
        }
        const ordered = ["btnSign","btnHangUp","btnBox","btnCardDrawing","btnTask","btnHandbook","btnSet"];
        ordered.forEach((key,i) => {
            const target = functions.getChildByName(key);
            const x=[-308,-308,-208,-70,70,208,308];
            target.setPosition(x[i],[0,-110,-230,-230,-230,-230,0][i]);
            target.setContentSize(106,106);
            const direct=i<2||i===6;
            const plaque = art(target,"slateBlue",0,1,94,99);
            plaque.setSiblingIndex(0);
            const icon = target.getChildByName("Background");
            icon.getComponent(cc.Widget).enabled = false;
            if(direct){
                skin(icon,"portIcon"+(i===6?7:5+i),51,51);
                icon.y=17;
                lettering(target,i===6?"设置":i===0?"签到":"挂机",0,-21,84,23,cream);
            }else icon.scale=.88;
        });
        const rack=art(functions,"inkCase",0,-229,584,144,"Services");
        rack.setSiblingIndex(0);
        const moreBtn=art(functions,"slateBlue",308,-110,94,99,"MorePort");
        art(moreBtn,"portIcon8",0,16,52,52);
        const moreText=lettering(moreBtn,"港务",0,-21,90,23,cream);
        const dayBtn=art(functions,"slateBlue",-308,-220,94,99,"DayNight");
        const clockIcon=art(dayBtn,book.daylight?"portIcon10":"portIcon9",0,17,51,51);
        const change=lettering(dayBtn,book.daylight?"夜景":"日景",0,-21,90,23,cream);
        bindPress(dayBtn,()=>{
            writeWake({daylight:!book.daylight});
            change.string=book.daylight?"夜景":"日景";
            changeArt(clockIcon,book.daylight?"portIcon10":"portIcon9");
            putArt(harbor.getComponent(cc.Sprite),book.daylight?"voyage/harbor":"voyage/whales");
        });
        const unfold=(show:boolean)=>{
            rack.active=show;
            moreText.string=show?"收起":"港务";
            ordered.slice(2,6).forEach(k=>functions.getChildByName(k).active=show);
            dayBtn.active=!show;
        };
        this.fold=()=>unfold(false);
        unfold(DLocal.isGuildChapter());
        bindPress(moreBtn,()=>unfold(!rack.active));
        ct.getChildByName("nodeTop").active = false;
        const mid = ct.getChildByName("nodeMiddle");
        mid.getChildByName("img1").active = false;
        const more = Object.keys(DLocal.GetCfgData("zhuxian-baoxiang")).some(key => DLocal.GetCfgData("zhuxian-baoxiang")[key].kq_tj >= 20000);
        mid.active = more;
        const deck = ct.getChildByName("nodebox");
        deck.getComponent(cc.Widget).bottom = 308 + safe.bottom;
        const dock=plate(deck,"SeaFade",0,-20,Math.max(size.width,750),399,"#102c40",undefined,0);
        dock.setSiblingIndex(0);
        const panel = art(deck,"astrolabe",0,25,714,362,"PortBoard");
        panel.setSiblingIndex(1);
        plate(panel,"Line",0,61,644,2,"#38596b",undefined,0);
        art(panel,"portIcon12",-284,116,72,72);
        deck.getChildByName("bgBox").active = false;
        deck.getChildByName("labConsumeTip").active = false;
        const scroll = deck.getChildByName("scrollBox");
        scroll.y = 32;
        this.portName = lettering(deck,title.string,-89,160,287,34,cream,"",left);
        this.stageName = lettering(deck,stage.string,-89,121,287,25,"#abd9d4","",left);
        const diff = deck.getChildByName("nodeDifficultySelect");
        diff.setPosition(214, 141);
        const switcher = diff.getChildByName("btnDifficulty");
        switcher.setPosition(0, 0);
        switcher.setContentSize(202, 72);
        switcher.getChildByName("Background").active = false;
        skin(switcher,"sea");
        this.grade = lettering(switcher,"普通",0,1,176,26,cream);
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
        art(enter,"portIcon11",-95,6,50,50);
        lettering(enter,"进入航线",27,5,220,36,ink);
        const fast = art(deck,"wake",-194,-94,281,99,"QuickSail");
        bindPress(fast,open);
        lettering(fast,"直接备战",0,5,238,31,cream);
        this.board = new NoticeBoard(deck, -181, 278);
        const night=art(deck,"inkCase",181,278,350,114,"WhaleChart");
        this.officer=picture(night,"Pilot",-108,5,110,"voyage/pilot"+book.pilot);
        lettering(night,"逐鲸夜航",47,21,214,31,"#ffdb93");
        this.dispatch=lettering(night,"",47,-19,214,23,"#b1deda");

        bindPress(night,()=>nightChart(opt=>UIManager.ShowForm(UIPath.UIBattle,10004,false,false,undefined,"standard",false,opt)));
    }
    update(title: string, stage: string, mode: number) {
        this.portName.string = title;
        this.stageName.string = stage;
        this.grade.string = ["普通", "精英", "困难"][mode - 1] + "难度";
        this.refresh();
    }
    refresh() {
        this.board.refresh();
        const data=wakeBook();
        if(this.lastPilot!==data.pilot){
            this.lastPilot=data.pilot;
            putArt(this.officer,"voyage/pilot"+data.pilot);
        }
        const subtitle=data.clears?"已通关  ·  涨潮开启":data.furthest?"最远第 "+data.furthest+" 波":"三大首领  ·  选炮手";
        if(this.dispatch.string!==subtitle)this.dispatch.string=subtitle;
    }
}
