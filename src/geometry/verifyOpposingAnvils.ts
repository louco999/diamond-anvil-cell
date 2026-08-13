/**
 * Pure geometry checks: two anvils must be tip-to-tip (culet facing midplane).
 * Run in browser console or unit path.
 */
import { LAYOUT, culetGap, culetWorldY, tableWorldY } from './layout';

export interface VerifyResult {
  ok: boolean;
  messages: string[];
}

export function verifyOpposingAnvils(pressureGPa = 0): VerifyResult {
  const messages: string[] = [];
  let ok = true;
  const fail = (m: string) => {
    ok = false;
    messages.push(`FAIL: ${m}`);
  };
  const pass = (m: string) => messages.push(`OK: ${m}`);

  const gap = culetGap(pressureGPa);
  const { lower, upper, half } = culetWorldY(pressureGPa);
  const tables = tableWorldY(pressureGPa);

  if (!(upper > lower)) fail('Upper culet must be above lower culet');
  else pass(`Culet faces face each other: lower=${lower.toFixed(4)} upper=${upper.toFixed(4)}`);

  if (Math.abs(upper - lower - gap) > 1e-9) fail('Gap inconsistency');
  else pass(`Culet gap = ${gap.toFixed(4)} (half=${half.toFixed(4)})`);

  // Lower table is BELOW lower culet (force path outward)
  if (!(tables.lower < lower)) fail('Lower table must be below lower culet (tip up)');
  else pass(`Lower: table ${tables.lower.toFixed(4)} < culet ${lower.toFixed(4)} (tip UP)`);

  // Upper table is ABOVE upper culet (tip down)
  if (!(tables.upper > upper)) fail('Upper table must be above upper culet (tip down)');
  else pass(`Upper: table ${tables.upper.toFixed(4)} > culet ${upper.toFixed(4)} (tip DOWN)`);

  // Anvil height consistency
  const hLo = lower - tables.lower;
  const hHi = tables.upper - upper;
  if (Math.abs(hLo - LAYOUT.diamondH) > 1e-9 || Math.abs(hHi - LAYOUT.diamondH) > 1e-9) {
    fail(`Diamond height mismatch lo=${hLo} hi=${hHi} expected=${LAYOUT.diamondH}`);
  } else pass(`Both anvils height = ${LAYOUT.diamondH}`);

  // Culet small, table large
  if (!(LAYOUT.culetR < LAYOUT.tableR * 0.5)) fail('Culet should be much smaller than table');
  else pass(`Area ratio (table/culet)² ≈ ${((LAYOUT.tableR / LAYOUT.culetR) ** 2).toFixed(1)}`);

  messages.push(
    ok
      ? 'PASS: geometry is two opposing diamond anvils (culet-to-culet).'
      : 'FAIL: geometry does not match diamond anvil press topology.',
  );
  return { ok, messages };
}
