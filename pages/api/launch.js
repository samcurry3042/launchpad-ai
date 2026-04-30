import { createMetaCampaign } from '../../lib/metaAds'
import { createTikTokCampaign } from '../../lib/tiktokAds'
import { createGoogleCampaign } from '../../lib/googleAds'
import { supabase } from '../../lib/supabase'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const { platform, name, budget, copy } = req.body
  let result
  try {
    if (platform === 'meta') {
      result = await createMetaCampaign({ accessToken: process.env.META_ACCESS_TOKEN, adAccountId: process.env.META_AD_ACCOUNT_ID, name, budget })
    } else if (platform === 'tiktok') {
      result = await createTikTokCampaign({ accessToken: process.env.TIKTOK_ACCESS_TOKEN, advertiserId: process.env.TIKTOK_ADVERTISER_ID, name, budget })
    } else if (platform === 'google') {
      result = await createGoogleCampaign({ accessToken: process.env.GOOGLE_ACCESS_TOKEN, customerId: process.env.GOOGLE_ADS_CUSTOMER_ID, name, budget })
    } else {
      return res.status(400).json({ error: 'Unknown platform' })
    }
    await supabase.from('campaigns').insert({
      platform, name, budget, copy,
      platform_campaign_id: result.campaignId || result.campaignResourceName,
      status: 'paused', created_at: new Date().toISOString()
    })
    res.status(200).json({ success: true, ...result })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
