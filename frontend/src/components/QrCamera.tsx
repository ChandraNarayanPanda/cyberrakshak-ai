import { useEffect, useRef, useState } from 'react'

type Props = { onScan: (contents: string) => void; onClose: () => void }

const SCAN_EVERY_MS = 150

// Live scanning. Frames are read in this browser and thrown away; nothing is recorded or sent.
export default function QrCamera({ onScan, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const onScanRef = useRef(onScan)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    onScanRef.current = onScan
  })

  useEffect(() => {
    let stopped = false
    let timer = 0
    let stream: MediaStream | null = null

    async function start() {
      const video = videoRef.current
      if (!video) return
      try {
        if (!navigator.mediaDevices) throw new Error('no camera support')
        const opened = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
        stream = opened
        if (stopped) {
          opened.getTracks().forEach((t) => t.stop())
          return
        }
        video.srcObject = opened
        await video.play()
      } catch (err) {
        if (stopped) return
        setError(
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Camera access was blocked. Allow it in your browser settings, or choose an image instead.'
            : 'No camera could be used. Please choose an image instead.',
        )
        return
      }

      const { default: jsQR } = await import('jsqr')
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      const scan = () => {
        if (stopped) return
        if (video.videoWidth) {
          const scale = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight))
          const width = (ctx.canvas.width = Math.round(video.videoWidth * scale))
          const height = (ctx.canvas.height = Math.round(video.videoHeight * scale))
          ctx.drawImage(video, 0, 0, width, height)
          const code = jsQR(ctx.getImageData(0, 0, width, height).data, width, height)
          if (code?.data) {
            onScanRef.current(code.data)
            return
          }
        }
        timer = window.setTimeout(scan, SCAN_EVERY_MS)
      }
      scan()
    }

    void start()
    return () => {
      stopped = true
      window.clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  return (
    <div className="mt-4 rounded-xl border border-cyan-glow/40 bg-navy-950 p-3 text-center">
      {error ? (
        <p role="alert" className="p-3 text-sm text-amber-200">{error}</p>
      ) : (
        <>
          <video ref={videoRef} muted playsInline aria-label="Camera view" className="mx-auto max-h-80 w-full rounded-lg object-contain" />
          <p role="status" className="mt-2 text-sm text-slate-300">Hold the whole QR code in view. It is checked, never opened.</p>
        </>
      )}
      <button type="button" onClick={onClose} className="mt-3 rounded-md border border-white/20 px-4 py-2 text-sm hover:border-cyan-glow">Close camera</button>
    </div>
  )
}
