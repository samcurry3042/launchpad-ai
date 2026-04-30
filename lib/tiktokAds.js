const TIKTOK_API = 'https://business-api.tiktok.com/open_api/v1.3'

export async function createTikTokCampaign({ accessToken, advertiserId, name, budget }) {
  const campaignRes = await fetch(`${TIKTOK_API}/campaign/create/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Access-Token': accessToken },
    body: JSON.stringify({
      advertiser_id: advertiserId, campaign_name: name,
      objective_type: 'REACH', budget_mode: 'BUDGET_MODE_DAY',
      budget: parseFloat(budget.replace(/\D/g, '')), operation_status: 'DISABLE'
    })
  })
  const campaign = await campaignRes.json()
  if (campaign.code !== 0) throw new Error(`TikTok: ${campaign.message}`)
  return { campaignId: campaign.data.campaign_id, platform: 'tiktok', status: 'paused' }
}
