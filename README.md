# 小明工作台 · 搞艺术的小明

「搞艺术的小明」的个人站。收录摄影、视频、接触印相播客、教学与在地活动、工具与实验。

[主站](https://ai-xiaomin.onrender.com/) · [镜像](https://smwswk.github.io/)

## 页面与维护

Render 与 GitHub Pages 都从 master 根目录发布静态文件。浏览器无需构建工具。

- 首页在 `index.html`。同步照片时 Hugo 会生成首页，请同时更新 `themes/hyde/layouts/index.html`。图库使用 `layouts/_default/photo.html` 和 `data/photos.json`。
- `projects/` 只收录 AI 项目与创作 Skill，`creator/` 是摄影系列，`photo/` 是单幅图库，`lit-visual/` 单列生成式图像。
- `video/` 和 `podcast/` 保存选集与原平台链接。节目署名以单集为准，项目统计需注明日期。
- `field/` 记录教学和线下项目。练习仅用已公开影像或虚构材料。创作与展览见 `about/`。网页、搜索索引、分享摘要及合作方案统一使用创作者署名。
- `tools/` 是工具目录，`ai-diagnostic/` 只在当前浏览器保存填写内容，`skill-store/` 只展示单独审核过的项目。
- `studio/` 是共享样式、行为、搜索目录与网页预览图。添加页面时同步 `studio/index-data.js` 和 `sitemap.xml`，更新资源时也更新页面引用的版本参数。全站搜索只读取静态目录。
- 保留各工具原有下载路径。不要将未审核的技能、私人材料、联系方式、收款信息、账号数据、密钥、内部路径、详细位置或操作环境写入站点。本站不提供个人咨询、代部署或定制服务。

## 本地检查

在仓库根目录运行

```sh
python3 -m unittest discover -s tests -p 'test_*.py'
python3 -m http.server 8027 --bind 127.0.0.1
```

打开 [本机首页](http://127.0.0.1:8027/)。同时检查小屏布局、键盘与触控翻页、分类、搜索、自测、下载、直达锚点。核对站内路径、公开署名与图像权利。只提交本次明确改动。经批准推送后，分别回读主站和镜像的 HTML、资源与移动端页面。
