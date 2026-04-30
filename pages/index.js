import { useState, useEffect, useRef } from 'react'
import Head from 'next/head'

const PLATFORMS = {
  meta:   { name: 'Meta (FB+IG)',     emoji: '📘', color: '#1877F2' },
  tiktok: { name: 'TikTok',           emoji: '🎵', color: '#FF0050' },
  google: { name: 'YouTube/Google',   emoji: '▶️', color: '#FF0000' },
}

function Spinner() {
  return (
    <div style={{ display:'flex', gap:5, alignItems:'center', justifyContent:'center', padding:'10px 0' }}>
      {[0,1,2].map(i => (
        <span key={i} style={{ width:7, height:7, borderRadius:'50%', background:'#ADFF2F', display:'inline-block', animation:'pulse 1.2s ease-in-out infinite', animationDelay:`${i*0.2}s` }}/>
      ))}
    </div>
  )
}

export default function App() {
  const [tab, setTab]               = useState('setup')
  const [campaigns, setCampaigns]   = useState([])
  const [loading, setLoading]       = useState(false)
  const [launching, setLaunching]   = useState({})
  const [setup, setSetup]           = useState({ step1:false, step2:false, step3:false, step4:false })
  const [form, setForm]             = useState({ business:'', audience:'', type:'Brand Awareness', budget:'$500' })
  const [selected, setSelected]     = useState(['meta','tiktok','google'])
  const [generated, setGenerated]   = useState([])
  const [expanded, setExpanded]     = useState({})
  const [chatMsgs, setChatMsgs]     = useState([{ role:'ai', text:"👋 Hi! I'm your AI marketing strategist powered by Google Gemini — completely free! Tell me about your business and I'll help you craft winning campaigns for Meta, TikTok, and Google/YouTube." }])
  const [chatInput, setChatInput]   = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const chatEnd = useRef(null)

  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior:'smooth' }) }, [chatMsgs])
  useEffect(() => {
    fetch('/api/campaigns').then(r => r.json()).then(d => { if (Array.isArray(d)) setCampaigns(d) }).catch(() => {})
  }, [])

  const togglePlat = (p) => setSelected(prev =>
    prev.includes(p) ? (prev.length > 1 ? prev.filter(x => x !== p) : prev) : [...prev, p]
  )

  const generate = async () => {
    if (!form.business.trim()) return
    setLoading(true)
    setGenerated([])
    try {
      const r = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platforms: selected, ...form })
      })
      const d = await r.json()
      if (d.error) throw new Error(d.error)
      setGenerated(d.campaigns || [])
      setTab('create')
    } catch(e) {
      alert('Generation failed: ' + e.message)
    }
    setLoading(false)
  }

  const launch = async (campaign) => {
    setLaunching(p => ({ ...p, [campaign.platform]: true }))
    try {
      const r = await fetch('/api/launch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform: campaign.platform, name: form.business, budget: form.budget, copy: campaign })
      })
      const d = await r.json()
      if (d.success) {
        setCampaigns(p => [{ ...campaign, id: Date.now(), status:'paused', name: form.business, budget: form.budget, created_at: new Date().toISOString() }, ...p])
        alert(`✅ ${PLATFORMS[campaign.platform]?.name} campaign created! It's paused — log into your ad account to review and activate it.`)
      } else {
        alert('Launch failed: ' + d.error)
      }
    } catch(e) {
      alert('Error: ' + e.message)
    }
    setLaunching(p => ({ ...p, [campaign.platform]: false }))
  }

  const sendChat = async () => {
    if (!chatInput.trim() || chatLoading) return
    const msg = chatInput.trim()
    setChatInput('')
    setChatLoading(true)
    const newMsgs = [...chatMsgs, { role:'user', text: msg }]
    setChatMsgs(newMsgs)
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMsgs })
      })
      const d = await r.json()
      if (d.error) throw new Error(d.error)
      setChatMsgs(p => [...p, { role:'ai', text: d.reply }])
    } catch(e) {
      setChatMsgs(p => [...p, { role:'ai', text: 'Something went wrong. Please try again.' }])
    }
    setChatLoading(false)
  }

  // ─── SHARED STYLES ─────────────────────────────────────────────────────────
  const card   = { background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:16, padding:'20px 22px', marginBottom:12 }
  const lbl    = { display:'block', marginBottom:7, fontSize:11, fontFamily:"'DM Mono',monospace", color:'#888', letterSpacing:1, textTransform:'uppercase' }
  const inp    = { width:'100%', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:12, padding:'12px 15px', color:'#fff', fontSize:14, fontFamily:"'DM Sans',sans-serif", outline:'none' }
  const btnPri = (off) => ({ background:off?'#222':'#ADFF2F', color:off?'#555':'#000', border:'none', borderRadius:12, padding:'12px 24px', fontWeight:800, fontSize:14, cursor:off?'not-allowed':'pointer', fontFamily:"'Syne',sans-serif", transition:'all 0.2s' })
  const bdg    = (color) => ({ background:`${color}18`, border:`1px solid ${color}44`, color, borderRadius:20, padding:'3px 11px', fontSize:10, fontWeight:700, fontFamily:"'DM Mono',monospace", whiteSpace:'nowrap' })

  const TABS       = ['setup','create','campaigns','advisor']
  const TAB_LABELS = ['⚙️ Setup','✍️ Create','📊 Campaigns','🤖 Advisor']

  const StepBox = ({ stepKey, num, title, children }) => {
    const done = setup[stepKey]
    const open = expanded[stepKey] !== false && !done
    return (
      <div style={{ background:done?'rgba(173,255,47,0.03)':'rgba(255,255,255,0.02)', border:`1px solid ${done?'rgba(173,255,47,0.2)':'rgba(255,255,255,0.07)'}`, borderRadius:16, padding:'18px 22px', marginBottom:12 }}>
        <div style={{ display:'flex', gap:14, alignItems:'center', cursor:'pointer' }} onClick={() => setExpanded(p => ({...p, [stepKey]: !open}))}>
          <div style={{ width:28, height:28, borderRadius:'50%', background:done?'#ADFF2F':'rgba(255,255,255,0.08)', color:done?'#000':'#555', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:800, flexShrink:0 }}>
            {done ? '✓' : num}
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:15 }}>{title}</div>
            {done && <div style={{ fontSize:11, color:'#ADFF2F', marginTop:1, fontFamily:"'DM Mono',monospace" }}>COMPLETED ✓</div>}
          </div>
          <span style={{ color:'#555', fontSize:18 }}>{open ? '−' : '+'}</span>
        </div>
        {open && (
          <div style={{ marginTop:16, paddingTop:16, borderTop:'1px solid rgba(255,255,255,0.06)' }}>
            {children}
            <button onClick={() => { setSetup(p => ({...p, [stepKey]: true})); setExpanded(p => ({...p, [stepKey]: false})) }}
              style={{ marginTop:14, background:'rgba(173,255,47,0.1)', border:'1px solid rgba(173,255,47,0.25)', color:'#ADFF2F', borderRadius:10, padding:'7px 18px', fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:"'DM Sans',sans-serif" }}>
              ✓ Mark as Complete
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <Head>
        <title>LaunchpadAI — Real Ad Manager</title>
        <link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@400;500;600&family=DM+Mono&display=swap" rel="stylesheet"/>
        <style>{`
          @keyframes pulse{0%,100%{opacity:.3;transform:scale(.8)}50%{opacity:1;transform:scale(1)}}
          a{color:#ADFF2F;text-decoration:none}
          a:hover{text-decoration:underline}
          code{background:rgba(173,255,47,0.1);color:#ADFF2F;padding:2px 7px;border-radius:5px;font-family:'DM Mono',monospace;font-size:12px}
          pre{background:#111;border:1px solid #1e1e1e;border-radius:12px;padding:16px 18px;font-family:'DM Mono',monospace;font-size:12px;color:#ADFF2F;overflow-x:auto;line-height:1.9;margin:10px 0}
          select option{background:#111}
          textarea{resize:vertical;line-height:1.6}
          *{box-sizing:border-box}
        `}</style>
      </Head>

      <div style={{ minHeight:'100vh', background:'#0A0A0A', color:'#fff', fontFamily:"'DM Sans',sans-serif" }}>

        {/* ── HEADER ── */}
        <header style={{ position:'sticky', top:0, zIndex:100, background:'rgba(10,10,10,0.96)', backdropFilter:'blur(20px)', borderBottom:'1px solid rgba(255,255,255,0.08)', padding:'14px 32px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div style={{ display:'flex', gap:12, alignItems:'center' }}>
            <div style={{ width:36, height:36, background:'linear-gradient(135deg,#ADFF2F,#00FFAA)', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>⚡</div>
            <div>
              <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:17, letterSpacing:'-0.5px' }}>LAUNCHPAD<span style={{ color:'#ADFF2F' }}>AI</span></div>
              <div style={{ fontSize:9, color:'#444', fontFamily:"'DM Mono',monospace", letterSpacing:1 }}>POWERED BY GEMINI · FREE</div>
            </div>
          </div>
          <nav style={{ display:'flex', gap:4 }}>
            {TABS.map((t,i) => (
              <button key={t} onClick={() => setTab(t)} style={{ background:tab===t?'rgba(173,255,47,0.1)':'none', border:tab===t?'1px solid rgba(173,255,47,0.3)':'1px solid transparent', color:tab===t?'#ADFF2F':'#666', borderRadius:8, padding:'6px 13px', fontSize:12, fontWeight:600, cursor:'pointer', fontFamily:"'DM Sans',sans-serif", transition:'all 0.2s' }}>
                {TAB_LABELS[i]}
              </button>
            ))}
          </nav>
        </header>

        <main style={{ maxWidth:960, margin:'0 auto', padding:'36px 24px' }}>

          {/* ════════════════════ SETUP ════════════════════ */}
          {tab === 'setup' && (
            <div>
              <h1 style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:30, marginBottom:6 }}>Setup <span style={{ color:'#ADFF2F' }}>Guide</span></h1>
              <p style={{ color:'#666', fontSize:14, marginBottom:8 }}>Follow these steps to get LaunchpadAI fully working. Step 1 and 2 are enough to start generating campaigns for free.</p>

              <div style={{ background:'rgba(173,255,47,0.05)', border:'1px solid rgba(173,255,47,0.2)', borderRadius:12, padding:'12px 18px', marginBottom:24, fontSize:13, color:'#ccc', display:'flex', gap:10, alignItems:'center' }}>
                <span style={{ fontSize:20 }}>🆓</span>
                <span>Steps 1 & 2 are <b style={{ color:'#ADFF2F' }}>completely free</b> — no credit card ever required. Steps 3 & 4 are for launching real ads.</span>
              </div>

              <StepBox stepKey="step1" num={1} title="Deploy to Vercel + upload to GitHub (~10 min)">
                <div style={{ fontSize:13, color:'#bbb', lineHeight:1.9 }}>
                  <ol style={{ paddingLeft:18, display:'flex', flexDirection:'column', gap:8 }}>
                    <li>Go to <a href="https://github.com" target="_blank">github.com</a> → sign up free → click <b style={{color:'#fff'}}>New Repository</b> → name it <code>launchpad-ai</code> → click <b style={{color:'#fff'}}>Create repository</b></li>
                    <li>On the next screen click <b style={{color:'#fff'}}>"uploading an existing file"</b> → drag in all the files from your downloaded zip (the files inside the folder, not the folder itself)</li>
                    <li>Scroll down → click <b style={{color:'#fff'}}>"Commit changes"</b></li>
                    <li>Go to <a href="https://vercel.com" target="_blank">vercel.com</a> → Sign up free with your GitHub account</li>
                    <li>Click <b style={{color:'#fff'}}>"Add New Project"</b> → find <code>launchpad-ai</code> → click <b style={{color:'#fff'}}>"Import"</b></li>
                    <li>Leave all settings as default → click <b style={{color:'#fff'}}>"Deploy"</b></li>
                    <li>🎉 You'll get a live URL like <code>launchpad-ai.vercel.app</code></li>
                  </ol>
                </div>
              </StepBox>

              <StepBox stepKey="step2" num={2} title="Add your free Gemini API key (~3 min)">
                <div style={{ fontSize:13, color:'#bbb', lineHeight:1.9 }}>
                  <div style={{ background:'rgba(173,255,47,0.05)', border:'1px solid rgba(173,255,47,0.15)', borderRadius:10, padding:'10px 14px', marginBottom:12, fontSize:12, color:'#aaa' }}>
                    ✅ No credit card needed. Completely free. 250 AI requests/day.
                  </div>
                  <ol style={{ paddingLeft:18, display:'flex', flexDirection:'column', gap:8 }}>
                    <li>Go to <a href="https://aistudio.google.com" target="_blank">aistudio.google.com</a> → sign in with your Google account</li>
                    <li>Click <b style={{color:'#fff'}}>"Get API Key"</b> → <b style={{color:'#fff'}}>"Create API key"</b> → copy it (starts with <code>AIza...</code>)</li>
                    <li>In Vercel → your project → <b style={{color:'#fff'}}>Settings → Environment Variables</b> → click <b style={{color:'#fff'}}>"Add New"</b></li>
                    <li>Add this variable:</li>
                  </ol>
                  <pre>Name:  GEMINI_API_KEY{'\n'}Value: AIza-your-key-here</pre>
                  <li style={{listStyle:'none', marginTop:4}}>5. Click <b style={{color:'#fff'}}>Save</b> → go to <b style={{color:'#fff'}}>Deployments</b> tab → click <b style={{color:'#fff'}}>"Redeploy"</b> on the latest deployment</li>
                  <div style={{ marginTop:12, background:'rgba(173,255,47,0.05)', border:'1px solid rgba(173,255,47,0.15)', borderRadius:10, padding:'10px 14px', fontSize:12, color:'#aaa' }}>
                    🎉 <b style={{color:'#ADFF2F'}}>After this step your app is fully working!</b> AI campaign generation and the chat advisor are live.
                  </div>
                </div>
              </StepBox>

              <StepBox stepKey="step3" num={3} title="Set up Supabase database — saves campaigns (~10 min)">
                <div style={{ fontSize:13, color:'#bbb', lineHeight:1.9 }}>
                  <div style={{ background:'rgba(173,255,47,0.05)', border:'1px solid rgba(173,255,47,0.15)', borderRadius:10, padding:'10px 14px', marginBottom:12, fontSize:12, color:'#aaa' }}>
                    ✅ Free forever on Supabase's free plan.
                  </div>
                  <ol style={{ paddingLeft:18, display:'flex', flexDirection:'column', gap:8 }}>
                    <li>Go to <a href="https://supabase.com" target="_blank">supabase.com</a> → sign up free → click <b style={{color:'#fff'}}>"New Project"</b> → name it <code>launchpad-ai</code></li>
                    <li>Wait ~2 minutes for it to set up, then click <b style={{color:'#fff'}}>"SQL Editor"</b> in the left sidebar</li>
                    <li>Paste this and click <b style={{color:'#fff'}}>"Run"</b>:</li>
                  </ol>
                  <pre>{`CREATE TABLE campaigns (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  platform text,
  name text,
  budget text,
  copy jsonb,
  platform_campaign_id text,
  status text DEFAULT 'paused',
  created_at timestamptz DEFAULT now()
);`}</pre>
                  <ol start={4} style={{ paddingLeft:18, display:'flex', flexDirection:'column', gap:8 }}>
                    <li>Go to <b style={{color:'#fff'}}>Settings → API</b> in Supabase → copy your <b style={{color:'#fff'}}>Project URL</b> and <b style={{color:'#fff'}}>anon public</b> key</li>
                    <li>Add both to Vercel Environment Variables:</li>
                  </ol>
                  <pre>NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co{'\n'}NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...</pre>
                  <li style={{listStyle:'none', marginTop:4}}>6. <b style={{color:'#fff'}}>Redeploy</b> on Vercel after saving</li>
                </div>
              </StepBox>

              <StepBox stepKey="step4" num={4} title="Connect real ad platforms (launch actual ads)">
                <div style={{ fontSize:13, color:'#bbb', lineHeight:1.9 }}>
                  <div style={{ background:'rgba(255,200,0,0.05)', border:'1px solid rgba(255,200,0,0.2)', borderRadius:10, padding:'10px 14px', marginBottom:14, fontSize:12, color:'#ccc' }}>
                    ⚠️ This step requires business ad accounts on each platform. Do Meta first — it's the easiest.
                  </div>

                  <b style={{ color:'#ADFF2F', display:'block', marginBottom:8 }}>📘 Meta (Facebook + Instagram) — ~20 min</b>
                  <ol style={{ paddingLeft:18, display:'flex', flexDirection:'column', gap:6, marginBottom:16 }}>
                    <li>Go to <a href="https://business.facebook.com" target="_blank">business.facebook.com</a> → create a Business Account</li>
                    <li>Go to <a href="https://developers.facebook.com" target="_blank">developers.facebook.com</a> → <b style={{color:'#fff'}}>My Apps → Create App → Business</b> → add <b style={{color:'#fff'}}>Marketing API</b></li>
                    <li>Copy your <b style={{color:'#fff'}}>App ID</b> + <b style={{color:'#fff'}}>App Secret</b> from Settings → Basic</li>
                    <li>Get your <b style={{color:'#fff'}}>Ad Account ID</b> from Ads Manager (starts with <code>act_</code>)</li>
                    <li>Add to Vercel: <code>META_APP_ID</code> <code>META_APP_SECRET</code> <code>META_AD_ACCOUNT_ID</code> <code>META_ACCESS_TOKEN</code></li>
                  </ol>

                  <b style={{ color:'#ADFF2F', display:'block', marginBottom:8 }}>🎵 TikTok Ads — ~20 min (apply early, takes 1-3 days approval)</b>
                  <ol style={{ paddingLeft:18, display:'flex', flexDirection:'column', gap:6, marginBottom:16 }}>
                    <li>Apply at <a href="https://ads.tiktok.com/marketing_api/homepage" target="_blank">TikTok Marketing API</a></li>
                    <li>Add to Vercel: <code>TIKTOK_APP_ID</code> <code>TIKTOK_APP_SECRET</code> <code>TIKTOK_ADVERTISER_ID</code> <code>TIKTOK_ACCESS_TOKEN</code></li>
                  </ol>

                  <b style={{ color:'#ADFF2F', display:'block', marginBottom:8 }}>▶️ Google Ads (YouTube) — ~30 min</b>
                  <ol style={{ paddingLeft:18, display:'flex', flexDirection:'column', gap:6 }}>
                    <li>Enable Google Ads API at <a href="https://console.cloud.google.com" target="_blank">console.cloud.google.com</a></li>
                    <li>Add to Vercel: <code>GOOGLE_CLIENT_ID</code> <code>GOOGLE_CLIENT_SECRET</code> <code>GOOGLE_ADS_DEVELOPER_TOKEN</code> <code>GOOGLE_ADS_CUSTOMER_ID</code> <code>GOOGLE_ACCESS_TOKEN</code></li>
                  </ol>
                </div>
              </StepBox>

              {Object.values(setup).every(Boolean) && (
                <div style={{ background:'rgba(173,255,47,0.07)', border:'1px solid rgba(173,255,47,0.3)', borderRadius:16, padding:'28px', textAlign:'center', marginTop:8 }}>
                  <div style={{ fontSize:36, marginBottom:10 }}>🎉</div>
                  <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:22, color:'#ADFF2F', marginBottom:8 }}>You're fully set up!</div>
                  <div style={{ color:'#888', fontSize:14, marginBottom:20 }}>LaunchpadAI is connected and ready to create and launch real ads.</div>
                  <button style={{ ...btnPri(false), padding:'13px 32px', fontSize:15 }} onClick={() => setTab('create')}>
                    Start Creating Campaigns →
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ════════════════════ CREATE ════════════════════ */}
          {tab === 'create' && (
            <div>
              <h2 style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:30, marginBottom:6 }}>Create <span style={{ color:'#ADFF2F' }}>Campaigns</span></h2>
              <p style={{ color:'#666', fontSize:14, marginBottom:24 }}>AI generates platform-native copy for free using Gemini, then you launch to your ad accounts.</p>

              <div style={{ marginBottom:16 }}>
                <label style={lbl}>Your Business / Product *</label>
                <textarea value={form.business} onChange={e => setForm(p => ({...p, business: e.target.value}))}
                  placeholder="e.g. A sustainable sneaker brand for eco-conscious millennials. Made from recycled ocean plastic, $120 per pair." rows={3} style={inp}/>
              </div>
              <div style={{ marginBottom:16 }}>
                <label style={lbl}>Target Audience</label>
                <input type="text" value={form.audience} onChange={e => setForm(p => ({...p, audience: e.target.value}))}
                  placeholder="e.g. Women 25–40 interested in sustainability and fashion" style={inp}/>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
                <div>
                  <label style={lbl}>Campaign Type</label>
                  <select value={form.type} onChange={e => setForm(p => ({...p, type: e.target.value}))} style={{...inp, backgroundColor:'#111', cursor:'pointer'}}>
                    {['Brand Awareness','Lead Generation','Product Launch','Retargeting','Engagement','App Install','Flash Sale'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label style={lbl}>Daily Budget Per Platform</label>
                  <select value={form.budget} onChange={e => setForm(p => ({...p, budget: e.target.value}))} style={{...inp, backgroundColor:'#111', cursor:'pointer'}}>
                    {['$50','$100','$250','$500','$1,000','$2,500','$5,000'].map(b => <option key={b}>{b}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ marginBottom:20 }}>
                <label style={lbl}>Platforms</label>
                <div style={{ display:'flex', gap:10 }}>
                  {Object.entries(PLATFORMS).map(([key, p]) => (
                    <button key={key} onClick={() => togglePlat(key)} style={{ flex:1, padding:'12px 8px', background:selected.includes(key)?`${p.color}20`:'rgba(255,255,255,0.03)', border:selected.includes(key)?`1px solid ${p.color}55`:'1px solid rgba(255,255,255,0.1)', borderRadius:12, color:selected.includes(key)?'#fff':'#555', cursor:'pointer', fontWeight:600, fontSize:13, fontFamily:"'DM Sans',sans-serif", transition:'all 0.2s', textAlign:'center' }}>
                      <div style={{ fontSize:20, marginBottom:4 }}>{p.emoji}</div>
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              <button style={{ ...btnPri(!form.business.trim() || loading), width:'100%', padding:'15px', fontSize:15 }} onClick={generate} disabled={!form.business.trim() || loading}>
                {loading ? '⚡ Generating with Gemini...' : `⚡ Generate ${selected.length} Campaign${selected.length !== 1 ? 's' : ''} (Free)`}
              </button>

              {loading && (
                <div style={{ marginTop:20, textAlign:'center' }}>
                  <Spinner/>
                  <p style={{ color:'#666', fontSize:12, fontFamily:"'DM Mono',monospace", marginTop:6 }}>Gemini is writing your campaigns...</p>
                </div>
              )}

              {generated.length > 0 && (
                <div style={{ marginTop:28 }}>
                  <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:20, marginBottom:16 }}>
                    Generated Copy — <span style={{ color:'#ADFF2F' }}>Ready to Launch</span>
                  </div>
                  {generated.map((c, i) => {
                    const meta = PLATFORMS[c.platform] || { name: c.platform, emoji:'📣', color:'#888' }
                    return (
                      <div key={i} style={{ ...card, position:'relative', overflow:'hidden', marginBottom:16 }}>
                        <div style={{ position:'absolute', top:0, left:0, width:4, height:'100%', background:meta.color, borderRadius:'4px 0 0 4px' }}/>
                        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:14 }}>
                          <div style={bdg(meta.color)}>{meta.emoji} {meta.name}</div>
                          <button onClick={() => launch(c)} disabled={!!launching[c.platform]} style={{ background:`${meta.color}22`, border:`1px solid ${meta.color}55`, color:'#fff', borderRadius:9, padding:'7px 16px', fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:"'DM Sans',sans-serif" }}>
                            {launching[c.platform] ? '⏳ Launching...' : `🚀 Launch to ${meta.name}`}
                          </button>
                        </div>
                        <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:16, marginBottom:8 }}>{c.headline}</div>
                        <div style={{ fontSize:13, color:'#ccc', lineHeight:1.7, marginBottom:12 }}>{c.primaryText}</div>
                        <div style={{ display:'flex', gap:16, flexWrap:'wrap', marginBottom:10 }}>
                          {[['CTA', c.callToAction, '#ADFF2F'], ['Format', c.format, '#fff'], ['Est. Reach', c.estimatedReach, '#fff'], ['Est. CTR', c.estimatedCTR, '#ADFF2F']].map(([l,v,col]) => (
                            <span key={l} style={{ fontSize:11, color:'#555', fontFamily:"'DM Mono',monospace" }}>{l}: <span style={{ color:col }}>{v}</span></span>
                          ))}
                        </div>
                        <div style={{ fontSize:11, color:'#555', fontFamily:"'DM Mono',monospace", marginBottom:10 }}>🎯 {c.targeting}</div>
                        <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                          {(c.hashtags || []).map(h => <span key={h} style={{ background:'rgba(173,255,47,0.08)', color:'#ADFF2F', borderRadius:20, padding:'2px 10px', fontSize:10, fontFamily:"'DM Mono',monospace" }}>{h}</span>)}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* ════════════════════ CAMPAIGNS ════════════════════ */}
          {tab === 'campaigns' && (
            <div>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:22 }}>
                <div>
                  <h2 style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:30, marginBottom:2 }}>Live <span style={{ color:'#ADFF2F' }}>Campaigns</span></h2>
                  <p style={{ color:'#666', fontSize:12 }}>{campaigns.length} campaign{campaigns.length !== 1 ? 's' : ''} · all start paused for your review</p>
                </div>
                <button onClick={() => setTab('create')} style={{ background:'rgba(173,255,47,0.08)', border:'1px solid rgba(173,255,47,0.25)', color:'#ADFF2F', borderRadius:10, padding:'8px 18px', fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:"'DM Sans',sans-serif" }}>+ New</button>
              </div>

              <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14, marginBottom:24 }}>
                {[['Total', campaigns.length, '#ADFF2F'], ['Active', campaigns.filter(c => c.status==='active').length, '#00FFAA'], ['Meta', campaigns.filter(c => c.platform==='meta').length, '#1877F2'], ['TikTok+YT', campaigns.filter(c => c.platform!=='meta').length, '#FF0050']].map(([l,v,col]) => (
                  <div key={l} style={card}>
                    <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:26, color:col }}>{v}</div>
                    <div style={{ fontSize:11, color:'#555', fontFamily:"'DM Mono',monospace", marginTop:4 }}>{l}</div>
                  </div>
                ))}
              </div>

              {campaigns.length === 0 ? (
                <div style={{ textAlign:'center', padding:'60px 20px', background:'rgba(255,255,255,0.02)', border:'1px dashed rgba(255,255,255,0.08)', borderRadius:20 }}>
                  <div style={{ fontSize:42, marginBottom:14 }}>📭</div>
                  <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:18, color:'#555', marginBottom:6 }}>No campaigns yet</div>
                  <p style={{ color:'#444', fontSize:13, marginBottom:20 }}>Create and launch your first campaign to see it here</p>
                  <button style={btnPri(false)} onClick={() => setTab('create')}>Create Campaign</button>
                </div>
              ) : campaigns.map(c => {
                const meta = PLATFORMS[c.platform] || { name: c.platform, emoji:'📣', color:'#888' }
                const exp = expanded['c_' + c.id]
                return (
                  <div key={c.id} style={{ ...card, cursor:'pointer', position:'relative', overflow:'hidden' }} onClick={() => setExpanded(p => ({...p, ['c_'+c.id]: !exp}))}>
                    <div style={{ position:'absolute', top:0, left:0, width:4, height:'100%', background:meta.color }}/>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <div style={{ display:'flex', gap:11, alignItems:'center' }}>
                        <div style={bdg(meta.color)}>{meta.emoji} {meta.name}</div>
                        <div>
                          <div style={{ fontWeight:700, fontSize:14, fontFamily:"'Syne',sans-serif" }}>{c.name}</div>
                          <div style={{ fontSize:11, color:'#666', marginTop:2 }}>{c.budget}/day · {new Date(c.created_at).toLocaleDateString()}</div>
                        </div>
                      </div>
                      <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                        <div style={bdg(c.status==='active'?'#ADFF2F':'#555')}>{(c.status||'paused').toUpperCase()}</div>
                        <span style={{ color:'#555', fontSize:16, marginLeft:4 }}>{exp ? '−' : '+'}</span>
                      </div>
                    </div>
                    {exp && (
                      <div style={{ marginTop:14, paddingTop:14, borderTop:'1px solid rgba(255,255,255,0.07)', fontSize:13, color:'#aaa', lineHeight:1.7 }}>
                        <div>Platform Campaign ID: <code>{c.platform_campaign_id || '—'}</code></div>
                        <div style={{ marginTop:10, padding:'10px 14px', background:'rgba(255,200,0,0.04)', border:'1px solid rgba(255,200,0,0.15)', borderRadius:8, fontSize:12 }}>
                          💡 Campaign is <b style={{color:'#fff'}}>paused</b>. Log into {meta.name} Ads Manager to review and activate it when ready.
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* ════════════════════ ADVISOR ════════════════════ */}
          {tab === 'advisor' && (
            <div>
              <h2 style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:30, marginBottom:4 }}>AI <span style={{ color:'#ADFF2F' }}>Advisor</span></h2>
              <p style={{ color:'#666', fontSize:14, marginBottom:4 }}>Expert marketing advice powered by Google Gemini — free</p>
              <div style={{ fontSize:11, color:'#444', fontFamily:"'DM Mono',monospace", marginBottom:22 }}>250 messages/day on free tier</div>

              <div style={{ background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:20, padding:'18px', height:420, overflowY:'auto', display:'flex', flexDirection:'column', gap:10, marginBottom:12 }}>
                {chatMsgs.map((m, i) => (
                  <div key={i} style={{ display:'flex', justifyContent:m.role==='user'?'flex-end':'flex-start' }}>
                    <div style={{ maxWidth:'80%', padding:'12px 16px', fontSize:14, lineHeight:1.6, background:m.role==='user'?'#ADFF2F':'rgba(255,255,255,0.06)', color:m.role==='user'?'#000':'#ddd', borderRadius:m.role==='user'?'18px 18px 4px 18px':'18px 18px 18px 4px', fontWeight:m.role==='user'?500:400 }}>
                      {m.text.split('\n').map((line, j) => <span key={j}>{line}<br/></span>)}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div style={{ display:'flex' }}>
                    <div style={{ padding:'12px 16px', background:'rgba(255,255,255,0.06)', borderRadius:'18px 18px 18px 4px' }}><Spinner/></div>
                  </div>
                )}
                <div ref={chatEnd}/>
              </div>

              <div style={{ display:'flex', gap:10 }}>
                <input type="text" value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key==='Enter' && sendChat()}
                  placeholder="Ask about targeting, budgets, creative strategy, platform differences..." style={{...inp, flex:1}}/>
                <button onClick={sendChat} disabled={chatLoading || !chatInput.trim()} style={{ background:chatInput.trim()?'#ADFF2F':'#1a1a1a', color:chatInput.trim()?'#000':'#444', border:'none', borderRadius:12, padding:'12px 20px', fontWeight:800, fontSize:14, cursor:'pointer', fontFamily:"'Syne',sans-serif", transition:'all 0.2s', whiteSpace:'nowrap' }}>
                  Send
                </button>
              </div>
              <div style={{ display:'flex', gap:7, flexWrap:'wrap', marginTop:10 }}>
                {['What budget should I start with?','Meta vs TikTok — which is better for me?','Best ad format for product launches?','How do I lower my cost per click?','What makes a good TikTok hook?'].map(q => (
                  <button key={q} onClick={() => setChatInput(q)} style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)', color:'#555', borderRadius:20, padding:'5px 12px', fontSize:11, cursor:'pointer', fontFamily:"'DM Mono',monospace", transition:'color 0.2s' }}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

        </main>
      </div>
    </>
  )
}
