// Currency conversion utility
// USD to JPY exchange rate (approximate)
const USD_TO_JPY = 150

const LOCALES = { USD: 'en-US', JPY: 'ja-JP' }
const SYMBOLS = { USD: '$', JPY: '¥' }

export function convertAmount(amount, currency = 'USD') {
  const value = Number.isFinite(amount) ? amount : 0
  if (currency === 'JPY') {
    return Math.round(value * USD_TO_JPY)
  }
  return value
}

function format(amount, currency, options) {
  const value = convertAmount(amount, currency)
  const code = currency === 'JPY' ? 'JPY' : 'USD'
  const sign = value < 0 ? '-' : ''
  return `${sign}${SYMBOLS[code]}${Math.abs(value).toLocaleString(LOCALES[code], options)}`
}

export function formatCurrency(amount, currency = 'USD') {
  return format(amount, currency, { maximumFractionDigits: 0 })
}

// Yen has no minor unit, so `decimals` only applies to USD
export function formatCurrencyWithDecimals(amount, currency = 'USD', decimals = 0) {
  const digits = currency === 'JPY' ? 0 : decimals
  return format(amount, currency, { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

// Short form for chart axes and bar labels, e.g. $1.5M or ¥2.3億
export function formatCompactCurrency(amount, currency = 'USD') {
  return format(amount, currency, { notation: 'compact', maximumFractionDigits: 1 })
}

// Rounded-up axis maximum (in USD) and its tick labels, top to bottom.
// Rounding happens in the displayed currency so the labels stay round.
export function getCurrencyAxis(maxAmount, currency = 'USD', intervals = 5) {
  const rate = currency === 'JPY' ? USD_TO_JPY : 1
  const shownMax = Math.max(maxAmount * rate, 1)
  const power = 10 ** Math.floor(Math.log10(shownMax))
  const niceMax = [1, 2, 2.5, 5, 10].find(step => step * power >= shownMax) * power
  const max = niceMax / rate
  const ticks = Array.from({ length: intervals + 1 }, (_, i) => {
    const fraction = (intervals - i) / intervals
    return { fraction, label: formatCompactCurrency(max * fraction, currency) }
  })
  return { max, ticks }
}
