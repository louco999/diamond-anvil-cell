export type ThemeMode = 'paper' | 'dark';
export type LangMode = 'en' | 'bilingual';
export type ViewMode = 'studio' | 'cad';
export type CutawayMode = 'none' | 'quarter' | 'half';
export type SeatType = 'boehler-almax' | 'standard-flat';
export type CuletType = '300-flat' | '150-300-bevel' | '50-300-megabar';
export type MediumType = 'He' | 'Ne' | 'MeOH-EtOH' | 'NaCl' | 'KCl';
export type RubyScaleId = 'ruby2020' | 'mao1986' | 'dewaele2008';
export type CameraProjection = 'perspective' | 'orthographic';

export type CameraPresetId =
  | 'cutaway-34'
  | 'full-cell'
  | 'culet-core'
  | 'cross-section'
  | 'exploded'
  | 'axial-optical';

export type PartId =
  | 'cell-body'
  | 'piston'
  | 'drive-screws'
  | 'belleville'
  | 'wc-seats'
  | 'diamonds'
  | 'gasket'
  | 'sample-chamber'
  | 'ruby'
  | 'laser-beams'
  | 'xrd-cones';

export interface PartMeta {
  id: PartId;
  nameEn: string;
  nameZh: string;
  shortEn: string;
  shortZh: string;
  materialEn: string;
  materialZh: string;
  dimensions: string;
  summaryEn: string;
  summaryZh: string;
  layerOrder: number;
  swatch: string;
}

