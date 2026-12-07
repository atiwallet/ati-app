export type Fiat = {
  code: string
  symbol: string
  name: string
  rate: number
}

const FIAT_KEY = 'ui:fiat'

/** Approximate FX vs 1 USDT (~USD). Demo rates for display only. */
export const FIATS: Fiat[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar', rate: 1 },
  { code: 'EUR', symbol: '€', name: 'Euro', rate: 0.92 },
  { code: 'GBP', symbol: '£', name: 'British Pound', rate: 0.79 },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', rate: 151 },
  { code: 'CNY', symbol: '¥', name: 'Chinese Yuan', rate: 7.24 },
  { code: 'KRW', symbol: '₩', name: 'South Korean Won', rate: 1350 },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', rate: 83.5 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', rate: 1.53 },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', rate: 1.36 },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', rate: 0.88 },
  { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar', rate: 7.82 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', rate: 1.34 },
  { code: 'TWD', symbol: 'NT$', name: 'New Taiwan Dollar', rate: 32.1 },
  { code: 'THB', symbol: '฿', name: 'Thai Baht', rate: 35.5 },
  { code: 'VND', symbol: '₫', name: 'Vietnamese Dong', rate: 25400 },
  { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', rate: 4.72 },
  { code: 'IDR', symbol: 'Rp', name: 'Indonesian Rupiah', rate: 15800 },
  { code: 'PHP', symbol: '₱', name: 'Philippine Peso', rate: 56.5 },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar', rate: 1.66 },
  { code: 'SEK', symbol: 'kr', name: 'Swedish Krona', rate: 10.5 },
  { code: 'NOK', symbol: 'kr', name: 'Norwegian Krone', rate: 10.8 },
  { code: 'DKK', symbol: 'kr', name: 'Danish Krone', rate: 6.88 },
  { code: 'PLN', symbol: 'zł', name: 'Polish Zloty', rate: 3.95 },
  { code: 'CZK', symbol: 'Kč', name: 'Czech Koruna', rate: 23.2 },
  { code: 'HUF', symbol: 'Ft', name: 'Hungarian Forint', rate: 365 },
  { code: 'RON', symbol: 'lei', name: 'Romanian Leu', rate: 4.58 },
  { code: 'BGN', symbol: 'лв', name: 'Bulgarian Lev', rate: 1.80 },
  { code: 'TRY', symbol: '₺', name: 'Turkish Lira', rate: 32.2 },
  { code: 'RUB', symbol: '₽', name: 'Russian Ruble', rate: 92 },
  { code: 'UAH', symbol: '₴', name: 'Ukrainian Hryvnia', rate: 41 },
  { code: 'ILS', symbol: '₪', name: 'Israeli Shekel', rate: 3.68 },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', rate: 3.67 },
  { code: 'SAR', symbol: '﷼', name: 'Saudi Riyal', rate: 3.75 },
  { code: 'QAR', symbol: 'ر.ق', name: 'Qatari Riyal', rate: 3.64 },
  { code: 'KWD', symbol: 'د.ك', name: 'Kuwaiti Dinar', rate: 0.31 },
  { code: 'BHD', symbol: '.د.ب', name: 'Bahraini Dinar', rate: 0.38 },
  { code: 'OMR', symbol: 'ر.ع.', name: 'Omani Rial', rate: 0.39 },
  { code: 'EGP', symbol: 'E£', name: 'Egyptian Pound', rate: 48.5 },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand', rate: 18.6 },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira', rate: 1550 },
  { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling', rate: 129 },
  { code: 'GHS', symbol: 'GH₵', name: 'Ghanaian Cedi', rate: 15.5 },
  { code: 'MAD', symbol: 'د.م.', name: 'Moroccan Dirham', rate: 10.0 },
  { code: 'TND', symbol: 'د.ت', name: 'Tunisian Dinar', rate: 3.12 },
  { code: 'DZD', symbol: 'د.ج', name: 'Algerian Dinar', rate: 134 },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real', rate: 5.05 },
  { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso', rate: 17.1 },
  { code: 'ARS', symbol: 'AR$', name: 'Argentine Peso', rate: 890 },
  { code: 'CLP', symbol: 'CL$', name: 'Chilean Peso', rate: 950 },
  { code: 'COP', symbol: 'CO$', name: 'Colombian Peso', rate: 3950 },
  { code: 'PEN', symbol: 'S/', name: 'Peruvian Sol', rate: 3.72 },
  { code: 'UYU', symbol: '$U', name: 'Uruguayan Peso', rate: 39.5 },
  { code: 'PKR', symbol: '₨', name: 'Pakistani Rupee', rate: 278 },
  { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', rate: 110 },
  { code: 'LKR', symbol: 'Rs', name: 'Sri Lankan Rupee', rate: 305 },
  { code: 'NPR', symbol: 'रू', name: 'Nepalese Rupee', rate: 133 },
  { code: 'MMK', symbol: 'K', name: 'Myanmar Kyat', rate: 2100 },
  { code: 'KHR', symbol: '៛', name: 'Cambodian Riel', rate: 4100 },
]

export function loadFiat(): Fiat {
  const code = localStorage.getItem(FIAT_KEY)
  if (code) {
    const found = FIATS.find(f => f.code === code)
    if (found) return found
  }
  return FIATS[0]!
}

export function saveFiat(code: string) {
  localStorage.setItem(FIAT_KEY, code)
}

export function formatFiatApprox(usdt: number, fiat: Fiat): string {
  const n = usdt * fiat.rate
  const abs = Math.abs(n)
  const digits = abs >= 1000 ? 0 : abs >= 100 ? 1 : 2
  const formatted = n.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
  return `≈ ${fiat.symbol}${formatted}`
}
