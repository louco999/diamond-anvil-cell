import { Seats } from './parts/Seats'
import { Diamonds } from './parts/Diamonds'
import { Gasket } from './parts/Gasket'
import { SampleChamber } from './parts/SampleChamber'
import { DriveScrews } from './parts/DriveScrews'
import { LaserHeating } from './parts/LaserHeating'
import { StressParticles } from './StressParticles'
import { useDacStore } from '../store/useDacStore'

/**
 * Diamond Anvil Press core (no barrel shell).
 * Staging (env / shadows / post) lives in Scene + Studio.
 */
export function DacApparatus() {
  const isMobile = useDacStore((s) => s.isMobile)

  return (
    <group name="DiamondAnvilPress">
      <DriveScrews />
      <Seats />
      <Diamonds />
      <Gasket />
      <SampleChamber />
      <LaserHeating />
      {!isMobile && <StressParticles />}
    </group>
  )
}
