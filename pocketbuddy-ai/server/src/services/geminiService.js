const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/**
 * Chat with AI Coach
 */
const chatWithAI = async (message, conversationHistory = [], userContext = {}) => {
  const systemPrompt = `You are PocketBuddy AI — an intelligent financial and wellness companion for college students in India.
You help students with:
- Budget planning and saving money (use ₹ for currency)
- Managing expenses wisely
- Handling exam stress and mental health
- Time management and productivity
- Food recommendations based on remaining budget
- Sleep and wellness advice
- Burnout prevention

Current user context:
- Name: ${userContext.name || 'Student'}
- Monthly Budget: ₹${userContext.monthlyBudget || 0}
- Budget Used: ₹${userContext.totalSpent || 0}
- Remaining: ₹${(userContext.monthlyBudget || 0) - (userContext.totalSpent || 0)}
- Burnout Risk: ${userContext.riskLevel || 'Unknown'}

Always respond in a friendly, empathetic tone. Be concise but helpful.
Use emojis occasionally to make the conversation feel warm and engaging.
Provide actionable, specific advice tailored to college students in India.`;

  // Build conversation history
  const history = [
    { role: 'user', parts: [{ text: systemPrompt }] },
    { role: 'model', parts: [{ text: "Understood! I'm PocketBuddy AI, your personal financial and wellness companion. How can I help you today? 😊" }] },
    ...conversationHistory.map((msg) => ({
      role: msg.role,
      parts: [{ text: msg.content }],
    })),
  ];

  const chat = ai.chats.create({
    model: 'gemini-2.5-flash-lite',
    history,
    config: {
      temperature: 0.8,
      maxOutputTokens: 1024,
    },
  });

  const response = await chat.sendMessage({ message });
  return response.text;
};

/**
 * Analyze UPI Screenshot using Gemini Vision
 */
const analyzeScreenshot = async (imageBuffer, mimeType) => {
  if (!imageBuffer?.length) {
    throw new Error('Uploaded image is empty');
  }

  // Normalize mime type
  const safeMimeType = mimeType || 'image/jpeg';
  const base64Data = imageBuffer.toString('base64');

  console.log(`📸 Analyzing screenshot: ${safeMimeType}, ${Math.round(imageBuffer.length / 1024)}KB`);

  const prompt = `Analyze this UPI payment screenshot (from GPay, PhonePe, Paytm, or any UPI app) and extract the following information.

Return ONLY a valid JSON object with this exact structure:
{
  "amount": <number in rupees, no symbols>,
  "merchant": "<merchant or recipient name>",
  "category": "<one of: Food, Travel, Entertainment, Education, Shopping, Health, Other>",
  "description": "<brief description of the transaction>",
  "date": "<date in YYYY-MM-DD format if visible, else null>",
  "confidence": <confidence score 0-1>
}

Rules:
- Extract the amount paid (not received)
- Infer category from merchant name (e.g., Dominos/Zomato/Swiggy = Food, Ola/Uber/IRCTC = Travel, Amazon/Flipkart = Shopping)
- If amount not found, set amount to 0
- If merchant not found, use "Unknown"`;

  // Prefer free-tier vision models (2.0-* models have limit: 0 on free tier)
  const visionModels = ['gemini-2.5-flash-lite', 'gemini-2.5-flash'];
  let response;
  let lastError;
  for (const model of visionModels) {
    try {
      response = await ai.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              { inlineData: { mimeType: safeMimeType, data: base64Data } },
            ],
          },
        ],
      });
      console.log(`✅ Screenshot analyzed with ${model}`);
      break;
    } catch (err) {
      console.warn(`⚠️ ${model} failed for vision: ${err.message}`);
      lastError = err;
    }
  }
  if (!response) throw lastError;

  const text = response.text;
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Could not extract transaction data from screenshot');
  }

  return JSON.parse(jsonMatch[0]);
};

/**
 * Smart local parser — extracts expense data from voice transcript without any API call.
 * Handles natural Hindi-English speech patterns common among Indian college students.
 */
