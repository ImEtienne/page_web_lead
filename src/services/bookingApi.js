const MOCK_STORAGE_KEY = 'lead-bookings-v1'

export const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
  '17:00',
  '17:30',
]

const ALLOWED_TOKENS = ['LEADCOACH2026', 'QR-TEST-1234', 'DEMO-COACH-BOOKING']

export function validateToken(token) {
  if (import.meta.env.DEV) {
    return {
      valid: true,
      message: 'Mode developpement: token ignore.',
    }
  }

  if (!token) {
    return {
      valid: false,
      message: 'Lien invalide: token manquant. Merci de rescanner le QR code.',
    }
  }

  if (!/^[A-Za-z0-9_-]{8,120}$/.test(token)) {
    return {
      valid: false,
      message: 'Lien invalide: format de token non reconnu.',
    }
  }

  const openMode = import.meta.env.VITE_TOKEN_OPEN_MODE === 'true'
  if (!openMode && !ALLOWED_TOKENS.includes(token)) {
    return {
      valid: false,
      message:
        'Ce lien est valide en format mais non autorise. Passez VITE_TOKEN_OPEN_MODE=true pour les tests.',
    }
  }

  return {
    valid: true,
    message: 'Lien verifie. Selectionnez votre creneau.',
  }
}

export async function fetchTakenSlots({ coach, token, fromDate, toDate }) {
  const apiBase = import.meta.env.VITE_BOOKING_API_BASE_URL
  if (apiBase) {
    const query = new URLSearchParams({
      coach,
      token,
      from: formatDate(fromDate),
      to: formatDate(toDate),
    })

    const response = await fetch(`${apiBase}/slots?${query.toString()}`)
    if (!response.ok) {
      throw new Error('API slots failed')
    }
    const data = await response.json()
    return Array.isArray(data.takenSlots) ? data.takenSlots : []
  }

  return buildMockTakenSlots(coach, fromDate, toDate)
}

export async function submitBooking(payload) {
  const apiBase = import.meta.env.VITE_BOOKING_API_BASE_URL
  if (apiBase) {
    const response = await fetch(`${apiBase}/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      throw new Error('API booking failed')
    }

    return response.json()
  }

  const existing = readMockBookings()
  const bookingId = `BK-${Date.now().toString(36).toUpperCase()}`
  const record = {
    bookingId,
    ...payload,
  }

  localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify([record, ...existing]))

  return {
    bookingId,
    mode: 'mock-local',
    status: 'saved',
  }
}

function buildMockTakenSlots(coach, fromDate, toDate) {
  const map = new Set()
  const cursor = new Date(fromDate)
  const coachSeed = hashCoach(coach)

  while (cursor <= toDate) {
    const day = cursor.getDay()
    const dayIndex = Math.floor((cursor.getTime() / 86400000) % 31)

    if (day !== 0) {
      const firstIdx = (coachSeed + dayIndex) % TIME_SLOTS.length
      const secondIdx = (coachSeed * 3 + dayIndex + 2) % TIME_SLOTS.length

      map.add(`${formatDate(cursor)}T${TIME_SLOTS[firstIdx]}`)
      map.add(`${formatDate(cursor)}T${TIME_SLOTS[secondIdx]}`)
    }

    cursor.setDate(cursor.getDate() + 1)
  }

  for (const booking of readMockBookings()) {
    if (booking.coach === coach && booking.slotDateTime) {
      map.add(booking.slotDateTime)
    }
  }

  return Array.from(map)
}

function readMockBookings() {
  try {
    const raw = localStorage.getItem(MOCK_STORAGE_KEY)
    if (!raw) {
      return []
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function hashCoach(coach) {
  let value = 0
  for (let i = 0; i < coach.length; i += 1) {
    value = (value * 31 + coach.charCodeAt(i)) % 997
  }
  return value
}

function formatDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}