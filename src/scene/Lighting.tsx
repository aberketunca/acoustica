/**
 * Bright, warm "sunny afternoon" lighting for a friendly dollhouse look.
 * A warm key light casts soft shadows, a sky/ground hemisphere light keeps
 * fill even and cheerful, and a cool back fill stops the far side going flat.
 */
export function Lighting() {
  return (
    <>
      <ambientLight intensity={0.75} color="#fff6e8" />
      <hemisphereLight args={['#eaf2ff', '#f3e3c8', 0.75]} />
      <directionalLight
        position={[5, 8, 4]}
        intensity={1.35}
        color="#fff3df"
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
      <directionalLight position={[-5, 5, -4]} intensity={0.35} color="#dce8ff" />
    </>
  )
}
