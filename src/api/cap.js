import { PUBLIC_BASE } from './client'

export function parseCap(xmlText) {
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml')
  if (doc.querySelector('parsererror')) throw new Error('Format XML tidak valid')

  const text = (tag) => doc.getElementsByTagName(tag)[0]?.textContent?.trim() || ''

  const params = {}
  Array.from(doc.getElementsByTagName('parameter')).forEach((p) => {
    const nama = p.getElementsByTagName('valueName')[0]?.textContent
    params[nama] = p.getElementsByTagName('value')[0]?.textContent
  })

  return {
    headline: text('headline'),
    description: text('description'),
    instruction: text('instruction'),
    severity: text('severity'),
    effective: text('effective'),
    expires: text('expires'),
    area: text('areaDesc'),
    web: text('web'),
    params,
  }
}

export async function getVonaTerkini(smithsonianId) {
  const res = await fetch(`${PUBLIC_BASE}/public/cap/vona/latest/${smithsonianId}`)
  if (!res.ok) throw new Error(`Permintaan gagal (kode ${res.status})`)
  return parseCap(await res.text())
}