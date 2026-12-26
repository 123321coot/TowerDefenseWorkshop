import { bindPress, colors as c, label, modal, plate } from "./CampaignPresentation";
import { art, bare, skin, lettering, keycap, ink, brown, cream, changeArt } from "./Wharf";
import { beasts, captains, logbook, relics, saveLog } from "./Voyage";

const center = cc.Label.HorizontalAlign.CENTER;
const left = cc.Label.HorizontalAlign.LEFT;
const right = cc.Label.HorizontalAlign.RIGHT;
const images = new WeakMap<cc.Sprite, string>();

export function putArt(sprite: cc.Sprite, path: string, ready?: () => void, failed?: () => void) {
    images.set(sprite, path);
    sprite.sizeMode = cc.Sprite.SizeMode.CUSTOM;
    sprite.trim = false;
    const apply = (frame: cc.SpriteFrame) => {
        if (!frame || !cc.isValid(sprite, true) || images.get(sprite) !== path) return;
        sprite.spriteFrame = frame;
        if (ready) ready();
    };
    const hit = cc.resources.get<cc.SpriteFrame>(path, cc.SpriteFrame);
    if (hit) apply(hit);
    else {
        sprite.spriteFrame = null;
        cc.resources.load(path, cc.SpriteFrame, (err, frame) => {
            if(!err&&frame)apply(frame as cc.SpriteFrame);
            else if(failed&&cc.isValid(sprite,true)&&images.get(sprite)===path)failed();
        });
    }
}

export function picture(parent: cc.Node, name: string, x: number, y: number, size: number, path: string) {
    const node = new cc.Node(name);
    parent.addChild(node);
    node.setPosition(x, y);
    node.setContentSize(size, size);
    const sprite = node.addComponent(cc.Sprite);
    putArt(sprite, path);
    return sprite;
}

export function discard(node: cc.Node) {
    if (!cc.isValid(node, true)) return;
    node.removeFromParent();
    node.destroy();
}

export function captainRoom(changed?: () => void, showBeasts = false) {
    const canvas = cc.Canvas.instance.node;
    if (canvas.getChildByName("CaptainRoom")) return;
    const { shade, body } = modal("CaptainRoom", 688, 1088, canvas);
    const record = logbook();
    let index = record.captain;
    bare(body);
    const main = art(body,"paper",0,0,688,1088,"Captains");
    const journal = art(body,"ledger",0,0,688,1088,"Journal");
    const switchTab = (show: boolean) => {
        main.active = !show;
        journal.active = show;
    };
    const vista = art(main,"bay",0,315,629,392,"Veranda");
    const face = picture(vista,"Chief",-131,-25,337,"voyage/chief"+index);
    art(vista,"flag",166,70,282,111);
    const name = lettering(vista,"",157,79,204,44,cream,ink);
    const rank = lettering(vista,"",157,10,253,24,cream,ink);
    const passive = lettering(vista,"",164,-102,272,24,cream,ink);
    art(vista,"plaque",0,-200,641,38);
    art(main,"guild",-181,485,314,85);
    lettering(main,"舰长室",-181,492,186,32,cream,ink);
    const skill = lettering(main,"",-84,57,391,37,ink,"",left);
    const cooldown = lettering(main,"",184,60,193,24,brown,"",right);
    const effect = label(main,"",0,-16,569,26,ink,left);
    effect.enableWrapText = true;
    effect.lineHeight = 38;
    effect.node.height = 83;
    const cards = captains.map((item,i)=>{
        const card = art(main,"brass",(i-1.5)*148,-164,138,172,"Captain"+i);
        picture(card,"Portrait",0,21,120,"voyage/chief"+i);
        lettering(card,item.name,0,-54,117,24,cream,ink);
        bindPress(card,()=>{index=i;refresh();});
        return card;
    });
    const tip = label(main,"",0,-283,567,22,brown,center);
    const switchFX = keycap(main,"Light","",-150,-348,283,75,()=>{
        saveLog({light:!record.light});refresh();
    },"chalk",24);
    keycap(main,"Bestiary","海怪图鉴",150,-348,283,75,()=>switchTab(true),"sea",25);
    const confirm = keycap(main,"Assign","",0,-447,572,94,()=>{
        saveLog({captain:index});discard(shade);if(changed) changed();
    },"ruby",31).getComponentInChildren(cc.Label);
    function refresh() {
        const officer = captains[index];
        putArt(face,"voyage/chief"+index);
        name.string = officer.name;
        rank.string = officer.role + ((record.medals & (1 << index)) ? "  ·  已获胜" : "");
        passive.string = officer.trait;
        skill.string = officer.order;
        effect.string = officer.effect;
        cooldown.string = "冷却 " + officer.seconds + " 秒";
        tip.string = ["看准敌人聚到一起时下令。","船快被包围时，护盾能多撑一会。","等疾风鳐冲起来，正好用结界。","大招刚用过，正好回拨时间。"][index];
        switchFX.getComponentInChildren(cc.Label).string="精简特效   "+(record.light?"开":"关");
        cards.forEach((node,i)=>{
            changeArt(node,i===index ? "gold" : "brass");
            node.y=i===index?-151:-168;
            node.opacity=i===index?255:217;
        });
        confirm.string = index === record.captain ? "继续由" + officer.name + "领航" : "任命" + officer.name;
    }
    const seen=beasts.filter((_,i)=>record.catalog & (1<<i)).length;
    lettering(journal,"海怪图鉴",-79,456,330,42,ink,"",left);
    lettering(journal,"击败   "+seen+" / 6",-114,397,261,25,"#a03725","",left);
    label(journal,"点选敌人可以集火",139,398,258,22,brown,right);
    beasts.forEach((b,i)=>{
        const y=310-i*127;
        const visited=!!(record.catalog & (1<<i));
        plate(journal,"Ink",15,y+63,537,2,"#d5a45f",undefined,0);
        picture(journal,"Species"+i,-196,y,103,"voyage/beast"+i);
        lettering(journal,b.name,4,y+31,254,29,ink,"",left);
        label(journal,b.tip,75,y-5,397,23,"#903c2e");
        label(journal,b.counter,75,y-36,397,21,"#704432");
        const mark = lettering(journal,visited?"已击败":"未击败",227,y+32,107,21,visited?"#bf3523":"#996944");
        if(visited) mark.node.angle=7;
    });
    keycap(journal,"Back","查看舰长",20,-444,493,83,()=>switchTab(false),"mint",29);
    keycap(body,"Close","返回",245,469,124,64,()=>discard(shade),"slate",24);
    refresh();
    switchTab(showBeasts);
}

