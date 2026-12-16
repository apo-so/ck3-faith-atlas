# CK3 宗教与信仰图鉴

从宗教查到信仰和礼仪，对照核心信条、个人信条与教义的效果。可以试算改信、长期和平和建筑供货。

| 下载 v0.1.2 | 大小 | 适合 |
| --- | ---: | --- |
| **[轻量版 HTML](https://github.com/apo-so/ck3-faith-atlas/releases/download/v0.1.2/CK3-Faith-Atlas.html)** | 1.59 MiB | 日常查阅，图片经过压缩 |
| [完整版 HTML](https://github.com/apo-so/ck3-faith-atlas/releases/download/v0.1.2/CK3-Faith-Atlas-full.html) | 4.56 MiB | 保留较高画质，便于检查内嵌数据 |
| [工程源码 ZIP](https://github.com/apo-so/ck3-faith-atlas/archive/refs/tags/v0.1.2.zip) | | 修改界面、重建双版、从本机游戏更新数据 |

下载任意一份 HTML，双击后用近期版本的 Edge 或 Chrome 打开。两版的条目、条件、悬浮提示与试算功能相同，均可断网使用，无需安装模组或启动游戏。两版都不含实机截图。

[发行页](https://github.com/apo-so/ck3-faith-atlas/releases/tag/v0.1.2) · [文件校验值](https://github.com/apo-so/ck3-faith-atlas/releases/download/v0.1.2/SHA256SUMS.txt) · [构建清单](https://github.com/apo-so/ck3-faith-atlas/releases/download/v0.1.2/build-manifest.json) · [保留的 v0.1.0](https://github.com/apo-so/ck3-faith-atlas/releases/tag/v0.1.0)

收录 49 个宗教、104 个信仰、152 套礼仪、97 个信条和 142 项教义。包含历史模板和部分隐藏条目。

## v0.1.2 更新内容

「你们要生育繁殖」对应的崇拜之所说明改为提升聚居地规模。瘟疫抗性的提示同步更新。588 条供货规则中也有数值调整，例如施粥房 I 每份衣物提供的民众好感由 +2 降为 +1。

## 可以这样查

- 查信条「你们要生育繁殖」，把鼠标移到「聚居地规模」上，查看原版更新后的说明。
- **共融圣事**　宗教区 IV 每份葡萄酒 10 单位，满配 4 份可得民众好感 +8。启用禁酒后葡萄酒需求停用，圣餐用酒规则仍在时，熏香也不会自动恢复。
- **和平主义**　切换连续和平 729 天和 730 天。统治者满 730 天后每月虔诚 +1，取消统治者身份可对照效果。
- **爱德**　按别名搜索可定位到仁爱。鼠标移到信条或提示中的高亮词，可以继续查看对应概念和个人效果。

## 资料范围

适用《十字军之王 III》简体中文原版 **1.21.2 Florin（Build 27406151）**。图鉴不读取或修改存档。历史模板不保证在每个开局中都能选取。改信和信条费用按列出的条件计算，存档中其他修正可能改变结算。未明写重复次数的建筑需求按单份试算。

## 接手开发

解压工程源码，在仓库根目录运行 `python build.py`，Windows 用户也可以双击 `build.cmd`。`dist/` 内会生成两份 HTML、构建清单和 SHA-256 校验值。使用仓库自带的数据重建只需要 Python 3.10 或更高版本。

- [工程结构、构建、压缩与回归测试](BUILDING.md)
- [读取本机游戏、检查差异和升级数据](DATA-UPDATES.md)

[查看上一版 v0.1.1](https://github.com/apo-so/ck3-faith-atlas/releases/tag/v0.1.1)

[反馈问题](https://github.com/apo-so/ck3-faith-atlas/issues)时，请附上条目名称、游戏版本、所选条件以及实际与预期的差异。请勿附带隐私信息或完整存档。

## 相关图鉴

[文化图鉴](https://github.com/apo-so/ck3-culture-atlas) · [特质图鉴](https://github.com/apo-so/ck3-trait-atlas) · [领地工作台 · 区划与建筑](https://github.com/apo-so/ck3-domain-workbench)

本项目为非官方玩家工具。游戏名称、图像和相关文本的权利归相应权利人所有。
