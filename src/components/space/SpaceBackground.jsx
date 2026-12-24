import { useEffect, useRef } from 'react'
import { createSpaceScene } from './engine'

/** Full-viewport animated space background for the authentication portal. */
export default function SpaceBackground() {
  const rootRef = useRef(null)
  const nebulaRef = useRef(null)
  const skyRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    const nebula = nebulaRef.current
    const sky = skyRef.current
    if (!root || !nebula || !sky) return
    return createSpaceScene(root, nebula, sky)
  }, [])

  return (
    <div ref={rootRef} className="space-scene" aria-hidden="true">
      <div className="space-nebula">
        <canvas ref={nebulaRef} />
      </div>
      <canvas ref={skyRef} className="space-sky" />
    </div>
  )
}
