/**
 * Draws a picked photo again at no more than 1200 px a side, as a JPEG data URL, so a 10 MB phone photo is a
 * quick upload. Redrawing also leaves its location behind before anything is sent; the server does the same
 * again, since it cannot trust the browser. Throws if the browser cannot read the file (HEIC, outside Safari).
 */
const SIDE = 1200

export async function shrinkPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = Math.min(1, SIDE / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('no canvas')
    // A see-through PNG would otherwise turn black as a JPEG.
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const data = canvas.toDataURL('image/jpeg', 0.85)
    if (!data.startsWith('data:image/jpeg;base64,')) throw new Error('empty photo')
    return data
  } finally {
    URL.revokeObjectURL(url)
  }
}
