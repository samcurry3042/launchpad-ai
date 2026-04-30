import { generateCampaignCopy } from '../../lib/gemini'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  try {
    const data = await generateCampaignCopy(req.body)
    res.status(200).json(data)
  } catch (err) {
    console.error('Generate error:', err)
    res.status(500).json({ error: err.message })
  }
}
