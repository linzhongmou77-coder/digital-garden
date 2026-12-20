# 数字庭院

双击 `启动.cmd`，浏览器会打开 <http://localhost:5173/>。用完关掉那个黑色窗口即可。不需要安装任何东西。

不要直接双击 `index.html`：浏览器不允许本地文件加载模块，页面会停在「正在打开庭院」。

## 在网上用

整个文件夹就是一个静态网站，放到 GitHub Pages 之类的地方即可，不需要构建。更新时把改动推送上去，网页下次联网打开就是新的；断网时用上次存下的版本。

iPad：用 Safari 打开网址，点「分享」→「添加到主屏幕」，之后都从主屏幕打开。主屏幕版和 Safari 里的数据是分开的，备份要在主屏幕版里导入。

## 目录

- `config/`：养分数值（`economy.js`）、图鉴（`species.js`）、推荐种植位置（`planting.js`）、建筑与水景（`objects.js`）、原设计的小径（`original-layout.js`）、场地与主轴（`scene.js`）
- `src/`：程序
- `assets/`：从 `reference/aerial.svg` 拆出来的底图和对象，由 `tools/split.ps1` 生成，不要手改
- `tests/`：测试
- `sw.js`、`manifest.webmanifest`：断网可用、添加到主屏幕

`reference/`（参考图原稿）和 `docs/`（截图）只留在本机，不上传。

## 数据和备份

数据只存在当前设备、当前浏览器里，清单下方可以导出和导入 JSON 备份。读不懂的旧存档会另存一份到 localStorage 的 `digital-garden-damaged`，不会直接丢掉。

## 加一个新品种

在 `config/species.js` 的 `SPECIES` 里加一段就行。以桃为例：

```js
{
  id: 'peach', name: '桃', cat: '花木', unlock: 950, cost: 20, stages: [40, 80, 120], root: 6,
  form: 'round', h: 80, w: 92, asp: 0.78, trunk: 6, deciduous: true,
  leaf: { spring: ['#5d7f42', '#7ba058', '#a6c67c'], summer: ['#3a5235', '#4c6a44', '#6f8f5c'], autumn: ['#a3481f', '#cf6a2c', '#ec9a4b'], winter: ['#3a5235', '#4c6a44', '#6f8f5c'] },
  bloom: [3, 4], flower: { style: 'mass', size: 1.6, count: 30 },
  variants: [{ id: 'pink', name: '粉', color: '#d05a7a', mass: ['#c27186', '#e59aad', '#f5c9d4'] }],
}
```

每个参数的意思写在该文件开头。改完打开 <http://localhost:5173/tests/plants.html> 看各阶段和四季的样子；加上 `?set=peach,pear` 只看某几种，`?set=forms` 看六种树形。通用函数画不好的，在 `src/plants-special.js`（植物）或 `src/ornaments.js`（小品、小动物）加一个函数，再用 `draw` 指定；小动物怎么动由 `move` 指定，动法在 `src/ambient.js`。

## 测试

- 一次跑完下面两套：打开 <http://localhost:5173/tests/run.html>
- 几何与摆放规则：打开 <http://localhost:5173/tests/>
- 操作回归：打开 <http://localhost:5173/?test>，在控制台运行
  `import('/tests/drive.js').then(m => m.run()).then(console.log)`。`?test` 使用独立存档，不会碰到你的庭院
- 拖动性能：打开 <http://localhost:5173/tests/perf.html>，加 `?plants=150` 可以先种满 150 株
