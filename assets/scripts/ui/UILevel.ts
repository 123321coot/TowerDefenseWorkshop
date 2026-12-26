import { art, skin, keycap, lettering, ink, cream, brown, changeArt } from "./Wharf";
import { UIPath } from "../common/UIPath";
import DLocal from "../data/DLocal";
import UIBase from "../manage/UIBase";
import UIManager from "../manage/UIManager";
import { TableView } from "../utils/TableView";
import { getBattleTheatre, theatres } from "./BattleTheatre";
import { bindPress, CampaignArtwork, colors, label, modal, plate, tintLabel } from "./CampaignPresentation";

const { ccclass, property } = cc._decorator;
const center = cc.Label.HorizontalAlign.CENTER;
const right = cc.Label.HorizontalAlign.RIGHT;
const sectorColors = ["#75b7a5", "#9ed6f1", "#e79a62", "#a7c97b", "#bca0da"];
const stagesPerMapRow = 5;

@ccclass
export default class UILevel extends UIBase {

    @property(TableView)
    private tableviewMap: TableView = null;
    @property(cc.ScrollView)
    private scrollMap: cc.ScrollView = null;
    @property(cc.Node)
    private content: cc.Node = null;
    @property(cc.SpriteAtlas)
    private levelAtlas: cc.SpriteAtlas = null;

    private _stages: number[] = [];
    private _nowLevel = 0;
    private _directoryButton: cc.Node = null;
    private _directory: { close: () => void } = null;

    OnInit() {
        const toolbar = this.node.getChildByName("ct");
        this._directoryButton = keycap(toolbar,"btnSectorDirectory","航线目录",252,-598,178,72,
            ()=>this.openDirectory(),"sea",25);
        const anchor = this._directoryButton.addComponent(cc.Widget);
        anchor.isAlignRight = true;
        anchor.right = 31;
        anchor.isAlignBottom = true;
        anchor.bottom = 33;
    }

    public OnShow(chapterIdx: number, nextStage?: number) {
        this.closeDirectory();
        this.unschedule(this.focusLatest);
        const levels = DLocal.getAllLevelList(chapterIdx) || [];
        this._stages = levels.map(level => level.ordinary);
        const rows: number[][] = [];
        for (let index = 0; index < this._stages.length; index += stagesPerMapRow) {
            rows.push(this._stages.slice(index, index + stagesPerMapRow));
        }
        const passed = DLocal.getLevelData();
        const newest = this._stages[this._stages.length - 1];
        this._nowLevel = newest ? Math.min(newest, Math.max(this._stages[0], passed)) : 0;
        this._directoryButton.active = !DLocal.isGuildChapter() && rows.length > 0;
        this.tableviewMap.init(rows, this, { atlas: this.levelAtlas }, () => {
            this.scheduleOnce(this.focusLatest, 0.2);
        }, true);
        // Attach the map first. Otherwise a cold map load covers the cached ship selection.
        if (nextStage && nextStage === this._nowLevel && this._stages.indexOf(nextStage) >= 0) {
            UIManager.ShowForm(UIPath.UIChapterInfo, nextStage);
        }
    }

    OnClick(btnName: string) {
        if (btnName === "btnQuickBattle" && this._nowLevel) {
            UIManager.ShowForm(UIPath.UIChapterInfo, this._nowLevel);
        }
    }

    OnClose() {
        this.unschedule(this.focusLatest);
        this.closeDirectory();
    }

    private focusLatest() {
        const currentIndex = this._stages.indexOf(this._nowLevel);
        const rowCount = Math.ceil(this._stages.length / stagesPerMapRow);
        const offset = Math.max(0, rowCount - 1 - currentIndex / stagesPerMapRow) * 800;
        this.tableviewMap.scrollPos(offset, 0.1);
    }

    private closeDirectory() {
        if (!this._directory) return;
        this._directory.close();
        this._directory = null;
    }

