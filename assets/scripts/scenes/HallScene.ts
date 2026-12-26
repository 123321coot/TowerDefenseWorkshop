import GameEvent from "../common/GameEvent";
import Msg from "../common/Msg";
import { UIPath } from "../common/UIPath";
import DLocal from "../data/DLocal";
import AppStart from "../manage/AppStart";
import AudioMgr from "../manage/AudioMgr";
import SceneBase from "../manage/SceneBase";
import UIManager from "../manage/UIManager";
import { showPlayReminder } from "../ui/PlayerInformation";
import { startPlayReminder } from "../ui/PlayerSupport";
import { wakeBook } from "../ui/StarWake";
import UILoading from "../ui/UILoading";

const { ccclass } = cc._decorator;

@ccclass
export default class HallScene extends SceneBase {

    OnInit() {
        UIManager.ShowForm(UIPath.UILoading, (loading: UILoading) => {
            AppStart.getInstance().UpdateBeforeInit();
            this.showHall(loading);
        });
    }

    private loadPortArt():Promise<void>{
        const keys=["astrolabe","slateBlue","inkCase","deepCove","sea","wake","dune","gold","star","portIcon11"];
        for(const id of [0,1,2,3,4,5,6,7,8,9,10,12,13,14,15])keys.push("portIcon"+id);
        const paths=keys.map(k=>"wharf/"+k);
        const day=wakeBook().daylight;
        paths.push(day?"voyage/harbor":"voyage/whales");
        // Reuse the loaded frames in Wharf. A slow or missing optional icon can still load on demand.
        return new Promise<void>(resolve=>{
            const giveUp=setTimeout(()=>resolve(),2200);
            cc.resources.load(paths,cc.SpriteFrame,()=>{
                clearTimeout(giveUp);
                resolve();
            });
        });
    }

    private async showHall(loading: UILoading) {
        try {
            await Promise.all([DLocal.InitConfig(),this.loadPortArt()]);
        } catch (error) {
            cc.error("配置加载失败", error);
            if (cc.isValid(loading)) loading.showLoadError(() => this.showHall(loading));
            return;
        }

        if (!cc.isValid(this.node)) return;
        DLocal.initAllLevelData();
        AudioMgr.playMusic();
        UIManager.ShowForm(UIPath.UIHall, () => {
            startPlayReminder(showPlayReminder);
            GameEvent.dispatchEvent(Msg.UPDATE_CLOSE_LOADING);
            this.scheduleOnce(() => {
                cc.resources.preload([UIPath.UILevel, UIPath.UIChapterInfo, UIPath.UIBattle, UIPath.UIBattleHeroInfo]);
            }, 0.4);
        });
    }
}
