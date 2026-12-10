import type {
  LangMode,
  ProjectedCallout,
  ScaleBarMetrics,
  ThemeMode,
} from '../types/dac';

export interface PlacedCallout {
  callout: ProjectedCallout;
  side: 'left' | 'right';
  /** Outer text alignment edge: left edge for left-column, right edge for right-column */
  textX: number;
  labelY: number;
  /** Inner end of label where the horizontal leader shelf begins */
  shelfX: number;
  /** Knee/elbow point transitioning from horizontal shelf to diagonal leader */
  elbowX: number;
  elbowY: number;
  textAnchor: 'start' | 'end';
  primaryText: string;
  secondaryText?: string;
}

export interface CalloutSafeBox {
  /** Leftmost safe X inside unobstructed central canvas */
  safeLeft: number;
  /** Rightmost safe X inside unobstructed central canvas */
  safeRight: number;
  /** Topmost safe Y below header bar */
  safeTop: number;
  /** Bottommost safe Y above camera dock & scale bar */
  safeBottom: number;
}

/** Fast, reliable text pixel-width estimator for DM Sans 11.5px / CJK 10px */
function estimateTextWidthPx(text: string, isSecondary = false): number {
  let w = 0;
  const asciiW = isSecondary ? 5.6 : 6.3;
  const cjkW = isSecondary ? 10.2 : 11.2;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    w += code > 0x2e7f ? cjkW : asciiW;
  }
  return w;
}

/**
 * Computes strictly safe, zero-overlap left/right stacked leader-line label coordinates
 * from live 3D->2D projected anchor points.
 *
 * - Left column labels are left-aligned (`textAnchor = 'start'`) at `safeLeft`, so they NEVER
 *   extend backward into the left sidebar or off-canvas.
 * - Right column labels are right-aligned (`textAnchor = 'end'`) at `safeRight`, so they NEVER
 *   extend forward into the right sidebar or off-canvas.
 * - Leader lines exit from the inner edge of each label (`shelfX`) -> angled elbow -> exact 3D anchor dot.
 * - Minimum vertical gap >= 34px guarantees zero overlapping labels in every camera view.
 */