export const PART_META: Record<PartId, PartMeta> = {
  'cell-body': {
    id: 'cell-body',
    nameEn: 'Symmetric Cylinder Barrel',
    nameZh: '对称式压腔外缸体',
    shortEn: 'Maraging Steel Body',
    shortZh: '马氏体时效钢缸体',
    materialEn: 'Vascomax C300 Maraging Steel (HRC 54)',
    materialZh: 'Vascomax C300 马氏体时效钢 (HRC 54)',
    dimensions: 'Ø 48.0 mm × H 33.0 mm · 70° conical slot',
    summaryEn:
      'Outer cylindrical body of the Princeton/BX90 symmetric DAC housing the sliding piston, lower WC seat pocket, radial alignment windows, and 70° wide-angle optical/XRD port.',
    summaryZh:
      '对称式毛-贝尔/BX90外缸体，内置精密导向滑槽、下碳化钨垫块承座、侧面观测窗与70°广角光学/X射线衍射窗口。',
    layerOrder: 0,
    swatch: '#94a3b8',
  },
  piston: {
    id: 'piston',
    nameEn: 'Precision Sliding Piston',
    nameZh: '精密导向滑动活塞',
    shortEn: 'Sliding Piston',
    shortZh: '精密滑动活塞',
    materialEn: 'Hardened Vascomax C300 · Ground Slip Fit',
    materialZh: '硬化马氏体时效钢 · 精密滑配合',
    dimensions: 'Ø 28.8 mm bore fit · ±2 µm coaxiality',
    summaryEn:
      'Translates coaxially along two hardened dowel guide pins to transmit uniaxial clamping force cleanly onto the upper diamond anvil without lateral shear.',
    summaryZh:
      '沿双硬化导向定位销轴向平动，将四螺栓夹紧力纯轴向传递至上金刚石压砧，避免剪切偏载。',
    layerOrder: 1,
    swatch: '#cbd5e1',
  },
  'drive-screws': {
    id: 'drive-screws',
    nameEn: 'Opposing-Thread M4 Drive Screws',
    nameZh: '对向螺纹 M4 加压驱动螺栓',
    shortEn: 'M4 Drive Screws (2RH/2LH)',
    shortZh: 'M4 对向驱动螺栓',
    materialEn: 'A286 Superalloy Socket-Head Cap Screws',
    materialZh: 'A286 高温合金内六角螺栓 (2右旋/2左旋)',
    dimensions: '4 × M4 on Ø 38.8 mm BCD',
    summaryEn:
      'Two right-hand and two left-hand opposing-thread screws tightened symmetrically in cross pairs to cancel torsional twist while generating 5–25 kN axial load.',
    summaryZh:
      '两枚右旋与两枚左旋螺栓对称交叉拧紧，抵消扭矩扭转并平稳施加 5–25 kN 轴向载荷。',
    layerOrder: 2,
    swatch: '#64748b',
  },
  belleville: {
    id: 'belleville',
    nameEn: 'Belleville Disc Spring Washers',
    nameZh: '碟形弹簧垫圈组 (Belleville)',
    shortEn: 'Belleville Washers',
    shortZh: '碟形弹簧垫圈组',
    materialEn: 'Tempered 17-7PH / Cu-Be Conical Spring Steel',
    materialZh: '回火弹簧钢 / 铍青铜锥形碟簧',
    dimensions: '6-stack ()()() opposing pairs per bolt',
    summaryEn:
      'Opposing conical disc-spring stacks buffer screw torque into smooth linear force increments and maintain constant load during thermal cycling and cryogenic cooling.',
    summaryZh:
      '对合堆叠的锥形碟簧缓冲螺栓扭矩，实现细腻平滑的加压步进，并在激光加热或低温热胀冷缩时保持恒定载荷。',
    layerOrder: 2,
    swatch: '#b47b44',
  },
  'wc-seats': {
    id: 'wc-seats',
    nameEn: 'Tungsten Carbide Backing Plates',
    nameZh: '碳化钨支撑垫块 (WC-Co)',
    shortEn: 'Boehler-Almax WC Seat',
    shortZh: 'Boehler-Almax 碳化钨垫块',
    materialEn: 'Sub-micron Sintered WC–6%Co (HRA 92)',
    materialZh: '亚微米烧结碳化钨硬质合金 WC-Co',
    dimensions: 'Ø 12.4 mm × H 4.6 mm · 70° / 32° cone',
    summaryEn:
      'Ultra-stiff sintered carbide backing plates cradling the diamond pavilion/table. The Boehler-Almax conical collar provides lateral support while opening a full 70° XRD/laser window.',
    summaryZh:
      '超高模量硬质合金垫块。Boehler-Almax 锥面配合为金刚石提供侧向围压支撑，同时开放完整的 70° 激光与同步辐射衍射孔径。',
    layerOrder: 3,
    swatch: '#334155',
  },
  diamonds: {
    id: 'diamonds',
    nameEn: 'Type IIa 16-Facet Diamond Anvils',
    nameZh: 'Type IIa 16面体金刚石压砧',
    shortEn: 'Type IIa Diamond Anvil',
    shortZh: 'Type IIa 金刚石压砧',
    materialEn: 'Ultra-low-birefringence Single-Crystal Type IIa',
    materialZh: '超低荧光单晶 Type IIa 型金刚石',
    dimensions: 'Ø 3.8 mm girdle × 2.4 mm H · 300/150/50 µm culet',
    summaryEn:
      'Opposing gem-cut anvils concentrate modest macroscopic force onto a 50–300 µm culet to exceed 200 GPa while remaining transparent to 1064 nm laser, ruby fluorescence, and 30 keV X-rays.',
    summaryZh:
      '对顶宝石切工压砧将宏观压力聚焦至 50–300 µm 砧面产生超 200 GPa 极端高压，同时对 1064 nm 激光、红宝石荧光与 30 keV X射线高度透明。',
    layerOrder: 4,
    swatch: '#38bdf8',
  },
  gasket: {
    id: 'gasket',
    nameEn: 'Pre-Indented Rhenium (Re) Gasket',
    nameZh: '预压铼片封垫 (Re Gasket)',
    shortEn: 'Re Gasket',
    shortZh: '铼片封垫 (Re)',
    materialEn: 'High-Purity Rhenium Foil (250 µm → 20–55 µm)',
    materialZh: '高纯金属铼箔 (250 µm 预压至 20–55 µm)',
    dimensions: 'Ø 6.8 mm foil · laser-drilled central chamber',
    summaryEn:
      'Pre-indented between the opposing culets to conform to the pavilion and bevel, then laser-drilled to create a laterally supported hydrostatic sample chamber.',
    summaryZh:
      '经对顶压砧预压形成贴合砧面斜角的凹坑，并在中心激光打孔构建具强侧向约束的微米样品腔。',
    layerOrder: 5,
    swatch: '#78716c',
  },
  'sample-chamber': {
    id: 'sample-chamber',
    nameEn: 'Sample + KCl Thermal Insulators + PTM',
    nameZh: '样品 + KCl 隔热层 + 传压介质',
    shortEn: 'Sample + KCl Insulators',
    shortZh: '样品与 KCl 隔热层',
    materialEn: 'Sample Disc · KCl/MgO Plates · He/Ne PTM · Au Foil',
    materialZh: '微米样品片 · KCl/MgO 隔热垫 · 传压介质 · Au 压标',
    dimensions: 'Chamber Ø 25–140 µm × H 15–55 µm',
    summaryEn:
      'Central sample sandwiched between optically transparent KCl/MgO thermal insulation plates to prevent high-conductivity diamonds from quenching laser heating, immersed in hydrostatic PTM with Au/Pt XRD calibrant.',
    summaryZh:
      '样品上下夹持透明 KCl/MgO 隔热垫片以阻断高导热金刚石吸热，腔内充入静水压传压介质并置入 Au/Pt X射线压标箔片。',
    layerOrder: 6,
    swatch: '#f59e0b',
  },
  ruby: {
    id: 'ruby',
    nameEn: 'Ruby Fluorescence Pressure Calibrant',
    nameZh: '红宝石荧光压标微球 (Cr³⁺:Al₂O₃)',
    shortEn: 'Ruby Calibrant',
    shortZh: '红宝石压标',
    materialEn: 'Annealed Cr³⁺-doped α-Al₂O₃ Micro-sphere',
    materialZh: '退火 Cr³⁺ 掺杂 α-Al₂O₃ 红宝石微球',
    dimensions: 'Ø 8–18 µm sphere · R1 = 694.25 nm (0 GPa)',
    summaryEn:
      'Laser-excited R1/R2 fluorescence doublet shifts monotonically toward longer wavelengths with pressure (Ruby2020 scale); peak broadening diagnoses non-hydrostatic deviatoric stress.',
    summaryZh:
      '受激发射 R1/R2 荧光双峰随压力单调红移（Ruby2020 国际标度），谱峰展宽与劈裂直接表征腔内非静水压偏应力。',
    layerOrder: 6,
    swatch: '#e11d48',
  },
  'laser-beams': {
    id: 'laser-beams',
    nameEn: 'Double-Sided 1064 nm Yb:YAG Laser',
    nameZh: '双面 1064 nm Yb:YAG 加热激光',
    shortEn: '1064 nm LH Beam',
    shortZh: '1064 nm 双面加热激光',
    materialEn: 'CW Fiber Yb:YAG Laser · TEM₀₀ Gaussian Waist',
    materialZh: '连续光纤 Yb:YAG 激光 · 高斯聚焦束腰',
    dimensions: 'λ = 1064 nm · Ø ~20 µm focal waist on both faces',
    summaryEn:
      'Dual counter-propagating infrared beams enter both 70° apertures to heat upper and lower sample faces uniformly up to 4000 K while minimizing axial thermal gradients.',
    summaryZh:
      '上下两束 1064 nm 红外激光经由 70° 广角窗口对向聚焦至样品上下表面（束腰 ~20 µm），实现最高 4000 K 均匀双面加热。',
    layerOrder: 7,
    swatch: '#dc2626',
  },
  'xrd-cones': {
    id: 'xrd-cones',
    nameEn: 'Synchrotron 30 keV XRD Micro-Beam & Cones',
    nameZh: '同步辐射 30 keV X射线衍射微束与德拜锥',
    shortEn: '30 keV XRD Cones',
    shortZh: '30 keV 同步辐射衍射锥',
    materialEn: 'Monochromatic Synchrotron X-ray (λ = 0.4133 Å)',
    materialZh: '单色同步辐射微束 (λ = 0.4133 Å)',
    dimensions: 'Ø ~10 µm X-ray beam · 2θ cones onto 2D detector',
    summaryEn:
      'Monochromatic synchrotron beam probes the compressed lattice in situ; nested Debye-Scherrer diffraction cones exit through the 70° Boehler-Almax aperture onto a 2D area detector.',
    summaryZh:
      '微米级单色同步辐射 X 射线原位穿透样品，产生多级德拜-谢乐衍射锥并经 70° 下窗口投射至二维面探测器。',
    layerOrder: 7,
    swatch: '#0ea5e9',
  },
};

export interface ProjectedCallout {
  id: PartId;
  screenX: number;
  screenY: number;
  visible: boolean;
  labelEn: string;
  labelZh: string;
  subText?: string;
  accent: string;
  sideHint: 'left' | 'right';
}

export interface ScaleBarMetrics {
  /** World units per CSS pixel at camera focus depth */
  worldUnitsPerPx: number;
  /** Physical millimeters per CSS pixel */
  mmPerPx: number;
  /** Calibrated bar pixel length */
  barPx: number;
  /** Formatted label like "10 mm" or "200 µm" */
  label: string;
  /** Numeric physical value in mm */
  physicalMm: number;
}

export interface SceneOverlaySnapshot {
  width: number;
  height: number;
  callouts: ProjectedCallout[];
  scaleBar: ScaleBarMetrics;
}

export interface ExportFigureOptions {
  scale: 2 | 4;
  background: 'paper' | 'transparent' | 'current';
  includeCallouts: boolean;
  includeScaleBar: boolean;
  includeCaption: boolean;
}
