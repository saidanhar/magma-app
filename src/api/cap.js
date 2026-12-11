import { API_BASE } from './client'

export function parseCapXml(xmlText) {
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml')
  if (doc.querySelector('parsererror')) throw new Error('Format XML CAP tidak valid')

  const text = (tag) => doc.getElementsByTagName(tag)[0]?.textContent?.trim() || ''

  const params = {}
  Array.from(doc.getElementsByTagName('parameter')).forEach((p) => {
    const nama = p.getElementsByTagName('valueName')[0]?.textContent?.trim()
    if (nama) params[nama] = p.getElementsByTagName('value')[0]?.textContent?.trim() || ''
  })

  const geocodes = {}
  Array.from(doc.getElementsByTagName('geocode')).forEach((g) => {
    const nama = g.getElementsByTagName('valueName')[0]?.textContent?.trim()
    if (nama) geocodes[nama] = g.getElementsByTagName('value')[0]?.textContent?.trim() || ''
  })

  return {
    identifier: text('identifier'),
    sender: text('sender'),
    sent: text('sent'),
    status: text('status'),
    msgType: text('msgType'),
    event: text('event'),
    urgency: text('urgency'),
    severity: text('severity'),
    certainty: text('certainty'),
    headline: text('headline'),
    description: text('description'),
    instruction: text('instruction'),
    effective: text('effective'),
    expires: text('expires'),
    area: text('areaDesc'),
    circle: text('circle'),
    web: text('web'),
    params,
    geocodes,
    rawXml: xmlText,
  }
}

export function parseAtomFeedXml(xmlText) {
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml')
  if (doc.querySelector('parsererror')) throw new Error('Format Atom XML tidak valid')

  const text = (el, tag) => el.getElementsByTagName(tag)[0]?.textContent?.trim() || ''
  const entries = Array.from(doc.getElementsByTagName('entry')).map((entry) => {
    const id = text(entry, 'id')
    const linkEl = entry.getElementsByTagName('link')[0]
    const href = linkEl?.getAttribute('href') || ''
    // urn:magma:ven:{uuid} or urn:magma:vona:{noticeNumber}
    const parts = id.split(':')
    const kind = parts[2] || (href.includes('/ven/') ? 'ven' : 'vona')
    const refId = parts[3] || href.split('/').pop()
    return {
      id,
      kind,
      refId,
      title: text(entry, 'title'),
      updated: text(entry, 'updated'),
      href,
      summary: text(entry, 'summary'),
    }
  })

  return {
    title: text(doc, 'title'),
    updated: text(doc, 'updated'),
    entries,
    rawXml: xmlText,
  }
}

async function fetchXml(path) {
  const res = await fetch(`${API_BASE}${path}`)
  if (!res.ok) throw new Error(`Gagal memuat XML CAP (kode ${res.status})`)
  return res.text()
}

export async function getCapFeed() {
  const xml = await fetchXml('/public/cap/feed')
  return parseAtomFeedXml(xml)
}

export async function getCapVonaByVolcano(smithsonianId) {
  const xml = await fetchXml(`/public/cap/vona/latest/${encodeURIComponent(smithsonianId)}`)
  return parseCapXml(xml)
}

export async function getCapVonaByNotice(noticeNumber) {
  const xml = await fetchXml(`/public/cap/vona/${encodeURIComponent(noticeNumber)}`)
  return parseCapXml(xml)
}

export async function getCapVenByUuid(uuid) {
  const xml = await fetchXml(`/public/cap/ven/${encodeURIComponent(uuid)}`)
  return parseCapXml(xml)
}
