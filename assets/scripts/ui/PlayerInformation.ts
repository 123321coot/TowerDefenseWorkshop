import { skin, keycap, ink, lettering, cream } from "./Wharf";
import { getBattleRewardPool } from "../data/BattleRewards";
import DLocal from "../data/DLocal";
import { bindPress, button, colors, label, modal, plate, tintLabel } from "./CampaignPresentation";
import { getPlayerNotices, PlayerNotice, PLAY_REMINDER_MINUTES } from "./PlayerSupport";
import { getShopDrawPool } from "./ShopDrawPool";

const modalName = "PlayerInformation";
const center = cc.Label.HorizontalAlign.CENTER;
const qualities = ["", "绿色", "蓝色", "紫色", "橙色"];

function percent(weight: number, total: number) {
    const rate = weight * 100 / total;
    const rounded = Number(rate.toFixed(3));
    return `${Math.abs(rate - rounded) > 0.000001 ? "约 " : ""}${rounded}%`;
}

function listHeroOdds(heroes: string[], weight: number, total: number) {
    const counts = new Map<string, number>();
    for (const name of heroes) counts.set(name, (counts.get(name) || 0) + 1);
    return Array.from(counts, ([name, count]) =>
        `${name} ${percent(weight * count, total * heroes.length)}`).join("　");
}

function shardCount(min: number, max: number) {
    return min === max ? `${min} 个碎片。` : `${min}–${max} 个碎片，区间内各数量等概率。`;
}

function getDrawNotice(): PlayerNotice {
    const pool = getShopDrawPool();
    const total = pool.reduce((sum, row) => sum + row.weight, 0);
    const orange = pool.find(row => row.quality === 4);
    const sections = [
        { heading: "商城召集", text: "单抽和免费召集使用普通奖池。每次十连召集含 1 次橙色保底和 9 次独立的普通抽取。保底发放 1 个橙色英雄碎片。" },
    ];

    for (const row of pool) {
        const tier = qualities[row.quality] || `品质 ${row.quality}`;
        const outcomes = listHeroOdds(row.heroes.map(hero => hero.name), row.weight, total);
        sections.push({ heading: `${tier}  ${percent(row.weight, total)}`,
            text: `${outcomes}\n每次获得 ${shardCount(row.min, row.max)}` });
    }

    if (orange) {
        sections.push({ heading: "十连保底奖池",
            text: listHeroOdds(orange.heroes.map(hero => hero.name), 1, 1) });
    }
    return { title: "概率公示", sections };
}

export function showBattleDropInformation(parent: cc.Node, levelId: number, copy = false) {
    const stage = DLocal.GetCfgData("zongguanqia")[levelId];
    const heroes = DLocal.GetCfgData("tfyingxiong");
    const pool = getBattleRewardPool(levelId, copy);
    const total = pool.reduce((sum, row) => sum + row.weight, 0);
    const draws = copy ? stage.fb_cgjl3_num : stage.sy_type2;
    const sections = [{ heading: copy ? "副本胜利" : stage.gqmc,
        text: pool.length ? `胜利后独立抽取 ${draws} 次。以下为单次抽取概率，金币和钻石按结算规则发放。`
            : "本关暂无随机英雄碎片奖励。" }];
    for (const row of pool) {
        const names = row.heroIds.map(id => heroes[id]?.name || String(id));
        sections.push({ heading: `${qualities[row.quality] || `品质 ${row.quality}`}  ${percent(row.weight, total)}`,
            text: `${listHeroOdds(names, row.weight, total)}\n每次获得 ${shardCount(row.minCount, row.maxCount)}` });
    }
    showNotices(parent, [{ title: "掉落概率", sections }], 0, "掉落概率");
}

function addParagraph(parent: cc.Node, text: string, top: number, width: number) {
    const node = new cc.Node("Paragraph");
    parent.addChild(node);
    const richText = node.addComponent(cc.RichText);
    richText.fontSize = 23;
    richText.lineHeight = 34;
    richText.maxWidth = width;
    richText.handleTouchEvent = false;
    const safeText = text.replace(/&/g, "＆").replace(/</g, "＜").replace(/>/g, "＞");
    richText.string = `<color=${colors.ivory}>${safeText}</color>`;
    node.setPosition(0, -top - node.height / 2);
    return node.height;
}

