import { useFrame, useThree } from '@react-three/fiber';
import { useDacStore } from '../../store/useDacStore';
import { CellBody } from './CellBody';
import { DriveScrews } from './DriveScrews';
import { BackingSeats } from './BackingSeats';
import { DiamondAnvils } from './DiamondAnvils';
import { RheniumGasket } from './RheniumGasket';
import { SampleAssembly } from './SampleAssembly';
import { OpticalBeams } from './OpticalBeams';

/**
 * Master Symmetric Laser-Heated Diamond Anvil Cell (LH-DAC) 3D Assembly.
 * Under frameloop="demand", only requests animation frames while simRunning is active.
 */
export function DacAssembly() {
  const { invalidate } = useThree();
  const tickSimulation = useDacStore((s) => s.tickSimulation);

  useFrame((_, dt) => {
    if (useDacStore.getState().simRunning) {
      tickSimulation(Math.min(dt, 0.05));
      invalidate();
    }
  });

  return (
    <group name="LH-DAC-Master-Assembly">
      <CellBody />
      <DriveScrews />
      <BackingSeats />
      <DiamondAnvils />
      <RheniumGasket />
      <SampleAssembly />
      <OpticalBeams />
    </group>
  );
}
