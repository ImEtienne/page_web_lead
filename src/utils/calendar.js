const MONTHS_FR = [
  'Janvier',
  'Fevrier',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Aout',
  'Septembre',
  'Octobre',
  'Novembre',
  'Decembre',
]

export function formatMonthLabel(date) {
  return `${MONTHS_FR[date.getMonth()]} ${date.getFullYear()}`
}

export function getDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function buildMonthMatrix(viewMonth) {
  const year = viewMonth.getFullYear()
  const month = viewMonth.getMonth()
  const firstOfMonth = new Date(year, month, 1)
  const firstWeekday = (firstOfMonth.getDay() + 6) % 7
  const firstCell = new Date(year, month, 1 - firstWeekday)

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(firstCell)
    date.setDate(firstCell.getDate() + index)

    return {
      date,
      isCurrentMonth: date.getMonth() === month,
    }
  })
}

export function getPreviousMonth(viewMonth) {
  return new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1)
}

export function getNextMonth(viewMonth) {
  return new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1)
}

export function isSameDay(left, right) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  )
}

export function toLocalDateTimeValue(dateTimeIso) {
  const parsed = new Date(dateTimeIso)
  if (Number.isNaN(parsed.getTime())) {
    return dateTimeIso
  }

  return parsed.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}