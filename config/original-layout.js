// 参考图里的布局，「恢复原设计」用它。建筑和水景的原位就是 objects.js 里的 anchor。
export const ORIGINAL_PATHS = [
  { id: 'p-gate', width: 'main', material: 'slab', curve: false, nodes: [[947.6, 812.4], [917.7, 817.9], [904.3, 791.5], [788.1, 812.9], [731, 701]] },
  { id: 'p-pond', width: 'small', material: 'slab', curve: false, nodes: [[904.3, 791.5], [874.1, 732.4]] },
  { id: 'p-east', width: 'small', material: 'slab', curve: false, nodes: [[775.7, 618.9], [872.5, 601.1], [796.5, 452.2]] },
  { id: 'p-moon-east', width: 'small', material: 'slab', curve: false, nodes: [[804.6, 468.1], [899.6, 450.6]] },
  { id: 'p-west', width: 'small', material: 'slab', curve: false, nodes: [[622.7, 658.5], [526, 676.3], [388, 406], [356.3, 411.9]] },
  { id: 'p-north', width: 'small', material: 'slab', curve: false, nodes: [[796.5, 452.2], [444.6, 516.9]] },
  { id: 'p-hex', width: 'small', material: 'slab', curve: false, nodes: [[655.7, 478.1], [615.3, 398.9]] },
  { id: 'p-fall', width: 'small', material: 'slab', curve: false, nodes: [[550.2, 497.5], [543.2, 483.8]] },
  { id: 'p-side-gate', width: 'small', material: 'slab', curve: false, nodes: [[922.9, 564.1], [933.4, 562.2], [902.2, 500.9]] },
  { id: 'p-side-hall', width: 'small', material: 'slab', curve: false, nodes: [[925.7, 381.1], [919.3, 368.5]] },
];
export const ORIGINAL_PAVINGS = [
  { id: 'v-house', name: '主楼台基', material: 'slab', plain: true, points: [[787.8, 480.4], [851.4, 605], [541.7, 661.9], [478.1, 537.3]] },
  { id: 'v-front', name: '主楼前广场', material: 'slab', points: [[775.7, 618.9], [810.2, 686.4], [651.8, 715.5], [617.4, 648]] },
  { id: 'v-back', name: '后院铺地', material: 'slab', points: [[982, 370.8], [1035.9, 476.4], [923.3, 497.1], [869.4, 391.5]] },
];
