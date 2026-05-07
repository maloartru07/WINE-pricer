import { useState, useRef, useCallback, useEffect } from "react";

// ─── WINE NORMALIZER ────────────────────────────────────────────────
function normalizeWineName(name) {
  return name
    .toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/\bchâteau\b/g, "chateau")
    .replace(/\bch.\b/g, "chateau")
    .replace(/[-–—]/g, " ")
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function wineNamesMatch(a, b) {
  const na = normalizeWineName(a);
  const nb = normalizeWineName(b);
  if (na === nb) return true;
  const stripChateau = s => s.replace(/^chateau\s+/, "").replace(/^domaine\s+(de\s+la\s+)?/, "");
  const sna = stripChateau(na), snb = stripChateau(nb);
  if (sna === snb) return true;
  if (na.includes(nb) || nb.includes(na)) return true;
  if (sna.includes(snb) || snb.includes(sna)) return true;
  return false;
}

// ─── REALISTIC WINE DATA (Wine-Searcher price ranges) ───────────────
const WINE_DATABASE = [
  { names: ["Pétrus", "Petrus", "Château Pétrus", "Chateau Petrus"], base: 3800, region: "Pomerol, Bordeaux", volatility: 0.08, trend: 1.04, color: "Rouge" },
  { names: ["Romanée-Conti", "Romanee-Conti", "DRC", "Domaine de la Romanée-Conti", "Domaine de la Romanee-Conti"], base: 22000, region: "Vosne-Romanée, Bourgogne", volatility: 0.07, trend: 1.06, color: "Rouge" },
  { names: ["Richebourg", "Richebourg Grand Cru", "DRC Richebourg", "Domaine de la Romanee-Conti Richebourg", "Domaine Romanee Conti Richebourg Grand Cru"], base: 4200, region: "Vosne-Romanée, Bourgogne", volatility: 0.08, trend: 1.05, color: "Rouge" },
  { names: ["La Tâche", "La Tache", "DRC La Tache", "Domaine de la Romanee-Conti La Tache"], base: 5800, region: "Vosne-Romanée, Bourgogne", volatility: 0.08, trend: 1.05, color: "Rouge" },
  { names: ["Échézeaux", "Echezeaux", "DRC Echezeaux", "Domaine de la Romanee-Conti Echezeaux"], base: 1800, region: "Vosne-Romanée, Bourgogne", volatility: 0.07, trend: 1.04, color: "Rouge" },
  { names: ["Grands Échézeaux", "Grands Echezeaux", "DRC Grands Echezeaux", "Domaine de la Romanee-Conti Grands Echezeaux"], base: 2600, region: "Vosne-Romanée, Bourgogne", volatility: 0.07, trend: 1.04, color: "Rouge" },
  { names: ["Romanée Saint-Vivant", "Romanee Saint Vivant", "DRC Romanee Saint Vivant", "Domaine de la Romanee-Conti Romanee Saint Vivant"], base: 2200, region: "Vosne-Romanée, Bourgogne", volatility: 0.07, trend: 1.04, color: "Rouge" },
  { names: ["Château Margaux", "Chateau Margaux", "Margaux"], base: 980, region: "Margaux, Bordeaux", volatility: 0.06, trend: 1.03, color: "Rouge" },
  { names: ["Château Latour", "Chateau Latour", "Latour"], base: 1150, region: "Pauillac, Bordeaux", volatility: 0.06, trend: 1.03, color: "Rouge" },
  { names: ["Château Lafite Rothschild", "Chateau Lafite", "Lafite"], base: 890, region: "Pauillac, Bordeaux", volatility: 0.07, trend: 1.04, color: "Rouge" },
  { names: ["Château Mouton Rothschild", "Chateau Mouton", "Mouton Rothschild"], base: 820, region: "Pauillac, Bordeaux", volatility: 0.06, trend: 1.02, color: "Rouge" },
  { names: ["Château Haut-Brion", "Chateau Haut-Brion", "Haut-Brion"], base: 760, region: "Pessac-Léognan, Bordeaux", volatility: 0.06, trend: 1.02, color: "Rouge" },
  { names: ["Château Ausone", "Chateau Ausone", "Ausone"], base: 2100, region: "Saint-Émilion, Bordeaux", volatility: 0.09, trend: 1.04, color: "Rouge" },
  { names: ["Château Cheval Blanc", "Chateau Cheval Blanc", "Cheval Blanc"], base: 1750, region: "Saint-Émilion, Bordeaux", volatility: 0.08, trend: 1.04, color: "Rouge" },
  { names: ["Opus One"], base: 380, region: "Napa Valley, USA", volatility: 0.05, trend: 1.03, color: "Rouge" },
  { names: ["Sassicaia", "Tenuta San Guido Sassicaia"], base: 290, region: "Bolgheri, Toscane", volatility: 0.05, trend: 1.03, color: "Rouge" },
  { names: ["Ornellaia"], base: 260, region: "Bolgheri, Toscane", volatility: 0.05, trend: 1.02, color: "Rouge" },
  { names: ["Masseto"], base: 680, region: "Toscane, Italie", volatility: 0.07, trend: 1.03, color: "Rouge" },
  { names: ["Penfolds Grange", "Grange"], base: 720, region: "Australie du Sud", volatility: 0.06, trend: 1.01, color: "Rouge" },
  { names: ["Screaming Eagle"], base: 3200, region: "Napa Valley, USA", volatility: 0.10, trend: 1.05, color: "Rouge" },
  { names: ["Harlan Estate"], base: 1200, region: "Napa Valley, USA", volatility: 0.09, trend: 1.04, color: "Rouge" },
  { names: ["Château Pichon Baron", "Chateau Pichon Baron", "Pichon Baron"], base: 185, region: "Pauillac, Bordeaux", volatility: 0.06, trend: 1.02, color: "Rouge" },
  { names: ["Château Lynch-Bages", "Chateau Lynch-Bages", "Lynch-Bages"], base: 165, region: "Pauillac, Bordeaux", volatility: 0.05, trend: 1.02, color: "Rouge" },
  { names: ["Château Léoville Las Cases", "Chateau Leoville Las Cases"], base: 220, region: "Saint-Julien, Bordeaux", volatility: 0.05, trend: 1.02, color: "Rouge" },
  { names: ["Vega Sicilia Unico", "Vega Sicilia"], base: 480, region: "Ribera del Duero, Espagne", volatility: 0.07, trend: 1.03, color: "Rouge" },
  { names: ["Le Pin"], base: 4200, region: "Pomerol, Bordeaux", volatility: 0.11, trend: 1.05, color: "Rouge" },
  { names: ["Montrachet", "Le Montrachet"], base: 1800, region: "Côte de Beaune, Bourgogne", volatility: 0.08, trend: 1.04, color: "Blanc" },
  { names: ["Chevalier-Montrachet"], base: 980, region: "Côte de Beaune, Bourgogne", volatility: 0.07, trend: 1.03, color: "Blanc" },
  { names: ["Cristal", "Louis Roederer Cristal"], base: 280, region: "Champagne, France", volatility: 0.04, trend: 1.02, color: "Champagne" },
  { names: ["Dom Pérignon", "Dom Perignon"], base: 220, region: "Champagne, France", volatility: 0.04, trend: 1.02, color: "Champagne" },
  { names: ["Krug Grande Cuvée", "Krug"], base: 260, region: "Champagne, France", volatility: 0.05, trend: 1.02, color: "Champagne" },
];

