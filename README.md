# 塔防英雄 · 战舰远征

面向微信小游戏的竖屏塔防游戏。这个版本对应微信开发版 **0.1.5**，使用 **Cocos Creator 2.4.10**。

在港口选择舰长、编排英雄，进入航线守住甲板。除了主线，还能挑战无尽模式、接取悬赏，在画廊和图鉴里回看英雄与海怪。

<p>
  <img src="docs/port.png" width="30%" alt="港口与航线入口">
  <img src="docs/gallery.png" width="30%" alt="英雄立绘画廊">
  <img src="docs/battle.png" width="30%" alt="甲板防守战">
</p>

上图来自移动网页构建的后台模拟试玩。

## 直接试玩

1. 下载或克隆本仓库，若下载了 ZIP，先完整解压。
2. 在微信开发者工具中导入 [wechatgame](wechatgame) 文件夹。这个目录内有 `game.js`、`game.json` 和 `project.config.json`。
3. 使用有该小游戏开发权限的微信账号编译。首次进入先完成引导，随后可从港口进入主线或无尽模式。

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

- 用 Python 3.9 或更高版本安装 `fonttools`，在根目录运行 `python tools/wechat/prepare.py`，对新构建应用原版的微信配置、字体子集和像素比上限。该脚本只写入 `build/wechatgame`。新增关卡或分包时，请同步检查字符表和分包配置。
- 使用 Node.js 22.16 或以上版本运行 `node tools/verify.cjs build/wechatgame` 检查新构建。直接运行 `node tools/verify.cjs` 可检查仓库自带的快照。
- 要复测触控流程，可安装 Playwright 和 Chromium 后运行 `node tools/wx-test.cjs`。测试会模拟微信入口、资源加载、选舰长、开战、暂停和返回。测试结果写到 `temp/test/qa`。真机表现仍需在微信中验证。
- 如需重新绘制像素界面，先安装 `sharp`，再运行 `node tools/pixel/ink.cjs`。这会重写 `assets/resources/wharf` 中的图片和对应元数据，建议先保存美术修改。正常试玩无需运行。

## 版本核对

0.1.5 的微信快照共 879 个文件，已排除本机的 `project.private.config.json`。主逻辑 `wechatgame/assets/main/index.js` 的 SHA-256 为 `cdd40276e086a6e187d3309fbfe0927487ec958d0f9fb708a2e5ae1ee6bd119f`。
