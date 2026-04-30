// pages/api/publish/google.js
// Creates a Google Ads campaign (for YouTube video ads)
// Docs: https://developers.google.com/google-ads/api/docs/start

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { campaign } = req.body;

  const clientId      = process.env.GOOGLE_CLIENT_ID;
  const clientSecret  = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken  = process.env.GOOGLE_REFRESH_TOKEN;
  const devToken      = process.env.GOOGLE_DEVELOPER_TOKEN;
  const customerId    = process.env.GOOGLE_CUSTOMER_ID?.replace(/-/g, ''); // strip dashes

  if (!clientId || !clientSecret || !refreshToken || !devToken || !customerId) {
    return res.status(400).json({
      error: 'Missing Google Ads credentials',
      hint: 'Set all GOOGLE_* variables in .env.local. See SETUP_GUIDE.md → Section 3.',
    });
  }

  try {
    // ── STEP 1: Get access token via OAuth refresh ───────────
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) throw new Error('Failed to get Google access token');
    const accessToken = tokenData.access_token;

    const BASE = `https://googleads.googleapis.com/v16/customers/${customerId}`;
    const HEADERS = {
      'Authorization': `Bearer ${accessToken}`,
      'developer-token': devToken,
      'Content-Type': 'application/json',
    };

    // ── STEP 2: Create Campaign (Video / YouTube) ────────────
    const campaignMutation = {
      mutateOperations: [{
        campaignOperation: {
          create: {
            name: campaign.title,
            advertisingChannelType: 'VIDEO',
            status: 'PAUSED',
            manualCpv: {},          // Cost per view bidding
            campaignBudget: '',     // Will be filled after budget creation
            startDate: new Date().toISOString().slice(0,10).replace(/-/g,''),
            endDate: new Date(Date.now() + 30*24*60*60*1000).toISOString().slice(0,10).replace(/-/g,''),
          },
        },
      }],
    };

    // ── STEP 3: Create Budget ────────────────────────────────
    const budgetRes = await fetch(`${BASE}/campaignBudgets:mutate`, {
      method: 'POST',
      headers: HEADERS,
      body: JSON.stringify({
        operations: [{
          create: {
            name: `${campaign.title} Budget`,
            amountMicros: parseBudgetMicros(campaign.stats?.budget),
            deliveryMethod: 'STANDARD',
          },
        }],
      }),
    });
    const budgetData = await budgetRes.json();
    if (budgetData.error) throw new Error(`Budget: ${JSON.stringify(budgetData.error)}`);
    const budgetResourceName = budgetData.results?.[0]?.resourceName;

    // Attach budget and create campaign
    campaignMutation.mutateOperations[0].campaignOperation.create.campaignBudget = budgetResourceName;

    const campaignRes = await fetch(`${BASE}/campaigns:mutate`, {
      method: 'POST',
      headers: HEADERS,
      body: JSON.stringify({ operations: [{ create: campaignMutation.mutateOperations[0].campaignOperation.create }] }),
    });
    const campaignData = await campaignRes.json();
    if (campaignData.error) throw new Error(`Campaign: ${JSON.stringify(campaignData.error)}`);
    const campaignResourceName = campaignData.results?.[0]?.resourceName;

    return res.status(200).json({
      success: true,
      platform: 'google',
      campaignResourceName,
      budgetResourceName,
      message: 'YouTube campaign created (paused) in Google Ads. Add your video asset and activate it there.',
      reviewUrl: 'https://ads.google.com/',
    });

  } catch (err) {
    console.error('Google Ads publish error:', err);
    return res.status(500).json({ error: err.message });
  }
}

// Convert "$500" → 500000000 (micros — Google uses millionths of currency unit)
function parseBudgetMicros(str) {
  if (!str) return 10000000; // $10 default
  const num = parseFloat(str.replace(/[$,]/g, ''));
  return Math.round(num * 1000000);
}
