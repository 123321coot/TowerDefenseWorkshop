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

    private async showHall(loading: UILoading) {
        try {
            await DLocal.InitConfig();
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
