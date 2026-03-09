import { useState, useEffect, useCallback } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { RefreshCw, TrendingUp, TrendingDown, BarChart2, Activity, Zap } from "lucide-react";

/* ─── Mock Data Engine ───────────────────────────────────────────────── */
function generateData() {
  const r = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const total = 1783;
  const high52  = r(40, 115);
  const low52   = r(22, 88);
  const above200 = r(680, 1080);
  const below200 = total - above200;
  const advance  = r(820, 1100);
  const decline  = r(500, total - advance - 50);
  const unchanged = total - advance - decline;

  const historyLabels = ["Oct","Nov","Dec","Jan","Feb","Mar"];
  const breadthHistory = historyLabels.map((m, i) => ({
    month: m,
    above200: r(45, 72),
    high52pct: r(2, 9),
  }));

  return {
    date: new Date().toLocaleDateString("en-IN", { weekday:"long", day:"2-digit", month:"short", year:"numeric" }),
    time: new Date().toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit" }),
    total, high52, low52, above200, below200,
    nearHigh: r(80, 190), nearLow: r(55, 150),
    advance, decline, unchanged,
    breadthHistory,
    nifty: { val: (22000 + r(-600, 700)).toFixed(2), chg: ((r(-250,300)/100)).toFixed(2) },
    sensex: { val: (72000 + r(-1800, 2000)).toFixed(2), chg: ((r(-700,800)/100)).toFixed(2) },
    topGainers: [
      { sym:"IRFC",      name:"Indian Railway Finance",  price: r(180,230), chg: +(r(25,85)/10) },
      { sym:"SUZLON",    name:"Suzlon Energy",           price: r(55,75),   chg: +(r(20,72)/10) },
      { sym:"NHPC",      name:"NHPC Ltd",                price: r(75,95),   chg: +(r(15,55)/10) },
      { sym:"RVNL",      name:"Rail Vikas Nigam",        price: r(190,240), chg: +(r(18,60)/10) },
      { sym:"TATAPOWER", name:"Tata Power Co",           price: r(350,410), chg: +(r(12,45)/10) },
    ].sort((a,b) => b.chg - a.chg),
    topLosers: [
      { sym:"PAYTM",     name:"One97 Comms",             price: r(340,420), chg: -(r(20,80)/10) },
      { sym:"ZOMATO",    name:"Zomato Ltd",              price: r(195,240), chg: -(r(15,65)/10) },
      { sym:"NYKAA",     name:"FSN E-Commerce",          price: r(150,185), chg: -(r(18,55)/10) },
      { sym:"DELHIVERY", name:"Delhivery Ltd",           price: r(320,380), chg: -(r(12,48)/10) },
      { sym:"CARTRADE",  name:"CarTrade Tech",           price: r(820,960), chg: -(r(10,40)/10) },
    ].sort((a,b) => a.chg - b.chg),
    new52High: [
      { sym:"TITAN",      name:"Titan Company",          price: r(3200,3500) },
      { sym:"BAJFINANCE", name:"Bajaj Finance",          price: r(7800,8200) },
      { sym:"MOTHERSON",  name:"Samvardhana Motherson",  price: r(145,175)   },
      { sym:"ADANIENT",   name:"Adani Enterprises",      price: r(2400,2700) },
      { sym:"CGPOWER",    name:"CG Power & Industrial",  price: r(700,820)   },
    ],
    new52Low: [
      { sym:"IDEA",       name:"Vodafone Idea",          price: r(7,11)      },
      { sym:"YESBANK",    name:"Yes Bank",               price: r(16,22)     },
      { sym:"GMRAIRPORT", name:"GMR Airports Infra",     price: r(68,85)     },
      { sym:"RBLBANK",    name:"RBL Bank",               price: r(145,175)   },
      { sym:"INDIAMART",  name:"IndiaMART InterMESH",    price: r(1800,2100) },
    ],
  };
}

