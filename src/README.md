# 重新生成离线游戏

这个包已包含运行所需资源。解压到任意目录，用 Python 3.9 或更高版本在该目录运行以下命令。

```sh
python build.py
```

将生成「林间来信.html」。这是无外部依赖的单文件，直接用桌面 Chrome 或 Edge 打开即可。修改源文件后重新运行相同命令。

## 文件索引

- index.html · style.css　界面结构、控件和横竖屏布局。index.html 是构建模板。
- math.js　相机与矩阵工具、网格解包和基础构形。
- nature.js　路线与高程、湿地、树木、花和菌菇原型。
- scene.js　物种分布、木屋、桥、灯、路牌、信件和蝴蝶。
- drive.js　轮胎接触、悬架、转向、车速、辅助和镜头编排。
- renderer.js · shaders.js　渲染管线、照明、阴影、反射、粒子和移轴后处理。
- main.js · ui.js　关卡流程、存档设置、输入设备、拍照和签收。
- audio.js　独立音轨、车速联动与循环衔接。
- assets/bank.gz　林下扫描物件的索引网格。
- assets/home.gz　MEGA 主车身、玻璃、车轮和简化部件。
- assets/full.gz　原模档的完整座舱、内层玻璃和四套车轮。
- assets/*.webp · assets/*.mp3　运行用纹理、法线、天空环境和四条声音轨。

自定义网格均以 GZip 封装。解压后前四个字节是小端 32 位 JSON 描述长度，之后是 UTF-8 描述与二进制顶点、索引块。读取逻辑见 math.js 中的 decodeFile。

本包用于编辑和构建浏览器游戏。独立的 Blender 工程、成片和原始工程文件未重复装入此包。材质来源见「素材来源.md」。