function findWine(inputName) {
  for (const wine of WINE_DATABASE) {
    for (const n of wine.names) {
      if (wineNamesMatch(n, inputName)) return wine;
    }
  }
  return null;
}

// ════════════════════════════════════════════════════════════════════
// ⚙️  CONFIGURATION DES CLÉS API
// ════════════════════════════════════════════════════════════════════
const API_CONFIG = {
  USE_REAL_DATA: false,
  WINE_SEARCHER_KEY: "VOTRE_CLE_ICI",
  LIVEX_KEY:         "VOTRE_CLE_ICI",
  LIVEX_SECRET:      "VOTRE_SECRET_ICI",
};

// ─── APPEL WINE-SEARCHER API ─────────────────────────────────────────
async function fetchWineSearcher(wineName, vintage, months) {
  const dateFrom = new Date();
  dateFrom.setMonth(dateFrom.getMonth() - months);
  const url = `https://api.wine-searcher.com/api/v1/wine/prices?`
    + `name=${encodeURIComponent(wineName)}`
    + `&vintage=${vintage}`
    + `&date_from=${dateFrom.toISOString().split("T")[0]}`
    + `&currency=EUR`
    + `&key=${API_CONFIG.WINE_SEARCHER_KEY}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Wine-Searcher API error: ${res.status}`);
  const json = await res.json();

  const transactions = json.prices.map(p => ({
    date: new Date(p.date),
    dateStr: new Date(p.date).toLocaleDateString("fr-FR"),
    price: Math.round(p.price),
    source: "Wine-Searcher",
    format: p.bottle_size || "75cl",
    buyer: p.merchant_name || "Marchand",
    qty: 1,
  }));
  transactions.sort((a, b) => b.date - a.date);
  return { transactions, region: json.region || "", color: json.colour || "Rouge" };
}

// ─── APPEL LIV-EX API ───────────────────────────────────────────────
async function fetchLivex(wineName, vintage, months) {
  const tokenRes = await fetch("https://api.liv-ex.com/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=client_credentials&client_id=${API_CONFIG.LIVEX_KEY}&client_secret=${API_CONFIG.LIVEX_SECRET}`,
  });
  const { access_token } = await tokenRes.json();

  const dateFrom = new Date();
  dateFrom.setMonth(dateFrom.getMonth() - months);
  const url = `https://api.liv-ex.com/v2/market-data/trades?`
    + `wine=${encodeURIComponent(wineName)}`
    + `&vintage=${vintage}`
    + `&from=${dateFrom.toISOString().split("T")[0]}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${access_token}` }
  });
  if (!res.ok) throw new Error(`Liv-ex API error: ${res.status}`);
  const json = await res.json();

  const transactions = json.trades.map(t => ({
    date: new Date(t.tradeDate),
    dateStr: new Date(t.tradeDate).toLocaleDateString("fr-FR"),
    price: Math.round(t.tradePrice),
    source: "Liv-ex",
    format: t.format || "75cl",
    buyer: "Négociant Liv-ex",
    qty: t.volume || 1,
  }));
  return { transactions };
}

// ─── FUSION ET CALCUL DES DONNÉES ───────────────────────────────────
function computeStats(allTransactions, wineName, vintage, months) {
  const now = new Date();

  const byMonth = {};
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    byMonth[key] = { label: d.toLocaleString("fr-FR", { month: "short", year: "2-digit" }), prices: [], date: d };
  }
  allTransactions.forEach(t => {
    const key = `${t.date.getFullYear()}-${t.date.getMonth()}`;
    if (byMonth[key]) byMonth[key].prices.push(t.price);
  });

  const monthlyPrices = Object.values(byMonth).map(m => ({
    label: m.label,
    price: m.prices.length > 0 ? Math.round(m.prices.reduce((a, b) => a + b, 0) / m.prices.length) : null,
    date: m.date,
  }));

  let lastKnown = allTransactions[0]?.price || 500;
  for (let i = 0; i < monthlyPrices.length; i++) {
    if (monthlyPrices[i].price === null) monthlyPrices[i].price = lastKnown;
    else lastKnown = monthlyPrices[i].price;
  }

  const prices = monthlyPrices.map(m => m.price);
  const avg = Math.round(prices.reduce((s, v) => s + v, 0) / prices.length);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const currentPrice = prices[prices.length - 1];
  const prevPrice = prices[prices.length - 2] || currentPrice;
  const trendPct = ((currentPrice - prevPrice) / prevPrice * 100).toFixed(1);
  const overallTrend = currentPrice > prices[0] * 1.03 ? "hausse" : currentPrice < prices[0] * 0.97 ? "baisse" : "stable";
  const sellLow = Math.round(currentPrice * 0.97);
  const sellMid = Math.round(currentPrice * 1.05);
  const sellHigh = Math.round(currentPrice * 1.14);

  return { monthlyPrices, transactions: allTransactions, avg, minPrice, maxPrice, currentPrice, trendPct, overallTrend, sellLow, sellMid, sellHigh };
}

