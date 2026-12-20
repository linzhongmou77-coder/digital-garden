// 图鉴。加一个新品种 = 在 SPECIES 里加一段；画法由 src/plants.js 根据这些参数生成。
//
// 通用参数
//   id / name / cat      编号、名字、分类（CATEGORIES 之一）
//   unlock               累计养分达到多少解锁，0 为一开始就有
//   cost                 种下要花的养分
//   stages               长到 小树 / 成树 / 开花 各需要多少养分；不写表示不需要生长（小品）
//   root                 根部大小，只用来画选中圈和池中留边，不影响陆地上能种多密
// 形态与颜色（通用绘制函数用）
//   form                 round 圆 / umbrella 伞 / tower 塔 / weeping 垂枝 / clump 丛生 / vine 藤本
//   h, w                 成年高度、冠幅；asp 树冠高宽比（默认 1）；trunk 树干粗细
//   leaf                 叶色 [暗, 中, 亮]，可以只写一组，也可以按 spring/summer/autumn/winter 分写
//   deciduous            落叶树，冬天只剩枝条
//   bloom                开花月份
//   flower               { style: 'dot' 点缀 | 'mass' 满树 | 'ball' 大花球 | 'branch' 先花后叶、开在枝头, size, count }
//   variants             花色变体 { id, name, color, color2?, mass?: [暗, 中, 亮] }
//   fruit                { months, color, size, count }
// 特殊画法
//   pads                 造型松的云片 [左右, 高低, 大小]（niwaki 用）
//   draw                 指定 src/plants-special.js 里的函数名，其余参数原样传给它
//   stageNames           四个阶段的名字，默认 幼苗/小树/成树/开花
//   habitat: 'water'     只能种在水面
//   onPaving: true       可以摆在铺地上（小品）

export const CATEGORIES = ['花木', '乔木与观叶', '水生', '小品', '小动物'];
export const STAGE_NAMES = ['幼苗', '小树', '成树', '开花'];

// 常用叶色，几种植物共用
const G_SUMMER = ['#3a5235', '#4c6a44', '#6f8f5c'];
const GREEN = { // 常绿
  deep: { spring: ['#2f5132', '#41693f', '#678d5a'], summer: ['#294a2d', '#3a5f3b', '#557b52'], autumn: ['#294a2d', '#3a5f3b', '#557b52'], winter: ['#26432a', '#345636', '#4d714c'] },
  mid: { spring: ['#436237', '#5e8349', '#8cae68'], summer: G_SUMMER, autumn: G_SUMMER, winter: ['#364d32', '#46613e', '#658253'] },
};
const fall = autumn => ({ spring: ['#5d7f42', '#7ba058', '#a6c67c'], summer: G_SUMMER, autumn, winter: autumn });
const LEAF = { yellow: fall(['#93802f', '#b8a240', '#d8c566']), orange: fall(['#a3481f', '#cf6a2c', '#ec9a4b']) }; // 落叶，按秋色分
const LEAFY = ['幼苗', '小树', '成树', '茂盛']; // 不看花的树

