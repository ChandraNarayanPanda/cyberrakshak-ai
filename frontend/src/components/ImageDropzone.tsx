import { useEffect, useState } from 'react'

const MAX_BYTES = 5 * 1024 * 1024
const OK_TYPES = ['image/png', 'image/jpeg', 'image/webp']

type Props = {
  id: string
  file: File | null
  onFile: (file: File | null) => void
  onError: (message: string | null) => void
}

export default function ImageDropzone({ id, file, onFile, onError }: Props) {
  const [preview, setPreview] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    if (!file) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function accept(f: File | null) {
    onError(null)
    if (!f) {
      onFile(null)
      return
    }
    if (!OK_TYPES.includes(f.type)) {
      onFile(null)
      onError('Please choose a PNG, JPEG or WEBP image.')
      return
    }
    if (f.size > MAX_BYTES) {
      onFile(null)
      onError('That image is larger than 5 MB. Please use a smaller screenshot.')
      return
    }
    onFile(f)
  }

  // Paste a screenshot with Ctrl + V
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith('image/'))
      const pasted = item?.getAsFile()
      if (pasted) accept(pasted)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  })

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); accept(e.dataTransfer.files?.[0] ?? null) }}
        className={`rounded-xl border-2 border-dashed p-6 text-center transition focus-within:border-cyan-glow ${
          dragging ? 'border-cyan-glow bg-cyan-glow/10' : 'border-white/20'
        }`}
      >
        <input
          id={id}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={(e) => {
            accept(e.target.files?.[0] ?? null)
            e.target.value = ''
          }}
        />
        <label htmlFor={id} className="inline-block cursor-pointer rounded-md bg-electric px-5 py-2.5 font-medium hover:bg-blue-500">
          Choose an image
        </label>
        <p className="mt-3 text-sm text-slate-300">
          or drag and drop it here, or paste a screenshot with <kbd className="rounded bg-white/10 px-1.5">Ctrl</kbd> + <kbd className="rounded bg-white/10 px-1.5">V</kbd>
        </p>
        <p className="mt-1 text-xs text-slate-500">PNG, JPEG or WEBP, up to 5 MB</p>
        {file && <p className="mt-3 text-sm text-cyan-glow">Selected: {file.name}</p>}
      </div>
      {preview && (
        <img src={preview} alt="Preview of the image you selected" className="mx-auto mt-4 max-h-72 rounded-lg border border-white/10 object-contain" />
      )}
    </div>
  )
}
