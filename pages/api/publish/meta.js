// pages/api/publish/meta.js
// Publishes a campaign to Meta Ads (Facebook + Instagram)
// Docs: https://developers.facebook.com/docs/marketing-apis

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { campaign, accessToken } = req.body;

  // Use env var token as fallback (for server-side flows)
  const token = accessToken || process.env.META_ACCESS_TOKEN;
  const adAccountId = process.env.META_AD_ACCOUNT_ID; // format: act_123456789

  if (!token || !adAccountId) {
    return res.status(400).json({
      error: 'Missing Meta credentials',
      hint: 'Set META_ACCESS_TOKEN and META_AD_ACCOUNT_ID in your .env.local file. See SETUP_GUIDE.md → Section 1.',
    });
  }

  try {
    const BASE = 'https://graph.facebook.com/v19.0';

    // ── STEP 1: Create Campaign ──────────────────────────────
    const campaignRes = await fetch(`${BASE}/${adAccountId}/campaigns`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: campaign.title,
        objective: mapObjective(campaign.type),
        status: 'PAUSED',          // Start paused so you can review before going live
        special_ad_categories: [], // Add 'HOUSING', 'EMPLOYMENT', 'CREDIT' if applicable
        access_token: token,
      }),
    });
    const campaignData = await campaignRes.json();
    if (campaignData.error) throw new Error(`Campaign: ${campaignData.error.message}`);

    // ── STEP 2: Create Ad Set ────────────────────────────────
    const adSetRes = await fetch(`${BASE}/${adAccountId}/adsets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `${campaign.title} — Ad Set`,
        campaign_id: campaignData.id,
        billing_event: 'IMPRESSIONS',
        optimization_goal: mapOptimizationGoal(campaign.type),
        bid_amount: 200,            // $2.00 in cents — adjust as needed
        daily_budget: parseBudget(campaign.stats?.budget), // in cents
        targeting: {
          geo_locations: { countries: ['US'] },
          age_min: 18,
          age_max: 65,
        },
        status: 'PAUSED',
        access_token: token,
      }),
    });
    const adSetData = await adSetRes.json();
    if (adSetData.error) throw new Error(`Ad Set: ${adSetData.error.message}`);

    // ── STEP 3: Create Ad Creative ───────────────────────────
    const creativeRes = await fetch(`${BASE}/${adAccountId}/adcreatives`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `${campaign.title} — Creative`,
        object_story_spec: {
          page_id: process.env.META_PAGE_ID || '', // Your Facebook Page ID
          link_data: {
            message: campaign.copy,
            link: process.env.NEXT_PUBLIC_APP_URL || 'https://example.com',
            name: campaign.title,
            description: campaign.audience,
          },
        },
        access_token: token,
      }),
    });
    const creativeData = await creativeRes.json();
    if (creativeData.error) throw new Error(`Creative: ${creativeData.error.message}`);

    // ── STEP 4: Create Ad ────────────────────────────────────
    const adRes = await fetch(`${BASE}/${adAccountId}/ads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: campaign.title,
        adset_id: adSetData.id,
        creative: { creative_id: creativeData.id },
        status: 'PAUSED',
        access_token: token,
      }),
    });
    const adData = await adRes.json();
    if (adData.error) throw new Error(`Ad: ${adData.error.message}`);

    return res.status(200).json({
      success: true,
      platform: 'meta',
      campaignId: campaignData.id,
      adSetId: adSetData.id,
      adId: adData.id,
      message: 'Campaign created and paused in Meta Ads Manager. Review and activate it there.',
      reviewUrl: `https://adsmanager.facebook.com/`,
    });

  } catch (err) {
    console.error('Meta publish error:', err);
    return res.status(500).json({ error: err.message });
  }
}

// Map our campaign types to Meta objectives
function mapObjective(type) {
  const map = {
    'Brand Awareness': 'BRAND_AWARENESS',
    'Lead Generation': 'LEAD_GENERATION',
    'Product Launch':  'CONVERSIONS',
    'Retargeting':     'CONVERSIONS',
    'Engagement':      'POST_ENGAGEMENT',
    'App Install':     'APP_INSTALLS',
    'Event Promotion': 'EVENT_RESPONSES',
    'Flash Sale':      'CONVERSIONS',
  };
  return map[type] || 'BRAND_AWARENESS';
}

function mapOptimizationGoal(type) {
  const map = {
    'Brand Awareness': 'REACH',
    'Lead Generation': 'LEAD_GENERATION',
    'Engagement':      'POST_ENGAGEMENT',
    'App Install':     'APP_INSTALLS',
  };
  return map[type] || 'IMPRESSIONS';
}

// Convert "$500" → 50000 (cents)
function parseBudget(str) {
  if (!str) return 5000;
  const num = parseFloat(str.replace(/[$,]/g, ''));
  return Math.round(num * 100);
}