export const SPECIES = [
  // ---- 一开始就有 ----
  {
    id: 'camellia', name: '山茶', cat: '花木', unlock: 0, cost: 10, stages: [20, 40, 60], root: 5,
    form: 'round', h: 47, w: 37, trunk: 3.2,
    leaf: { spring: ['#2b4d2d', '#3d6841', '#63895a'], summer: ['#264429', '#355a3a', '#4f7550'], autumn: ['#264429', '#355a3a', '#4f7550'], winter: ['#233f28', '#305337', '#496e4c'] },
    bloom: [12, 1, 2, 3], flower: { style: 'dot', size: 2, count: 26 },
    variants: [
      { id: 'red', name: '正红', color: '#c92f3d' },
      { id: 'pink', name: '粉', color: '#e58aa0' },
      { id: 'white', name: '白', color: '#f6f1e6' },
      { id: 'mixed', name: '红白', color: '#c92f3d', color2: '#f6e9e4' },
    ],
  },
  {
    id: 'osmanthus', name: '桂花', cat: '花木', unlock: 0, cost: 15, stages: [30, 60, 90], root: 5,
    form: 'round', h: 46, w: 35, trunk: 2.6,
    leaf: { spring: ['#3f5a36', '#587a47', '#83a463'], summer: ['#3a5235', '#4c6a44', '#6f8f5c'], autumn: ['#3a5235', '#4c6a44', '#6f8f5c'], winter: ['#354b33', '#445f40', '#637f56'] },
    bloom: [9, 10], flower: { style: 'dot', size: 1.15, count: 90 },
    variants: [
      { id: 'gold', name: '金桂', color: '#eebb3c' },
      { id: 'silver', name: '银桂', color: '#f4ebbd' },
      { id: 'orange', name: '丹桂', color: '#e2762c' },
    ],
  },
  {
    id: 'bamboo', name: '竹丛', cat: '乔木与观叶', unlock: 0, cost: 10, stages: [15, 30, 45], root: 9,
    draw: 'bamboo', h: 58, w: 36, stageNames: ['新笋', '疏竹', '成丛', '茂密'], sprout: [3, 4, 5],
    leaf: { spring: ['#5f7f44', '#7da356', '#a2c272'], summer: ['#557241', '#6e8f4e', '#8fae66'], autumn: ['#5c7340', '#7d914d', '#a3ac64'], winter: ['#4f6a40', '#67854c', '#839f62'] },
    variants: [
      { id: 'green', name: '青竹', color: '#6c8a4a' },
      { id: 'purple', name: '紫竹', color: '#4d3f49' },
      { id: 'golden', name: '黄金竹', color: '#c9a646' },
    ],
  },
  {
    id: 'lantern', name: '石灯', cat: '小品', unlock: 0, cost: 30, root: 5, onPaving: true,
    draw: 'lantern', h: 27, w: 16,
    variants: [{ id: 'plain', name: '灰石', color: '#8f8b80' }, { id: 'moss', name: '苔石', color: '#8f8b80', color2: '#6f8a55' }],
  },
  {
    id: 'stone', name: '景观石', cat: '小品', unlock: 0, cost: 20, root: 9, onPaving: true,
    draw: 'stone', h: 15, w: 26,
    variants: [{ id: 'grey', name: '青石', color: '#9d998e' }, { id: 'ochre', name: '黄石', color: '#b59b70' }, { id: 'moss', name: '苔石', color: '#8f9083', color2: '#6f8a55' }],
  },

  // ---- 花木 ----
  {
    id: 'sasanqua', name: '茶梅', cat: '花木', unlock: 150, cost: 10, stages: [20, 40, 60], root: 6,
    form: 'clump', h: 29, w: 40, trunk: 2.4, leaf: GREEN.deep,
    bloom: [10, 11, 12, 1], flower: { style: 'dot', size: 2, count: 24 },
    variants: [{ id: 'rose', name: '玫红', color: '#dc5c86' }, { id: 'red', name: '红', color: '#c8324a' }, { id: 'white', name: '白', color: '#f7efe8' }],
  },
  {
    id: 'crabapple', name: '海棠', cat: '花木', unlock: 400, cost: 20, stages: [35, 70, 105], root: 5,
    form: 'round', h: 66, w: 56, asp: 0.88, trunk: 4, deciduous: true, leaf: LEAF.yellow,
    bloom: [3, 4], flower: { style: 'mass', size: 1.6, count: 30 }, fruit: { months: [9, 10], color: '#c8452f', size: 1.5, count: 18 },
    variants: [{ id: 'pink', name: '粉', color: '#d9637f', mass: ['#cf8497', '#efb3bf', '#fbdde1'] }, { id: 'red', name: '红', color: '#a82c48', mass: ['#a94460', '#d3687f', '#eb9cab'] }],
  },
  {
    id: 'plum', name: '梅花', cat: '花木', unlock: 700, cost: 20, stages: [35, 70, 105], root: 5,
    form: 'umbrella', h: 58, w: 62, trunk: 4.6, deciduous: true, leaf: LEAF.yellow,
    bloom: [1, 2], flower: { style: 'branch', size: 1.9, count: 78 },
    variants: [{ id: 'pink', name: '粉', color: '#e88ba5', color2: '#f4bccb' }, { id: 'red', name: '红', color: '#c9304e', color2: '#df6079' }, { id: 'white', name: '白', color: '#fbf8f0', color2: '#e8efdc' }],
  },
  {
    id: 'peach', name: '桃', cat: '花木', unlock: 950, cost: 25, stages: [40, 80, 120], root: 6,
    form: 'round', h: 100, w: 106, asp: 0.78, trunk: 6, deciduous: true, leaf: LEAF.orange,
    bloom: [3, 4], flower: { style: 'mass', size: 1.7, count: 34 }, fruit: { months: [6, 7], color: '#ee9470', size: 2.6, count: 16 },
    variants: [{ id: 'pink', name: '粉', color: '#d05a7a', mass: ['#c27186', '#e59aad', '#f5c9d4'] }, { id: 'red', name: '绯红', color: '#8f1f3c', mass: ['#a53a55', '#cf5a72', '#e892a0'] }, { id: 'white', name: '白', color: '#e9a9b4', mass: ['#cdc6c0', '#f0e9e4', '#fdfaf7'] }],
  },
  {
    id: 'azalea', name: '杜鹃', cat: '花木', unlock: 1200, cost: 10, stages: [20, 40, 60], root: 6,
    form: 'clump', h: 22, w: 38, trunk: 2, leaf: GREEN.mid,
    bloom: [4, 5], flower: { style: 'dot', size: 1.8, count: 62 },
    variants: [{ id: 'magenta', name: '紫红', color: '#cf4f8d', color2: '#e58ab5' }, { id: 'red', name: '红', color: '#d8433f', color2: '#ea7a68' }, { id: 'white', name: '白', color: '#fbf6f2' }],
  },
  {
    id: 'hydrangea', name: '绣球', cat: '花木', unlock: 1500, cost: 15, stages: [20, 45, 70], root: 6,
    form: 'clump', h: 26, w: 40, trunk: 2, deciduous: true, leaf: LEAF.yellow,
    bloom: [6, 7], flower: { style: 'ball', size: 4.6, count: 13 },
    variants: [{ id: 'blue', name: '蓝', color: '#7492cf', color2: '#8fa9dc' }, { id: 'pink', name: '粉', color: '#dd8fae', color2: '#e9aec4' }, { id: 'violet', name: '紫', color: '#9a80c4', color2: '#b19bd4' }, { id: 'white', name: '白', color: '#f3f3e6', color2: '#e6ecd6' }],
  },
  {
    id: 'pear', name: '梨', cat: '花木', unlock: 1800, cost: 25, stages: [40, 80, 120], root: 6,
    form: 'round', h: 80, w: 80, asp: 0.72, trunk: 5.4, deciduous: true, leaf: LEAF.orange,
    bloom: [3, 4], flower: { style: 'mass', size: 1.6, count: 20 }, fruit: { months: [8, 9], color: '#dcb95c', size: 2.6, count: 13 },
    variants: [{ id: 'white', name: '白', color: '#9bb07a', mass: ['#c6cabb', '#ecebdf', '#fdfdf9'] }],
  },
  {
    id: 'rose', name: '月季', cat: '花木', unlock: 2100, cost: 10, stages: [20, 40, 60], root: 5,
    form: 'clump', h: 25, w: 30, trunk: 1.8, deciduous: true, leaf: LEAF.yellow,
    bloom: [4, 5, 6, 7, 8, 9, 10, 11], flower: { style: 'ball', size: 2.7, count: 11 },
    variants: [{ id: 'red', name: '红', color: '#c93446' }, { id: 'pink', name: '粉', color: '#ea9cac' }, { id: 'yellow', name: '黄', color: '#efc552' }, { id: 'white', name: '白', color: '#f8f3e8' }],
  },
  {
    id: 'wintersweet', name: '腊梅', cat: '花木', unlock: 2500, cost: 20, stages: [30, 60, 90], root: 5,
    form: 'round', h: 50, w: 44, asp: 0.95, trunk: 3, deciduous: true, leaf: LEAF.yellow,
    bloom: [12, 1, 2], flower: { style: 'branch', size: 1.5, count: 66 },
    variants: [{ id: 'plain', name: '素心', color: '#efc93f', color2: '#f6df83' }, { id: 'red', name: '红心', color: '#e9bb3a', color2: '#b0603c' }],
  },
  {
    id: 'magnolia', name: '玉兰', cat: '花木', unlock: 2900, cost: 25, stages: [40, 80, 120], root: 5,
    form: 'round', h: 84, w: 52, asp: 1.2, trunk: 4.4, deciduous: true, leaf: LEAF.yellow,
    bloom: [2, 3], flower: { style: 'branch', size: 3, count: 34 },
    variants: [{ id: 'white', name: '白', color: '#fbf8ee', color2: '#efe9da' }, { id: 'purple', name: '紫', color: '#b5719f', color2: '#d3a1c2' }],
  },
  {
    id: 'cherry', name: '樱花', cat: '花木', unlock: 3300, cost: 30, stages: [45, 90, 135], root: 6,
    form: 'umbrella', h: 82, w: 100, trunk: 6, deciduous: true, leaf: LEAF.orange,
    bloom: [3, 4], flower: { style: 'mass', size: 1.4, count: 46 },
    variants: [{ id: 'pale', name: '淡粉', color: '#e6a3b5', mass: ['#d9b3bb', '#f4d9de', '#fff3f3'] }, { id: 'pink', name: '重瓣粉', color: '#cf6d8d', mass: ['#cb8aa0', '#ecb0c1', '#f9d7de'] }],
  },
  {
    id: 'pomegranate', name: '石榴', cat: '花木', unlock: 3700, cost: 20, stages: [35, 70, 105], root: 5,
    form: 'round', h: 54, w: 46, asp: 0.95, trunk: 3.4, deciduous: true, leaf: LEAF.yellow,
    bloom: [5, 6], flower: { style: 'dot', size: 2, count: 24 }, fruit: { months: [9, 10], color: '#c9472f', size: 3, count: 10 },
    variants: [{ id: 'red', name: '火红', color: '#e44a2b' }, { id: 'white', name: '白', color: '#f7f0dc' }],
  },
  {
    id: 'peony', name: '牡丹', cat: '花木', unlock: 4200, cost: 20, stages: [30, 60, 90], root: 6,
    form: 'clump', h: 23, w: 36, trunk: 2, deciduous: true, leaf: LEAF.yellow,
    bloom: [4, 5], flower: { style: 'ball', size: 4.4, count: 8 },
    variants: [{ id: 'pink', name: '粉', color: '#e78fae', color2: '#f2b6c8' }, { id: 'crimson', name: '魏紫', color: '#a62c5e', color2: '#c04f7c' }, { id: 'yellow', name: '姚黄', color: '#efd584', color2: '#f6e5ab' }, { id: 'white', name: '白', color: '#faf4ee' }],
  },

  // ---- 乔木与观叶 ----
  {
    id: 'banana', name: '芭蕉', cat: '乔木与观叶', unlock: 550, cost: 15, stages: [20, 40, 60], root: 7,
    draw: 'banana', h: 54, w: 56, stageNames: ['新芽', '展叶', '成株', '舒展'],
    leaf: { spring: ['#5d8a40', '#78a650', '#9cc56c'], summer: ['#5d8a40', '#6f9a4a', '#83ad58'], autumn: ['#748a42', '#8f9f4e', '#b3b565'], winter: ['#7c7a48', '#98905a', '#b3a773'] },
  },
  {
    id: 'maple', name: '红枫', cat: '乔木与观叶', unlock: 1050, cost: 20, stages: [35, 70, 105], root: 5, stageNames: LEAFY,
    form: 'umbrella', h: 56, w: 62, trunk: 3.8, deciduous: true,
    leaf: { spring: ['#8f3230', '#b94b40', '#dc7d62'], summer: ['#713a35', '#934c40', '#b56f57'], autumn: ['#9b2a20', '#cd412d', '#f07f50'], winter: ['#9b2a20', '#cd412d', '#f07f50'] },
  },
  {
    id: 'loquat', name: '枇杷', cat: '乔木与观叶', unlock: 2300, cost: 20, stages: [35, 70, 105], root: 5,
    form: 'round', h: 62, w: 52, asp: 0.92, trunk: 4, leaf: GREEN.mid,
    bloom: [11, 12], flower: { style: 'dot', size: 1.3, count: 50 }, fruit: { months: [5, 6], color: '#eea63a', size: 2.1, count: 30 },
    variants: [{ id: 'white', name: '白', color: '#f1ead2' }],
  },
  {
    id: 'willow', name: '垂柳', cat: '乔木与观叶', unlock: 2700, cost: 25, stages: [45, 90, 135], root: 6, stageNames: LEAFY,
    form: 'weeping', h: 94, w: 84, trunk: 6, deciduous: true,
    leaf: { spring: ['#7fa04c', '#9dbe62', '#c2da8a'], summer: ['#587a41', '#739653', '#95b571'], autumn: ['#9a9238', '#bcb14c', '#d8cf74'], winter: ['#9a9238', '#bcb14c', '#d8cf74'] },
  },
  {
    id: 'ginkgo', name: '银杏', cat: '乔木与观叶', unlock: 3500, cost: 30, stages: [50, 100, 150], root: 6, stageNames: LEAFY,
    form: 'tower', h: 112, w: 58, trunk: 5, deciduous: true,
    leaf: { spring: ['#6d8f45', '#8bb05c', '#b1cf82'], summer: ['#4d6f3b', '#668b4c', '#88a967'], autumn: ['#c28a1d', '#e6b330', '#f8da6b'], winter: ['#c28a1d', '#e6b330', '#f8da6b'] },
  },
  {
    id: 'podocarpus', name: '罗汉松', cat: '乔木与观叶', unlock: 4600, cost: 30, stages: [40, 80, 120], root: 6, stageNames: LEAFY,
    draw: 'niwaki', h: 58, w: 52, pads: [[-0.46, 0.4, 0.5], [0.5, 0.52, 0.46], [-0.4, 0.68, 0.42], [0.3, 0.8, 0.42], [-0.06, 0.95, 0.4]],
    leaf: { spring: ['#3f5d34', '#5a7d45', '#86a862'], summer: ['#31502f', '#47693d', '#678a55'], autumn: ['#31502f', '#47693d', '#678a55'], winter: ['#2d492d', '#405f39', '#5c7c4d'] },
  },
  {
    id: 'blackpine', name: '黑松', cat: '乔木与观叶', unlock: 5200, cost: 35, stages: [45, 90, 135], root: 6, stageNames: LEAFY,
    draw: 'niwaki', h: 62, w: 78, pads: [[-0.62, 0.5, 0.42], [0.6, 0.6, 0.42], [-0.22, 0.76, 0.4], [0.24, 0.95, 0.46]],
    leaf: ['#24392b', '#34503d', '#4b6a52'],
  },

  // ---- 水生 ----
  {
    id: 'waterlily', name: '睡莲', cat: '水生', unlock: 850, cost: 10, stages: [15, 30, 45], root: 5, habitat: 'water',
    draw: 'waterlily', h: 8, w: 30, bloom: [5, 6, 7, 8, 9],
    leaf: { spring: ['#4c7a48', '#659658', '#8ab474'], summer: ['#40693c', '#4f7a43', '#74995c'], autumn: ['#6b6f3a', '#83864a', '#a39d60'], winter: ['#6f6444', '#877a55', '#a0926b'] },
    variants: [{ id: 'pink', name: '粉', color: '#ea9db8' }, { id: 'white', name: '白', color: '#fbf8f2' }, { id: 'yellow', name: '黄', color: '#f3d871' }],
  },
  {
    id: 'sweetflag', name: '菖蒲', cat: '水生', unlock: 1650, cost: 10, stages: [15, 30, 45], root: 4, habitat: 'water',
    draw: 'sweetflag', h: 28, w: 20, bloom: [5, 6],
    leaf: { spring: ['#5d8a4a', '#78a65c', '#9cc57c'], summer: ['#4c7540', '#638f50', '#84ab68'], autumn: ['#7d8040', '#989851', '#b5ae6b'], winter: ['#85774c', '#9c8d5e', '#b3a577'] },
    variants: [{ id: 'violet', name: '紫', color: '#7d64b8' }, { id: 'yellow', name: '黄', color: '#efc93f' }],
  },
  {
    id: 'lotus', name: '荷花', cat: '水生', unlock: 3100, cost: 20, stages: [25, 50, 75], root: 6, habitat: 'water',
    draw: 'lotus', h: 32, w: 40, bloom: [6, 7, 8],
    leaf: { spring: ['#55824f', '#6f9d62', '#98bf83'], summer: ['#437046', '#588a54', '#80ac70'], autumn: ['#7c6f3f', '#968652', '#b09f6a'], winter: ['#6f5f45', '#87755a', '#9c8a6c'] },
    variants: [{ id: 'pink', name: '粉', color: '#ec8fae', color2: '#f8cbd8' }, { id: 'white', name: '白', color: '#f4f1e6', color2: '#fffdf8' }],
  },

  // ---- 小品 ----（onPaving：可以摆在铺地上；span：沿主轴方向的半长）
  {
    id: 'steppingstone', name: '汀步石', cat: '小品', unlock: 100, cost: 5, root: 6, onPaving: true, flat: true, draw: 'steppingstone',
    variants: [{ id: 'a', name: '纵向三块', axis: 'a', color: '#ddd6c6' }, { id: 'b', name: '横向三块', axis: 'b', color: '#ddd6c6' }, { id: 'one', name: '单块', color: '#ddd6c6' }],
  },
  {
    id: 'flowerpot', name: '花盆', cat: '小品', unlock: 200, cost: 8, root: 4, onPaving: true, draw: 'flowerpot',
    leaf: { spring: ['#436237', '#5e8349', '#8cae68'], summer: ['#3a5235', '#4c6a44', '#6f8f5c'], autumn: ['#4a5a36', '#667a47', '#8c9c62'], winter: ['#44513a', '#5b694c', '#7b8868'] },
    bloom: [3, 4, 5, 6, 7, 8, 9, 10, 11],
    variants: [{ id: 'red', name: '红', color: '#d1453f' }, { id: 'yellow', name: '黄', color: '#efbf45' }, { id: 'purple', name: '紫', color: '#9272bd' }, { id: 'white', name: '白', color: '#f7f2e8' }],
  },
  {
    id: 'fence', name: '竹篱', cat: '小品', unlock: 350, cost: 8, root: 4, onPaving: true, draw: 'fence', span: 20,
    variants: [{ id: 'a', name: '纵向', axis: 'a', color: '#b3a462' }, { id: 'b', name: '横向', axis: 'b', color: '#b3a462' }],
  },
  {
    id: 'bench', name: '木长凳', cat: '小品', unlock: 600, cost: 20, root: 6, onPaving: true, draw: 'bench', span: 12,
    variants: [{ id: 'b', name: '横向', axis: 'b', color: '#a9835a' }, { id: 'a', name: '纵向', axis: 'a', color: '#a9835a' }],
  },
  { id: 'tableset', name: '石桌凳', cat: '小品', unlock: 1000, cost: 30, root: 11, onPaving: true, draw: 'tableset' },
  {
    id: 'lotusvat', name: '荷花缸', cat: '小品', unlock: 1600, cost: 25, root: 8, onPaving: true, draw: 'lotusvat', bloom: [6, 7, 8],
    leaf: { spring: ['#55824f', '#6f9d62', '#98bf83'], summer: ['#437046', '#588a54', '#80ac70'], autumn: ['#7c6f3f', '#968652', '#b09f6a'], winter: ['#6f5f45', '#87755a', '#9c8a6c'] },
    variants: [{ id: 'pink', name: '粉', color: '#ec8fae', color2: '#f8cbd8' }, { id: 'white', name: '白', color: '#f4f1e6', color2: '#fffdf8' }],
  },
  { id: 'shishi', name: '惊鹿', cat: '小品', unlock: 2400, cost: 35, root: 9, onPaving: true, draw: 'shishi', move: 'tip' },
  {
    id: 'taihu', name: '太湖石', cat: '小品', unlock: 3600, cost: 45, root: 12, onPaving: true, draw: 'taihu',
    variants: [{ id: 'grey', name: '青灰', color: '#a6a59c', color2: '#8a897f' }, { id: 'warm', name: '暖灰', color: '#b8ac98', color2: '#998c78' }],
  },

  // ---- 小动物 ----（anywhere：绿地、小径、铺地都能待；pond：只能养在这个水池；under：游在桥下）
  // move 动法见 src/ambient.js；seen 哪几个月出现，不写就是全年
  { id: 'sparrow', name: '麻雀', cat: '小动物', unlock: 250, cost: 15, root: 4, anywhere: true, draw: 'sparrow', move: 'hop' },
  {
    id: 'butterfly', name: '蝴蝶', cat: '小动物', unlock: 500, cost: 15, root: 2, anywhere: true, draw: 'butterfly', move: 'flutter', seen: [3, 4, 5, 6, 7, 8, 9, 10],
    variants: [{ id: 'white', name: '白', color: '#fbf8ee', color2: '#a9a796' }, { id: 'yellow', name: '黄', color: '#f3cf55', color2: '#8a6a22' }, { id: 'blue', name: '蓝', color: '#7fb0de', color2: '#2f4a73' }],
  },
  {
    id: 'koi', name: '锦鲤', cat: '小动物', unlock: 800, cost: 20, root: 4, habitat: 'water', pond: 'koi-pond', under: true, draw: 'koi', move: 'swim',
    variants: [{ id: 'kohaku', name: '红白', color: '#f7f2e8', color2: '#e2542f' }, { id: 'orange', name: '橙', color: '#ee7f35' }, { id: 'gold', name: '金', color: '#f2c24a' }, { id: 'ink', name: '墨', color: '#4a4d52', color2: '#e8e4da' }],
  },
  {
    id: 'cat', name: '猫', cat: '小动物', unlock: 1300, cost: 40, root: 5, anywhere: true, draw: 'cat', move: 'tail',
    variants: [{ id: 'orange', name: '橘猫', color: '#e7a155', color2: '#c27a2f', stripes: true }, { id: 'calico', name: '三花', color: '#f7f1e4', color2: '#e09a4a', color3: '#4a4540', belly: '#fffaf0' }, { id: 'grey', name: '灰狸', color: '#9b9a94', color2: '#6f6e69', stripes: true }, { id: 'black', name: '黑猫', color: '#45423f', belly: '#5a5652' }],
  },
  { id: 'ducks', name: '鸳鸯', cat: '小动物', unlock: 2200, cost: 35, root: 7, habitat: 'water', pond: 'koi-pond', draw: 'ducks', move: 'drift' },
  { id: 'turtle', name: '乌龟', cat: '小动物', unlock: 3000, cost: 30, root: 5, habitat: 'water', pond: 'koi-pond', draw: 'turtle', move: 'peek' },
  { id: 'egret', name: '白鹭', cat: '小动物', unlock: 5000, cost: 50, root: 5, anywhere: true, draw: 'egret', move: 'dip' },
];
