import * as pdfjsLib from 'pdfjs-dist'

pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'

const pdfDataUrlCache = new Map()

function isPdfSource(src) {
  return /\.pdf($|[?#])/i.test(src)
}

async function decodeImageElement(src) {
  const img = new Image()
  img.decoding = 'async'
  img.src = src

  if (typeof img.decode === 'function') {
    await img.decode()
  } else {
    await new Promise((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('Image failed to load'))
    })
  }

  return img
}

async function renderPdfPageToDataUrl(url) {
  if (pdfDataUrlCache.has(url)) {
    return pdfDataUrlCache.get(url)
  }

  const pdf = await pdfjsLib.getDocument({
    url,
    disableRange: true,
    disableStream: true,
  }).promise

  const page = await pdf.getPage(1)
  const viewport = page.getViewport({ scale: 2.0 })
  const canvas = document.createElement('canvas')
  canvas.width = viewport.width
  canvas.height = viewport.height

  const ctx = canvas.getContext('2d')
  await page.render({ canvasContext: ctx, viewport }).promise

  const dataUrl = canvas.toDataURL('image/webp', 0.92)
  pdfDataUrlCache.set(url, dataUrl)
  return dataUrl
}

/**
 * Preloads and decodes an image or renders page 1 of a PDF into a decoded image.
 */
export async function preloadImage(src) {
  if (!src) {
    throw new Error('Missing resumeSrc')
  }

  try {
    const resolvedSrc = isPdfSource(src) ? await renderPdfPageToDataUrl(src) : src
    return await decodeImageElement(resolvedSrc)
  } catch (err) {
    throw err instanceof Error ? err : new Error('Failed to load resume')
  }
}
