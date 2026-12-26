# 塔防英雄 · 战舰远征

面向微信小游戏的竖屏塔防游戏。本仓库提供 **0.2.2 逐鲸夜航** 的源码和微信小游戏包，使用 **Cocos Creator 2.4.10**。

在港口选择舰长、编排英雄，进入航线守住甲板。在「逐鲸夜航」里，选一位领航员，决定走顺流还是风眼，拖动舰炮瞄准海怪，打断首领蓄力。守过 9 波后可以挑战涨潮难度。

<p>
  <img src="docs/port.png" width="30%" alt="港口与航线入口">
  <img src="docs/gallery.png" width="30%" alt="英雄立绘画廊">
  <img src="docs/battle.png" width="30%" alt="逐鲸夜航中的伏雷章王">
</p>

上图为港口、英雄画廊和夜航首领战，截自移动网页构建。

## 0.2.2 更新

- 新增逐鲸夜航，更新港口日夜景色、战场和海怪图鉴。
- 修复普通第 5 关解锁炮舰后进入错误关卡、副本连续挑战时无法再次结算的问题。
- 累计成就跨天保留，修正首次数量、领奖分类、免费抽卡次数耗尽后的计数和商店周一刷新。

## 直接试玩

1. 下载或克隆本仓库，若下载了 ZIP，先完整解压。
2. 在微信开发者工具中导入 [wechatgame](wechatgame) 文件夹。这个目录内有 `game.js`、`game.json` 和 `project.config.json`。
3. 使用有该小游戏开发权限的微信账号编译。首次进入可以选新手教学或自由开局，随后从港口进入航线、无尽或逐鲸夜航。

## 修改游戏

用 Cocos Creator 2.4.10 打开仓库根目录，等待资源导入完成，打开 [HallScene.fire](assets/resources/scenes/HallScene.fire) 启动预览。设计分辨率为 750 × 1334。

| 路径 | 内容 |
| --- | --- |
| [assets/scripts](assets/scripts) | TypeScript 玩法、数据和界面逻辑 |
| [assets/resources/wharf](assets/resources/wharf) | 像素界面素材 |
| [assets/resources/voyage](assets/resources/voyage) | 舰长、海怪和港口资源 |
| [settings](settings) 和 [build-templates](build-templates) | 编辑器和微信构建配置 |
| [wechatgame](wechatgame) | 已检查的微信小游戏构建快照，改源码后需另行构建 |

## 构建与检查

在 Creator 的构建发布面板选择「微信小游戏」，使用竖屏、非调试模式，构建到默认的 `build/wechatgame`。仓库保留了微信 AppID，不包含开发者工具的个人配置、上传密钥及本机缓存。

- 若修改了 `assets/resources/dataconfig/allconfig.bin`，在构建前执行 `python tools/pack_tables.py` 更新配置表。
- 用 Python 3.10 或更高版本安装 `fonttools`，在根目录运行 `python tools/wechat/prepare.py`，对新构建应用原版的微信配置、字体子集和像素比上限。该脚本只写入 `build/wechatgame`。新增关卡或分包时，请同步检查字符表和分包配置。
- 使用 Node.js 22.16 或以上版本运行 `node tools/verify.cjs build/wechatgame` 检查新构建。直接运行 `node tools/verify.cjs` 可检查仓库自带的快照。
- 要复测触控流程，可安装 Playwright 和 Chromium 后运行 `node tools/wx-test.cjs`。测试会模拟微信入口、资源加载、选舰长、开战、暂停和返回。测试结果写到 `temp/test/qa`。真机表现仍需在微信中验证。
- 如需重新绘制像素界面，先安装 `sharp`，再运行 `node tools/pixel/ink.cjs`。这会重写 `assets/resources/wharf` 中的图片和对应元数据，建议先保存美术修改。正常试玩无需运行。

## 版本核对

0.2.2 的微信快照共 961 个文件，已排除本机的 `project.private.config.json`。主逻辑 `wechatgame/assets/main/index.js` 的 SHA-256 为 `df8f6fc0584d914b11f719f7b533f2b54d52ea091ccadcaab5e50c64a38796b2`。
