# Diamond Anvil Press · 金刚石对顶砧

**核心拓扑：两颗金刚石砧底尖（culet）对顶，力作用在外侧大台面（table），中间金属垫片开孔为样品腔。**

对称活塞缸 / Merrill–Bassett / Boehler–Almax 教学可视化；FreeCAD 实体与 Web 同源。

## 技术栈

- **Vite** + **React 19** + **TypeScript**
- **Three.js** + **React Three Fiber** + **Drei**
- **Zustand** 状态管理
- **FreeCAD** 可选 CAD 参数链（`cad/`）

## 设备结构（由外向内）

| 层级 | 部件 | 说明 |
|------|------|------|
| 0 | 加压螺丝 / 膜片 | M–B 为 3 贯穿螺丝；对称型 4 螺丝或 He 膜片 |
| 0 | 壳体 / 加压板 | 活塞缸桶 或 M–B 上下厚板 |
| 1 | 活塞 | 仅对称 / B–Almax；M–B 无活塞 |
| 2 | 支承座 ×2 | B–Almax 宽锥角通光/通 X 光 |
| 3 | 金刚石对顶砧 ×2 | Lathe 近似 brillant，底尖相对 |
| 4 | 金属垫片 | 预压印痕 + 中心孔 |
| 5 | 样品腔 | 样品 + 传压介质 + 红宝石 R1 |

## 功能

1. **三种构型**：Symmetric · Merrill–Bassett · Boehler–Almax  
2. **爆炸视图 / 半剖 / 层级开关**  
3. **加压模拟** + 可选激光加热  
4. **红宝石 R1 光谱**：随压红移（Mao 标尺示意）  
5. **驱动 / 传压介质**切换  
6. **CAD**：`cad/scripts/build_dac.py`（FreeCAD）+ 纯 Python 参数导出  
7. **对照站**：与 Walker 互链 + `high-pressure-lab` 同屏对比  

## 运行

```bash
cd diamond-anvil-cell
npm install
npm run dev -- --host 127.0.0.1 --port 5174
```

对照浏览（另开终端）：

```bash
# Walker
cd ../walker-multi-anvil && npm run dev -- --port 5173

# Hub
cd ../high-pressure-lab && python3 -m http.server 5180 --bind 127.0.0.1
# → http://127.0.0.1:5180/
```

环境变量（可选）：

- `VITE_WALKER_URL` — 默认 `http://127.0.0.1:5173/`
- `VITE_HUB_URL` — 默认 `http://127.0.0.1:5180/`

## CAD

```bash
python3 cad/scripts/export_parameters_pure.py   # 无需 FreeCAD
# 完整实体：
# freecadcmd cad/scripts/build_dac.py symmetric
```

详见 [`cad/README.md`](cad/README.md)。

## 目录

```
src/
  components/parts/   # 程序化几何（随 cellType 变化）
  geometry/
    diamondAnvil.ts
    rubyScale.ts      # Mao R1 标尺 + 合成光谱
    materials.ts
  store/useDacStore.ts
  ui/
    Dashboard.tsx
    RubySpectrum.tsx
cad/scripts/          # FreeCAD + 纯 Python 参数
public/cad/           # parameters.json / placeholder STL
```

## 说明

尺寸、压强、R1 定标与激光加热均为**教学示意**，非工程图纸、非计量认证。
