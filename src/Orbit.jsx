import { useRef, useEffect } from 'react'
export default function Orbit() {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current
    if (
      !matchMedia(
        '(min-width: 1050px) and (prefers-reduced-motion: no-preference)',
      ).matches ||
      document.documentElement.dataset.motion === 'Reduced' ||
      !canvas.getContext('webgl2')
    )
      return
    let stopped = false,
      dispose
    import('three')
      .then((T) => {
        if (stopped) return
        const renderer = new T.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
        })
        renderer.setSize(520, 520, false)
        const scene = new T.Scene(),
          camera = new T.PerspectiveCamera(42, 1, 0.1, 20)
        camera.position.z = 5
        const group = new T.Group()
        scene.add(group)
        for (let i = 0; i < 3; i++) {
          const ring = new T.Mesh(
            new T.TorusGeometry(1.34, 0.016, 10, 96),
            new T.MeshStandardMaterial({
              color: [0x89dfff, 0xbdbaff, 0xffffff][i],
              metalness: 0.32,
              roughness: 0.24,
            }),
          )
          ring.rotation.set(0.7 + i * 0.65, i * 0.9, i)
          group.add(ring)
          const dot = new T.Mesh(
            new T.SphereGeometry(0.07),
            new T.MeshBasicMaterial({ color: 0xf0ffff }),
          )
          dot.position.x = 1.34
          ring.add(dot)
        }
        const sun = new T.DirectionalLight(0xffffff, 4)
        sun.position.set(2, 3, 4)
        scene.add(sun, new T.AmbientLight(0xaaccff, 1))
        let x = 0,
          y = 0
        function move(e) {
          x = e.clientX / innerWidth - 0.5
          y = e.clientY / innerHeight - 0.5
        }
        function frame(t) {
          group.rotation.y = t * 0.00015 + x
          group.rotation.x = y
          renderer.render(scene, camera)
        }
        const observer = new IntersectionObserver(([e]) =>
          renderer.setAnimationLoop(
            e.isIntersecting &&
              document.documentElement.dataset.motion !== 'Reduced'
              ? frame
              : null,
          ),
        )
        observer.observe(canvas)
        window.addEventListener('pointermove', move)
        dispose = () => {
          observer.disconnect()
          window.removeEventListener('pointermove', move)
          renderer.setAnimationLoop(null)
          group.traverse((m) => {
            m.geometry?.dispose()
            m.material?.dispose()
          })
          renderer.dispose()
        }
      })
      .catch((e) => console.warn('Orbit unavailable', e))
    return () => {
      stopped = true
      dispose?.()
    }
  }, [])
  return <canvas className="orbital" ref={ref} aria-hidden="true" />
}
