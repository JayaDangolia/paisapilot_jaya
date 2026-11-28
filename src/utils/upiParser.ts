import { BudgetCategoryId } from '../types';

export interface ParsedUpiPayload {
  valid: boolean;
  error?: string;
  payeeName: string;
  upiId: string;
  amount: number | null;
  note?: string;
  suggestedCategoryId: BudgetCategoryId;
  rawSource: 'qr' | 'manual' | 'demo';
}

const UPI_ID_REGEX = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,32}$/;

function sanitizeText(value: string | null | undefined, maxLen = 60): string {
  if (!value) return '';
  return value
    .replace(/[<>"'`\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function inferCategoryFromMerchant(name: string, note = ''): BudgetCategoryId {
  const hay = `${name} ${note}`.toLowerCase();
  if (
    hay.includes('general') ||
    hay.includes('kirana') ||
    hay.includes('mart') ||
    hay.includes('grocery') ||
    hay.includes('groceries') ||
    hay.includes('fresh') ||
    hay.includes('dairy')
  ) {
    return 'groceries';
  }
  if (
    hay.includes('cafe') ||
    hay.includes('coffee') ||
    hay.includes('chai') ||
    hay.includes('restaurant') ||
    hay.includes('food') ||
    hay.includes('bakery') ||
    hay.includes('dining')
  ) {
    return 'food';
  }
  if (
    hay.includes('metro') ||
    hay.includes('cab') ||
    hay.includes('fuel') ||
    hay.includes('petrol') ||
    hay.includes('uber') ||
    hay.includes('travel')
  ) {
    return 'travel';
  }
  if (
    hay.includes('pharmacy') ||
    hay.includes('medical') ||
    hay.includes('salon') ||
    hay.includes('chemist')
  ) {
    return 'personal_care';
  }
  if (hay.includes('cinema') || hay.includes('movie') || hay.includes('bookmyshow')) {
    return 'entertainment';
  }
  return 'shopping';
}

/**
 * Parses untrusted QR / manual input strictly as UPI payment metadata.
 * Rejects non-UPI schemes (e.g. http/https/javascript URLs) and invalid VPAs.
 */
export function parseUntrustedUpiInput(
  rawInput: string,
  source: 'qr' | 'manual' | 'demo' = 'qr'
): ParsedUpiPayload {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'QR code is empty.',
      payeeName: '',
      upiId: '',
      amount: null,
      suggestedCategoryId: 'groceries',
      rawSource: source,
    };
  }

  // Reject web URLs, deep links, or script payloads
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('http://') ||
    lower.startsWith('https://') ||
    lower.startsWith('javascript:') ||
    lower.startsWith('data:')
  ) {
    return {
      valid: false,
      error: 'Unsupported QR code: external web links are blocked for your safety. Please scan a valid UPI QR.',
      payeeName: '',
      upiId: '',
      amount: null,
      suggestedCategoryId: 'groceries',
      rawSource: source,
    };
  }

  // Standard UPI URI: upi://pay?pa=...&pn=...&am=...
  if (lower.startsWith('upi://pay')) {
    try {
      const queryIndex = trimmed.indexOf('?');
      if (queryIndex === -1) {
        return {
          valid: false,
          error: 'Invalid UPI QR: missing payment parameters.',
          payeeName: '',
          upiId: '',
          amount: null,
          suggestedCategoryId: 'groceries',
          rawSource: source,
        };
      }
      const params = new URLSearchParams(trimmed.slice(queryIndex + 1));
      const pa = sanitizeText(params.get('pa'), 96);
      if (!UPI_ID_REGEX.test(pa)) {
        return {
          valid: false,
          error: 'Invalid UPI ID inside QR code.',
          payeeName: '',
          upiId: '',
          amount: null,
          suggestedCategoryId: 'groceries',
          rawSource: source,
        };
      }

      const pn = sanitizeText(params.get('pn'), 60) || pa.split('@')[0];
      const tn = sanitizeText(params.get('tn'), 80);
      const amRaw = params.get('am');
      let amount: number | null = null;
      if (amRaw !== null && amRaw.trim() !== '') {
        const parsedAmount = Number(amRaw);
        if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 1000000) {
          return {
            valid: false,
            error: 'QR contains an invalid payment amount.',
            payeeName: '',
            upiId: '',
            amount: null,
            suggestedCategoryId: 'groceries',
            rawSource: source,
          };
        }
        amount = Math.round(parsedAmount);
      }

      return {
        valid: true,
        payeeName: pn,
        upiId: pa,
        amount,
        note: tn || undefined,
        suggestedCategoryId: inferCategoryFromMerchant(pn, tn),
        rawSource: source,
      };
    } catch {
      return {
        valid: false,
        error: 'Malformed UPI QR payload.',
        payeeName: '',
        upiId: '',
        amount: null,
        suggestedCategoryId: 'groceries',
        rawSource: source,
      };
    }
  }

  // Bare UPI ID entered manually
  const cleanId = sanitizeText(trimmed, 96);
  if (UPI_ID_REGEX.test(cleanId)) {
    const inferredName = cleanId
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
    return {
      valid: true,
      payeeName: inferredName || 'UPI Merchant',
      upiId: cleanId,
      amount: null,
      suggestedCategoryId: inferCategoryFromMerchant(inferredName),
      rawSource: source,
    };
  }

  return {
    valid: false,
    error: 'Unrecognised QR format. Please scan a valid UPI payment QR or enter a UPI ID (e.g. name@upi).',
    payeeName: '',
    upiId: '',
    amount: null,
    suggestedCategoryId: 'groceries',
    rawSource: source,
  };
}

export const DEMO_UPI_QR_PAYLOAD =
  'upi://pay?pa=sharmastore@upi&pn=Sharma%20General%20Store&am=450&cu=INR&tn=Monthly%20groceries';