/* ─── Tiny components ────────────────────────────────────────────────── */
const Tag = ({ color, children }) => (
  <span style={{
    background: color+"1a", border:`1px solid ${color}44`,
    color, borderRadius:99, padding:"2px 9px",
    fontSize:10, fontWeight:700, letterSpacing:1,
  }}>{children}</span>
);

const StockRow = ({ sym, name, price, chg, badge, badgeColor, isLast }) => (
  <div style={{
    display:"flex", alignItems:"center", justifyContent:"space-between",
    padding:"11px 16px",
    borderBottom: isLast ? "none" : "1px solid #0d1520",
  }}>
    <div>
      <div style={{ fontSize:13, fontWeight:700, color:"#d0dae8", letterSpacing:0.3 }}>{sym}</div>
      <div style={{ fontSize:10, color:"#384858", marginTop:2 }}>{name}</div>
    </div>
    <div style={{ textAlign:"right" }}>
      <div style={{ fontSize:13, fontWeight:600, color:"#b0bac8" }}>₹{Number(price).toLocaleString("en-IN")}</div>
      {chg !== undefined && (
        <div style={{ fontSize:12, fontWeight:700, color: chg>=0?"#00d4aa":"#ff6b6b", marginTop:2 }}>
          {chg>=0?"▲":"▼"} {Math.abs(chg).toFixed(1)}%
        </div>
      )}
      {badge && <div style={{ fontSize:10, color:badgeColor, marginTop:2 }}>{badge}</div>}
    </div>
  </div>
);

const Card = ({ children, style }) => (
  <div style={{ background:"#0c1018", border:"1px solid #151e2a", borderRadius:14, overflow:"hidden", ...style }}>
    {children}
  </div>
);

const SectionHead = ({ label, color }) => (
  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8, paddingLeft:2 }}>
    <div style={{ width:3, height:15, background:color, borderRadius:2 }}/>
    <span style={{ fontSize:10, letterSpacing:2.5, color, textTransform:"uppercase", fontWeight:700 }}>{label}</span>
  </div>
);

