# 林间来信 · 四季

雨刚停，树叶还在滴水。带上一封信，挑一辆车，去林中小屋、海旁邮局、白沙灯塔，或雪岭上的驿站。

**[立即试玩](https://never5and.github.io/forest-letters-mega/?v=201)**　·　[下载单文件离线版](https://github.com/Never5and/forest-letters-mega/releases/download/v2.0.1/forest-letters-four-seasons.html)　·　[观看四季短片](https://github.com/Never5and/forest-letters-mega/releases/download/v2.0.0/forest-letters-four-seasons.mp4)　·　[发行说明](https://github.com/Never5and/forest-letters-mega/releases/tag/v2.0.1)

[![林间来信 · 四季，点击进入游戏](docs/screenshots/00.jpg)](https://never5and.github.io/forest-letters-mega/?v=201)

## 选一条路线

每条路线都可以换车，天气和光线在右上角设置里切换。选「自动巡游」跟着镜头看完整段风景，也可以按住油门自己开。

| [晨露林道 · MEGA Home](https://never5and.github.io/forest-letters-mega/?route=forest&car=mega) | [香港雨夜 · L9 Livis](https://never5and.github.io/forest-letters-mega/?route=hk&car=l9) |
| --- | --- |
| [![雨后的林间小路](docs/screenshots/01.jpg)](https://never5and.github.io/forest-letters-mega/?route=forest&car=mega) | [![招牌霓虹落在雨中的电车轨道上](docs/screenshots/02.jpg)](https://never5and.github.io/forest-letters-mega/?route=hk&car=l9) |
| 听见溪水后，慢慢开上木桥。约 458 米。 | 跟着电车穿过北角风格的夜市。约 433 米。 |
| **[落日沙滩 · i6 Max](https://never5and.github.io/forest-letters-mega/?route=coast&car=i6)** | **[雪岭松林 · L9 Livis](https://never5and.github.io/forest-letters-mega/?route=snow&car=l9)** |
| [![落日下的沙滩和车辙](docs/screenshots/03.jpg)](https://never5and.github.io/forest-letters-mega/?route=coast&car=i6) | [![松林、雪路和压实的轮印](docs/screenshots/04.jpg)](https://never5and.github.io/forest-letters-mega/?route=snow&car=l9) |
| 沿着退潮的海岸，在沙地留下车辙。约 437 米。 | 绕过冰湖，到亮着灯的驿站。约 451 米。 |

以上为游戏实机截图。香港街区以北角为灵感，路线与店铺为原创设计。雨夜地面的反射会跟随镜头、车辆和电车移动。沙地与雪地按四轮接地点压出不同深度的轨迹，转弯、倒车和重新碾压都会留下痕迹。

## 操作

触屏上左手转向，右手加速或制动。拖动画面可以环视，双指缩放。点击拍照按钮可以暂停、对焦、调景深和保存无界面照片。支持标准手柄。车内请在驻车后使用。

| 操作 | 键盘或鼠标 |
| --- | --- |
| 首页选择路线、车型 | ← →、1 / 2 / 3 |
| 加速、转向、制动和倒车 | WASD 或方向键 |
| 刹停、回正 | 空格、R |
| 切换自动巡游、恢复巡游镜头 | T、V |
| 换机位、环视、缩放 | C、拖动、滚轮 |
| 拍照、保存 | P、拍照模式中按空格 |
| 隐藏界面、全屏、车灯、静音 | H、F、L、M |
| 暂停或返回 | Esc |

## 画质和连屏

[![MEGA 驶过香港夜市，32∶9 连屏靠右取景，转向、车速和踏板集中在右半屏](docs/screenshots/05.jpg)](https://never5and.github.io/forest-letters-mega/?route=hk&car=mega)

「大连屏取景」可在左屏、居中和右屏之间切换。32∶9 默认将驾驶主体和触控区域放在右半屏，让车身避开拼缝。

| 车型 | 精细档主视图三角面 | 原模档主视图三角面 |
| --- | ---: | ---: |
| 理想 MEGA Home | 806,156 | 2,513,879 |
| 理想 i6 Max | 246,820 | 246,820 |
| 理想 L9 Livis | 301,827 | 301,827 |

「优先 60 帧」默认开启。渲染器按负载调整内部像素数、反射刷新频率与抗锯齿方式，保留所选模型与贴图。在不支持后台线程的浏览器里，地形会提前分帧生成。打开「显示帧率」可查看实时帧率、内部尺寸，以及暂停或到达后的平均帧率和 P95 帧时。

在本机试一程　[精细档](https://never5and.github.io/forest-letters-mega/?route=forest&car=mega&quality=fine&fps=1)　·　[原模档](https://never5and.github.io/forest-letters-mega/?route=forest&car=mega&quality=original&fps=1)　·　[测试数据和适用范围](docs/性能测试.md)

## 在另一台设备打开

用手机扫描下方二维码，或把[试玩链接](https://never5and.github.io/forest-letters-mega/?v=201)复制到支持 WebGL 2 的浏览器。二维码直接指向本项目的 GitHub Pages。

<a href="https://never5and.github.io/forest-letters-mega/?v=201"><img src="docs/play.png" width="153" height="153" alt="林间来信 · 四季在线试玩二维码"></a>

## 构建

在线版需要 WebGL 2 和浏览器的流式 gzip 解压。离线版下载后可直接用桌面 Chrome 或 Edge 打开。若下载的是仓库源码，请在仓库根目录使用 Python 3.9 或更高版本构建。

```sh
python src/build.py
```

运行后打开 `src/林间来信.html`。要生成分资源加载的在线版，执行 `python src/build.py --web`，然后使用本地 HTTP 服务预览仓库根目录。

[源码结构](src/README.md)　·　[操作与工程说明](src/游玩与工程说明.md)　·　[模型、声音和素材来源](src/素材来源.md)　·　[初版与森林 Blender 工程](https://github.com/Never5and/forest-letters-mega/releases/tag/v1.0.0)

![四季驿站的回信](docs/screenshots/06.jpg)

本项目是独立制作的 WebGL 2 游戏。品牌、车辆和第三方素材的权利归各自权利人所有。
