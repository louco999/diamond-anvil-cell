export type PartId =
  | 'cylinder-body'
  | 'piston'
  | 'seats'
  | 'diamonds'
  | 'gasket'
  | 'sample-chamber'
  | 'drive-screws';

export type PhaseState = 'Ambient' | 'Compressing' | 'Megabar' | 'LaserHot';
export type DriveMode = 'screw' | 'membrane';
export type MediumType = 'He' | 'Ne' | 'methanol-ethanol' | 'NaCl';

/** Three common teaching DAC architectures. */
export type CellType = 'symmetric' | 'merrill-bassett' | 'boehler-almax';

export interface PartInfo {
  id: PartId;
  name: string;
  nameZh: string;
  material: string;
  maxPressure: string;
  maxTemp: string;
  function: string;
  layer: number;
}

export const CELL_TYPE_INFO: Record<
  CellType,
  { name: string; nameZh: string; blurb: string; maxP: string }
> = {
  symmetric: {
    name: 'Symmetric piston-cylinder',
    nameZh: '对称活塞缸',
    blurb: '经典活塞缸：螺丝/膜片 → 活塞 → 座 → 对顶金刚石。稳定、通用。',
    maxP: '~100–200 GPa 量级（示意）',
  },
  'merrill-bassett': {
    name: 'Merrill–Bassett',
    nameZh: 'Merrill–Bassett 板式',
    blurb: '两块厚板 + 3–4 颗螺丝直接加压；结构简单，便携，光学通透好。',
    maxP: '常用于数十 GPa（示意）',
  },
  'boehler-almax': {
    name: 'Boehler–Almax seats',
    nameZh: 'Boehler–Almax 宽角座',
    blurb: '宽锥角支承座 + 大通光/通 X 光孔径；适合单晶衍射与激光加热。',
    maxP: '与砧面尺寸相关，可达百 GPa+',
  },
};

export const PART_CATALOG: Record<PartId, PartInfo> = {
  'cylinder-body': {
    id: 'cylinder-body',
    name: 'Body / Plates',
    nameZh: '壳体 / 加压板',
    material: '硬化钢 / 铍铜（非磁可选）',
    maxPressure: '约束载荷与光路',
    maxTemp: '室温（外壳）',
    function:
      '对称型为活塞缸壳体；Merrill–Bassett 为上下厚板；侧/轴向开光学窗对准底尖。',
    layer: 0,
  },
  piston: {
    id: 'piston',
    name: 'Piston',
    nameZh: '活塞',
    material: '硬化钢',
    maxPressure: '传递轴向载荷',
    maxTemp: '室温级',
    function: '对称活塞缸内滑动，把力传到上座与上金刚石。Merrill–Bassett 无独立活塞。',
    layer: 1,
  },
  seats: {
    id: 'seats',
    name: 'Backing Seats',
    nameZh: '支承座（Backing）',
    material: 'WC-Co 或硬化钢',
    maxPressure: '支撑金刚石台面',
    maxTemp: '激光加热时局部受热',
    function:
      '托住金刚石台面。Boehler–Almax 型锥孔极大，扩大 X 光/光学收集角。',
    layer: 2,
  },
  diamonds: {
    id: 'diamonds',
    name: 'Diamond Anvils (×2)',
    nameZh: '金刚石对顶砧 ×2',
    material: 'Ia / IIa 单晶金刚石',
    maxPressure: '台面/底尖尺寸决定，可达百 GPa+',
    maxTemp: '激光加热可达数千 K（局部）',
    function: '两颗金刚石底尖（culet）相对挤压；大台面承受座反力，小底尖放大压强。',
    layer: 3,
  },
  gasket: {
    id: 'gasket',
    name: 'Metal Gasket',
    nameZh: '金属垫片',
    material: 'Re / 不锈钢 / Be / W',
    maxPressure: '预压后形成样品腔壁',
    maxTemp: '随腔体',
    function: '预压出印痕后钻中心孔，夹在两底尖之间形成密封样品腔。',
    layer: 4,
  },
  'sample-chamber': {
    id: 'sample-chamber',
    name: 'Sample + Medium + Ruby',
    nameZh: '样品 · 传压介质 · 红宝石',
    material: '样品 + He/Ne/醇油/盐 + Cr³⁺:Al₂O₃',
    maxPressure: '腔体可达数十–百 GPa',
    maxTemp: '激光加热或电阻加热',
    function: '样品与传压介质同腔；红宝石 R1 荧光按 Mao 标尺标定压强（教学示意）。',
    layer: 5,
  },
  'drive-screws': {
    id: 'drive-screws',
    name: 'Drive Screws + Plates',
    nameZh: '加压螺丝与力板',
    material: '硬化钢螺丝 + 钢/铍铜力板',
    maxPressure: '总载荷 → 台面 → 底尖压强',
    maxTemp: '室温操作（激光加热在样品）',
    function:
      '拧紧 4 颗驱动螺丝，夹紧上下力板与支承座，把力传到金刚石台面；底尖放大为 GPa 级压强（Almax / M–B 经典方式）。',
    layer: 0,
  },
};
