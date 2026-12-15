/**
 * Simple flat lighting with no shadow maps, in keeping with the PS1 look.
 * Furniture gets blob shadows instead, drawn in FurnitureObject.
 */
export function Lighting() {
  return (
    <>
      <ambientLight intensity={0.85} color="#d9dcff" />
      <hemisphereLight args={['#c8d0ff', '#6a5a48', 0.5]} />
      <directionalLight position={[4, 8, 3]} intensity={1.05} color="#fff0d0" />
      <directionalLight position={[-5, 4, -4]} intensity={0.3} color="#a8b8ff" />
    </>
  )
}