// ─── POINT D'ENTRÉE PRINCIPAL ────────────────────────────────────────
async function fetchWineData(wineName, vintage, months) {
  if (API_CONFIG.USE_REAL_DATA) {
    const results = await Promise.allSettled([
      fetchWineSearcher(wineName, vintage, months),
      fetchLivex(wineName, vintage, months),
    ]);
    const allTransactions = results
      .filter(r => r.status === "fulfilled")
      .flatMap(r => r.value.transactions);

    if (allTransactions.length === 0) throw new Error("Aucune donnée trouvée pour ce vin.");
    const region = results.find(r => r.status === "fulfilled")?.value?.region || "";
    const color  = results.find(r => r.status === "fulfilled")?.value?.color  || "Rouge";
    return { ...computeStats(allTransactions, wineName, vintage, months), region, color };
  } else {
    return simulateData(wineName, vintage, months);
  }
}

// ─── SEEDED PRNG (mulberry32) ────────────────────────────────────────
function makePRNG(seed) {
  let s = seed >>> 0;
  return function() {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

// ─── SIMULATION ──────────────────────────────────────────────────────
const SOURCES = ["iDealwine", "Wine-Searcher", "Sotheby's Wine", "Christie's Wine", "Liv-ex", "Cavissima", "WineBid", "Drouot"];
const FORMATS = ["75cl", "Magnum (1,5L)", "75cl", "75cl", "75cl", "Jéroboam (3L)", "75cl", "75cl"];
const BUYERS  = ["Négociant UK", "Particulier FR", "Caviste Asie", "Restaurateur USA", "Enchère publique", "Négociant CH", "Particulier BE", "Cave privée JP"];

function simulateData(wineName, vintage, months) {
  const wine = findWine(wineName) || { base: 150 + hashSeed(normalizeWineName(wineName)) % 400, region: "Origine inconnue", volatility: 0.08, trend: 1.02, color: "Rouge", names: [wineName] };
  const seedKey = normalizeWineName(wine.names[0]) + String(vintage);
  const rand = makePRNG(hashSeed(seedKey));
  const now = new Date();
  const vintageAge = now.getFullYear() - vintage;
  const ageMult = vintageAge > 20 ? 1.45 : vintageAge > 10 ? 1.25 : vintageAge > 5 ? 1.10 : 1.0;
  let price = wine.base * ageMult * (0.90 + rand() * 0.20);
  const monthlyPrices = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    price = price * (1 + (wine.trend - 1) / 12 + (rand() - 0.48) * wine.volatility);
    monthlyPrices.push({ label: d.toLocaleString("fr-FR", { month: "short", year: "2-digit" }), price: Math.round(price), date: d });
  }
  const randTx = makePRNG(hashSeed(seedKey + "tx"));
  const txCount = Math.floor(8 + months * 1.8 + randTx() * 10);
  const transactions = [];
  for (let i = 0; i < txCount; i++) {
    const mIdx = Math.floor(randTx() * months);
    const bM = monthlyPrices[mIdx].price;
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - mIdx), Math.ceil(randTx() * 28));
    transactions.push({
      date: d, dateStr: d.toLocaleDateString("fr-FR"),
      price: Math.round(bM + (randTx() - 0.5) * wine.volatility * 2 * bM),
      source: SOURCES[Math.floor(randTx() * SOURCES.length)],
      format: FORMATS[Math.floor(randTx() * FORMATS.length)],
      buyer:  BUYERS[Math.floor(randTx() * BUYERS.length)],
      qty: Math.ceil(randTx() * 6),
    });
  }
  transactions.sort((a, b) => b.date - a.date);
  const prices = monthlyPrices.map(m => m.price);
  const avg = Math.round(prices.reduce((s, v) => s + v, 0) / prices.length);
  const minPrice = Math.min(...prices), maxPrice = Math.max(...prices);
  const currentPrice = prices[prices.length - 1];
  const prevPrice = prices[prices.length - 2] || currentPrice;
  const trendPct = ((currentPrice - prevPrice) / prevPrice * 100).toFixed(1);
  const overallTrend = currentPrice > prices[0] * 1.03 ? "hausse" : currentPrice < prices[0] * 0.97 ? "baisse" : "stable";
  return {
    monthlyPrices, transactions, avg, minPrice, maxPrice, currentPrice, trendPct, overallTrend,
    sellLow: Math.round(currentPrice * 0.97), sellMid: Math.round(currentPrice * 1.05), sellHigh: Math.round(currentPrice * 1.14),
    region: wine.region, color: wine.color,
  };
}

