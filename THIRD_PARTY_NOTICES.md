# 第三方声明

## 原始项目

- 名称：ijhub - 初中全科动态交互实验室 / Junior Interactive Hub
- 地址：https://github.com/zhangzhangfish1127/ijhub
- 作者：zhangzhangfish
- 在线站点：https://ijhub.ccwu.cc
- 许可证：**原仓库未提供 LICENSE 文件，也未在 GitHub 上声明许可证。**

本离线版复制并改造了该项目的网页内容、Canvas 实验代码、题库数据与图片资源。上述原始内容的权利归原作者所有，本仓库的 MIT 许可不适用于这些内容。请以原作者的声明为准；商业使用或对外分发前建议先取得原作者授权。

## 运行时依赖

- **Electron 22.3.27**（MIT License）：https://github.com/electron/electron
- **Chromium 108**（BSD-style License）：随 Electron 一并分发
- **Node.js**（MIT License）：随 Electron 一并分发

完整许可证文本可参考 Electron 发布包内的 `LICENSE` 文件。

## 本项目新增内容

以下文件由本封装项目编写，采用 MIT 许可：

- `app/main.js`
- `app/preload.js`
- `app/web/shared/local-sync.js`
- `app/web/offline.html`
- `scripts/build.py`
- `README.md`、`THIRD_PARTY_NOTICES.md`、`LICENSE`

对原站文件的改动仅限离线化适配：替换云端同步接口调用、修正 404 页绝对路径、补充 favicon 与离线说明入口。