export function computeCalloutLayout(
  callouts: ProjectedCallout[],
  lang: LangMode,
  safeBox: CalloutSafeBox,
): PlacedCallout[] {
  const visible = callouts.filter((c) => c.visible);
  const availW = safeBox.safeRight - safeBox.safeLeft;
  const availH = safeBox.safeBottom - safeBox.safeTop;
  if (visible.length === 0 || availW < 280 || availH < 120) return [];

  const centerX = (safeBox.safeLeft + safeBox.safeRight) * 0.5;
  const leftItems: ProjectedCallout[] = [];
  const rightItems: ProjectedCallout[] = [];

  for (const c of visible) {
    // Use sideHint near center axis to keep left/right columns balanced cleanly
    const side: 'left' | 'right' =
      Math.abs(c.screenX - centerX) < availW * 0.14
        ? c.sideHint
        : c.screenX < centerX
          ? 'left'
          : 'right';
    if (side === 'left') leftItems.push(c);
    else rightItems.push(c);
  }

  // Enforce >= 34px vertical spacing (38px in bilingual mode) so stacked labels never touch or collide
  const minGap = lang === 'bilingual' ? 38 : 34;
  const topBound = safeBox.safeTop;
  const bottomBound = safeBox.safeBottom;
  const maxLabelW = Math.min(168, availW * 0.29);

  const placeColumn = (
    items: ProjectedCallout[],
    side: 'left' | 'right',
  ): PlacedCallout[] => {
    if (items.length === 0) return [];
    const sorted = [...items].sort((a, b) => a.screenY - b.screenY);

    // If too many items for tight height, compress spacing slightly only as last resort, never < 34px unless overflow
    const effectiveGap =
      sorted.length > 1
        ? Math.max(34, Math.min(minGap, (bottomBound - topBound) / (sorted.length - 1)))
        : minGap;

    const ys = sorted.map((c) => Math.max(topBound, Math.min(bottomBound, c.screenY)));

    // Forward pass: push overlapping lower labels downward
    for (let i = 1; i < ys.length; i++) {
      if (ys[i] < ys[i - 1] + effectiveGap) {
        ys[i] = ys[i - 1] + effectiveGap;
      }
    }

    // Backward pass: keep stack within bottomBound
    if (ys[ys.length - 1] > bottomBound) {
      const overflow = ys[ys.length - 1] - bottomBound;
      ys[ys.length - 1] -= overflow;
      for (let i = ys.length - 2; i >= 0; i--) {
        if (ys[i] > ys[i + 1] - effectiveGap) {
          ys[i] = ys[i + 1] - effectiveGap;
        }
      }
      if (ys[0] < topBound) {
        const shift = topBound - ys[0];
        for (let i = 0; i < ys.length; i++) {
          ys[i] += shift;
        }
      }
    }

    return sorted.map((callout, idx) => {
      const ly = ys[idx];
      const primaryText = callout.labelEn;
      const secondaryText = lang === 'bilingual' ? callout.labelZh : undefined;

      const estW = Math.min(
        maxLabelW,
        Math.max(
          estimateTextWidthPx(primaryText, false),
          secondaryText ? estimateTextWidthPx(secondaryText, true) : 0,
        ),
      );

      if (side === 'left') {
        const textX = safeBox.safeLeft;
        const shelfX = textX + estW + 7;
        // Extend short crisp horizontal stub toward the 3D anchor before angling diagonally
        const desiredElbow = shelfX + 14;
        const elbowX =
          callout.screenX > shelfX + 18
            ? Math.min(desiredElbow, callout.screenX - 10)
            : shelfX + 4;
        return {
          callout,
          side,
          textX,
          labelY: ly,
          shelfX,
          elbowX,
          elbowY: ly,
          textAnchor: 'start',
          primaryText,
          secondaryText,
        };
      } else {
        const textX = safeBox.safeRight;
        const shelfX = textX - estW - 7;
        const desiredElbow = shelfX - 14;
        const elbowX =
          callout.screenX < shelfX - 18
            ? Math.max(desiredElbow, callout.screenX + 10)
            : shelfX - 4;
        return {
          callout,
          side,
          textX,
          labelY: ly,
          shelfX,
          elbowX,
          elbowY: ly,
          textAnchor: 'end',
          primaryText,
          secondaryText,
        };
      }
    });
  };

  return [
    ...placeColumn(leftItems, 'left'),
    ...placeColumn(rightItems, 'right'),
  ];
}

/**
 * Draws crisp publication vector leader-line callouts onto a Canvas2D context
 * (used at 2x or 4x DPR during 4K PNG figure export).
 */