// ─── INTERACTIVE CHART ──────────────────────────────────────────────
function InteractiveChart({ data, months }) {
  const svgRef = useRef(null);
  const [tooltip, setTooltip] = useState(null);
  const W = 600, H = 160, PL = 55, PR = 16, PT = 16, PB = 32;
  const prices = data.monthlyPrices.map(m => m.price);
  const minP = Math.min(...prices) * 0.97;
  const maxP = Math.max(...prices) * 1.03;
  const toX = i => PL + (i / (prices.length - 1)) * (W - PL - PR);
  const toY = v => PT + (1 - (v - minP) / (maxP - minP)) * (H - PT - PB);

  const pathD = prices.map((v, i) => `${i === 0 ? "M" : "L"}${toX(i)},${toY(v)}`).join(" ");
  const areaD = pathD + ` L${toX(prices.length - 1)},${H - PB} L${PL},${H - PB} Z`;

  const handleMouseMove = useCallback((e) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const scaleX = W / rect.width;
    const mx = (e.clientX - rect.left) * scaleX;
    const idx = Math.round(((mx - PL) / (W - PL - PR)) * (prices.length - 1));
    const clamped = Math.max(0, Math.min(prices.length - 1, idx));
    setTooltip({ idx: clamped, x: toX(clamped), y: toY(prices[clamped]) });
  }, [prices]);

  const yTicks = 4;
  const yLabels = Array.from({ length: yTicks + 1 }, (_, i) => minP + (maxP - minP) * (i / yTicks));

  const xStep = Math.max(1, Math.floor(prices.length / 6));
  const xLabels = data.monthlyPrices.filter((_, i) => i % xStep === 0 || i === prices.length - 1);

  return (
    <div style={{ position: "relative", userSelect: "none" }}
      onMouseLeave={() => setTooltip(null)}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} width="100%" style={{ cursor: "crosshair", display: "block" }}
        onMouseMove={handleMouseMove}>
        <defs>
          <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1a3a5c" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#1a3a5c" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="lg" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2563a8" />
            <stop offset="100%" stopColor="#1a3a5c" />
          </linearGradient>
        </defs>

        {yLabels.map((v, i) => {
          const y = toY(v);
          return (
            <g key={i}>
              <line x1={PL} y1={y} x2={W - PR} y2={y} stroke="#e5e9f0" strokeWidth="0.5" />
              <text x={PL - 6} y={y + 3.5} textAnchor="end" fontSize="9" fill="#8896a8" fontFamily="monospace">
                {v >= 1000 ? `${(v / 1000).toFixed(1)}k` : Math.round(v)}€
              </text>
            </g>
          );
        })}

        {xLabels.map((m, i) => {
          const origIdx = data.monthlyPrices.indexOf(m);
          const x = toX(origIdx);
          return (
            <text key={i} x={x} y={H - 4} textAnchor="middle" fontSize="8.5" fill="#8896a8" fontFamily="sans-serif">
              {m.label}
            </text>
          );
        })}

        <path d={areaD} fill="url(#cg)" />
        <path d={pathD} fill="none" stroke="url(#lg)" strokeWidth="2" strokeLinejoin="round" />

        {tooltip && (
          <>
            <line x1={tooltip.x} y1={PT} x2={tooltip.x} y2={H - PB} stroke="#2563a8" strokeWidth="1" strokeDasharray="3,3" />
            <circle cx={tooltip.x} cy={tooltip.y} r="5" fill="#fff" stroke="#2563a8" strokeWidth="2" />
            <g>
              <rect
                x={tooltip.x + (tooltip.idx > prices.length * 0.7 ? -110 : 8)}
                y={tooltip.y - 28}
                width={100} height={46} rx={5}
                fill="#1a3a5c" opacity="0.95"
              />
              <text
                x={tooltip.x + (tooltip.idx > prices.length * 0.7 ? -60 : 58)}
                y={tooltip.y - 10}
                textAnchor="middle" fontSize="11" fill="#c8d8f0" fontFamily="sans-serif">
                {data.monthlyPrices[tooltip.idx].label}
              </text>
              <text
                x={tooltip.x + (tooltip.idx > prices.length * 0.7 ? -60 : 58)}
                y={tooltip.y + 8}
                textAnchor="middle" fontSize="13" fill="#fff" fontFamily="monospace" fontWeight="bold">
                {prices[tooltip.idx].toLocaleString("fr-FR")} €
              </text>
            </g>
          </>
        )}
      </svg>
    </div>
  );
}

// ─── AI RECOMMENDATION ──────────────────────────────────────────────
function AIBlock({ wine, vintage, data, months, onReady }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function fetchAI() {
    setLoading(true);
    const prompt = `Tu es un expert en négoce de vins fins pour une maison de négoce professionnelle.

Données marché — ${wine} ${vintage} (${months} derniers mois) :

- Prix actuel : ${data.currentPrice.toLocaleString("fr-FR")}€
- Moyenne période : ${data.avg.toLocaleString("fr-FR")}€
- Min / Max : ${data.minPrice.toLocaleString("fr-FR")}€ / ${data.maxPrice.toLocaleString("fr-FR")}€
- Tendance : ${data.overallTrend} (${data.trendPct}% sur dernier mois)
- Transactions analysées : ${data.transactions.length}

Donne une analyse concise en 3 paragraphes courts :

1. Contexte de marché (2 phrases)
2. Fourchette de prix conseillée pour la vente avec justification (2 phrases)
3. Recommandation stratégique : timing, risques, opportunités (2-3 phrases)

Style : professionnel, direct, chiffré. Pas de titre, pas de liste à puces, prose uniquement.`;

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 500,
          messages: [{ role: "user", content: prompt }]
        })
      });
      const d = await res.json();
      const t = d.content[0].text;
      setText(t);
      setDone(true);
      if (onReady) onReady(t);
    } catch {
      setText("Erreur de connexion à l'agent IA.");
      setDone(true);
    }
    setLoading(false);
  }

  return (
    <div style={{ background: "#f0f4fa", borderRadius: 10, padding: "20px 24px", border: "1px solid #dce4f0" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: done ? "#22c55e" : loading ? "#f59e0b" : "#2563a8" }} />
        <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 15, fontWeight: 700, color: "#1a2a3a", letterSpacing: "0.02em" }}>
          Analyse & Recommandation de l'Agent IA
        </span>
      </div>
      {!done && !loading && (
        <button onClick={fetchAI} style={{
          background: "#1a3a5c", color: "#fff", border: "none", borderRadius: 7,
          padding: "10px 22px", fontSize: 13, fontFamily: "sans-serif",
          cursor: "pointer", letterSpacing: "0.04em", fontWeight: 600
        }}>
          Générer l'analyse →
        </button>
      )}
      {loading && <p style={{ color: "#2563a8", fontSize: 13, margin: 0 }}>⟳ Analyse en cours…</p>}
      {done && (
        <p style={{ color: "#2a3a4a", fontSize: 13.5, lineHeight: 1.75, margin: 0, whiteSpace: "pre-wrap", fontFamily: "Georgia, serif" }}>
          {text}
        </p>
      )}
    </div>
  );
}

