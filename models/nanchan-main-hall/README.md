# 南禅寺大殿

山西五台的唐代木构大殿。14,165 个可选部件包括檐柱、铺作、梁架、屋面和佛坛彩塑。

## 查看与建模

[model.glb](model.glb) 可直接导入 Blender 或其他支持 glTF 2.0 的应用。用桌面浏览器打开本目录的 [index.html](index.html) 可离线运行 Three.js 模型，选择、移动或分层观察构件。点击“导出模型”可另存浏览器中当前可见构件。仓库内的 GLB 来自下述 Blender 导出流程。

建筑参数与几何源码在 [assets](assets/) 目录，主要文件为 contract.js、timber.js、roof.js、interior.js。修改后刷新页面可查看重建的模型。

## 来源与许可

构件、基色和浏览器中的木纹由程序生成。模型依据张荣等对柱网、材分与像设布局的研究，以及项目记录的实景观察。隐蔽榫接和局部尺寸含推定。[文献资料](https://doi.org/10.12329/20969368.2022.02001)

原创三维模型以 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 提供，原创程序采用 MIT。随附的 Three.js r128 和配套控制器、导出器的版权与许可见 [THREE-LICENSE.txt](assets/vendor/THREE-LICENSE.txt)。

## 在 Blender 中重新生成

在本目录运行以下命令，需要 Node.js 18 或更高版本及带 glTF 插件的 Blender 5.2。macOS 使用 Blender 应用包内的 `Contents/MacOS/Blender` 代替 `blender`。

```sh
node tools/model-data.cjs
blender --background --factory-startup --python tools/export_blender.py -- --out build
```

第一步从网页的同一组几何与参数生成构件数据。第二步在原位装配状态导出 `build/Nanchan_Hall_Editable.glb`，并写入带展开控制器的 `.blend` 工程。网页导出器使用 Three.js，独立 GLB 使用 Blender，它们的节点层级、网格复用和材质表达有所不同。
