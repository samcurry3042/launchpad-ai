/**
 * GEMINI AI — Campaign Copy Generation
 * Model: gemini-2.5-flash (free tier, no credit card needed)
 * Free limits: 10 requests/min, 250 requests/day
 */
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'

export async function generateCampaignCopy({ platforms, business, audience, type, budget }) {
  const PLATFORM_NOTES = {
    meta:   'Facebook/Instagram: story-driven, warm, community-focused. 2-4 sentences. Relatable and human.',
    tiktok: 'TikTok: energetic, Gen-Z friendly, strong first-line hook, trend-aware. Short and punchy.',
    google: 'YouTube/Google: video ad script style (15-30 sec). Hook + value proposition + clear CTA.',
  }

  const guidance = platforms.map(p => `- ${p}: ${PLATFORM_NOTES[p] || 'engaging, platform-appropriate copy'}`).join('\n')

  const prompt = `You are a world-class performance marketing expert. Generate ad campaigns for the following platforms.

Return ONLY valid JSON with no markdown, no code fences, no explanation. Just raw JSON.

Required structure:
{
  "campaigns": [
    {
      "platform": "meta",
      "headline": "Short punchy headline (max 8 words)",
      "primaryText": "Main ad copy body (platform-appropriate length and tone)",
      "callToAction": "Shop Now",
      "hashtags": ["#tag1", "#tag2", "#tag3"],
      "targeting": "Suggested audience targeting description",
      "format": "Suggested ad format (e.g. Single Image, Video, Carousel)",
      "estimatedReach": "45K-120K",
      "estimatedCTR": "2.1-3.4%"
    }
  ]
}

Platform tone guidelines:
${guidance}

Generate exactly one campaign object per platform listed. Make the copy genuinely platform-native.

Business: ${business}
Target Audience: ${audience || 'General audience'}
Campaign Type: ${type}
Daily Budget: ${budget}
Platforms: ${platforms.join(', ')}`

  const response = await fetch(`${GEMINI_API_URL}?key=${process.env.GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.8,
        maxOutputTokens: 2048,
      }
    })
  })

  if (!response.ok) {
    const err = await response.json()
    throw new Error(`Gemini API error: ${err.error?.message || response.statusText}`)
  }

  const data = await response.json()
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
  const clean = text.replace(/```json|```/g, '').trim()

  try {
    return JSON.parse(clean)
  } catch {
    // If JSON parse fails, try to extract JSON from the response
    const match = clean.match(/\{[\s\S]*\}/)
    if (match) return JSON.parse(match[0])
    throw new Error('Failed to parse Gemini response as JSON')
  }
}

export async function chatWithGemini(messages) {
  // Convert chat history to Gemini format
  const contents = messages.map(m => ({
    role: m.role === 'ai' ? 'model' : 'user',
    parts: [{ text: m.text }]
  }))

  const response = await fetch(`${GEMINI_API_URL}?key=${process.env.GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: 'You are a sharp, expert AI marketing strategist specialising in Meta Ads (Facebook/Instagram), TikTok Ads, and Google Ads (YouTube). Give concrete, actionable advice. Be conversational but expert. Reference current platform trends and algorithm nuances. Keep responses focused and practical.' }]
      },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1024,
      }
    })
  })

  if (!response.ok) {
    const err = await response.json()
    throw new Error(`Gemini API error: ${err.error?.message || response.statusText}`)
  }

  const data = await response.json()
  return data.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, I could not generate a response.'
}