export function drawCalloutsToCanvas(
  ctx: CanvasRenderingContext2D,
  placed: PlacedCallout[],
  dprScale: number,
  theme: ThemeMode,
): void {
  const isPaper = theme === 'paper';
  const lineColor = isPaper ? 'rgba(15, 23, 42, 0.74)' : 'rgba(226, 232, 240, 0.8)';
  const haloColor = isPaper ? 'rgba(255, 255, 255, 0.94)' : 'rgba(9, 13, 22, 0.9)';
  const textPrimary = isPaper ? '#0f172a' : '#f8fafc';
  const textSecondary = isPaper ? '#475569' : '#cbd5e1';

  ctx.save();
  ctx.scale(dprScale, dprScale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const item of placed) {
    const { callout, side, textX, labelY, shelfX, elbowX, elbowY } = item;

    // Leader line halo for crisp contrast over metallic surfaces
    ctx.beginPath();
    ctx.moveTo(callout.screenX, callout.screenY);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(shelfX, labelY);
    ctx.strokeStyle = haloColor;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Leader line hairline
    ctx.beginPath();
    ctx.moveTo(callout.screenX, callout.screenY);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(shelfX, labelY);
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1.15;
    ctx.stroke();

    // Anchor node ring + accent core
    ctx.beginPath();
    ctx.arc(callout.screenX, callout.screenY, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = haloColor;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(callout.screenX, callout.screenY, 2.3, 0, Math.PI * 2);
    ctx.fillStyle = callout.accent;
    ctx.fill();

    // Typography
    ctx.textAlign = side === 'left' ? 'left' : 'right';
    ctx.textBaseline = item.secondaryText ? 'bottom' : 'middle';

    ctx.font = '600 11.5px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = haloColor;
    ctx.strokeText(item.primaryText, textX, item.secondaryText ? labelY - 1 : labelY);
    ctx.fillStyle = textPrimary;
    ctx.fillText(item.primaryText, textX, item.secondaryText ? labelY - 1 : labelY);

    if (item.secondaryText) {
      ctx.textBaseline = 'top';
      ctx.font = '500 10px "DM Sans", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.lineWidth = 3.0;
      ctx.strokeStyle = haloColor;
      ctx.strokeText(item.secondaryText, textX, labelY + 2);
      ctx.fillStyle = textSecondary;
      ctx.fillText(item.secondaryText, textX, labelY + 2);
    }
  }

  ctx.restore();
}

/**
 * Draws a Nature/RSI style calibrated double-tick scale bar onto a Canvas2D context.
 */
export function drawScaleBarToCanvas(
  ctx: CanvasRenderingContext2D,
  scaleBar: ScaleBarMetrics,
  width: number,
  height: number,
  dprScale: number,
  theme: ThemeMode,
): void {
  const isPaper = theme === 'paper';
  const ink = isPaper ? '#0f172a' : '#f8fafc';
  const halo = isPaper ? 'rgba(255,255,255,0.92)' : 'rgba(9,13,22,0.86)';

  const padRight = 32;
  const padBottom = 30;
  const x2 = width - padRight;
  const x1 = x2 - scaleBar.barPx;
  const y = height - padBottom;
  const tickH = 5;

  ctx.save();
  ctx.scale(dprScale, dprScale);

  const boxPadX = 12;
  const boxX = x1 - boxPadX;
  const boxY = y - 26;
  const boxW = scaleBar.barPx + boxPadX * 2;
  const boxH = 38;
  ctx.fillStyle = isPaper ? 'rgba(255,255,255,0.84)' : 'rgba(15,23,42,0.78)';
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 6);
  ctx.fill();
  ctx.strokeStyle = isPaper ? 'rgba(15,23,42,0.12)' : 'rgba(148,163,184,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x1, y - tickH);
  ctx.lineTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.lineTo(x2, y - tickH);
  ctx.strokeStyle = halo;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = '600 11.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = ink;
  ctx.fillText(scaleBar.label, (x1 + x2) * 0.5, y - 6);

  ctx.restore();
}

/**
 * Draws an optional concise publication P-T metadata badge in top-left of exported PNG.
 */
export function drawCaptionBadgeToCanvas(
  ctx: CanvasRenderingContext2D,
  captionLine1: string,
  captionLine2: string,
  dprScale: number,
  theme: ThemeMode,
): void {
  const isPaper = theme === 'paper';
  ctx.save();
  ctx.scale(dprScale, dprScale);

  ctx.font = '600 12px "DM Sans", sans-serif';
  const w1 = ctx.measureText(captionLine1).width;
  ctx.font = '500 10.5px "JetBrains Mono", monospace';
  const w2 = ctx.measureText(captionLine2).width;
  const boxW = Math.max(w1, w2) + 26;
  const boxH = 44;

  ctx.fillStyle = isPaper ? 'rgba(255,255,255,0.9)' : 'rgba(15,23,42,0.84)';
  ctx.beginPath();
  ctx.roundRect(22, 22, boxW, boxH, 7);
  ctx.fill();
  ctx.strokeStyle = isPaper ? 'rgba(15,23,42,0.14)' : 'rgba(148,163,184,0.26)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '600 12px "DM Sans", sans-serif';
  ctx.fillStyle = isPaper ? '#0f172a' : '#f8fafc';
  ctx.fillText(captionLine1, 35, 30);

  ctx.font = '500 10.5px "JetBrains Mono", monospace';
  ctx.fillStyle = isPaper ? '#475569' : '#cbd5e1';
  ctx.fillText(captionLine2, 35, 47);

  ctx.restore();
}