/* ─── Main App ───────────────────────────────────────────────────────── */
export default function App() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("overview");
  const [spinning, setSpinning] = useState(false);
  const [aiText, setAiText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isIOS, setIsIOS] = useState(false);
  const [showInstallTip, setShowInstallTip] = useState(false);

  // Detect iOS
  useEffect(() => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    setIsIOS(ios);
    const standalone = window.navigator.standalone;
    if (ios && !standalone) setShowInstallTip(true);
  }, []);

  // Android install prompt
  useEffect(() => {
    window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); setInstallPrompt(e); });
  }, []);

  const refresh = useCallback(async () => {
    setSpinning(true);
    await new Promise(r => setTimeout(r, 700));
    setData(generateData());
    setSpinning(false);
  }, []);

  useEffect(() => { setData(generateData()); }, []);

  const genAI = useCallback(async () => {
    if (!data) return;
    setAiLoading(true); setAiText("");
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body: JSON.stringify({
          model:"claude-sonnet-4-20250514",
          max_tokens:1000,
          messages:[{ role:"user", content:
            `You are a senior NSE market analyst. Today's breadth data:
- Total NSE stocks: ${data.total}
- 52-week Highs: ${data.high52} | 52-week Lows: ${data.low52}
- Above 200-day MA: ${data.above200} (${Math.round(data.above200/data.total*100)}%) | Below: ${data.below200}
- Advances: ${data.advance} | Declines: ${data.decline}
- Nifty 50: ${data.nifty.val} (${data.nifty.chg}%)
Write 3-4 sentences of crisp market breadth analysis for a retail investor in India. State the market sentiment clearly, mention one risk and one opportunity. End with a single actionable tip. No bullets, flowing prose only.`
          }]
        })
      });
      const j = await res.json();
      setAiText(j.content?.[0]?.text || "Unable to generate insight.");
    } catch { setAiText("AI analysis unavailable right now."); }
    setAiLoading(false);
  }, [data]);

  if (!data) return (
    <div style={{ background:"#080b10", height:"100vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:14, fontFamily:"monospace" }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <div style={{ width:44,height:44,border:"3px solid #0d3a2a",borderTop:"3px solid #00d4aa",borderRadius:"50%",animation:"spin 1s linear infinite" }}/>
      <div style={{ color:"#2a4a3a", fontSize:10, letterSpacing:3 }}>LOADING NSE DATA…</div>
    </div>
  );

  const { total, high52, low52, above200, below200, nearHigh, nearLow, advance, decline, unchanged,
    nifty, sensex, topGainers, topLosers, new52High, new52Low, breadthHistory } = data;
  const breadthPct = (advance/(advance+decline)*100).toFixed(1);
  const mood = breadthPct > 60 ? {label:"BULLISH",color:"#00d4aa"} : breadthPct < 40 ? {label:"BEARISH",color:"#ff6b6b"} : {label:"NEUTRAL",color:"#ffa940"};
  const above200Pct = Math.round(above200/total*100);

  const TABS = [
    { id:"overview", icon:<Activity size={18}/>, label:"Overview" },
    { id:"52w",      icon:<TrendingUp size={18}/>, label:"52 Week" },
    { id:"200ma",    icon:<BarChart2 size={18}/>, label:"200 MA" },
    { id:"movers",   icon:<TrendingDown size={18}/>, label:"Movers" },
  ];

  return (
    <div style={{
      background:"#080b10", minHeight:"100vh", maxWidth:430, margin:"0 auto",
      fontFamily:"'JetBrains Mono','Courier New',monospace", color:"#d0dae8",
      paddingBottom:72, paddingTop: "env(safe-area-inset-top)",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700;800&display=swap');
        *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;}
        ::-webkit-scrollbar{display:none;}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}
        body{overscroll-behavior:none;background:#080b10;}
      `}</style>

      {/* ── iOS Install Banner ── */}
      {showInstallTip && (
        <div style={{
          background:"#0d3a2a", borderBottom:"1px solid #00d4aa33",
          padding:"10px 16px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:10,
        }}>
          <div style={{ fontSize:11, color:"#00d4aa", lineHeight:1.6 }}>
            📲 <strong>Add to Home Screen:</strong> tap <strong>Share ↑</strong> → <em>Add to Home Screen</em>
          </div>
          <button onClick={() => setShowInstallTip(false)} style={{ background:"none", border:"none", color:"#00d4aa", fontSize:18, cursor:"pointer" }}>×</button>
        </div>
      )}

      {/* ── Android Install Banner ── */}
      {installPrompt && (
        <div style={{
          background:"#0d3a2a", borderBottom:"1px solid #00d4aa33",
          padding:"10px 16px", display:"flex", alignItems:"center", justifyContent:"space-between",
        }}>
          <span style={{ fontSize:11, color:"#00d4aa" }}>📲 Install NSE Pulse as an app</span>
          <button onClick={() => { installPrompt.prompt(); setInstallPrompt(null); }} style={{
            background:"#00d4aa", border:"none", borderRadius:8, color:"#080b10",
            padding:"5px 12px", fontSize:11, fontWeight:700, cursor:"pointer", fontFamily:"inherit",
          }}>Install</button>
        </div>
      )}

      {/* ── Top Bar ── */}
      <div style={{
        background:"#0a0d13", borderBottom:"1px solid #131c28",
        padding:"14px 16px 10px", position:"sticky", top:0, zIndex:10,
      }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
          <div>
            <div style={{ fontSize:9, letterSpacing:3, color:"#243040", marginBottom:2 }}>NSE MARKET PULSE</div>
            <div style={{ fontSize:18, fontWeight:800, color:"#e8f0fc", letterSpacing:-0.5 }}>Daily Breadth Report</div>
          </div>
          <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:5 }}>
            <Tag color={mood.color}>{mood.label}</Tag>
            <div style={{ fontSize:9, color:"#243040" }}>{data.date}</div>
          </div>
        </div>

        {/* Index row */}
        <div style={{ display:"flex", gap:8, marginTop:10 }}>
          {[{name:"NIFTY 50",val:nifty.val,chg:nifty.chg},{name:"SENSEX",val:sensex.val,chg:sensex.chg}].map(idx=>(
            <div key={idx.name} style={{ flex:1,background:"#0d1520",border:"1px solid #151e2a",borderRadius:10,padding:"8px 10px" }}>
              <div style={{ fontSize:9,color:"#2a3a4a",letterSpacing:1 }}>{idx.name}</div>
              <div style={{ fontSize:14,fontWeight:700,color:"#c0cad8",marginTop:2 }}>{Number(idx.val).toLocaleString("en-IN")}</div>
              <div style={{ fontSize:11,fontWeight:700,color:idx.chg>=0?"#00d4aa":"#ff6b6b",marginTop:2 }}>
                {idx.chg>=0?"▲":"▼"} {Math.abs(idx.chg)}%
              </div>
            </div>
          ))}
          <div style={{ background:"#0d1520",border:"1px solid #151e2a",borderRadius:10,padding:"8px 10px",minWidth:74 }}>
            <div style={{ fontSize:9,color:"#2a3a4a",letterSpacing:1 }}>BREADTH</div>
            <div style={{ fontSize:14,fontWeight:700,color:mood.color,marginTop:2 }}>{breadthPct}%</div>
            <div style={{ fontSize:9,color:"#2a3a4a",marginTop:2 }}>A/D ratio</div>
          </div>
          <button onClick={refresh} style={{ background:"#0d1520",border:"1px solid #151e2a",borderRadius:10,padding:"8px 12px",cursor:"pointer",color:"#2a3a4a" }}>
            <RefreshCw size={14} style={{ animation:spinning?"spin 0.8s linear infinite":"none", color: spinning?"#00d4aa":"#2a3a4a" }} />
          </button>
        </div>

        {/* Tabs */}
        <div style={{ display:"flex",gap:6,marginTop:12,overflowX:"auto" }}>
          {TABS.map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)} style={{
              background:tab===t.id?"#00d4aa18":"transparent",
              border:`1px solid ${tab===t.id?"#00d4aa44":"#151e2a"}`,
              color:tab===t.id?"#00d4aa":"#2a3a4a",
              borderRadius:99,padding:"5px 13px",fontSize:10,letterSpacing:1.5,
              textTransform:"uppercase",cursor:"pointer",whiteSpace:"nowrap",
              fontFamily:"inherit",fontWeight:700,transition:"all 0.18s",
            }}>{t.label}</button>
          ))}
        </div>
      </div>

      {/* ══ CONTENT ══ */}
      <div style={{ padding:"16px 14px 0", animation:"fadeUp 0.3s ease" }}>

        {/* ── OVERVIEW ── */}
        {tab==="overview" && (<>
          {/* 4 stat cards */}
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14 }}>
            {[
              { label:"52W High",    value:high52,   sub:"at yearly peak",     color:"#00d4aa", icon:<TrendingUp size={14}/> },
              { label:"52W Low",     value:low52,    sub:"at yearly low",      color:"#ff6b6b", icon:<TrendingDown size={14}/> },
              { label:"Above 200 MA",value:above200, sub:"long-term bullish",  color:"#3d9eff", icon:<BarChart2 size={14}/> },
              { label:"Below 200 MA",value:below200, sub:"long-term bearish",  color:"#ff9940", icon:<Activity size={14}/> },
            ].map(s=>(
              <div key={s.label} onClick={()=>setTab(s.label.includes("52")?"52w":"200ma")} style={{
                background:"#0c1018",border:`1px solid #151e2a`,borderRadius:14,padding:"14px 14px 10px",cursor:"pointer",
                transition:"border-color 0.2s",
              }}>
                <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6 }}>
                  <span style={{ fontSize:9,letterSpacing:2,color:"#2a3a4a",textTransform:"uppercase" }}>{s.label}</span>
                  <span style={{ color:s.color,opacity:0.7 }}>{s.icon}</span>
                </div>
                <div style={{ fontSize:30,fontWeight:800,color:s.color,letterSpacing:-1,lineHeight:1 }}>{s.value.toLocaleString()}</div>
                <div style={{ fontSize:9,color:"#2a3a4a",marginTop:4 }}>{s.sub}</div>
                <div style={{ marginTop:8,height:3,background:"#0d1520",borderRadius:2,overflow:"hidden" }}>
                  <div style={{ width:`${Math.round(s.value/total*100)}%`,height:"100%",background:s.color,borderRadius:2,transition:"width 1s ease" }}/>
                </div>
                <div style={{ fontSize:9,color:s.color,marginTop:3,textAlign:"right" }}>{Math.round(s.value/total*100)}% of NSE</div>
              </div>
            ))}
          </div>

          {/* A/D bar */}
          <Card style={{ marginBottom:14 }}>
            <div style={{ padding:"14px 16px" }}>
              <div style={{ fontSize:9,letterSpacing:2.5,color:"#2a3a4a",textTransform:"uppercase",marginBottom:10 }}>Advance / Decline</div>
              <div style={{ display:"flex",justifyContent:"space-between",marginBottom:8 }}>
                <span style={{ fontSize:12,color:"#00d4aa",fontWeight:700 }}>▲ {advance.toLocaleString()} Adv</span>
                <span style={{ fontSize:11,color:"#3a4a5a" }}>— {unchanged} —</span>
                <span style={{ fontSize:12,color:"#ff6b6b",fontWeight:700 }}>{decline.toLocaleString()} Dec ▼</span>
              </div>
              <div style={{ height:12,background:"#0d1520",borderRadius:8,overflow:"hidden",display:"flex" }}>
                <div style={{ width:`${breadthPct}%`,background:"linear-gradient(90deg,#00d4aa,#00a07a)",transition:"width 1.2s ease" }}/>
                <div style={{ flex:1,background:"linear-gradient(90deg,#cc4444,#ff6b6b)" }}/>
              </div>
              <div style={{ display:"flex",justifyContent:"space-between",marginTop:6 }}>
                <span style={{ fontSize:9,color:"#00d4aa" }}>{breadthPct}% bullish</span>
                <span style={{ fontSize:9,color:"#2a3a4a" }}>of {total.toLocaleString()} stocks</span>
              </div>
            </div>
          </Card>

          {/* Near extremes */}
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14 }}>
            {[{label:"Near 52W High",value:nearHigh,sub:"within 5%",color:"#00d4aa"},{label:"Near 52W Low",value:nearLow,sub:"within 5%",color:"#ff9940"}].map(s=>(
              <Card key={s.label}>
                <div style={{ padding:"12px 14px" }}>
                  <div style={{ fontSize:9,letterSpacing:2,color:"#2a3a4a",textTransform:"uppercase",marginBottom:6 }}>{s.label}</div>
                  <div style={{ fontSize:28,fontWeight:800,color:s.color }}>{s.value}</div>
                  <div style={{ fontSize:9,color:"#2a3a4a",marginTop:2 }}>{s.sub}</div>
                </div>
              </Card>
            ))}
          </div>

          {/* AI Insight */}
          <Card style={{ marginBottom:14 }}>
            <div style={{ padding:"16px" }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10 }}>
                <div style={{ display:"flex",alignItems:"center",gap:7 }}>
                  <div style={{ width:7,height:7,background:"#00d4aa",borderRadius:"50%",animation:aiLoading?"pulse 1s infinite":"none" }}/>
                  <span style={{ fontSize:10,letterSpacing:2,color:"#00d4aa",textTransform:"uppercase",fontWeight:700 }}>AI Insight</span>
                </div>
                <button onClick={genAI} disabled={aiLoading} style={{
                  background:"#00d4aa1a",border:"1px solid #00d4aa44",color:"#00d4aa",
                  borderRadius:8,padding:"4px 11px",fontSize:9,letterSpacing:1,
                  cursor:"pointer",fontFamily:"inherit",fontWeight:700,
                }}>
                  <Zap size={10} style={{ marginRight:4, verticalAlign:"middle" }}/>{aiLoading?"Analysing…":"Generate ✦"}
                </button>
              </div>
              {aiText
                ? <p style={{ fontSize:12,color:"#7a8a9a",lineHeight:1.85,margin:0 }}>{aiText}</p>
                : <p style={{ fontSize:11,color:"#1a2a3a",lineHeight:1.8,margin:0,fontStyle:"italic" }}>Tap Generate for AI-powered market breadth analysis based on today's data.</p>
              }
            </div>
          </Card>
        </>)}

        {/* ── 52W ── */}
        {tab==="52w" && (<>
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14 }}>
            {[{label:"52W Highs",value:high52,color:"#00d4aa"},{label:"52W Lows",value:low52,color:"#ff6b6b"}].map(s=>(
              <Card key={s.label}>
                <div style={{ padding:"14px" }}>
                  <div style={{ fontSize:9,letterSpacing:2,color:"#2a3a4a",textTransform:"uppercase",marginBottom:4 }}>{s.label}</div>
                  <div style={{ fontSize:34,fontWeight:800,color:s.color,letterSpacing:-1 }}>{s.value}</div>
                  <div style={{ fontSize:9,color:"#2a3a4a",marginTop:2 }}>{Math.round(s.value/total*100)}% of NSE</div>
                </div>
              </Card>
            ))}
          </div>
          <SectionHead label="New 52-Week Highs" color="#00d4aa"/>
          <Card style={{ marginBottom:14 }}>
            {new52High.map((s,i)=><StockRow key={s.sym} {...s} badge="NEW 52W HIGH ▲" badgeColor="#00d4aa" isLast={i===new52High.length-1}/>)}
          </Card>
          <SectionHead label="New 52-Week Lows" color="#ff6b6b"/>
          <Card>
            {new52Low.map((s,i)=><StockRow key={s.sym} {...s} badge="NEW 52W LOW ▼" badgeColor="#ff6b6b" isLast={i===new52Low.length-1}/>)}
          </Card>
        </>)}

        {/* ── 200MA ── */}
        {tab==="200ma" && (<>
          <Card style={{ marginBottom:14 }}>
            <div style={{ padding:"16px" }}>
              <div style={{ fontSize:9,letterSpacing:2.5,color:"#2a3a4a",textTransform:"uppercase",marginBottom:12 }}>200-Day MA Distribution</div>
              <div style={{ display:"flex",justifyContent:"space-between",marginBottom:8 }}>
                <span style={{ fontSize:13,color:"#3d9eff",fontWeight:700 }}>▲ {above200.toLocaleString()} Above</span>
                <span style={{ fontSize:13,color:"#ff9940",fontWeight:700 }}>{below200.toLocaleString()} Below ▼</span>
              </div>
              <div style={{ height:16,background:"#0d1520",borderRadius:10,overflow:"hidden",display:"flex" }}>
                <div style={{ width:`${above200Pct}%`,background:"linear-gradient(90deg,#3d9eff,#2266bb)",transition:"width 1.2s ease" }}/>
                <div style={{ flex:1,background:"linear-gradient(90deg,#ff9940,#cc6620)" }}/>
              </div>
              <div style={{ display:"flex",justifyContent:"space-between",marginTop:7 }}>
                <span style={{ fontSize:10,color:"#3d9eff",fontWeight:700 }}>{above200Pct}% bullish</span>
                <span style={{ fontSize:10,color:"#ff9940",fontWeight:700 }}>{100-above200Pct}% bearish</span>
              </div>
            </div>
          </Card>

          {/* Trend chart */}
          <Card style={{ marginBottom:14 }}>
            <div style={{ padding:"14px 14px 8px" }}>
              <div style={{ fontSize:9,letterSpacing:2.5,color:"#2a3a4a",textTransform:"uppercase",marginBottom:12 }}>Above 200 MA Trend (6M)</div>
              <ResponsiveContainer width="100%" height={140}>
                <AreaChart data={breadthHistory} margin={{top:5,right:5,bottom:0,left:-20}}>
                  <defs>
                    <linearGradient id="g200" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3d9eff" stopOpacity={0.25}/>
                      <stop offset="100%" stopColor="#3d9eff" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#0d1520" strokeDasharray="4 4" vertical={false}/>
                  <XAxis dataKey="month" tick={{fill:"#2a3a4a",fontSize:9}} axisLine={false} tickLine={false}/>
                  <YAxis tick={{fill:"#2a3a4a",fontSize:9}} axisLine={false} tickLine={false} tickFormatter={v=>`${v}%`}/>
                  <Tooltip contentStyle={{background:"#0f1318",border:"1px solid #151e2a",borderRadius:8,fontFamily:"monospace",fontSize:11}} labelStyle={{color:"#3a5a7a"}} itemStyle={{color:"#3d9eff"}} formatter={v=>[`${v}%`,"Above 200MA"]}/>
                  <Area type="monotone" dataKey="above200" stroke="#3d9eff" strokeWidth={2} fill="url(#g200)" dot={false}/>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <div style={{ padding:"14px 16px" }}>
              <div style={{ fontSize:9,letterSpacing:2,color:"#2a3a4a",textTransform:"uppercase",marginBottom:8 }}>Market Interpretation</div>
              <p style={{ fontSize:12,color:"#6a7a8a",lineHeight:1.85,margin:0 }}>
                {above200Pct>60
                  ? `📈 Strong broad-based bull market. ${above200Pct}% of NSE stocks above their 200-day MA signals a healthy long-term uptrend. Momentum favours staying invested.`
                  : above200Pct>45
                  ? `⚖️ Mixed signals. ${above200Pct}% above 200 MA indicates the market is at an inflection point. Stock selection matters more than index plays.`
                  : `📉 Bear market conditions. Only ${above200Pct}% of stocks are above their 200-day MA. Capital preservation and defensive stocks are advisable.`}
              </p>
            </div>
          </Card>
        </>)}

        {/* ── MOVERS ── */}
        {tab==="movers" && (<>
          <SectionHead label="Top Gainers" color="#00d4aa"/>
          <Card style={{ marginBottom:14 }}>
            {topGainers.map((s,i)=><StockRow key={s.sym} {...s} isLast={i===topGainers.length-1}/>)}
          </Card>
          <SectionHead label="Top Losers" color="#ff6b6b"/>
          <Card>
            {topLosers.map((s,i)=><StockRow key={s.sym} {...s} isLast={i===topLosers.length-1}/>)}
          </Card>
        </>)}

      </div>

      {/* ── Bottom Nav ── */}
      <div style={{
        position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",
        width:"100%",maxWidth:430,background:"#090c12",
        borderTop:"1px solid #131c28",display:"flex",
        paddingBottom:"env(safe-area-inset-bottom)",
        zIndex:20,
      }}>
        {TABS.map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id)} style={{
            flex:1,background:"none",border:"none",
            color:tab===t.id?"#00d4aa":"#243040",
            display:"flex",flexDirection:"column",alignItems:"center",gap:3,
            padding:"10px 0 8px",cursor:"pointer",fontFamily:"inherit",
            transition:"color 0.18s",
          }}>
            {t.icon}
            <span style={{ fontSize:9,letterSpacing:1 }}>{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