export function chooseRelic(parent: cc.Node, wave: number, choices: number[], next: string, apply: (id: number) => void) {
    const { shade, body } = modal("Salvage", 682, 824, parent);
    bare(body);
    art(body,"flag",0,319,589,140);
    lettering(body,"海 上 打 捞",0,334,402,48,cream,ink);
    lettering(body,"守住第 "+wave+" 波！挑一件带上船",0,229,635,28,"#ffe8a1",ink);
    let taken = false;
    choices.forEach((id,i)=>{
        const item=relics[id], x=(i-1)*226;
        const n = art(body,"ticket",x,-11,220,390,"Salvage"+i);
        n.angle=(1-i)*2;
        art(n,"relic"+id,0,95,121,121);
        lettering(n,item.name,0,11,187,31,ink);
        const effect=label(n,item.hint,0,-81,169,24,"#683638",center);
        effect.lineHeight=32;
        effect.enableWrapText=true;
        effect.node.height=135;
        const hue = [0,6,9].includes(id) ? "ruby" : [3,5,7,8,10].includes(id) ? "jade" : "sea";
        art(n,hue,0,-190,176,73);
        lettering(n,item.tag,0,-186,151,27,cream,ink);
        bindPress(n,()=>{
            if(taken) return;
            taken=true;discard(shade);apply(id);
        });
    });
    lettering(body,"下一波",0,-308,280,25,"#ffbf68",ink);
    lettering(body,next,0,-355,655,25,cream,ink);
    return shade;
}

export function showDebrief(parent: cc.Node, cleared: number, kills: number, orders: number, best: number, reason: string,
    retry: () => void, back: () => void) {
    const { shade, body } = modal("VoyageOver", 664, 770, parent);
    skin(body,"eclipse");
    lettering(body,"无尽远征",0,319,555,36,"#ffcca4",ink);
    lettering(body,"守住 " + cleared + " 波",0,182,560,59,cream,ink);
    lettering(body,reason || "舰体受损，船员已安全返港",0,104,573,24,cream,ink);
    const row = plate(body, "Report", 0, -12, 574, 128, c.raised, c.border);
    skin(row,"slate");
    [kills, orders, best].forEach((v,i) => {
        label(row, String(v), (i - 1) * 183, 20, 156, 35, c.brass, center, true);
        label(row, ["击败敌军","舰长指令","最高波次"][i], (i - 1) * 183, -29, 156, 20, c.muted, center);
    });
    label(body, "可在舰长室更换指挥，并查看海怪的弱点。", 0, -155, 575, 23, c.muted, center);
    let closed = false;
    const end = (fn: () => void) => { if (!closed) { closed = true; discard(shade); fn(); } };
    keycap(body,"LeaveVoyage","返回港口",-153,-267,263,84,()=>end(back),"night");
    keycap(body,"RetryVoyage","再战一次",137,-267,299,84,()=>end(retry),"gold");
    return shade;
}
