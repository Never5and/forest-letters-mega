# 你的理想来信，请查收

雨刚停，树叶还在滴水。带上一封信，挑一辆车，去林中小屋、海旁邮局、白沙灯塔，或雪岭上的驿站。

**[立即试玩](https://never5and.github.io/forest-letters-mega/?v=210)**　·　[下载单文件离线版](https://github.com/Never5and/forest-letters-mega/releases/download/v2.1.0/forest-letters-four-seasons.html)　·　[观看四季短片](https://github.com/Never5and/forest-letters-mega/releases/download/v2.1.0/forest-letters-four-seasons.mp4)　·　[发行说明](https://github.com/Never5and/forest-letters-mega/releases/tag/v2.1.0)

[![你的理想来信，请查收，点击进入游戏](docs/screenshots/00.jpg)](https://never5and.github.io/forest-letters-mega/?v=210)

[**看香港雨夜片段**](https://never5and.github.io/forest-letters-mega/docs/hong-kong.mp4?v=210)　·　[**拖动分隔线，对比四条路线的新旧画面**](https://never5and.github.io/forest-letters-mega/docs/compare.html?v=210)　·　[**逐帧看 MEGA 侧窗**](https://never5and.github.io/forest-letters-mega/docs/compare.html?v=210#glass)　·　[查看测试记录](docs/性能测试.md)

## 在路的尽头，收一封信

> 你昨天发的那条语音，前头空了好几秒。
>
> 我以为没录上，刚要关，就听见你叫了声妈。

[听母亲的《那一声妈》](https://never5and.github.io/forest-letters-mega/src/assets/letter02.mp3)　·　[听小狗的《再拐一个弯》](https://never5and.github.io/forest-letters-mega/src/assets/letter11.mp3)

手动驾驶或自动巡游都能收信。驶到终点，等镜头停稳，报信人会念出写信人的称呼。收完一封可以点「再送一封」，也可以换条路出发。

20 位写信人各有一封信和一枚小邮戳。每轮随机出现，集齐前不会重复。首页右上角的「信匣」记录你在这个浏览器里收到的信，可以随时重读、重听。清除站点数据会清空收藏。

本版所有来信都有中文报信，18 封有独立的角色朗读。儿子、女儿两封为文字信，报信后请读信纸。配音为 Sound 合成音。

## 香港雨夜 · 2.1.0

[开 MEGA 看霓虹倒影](https://never5and.github.io/forest-letters-mega/?v=210&route=hk&car=mega&quality=original)　·　[换 i6 看电车](https://never5and.github.io/forest-letters-mega/?v=210&route=hk&car=i6&quality=fine)　·　[用 L9 拍雨夜](https://never5and.github.io/forest-letters-mega/?v=210&route=hk&car=l9&quality=fine)

开到电车站附近，慢慢转动镜头，留意侧窗上掠过的灯箱。即使停在路边，驶过的电车也会映进玻璃。车漆和车窗在每个绘制帧使用同一时刻的街景，湿路上的灯带则跟随镜头、车头朝向和刹车变化。

行驶时，车窗和车漆沿倒影移动的方向做短曝光采样。转动镜头时，采样方向也随之改变。抗锯齿使用的微小偏移会从高光和雨珠的计算中扣除，减轻静止时玻璃上的闪烁。拍照时固定在按下快门的时刻。

## 选一条路线

每条路线都可以换车，天气和光线在右上角设置里切换。选「自动巡游」跟着镜头看完整段风景，也可以按住油门自己开。

| [晨露林道 · MEGA Home](https://never5and.github.io/forest-letters-mega/?v=210&route=forest&car=mega) | [香港雨夜 · L9 Livis](https://never5and.github.io/forest-letters-mega/?v=210&route=hk&car=l9) |
| --- | --- |
| [![雨后的林间小路](docs/screenshots/01.jpg)](https://never5and.github.io/forest-letters-mega/?v=210&route=forest&car=mega) | [![霓虹照亮 L9 车身与路面](docs/screenshots/02.jpg)](https://never5and.github.io/forest-letters-mega/?v=210&route=hk&car=l9) |
| 听见溪水后，慢慢开上木桥。约 458 米。 | 跟着电车穿过北角风格的夜市。约 433 米。 |
| **[落日沙滩 · i6 Max](https://never5and.github.io/forest-letters-mega/?v=210&route=coast&car=i6)** | **[雪岭松林 · L9 Livis](https://never5and.github.io/forest-letters-mega/?v=210&route=snow&car=l9)** |
| [![落日下的沙滩和车辙](docs/screenshots/03.jpg)](https://never5and.github.io/forest-letters-mega/?v=210&route=coast&car=i6) | [![松林、雪路和压实的轮印](docs/screenshots/04.jpg)](https://never5and.github.io/forest-letters-mega/?v=210&route=snow&car=l9) |
| 沿着退潮的海岸，在沙地留下车辙。约 437 米。 | 绕过冰湖，到亮着灯的驿站。约 451 米。 |

以上四张照片由游戏内的 WebGL 渲染器以原模档拍摄，使用了保存照片时的 8 次超采样。香港街区以北角为灵感，路线与店铺为原创设计。雨夜地面的反射会跟随镜头、车辆和电车移动。沙地与雪地按四轮接地点压出不同深度的轨迹，转弯、倒车和重新碾压都会留下痕迹。

## 操作

触屏上左手转向，右手加速或制动。拖动画面可以环视，双指缩放。点相机按钮暂停、对焦、调移轴景深。保存时，游戏固定当前时刻，从 4 或 8 个子像素位置重新渲染一张不带界面的照片。支持标准手柄。

| 操作 | 键盘或鼠标 |
| --- | --- |
| 首页选择路线、车型 | ← →、1 / 2 / 3 |
| 加速、转向、制动和倒车 | WASD 或方向键 |
| 刹停、回正 | 空格、R |
| 切换自动巡游、恢复巡游镜头 | T、V |
| 换机位、环视、缩放 | C、拖动、滚轮 |
| 拍照、保存 | P、拍照模式中按空格 |
| 隐藏界面、全屏、车灯、静音 | H、F、L、M |
| 首页打开信匣、读信时暂停或重听 | B、空格 |
| 暂停或返回 | Esc |

## 画质和连屏

[![MEGA 驶过香港夜市，32∶9 连屏靠右取景，转向、车速和踏板集中在右半屏](docs/screenshots/05.jpg)](https://never5and.github.io/forest-letters-mega/?v=210&route=hk&car=mega)

「大连屏取景」可在左屏、居中和右屏之间切换。32∶9 默认将驾驶主体和触控区域放在右半屏，让车身避开拼缝。

| 车型 | 精细档主视图三角面 | 原模档主视图三角面 |
| --- | ---: | ---: |
| 理想 MEGA Home | 827,316 | 2,535,039 |
| 理想 i6 Max | 485,662 | 485,662 |
| 理想 L9 Livis | 530,299 | 530,299 |

以上按单辆车、单次主画面统计，包含车身曲面细分与轮胎花纹，不重复计算阴影和镜像。三款车沿用原网格数据。林道的树根和花瓣、海岸的棕榈叶和潮线、街边店铺和雪松枝叶也加入了近景细节。

「优先 60 帧」默认开启。渲染器按负载调整内部像素数、平面反射的刷新间隔与抗锯齿方式，保留所选模型与贴图。在不支持后台线程的浏览器里，地形会提前分帧生成。打开「显示帧率」可查看实时帧率、内部尺寸，以及暂停或到达后的平均帧率和 P95 帧时。

在本机试一程　[精细档](https://never5and.github.io/forest-letters-mega/?v=210&route=forest&car=mega&quality=fine&fps=1)　·　[原模档](https://never5and.github.io/forest-letters-mega/?v=210&route=forest&car=mega&quality=original&fps=1)　·　[测试数据和适用范围](docs/性能测试.md)

在车内游玩前，请先停好车。公开测试使用桌面显卡和连屏视口，实际车机的帧率取决于设备和浏览器。

## 在另一台设备打开

用手机扫描下方二维码，或把[试玩链接](https://never5and.github.io/forest-letters-mega/?v=210)复制到支持 WebGL 2 的浏览器。二维码直接指向本项目的 GitHub Pages。

<a href="https://never5and.github.io/forest-letters-mega/?v=210"><img src="docs/play.png" width="153" height="153" alt="你的理想来信，请查收在线试玩二维码"></a>

## 构建

在线版需要 WebGL 2 和浏览器的流式 gzip 解压。离线版下载后可直接用桌面 Chrome 或 Edge 打开。若下载的是仓库源码，请在仓库根目录使用 Python 3.9 或更高版本构建。

```sh
python src/build.py
```

运行后打开 `src/你的理想来信，请查收.html`。要生成分资源加载的在线版，执行 `python src/build.py --web`，然后使用本地 HTTP 服务预览仓库根目录。

[源码结构](src/README.md)　·　[操作与工程说明](src/游玩与工程说明.md)　·　[模型、声音和素材来源](src/素材来源.md)　·　[初版与森林 Blender 工程](https://github.com/Never5and/forest-letters-mega/releases/tag/v1.0.0)

![抵达终点后展开的回信](docs/screenshots/06.jpg)

本项目是独立制作的 WebGL 2 游戏。品牌、车辆和第三方素材的权利归各自权利人所有。
