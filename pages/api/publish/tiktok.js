// pages/api/publish/tiktok.js
// Publishes a campaign to TikTok Ads Manager
// Docs: https://ads.tiktok.com/marketing_api/docs

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { campaign } = req.body;

  const accessToken  = process.env.TIKTOK_ACCESS_TOKEN;
  const advertiserId = process.env.TIKTOK_ADVERTISER_ID;

  if (!accessToken || !advertiserId) {
    return res.status(400).json({
      error: 'Missing TikTok credentials',
      hint: 'Set TIKTOK_ACCESS_TOKEN and TIKTOK_ADVERTISER_ID in .env.local. See SETUP_GUIDE.md → Section 2.',
    });
  }

  const BASE    = 'https://business-api.tiktok.com/open_api/v1.3';
  const HEADERS = {
    'Access-Token': accessToken,
    'Content-Type': 'application/json',
  };

  try {
    // ── STEP 1: Create Campaign ──────────────────────────────
    const campaignRes = await fetch(`${BASE}/campaign/create/`, {
      method: 'POST',
      headers: HEADERS,
      body: JSON.stringify({
        advertiser_id: advertiserId,
        campaign_name: campaign.title,
        objective_type: mapTikTokObjective(campaign.type),
        budget_mode: 'BUDGET_MODE_TOTAL',
        budget: parseBudget(campaign.stats?.budget),
        operation_status: 'DISABLE', // Start disabled for review
      }),
    });
    const campaignData = await campaignRes.json();
    if (campaignData.code !== 0) throw new Error(`Campaign: ${campaignData.message}`);
    const campaignId = campaignData.data.campaign_id;

    // ── STEP 2: Create Ad Group ──────────────────────────────
    const adGroupRes = await fetch(`${BASE}/adgroup/create/`, {
      method: 'POST',
      headers: HEADERS,
      body: JSON.stringify({
        advertiser_id: advertiserId,
        campaign_id: campaignId,
        adgroup_name: `${campaign.title} — Ad Group`,
        placement_type: 'PLACEMENT_TYPE_AUTOMATIC',
        budget_mode: 'BUDGET_MODE_DAY',
        budget: parseBudget(campaign.stats?.budget),
        schedule_type: 'SCHEDULE_START_END',
        schedule_start_time: new Date().toISOString().slice(0,19).replace('T',' '),
        schedule_end_time: new Date(Date.now() + 30*24*60*60*1000).toISOString().slice(0,19).replace('T',' '),
        optimization_goal: 'REACH',
        bid_type: 'BID_TYPE_NO_BID',
        location_ids: ['6252001'], // USA — change as needed
        operation_status: 'DISABLE',
      }),
    });
    const adGroupData = await adGroupRes.json();
    if (adGroupData.code !== 0) throw new Error(`Ad Group: ${adGroupData.message}`);
    const adGroupId = adGroupData.data.adgroup_id;

    // ── STEP 3: Create Ad ────────────────────────────────────
    // Note: TikTok requires a video asset — this creates a text-only placeholder.
    // To run real TikTok ads you must upload a video via the TikTok Ads Manager UI
    // or via the /file/video/ad/upload/ endpoint.
    const adRes = await fetch(`${BASE}/ad/create/`, {
      method: 'POST',
      headers: HEADERS,
      body: JSON.stringify({
        advertiser_id: advertiserId,
        adgroup_id: adGroupId,
        creatives: [{
          ad_name: campaign.title,
          ad_text: campaign.copy.slice(0, 100), // TikTok limit
          call_to_action: 'LEARN_MORE',
          // video_id: 'YOUR_VIDEO_ID',  // Uncomment once you have a video asset
        }],
        operation_status: 'DISABLE',
      }),
    });
    const adData = await adRes.json();
    if (adData.code !== 0) throw new Error(`Ad: ${adData.message}`);

    return res.status(200).json({
      success: true,
      platform: 'tiktok',
      campaignId,
      adGroupId,
      adId: adData.data?.ad_ids?.[0],
      message: 'Campaign created (disabled) in TikTok Ads Manager. Add a video asset and activate it there.',
      reviewUrl: 'https://ads.tiktok.com/',
    });

  } catch (err) {
    console.error('TikTok publish error:', err);
    return res.status(500).json({ error: err.message });
  }
}

function mapTikTokObjective(type) {
  const map = {
    'Brand Awareness': 'REACH',
    'Lead Generation': 'LEAD_GENERATION',
    'Product Launch':  'CONVERSIONS',
    'Retargeting':     'CONVERSIONS',
    'Engagement':      'VIDEO_VIEWS',
    'App Install':     'APP_PROMOTION',
    'Event Promotion': 'REACH',
    'Flash Sale':      'CONVERSIONS',
  };
  return map[type] || 'REACH';
}

function parseBudget(str) {
  if (!str) return 50;
  return Math.max(50, parseFloat(str.replace(/[$,]/g, '')));
}
