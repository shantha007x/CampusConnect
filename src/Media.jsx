import { useEffect, useRef, useState } from 'react'
import { useData } from './services/useData'
import { Data } from './components/Glass'
export function Attachment({ id, peer, title }) {
  const [show, S] = useState(false)
  const query = useData(
    show && '/campus/image/' + id + '?peer=' + encodeURIComponent(peer),
  )
  return (
    <>
      <button className="btn" onClick={() => S(!show)}>
        {show ? 'Hide image' : 'View image'}
      </button>
      {show && (
        <Data query={query}>
          {(d) => <img src={d.src} alt={title} loading="lazy" />}
        </Data>
      )}
    </>
  )
}
export function encode(file) {
  return new Promise((resolve, reject) => {
    if (!file?.size) return resolve(undefined)
    if (file.size > 2097152) return reject(Error('Image exceeds 2 MiB.'))
    const reader = new FileReader()
    reader.onload = () => resolve({ name: file.name, data: reader.result })
    reader.onerror = () => reject(Error('File unavailable.'))
    reader.readAsDataURL(file)
  })
}
export function Scanner({ onCode }) {
  const [on, S] = useState(false),
    [error, E] = useState('')
  const videoRef = useRef(null)
  useEffect(() => {
    if (!on) return
    let stopped = false,
      stream,
      timer
    const video = videoRef.current
    if (!video) return
    function fail() {
      if (!stopped) {
        S(false)
        E('Camera unavailable. Paste the code instead.')
      }
    }
    async function start() {
      try {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] })
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        })
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        video.srcObject = stream
        await video.play()
        async function scan() {
          if (stopped) return
          try {
            const [code] = await detector.detect(video)
            if (stopped) return
            if (code) {
              S(false)
              onCode(code.rawValue)
            } else timer = setTimeout(scan, 225)
          } catch {
            fail()
          }
        }
        scan()
      } catch {
        fail()
      }
    }
    start()
    return () => {
      stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [on, onCode])
  return window.BarcodeDetector ? (
    <>
      <button
        className="btn"
        type="button"
        onClick={() => {
          E('')
          S(!on)
        }}
      >
        {on ? 'Stop camera' : 'Scan QR'}
      </button>
      {on && <video ref={videoRef} muted playsInline />}
      {error && <p role="alert">{error}</p>}
    </>
  ) : null
}
