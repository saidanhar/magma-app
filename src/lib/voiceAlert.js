import { LEVELS } from './levels'

let activeAudioCtx = null
let activeSirenTimer = null

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'
}

export function stopSpeech() {
  if (!isSpeechSupported()) return
  try {
    window.speechSynthesis.cancel()
  } catch {
    // ignore
  }
}

export function speakGuidance(text, { rate = 0.94, pitch = 1.0, onStart, onEnd } = {}) {
  if (!text) return false
  if (!isSpeechSupported()) {
    onEnd?.()
    return false
  }

  try {
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = 'id-ID'
    utter.rate = rate
    utter.pitch = pitch

    const voices = window.speechSynthesis.getVoices?.() || []
    const idVoice =
      voices.find((v) => v.lang?.toLowerCase().startsWith('id')) ||
      voices.find((v) => v.name?.toLowerCase().includes('indonesia'))
    if (idVoice) utter.voice = idVoice

    utter.onstart = () => onStart?.()
    utter.onend = () => onEnd?.()
    utter.onerror = () => onEnd?.()

    onStart?.()
    window.speechSynthesis.speak(utter)
    return true
  } catch {
    onEnd?.()
    return false
  }
}

export function stopSiren() {
  if (activeSirenTimer) {
    clearTimeout(activeSirenTimer)
    activeSirenTimer = null
  }
  if (activeAudioCtx) {
    try {
      activeAudioCtx.close()
    } catch {
      // ignore
    }
    activeAudioCtx = null
  }
}

export function playGentleSiren({ cycles = 3 } = {}) {
  if (typeof window === 'undefined') return false
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return false

  stopSiren()
  try {
    const ctx = new AudioCtx()
    activeAudioCtx = ctx
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }

    const now = ctx.currentTime
    const stepDur = 0.42
    const gap = 0.14

    for (let i = 0; i < cycles; i++) {
      const t0 = now + i * (stepDur * 2 + gap)
      const tones = [
        { start: t0, freq: 523.25 },
        { start: t0 + stepDur, freq: 659.25 },
      ]

      for (const tone of tones) {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(tone.freq, tone.start)

        gain.gain.setValueAtTime(0.0001, tone.start)
        gain.gain.exponentialRampToValueAtTime(0.11, tone.start + 0.06)
        gain.gain.exponentialRampToValueAtTime(0.0001, tone.start + stepDur - 0.02)

        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(tone.start)
        osc.stop(tone.start + stepDur)
      }
    }

    const totalMs = Math.ceil((cycles * (stepDur * 2 + gap) + 0.3) * 1000)
    activeSirenTimer = setTimeout(() => {
      stopSiren()
    }, totalMs)
    return true
  } catch {
    return false
  }
}

export function buildVoiceMessage({
  volcanoName,
  level = 1,
  distanceKm,
  windInAshCone = false,
  plumeToLabel = '',
  bestShelter = null,
  familyAlertCount = 0,
}) {
  const lvlInfo = LEVELS[Number(level)] || LEVELS[1]
  const gName = volcanoName ? `Gunung ${volcanoName}` : 'gunung api terdekat'
  const distPart = Number.isFinite(Number(distanceKm))
    ? `Jarak Anda sekitar ${distanceKm} kilometer dari kawah.`
    : ''

  let intro = 'Informasi keselamatan dari SIGAP.'
  if (Number(level) >= 4) {
    intro = 'Perhatian darurat!'
  } else if (Number(level) >= 2 || windInAshCone) {
    intro = 'Perhatian!'
  }

  const statusPart = `Status ${gName} saat ini berada pada ${lvlInfo.label}.`

  let windPart = ''
  if (windInAshCone) {
    windPart = `Arah angin sedang membawa sebaran abu vulkanik menuju lokasi Anda. Gunakan masker, kacamata pelindung, dan tutup pintu jendela.`
  } else if (plumeToLabel) {
    windPart = `Sebaran angin abu mengarah ke ${plumeToLabel}, menjauhi posisi Anda saat ini.`
  }

  let routePart
  if (Number(level) >= 3 || windInAshCone) {
    if (bestShelter) {
      routePart = `Segera siapkan tas siaga dan menuju titik kumpul aman terdekat di ${bestShelter.name}, arah ${bestShelter.moveDirection}, sekitar ${bestShelter.distFromUser} kilometer, yang berlawanan dengan arah angin abu.`
    } else {
      routePart = lvlInfo.action
    }
  } else if (Number(level) === 2) {
    routePart = 'Tetap tenang, siapkan tas siaga, dan pantau informasi resmi PVMBG.'
  } else {
    routePart = 'Kondisi sekitar terpantau aman. Anda dapat beraktivitas seperti biasa.'
  }

  const familyPart =
    familyAlertCount > 0
      ? `Catatan Radar Keluarga: ada ${familyAlertCount} lokasi keluarga yang berada di zona waspada atau bahaya.`
      : ''

  return [intro, statusPart, distPart, windPart, routePart, familyPart].filter(Boolean).join(' ')
}
