import { art as decor, skin, keycap, lettering, ink, cream, brown, changeArt } from "./Wharf";
import DLocal from "../data/DLocal";
import { battlePlans, BattlePlan, countRange, describeWaves, WaveIntel } from "./BattlePlans";
import { captainRoom, picture, putArt } from "./VoyageView";
import { beastOf, beasts, captains, logbook } from "./Voyage";
import { getBattleTheatre } from "./BattleTheatre";
import { bindPress, colors, label, modal, tintLabel } from "./CampaignPresentation";
import { closePlayerInformation, showBattleDropInformation } from "./PlayerInformation";
import { getSelectedWarship, getWarshipHull, isWarshipUnlocked, selectWarship, warships } from "./Warships";

export type BriefMode = {
    levelId: number;
    name: string;
    available: boolean;
    completed: boolean;
    lockReason?: string;
};

type BriefOptions = {
    parent: cc.Node;
    modes: BriefMode[];
    onSweep: (levelId: number) => void;
};

export type BattleBriefView = { close: () => void };

const pageSize = 6;
const left = cc.Label.HorizontalAlign.LEFT;
const center = cc.Label.HorizontalAlign.CENTER;
const right = cc.Label.HorizontalAlign.RIGHT;

export function showBattleBrief(levelId: number, onLaunch: (plan: BattlePlan, selectedLevel: number) => void,
    onCancel: () => void, options: BriefOptions): BattleBriefView {
    const levels = DLocal.GetCfgData("zongguanqia");
    const waveTable = DLocal.GetCfgData("guanqia");
    const bestiary = DLocal.GetCfgData("gwtj") || {};
    const economy = DLocal.GetCfgData("zhandou")[1];
    const heroes = DLocal.GetCfgData("tfyingxiong") || {};
    const baseHull = DLocal.getHeroList().reduce((sum, hero) => sum + Number(heroes[hero.id]?.yx_hp || 0), DLocal.getWarshipBaseBlood());
    const modes = options.modes;
    const { shade, body } = modal("BattleBrief", 690, 1278, options.parent);
    const theatre = getBattleTheatre(levelId);
    let mode = modes.find(item => item.levelId === levelId) || modes[0];
    let selectedPlan = battlePlans[0];
    let selectedWarship = getSelectedWarship();
    let waves: WaveIntel[] = [];
    let selectedWave = 0;
    let page = 0;
    let submitted = false;

    skin(body,"chart");
    decor(body,"bay",0,517,633,184);
    const art = decor(body,"sea",171,483,266,100,"ChangeCaptain");
    const face = picture(art,"Captain",-80,4,94,"voyage/chief"+logbook().captain);
    const officer = lettering(art,captains[logbook().captain].name,39,19,140,26,cream,ink);
    label(art,"更换舰长",40,-15,142,21,"#b2f4e6",center);
    bindPress(art,()=>captainRoom(()=>{
        putArt(face,"voyage/chief"+logbook().captain);
        officer.string=captains[logbook().captain].name;
    }));
    lettering(body,theatre.name,-103,563,377,34,cream,ink,left);
    const title=lettering(body,"",-131,504,327,43,"#ffdd84",ink,left);
    const status=lettering(body,"",-134,454,316,22,cream,ink,left);
    keycap(body,"Close","关闭",241,577,132,66,onCancel,"ruby",24);
    const modeDeck = modes.map((entry,index)=>{
        const node=decor(body,"stone",(index-1)*208,385,204,69,"Difficulty"+entry.levelId);
        const text=lettering(node,entry.available?entry.name:entry.name+" · 未解锁",0,3,178,23,cream);
        bindPress(node, () => {
            if (!entry.available) {
                status.string = entry.lockReason || "难度未解锁";
                return;
            }
            mode = entry;
            page = 0;
            selectedWave = 0;
            renderStage();
        });
        return { entry, node, text };
    });

    const intel = decor(body,"iron",0,162,628,367,"WaveIntel");
    lettering(intel,"敌情",-242,131,101,31,"#ffdb81",ink);
    keycap(intel,"SeaGuide","海怪图鉴",-102,128,149,57,()=>captainRoom(undefined,true),"sea",21);
    const summary=label(intel,"",126,130,289,21,"#8fdad5",right);
    const waveCells=Array.from({length:pageSize},(_,slot)=>{
        const node=decor(intel,"jade",(slot-2.5)*96,43,91,108,"Wave"+slot);
        const beast=picture(node,"Beast",0,16,65,"voyage/beast0");
        const number=lettering(node,"",0,-30,83,21,cream,ink);
        bindPress(node,()=>{selectedWave=page*pageSize+slot;renderIntel();});
        return {node,beast,number};
    });
    const waveTitle=lettering(intel,"",0,-35,553,24,"#ffc46f","",left);
    const groupLine=label(intel,"",0,-74,552,22,cream);
    const secondLine=label(intel,"",0,-106,552,22,cream);
    const pageNumber=label(intel,"",0,-142,124,20,colors.muted,center);
    const back=keycap(intel,"PrevWavePage","上一组",-208,-142,140,48,()=>turnWavePage(-1),"sea",20);
    const more=keycap(intel,"NextWavePage","下一组",208,-142,140,48,()=>turnWavePage(1),"sea",20);
    const shipTiles=warships.map((warship,index)=>{
        const unlocked=isWarshipUnlocked(warship);
        const tile=decor(body,"stone",index?158:-158,-84,308,96,"Warship"+warship.id);
        decor(tile,"sail",-106,4,67,67).opacity=unlocked?255:120;
        const name=lettering(tile,warship.title,34,21,197,25,cream,"",left);
        const desc=unlocked?warship.summary:"普通第 "+warship.unlockLevel%1000+" 关通关解锁";
        label(tile,desc,33,-16,201,20,cream);
        if(unlocked)bindPress(tile,()=>{
            if(selectWarship(warship)){selectedWarship=warship;renderPlan();}
        });
        return {tile,name,warship,unlocked};
    });
    lettering(body,"出战策略",0,-172,419,31,ink);
    const planTiles=battlePlans.map((plan,index)=>{
        const tile=decor(body,"chalk",(index-1.5)*157,-276,152,139,"Plan"+plan.id);
        decor(tile,"relic"+[1,7,5,6][index],0,25,73,73);
        const name=lettering(tile,plan.title,0,-36,132,24,ink);
        bindPress(tile,()=>{selectedPlan=plan;renderPlan();});
        return {tile,name,plan};
    });
    const detail=lettering(body,"",0,-382,595,25,brown);
    const planStats=lettering(body,"",0,-427,585,25,ink);
    const rewards=label(body,"",-83,-483,433,22,brown);
    keycap(body,"DropOdds","掉落概率",227,-481,153,59,
        ()=>showBattleDropInformation(options.parent,mode.levelId),"brass",22);
    const sweep=keycap(body,"Sweep","扫荡",-205,-558,200,87,()=>{
        if(submitted||!mode.available||!mode.completed)return;
        submitted=true;options.onSweep(mode.levelId);
    },"sea",24);
    keycap(body,"Launch","出 战",106,-558,400,87,()=>{
        if(submitted||!mode.available)return;
        submitted=true;onLaunch(selectedPlan,mode.levelId);
    },"ruby",35);

    function turnWavePage(direction: number) {
        page = Math.max(0, Math.min(Math.ceil(waves.length / pageSize) - 1, page + direction));
        selectedWave = page * pageSize;
        renderIntel();
    }

    function renderPlan() {
        for (const tile of shipTiles) {
            const active = selectedWarship.id === tile.warship.id;
            changeArt(tile.tile,active?"mint":tile.unlocked?"sea":"stone");
            tile.name.string=(active?"出战  ":"")+tile.warship.title;
            tintLabel(tile.name,active?"#fff9c6":cream);
        }
        for(const tile of planTiles) {
            const active=selectedPlan.id===tile.plan.id;
            changeArt(tile.tile,active?"gold":"chalk");
            tile.tile.y=active?-271:-281;
            tintLabel(tile.name,active?"#942726":ink);
        }
        detail.string = selectedPlan.advantage + "    /    " + selectedPlan.tradeoff;
        planStats.string = `开局银币 ${Math.round(economy.gold_cs * selectedPlan.funds)}    战舰生命 ${getWarshipHull(baseHull, selectedPlan.hull, selectedWarship)}`;
    }

    function renderIntel() {
        const wave = waves[selectedWave];
        const count=Math.min(pageSize,waves.length-pageSize*page);
        for(let slot=0;slot<waveCells.length;slot++){
            const item=waves[page*pageSize+slot],cell=waveCells[slot];
            cell.node.active=!!item;
            if(!item)continue;
            const selected=item===wave;
            cell.node.x=(slot-(count-1)/2)*96;
            changeArt(cell.node,selected?"gold":item.commander?"ruby":"jade");
            cell.number.string=(item.commander?"首领 ":"第 ")+item.index+(item.commander?"":" 波");
            putArt(cell.beast,"voyage/beast"+beastOf(mode.levelId,item.index));
        }
        const pages = Math.max(1, Math.ceil(waves.length / pageSize));
        back.active = page > 0;
        more.active = page + 1 < pages;
        pageNumber.string = pages > 1 ? `${page + 1} / ${pages}` : "";
        waveTitle.string = wave ? `第 ${wave.index} 波    兵力 ${wave.enemies}    ${wave.interval}` : "暂无敌军情报";
        if (!wave || wave.missing) {
            groupLine.string = "";
            secondLine.string = "";
            return;
        }
        const groups = wave.groups.map(group => {
            const name = bestiary[group.monsterId]?.gw_mc || "敌军";
            return `${group.ranged ? "远程" : "近战"}  ${name} × ${countRange(group.min, group.max)}`;
        });
        const beast = beasts[beastOf(mode.levelId, wave.index)];
        groupLine.string = groups[0] ? groups[0] + "  ·  含" + beast.name + "  " + beast.tip : "没有普通敌军";
        secondLine.string = wave.commander
            ? [groups[1], `首领  ${bestiary[wave.bossId]?.gw_mc || "首领单位"}`].filter(Boolean).join("    ·    ")
            : groups[1] || "";
    }

    function renderStage() {
        const row = levels[mode.levelId];
        waves = describeWaves(row.gq_id_first, row.gq_id_last, waveTable);
        title.string = row.gqmc;
        status.string = `${waves.length} 波${mode.completed ? "  ·  已通关" : ""}`;
        const ranged = waves.filter(item => item.groups.some(group => group.ranged)).length;
        const bosses = waves.filter(item => item.commander).length;
        summary.string = [ranged ? `${ranged} 波含远程` : "", bosses ? `${bosses} 波含首领` : ""].filter(Boolean).join("    ·    ");
        rewards.string = `通关金币 +${row.cg_num}${mode.completed ? "" : `    首通钻石 +${row.st_num}`}`;
        for (const tile of modeDeck) {
            const active = tile.entry === mode;
            changeArt(tile.node,active?"gold":tile.entry.available?"sea":"stone");
            tintLabel(tile.text,active?ink:tile.entry.available?cream:"#ecdbd0");
        }
        const caption = sweep.getComponentInChildren(cc.Label);
        caption.string = mode.completed ? "扫荡" : "首通后扫荡";
        changeArt(sweep,mode.completed?"sea":"stone");
        tintLabel(caption,mode.completed?cream:"#ecdbd0");
        renderIntel();
    }

    renderStage();
    renderPlan();
    return { close() {
        closePlayerInformation(options.parent);

        shade.removeFromParent();
        shade.destroy();
    } };
}