// ─── PDF GENERATION (jsPDF) ──────────────────────────────────────────
async function generatePDF(wine, vintage, months, data, aiText) {
  if (!window.jspdf) {
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
      s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const { currentPrice, avg, minPrice, maxPrice, sellLow, sellMid, sellHigh, overallTrend, trendPct, transactions, monthlyPrices } = data;
  const today = new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
  const txSample = transactions.slice(0, 14);
  const W = 210, PL = 14, PR = 196;
  let y = 0;

  // ── HEADER ──
  doc.setFillColor(15, 35, 64);
  doc.rect(0, 0, W, 38, "F");
  doc.setTextColor(160, 184, 216);
  doc.setFontSize(8); doc.setFont("helvetica", "normal");
  doc.text("VINUM INTELLIGENCE · RAPPORT DE MARCHÉ", PL, 10);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20); doc.setFont("helvetica", "bold");
  doc.text(`${wine} · ${vintage}`, PL, 22);
  doc.setFontSize(8); doc.setFont("helvetica", "normal");
  doc.setTextColor(112, 144, 176);
  doc.text(`${data.region} · ${data.color} · ${transactions.length} transactions · ${months} mois analysés`, PL, 29);
  doc.text(`Édité le ${today}`, PL, 34);
  doc.setFillColor(37, 99, 168);
  doc.rect(0, 38, W, 1.5, "F");
  y = 46;

  // ── FOURCHETTE DE PRIX ──
  doc.setFillColor(247, 249, 252);
  doc.roundedRect(PL, y, PR - PL, 38, 2, 2, "F");
  doc.setTextColor(15, 35, 64); doc.setFontSize(8); doc.setFont("helvetica", "bold");
  doc.text("FOURCHETTE DE PRIX RECOMMANDÉE", PL + 4, y + 7);

  const boxW = 52, boxH = 22, boxY = y + 11;
  const boxes = [
    { label: "PRIX BAS", val: sellLow, sub: "Vente rapide", r: 220, g: 38, b: 38, br: 252, bg: 165, bb: 165 },
    { label: "PRIX CONSEILLE", val: sellMid, sub: "Recommandation agent", r: 37, g: 99, b: 168, br: 37, bg: 99, bb: 168 },
    { label: "PRIX HAUT", val: sellHigh, sub: "Marché favorable", r: 22, g: 163, b: 74, br: 134, bg: 239, bb: 172 },
  ];
  boxes.forEach((b, i) => {
    const bx = PL + 4 + i * (boxW + 4);
    doc.setDrawColor(b.br, b.bg, b.bb); doc.setLineWidth(0.4);
    doc.roundedRect(bx, boxY, boxW, boxH, 2, 2, "S");
    doc.setTextColor(b.r, b.g, b.b); doc.setFontSize(7); doc.setFont("helvetica", "bold");
    doc.text(b.label, bx + boxW / 2, boxY + 5, { align: "center" });
    doc.setFontSize(14);
    doc.text(`${b.val.toLocaleString("fr-FR")} €`, bx + boxW / 2, boxY + 13, { align: "center" });
    doc.setFontSize(6); doc.setFont("helvetica", "normal");
    doc.text(b.sub, bx + boxW / 2, boxY + 18, { align: "center" });
  });
  y += 44;

  // ── STATS ──
  const stats = [
    { label: "Prix actuel", val: `${currentPrice.toLocaleString("fr-FR")} €` },
    { label: `Moyenne ${months} mois`, val: `${avg.toLocaleString("fr-FR")} €` },
    { label: "Min observé", val: `${minPrice.toLocaleString("fr-FR")} €` },
    { label: "Max observé", val: `${maxPrice.toLocaleString("fr-FR")} €` },
    { label: "Variation récente", val: `${trendPct > 0 ? "+" : ""}${trendPct}%` },
  ];
  const sW = (PR - PL - 8) / 5;
  stats.forEach((s, i) => {
    const sx = PL + i * (sW + 2);
    doc.setFillColor(247, 249, 252); doc.setDrawColor(220, 228, 240); doc.setLineWidth(0.3);
    doc.roundedRect(sx, y, sW, 14, 1.5, 1.5, "FD");
    doc.setTextColor(15, 35, 64); doc.setFontSize(9); doc.setFont("helvetica", "bold");
    doc.text(s.val, sx + sW / 2, y + 6, { align: "center" });
    doc.setTextColor(112, 144, 176); doc.setFontSize(6); doc.setFont("helvetica", "normal");
    doc.text(s.label.toUpperCase(), sx + sW / 2, y + 11, { align: "center" });
  });
  y += 20;

  // ── GRAPHIQUE ──
  doc.setDrawColor(220, 228, 240); doc.setLineWidth(0.3);
  doc.line(PL, y, PR, y);
  doc.setTextColor(15, 35, 64); doc.setFontSize(8); doc.setFont("helvetica", "bold");
  doc.text(`ÉVOLUTION DES PRIX — ${months} DERNIERS MOIS`, PL, y + 5);
  y += 8;
  const prices = monthlyPrices.map(m => m.price);
  const pMin = Math.min(...prices), pMax = Math.max(...prices);
  const cW = PR - PL, cH = 28, cx = PL, cy = y;
  doc.setFillColor(240, 244, 250);
  doc.roundedRect(cx, cy, cW, cH, 2, 2, "F");
  doc.setDrawColor(37, 99, 168); doc.setLineWidth(0.8);
  for (let i = 1; i < prices.length; i++) {
    const x1 = cx + ((i - 1) / (prices.length - 1)) * cW;
    const y1 = cy + cH - ((prices[i - 1] - pMin) / (pMax - pMin || 1)) * (cH - 6) - 3;
    const x2 = cx + (i / (prices.length - 1)) * cW;
    const y2 = cy + cH - ((prices[i] - pMin) / (pMax - pMin || 1)) * (cH - 6) - 3;
    doc.line(x1, y1, x2, y2);
  }
  doc.setTextColor(128, 144, 160); doc.setFontSize(6);
  [0, Math.floor(prices.length / 2), prices.length - 1].forEach(i => {
    const lx = cx + (i / (prices.length - 1)) * cW;
    doc.text(monthlyPrices[i].label, lx, cy + cH + 4, { align: "center" });
  });
  y += cH + 8;

  // ── ANALYSE IA ──
  if (aiText) {
    doc.setDrawColor(220, 228, 240); doc.setLineWidth(0.3);
    doc.line(PL, y, PR, y);
    doc.setTextColor(15, 35, 64); doc.setFontSize(8); doc.setFont("helvetica", "bold");
    doc.text("ANALYSE & RECOMMANDATION DE L'AGENT IA", PL, y + 5);
    y += 8;
    doc.setFillColor(240, 244, 250);
    const aiLines = doc.splitTextToSize(aiText.replace(/\n+/g, " "), PR - PL - 8);
    const aiH = aiLines.length * 4 + 8;
    doc.roundedRect(PL, y, PR - PL, aiH, 2, 2, "F");
    doc.setTextColor(42, 58, 74); doc.setFontSize(7); doc.setFont("helvetica", "normal");
    doc.text(aiLines, PL + 4, y + 6);
    y += aiH + 6;
  }

  // ── TRANSACTIONS ──
  doc.setDrawColor(220, 228, 240); doc.setLineWidth(0.3);
  doc.line(PL, y, PR, y);
  doc.setTextColor(15, 35, 64); doc.setFontSize(8); doc.setFont("helvetica", "bold");
  doc.text(`TRANSACTIONS SUR LA PÉRIODE (${txSample.length} / ${transactions.length})`, PL, y + 5);
  y += 8;
  doc.setFillColor(15, 35, 64);
  doc.rect(PL, y, PR - PL, 6, "F");
  doc.setTextColor(160, 184, 216); doc.setFontSize(6.5); doc.setFont("helvetica", "bold");
  const cols = [PL + 2, PL + 24, PL + 50, PL + 82, PL + 120, PL + 158];
  const headers = ["DATE", "PRIX", "FORMAT", "SOURCE", "ACHETEUR", "QTÉ"];
  headers.forEach((h, i) => doc.text(h, cols[i], y + 4));
  y += 6;
  txSample.forEach((t, i) => {
    if (i % 2 === 0) { doc.setFillColor(247, 249, 252); doc.rect(PL, y, PR - PL, 5.5, "F"); }
    doc.setTextColor(42, 58, 74); doc.setFontSize(6.5); doc.setFont("helvetica", "normal");
    doc.text(t.dateStr, cols[0], y + 3.8);
    doc.setFont("helvetica", "bold"); doc.setTextColor(15, 35, 64);
    doc.text(`${t.price.toLocaleString("fr-FR")} €`, cols[1], y + 3.8);
    doc.setFont("helvetica", "normal"); doc.setTextColor(42, 58, 74);
    doc.text(t.format, cols[2], y + 3.8);
    doc.text(t.source, cols[3], y + 3.8);
    doc.text(t.buyer, cols[4], y + 3.8);
    doc.text(String(t.qty), cols[5], y + 3.8);
    y += 5.5;
    if (y > 270) { doc.addPage(); y = 14; }
  });

  // ── FOOTER ──
  const totalPages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFillColor(247, 249, 252); doc.rect(0, 284, W, 13, "F");
    doc.setDrawColor(220, 228, 240); doc.setLineWidth(0.3); doc.line(0, 284, W, 284);
    doc.setTextColor(128, 144, 160); doc.setFontSize(7); doc.setFont("helvetica", "normal");
    doc.text("Vinum Intelligence · Rapport confidentiel · Usage interne uniquement", PL, 290);
    doc.text(`${wine} ${vintage} · ${today} · Page ${p}/${totalPages}`, PR, 290, { align: "right" });
  }

  doc.save(`Rapport_Vinum_${wine.replace(/\s+/g, "_")}_${vintage}.pdf`);
}

