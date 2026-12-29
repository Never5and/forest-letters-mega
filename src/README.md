# 运行和构建

在仓库根目录使用 Python 3.9 或更高版本。构建只依赖标准库。网页游戏使用原生 WebGL 2 和 Web Audio。

| 操作 | 命令 |
| --- | --- |
| 生成离线版 `src/你的理想来信，请查收.html` | `python src/build.py` |
| 更新仓库根目录的在线版 `index.html` | `python src/build.py --web` |
| 验证在线版是否与当前源码一致 | `python src/build.py --web --check` |
| 本地预览在线版 | `python -m http.server 8000 --bind 127.0.0.1` |

启动预览服务后打开 [本地试玩](http://127.0.0.1:8000/)。在线版需要 HTTP 服务读取 `src/assets`，`src/index.html` 是模板。离线版把资源编入同一文件，直接打开即可。构建时按文件内容为资源生成版本号，资源相同时可以复用浏览器缓存。

## 代码索引

| 文件 | 内容 |
| --- | --- |
| `index.html`、`style.css`、`ui.js`、`garage.js`、`ride.css` | 控件、车型和地图、键盘、触屏、标准手柄与连屏布局 |
| `main.js`、`drive.js`、`audio.js` | 状态机、车辆运动、轮胎、运镜、拍照、签收和分轨声音 |
| `companions.js` | 绒毛、眼睛与十种帽子的模型和材质、候车点、四个车顶座位、跳跃、眨眼、挥手、倒影与跟拍镜头 |
| `letters.js`、`mail.js`、`mail.css` | 信件正文、随机抽取、邮戳、信匣与本地存档 |
| `loader.js`、`math.js`、`cars.js` | 压缩资源缓存、二进制网格、车身曲面细分、轮胎花纹、车型复用 |
| `workshop.js` | 后台生成地图、起点地形、光照数据和车身网格，按设备内存保留最近使用的场景数据 |
| `nature.js`、`maps.js`、`scene.js` | 路线、地形、森林、桥和木屋 |
| `world.js`、`geometry.js`、`coast.js`、`winter.js` | 地图生命周期、环境构件、海岸和雪岭 |
| `city.js`、`rail.js`、`studio.js`、`weather.js` | 城市建筑与店铺内景、霓虹、湿路、电车、雨雪 |
| `surface.js`、`materials.js` | 四轮扫掠、压痕图集、胎纹和地表形变 |
| `renderer.js`、`shaders.js`、`lighting.js`、`env.js` | 相机、材质、光照、逐帧街景反射、后处理和移轴 |
| `optimize.js`、`shade.js`、`hud.js` | 几何剔除、静态阴影、地形预载、时域抗锯齿、照片超采样和帧时统计 |

## 运行资源

`assets/bank.gz` 是自然扫描物件。`home.gz` 和 `full.gz` 分别包含 MEGA 的常规组件与原模增量，`i6.gz` 和 `livis.gz` 是另外两款车的独立资源。WebP 贴图、场景明信片与 MP3 音轨的出处见[素材来源](素材来源.md)。

两段短音效随页面打包。首次启用声音时，`ForestAudio` 解码并复用两个缓冲区。接车特写开始、越过 `LEAP_AT` 和首次触及 `LANDED_AT` 时，`RoadPals.progress` 分别触发发现铃音、起跳和落座。弹跳录音的落座段从 0.881 秒处开始。动作时刻由特写的计时器决定，因此在拍照或暂停期间，声音不会先于画面落地。

网格使用 gzip 封装。解压后的前四字节给出小端 JSON 描述长度，接着是 UTF-8 描述和二进制顶点、索引块。车辆顶点按 16 字节存储位置、八面体法线、UV、环境遮蔽和材质。大网格的分组给出基址和索引数。车轮相同字节的预测残差会在解包时逐字节还原，详见 `math.js` 的 `decodeFile`。

## 首页切换

每个组合的第一帧由游戏渲染器拍摄。文件名 `visitW012.webp` 中，W 表示横屏，三个数字依次是光照、路线、车型的索引。竖屏使用 P。启动时只为当前方向和光照准备 12 个预览。切换后，`homeLens` 根据屏幕宽高比计算实时相机视角和预览图的位置。

浏览器可用 Worker 时，`workshop.js` 在后台生成网格并把 ArrayBuffer 转交给主线程。缺少 Worker 时沿用同一套生成函数。模型几何与车牌按车型复用，纹理缓存超出预算时先释放闲置贴图。地图切换会重置天气、车辙与行程进度。快速连点时，只有最后一次选择能让游戏进入驾驶。
