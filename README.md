# 林间来信 · MEGA

雨停了。开着理想 MEGA Home 穿过蕨叶坡和野花谷，沿小木桥跨过溪流，把一封信送到林子深处的小屋。

**[下载单文件游戏](https://github.com/Never5and/forest-letters-mega/releases/download/v1.0.0/forest-letters-mega.html)** · [30 秒原模短片](https://github.com/Never5and/forest-letters-mega/releases/download/v1.0.0/forest-letters-preview.mp4) · [完整巡游与场景工程](https://github.com/Never5and/forest-letters-mega/releases/tag/v1.0.0)

![林间来信的游戏开场，白色 MEGA 停在雨后的林道上](docs/screenshots/00.jpg)

## 出发

下载 `forest-letters-mega.html`，用开启硬件加速的桌面 Chrome 或 Edge 打开。游戏可以离线运行。下载整个仓库的玩家也可以解压后打开根目录的 `index.html`。

- 选「开始驾驶」，按住 W 前进。转向辅助默认开启。
- 选「自动巡游」，跟随镜头走完约 458 米的路线，行驶时间约 81 秒。随时按方向键或油门接管。
- 在设置里选择雨后晨光或林间夕照。按 P 停下来拍照，可以调焦点、曝光和移轴景深。
- 原模档保留了 MEGA 的 2,513,879 个三角面。帧率偏低时可切换到精细、均衡或流畅档。

| 操作 | 按键 |
| --- | --- |
| 前进、转向、制动与倒车 | WASD 或方向键 |
| 刹停、回到路中央 | 空格、R |
| 切换自动巡游、恢复巡游运镜 | T、V |
| 切换机位、环视、缩放 | C、鼠标拖动、滚轮 |
| 拍照模式、保存照片 | P、拍照模式中按空格 |
| 隐藏界面、全屏、车灯、静音 | H、F、L、M |
| 暂停与返回 | Esc |

## 林道上的四个时刻

| 晨露林道 | 听溪桥 |
| --- | --- |
| ![清晨的前侧跟拍](docs/screenshots/01.jpg) | ![木桥和溪水](docs/screenshots/03.jpg) |
| **杉树林** | **溪畔小屋** |
| ![跟随白色车尾驶过林间](docs/screenshots/05.jpg) | ![夕照下亮灯的木屋](docs/screenshots/06.jpg) |

上图均为 WebGL 2 游戏实机截图。树荫、车身反射、浅景深和溪水在行驶过程中实时渲染。配乐、林间环境声、溪水和轮胎声分别混音。

## 修改与构建

用 Python 3.9 或更高版本执行下列命令。打包只依赖标准库。

```sh
python src/build.py
```

生成的 `src/林间来信.html` 可以直接打开。重新发布时把它复制到根目录并命名为 `index.html`。`src/index.html` 是未打包的页面模板。

[源码结构](src/README.md) · [游玩与工程说明](src/游玩与工程说明.md) · [模型、音轨与素材来源](src/素材来源.md)

[发行版](https://github.com/Never5and/forest-letters-mega/releases/tag/v1.0.0)还提供独立的 Blender 4.5 LTS 工程，包含贴图、混音和巡游关键帧。画廊包中分开收录了实机截图和 Cycles 渲染的 4K 静帧。

本项目为独立制作的单关驾驶游戏。车辆模型基于 MEGA Home 2026 B 版工程。部分自然扫描及环境贴图来自 [Poly Haven](https://polyhaven.com/license)。品牌及第三方素材的权利归各自权利人所有。
