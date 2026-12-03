/**
 * Recorta al centro (cuadrado) y reduce una imagen a `size` px, y la devuelve como JPEG.
 * Sirve para la foto de perfil: pesa poco, todas se ven igual y se descartan los metadatos (p. ej. la ubicación).
 */
export async function squareThumbnail(file: File, size = 256): Promise<File> {
  const bitmap = await createImageBitmap(file)
  try {
    const side = Math.min(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Este navegador no puede procesar la imagen')
    ctx.fillStyle = '#fff' // los PNG con transparencia quedan sobre blanco
    ctx.fillRect(0, 0, size, size)
    ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
    const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, 'image/jpeg', 0.9))
    if (!blob) throw new Error('No se pudo procesar la imagen')
    return new File([blob], 'foto.jpg', { type: 'image/jpeg' })
  } finally { bitmap.close() }
}