// ─── MAIN APP ───────────────────────────────────────────────────────
export default function App() {
  const [wineName, setWineName] = useState("");
  const [vintage, setVintage] = useState("");
  const [months, setMonths] = useState(12);
  const [step, setStep] = useState(0);
  const [result, setResult] = useState(null);
  const [aiText, setAiText] = useState("");
  const [error, setError] = useState("");
  const [activeTx, setActiveTx] = useState(null);

  async function handleAnalyze() {
    setError("");
    if (!wineName.trim()) { setError("Veuillez saisir le nom du vin."); return; }
    const yr = parseInt(vintage);
    if (!vintage || isNaN(yr) || yr < 1900 || yr > new Date().getFullYear()) {
      setError("Veuillez saisir un millésime valide."); return;
    }
    setStep(1);
    try {
      const data = await fetchWineData(wineName, yr, months);
      setResult({ data, wine: wineName, vintage: yr });
    } catch (e) {
      setError("Erreur lors de la récupération des données : " + e.message);
      setStep(0);
    }
  }

  const C = {
    bg: "#f4f7fb",
    card: "#ffffff",
    navy: "#0f2340",
    blue: "#2563a8",
    border: "#dce4f0",
    text: "#1a2a3a",
    muted: "#7090b0",
  };

  const inputStyle = {
    width: "100%", padding: "11px 14px",
    border: `1px solid ${C.border}`, borderRadius: 8,
    fontSize: 14, fontFamily: "Georgia, serif",
    color: C.text, background: "#fff", outline: "none",
    boxSizing: "border-box"
  };

  const labelStyle = {
    display: "block", fontSize: 11,
    fontWeight: 600, letterSpacing: "0.1em",
    textTransform: "uppercase", color: C.muted,
    marginBottom: 6, fontFamily: "sans-serif"
  };

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "Georgia, serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Source+Sans+3:wght@300;400;600&display=swap" rel="stylesheet" />

      {/* HEADER */}
      <div style={{ background: C.navy, padding: "18px 32px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, color: "#fff", fontWeight: 700, letterSpacing: "0.04em" }}>
            🍷 Vinum Intelligence
          </div>
          <div style={{ fontSize: 11, color: "#7090b0", letterSpacing: "0.12em", marginTop: 2, fontFamily: "sans-serif" }}>
            AGENT DE PRICING · NÉGOCE DE VINS FINS
          </div>
        </div>
        {step > 0 && (
          <button onClick={() => { setStep(0); setResult(null); setAiText(""); }} style={{
            background: "transparent", border: `1px solid #3a5070`, color: "#a0b8d8",
            borderRadius: 7, padding: "8px 16px", cursor: "pointer", fontSize: 12,
            fontFamily: "sans-serif"
          }}>
            ← Nouvelle recherche
          </button>
        )}
      </div>
      <div style={{ height: 3, background: "linear-gradient(90deg, #2563a8, #7090b0)" }} />

      {/* FORM */}
      {step === 0 && (
        <div style={{ maxWidth: 560, margin: "48px auto", padding: "0 20px" }}>
          <div style={{ background: C.card, borderRadius: 14, border: `1px solid ${C.border}`, padding: "36px 40px", boxShadow: "0 4px 24px rgba(15,35,64,0.08)" }}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, color: C.navy, marginBottom: 6, fontWeight: 700 }}>
              Analyse de marché
            </h2>
            <p style={{ fontSize: 13, color: C.muted, marginBottom: 28, fontFamily: "sans-serif", lineHeight: 1.5 }}>
              Renseignez le vin et son millésime pour obtenir une analyse complète des prix et une recommandation de vente.
            </p>

            <div style={{ marginBottom: 20 }}>
              <label style={labelStyle}>Nom du vin</label>
              <input style={inputStyle} placeholder="ex: Pétrus, Château Margaux, Romanée-Conti…"
                value={wineName} onChange={e => setWineName(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleAnalyze()} />
              <p style={{ fontSize: 11, color: C.muted, marginTop: 5, fontFamily: "sans-serif" }}>
                Accepte toutes les graphies : "Petrus", "Château Pétrus", "Ch. Petrus" → même résultat
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
              <div>
                <label style={labelStyle}>Millésime</label>
                <input style={inputStyle} type="number" placeholder="2015" min="1900" max="2024"
                  value={vintage} onChange={e => setVintage(e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Fenêtre d'analyse</label>
                <select style={{ ...inputStyle, cursor: "pointer" }} value={months} onChange={e => setMonths(Number(e.target.value))}>
                  <option value={3}>3 derniers mois</option>
                  <option value={6}>6 derniers mois</option>
                  <option value={12}>12 derniers mois</option>
                  <option value={24}>24 derniers mois</option>
                  <option value={36}>36 derniers mois</option>
                </select>
              </div>
            </div>

            {error && <p style={{ color: "#dc2626", fontSize: 12, marginBottom: 12, fontFamily: "sans-serif" }}>⚠ {error}</p>}

            <button onClick={handleAnalyze} style={{
              width: "100%", background: C.navy, color: "#fff",
              border: "none", borderRadius: 9, padding: "14px",
              fontFamily: "'Playfair Display', serif", fontSize: 16,
              cursor: "pointer", letterSpacing: "0.04em", fontWeight: 600,
              transition: "background 0.2s"
            }}>
              Analyser le marché →
            </button>
          </div>
        </div>
      )}

      {/* LOADING */}
      {step >= 1 && !result && (
        <div style={{ maxWidth: 820, margin: "60px auto", textAlign: "center", padding: "0 20px" }}>
          <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, color: C.navy, marginBottom: 12 }}>
            Analyse du marché en cours…
          </div>
          <div style={{ fontSize: 13, color: C.muted, fontFamily: "sans-serif" }}>
            {API_CONFIG.USE_REAL_DATA ? "Interrogation de Wine-Searcher et Liv-ex…" : "Génération des données de simulation…"}
          </div>
        </div>
      )}

      {/* RESULTS */}
      {step >= 1 && result && (() => {
        const { data, wine, vintage: yr } = result;
        const trendColor = data.overallTrend === "hausse" ? "#16a34a" : data.overallTrend === "baisse" ? "#dc2626" : "#b45309";
        const trendLabel = data.overallTrend === "hausse" ? "▲ Tendance haussière" : data.overallTrend === "baisse" ? "▼ Tendance baissière" : "● Stable";

        return (
          <div style={{ maxWidth: 820, margin: "32px auto", padding: "0 20px 60px" }}>

            {/* WINE HEADER */}
            <div style={{ background: C.card, borderRadius: 12, border: `1px solid ${C.border}`, padding: "22px 28px", marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
              <div>
                <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, color: C.navy, fontWeight: 700, margin: 0 }}>
                  {wine} · {yr}
                </h1>
                <div style={{ fontSize: 12, color: C.muted, marginTop: 4, fontFamily: "sans-serif" }}>
                  {data.region} · {data.color} · {data.transactions.length} transactions · {months} mois analysés
                  {!API_CONFIG.USE_REAL_DATA && <span style={{ marginLeft: 8, background: "#fef3c7", color: "#b45309", borderRadius: 4, padding: "1px 7px", fontSize: 10, fontWeight: 700 }}>MODE DÉMO</span>}
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ background: `${trendColor}18`, color: trendColor, borderRadius: 20, padding: "5px 14px", fontSize: 12, fontWeight: 700, fontFamily: "sans-serif" }}>
                  {trendLabel}
                </span>
                <button onClick={async (e) => { e.currentTarget.textContent = "⟳ Génération…"; e.currentTarget.disabled = true; await generatePDF(wine, yr, months, data, aiText); e.currentTarget.textContent = "↓ Télécharger le rapport PDF"; e.currentTarget.disabled = false; }} style={{
                  background: C.blue, color: "#fff", border: "none", borderRadius: 8,
                  padding: "9px 18px", cursor: "pointer", fontSize: 12,
                  fontFamily: "sans-serif", fontWeight: 600, display: "flex", alignItems: "center", gap: 6
                }}>
                  ↓ Télécharger le rapport PDF
                </button>
              </div>
            </div>

            {/* PRICE RECOMMENDATION */}
            <div style={{ background: C.card, borderRadius: 12, border: `1px solid ${C.border}`, padding: "22px 28px", marginBottom: 16 }}>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 14, fontWeight: 700, color: C.navy, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 16 }}>
                Fourchette de prix conseillée
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
                {[
                  { label: "Prix bas", val: data.sellLow, sub: "Vente rapide", c: "#dc2626", bg: "#fff5f5", bc: "#fca5a5" },
                  { label: "⭐ Prix conseillé", val: data.sellMid, sub: "Recommandation agent", c: C.blue, bg: "#eff6ff", bc: C.blue },
                  { label: "Prix haut", val: data.sellHigh, sub: "Marché favorable", c: "#16a34a", bg: "#f0fdf4", bc: "#86efac" },
                ].map((p, i) => (
                  <div key={i} style={{ border: `1.5px solid ${p.bc}`, borderRadius: 10, background: p.bg, padding: "14px 16px", textAlign: "center" }}>
                    <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: p.c, fontFamily: "sans-serif" }}>{p.label}</div>
                    <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 28, fontWeight: 700, color: p.c, margin: "6px 0" }}>
                      {p.val.toLocaleString("fr-FR")} €
                    </div>
                    <div style={{ fontSize: 10, color: p.c, fontFamily: "sans-serif" }}>{p.sub}</div>
                  </div>
                ))}
              </div>

              {/* Gauge bar */}
              <div style={{ position: "relative", height: 12, borderRadius: 6, background: "linear-gradient(90deg, #fee2e2 0%, #fef9c3 50%, #dcfce7 100%)", margin: "0 0 4px" }}>
                {[
                  { val: data.sellLow, color: "#dc2626" },
                  { val: data.sellMid, color: C.blue, size: 18 },
                  { val: data.sellHigh, color: "#16a34a" },
                ].map((m, i) => {
                  const pct = Math.max(2, Math.min(98, ((m.val - data.minPrice) / (data.maxPrice - data.minPrice)) * 100));
                  const sz = m.size || 14;
                  return (
                    <div key={i} style={{
                      position: "absolute", left: `${pct}%`, top: "50%",
                      transform: "translate(-50%, -50%)",
                      width: sz, height: sz, borderRadius: "50%",
                      background: m.color, border: "2px solid #fff",
                      boxShadow: "0 1px 4px rgba(0,0,0,0.2)"
                    }} />
                  );
                })}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: C.muted, fontFamily: "sans-serif", padding: "0 2px" }}>
                <span>Min : {data.minPrice.toLocaleString("fr-FR")} €</span>
                <span>Max : {data.maxPrice.toLocaleString("fr-FR")} €</span>
              </div>
            </div>

            {/* STATS */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10, marginBottom: 16 }}>
              {[
                { label: "Prix actuel", val: `${data.currentPrice.toLocaleString("fr-FR")} €` },
                { label: `Moyenne ${months} mois`, val: `${data.avg.toLocaleString("fr-FR")} €` },
                { label: "Min observé", val: `${data.minPrice.toLocaleString("fr-FR")} €` },
                { label: "Max observé", val: `${data.maxPrice.toLocaleString("fr-FR")} €` },
                { label: "Variation récente", val: `${data.trendPct > 0 ? "+" : ""}${data.trendPct}%`, color: trendColor },
              ].map((s, i) => (
                <div key={i} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 16px" }}>
                  <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, color: s.color || C.navy }}>
                    {s.val}
                  </div>
                  <div style={{ fontSize: 10, color: C.muted, marginTop: 3, textTransform: "uppercase", letterSpacing: "0.07em", fontFamily: "sans-serif" }}>
                    {s.label}
                  </div>
                </div>
              ))}
            </div>

            {/* CHART */}
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "22px 28px", marginBottom: 16 }}>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 13, fontWeight: 700, color: C.navy, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 14, borderBottom: `1.5px solid ${C.border}`, paddingBottom: 8 }}>
                Évolution des prix — {months} derniers mois
                <span style={{ fontFamily: "sans-serif", fontSize: 10, fontWeight: 400, color: C.muted, marginLeft: 10 }}>
                  · Survolez pour voir le prix exact
                </span>
              </div>
              <InteractiveChart data={data} months={months} />
            </div>

            {/* AI */}
            <div style={{ marginBottom: 16 }}>
              <AIBlock wine={wine} vintage={yr} data={data} months={months} onReady={t => setAiText(t)} />
            </div>

            {/* TRANSACTIONS */}
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "22px 28px" }}>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 13, fontWeight: 700, color: C.navy, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 14, borderBottom: `1.5px solid ${C.border}`, paddingBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span>Transactions sur la période ({data.transactions.length})</span>
                <span style={{ fontFamily: "sans-serif", fontSize: 10, fontWeight: 400, color: C.muted }}>
                  Cliquez sur une ligne pour les détails
                </span>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: "#f0f4fa" }}>
                      {["Date", "Prix", "Format", "Source", "Acheteur", "Qté"].map(h => (
                        <th key={h} style={{ padding: "8px 12px", textAlign: "left", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em", color: C.muted, fontFamily: "sans-serif", fontWeight: 600, borderBottom: `1px solid ${C.border}` }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.transactions.map((t, i) => (
                      <tr key={i}
                        onClick={() => setActiveTx(activeTx === i ? null : i)}
                        style={{
                          borderBottom: `1px solid ${C.border}`,
                          background: activeTx === i ? "#eff6ff" : i % 2 === 0 ? "#fff" : "#f9fafb",
                          cursor: "pointer", transition: "background 0.15s"
                        }}>
                        <td style={{ padding: "8px 12px", fontFamily: "sans-serif" }}>{t.dateStr}</td>
                        <td style={{ padding: "8px 12px", fontWeight: 700, color: C.navy, fontFamily: "'Playfair Display', serif" }}>
                          {t.price.toLocaleString("fr-FR")} €
                        </td>
                        <td style={{ padding: "8px 12px", fontFamily: "sans-serif", color: C.muted }}>{t.format}</td>
                        <td style={{ padding: "8px 12px", fontFamily: "sans-serif" }}>
                          <span style={{ background: "#e8f0fe", color: C.blue, borderRadius: 4, padding: "2px 7px", fontSize: 10, fontWeight: 600 }}>
                            {t.source}
                          </span>
                        </td>
                        <td style={{ padding: "8px 12px", fontFamily: "sans-serif", color: C.muted }}>{t.buyer}</td>
                        <td style={{ padding: "8px 12px", textAlign: "center", fontFamily: "sans-serif", fontWeight: 600 }}>{t.qty}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        );
      })()}
    </div>
  );
}
