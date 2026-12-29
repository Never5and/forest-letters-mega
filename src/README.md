# 运行和构建

在仓库根目录使用 Python 3.9 或更高版本。构建只依赖标准库。网页游戏使用原生 WebGL 2 和 Web Audio。

| 操作 | 命令 |
| --- | --- |
| 生成离线版 `src/你的理想来信，请查收.html` | `python src/build.py` |
| 更新仓库根目录的在线版 `index.html` | `python src/build.py --web` |
| 验证在线版是否与当前源码一致 | `python src/build.py --web --check` |
| 本地预览在线版 | `python -m http.server 8000 --bind 127.0.0.1` |

启动预览服务后打开 [本地试玩](http://127.0.0.1:8000/)。在线版需要 HTTP 服务读取 `src/assets`，`src/index.html` 是模板。离线版把资源编入同一文件，直接打开即可。构建时按文件内容为资源生成版本号，换车和换地图使用同一套加载逻辑。

## 代码索引

| 文件 | 内容 |
| --- | --- |
| `index.html`、`style.css`、`ui.js`、`garage.js` | 控件、车型和地图、键盘、触屏、标准手柄与连屏布局 |
| `main.js`、`drive.js`、`audio.js` | 状态机、车辆运动、轮胎、运镜、拍照、签收和分轨声音 |
| `companions.js` | 绒毛、眼睛与十种帽子的模型和材质、道路编队、跳跃、眨眼、摆手、倒影与角色特写 |
| `letters.js`、`mail.js`、`mail.css` | 信件正文、随机抽取、邮戳、信匣与本地存档 |
| `loader.js`、`math.js`、`cars.js` | 按路线加载、二进制网格、车身曲面细分与轮胎花纹 |
| `nature.js`、`maps.js`、`scene.js` | 路线、地形、森林、桥和木屋 |
| `world.js`、`geometry.js`、`coast.js`、`winter.js` | 地图生命周期、环境构件、海岸和雪岭 |
| `city.js`、`rail.js`、`studio.js`、`weather.js` | 城市建筑与店铺内景、霓虹、湿路、电车、雨雪 |
| `surface.js`、`materials.js` | 四轮扫掠、压痕图集、胎纹和地表形变 |
| `renderer.js`、`shaders.js`、`lighting.js`、`env.js` | 相机、材质、光照、逐帧街景反射、后处理和移轴 |
| `optimize.js`、`shade.js`、`hud.js` | 几何剔除、静态阴影、地形预载、时域抗锯齿、照片超采样和帧时统计 |

## 运行资源

`assets/bank.gz` 是自然扫描物件。`home.gz` 和 `full.gz` 分别包含 MEGA 的常规组件与原模增量，`i6.gz` 和 `livis.gz` 是另外两款车的独立资源。WebP 贴图、场景明信片与 MP3 音轨的出处见[素材来源](素材来源.md)。

网格使用 gzip 封装。解压后的前四字节给出小端 JSON 描述长度，接着是 UTF-8 描述和二进制顶点、索引块。车辆顶点按 16 字节存储位置、八面体法线、UV、环境遮蔽和材质。大网格的分组给出基址和索引数。车轮相同字节的预测残差会在解包时逐字节还原，详见 `math.js` 的 `decodeFile`。
