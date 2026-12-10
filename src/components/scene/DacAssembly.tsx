import { useFrame } from '@react-three/fiber';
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
 */
export function DacAssembly() {
  const tickSimulation = useDacStore((s) => s.tickSimulation);

  useFrame((_, dt) => {
    tickSimulation(Math.min(dt, 0.05));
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
