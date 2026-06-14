const Tesseract = require('tesseract.js');

/**
 * Category keyword map for UPI screenshot text
 */
const CATEGORY_KEYWORDS = {
  Food: [
    'zomato', 'swiggy', 'dominos', 'pizza', 'burger', 'restaurant', 'cafe',
    'canteen', 'dhaba', 'hotel', 'food', 'kitchen', 'biryani', 'maggi',
    'mcdonald', 'kfc', 'subway', 'starbucks', 'chai', 'bakers', 'bakery',
  ],
  Travel: [
    'uber', 'ola', 'rapido', 'irctc', 'railway', 'metro', 'bus', 'auto',
    'taxi', 'cab', 'petrol', 'fuel', 'airways', 'airline', 'makemytrip',
    'goibibo', 'redbus', 'yatra', 'travel',
  ],
  Entertainment: [
    'netflix', 'amazon prime', 'hotstar', 'spotify', 'bookmyshow', 'pvr',
    'inox', 'cinema', 'movie', 'gaming', 'steam', 'playstation',
  ],
  Education: [
    'udemy', 'coursera', 'byju', 'unacademy', 'vedantu', 'book', 'library',
    'university', 'college', 'school', 'tuition', 'exam', 'coaching',
  ],
  Shopping: [
    'amazon', 'flipkart', 'myntra', 'meesho', 'ajio', 'nykaa', 'snapdeal',
    'reliance', 'dmart', 'big bazaar', 'mall', 'store', 'shop',
  ],
  Health: [
    'apollo', 'medplus', 'pharma', 'medical', 'hospital', 'clinic', 'doctor',
    'gym', 'fitness', 'cure', 'health', 'pharmacy', 'chemist', 'lab',
  ],
};

/**
 * Parse OCR text extracted from UPI screenshot
 */
function parseUPIText(rawText) {
  const text = rawText.toLowerCase();
  const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean);

  // ── AMOUNT ──────────────────────────────────────────────────────────────────
  let amount = 0;
  const amountPatterns = [
    /₹\s*([\d,]+(?:\.\d{1,2})?)/,                    // ₹1,250.00
    /rs\.?\s*([\d,]+(?:\.\d{1,2})?)/i,               // Rs 1250
    /inr\s*([\d,]+(?:\.\d{1,2})?)/i,                 // INR 1250
    /paid\s+(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)/i,  // paid 250
    /amount\s*:?\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)/i, // amount: 250
    /debit(?:ed)?\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)/i, // debited 250
    /sent\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)/i,  // sent 250
    /([\d,]+(?:\.\d{2}))/,                            // fallback: any decimal number
  ];

  for (const pattern of amountPatterns) {
    const match = rawText.match(pattern);
    if (match) {
      const num = parseFloat(match[1].replace(/,/g, ''));
      if (num > 0 && num < 1000000) { // sanity check
        amount = num;
        break;
      }
    }
  }

  // ── MERCHANT ────────────────────────────────────────────────────────────────
  let merchant = '';

  // Common UPI patterns: "To: Merchant Name", "Paid to Merchant", "Sent to X"
  const merchantPatterns = [
    /(?:paid to|sent to|to|payment to)\s*:?\s*([A-Za-z][A-Za-z\s&.'-]{2,40})/i,
    /(?:merchant|payee|beneficiary)\s*:?\s*([A-Za-z][A-Za-z\s&.'-]{2,40})/i,
  ];

  for (const pattern of merchantPatterns) {
    const match = rawText.match(pattern);
    if (match) {
      merchant = match[1].trim().replace(/\n.*/s, '');
      break;
    }
  }

  // Fallback: look for known merchant names in text
  if (!merchant) {
    const allKeywords = Object.values(CATEGORY_KEYWORDS).flat();
    for (const kw of allKeywords) {
      if (text.includes(kw)) {
        merchant = kw.charAt(0).toUpperCase() + kw.slice(1);
        break;
      }
    }
  }

  // ── CATEGORY ────────────────────────────────────────────────────────────────
  let category = 'Other';
  let maxScore = 0;
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    const score = keywords.filter(kw => text.includes(kw)).length;
    if (score > maxScore) {
      maxScore = score;
      category = cat;
    }
  }

  // ── DATE ────────────────────────────────────────────────────────────────────
  let date = null;
  const datePatterns = [
    /(\d{1,2})[\/\-\s](\d{1,2})[\/\-\s](\d{4})/,   // DD/MM/YYYY or DD-MM-YYYY
    /(\d{4})[\/\-](\d{2})[\/\-](\d{2})/,             // YYYY-MM-DD
    /(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+(\d{4})/i,
  ];

  for (const pattern of datePatterns) {
    const match = rawText.match(pattern);
    if (match) {
      try {
        const d = new Date(match[0]);
        if (!isNaN(d.getTime())) {
          date = d.toISOString().split('T')[0];
        }
      } catch (_) {}
      break;
    }
  }

  return {
    amount,
    merchant: merchant || 'Unknown',
    category,
    description: merchant ? `Payment to ${merchant}` : 'UPI Transaction',
    date,
    confidence: amount > 0 ? 0.75 : 0.3,
  };
}

/**
 * Analyze UPI screenshot using local Tesseract OCR — no API quota needed
 */
const analyzeScreenshotLocal = async (imageBuffer) => {
  console.log(`📸 Running local OCR (${Math.round(imageBuffer.length / 1024)}KB)...`);

  const { data: { text } } = await Tesseract.recognize(imageBuffer, 'eng', {
    logger: () => {}, // suppress progress logs
  });

  console.log(`📝 OCR extracted ${text.length} chars`);

  if (!text.trim()) {
    throw new Error('Could not read text from image. Please upload a clearer screenshot.');
  }

  return parseUPIText(text);
};

module.exports = { analyzeScreenshotLocal };
