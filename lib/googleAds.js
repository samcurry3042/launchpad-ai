const GOOGLE_ADS_API = 'https://googleads.googleapis.com/v16'

export async function createGoogleCampaign({ accessToken, customerId, name, budget }) {
  const cleanId = customerId.replace(/-/g, '')
  const budgetRes = await fetch(`${GOOGLE_ADS_API}/customers/${cleanId}/campaignBudgets:mutate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${accessToken}`, 'developer-token': process.env.GOOGLE_ADS_DEVELOPER_TOKEN },
    body: JSON.stringify({ operations: [{ create: { name: `${name} Budget`, amountMicros: parseInt(budget.replace(/\D/g,'')) * 1000000, deliveryMethod: 'STANDARD' } }] })
  })
  const budgetData = await budgetRes.json()
  if (budgetData.error) throw new Error(`Google Budget: ${budgetData.error.message}`)

  const campaignRes = await fetch(`${GOOGLE_ADS_API}/customers/${cleanId}/campaigns:mutate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${accessToken}`, 'developer-token': process.env.GOOGLE_ADS_DEVELOPER_TOKEN },
    body: JSON.stringify({ operations: [{ create: { name, advertisingChannelType: 'VIDEO', status: 'PAUSED', campaignBudget: budgetData.results[0].resourceName, biddingStrategyType: 'TARGET_CPM' } }] })
  })
  const campaignData = await campaignRes.json()
  if (campaignData.error) throw new Error(`Google Campaign: ${campaignData.error.message}`)
  return { campaignResourceName: campaignData.results[0].resourceName, platform: 'google', status: 'paused' }
}