export function closePlayerInformation(parent: cc.Node) {
    const shade = parent.getChildByName(modalName);
    if (!shade) return;
    shade.removeFromParent(false);
    shade.destroy();
}

export function showPlayerInformation(parent: cc.Node, initial = 0) {
    showNotices(parent, [getDrawNotice(), ...getPlayerNotices()], initial, "游戏说明与客服");
}

function showNotices(parent: cc.Node, notices: PlayerNotice[], initial: number, title: string) {
    if (parent.getChildByName(modalName)) return;
    const { shade, body } = modal(modalName, 680, 1000, parent);
    skin(body,"cabin");
    lettering(body,title,-83,433,410,38,cream,ink,cc.Label.HorizontalAlign.LEFT);
    keycap(body,"Close","关闭",231,434,118,65,()=>closePlayerInformation(parent),"ruby",24);

    const hasTabs = notices.length > 1;
    const frame = plate(body, "NoticeFrame", 0, hasTabs ? -14 : 17, 624, hasTabs ? 635 : 697, colors.inset, colors.border, 0);
    skin(frame,"iron",626,frame.height+10);
    const view = new cc.Node("NoticeViewport");
    view.setContentSize(frame.width - 30, frame.height - 30);
    frame.addChild(view);
    view.addComponent(cc.Mask);
    const scroll = view.addComponent(cc.ScrollView);
    scroll.horizontal = false;
    scroll.vertical = true;

    const tabs = (hasTabs ? notices : []).map((notice, index) => {
        const tab = plate(body, `NoticeTab${index}`, -249 + 124.5 * index, 354, 116, 56, colors.raised, colors.border, 6);
        const caption = label(tab, notice.title, 0, 0, 108, 22, colors.ivory, center, true);
        bindPress(tab, () => showNotice(index));
        return { tab, caption };
    });

    const action = keycap(body, "NoticeAction", "打开", 0, -438, 350, 61, () => {
        const actionPage = selected;
        const current = notices[actionPage].action;
        if (current) current.run(message => {
            if (cc.isValid(shade, true) && selected === actionPage) status.string = message;
        });
    },"gold");
    const status = label(body, "", 0, -371, 587, 21, colors.teal, center);
    status.node.height = 62;
    status.overflow = cc.Label.Overflow.CLAMP;
    status.enableWrapText = true;
    let selected = initial;
    let content: cc.Node = null;

    function showNotice(index: number) {
        selected = index;
        tabs.forEach(({ tab, caption }, tabIndex) => {
            skin(tab,tabIndex === index ? "gold" : "sea");
            tintLabel(caption, tabIndex === index ? colors.dark : colors.ivory);
        });
        if (content) {
            content.removeFromParent(false);
            content.destroy();
        }
        content = new cc.Node("NoticeContent");
        content.setAnchorPoint(0.5, 1);
        view.addChild(content);
        let y = 25;
        for (const section of notices[index].sections) {
            label(content, section.heading, 0, -y - 15, 558, 25, colors.brass,
                cc.Label.HorizontalAlign.LEFT, true);
            y += 41;
            y += addParagraph(content, section.text, y, 558) + 28;
        }
        content.setContentSize(view.width, Math.max(view.height, y));
        content.setPosition(0, view.height / 2);
        scroll.content = content;
        scroll.stopAutoScroll();
        scroll.scrollToTop();
        status.string = y > view.height ? "向上滑动查看完整内容" : "";
        const current = notices[index].action;
        action.active = !!current;
        if (current) action.getComponentInChildren(cc.Label).string = current.label;
    }

    showNotice(initial);
}

export function showPlayReminder() {
    const parent = cc.find("Canvas/UILayer");
    if (!parent || parent.getChildByName("PlayReminder")) return;
    const { shade, body } = modal("PlayReminder", 640, 326, parent);
    skin(body,"cabin");
    label(body, "休息提醒", 0, 102, 528, 38, colors.brass, center, true);
    label(body, `本次已累计游玩约 ${PLAY_REMINDER_MINUTES} 分钟`, 0, 37, 560, 27, colors.ivory, center);
    label(body, "请放松双眼、活动身体，合理安排游戏时间。", 0, -13, 560, 24, colors.muted, center);
    button(body, "Acknowledge", "知道了", 0, -94, 222, 57, () => {
        shade.removeFromParent(false);
        shade.destroy();
    }, "primary");
}
