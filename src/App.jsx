import { useState, useEffect } from 'react'
import { Globe, RefreshCw, Sparkles, DollarSign } from 'lucide-react'

const GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY
const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'INR', 'SGD', 'AED', 'THB', 'IDR', 'MYR', 'PHP', 'VND', 'KRW', 'CNY', 'HKD', 'BRL', 'ZAR']
const POPULAR_DESTINATIONS = ['Tokyo', 'Paris', 'Dubai', 'Singapore', 'Bangkok', 'Bali', 'New York', 'London', 'Amsterdam', 'Istanbul']

async function getRates(base) {
    const res = await fetch(`https://api.frankfurter.app/latest?from=${base}`)
    const d = await res.json()
    return d.rates || {}
}

async function geminiBreakdown(amount, currency, destination) {
    const prompt = `I have a travel budget of ${amount} ${currency} for a trip to ${destination}. Give me a practical daily spending breakdown across: Accommodation, Food, Transport, Entertainment, Shopping, and Miscellaneous. Format as JSON with keys: categories (array of {name, amount, percentage}), tips (string with 2 key money-saving tips).`
    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) }
    )
    const d = await res.json()
    const text = d.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    const match = text.match(/```json([\s\S]*?)```/) || text.match(/\{[\s\S]*\}/)
    try { return JSON.parse(match ? (match[1] || match[0]) : text) } catch { return null }
}

