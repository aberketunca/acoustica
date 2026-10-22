/**
 * Soft, restrained studio lighting. A key directional light casts shadows,
 * supported by ambient fill and a gentle hemisphere light for even tone.
 */
export function Lighting() {
  return (
    <>
      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#dfe6f0', '#2b2b30', 0.4]} />
      <directionalLight
        position={[4, 7, 3]}
        intensity={1.1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.5}
        shadow-camera-far={30}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-5, 4, -4]} intensity={0.25} />
    </>
  )
}
