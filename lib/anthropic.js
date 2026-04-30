export async function generateCampaignCopy({ platforms, business, audience, type, budget }) {
  const PLATFORM_NOTES = {
    meta:   'Facebook/Instagram: story-driven, warm, community-focused. 2-4 sentences.',
    tiktok: 'TikTok: energetic, Gen-Z friendly, strong first-line hook, trend-aware.',
    google: 'YouTube/Google: video ad script style (15-30 sec). Hook + value + CTA.',
  }
  const guidance = platforms.map(p => `- ${p}: ${PLATFORM_NOTES[p]}`).join('\n')

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      system: `You are a world-class performance marketing expert. Return ONLY valid JSON, no markdown.
Structure: {"campaigns":[{"platform":"meta|tiktok|google","headline":"short headline","primaryText":"ad copy","callToAction":"Shop Now","hashtags":["#tag"],"targeting":"targeting desc","format":"ad format","estimatedReach":"45K-120K","estimatedCTR":"2.1-3.4%"}]}
Platform guidelines:\n${guidance}`,
      messages: [{ role: 'user', content: `Platforms: ${platforms.join(', ')}\nBusiness: ${business}\nAudience: ${audience || 'general'}\nType: ${type}\nBudget: ${budget}` }]
    })
  })

  const data = await response.json()
  const text = (data.content || []).map(b => b.text || '').join('')
  return JSON.parse(text.replace(/```json|```/g, '').trim())
}
