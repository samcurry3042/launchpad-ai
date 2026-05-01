const META_API = 'https://graph.facebook.com/v19.0'

export async function createMetaCampaign({ accessToken, adAccountId, name, budget }) {
  const campaignRes = await const rawText = await campaignRes.text()
console.log('META RAW RESPONSE:', rawText)
const campaign = JSON.parse(rawText) fetch(`${META_API}/${adAccountId}/campaigns`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name, objective: 'OUTCOME_AWARENESS', status: 'PAUSED',
      special_ad_categories: [], access_token: accessToken
    })
  })
  const campaign = await campaignRes.json()
  if (campaign.error) throw new Error(`Meta: ${campaign.error.message}`)

  const adSetRes = await fetch(`${META_API}/${adAccountId}/adsets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: `${name} - Ad Set`, campaign_id: campaign.id,
      daily_budget: parseInt(budget.replace(/\D/g, '')) * 100,
      billing_event: 'IMPRESSIONS', optimization_goal: 'REACH',
      targeting: { age_min: 18, age_max: 65, geo_locations: { countries: ['US'] } },
      status: 'PAUSED', access_token: accessToken
    })
  })
  const adSet = await adSetRes.json()
  if (adSet.error) throw new Error(`Meta AdSet: ${adSet.error.message}`)
  return { campaignId: campaign.id, adSetId: adSet.id, platform: 'meta', status: 'paused' }
}