export default function App() {
    const [rates, setRates] = useState({})
    const [fromCur, setFromCur] = useState('INR')
    const [toCur, setToCur] = useState('USD')
    const [amount, setAmount] = useState('100000')
    const [converted, setConverted] = useState(null)
    const [destination, setDestination] = useState('Tokyo')
    const [aiResult, setAiResult] = useState(null)
    const [aiLoading, setAiLoading] = useState(false)
    const [ratesLoading, setRatesLoading] = useState(false)

    useEffect(() => {
        fetchRates()
    }, [fromCur])

    async function fetchRates() {
        setRatesLoading(true)
        const r = await getRates(fromCur)
        setRates(r)
        setRatesLoading(false)
    }

    function handleConvert() {
        if (!rates[toCur] || !amount) return
        setConverted((parseFloat(amount) * rates[toCur]).toFixed(2))
    }

    function handleSwap() {
        setFromCur(toCur); setToCur(fromCur); setConverted(null)
    }

    async function handleAI() {
        setAiLoading(true); setAiResult(null)
        const result = await geminiBreakdown(amount, fromCur, destination)
        setAiResult(result)
        setAiLoading(false)
    }

    const displayRates = CURRENCIES.filter(c => c !== fromCur).slice(0, 8)

    return (
        <>
            <nav className="nav">
                <div className="logo">Budget<span>Wise</span></div>
                <span style={{ fontSize: '.8rem', color: 'var(--t2)' }}>Powered by Exchangerate.host + Gemini AI</span>
            </nav>
            <div className="wrap">
                <div className="hero">
                    <h1>Currency Converter & Budget Planner</h1>
                    <p>Convert currencies & let AI plan your travel budget breakdown</p>
                </div>

                <div className="grid2">
                    {/* CONVERTER */}
                    <div className="card">
                        <div className="card-title"><Globe size={18} /> Currency Converter</div>
                        <div className="form-row">
                            <div>
                                <label>Amount</label>
                                <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="100000" />
                            </div>
                            <div>
                                <label>From</label>
                                <select value={fromCur} onChange={e => setFromCur(e.target.value)}>
                                    {CURRENCIES.map(c => <option key={c}>{c}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="form-row">
                            <div>
                                <label>To</label>
                                <select value={toCur} onChange={e => setToCur(e.target.value)}>
                                    {CURRENCIES.filter(c => c !== fromCur).map(c => <option key={c}>{c}</option>)}
                                </select>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                                <button className="btn" style={{ background: 'var(--bg2)', color: 'var(--al)', border: '1px solid var(--border)' }} onClick={handleSwap}>⇄ Swap</button>
                            </div>
                        </div>
                        <button className="btn" onClick={handleConvert} disabled={ratesLoading}>
                            {ratesLoading ? <span className="spinner" /> : 'Convert'}
                        </button>
                        {converted && (
                            <div className="result-box">
                                <div className="result-amount">{parseFloat(converted).toLocaleString()} {toCur}</div>
                                <div className="result-label">{parseFloat(amount).toLocaleString()} {fromCur} = {parseFloat(converted).toLocaleString()} {toCur}</div>
                                <div style={{ fontSize: '.75rem', color: 'var(--t2)', marginTop: '.5rem' }}>Rate: 1 {fromCur} = {rates[toCur]?.toFixed(4)} {toCur}</div>
                            </div>
                        )}

                        {/* LIVE RATES */}
                        <div className="mt1">
                            <div style={{ fontSize: '.8rem', color: 'var(--t2)', marginBottom: '.5rem' }}>Live rates for 1 {fromCur}</div>
                            {displayRates.map(c => (
                                <div key={c} className="rate-row">
                                    <span className="rate-code">{c}</span>
                                    <span>{rates[c] ? rates[c].toFixed(4) : '—'}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* AI BUDGET PLANNER */}
                    <div className="card">
                        <div className="card-title"><Sparkles size={18} /> AI Budget Planner</div>
                        <div className="form-row full">
                            <div>
                                <label>Travel Destination</label>
                                <input value={destination} onChange={e => setDestination(e.target.value)} placeholder="e.g. Tokyo" />
                            </div>
                        </div>
                        <div style={{ marginBottom: '1rem' }}>
                            <div style={{ fontSize: '.78rem', color: 'var(--t2)', marginBottom: '.4rem' }}>Popular Destinations</div>
                            {POPULAR_DESTINATIONS.map(d => (
                                <span key={d} className="tag" onClick={() => setDestination(d)}>{d}</span>
                            ))}
                        </div>
                        <div style={{ fontSize: '.82rem', color: 'var(--t2)', marginBottom: '.75rem' }}>
                            Budget: <strong style={{ color: 'var(--al)' }}>{parseFloat(amount || 0).toLocaleString()} {fromCur}</strong> for {destination}
                        </div>
                        <button className="btn" onClick={handleAI} disabled={aiLoading || !GEMINI_KEY}>
                            {aiLoading ? <><span className="spinner" /> Generating...</> : <><Sparkles size={14} /> Generate AI Breakdown</>}
                        </button>

                        {aiResult && (
                            <div className="ai-box mt1">
                                <h4>✨ AI Budget Breakdown for {destination}</h4>
                                {aiResult.categories?.map((cat, i) => (
                                    <div key={i} className="cat-bar">
                                        <div className="cat-name">{cat.name}</div>
                                        <div className="cat-track"><div className="cat-fill" style={{ width: `${Math.min(cat.percentage, 100)}%` }} /></div>
                                        <div className="cat-val">{cat.percentage}% · {cat.amount} {fromCur}</div>
                                    </div>
                                ))}
                                {aiResult.tips && (
                                    <div style={{ marginTop: '.75rem', padding: '.75rem', background: 'rgba(245,158,11,.05)', borderRadius: '8px' }}>
                                        <div style={{ fontSize: '.78rem', color: 'var(--al)', marginBottom: '.35rem' }}>💡 Money-saving Tips</div>
                                        <p>{aiResult.tips}</p>
                                    </div>
                                )}
                            </div>
                        )}

                        {!GEMINI_KEY && (
                            <div style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(239,68,68,.1)', border: '1px solid rgba(239,68,68,.2)', borderRadius: '10px', fontSize: '.82rem', color: '#fca5a5' }}>
                                ⚠️ Add VITE_GEMINI_API_KEY to .env to enable AI features
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    )
}
