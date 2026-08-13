# DAC CAD（FreeCAD 参数化）

**拓扑铁律（已校验）：两颗金刚石砧底尖（culet）对顶，台面（table）朝外。**

```
        [table / seat]     ← force in
             ▲
          ╲  │  ╱          upper anvil (tip down)
           ╲ │ ╱
            ╲│╱  culet ──┐
             ║  gasket   │ sample chamber
            ╱│╲  culet ──┘
           ╱ │ ╲
          ╱  │  ╲          lower anvil (tip up)
             ▼
        [table / seat]     ← force in
```

## 一键构建（本机已测 FreeCAD 1.1.3）

```bash
npm run build:cad
# 或
bash cad/scripts/run_build.sh symmetric
bash cad/scripts/run_build.sh merrill-bassett
bash cad/scripts/run_build.sh boehler-almax
```

CLI：`/Applications/FreeCAD.app/Contents/Resources/bin/freecadcmd`

## 输出

| 文件 | 说明 |
|------|------|
| `exports/DiamondAnvilCell.step/.stl` | 整机 |
| `exports/DAC_core_opposing_anvils.*` | **仅对顶砧核心**（金刚石+垫片+座） |
| `exports/diamond_lower/upper.stl` | 单颗砧 |
| `exports/DAC_*.FCStd` | FreeCAD 文档 |
| `public/cad/*` | 网页 FreeCAD mesh 视图 |

构建脚本内含 **bbox 断言**：lower 顶面 < upper 底面，且夹缝 ≈ `culet_gap`。

## Web

视图面板 → **FreeCAD mesh** 加载 `public/cad/DAC_core_opposing_anvils.stl`（CAD +Z→场景 +Y）。

## 说明

教学尺度（真实 culet ~0.1–0.25 mm，模型放大便于阅读），**非**厂商图纸。