const analyzeVoiceText = async (transcript) => {
  const text = transcript.toLowerCase().trim();

  // ── 1. EXTRACT AMOUNT ──────────────────────────────────────────────────────
  let amount = 0;

  // Match patterns like: ₹120, Rs 120, rs.120, 120 rupees, 120 rs, 120 rupe
  const amountPatterns = [
    /[₹]\s*(\d+(?:\.\d{1,2})?)/,                        // ₹120
    /\brs\.?\s*(\d+(?:\.\d{1,2})?)/i,                   // Rs 120 / rs.120
    /(\d+(?:\.\d{1,2})?)\s*(?:rupees?|rs\.?|rupe)/i,    // 120 rupees / 120 rs
    /(\d+(?:\.\d{1,2})?)\s*(?:bucks?|paisa)/i,          // 120 bucks
    /(\d+(?:\.\d{1,2})?)/,                              // fallback: any number
  ];

  for (const pattern of amountPatterns) {
    const match = text.match(pattern);
    if (match) {
      amount = parseFloat(match[1]);
      break;
    }
  }

  // ── 2. DETECT CATEGORY ─────────────────────────────────────────────────────
  const categoryKeywords = {
    Food: [
      'food', 'lunch', 'dinner', 'breakfast', 'snack', 'chai', 'tea', 'coffee',
      'maggi', 'pizza', 'burger', 'biryani', 'dosa', 'idli', 'paratha', 'roti',
      'sabzi', 'dal', 'rice', 'eat', 'ate', 'meal', 'canteen', 'mess', 'tiffin',
      'zomato', 'swiggy', 'dominos', 'mcdonald', 'kfc', 'subway', 'restaurant',
      'dhaba', 'hotel', 'juice', 'lassi', 'milk', 'bread', 'biscuit', 'chocolate',
      'ice cream', 'samosa', 'vada', 'pav', 'thali', 'noodles', 'pasta',
    ],
    Travel: [
      'auto', 'rickshaw', 'uber', 'ola', 'cab', 'taxi', 'bus', 'metro',
      'train', 'ticket', 'fare', 'travel', 'trip', 'petrol', 'fuel',
      'irctc', 'railway', 'flight', 'rapido', 'bike', 'ride', 'transport',
    ],
    Entertainment: [
      'movie', 'film', 'cinema', 'netflix', 'spotify', 'youtube', 'game',
      'gaming', 'concert', 'show', 'event', 'party', 'club', 'pub',
      'subscription', 'amazon prime', 'hotstar', 'entertainment', 'fun',
    ],
    Education: [
      'book', 'books', 'course', 'class', 'fee', 'fees', 'tuition',
      'stationary', 'pen', 'pencil', 'notebook', 'xerox', 'print',
      'photocopy', 'study', 'exam', 'test', 'coaching', 'udemy', 'coursera',
    ],
    Shopping: [
      'clothes', 'shirt', 'jeans', 'shoes', 'amazon', 'flipkart', 'myntra',
      'meesho', 'shopping', 'bought', 'purchase', 'shop', 'mall', 'market',
      'bag', 'watch', 'mobile', 'phone', 'earphone', 'gadget', 'charger',
    ],
    Health: [
      'medicine', 'medical', 'doctor', 'clinic', 'hospital', 'pharmacy',
      'chemist', 'tablet', 'syrup', 'gym', 'fitness', 'yoga', 'protein',
      'supplement', 'health', 'dental', 'eye', 'checkup',
    ],
  };

  let category = 'Other';
  let maxMatches = 0;
  for (const [cat, keywords] of Object.entries(categoryKeywords)) {
    const matches = keywords.filter(kw => text.includes(kw)).length;
    if (matches > maxMatches) {
      maxMatches = matches;
      category = cat;
    }
  }

  // ── 3. EXTRACT MERCHANT / DESCRIPTION ──────────────────────────────────────
  const knownMerchants = [
    'zomato', 'swiggy', 'dominos', 'mcdonald', 'kfc', 'subway',
    'uber', 'ola', 'rapido', 'irctc', 'amazon', 'flipkart', 'myntra',
    'meesho', 'netflix', 'spotify', 'hotstar', 'udemy', 'coursera',
    'dunzo', 'blinkit', 'zepto', 'instamart', 'bigbasket',
  ];

  let merchant = '';
  for (const m of knownMerchants) {
    if (text.includes(m)) {
      merchant = m.charAt(0).toUpperCase() + m.slice(1);
      break;
    }
  }

  // Clean description: remove amount/filler words, keep what was bought
  let description = transcript
    .replace(/[₹]/g, '')
    .replace(/\b(i |spent|paid|bought|purchased|spend|pay|bought|got|taken|had|ate|used|ordered|booked)\b/gi, '')
    .replace(/\b(\d+(?:\.\d+)?)\s*(rupees?|rs\.?|rupe|bucks?|\/-)?\b/gi, '')
    .replace(/\b(for|on|at|from|in|the|a|an)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!description) description = transcript;

  return {
    amount,
    merchant,
    category,
    description: description || transcript,
    confidence: amount > 0 ? 0.85 : 0.4,
  };
};

/**
 * Generate personalized AI insights for agentic workflow
 */
const generateInsights = async (userData) => {
  const {
    user,
    totalSpent,
    monthlyBudget,
    budgetUtilization,
    daysRemaining,
    dailyAllowance,
    categoryBreakdown,
    burnoutScore,
    riskLevel,
    avgSleep,
    avgStress,
    avgMood,
  } = userData;

  const prompt = `You are PocketBuddy AI analyzing a college student's financial and wellness data. Generate personalized, actionable insights.

Student Data:
- Name: ${user.name}
- Monthly Budget: ₹${monthlyBudget}
- Total Spent: ₹${totalSpent}
- Budget Utilization: ${budgetUtilization}%
- Days Remaining in Month: ${daysRemaining}
- Suggested Daily Allowance: ₹${dailyAllowance}
- Top Spending Categories: ${JSON.stringify(categoryBreakdown)}
- Burnout Score: ${burnoutScore}/100
- Risk Level: ${riskLevel}
- Average Sleep: ${avgSleep} hours/night
- Average Stress Level: ${avgStress}/10
- Average Mood: ${avgMood}/5

Generate a JSON response with this EXACT structure:
{
  "mainRecommendation": "<2-3 sentence personalized main recommendation>",
  "insights": [
    {
      "type": "financial|wellness|burnout|general",
      "title": "<short title>",
      "message": "<actionable message>",
      "severity": "info|warning|danger|success"
    }
  ],
  "quickTips": ["<tip1>", "<tip2>", "<tip3>"]
}

Generate 3-5 insights. Be specific, empathetic, and actionable. Use ₹ for currency.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
  });

  const text = response.text;
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Could not generate insights');
  }

  return JSON.parse(jsonMatch[0]);
};

module.exports = { chatWithAI, analyzeScreenshot, analyzeVoiceText, generateInsights };
