import { useEffect, useRef } from 'react'

type Props = { file: File; alt: string; className?: string }

// Shows a picked image without uploading it. The temporary object URL is created and
// released by the effect, and set on the <img> directly, so no React state is needed.
export default function FilePreview({ file, alt, className }: Props) {
  const ref = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const url = URL.createObjectURL(file)
    if (ref.current) ref.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])

  return <img ref={ref} alt={alt} className={className} />
}
