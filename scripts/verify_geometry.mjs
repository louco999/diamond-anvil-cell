/**
 * Geometry checks: opposing culets + realistic gasket scale (Almax ratios).
 */
const LAYOUT = {
  tableR: 0.22,
  culetR: 0.055,
  diamondH: 0.3,
  culetGap0: 0.022,
  gasketOuterR: 0.055 * 1.65,
  gasketHoleR: 0.055 * 0.42,
};

function culetGap(p) {
  const close = Math.min(0.012, (p / 120) * 0.012);
  return Math.max(0.007, LAYOUT.culetGap0 - close);
}

function check(p = 0) {
  const gap = culetGap(p);
  const half = gap / 2;
  const lowerCulet = -half;
  const upperCulet = half;
  const lowerTable = lowerCulet - LAYOUT.diamondH;
  const upperTable = upperCulet + LAYOUT.diamondH;
  const msgs = [];
  let ok = true;
  const fail = (m) => {
    ok = false;
    msgs.push('FAIL ' + m);
  };
  const pass = (m) => msgs.push('OK   ' + m);

  if (!(upperCulet > lowerCulet)) fail('upper culet above lower');
  else pass(`culets face: ${lowerCulet.toFixed(4)} .. ${upperCulet.toFixed(4)}`);

  if (!(lowerTable < lowerCulet)) fail('lower tip UP');
  else pass('lower tip UP');
  if (!(upperTable > upperCulet)) fail('upper tip DOWN');
  else pass('upper tip DOWN');

  // Gasket must be SMALLER than diamond table (was wrong before)
  if (!(LAYOUT.gasketOuterR < LAYOUT.tableR * 0.6))
    fail(`gasket outer ${LAYOUT.gasketOuterR} too big vs table ${LAYOUT.tableR}`);
  else pass(`gasket outer / table = ${(LAYOUT.gasketOuterR / LAYOUT.tableR).toFixed(2)} (<0.6)`);

  // Gasket outer only ~1.5–2× culet
  const go = LAYOUT.gasketOuterR / LAYOUT.culetR;
  if (!(go > 1.2 && go < 2.5)) fail(`gasket/culet outer ratio ${go.toFixed(2)} not ~1.2–2.5`);
  else pass(`gasket outer / culet = ${go.toFixed(2)}`);

  // Hole ~0.3–0.55× culet (Almax chamber ~⅓–½ culet)
  const hr = LAYOUT.gasketHoleR / LAYOUT.culetR;
  if (!(hr > 0.25 && hr < 0.55)) fail(`hole/culet ${hr.toFixed(2)} not ~0.3–0.55`);
  else pass(`chamber hole / culet = ${hr.toFixed(2)}`);

  console.log('--- DAC screws + tiny gasket checks ---');
  for (const m of msgs) console.log(m);
  console.log(ok ? 'PASS' : 'FAIL');
  return ok;
}

process.exit(check(0) && check(50) ? 0 : 1);