    private openDirectory() {
        if (this._directory || !this._stages.length) return;
        const unlocked = DLocal.getLevelData();
        const campaign = theatres.map((theatre, index) => {
            const stages = this._stages.filter(id => getBattleTheatre(id) === theatre);
            const cleared = stages.filter(id => id < unlocked || !!DLocal.getLevelReward(id)).length;
            return { theatre, stages, cleared, accent: sectorColors[index] };
        }).filter(sector => sector.stages.length > 0);
        const initialSector = getBattleTheatre(this._nowLevel);
        let selected = Math.max(0, campaign.findIndex(sector => sector.theatre === initialSector));
        const { shade, body } = modal("SectorDirectory", 690, 1080, this.node);
        const cleared = campaign.reduce((sum, sector) => sum + sector.cleared, 0);
        skin(body,"chart");
        art(body,"relic1",-250,461,86,86);
        lettering(body,"航线目录",-81,479,230,39,ink);
        label(body, `普通难度  ${cleared} / ${this._stages.length} 关已通关`, -19,430,346,23,brown);
        keycap(body,"Close","返回",231,463,127,66,()=>this.closeDirectory(),"ruby",24);

        const sectorRows = campaign.map((sector, index) => {
            const row = art(body,"sea",0,349-index*89,606,83,"Sector"+(index+1));
            art(row,"relic"+[1,8,10,5,0][index],-253,3,64,64);
            lettering(row,sector.theatre.name,-90,17,239,25,cream,ink,cc.Label.HorizontalAlign.LEFT);
            label(row,`第 ${sector.theatre.first}–${sector.theatre.last} 关`,-89,-15,241,19,"#f0e4ce");
            const bar = plate(row, "Progress", 173, -16, 118, 5, colors.locked, undefined, 0);
            if (sector.cleared) {
                const filled = 118 * sector.cleared / sector.stages.length;
                plate(bar, "Cleared", (filled - 118) / 2, 0, filled, 5, sector.accent, undefined, 0);
            }
            label(row, `${sector.cleared} / ${sector.stages.length}`, 173, 8, 118, 22, sector.accent, right);
            lettering(row,"›",267,2,37,32,"#ffbf6b",ink);
            bindPress(row, () => {
                if (selected === index) return;
                selected = index;
                renderSector();
            });
            return row;
        });

        const preview = plate(body, "SectorPreview", 192, -172, 235, 126, colors.raised, colors.border, 8);
        const artwork = new CampaignArtwork(preview, 225, 116);
        const title=lettering(body,"",-112,-141,347,35,ink,"",cc.Label.HorizontalAlign.LEFT);
        const note=label(body,"",-112,-188,347,22,brown);
        const stageTiles = Array.from({ length: 10 }, (_, index) => {
            const tile = plate(body, "Stage" + (index + 1), -253 + (index % 5) * 126.5,
                index < 5 ? -292 : -383, 114, 75, colors.raised, colors.border, 6);
            const number = label(tile, "", 0, 13, 96, 28, colors.ivory, center, true);
            const status = label(tile, "", 0, -18, 96, 18, colors.muted, center);
            bindPress(tile, () => {
                const levelId = campaign[selected].stages[index];
                if (levelId <= unlocked) {
                    UIManager.ShowForm(UIPath.UIChapterInfo, levelId);
                } else {
                    hint.string = `通关第 ${levelId % 1000 - 1} 关后解锁`;
                }
            });
            return { tile, number, status };
        });
        const hint=label(body,"",0,-474,565,23,brown,center);
        this._directory = { close() {
            artwork.clear();
            shade.removeFromParent();
            shade.destroy();
        } };

        function renderSector() {
            const sector = campaign[selected];
            artwork.show(sector.theatre.resource);
            title.string = sector.theatre.name;
            note.string = `普通难度  ${sector.cleared} / ${sector.stages.length} 关已通关`;
            hint.string = "进入关卡后可切换普通、精英与困难";
            sectorRows.forEach((row, index) => {
                const active = index === selected;
                changeArt(row,active?"jade":"slate");
                row.x=active?8:0;
            });
            stageTiles.forEach(({ tile, number, status }, index) => {
                const levelId = sector.stages[index];
                tile.active = !!levelId;
                if (!levelId) return;
                const complete = levelId < unlocked || !!DLocal.getLevelReward(levelId);
                const ready = levelId === unlocked && !complete;
                skin(tile,ready?"gold":complete?"jade":"stone");
                number.string = String(levelId % 1000);
                tintLabel(number, ready ? ink : complete ? colors.ivory : "#ddd0ca");
                status.string = ready ? "可出战" : complete ? "已通关" : "未解锁";
                tintLabel(status, ready ? ink : complete ? "#a0ebcc" : "#ddd0ca");
            });
        }
        renderSector();
    }
}
