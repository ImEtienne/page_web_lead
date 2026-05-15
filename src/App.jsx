import { useEffect, useMemo, useState } from 'react'
import './App.css'
import { getDateKey, toLocalDateTimeValue } from './utils/calendar'
import {
  fetchTakenSlots,
  submitBooking,
  TIME_SLOTS,
  validateToken,
} from './services/bookingApi'

const initialContext = getInitialContext()

function App() {
  const [coach] = useState(initialContext.coach)
  const [token] = useState(initialContext.token)
  const [tokenStatus] = useState(initialContext.tokenStatus)
  const [step, setStep] = useState(1)
  const [selectedDate, setSelectedDate] = useState(null)
  const [selectedTime, setSelectedTime] = useState('')
  const [takenSlotSet, setTakenSlotSet] = useState(new Set())
  const [isLoadingSlots, setIsLoadingSlots] = useState(tokenStatus.valid)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState(null)

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
  })

  useEffect(() => {
    if (!tokenStatus.valid) {
      return
    }

    const fromDate = new Date()
    const toDate = new Date()
    toDate.setDate(toDate.getDate() + 35)

    fetchTakenSlots({ coach, token, fromDate, toDate })
      .then((slots) => {
        setTakenSlotSet(new Set(slots))

        setSelectedDate((current) => {
          if (current) {
            return current
          }

          const firstAvailable = findFirstAvailableDate(slots, fromDate)
          return firstAvailable || null
        })
      })
      .catch(() => {
        setError('Impossible de charger les creneaux. Reessayez dans un instant.')
      })
      .finally(() => {
        setIsLoadingSlots(false)
      })
  }, [coach, token, tokenStatus.valid])

  const selectedDateKey = selectedDate ? getDateKey(selectedDate) : null

  const quickSlots = useMemo(() => buildQuickSlots(takenSlotSet, 6), [takenSlotSet])

  const canGoNext = Boolean(selectedDateKey && selectedTime)

  const canSubmit =
    tokenStatus.valid &&
    form.fullName.trim() &&
    form.phone.trim() &&
    canGoNext &&
    !isSubmitting

  const title = `Reservez avec ${coach}`

  function handleFormChange(event) {
    const { name, value, type, checked } = event.target
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  function handleSelectQuickSlot(slot) {
    setSelectedDate(fromDateKey(slot.dateKey))
    setSelectedTime(slot.time)
  }

  function handleNextStep() {
    if (!canGoNext) {
      return
    }
    setStep(2)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setConfirmation(null)

    if (!canSubmit) {
      setError('Merci de remplir tous les champs obligatoires.')
      return
    }

    const selectedDateTime = `${selectedDateKey}T${selectedTime}`
    if (takenSlotSet.has(selectedDateTime)) {
      setError('Ce creneau vient d etre pris. Merci de choisir une autre heure.')
      return
    }

    setIsSubmitting(true)

    const splitName = splitFullName(form.fullName)

    const payload = {
      coach,
      token,
      fullName: form.fullName.trim(),
      firstName: splitName.firstName,
      lastName: splitName.lastName,
      phone: form.phone.trim(),
      duration: '30 min',
      consent: true,
      slotDateTime: selectedDateTime,
      slotDate: selectedDateKey,
      slotTime: selectedTime,
      source: 'qr-lead-page-vite',
      createdAt: new Date().toISOString(),
    }

    try {
      const response = await submitBooking(payload)
      setTakenSlotSet((current) => {
        const nextSet = new Set(current)
        nextSet.add(selectedDateTime)
        return nextSet
      })

      setConfirmation({
        bookingId: response.bookingId,
        slotDateTime: selectedDateTime,
        mode: response.mode,
      })

      setSelectedTime('')
      setForm({
        fullName: '',
        phone: '',
      })
      setStep(1)
    } catch {
      setError('La reservation a echoue. Verifiez la connexion puis reessayez.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="page">
      <section className="panel funnel">
        <p className="funnel-kicker">Reservation express</p>
        <h1>{title}</h1>

        <div className={`token-banner ${tokenStatus.valid ? 'ok' : 'error'}`}>
          {tokenStatus.message}
        </div>

        {tokenStatus.valid ? (
          <>
            <div className="steps">
              <span className={step === 1 ? 'active' : ''}>1. Creneau</span>
              <span className={step === 2 ? 'active' : ''}>2. Coordonnees</span>
            </div>

            {step === 1 ? (
              <div className="step-panel">
                <div className="quick-slot-grid">
                  {isLoadingSlots ? (
                    <p className="quick-message">Chargement...</p>
                  ) : null}

                  {!isLoadingSlots && quickSlots.length === 0 ? (
                    <p className="quick-message">Aucun creneau proche disponible.</p>
                  ) : null}

                  {!isLoadingSlots
                    ? quickSlots.map((slot) => (
                        <button
                          key={slot.dateTime}
                          type="button"
                          className={`quick-slot ${
                            selectedDateKey === slot.dateKey && selectedTime === slot.time
                              ? 'selected'
                              : ''
                          }`}
                          onClick={() => handleSelectQuickSlot(slot)}
                        >
                          <span>{slot.dayLabel}</span>
                          <strong>{slot.time}</strong>
                        </button>
                      ))
                    : null}
                </div>

                <button
                  type="button"
                  className="cta"
                  disabled={!canGoNext}
                  onClick={handleNextStep}
                >
                  Suivant
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="step-form">
                <input
                  name="fullName"
                  placeholder="Nom complet"
                  value={form.fullName}
                  onChange={handleFormChange}
                  required
                />
                <input
                  name="phone"
                  type="tel"
                  placeholder="Numero de telephone"
                  value={form.phone}
                  onChange={handleFormChange}
                  required
                />

                <div className="slot-recap">
                  {selectedDate && selectedTime
                    ? toLocalDateTimeValue(`${selectedDateKey}T${selectedTime}`)
                    : 'Aucun creneau'}
                </div>

                <div className="step-actions">
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => setStep(1)}
                  >
                    Retour
                  </button>
                  <button type="submit" className="cta" disabled={!canSubmit}>
                    {isSubmitting ? 'Envoi...' : 'Confirmer'}
                  </button>
                </div>
              </form>
            )}

            {error ? <p className="alert error">{error}</p> : null}

            {confirmation ? (
              <p className="alert success">
                C est reserve. Ref: {confirmation.bookingId}. Creneau:{' '}
                {toLocalDateTimeValue(confirmation.slotDateTime)}.
              </p>
            ) : null}
          </>
        ) : null}
      </section>
    </main>
  )
}

function sanitizeText(value) {
  if (!value) {
    return ''
  }
  return value.trim().replace(/[<>]/g, '').slice(0, 80)
}

function getInitialContext() {
  const params = new URLSearchParams(window.location.search)
  const rawCoach = params.get('coach')
  const coachName = sanitizeText(rawCoach) || 'votre coach'
  const tokenValue = params.get('token') || ''

  return {
    coach: coachName,
    token: tokenValue,
    tokenStatus: validateToken(tokenValue),
  }
}

function hasFreeSlot(dateKey, takenSlotSet) {
  return TIME_SLOTS.some((time) => !takenSlotSet.has(`${dateKey}T${time}`))
}

function findFirstAvailableDate(takenSlots, fromDate) {
  const set = new Set(takenSlots)
  const cursor = new Date(fromDate)

  for (let i = 0; i < 62; i += 1) {
    const key = getDateKey(cursor)
    if (hasFreeSlot(key, set)) {
      return new Date(cursor)
    }
    cursor.setDate(cursor.getDate() + 1)
  }

  return null
}

function buildQuickSlots(takenSlotSet, count) {
  const items = []
  const now = new Date()
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  let scannedDays = 0

  while (items.length < count && scannedDays < 40) {
    const dateKey = getDateKey(cursor)
    for (const time of TIME_SLOTS) {
      const dateTime = `${dateKey}T${time}`
      if (!takenSlotSet.has(dateTime)) {
        items.push({
          dateKey,
          time,
          dateTime,
          dayLabel: formatDayLabel(cursor),
        })
        if (items.length === count) {
          break
        }
      }
    }
    cursor.setDate(cursor.getDate() + 1)
    scannedDays += 1
  }

  return items
}

function fromDateKey(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function formatDayLabel(date) {
  return date.toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: '2-digit',
  })
}

function splitFullName(fullName) {
  const clean = fullName.trim().replace(/\s+/g, ' ')
  if (!clean) {
    return { firstName: '', lastName: '' }
  }

  const parts = clean.split(' ')
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: '' }
  }

  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
  }
}

export default App
