import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import { KernelSize } from 'postprocessing'

/**
 * Calm post stack — bloom stays modest so laser never washes out the scene.
 */
export function PostFX({ mobile }: { mobile: boolean }) {
  if (import.meta.env.VITE_NO_POSTFX === '1') return null

  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom
        intensity={0.45}
        luminanceThreshold={0.72}
        luminanceSmoothing={0.5}
        mipmapBlur
        kernelSize={mobile ? KernelSize.SMALL : KernelSize.MEDIUM}
      />
      <Vignette offset={0.28} darkness={0.35} eskil={false} />
    </EffectComposer>
  )
}
