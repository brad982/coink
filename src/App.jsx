import { useState, useEffect, useRef } from "react";
import api from "./api.js";

// ─────────────────────────────────────────────
//  DESIGN TOKENS
// ─────────────────────────────────────────────
const C = {
  pink: "#e8b4b8", pinkD: "#c9878d", pinkL: "#f5dde0", pinkPale: "#fdf0f1",
  cream: "#fdf8f6", white: "#ffffff", ink: "#1e1614", warm: "#5c3d3a",
  muted: "#b89c9a", sage: "#8dbb85", sageD: "#5a9952", gold: "#d4a853",
  sky: "#7fb8cc", cardB: "#ede0e1", bg: "#fdf8f6", parentBg: "#f5f0ef",
  slate: "#7a6a68", red: "#e07070",
};
const FONT_URL = "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=DM+Sans:wght@300;400;500;600;700;800&display=swap";

// ─────────────────────────────────────────────
//  DATE HELPER
// ─────────────────────────────────────────────
function fmtDate(iso) {
  if (!iso) return "";
  const d   = new Date(iso);
  const now = new Date();
  const diffMs   = now - d;
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7)   return d.toLocaleDateString("en-GB", { weekday: "short" });
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

// ─────────────────────────────────────────────
//  GLOBAL STYLES
// ─────────────────────────────────────────────
function useStyles() {
  useEffect(() => {
    const el = document.createElement("style");
    el.textContent = `
      @import url('${FONT_URL}');
      *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
      body{background:#e8d5d7;font-family:'DM Sans',sans-serif;}
      input,button,select{font-family:inherit;}
      input:focus{outline:none;}
      input::placeholder{color:#c9a8ab;}
      button:active{opacity:0.82;}
      ::-webkit-scrollbar{width:0;}
      @keyframes slideUp{from{transform:translateY(100%);opacity:0;}to{transform:translateY(0);opacity:1;}}
      @keyframes popIn{from{transform:translate(-50%,-50%) scale(0.75);opacity:0;}to{transform:translate(-50%,-50%) scale(1);opacity:1;}}
      @keyframes fadeIn{from{opacity:0;}to{opacity:1;}}
      @keyframes bounce{0%,100%{transform:translateY(0);}40%{transform:translateY(-8px);}70%{transform:translateY(-3px);}}
    `;
    document.head.appendChild(el);
    return () => document.head.removeChild(el);
  }, []);
}

// ─────────────────────────────────────────────
//  SHARED UI ATOMS
// ─────────────────────────────────────────────
function Logo({ size = 18, color = C.pink }) {
  return (
    <span style={{ fontFamily: "'Playfair Display',serif", fontSize: size, fontWeight: 700, letterSpacing: "0.22em", color, textTransform: "uppercase" }}>
      {" "}COINK
    </span>
  );
}
function Card({ children, style = {}, onClick }) {
  return (
    <div onClick={onClick} style={{ background: C.white, borderRadius: 22, border: `1px solid ${C.cardB}`, boxShadow: "0 2px 16px rgba(180,120,124,0.07)", ...style }}>
      {children}
    </div>
  );
}
function Pill({ children, color = C.pink, bg, style = {} }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: bg || `${color}22`, color, fontSize: 10, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", padding: "3px 10px", borderRadius: 99, ...style }}>
      {children}
    </span>
  );
}
function Bar({ value, max, color = C.sage, h = 8 }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div style={{ background: C.pinkPale, borderRadius: 99, height: h, overflow: "hidden" }}>
      <div style={{ width: `${pct}%`, height: "100%", background: `linear-gradient(90deg,${color}88,${color})`, borderRadius: 99, transition: "width 0.8s cubic-bezier(0.34,1.56,0.64,1)" }} />
    </div>
  );
}
function Switch({ on, onChange, color = C.sage }) {
  return (
    <div onClick={onChange} style={{ width: 46, height: 26, borderRadius: 99, background: on ? color : "#d8cece", position: "relative", cursor: "pointer", transition: "background 0.25s", flexShrink: 0 }}>
      <div style={{ position: "absolute", top: 3, left: on ? 23 : 3, width: 20, height: 20, borderRadius: "50%", background: C.white, transition: "left 0.25s cubic-bezier(0.34,1.56,0.64,1)", boxShadow: "0 1px 5px rgba(0,0,0,0.18)" }} />
    </div>
  );
}
function SettingRow({ label, sub, on, onChange, color = C.sage, last = false }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 0", borderBottom: last ? "none" : `1px solid ${C.pinkPale}` }}>
      <div style={{ flex: 1, paddingRight: 16 }}>
        <div style={{ color: C.ink, fontSize: 14, fontWeight: 600 }}>{label}</div>
        {sub && <div style={{ color: C.muted, fontSize: 11, marginTop: 2, lineHeight: 1.4 }}>{sub}</div>}
      </div>
      <Switch on={on} onChange={onChange} color={color} />
    </div>
  );
}
function Modal({ show, onClose, title, children }) {
  if (!show) return null;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(30,22,20,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 500, backdropFilter: "blur(3px)", padding: "0 20px" }} onClick={onClose}>
      <div style={{ background: C.white, borderRadius: 24, padding: "28px 24px 28px", width: "100%", maxWidth: 390, animation: "popIn 0.3s cubic-bezier(0.34,1.56,0.64,1)" }} onClick={(e) => e.stopPropagation()}>
        {title && <div style={{ color: C.ink, fontWeight: 700, fontSize: 18, marginBottom: 18 }}>{title}</div>}
        {children}
      </div>
    </div>
  );
}
function Input({ placeholder, value, onChange, type = "text", label }) {
  return (
    <div style={{ marginBottom: 12 }}>
      {label && <div style={{ color: C.warm, fontSize: 12, fontWeight: 600, marginBottom: 6, letterSpacing: "0.03em" }}>{label}</div>}
      <input type={type} placeholder={placeholder} value={value} onChange={onChange} style={{ width: "100%", background: C.pinkPale, border: `1.5px solid ${C.cardB}`, borderRadius: 14, padding: "13px 16px", color: C.ink, fontSize: 14, boxSizing: "border-box" }} />
    </div>
  );
}
function Btn({ children, onClick, variant = "primary", disabled = false, style = {} }) {
  const bg = variant === "primary" ? `linear-gradient(135deg,${C.pink},${C.pinkD})` : variant === "ghost" ? "transparent" : C.pinkPale;
  const color = variant === "primary" ? C.white : C.pinkD;
  const border = variant === "outline" ? `1px solid ${C.cardB}` : variant === "ghost" ? `1px dashed ${C.pink}` : "none";
  return (
    <button onClick={onClick} disabled={disabled} style={{ width: "100%", padding: "14px", background: disabled ? "#ddd" : bg, color: disabled ? "#aaa" : color, fontWeight: 700, fontSize: 15, border, borderRadius: 16, cursor: disabled ? "default" : "pointer", boxShadow: variant === "primary" && !disabled ? `0 6px 20px ${C.pink}44` : "none", transition: "opacity 0.15s", ...style }}>
      {children}
    </button>
  );
}
function EmptyState({ icon, title, sub, action, onAction }) {
  return (
    <div style={{ textAlign: "center", padding: "48px 24px" }}>
      <div style={{ fontSize: 52, marginBottom: 14, animation: "bounce 2s ease infinite" }}>{icon}</div>
      <div style={{ color: C.ink, fontWeight: 700, fontSize: 17, marginBottom: 8 }}>{title}</div>
      <div style={{ color: C.muted, fontSize: 14, lineHeight: 1.6, marginBottom: action ? 24 : 0 }}>{sub}</div>
      {action && (
        <button onClick={onAction} style={{ background: `linear-gradient(135deg,${C.pink},${C.pinkD})`, color: C.white, border: "none", borderRadius: 99, padding: "10px 24px", fontWeight: 700, fontSize: 14, cursor: "pointer", boxShadow: `0 4px 14px ${C.pink}44` }}>
          {action}
        </button>
      )}
    </div>
  );
}
function Toast({ msg, color = C.sage }) {
  if (!msg) return null;
  return (
    <div style={{ position: "fixed", top: "38%", left: "50%", transform: "translate(-50%,-50%)", background: C.white, border: `2px solid ${color}`, borderRadius: 24, padding: "26px 40px", textAlign: "center", zIndex: 600, boxShadow: "0 20px 60px rgba(0,0,0,0.15)", animation: "popIn 0.3s cubic-bezier(0.34,1.56,0.64,1)" }}>
      <div style={{ fontSize: 46 }}>🎉</div>
      <div style={{ color, fontWeight: 900, fontSize: 24, marginTop: 6 }}>{msg}</div>
    </div>
  );
}

// ─────────────────────────────────────────────
//  SPLASH
// ─────────────────────────────────────────────
function SplashScreen({ onDone }) {
  const [step, setStep] = useState(0);
  const slides = [
    { icon: "🐷", title: "Meet your Coink", sub: "A smart piggy bank that syncs with your phone. Tap it with your card and watch your savings grow!" },
    { icon: "✅", title: "Earn by doing",   sub: "Complete chores set by your parents and earn real money straight to your Coink balance." },
    { icon: "🎯", title: "Save with purpose", sub: "Set goals for the things you love. Watch the progress bar fill up as you get closer to your dream." },
  ];
  const s = slides[step];
  const last = step === slides.length - 1;
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", background: `linear-gradient(160deg,${C.pinkL},${C.cream} 60%)`, padding: "0 32px 48px", animation: "fadeIn 0.4s ease" }}>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <div style={{ marginBottom: 8, opacity: 0.5 }}><Logo size={14} color={C.pinkD} /></div>
        <div style={{ fontSize: 90, marginBottom: 28, animation: "bounce 1.8s ease infinite" }}>{s.icon}</div>
        <div style={{ fontFamily: "'Playfair Display',serif", color: C.ink, fontSize: 26, fontWeight: 700, marginBottom: 14, lineHeight: 1.2 }}>{s.title}</div>
        <div style={{ color: C.warm, fontSize: 15, lineHeight: 1.7, maxWidth: 280 }}>{s.sub}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 28 }}>
        {slides.map((_, i) => (
          <div key={i} style={{ width: i === step ? 22 : 7, height: 7, borderRadius: 99, background: i === step ? C.pinkD : C.cardB, transition: "all 0.3s ease" }} />
        ))}
      </div>
      <Btn onClick={() => last ? onDone() : setStep(s => s + 1)}>{last ? "Get Started" : "Next"}</Btn>
      {!last && <button onClick={onDone} style={{ background: "none", border: "none", color: C.muted, fontSize: 13, cursor: "pointer", marginTop: 14, textAlign: "center" }}>Skip</button>}
    </div>
  );
}

// ─────────────────────────────────────────────
//  LOGIN
// ─────────────────────────────────────────────
function LoginScreen({ onLogin, onSplash }) {
  const [email,   setEmail]   = useState("");
  const [pass,    setPass]    = useState("");
  const [error,   setError]   = useState("");
  const [show,    setShow]    = useState(false);
  const [loading, setLoading] = useState(false);

  async function attempt(e, p) {
    if (loading) return;
    setLoading(true); setError("");
    try {
      const { user } = await api.login(e || "", p || "");
      onLogin(user);
    } catch (err) {
      setError(err.message || "Incorrect email or password.");
    } finally {
      setLoading(false);
    }
  }

  async function demoLogin(email, password) {
    if (loading) return;
    setLoading(true);
    try {
      const { user } = await api.login(email, password);
      onLogin(user);
    } catch {
      setLoading(false);
    }
  }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflowY: "auto", animation: "fadeIn 0.4s ease" }}>
      <div style={{ background: `linear-gradient(160deg,${C.pinkL},${C.cream})`, padding: "calc(env(safe-area-inset-top, 0px) + 44px) 32px 36px", textAlign: "center", flexShrink: 0 }}>
        <div style={{ fontSize: 66, marginBottom: 12, animation: "bounce 2s ease infinite" }}>🐷</div>
        <Logo size={28} color={C.pinkD} />
        <div style={{ color: C.warm, fontSize: 13, marginTop: 10, lineHeight: 1.7 }}>Teaching kids the value of money,<br />one oink at a time.</div>
        <button onClick={onSplash} style={{ background: "none", border: `1px solid ${C.cardB}`, borderRadius: 99, padding: "6px 16px", color: C.muted, fontSize: 11, cursor: "pointer", marginTop: 14 }}>See how it works →</button>
      </div>
      <div style={{ padding: "32px 28px 40px", display: "flex", flexDirection: "column" }}>
        <Input label="Email" placeholder="your@email.com" value={email} onChange={e => { setEmail(e.target.value); setError(""); }} />
        <div style={{ marginBottom: error ? 8 : 18 }}>
          <div style={{ color: C.warm, fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Password</div>
          <div style={{ position: "relative" }}>
            <input type={show ? "text" : "password"} value={pass} onChange={e => { setPass(e.target.value); setError(""); }} onKeyDown={e => e.key === "Enter" && attempt(email, pass)} placeholder="password"
              style={{ width: "100%", background: C.pinkPale, border: `1.5px solid ${error ? C.pinkD : C.cardB}`, borderRadius: 14, padding: "13px 48px 13px 16px", color: C.ink, fontSize: 14 }} />
            <span onClick={() => setShow(s => !s)} style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", cursor: "pointer", opacity: 0.45, fontSize: 15, userSelect: "none" }}>{show ? "🙈" : "👁"}</span>
          </div>
        </div>
        {error && <div style={{ color: C.pinkD, fontSize: 12, marginBottom: 12, textAlign: "center" }}>{error}</div>}
        <Btn onClick={() => attempt(email, pass)} disabled={loading} style={{ marginBottom: 16 }}>{loading ? "Signing in…" : "Sign In"}</Btn>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
          <div style={{ flex: 1, height: 1, background: C.cardB }} />
          <div style={{ color: C.muted, fontSize: 11, letterSpacing: "0.06em", textTransform: "uppercase" }}>Demo accounts</div>
          <div style={{ flex: 1, height: 1, background: C.cardB }} />
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {[["👩","Parent","parent@coink.com","parent123"],["🧒","Child","alex@coink.com","alex123"]].map(([icon, label, demoEmail, demoPwd]) => (
            <button key={label} onClick={() => demoLogin(demoEmail, demoPwd)} disabled={loading}
              style={{ flex: 1, padding: "12px 8px", background: C.pinkPale, border: `1px solid ${C.cardB}`, borderRadius: 14, color: C.warm, fontSize: 13, fontWeight: 600, cursor: loading ? "default" : "pointer", lineHeight: 1.3, opacity: loading ? 0.6 : 1 }}>
              <div style={{ fontSize: 20, marginBottom: 4 }}>{icon}</div>{label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
//  CHILD — HOME
// ─────────────────────────────────────────────
function ChildHome({ balance, chores, goals, txs, user }) {
  const doneCnt = chores.filter(c => c.done).length;
  const totalPossible = chores.reduce((s, c) => s + c.reward, 0);
  const earned = chores.filter(c => c.done).reduce((s, c) => s + c.reward, 0);
  const rate = totalPossible > 0 ? Math.round((earned / totalPossible) * 100) : 0;
  const nearGoal = goals.find(g => g.saved < g.target && (g.target - g.saved) / g.target < 0.25);

  return (
    <div style={{ padding: "0 20px 32px", display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 10 }}>
        <div>
          <div style={{ color: C.muted, fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase" }}>Good morning</div>
          <div style={{ color: C.ink, fontSize: 22, fontWeight: 700, marginTop: 1 }}>Hey, {user?.name || "there"}! 👋</div>
        </div>
        <div style={{ width: 44, height: 44, borderRadius: "50%", background: `linear-gradient(135deg,${C.pink},${C.pinkD})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 21, boxShadow: `0 4px 14px ${C.pink}66` }}>🧒</div>
      </div>
      {/* Balance hero */}
      <div style={{ background: `linear-gradient(150deg,${C.pink},${C.pinkD})`, borderRadius: 26, padding: "26px 24px 22px", position: "relative", overflow: "hidden", boxShadow: `0 14px 36px ${C.pink}55` }}>
        <div style={{ position: "absolute", top: -40, right: -40, width: 140, height: 140, borderRadius: "50%", background: "rgba(255,255,255,0.1)" }} />
        <div style={{ position: "absolute", bottom: -30, left: -20, width: 90, height: 90, borderRadius: "50%", background: "rgba(255,255,255,0.06)" }} />
        <div style={{ position: "relative" }}>
          <div style={{ color: "rgba(255,255,255,0.65)", fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>Total Balance</div>
          <div style={{ color: C.white, fontSize: 48, fontWeight: 800, letterSpacing: -2, lineHeight: 1 }}>£{balance.toFixed(2)}</div>
          <div style={{ color: "rgba(255,255,255,0.55)", fontSize: 12, marginTop: 6 }}>Synced with your Coink 🐷</div>
          <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
            {[["This week","+£7.00","rgba(255,255,255,0.95)"],["Saving",`${rate}%`,"#fde68a"],["Chores",`${doneCnt}/${chores.length}`,"rgba(255,255,255,0.95)"]].map(([l,v,col]) => (
              <div key={l} style={{ flex: 1, background: "rgba(255,255,255,0.15)", backdropFilter: "blur(8px)", borderRadius: 14, padding: "10px" }}>
                <div style={{ color: "rgba(255,255,255,0.55)", fontSize: 9, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 3 }}>{l}</div>
                <div style={{ color: col, fontWeight: 800, fontSize: 13 }}>{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* Streak */}
      <Card style={{ padding: "13px 18px", display: "flex", alignItems: "center", gap: 14, background: `linear-gradient(135deg,#fff8e7,${C.cream})` }}>
        <div style={{ fontSize: 30 }}>🔥</div>
        <div style={{ flex: 1 }}>
          <div style={{ color: C.ink, fontWeight: 700, fontSize: 14 }}>7-Day Saving Streak!</div>
          <div style={{ color: C.muted, fontSize: 12, marginTop: 1 }}>3 more days to unlock a bonus reward 🎁</div>
        </div>
        <div style={{ color: C.gold, fontWeight: 900, fontSize: 22 }}>7</div>
      </Card>
      {/* Near-goal nudge */}
      {nearGoal && (
        <Card style={{ padding: "13px 18px", display: "flex", alignItems: "center", gap: 12, borderColor: `${C.sage}44`, background: `${C.sage}0a` }}>
          <div style={{ fontSize: 26 }}>{nearGoal.icon}</div>
          <div style={{ flex: 1 }}>
            <div style={{ color: C.ink, fontWeight: 700, fontSize: 13 }}>{nearGoal.name} is almost there!</div>
            <div style={{ color: C.muted, fontSize: 12, marginTop: 1 }}>£{(nearGoal.target - nearGoal.saved).toFixed(2)} to go ✨</div>
          </div>
          <Pill color={C.sageD}>Soon!</Pill>
        </Card>
      )}
      {/* Recent txs */}
      <div>
        <div style={{ color: C.ink, fontWeight: 700, fontSize: 14, marginBottom: 10 }}>Recent Activity</div>
        <Card>
          {txs.slice(0, 4).map((tx, i) => (
            <div key={tx.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 18px", borderBottom: i < 3 ? `1px solid ${C.cardB}` : "none" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 38, height: 38, borderRadius: 12, background: C.pinkPale, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17 }}>{tx.icon}</div>
                <div>
                  <div style={{ color: C.ink, fontSize: 13, fontWeight: 600 }}>{tx.label}</div>
                  <div style={{ color: C.muted, fontSize: 11, marginTop: 1 }}>{tx.date}</div>
                </div>
              </div>
              <div style={{ color: tx.amount > 0 ? C.sageD : C.pinkD, fontWeight: 800, fontSize: 13 }}>{tx.amount > 0 ? "+" : ""}£{Math.abs(tx.amount).toFixed(2)}</div>
            </div>
          ))}
        </Card>
      </div>
      {/* Tip */}
      <Card style={{ padding: "15px 18px", background: `linear-gradient(135deg,${C.pinkPale},${C.cream})` }}>
        <Pill color={C.pinkD} style={{ marginBottom: 8 }}>💡 Money Tip</Pill>
        <div style={{ color: C.warm, fontSize: 13, lineHeight: 1.65, marginTop: 6 }}>
          Save just <strong style={{ color: C.pinkD }}>£1 a day</strong> and you will have <strong style={{ color: C.pinkD }}>£365</strong> by year end. Small amounts grow into big dreams! 🌱
        </div>
      </Card>
    </div>
  );
}

// ─────────────────────────────────────────────
//  CHILD — GOALS
// ─────────────────────────────────────────────
function ChildGoals({ goals, setGoals }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [tgt,  setTgt]  = useState("");
  const EMOJIS = ["⭐","🎸","🏀","🎨","📚","🌈","🎪","🚀"];

  async function addGoal() {
    if (!name || !tgt) return;
    try {
      const icon = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
      const newGoal = await api.createGoal({ name, target: +tgt, icon });
      setGoals(p => [...p, newGoal]);
      setName(""); setTgt(""); setOpen(false);
    } catch (err) {
      console.error("Create goal error:", err);
    }
  }

  return (
    <div style={{ padding: "0 20px 32px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 10, marginBottom: 16 }}>
        <div>
          <div style={{ color: C.ink, fontSize: 20, fontWeight: 700 }}>Savings Goals 🎯</div>
          <div style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>What are you saving for?</div>
        </div>
        <button onClick={() => setOpen(true)} style={{ background: `linear-gradient(135deg,${C.pink},${C.pinkD})`, color: C.white, border: "none", borderRadius: 99, padding: "8px 18px", fontWeight: 700, fontSize: 13, cursor: "pointer", boxShadow: `0 4px 12px ${C.pink}44` }}>+ Add</button>
      </div>
      {goals.length === 0 && (
        <EmptyState icon="🎯" title="No goals yet" sub="Set a savings goal and watch your money grow towards something you really want!" action="Add your first goal" onAction={() => setOpen(true)} />
      )}
      {goals.map(g => {
        const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
        const done = pct >= 100;
        return (
          <Card key={g.id} style={{ padding: 18, marginBottom: 12, borderColor: done ? `${C.sage}66` : C.cardB }}>
            {done && <Pill color={C.sageD} style={{ marginBottom: 10 }}>✅ Complete!</Pill>}
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
              <div style={{ width: 46, height: 46, borderRadius: 15, background: done ? `${C.sage}22` : C.pinkPale, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>{g.icon}</div>
              <div style={{ flex: 1 }}>
                <div style={{ color: C.ink, fontWeight: 700, fontSize: 14 }}>{g.name}</div>
                <div style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>£{g.saved.toFixed(2)} of £{g.target.toFixed(2)}</div>
              </div>
              <div style={{ color: done ? C.sageD : C.pinkD, fontWeight: 900, fontSize: 20 }}>{pct}%</div>
            </div>
            <Bar value={g.saved} max={g.target} color={done ? C.sage : C.pink} h={10} />
            {!done && <div style={{ color: C.muted, fontSize: 11, marginTop: 8 }}>£{(g.target - g.saved).toFixed(2)} to go{g.target - g.saved <= 10 && <span style={{ color: C.gold }}> — almost there! ✨</span>}</div>}
          </Card>
        );
      })}
      <Modal show={open} onClose={() => setOpen(false)} title="New Goal ✨">
        <Input label="What are you saving for?" placeholder="e.g. New trainers" value={name} onChange={e => setName(e.target.value)} />
        <Input label="Target amount" type="number" placeholder="e.g. 50" value={tgt} onChange={e => setTgt(e.target.value)} />
        <Btn onClick={addGoal} style={{ marginTop: 6 }}>Create Goal 🚀</Btn>
      </Modal>
    </div>
  );
}

// ─────────────────────────────────────────────
//  CHILD — CHORES
// ─────────────────────────────────────────────
function ChildChores({ chores, setChores }) {
  const [toast, setToast] = useState(null);
  const earned = chores.filter(c => c.done).reduce((s, c) => s + c.reward, 0);
  const total  = chores.reduce((s, c) => s + c.reward, 0);

  async function toggle(id) {
    const chore = chores.find(c => c.id === id);
    if (chore.done || chore.pending) return;
    // Optimistic update
    setChores(prev => prev.map(c => c.id === id ? { ...c, pending: true } : c));
    setToast("Sent for approval! ⏳");
    setTimeout(() => setToast(null), 2000);
    try {
      const updated = await api.completeChore(id);
      setChores(prev => prev.map(c => c.id === id ? updated : c));
    } catch (err) {
      setChores(prev => prev.map(c => c.id === id ? chore : c));
      setToast(`Error: ${err.message}`);
      setTimeout(() => setToast(null), 3000);
    }
  }

  if (chores.length === 0)
    return (
      <div style={{ padding: "0 20px" }}>
        <div style={{ paddingTop: 10, marginBottom: 14 }}><div style={{ color: C.ink, fontSize: 20, fontWeight: 700 }}>Chore Rewards ✅</div></div>
        <EmptyState icon="✅" title="No chores yet" sub="Ask your parent to set up some chores so you can start earning!" />
      </div>
    );

  return (
    <div style={{ padding: "0 20px 32px" }}>
      <div style={{ paddingTop: 10, marginBottom: 14 }}>
        <div style={{ color: C.ink, fontSize: 20, fontWeight: 700 }}>Chore Rewards ✅</div>
        <div style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>Complete chores, earn money!</div>
      </div>
      <Card style={{ padding: "16px 20px", marginBottom: 14, background: `linear-gradient(135deg,${C.pinkPale},${C.cream})` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div>
            <div style={{ color: C.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em" }}>Earned today</div>
            <div style={{ color: C.pinkD, fontWeight: 900, fontSize: 28, marginTop: 2 }}>£{earned.toFixed(2)}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ color: C.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em" }}>Possible</div>
            <div style={{ color: C.ink, fontWeight: 800, fontSize: 22, marginTop: 2 }}>£{total.toFixed(2)}</div>
          </div>
        </div>
        <Bar value={earned} max={total} color={C.sage} />
      </Card>
      {chores.map(c => (
        <div key={c.id} onClick={() => toggle(c.id)} style={{ display: "flex", alignItems: "center", gap: 12, background: c.done ? `${C.sage}14` : c.pending ? "#fef9e7" : C.white, border: `1px solid ${c.done ? C.sage+"55" : c.pending ? C.gold+"66" : C.cardB}`, borderRadius: 20, padding: "13px 16px", marginBottom: 10, cursor: c.done || c.pending ? "default" : "pointer", transition: "all 0.2s" }}>
          <div style={{ width: 30, height: 30, borderRadius: "50%", background: c.done ? C.sage : c.pending ? C.gold : C.pinkPale, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, color: c.done || c.pending ? C.white : C.muted, fontWeight: 700, flexShrink: 0 }}>
            {c.done ? "✓" : c.pending ? "⏳" : ""}
          </div>
          <div style={{ fontSize: 22 }}>{c.icon}</div>
          <div style={{ flex: 1 }}>
            <div style={{ color: C.ink, fontWeight: 600, fontSize: 14, opacity: c.done || c.pending ? 0.6 : 1 }}>{c.name}</div>
            {c.pending && <div style={{ color: C.gold, fontSize: 11, marginTop: 1, fontWeight: 600 }}>Waiting for parent approval...</div>}
            {c.done && !c.pending && <div style={{ color: C.sageD, fontSize: 11, marginTop: 1 }}>Approved ✓</div>}
            {!c.done && !c.pending && c.streak > 0 && <div style={{ color: C.gold, fontSize: 11, marginTop: 1 }}>🔥 {c.streak} day streak</div>}
          </div>
          <div style={{ color: c.done ? C.sageD : c.pending ? C.gold : C.pink, fontWeight: 800, fontSize: 14 }}>
            {c.pending ? "Pending" : `+£${c.reward.toFixed(2)}`}
          </div>
        </div>
      ))}
      <Toast msg={toast} color={C.sage} />
    </div>
  );
}

// ─────────────────────────────────────────────
//  CHILD — PIGGY
// ─────────────────────────────────────────────
function ChildPiggy({ balance }) {
  const [bounce, setBounce] = useState(false);
  const [synced, setSynced] = useState(false);
  function tap() {
    setBounce(true); setSynced(true);
    setTimeout(() => setBounce(false), 600);
    setTimeout(() => setSynced(false), 3000);
  }
  return (
    <div style={{ padding: "0 20px 32px" }}>
      <div style={{ paddingTop: 10, marginBottom: 14 }}>
        <div style={{ color: C.ink, fontSize: 20, fontWeight: 700 }}>Your Coink 🐷</div>
        <div style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>Tap to sync your physical piggy bank</div>
      </div>
      <div style={{ background: `linear-gradient(150deg,${C.pink},${C.pinkD})`, borderRadius: 28, padding: "32px 24px", marginBottom: 14, textAlign: "center", position: "relative", overflow: "hidden", boxShadow: `0 16px 40px ${C.pink}55` }}>
        <div style={{ position: "absolute", top: -40, right: -40, width: 150, height: 150, borderRadius: "50%", background: "rgba(255,255,255,0.1)" }} />
        <div style={{ position: "relative" }}>
          <div onClick={tap} style={{ fontSize: 88, cursor: "pointer", display: "inline-block", transform: bounce ? "scale(0.86) rotate(-6deg)" : "scale(1)", transition: "transform 0.2s cubic-bezier(0.34,1.56,0.64,1)", userSelect: "none" }}>🐷</div>
          <div style={{ color: C.white, fontSize: 44, fontWeight: 900, marginTop: 6, letterSpacing: -2 }}>£{balance.toFixed(2)}</div>
          <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 12, marginTop: 4 }}>in your Coink</div>
          {synced && (
            <div style={{ marginTop: 14, display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.2)", borderRadius: 99, padding: "5px 16px" }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: C.white }} />
              <span style={{ color: C.white, fontSize: 12, fontWeight: 600 }}>Synced!</span>
            </div>
          )}
        </div>
      </div>
      <Card style={{ padding: 18, marginBottom: 14 }}>
        <div style={{ color: C.ink, fontWeight: 700, fontSize: 13, marginBottom: 14 }}>📡 How it works</div>
        {[["🐷","Sits on your desk at home"],["💳","Accepts contactless payments via NFC"],["📱","Balance syncs instantly with this app"],["🎉","Every tap earns bonus saving XP!"]].map(([icon, text]) => (
          <div key={text} style={{ display: "flex", gap: 12, marginBottom: 10, alignItems: "center" }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: C.pinkPale, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17, flexShrink: 0 }}>{icon}</div>
            <span style={{ color: C.warm, fontSize: 13 }}>{text}</span>
          </div>
        ))}
      </Card>
      <Btn onClick={tap}>Simulate Coink Tap 🐷</Btn>
    </div>
  );
}

// ─────────────────────────────────────────────
//  CHILD — MORE
// ─────────────────────────────────────────────
function ChildMore({ onLogout, user }) {
  const [pin,   setPin]   = useState(false);
  const [notif, setNotif] = useState(true);
  return (
    <div style={{ padding: "0 20px 32px" }}>
      <div style={{ paddingTop: 10, marginBottom: 18 }}><div style={{ color: C.ink, fontSize: 20, fontWeight: 700 }}>More</div></div>
      <Card style={{ padding: 20, marginBottom: 14, display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ width: 56, height: 56, borderRadius: "50%", background: `linear-gradient(135deg,${C.pink},${C.pinkD})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, boxShadow: `0 4px 14px ${C.pink}55` }}>🧒</div>
        <div>
          <div style={{ color: C.ink, fontWeight: 700, fontSize: 16 }}>{user?.name || "Child"}</div>
          <div style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{user?.age ? `Age ${user.age}` : "Coink Member"}</div>
          <Pill color={C.gold} style={{ marginTop: 5 }}>🏆 Level 5 Saver</Pill>
        </div>
      </Card>
      <Card style={{ padding: "4px 20px", marginBottom: 12 }}>
        <div style={{ color: C.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", paddingTop: 13, marginBottom: 2 }}>Settings</div>
        <SettingRow on={pin}   onChange={() => setPin(p => !p)}   label="PIN Protection" sub="Require PIN to open app" color={C.pink} />
        <SettingRow on={notif} onChange={() => setNotif(p => !p)} label="Notifications"  sub="Chore reminders and balance updates" color={C.sage} last />
      </Card>
      <Card style={{ padding: 18, marginBottom: 14 }}>
        <div style={{ color: C.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14 }}>Achievements</div>
        {[["🏆","Top Saver","Saved 80%+ for 4 weeks"],["🔥","Streak Master","7-day saving streak"],["✅","Chore Champion","50 chores done"]].map(([icon,name,desc]) => (
          <div key={name} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 13, background: C.pinkPale, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>{icon}</div>
            <div>
              <div style={{ color: C.ink, fontWeight: 700, fontSize: 13 }}>{name}</div>
              <div style={{ color: C.muted, fontSize: 11, marginTop: 1 }}>{desc}</div>
            </div>
          </div>
        ))}
      </Card>
      <Btn variant="outline" onClick={onLogout}>Sign Out</Btn>
    </div>
  );
}

// ─────────────────────────────────────────────
//  CHILD APP SHELL
// ─────────────────────────────────────────────
function ChildApp({ onLogout, sharedState }) {
  const { balance, setBalance, chores, setChores, goals, setGoals, txs, setTxs, user } = sharedState;
  const [screen, setScreen] = useState("home");
  const NAV = [
    { id: "home",      icon: "🏠", label: "Home"   },
    { id: "goals",     icon: "🎯", label: "Goals"  },
    { id: "chores",    icon: "✅", label: "Chores" },
    { id: "piggybank", icon: "🐷", label: "Coink"  },
    { id: "more",      icon: "⚡", label: "More"  },
  ];
  function renderScreen() {
    if (screen === "home")      return <ChildHome balance={balance} chores={chores} goals={goals} txs={txs} user={user} />;
    if (screen === "goals")     return <ChildGoals goals={goals} setGoals={setGoals} />;
    if (screen === "chores")    return <ChildChores chores={chores} setChores={setChores} setBalance={setBalance} setTxs={setTxs} />;
    if (screen === "piggybank") return <ChildPiggy balance={balance} />;
    if (screen === "more")      return <ChildMore onLogout={onLogout} user={user} />;
  }
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "calc(env(safe-area-inset-top, 0px) + 8px) 22px 6px", background: C.bg, flexShrink: 0, borderBottom: `1px solid ${C.cardB}` }}>
        <Logo size={15} color={C.pinkD} />
        <div style={{ color: C.ink, fontSize: 12, fontWeight: 600 }}>£{balance.toFixed(2)}</div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", background: C.bg }}>{renderScreen()}</div>
      <div style={{ display: "flex", background: C.white, borderTop: `1px solid ${C.cardB}`, padding: "8px 6px calc(env(safe-area-inset-bottom, 0px) + 8px)", flexShrink: 0 }}>
        {NAV.map(s => (
          <button key={s.id} onClick={() => setScreen(s.id)} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2, background: "none", border: "none", cursor: "pointer", padding: "4px 0" }}>
            <div style={{ fontSize: 19, filter: screen === s.id ? "none" : "grayscale(1) opacity(0.3)", transform: screen === s.id ? "scale(1.15)" : "scale(1)", transition: "all 0.2s ease" }}>{s.icon}</div>
            <div style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: screen === s.id ? C.pinkD : C.muted }}>{s.label}</div>
            <div style={{ width: 18, height: 3, borderRadius: 99, background: screen === s.id ? C.pinkD : "transparent", marginTop: 1 }} />
          </button>
        ))}
      </div>
    </>
  );
}

// ─────────────────────────────────────────────
//  PARENT — OVERVIEW
// ─────────────────────────────────────────────
function ParentOverview({ balance, chores, goals, onTopUp, child }) {
  const done   = chores.filter(c => c.done).length;
  const total  = chores.reduce((s, c) => s + c.reward, 0);
  const earned = chores.filter(c => c.done).reduce((s, c) => s + c.reward, 0);
  const rate   = total > 0 ? Math.round((earned / total) * 100) : 0;
  return (
    <div style={{ padding: "0 20px 32px", display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ paddingTop: 10 }}>
        <div style={{ color: C.slate, fontSize: 12 }}>Welcome back</div>
        <div style={{ color: C.ink, fontSize: 22, fontWeight: 700, marginTop: 2 }}>{child?.name ? `${child.name}'s Dashboard` : "Family Dashboard"} 👋</div>
      </div>
      <div style={{ background: `linear-gradient(150deg,${C.pink},${C.pinkD})`, borderRadius: 26, padding: "22px 22px 18px", position: "relative", overflow: "hidden", boxShadow: `0 12px 32px ${C.pink}44` }}>
        <div style={{ position: "absolute", top: -30, right: -30, width: 120, height: 120, borderRadius: "50%", background: "rgba(255,255,255,0.1)" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 14, position: "relative" }}>
          <div style={{ width: 52, height: 52, borderRadius: "50%", background: "rgba(255,255,255,0.22)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26 }}>🧒</div>
          <div>
            <div style={{ color: "rgba(255,255,255,0.7)", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em" }}>{child?.name || "Child"}'s Balance</div>
            <div style={{ color: C.white, fontSize: 36, fontWeight: 900, letterSpacing: -1 }}>£{balance.toFixed(2)}</div>
            <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 12, marginTop: 1 }}>{rate}% saving rate this week 🔥</div>
          </div>
        </div>
        <button onClick={onTopUp} style={{ marginTop: 14, width: "100%", padding: "11px", background: "rgba(255,255,255,0.22)", color: C.white, border: "1px solid rgba(255,255,255,0.3)", borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
          💝 Send Money to {child?.name || "Child"}
        </button>
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        {[[`${rate}%`,"Saving Rate","↑ great progress",C.sageD,"📈"],[`${goals.filter(g=>g.saved<g.target).length}`,"Active Goals",`${goals.filter(g=>g.saved>=g.target).length} complete`,C.gold,"🎯"]].map(([v,l,s,c,i]) => (
          <div key={l} style={{ flex: 1, background: C.white, borderRadius: 18, padding: "14px 16px", border: `1px solid ${C.cardB}` }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div style={{ color: C.slate, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.07em" }}>{l}</div>
              <span style={{ fontSize: 15 }}>{i}</span>
            </div>
            <div style={{ color: C.ink, fontSize: 26, fontWeight: 800, marginTop: 5 }}>{v}</div>
            <div style={{ color: c, fontSize: 11, fontWeight: 600, marginTop: 2 }}>{s}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        {[[`${done}/${chores.length}`,"Chores Done",`£${earned.toFixed(2)} earned`,C.pink,"✅"],["7 days","Streak","Personal best!",C.pinkD,"🔥"]].map(([v,l,s,c,i]) => (
          <div key={l} style={{ flex: 1, background: C.white, borderRadius: 18, padding: "14px 16px", border: `1px solid ${C.cardB}` }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div style={{ color: C.slate, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.07em" }}>{l}</div>
              <span style={{ fontSize: 15 }}>{i}</span>
            </div>
            <div style={{ color: C.ink, fontSize: 26, fontWeight: 800, marginTop: 5 }}>{v}</div>
            <div style={{ color: c, fontSize: 11, fontWeight: 600, marginTop: 2 }}>{s}</div>
          </div>
        ))}
      </div>
      <Card style={{ padding: "16px 18px" }}>
        <div style={{ color: C.slate, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>💡 Insight</div>
        <div style={{ color: C.ink, fontSize: 13, lineHeight: 1.7 }}>
          {child?.name || "Your child"} is saving <strong>{rate}% of all income</strong>.{" "}
          {goals.find(g => g.saved < g.target) && (<>The <strong style={{ color: C.pinkD }}>{goals.find(g => g.saved < g.target).name}</strong> goal will be reached in ~{Math.ceil((goals.find(g => g.saved < g.target).target - goals.find(g => g.saved < g.target).saved) / 1.75)} days at this rate.</>)}{" "}Keep it up!
        </div>
      </Card>
    </div>
  );
}

// ─────────────────────────────────────────────
//  PARENT — ACTIVITY
// ─────────────────────────────────────────────
function ParentActivity({ txs }) {
  const [filter, setFilter] = useState("all");
  const list = filter === "all" ? txs : txs.filter(t => t.type === filter);
  const TAG = { chore: [`${C.sage}22`, C.sageD], spending: [`${C.pink}22`, C.pinkD], deposit: [`${C.sky}22`, C.sky] };
  return (
    <div style={{ padding: "0 20px 32px" }}>
      <div style={{ paddingTop: 10, marginBottom: 14 }}>
        <div style={{ color: C.ink, fontSize: 20, fontWeight: 700 }}>All Activity 📋</div>
        <div style={{ color: C.slate, fontSize: 12, marginTop: 2 }}>Full transaction history</div>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        {["all","deposit","chore","spending"].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{ padding: "6px 14px", borderRadius: 99, border: `1px solid ${filter===f ? C.pink : C.cardB}`, background: filter===f ? C.pinkPale : C.white, color: filter===f ? C.pinkD : C.slate, fontWeight: 600, fontSize: 11, cursor: "pointer", textTransform: "capitalize" }}>{f}</button>
        ))}
      </div>
      {list.length === 0 ? (
        <EmptyState icon="📋" title="No transactions" sub="Transactions will appear here once Alex starts earning and spending." />
      ) : (
        <Card style={{ overflow: "hidden" }}>
          {list.map((tx, i) => {
            const [bg, fg] = TAG[tx.type] || ["#eee","#999"];
            return (
              <div key={tx.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 18px", borderBottom: i < list.length-1 ? `1px solid ${C.cardB}` : "none" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 11, background: C.pinkPale, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17 }}>{tx.icon}</div>
                  <div>
                    <div style={{ color: C.ink, fontSize: 13, fontWeight: 600 }}>{tx.label}</div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 2 }}>
                      <span style={{ color: C.muted, fontSize: 11 }}>{tx.date}</span>
                      <span style={{ background: bg, color: fg, fontSize: 10, fontWeight: 700, padding: "1px 8px", borderRadius: 99 }}>{tx.type}</span>
                    </div>
                  </div>
                </div>
                <div style={{ color: tx.amount > 0 ? C.sageD : C.pinkD, fontWeight: 800, fontSize: 13 }}>{tx.amount > 0 ? "+" : ""}£{Math.abs(tx.amount).toFixed(2)}</div>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
//  PARENT — MANAGE
// ─────────────────────────────────────────────
function ParentManage({ chores, setChores, goals, setGoals, setTxs, setBalance, child }) {
  const [tab,         setTab]         = useState("chores");
  const [addChore,    setAddChore]    = useState(false);
  const [addGoal,     setAddGoal]     = useState(false);
  const [choreName,   setChoreName]   = useState("");
  const [choreReward, setChoreReward] = useState("");
  const [goalName,    setGoalName]    = useState("");
  const [goalTgt,     setGoalTgt]     = useState("");
  const GOAL_EMOJIS = ["⭐","🎸","🏀","🎨","📚","🌈","🚀","🎪"];

  return (
    <div style={{ padding: "0 20px 32px" }}>
      <div style={{ paddingTop: 10, marginBottom: 14 }}>
        <div style={{ color: C.ink, fontSize: 20, fontWeight: 700 }}>Manage 🛠</div>
        <div style={{ color: C.slate, fontSize: 12, marginTop: 2 }}>Chores and goals for Alex</div>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {[["chores","✅ Chores"],["goals","🎯 Goals"]].map(([id,label]) => (
          <button key={id} onClick={() => setTab(id)} style={{ flex: 1, padding: "10px", borderRadius: 14, border: `1px solid ${tab===id ? C.pink : C.cardB}`, background: tab===id ? C.pinkPale : C.white, color: tab===id ? C.pinkD : C.slate, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>{label}</button>
        ))}
      </div>

      {tab === "chores" && (
        <>
          {chores.filter(c => c.pending).length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: C.gold }} />
                <div style={{ color: C.ink, fontWeight: 700, fontSize: 14 }}>Awaiting Your Approval</div>
                <Pill color={C.gold}>{chores.filter(c => c.pending).length} pending</Pill>
              </div>
              {chores.filter(c => c.pending).map(c => (
                <Card key={c.id} style={{ padding: "14px 16px", marginBottom: 10, borderColor: `${C.gold}66`, background: "#fef9e7" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                    <div style={{ fontSize: 24 }}>{c.icon}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: C.ink, fontWeight: 700, fontSize: 14 }}>{c.name}</div>
                      <div style={{ color: C.gold, fontSize: 12, marginTop: 1, fontWeight: 600 }}>Alex says this is done</div>
                    </div>
                    <div style={{ color: C.gold, fontWeight: 900, fontSize: 15 }}>+£{c.reward.toFixed(2)}</div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={async () => {
                      try {
                        const result = await api.approveChore(c.id);
                        setBalance(result.newBalance);
                        setTxs(p => [{ ...result.transaction, date: fmtDate(result.transaction.date) }, ...p]);
                        setChores(prev => prev.map(x => x.id === c.id ? result.chore : x));
                      } catch (err) { console.error("Approve chore error:", err); }
                    }} style={{ flex: 1, padding: "10px", background: `linear-gradient(135deg,${C.sage},${C.sageD})`, color: C.white, border: "none", borderRadius: 12, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                      ✓ Approve +£{c.reward.toFixed(2)}
                    </button>
                    <button onClick={async () => {
                      try {
                        const updated = await api.rejectChore(c.id);
                        setChores(prev => prev.map(x => x.id === c.id ? updated : x));
                      } catch (err) { console.error("Reject chore error:", err); }
                    }}
                      style={{ flex: 1, padding: "10px", background: C.pinkPale, color: C.pinkD, border: `1px solid ${C.cardB}`, borderRadius: 12, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                      ✕ Reject
                    </button>
                  </div>
                </Card>
              ))}
              <div style={{ height: 1, background: C.cardB, marginBottom: 16 }} />
            </div>
          )}
          {chores.length === 0 ? (
            <EmptyState icon="✅" title="No chores set" sub="Add chores for Alex to complete and earn from." action="Add first chore" onAction={() => setAddChore(true)} />
          ) : (
            <>
              <Card style={{ overflow: "hidden", marginBottom: 12 }}>
                {chores.map((c, i) => (
                  <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "13px 18px", borderBottom: i < chores.length-1 ? `1px solid ${C.cardB}` : "none" }}>
                    <div style={{ fontSize: 22 }}>{c.icon}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: C.ink, fontWeight: 600, fontSize: 14 }}>{c.name}</div>
                      <div style={{ display: "flex", gap: 8, marginTop: 2 }}>
                        {c.streak > 0 && <span style={{ color: C.gold, fontSize: 11 }}>🔥 {c.streak}d</span>}
                        <span style={{ color: c.pending ? C.gold : c.done ? C.sageD : C.muted, fontSize: 11, fontWeight: c.pending ? 600 : 400 }}>
                          {c.done ? "Approved ✓" : c.pending ? "Awaiting approval ⏳" : "Not done"}
                        </span>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ color: C.pinkD, fontWeight: 800, fontSize: 14 }}>£{c.reward.toFixed(2)}</div>
                      <button onClick={async () => { try { await api.deleteChore(c.id); setChores(p => p.filter(x => x.id !== c.id)); } catch (err) { console.error("Delete chore error:", err); } }} style={{ background: C.pinkPale, border: "none", borderRadius: 8, width: 28, height: 28, cursor: "pointer", color: C.red, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
                    </div>
                  </div>
                ))}
              </Card>
              <Btn variant="ghost" onClick={() => setAddChore(true)}>+ Add Chore</Btn>
            </>
          )}
          <Modal show={addChore} onClose={() => setAddChore(false)} title="Add New Chore">
            <Input label="Chore name" placeholder="e.g. Tidy the garden" value={choreName} onChange={e => setChoreName(e.target.value)} />
            <Input label="Reward amount (£)" type="number" placeholder="e.g. 2.00" value={choreReward} onChange={e => setChoreReward(e.target.value)} />
            <Btn onClick={async () => {
              if (!choreName || !choreReward) return;
              try {
                const newChore = await api.createChore({ name: choreName, reward: +choreReward, icon: "🛒", childUserId: child?.id });
                setChores(p => [...p, newChore]);
                setChoreName(""); setChoreReward(""); setAddChore(false);
              } catch (err) { console.error("Create chore error:", err); }
            }} style={{ marginTop: 6 }}>Add Chore</Btn>
          </Modal>
        </>
      )}

      {tab === "goals" && (
        <>
          {goals.length === 0 ? (
            <EmptyState icon="🎯" title="No goals yet" sub="Set savings goals to help Alex stay motivated." action="Add first goal" onAction={() => setAddGoal(true)} />
          ) : (
            <>
              {goals.map(g => {
                const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
                const done = pct >= 100;
                return (
                  <Card key={g.id} style={{ padding: 18, marginBottom: 12 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                      <div style={{ width: 44, height: 44, borderRadius: 14, background: C.pinkPale, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>{g.icon}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ color: C.ink, fontWeight: 700, fontSize: 14 }}>{g.name}</div>
                        <div style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>£{g.saved.toFixed(2)} of £{g.target.toFixed(2)}</div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ color: done ? C.sageD : C.pinkD, fontWeight: 900, fontSize: 18 }}>{pct}%</div>
                        <button onClick={async () => { try { await api.deleteGoal(g.id); setGoals(p => p.filter(x => x.id !== g.id)); } catch (err) { console.error("Delete goal error:", err); } }} style={{ background: C.pinkPale, border: "none", borderRadius: 8, width: 28, height: 28, cursor: "pointer", color: C.red, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
                      </div>
                    </div>
                    <Bar value={g.saved} max={g.target} color={done ? C.sage : C.pink} h={10} />
                    <div style={{ color: C.muted, fontSize: 11, marginTop: 8 }}>{done ? "Goal achieved! 🎉" : `£${(g.target - g.saved).toFixed(2)} remaining · ~${Math.ceil((g.target - g.saved) / 1.75)} days`}</div>
                  </Card>
                );
              })}
              <Btn variant="ghost" onClick={() => setAddGoal(true)}>+ Add Goal</Btn>
            </>
          )}
          <Modal show={addGoal} onClose={() => setAddGoal(false)} title="Add New Goal">
            <Input label="Goal name" placeholder="e.g. New bicycle" value={goalName} onChange={e => setGoalName(e.target.value)} />
            <Input label="Target amount (£)" type="number" placeholder="e.g. 100" value={goalTgt} onChange={e => setGoalTgt(e.target.value)} />
            <Btn onClick={async () => {
              if (!goalName || !goalTgt) return;
              try {
                const icon = GOAL_EMOJIS[Math.floor(Math.random() * GOAL_EMOJIS.length)];
                const newGoal = await api.createGoal({ name: goalName, target: +goalTgt, icon, childUserId: child?.id });
                setGoals(p => [...p, newGoal]);
                setGoalName(""); setGoalTgt(""); setAddGoal(false);
              } catch (err) { console.error("Create goal error:", err); }
            }} style={{ marginTop: 6 }}>Add Goal</Btn>
          </Modal>
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
//  PARENT — CONTROLS
// ─────────────────────────────────────────────
function ParentControls() {
  const [spend,  setSpend]  = useState(true);
  const [approv, setApprov] = useState(false);
  const [lock,   setLock]   = useState(false);
  const [notif,  setNotif]  = useState(true);
  const [weekly, setWeekly] = useState(true);
  return (
    <div style={{ padding: "0 20px 32px" }}>
      <div style={{ paddingTop: 10, marginBottom: 18 }}>
        <div style={{ color: C.ink, fontSize: 20, fontWeight: 700 }}>Controls 🔒</div>
        <div style={{ color: C.slate, fontSize: 12, marginTop: 2 }}>Manage Alex's account settings</div>
      </div>
      <Card style={{ padding: "4px 20px", marginBottom: 12 }}>
        <div style={{ color: C.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", paddingTop: 13, marginBottom: 2 }}>Spending</div>
        <SettingRow on={spend}  onChange={() => setSpend(p=>!p)}  label="Weekly Spending Limit"  sub="Alex cannot spend more than £20 per week" color={C.pinkD} />
        <SettingRow on={approv} onChange={() => setApprov(p=>!p)} label="Approve Withdrawals"    sub="You will be notified before any spend"   color={C.pinkD} />
        <SettingRow on={lock}   onChange={() => setLock(p=>!p)}   label="Savings Lock"           sub="Goal funds locked until target is reached" color={C.pinkD} last />
      </Card>
      <Card style={{ padding: "4px 20px", marginBottom: 12 }}>
        <div style={{ color: C.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", paddingTop: 13, marginBottom: 2 }}>Notifications</div>
        <SettingRow on={notif}  onChange={() => setNotif(p=>!p)}  label="Transaction Alerts" sub="Notified of every payment in or out"  color={C.sage} />
        <SettingRow on={weekly} onChange={() => setWeekly(p=>!p)} label="Weekly Report"      sub="Sunday summary of Alex's week"       color={C.sage} last />
      </Card>
      <Card style={{ padding: 18 }}>
        <div style={{ color: C.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 12 }}>Linked Device</div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 42, height: 42, borderRadius: 13, background: C.pinkPale, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 21 }}>🐷</div>
          <div style={{ flex: 1 }}>
            <div style={{ color: C.ink, fontWeight: 600, fontSize: 13 }}>Coink Device</div>
            <div style={{ color: C.muted, fontSize: 11, marginTop: 1 }}>ID: CK-2847 · Connected</div>
          </div>
          <Pill color={C.sageD}>Active</Pill>
        </div>
      </Card>
    </div>
  );
}

// ─────────────────────────────────────────────
//  PARENT — MORE
// ─────────────────────────────────────────────
function ParentMore({ onLogout }) {
  const [pin,       setPin]       = useState(true);
  const [biom,      setBiom]      = useState(false);
  const [emails,    setEmails]    = useState(true);
  const [editOpen,  setEditOpen]  = useState(false);
  const [editName,  setEditName]  = useState("Sarah Johnson");
  const [editEmail, setEditEmail] = useState("parent@coink.com");
  return (
    <div style={{ padding: "0 20px 32px" }}>
      <div style={{ paddingTop: 10, marginBottom: 18 }}>
        <div style={{ color: C.ink, fontSize: 20, fontWeight: 700 }}>Account 👩</div>
        <div style={{ color: C.slate, fontSize: 12, marginTop: 2 }}>Your parent profile</div>
      </div>
      <Card style={{ padding: 20, marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
          <div style={{ width: 58, height: 58, borderRadius: "50%", background: `linear-gradient(135deg,${C.pink},${C.pinkD})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 27, boxShadow: `0 4px 16px ${C.pink}55` }}>👩</div>
          <div style={{ flex: 1 }}>
            <div style={{ color: C.ink, fontWeight: 700, fontSize: 16 }}>{editName}</div>
            <div style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{editEmail}</div>
            <Pill color={C.pinkD} style={{ marginTop: 6 }}>Family Plan</Pill>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={() => setEditOpen(true)} style={{ flex: 1, padding: "9px", background: C.pinkPale, border: `1px solid ${C.cardB}`, borderRadius: 11, color: C.pinkD, fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Edit Profile</button>
          <button style={{ flex: 1, padding: "9px", background: C.pinkPale, border: `1px solid ${C.cardB}`, borderRadius: 11, color: C.pinkD, fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Change Password</button>
        </div>
      </Card>
      <Card style={{ padding: 18, marginBottom: 14, background: `linear-gradient(135deg,${C.pinkPale},${C.cream})` }}>
        <div style={{ color: C.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 12 }}>Subscription</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div>
            <div style={{ color: C.ink, fontWeight: 700, fontSize: 15 }}>Coink Family Plan</div>
            <div style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>Up to 4 children · All features</div>
          </div>
          <div style={{ color: C.pinkD, fontWeight: 900, fontSize: 18 }}>£4.99<span style={{ color: C.muted, fontSize: 11, fontWeight: 400 }}>/mo</span></div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-around", marginBottom: 16, background: C.white, borderRadius: 14, padding: "12px 8px" }}>
          {[["1","Child"],["3","Goals"],["7d","Streak"],["50","Chores"]].map(([v,l]) => (
            <div key={l} style={{ textAlign: "center" }}>
              <div style={{ color: C.pinkD, fontWeight: 800, fontSize: 18 }}>{v}</div>
              <div style={{ color: C.muted, fontSize: 10, marginTop: 2 }}>{l}</div>
            </div>
          ))}
        </div>
        <Btn variant="outline" onClick={() => {}}>Manage Subscription</Btn>
      </Card>
      <Card style={{ padding: 18, marginBottom: 14 }}>
        <div style={{ color: C.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14 }}>Linked Accounts</div>
        {[["🧒","Alex Johnson","alex@coink.com · Age 10","Active",C.sageD],["🐷","Coink Device","ID: CK-2847","Connected",C.sky]].map(([icon,name,detail,status,col]) => (
          <div key={name} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: C.pinkPale, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>{icon}</div>
            <div style={{ flex: 1 }}>
              <div style={{ color: C.ink, fontWeight: 600, fontSize: 13 }}>{name}</div>
              <div style={{ color: C.muted, fontSize: 11, marginTop: 1 }}>{detail}</div>
            </div>
            <Pill color={col}>{status}</Pill>
          </div>
        ))}
        <Btn variant="ghost" onClick={() => {}}>+ Add Child Account</Btn>
      </Card>
      <Card style={{ padding: "4px 20px", marginBottom: 14 }}>
        <div style={{ color: C.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", paddingTop: 13, marginBottom: 2 }}>Security</div>
        <SettingRow on={pin}    onChange={() => setPin(p=>!p)}    label="PIN Lock"          sub="Require PIN to open parent view"  color={C.pinkD} />
        <SettingRow on={biom}   onChange={() => setBiom(p=>!p)}   label="Face ID / Touch ID" sub="Use biometrics to unlock"          color={C.pinkD} />
        <SettingRow on={emails} onChange={() => setEmails(p=>!p)} label="Email Summaries"   sub="Weekly report to your email"       color={C.sage}  last />
      </Card>
      <Btn variant="outline" onClick={onLogout} style={{ marginBottom: 8 }}>Sign Out</Btn>
      <div style={{ textAlign: "center", color: C.muted, fontSize: 11 }}>Coink v1.0 · Family Plan</div>
      <Modal show={editOpen} onClose={() => setEditOpen(false)} title="Edit Profile">
        <Input label="Full name" value={editName}  onChange={e => setEditName(e.target.value)}  placeholder="Your name" />
        <Input label="Email"     value={editEmail} onChange={e => setEditEmail(e.target.value)} placeholder="your@email.com" />
        <Btn onClick={() => setEditOpen(false)} style={{ marginTop: 6 }}>Save Changes</Btn>
      </Modal>
    </div>
  );
}

// ─────────────────────────────────────────────
//  PARENT APP SHELL
// ─────────────────────────────────────────────
function ParentApp({ onLogout, sharedState }) {
  const { balance, setBalance, chores, setChores, goals, setGoals, txs, setTxs, child } = sharedState;
  const [screen,    setScreen]    = useState("overview");
  const [showTopUp, setShowTopUp] = useState(false);
  const [topAmt,    setTopAmt]    = useState("");
  const [topToast,  setTopToast]  = useState(null);
  const pendingCount = chores.filter(c => c.pending).length;

  const NAV = [
    { id: "overview",  icon: "📊", label: "Overview"  },
    { id: "activity",  icon: "📋", label: "Activity"  },
    { id: "manage",    icon: "🛠",  label: "Manage"    },
    { id: "controls",  icon: "🔒", label: "Controls"  },
    { id: "more",      icon: "⚡", label: "More"     },
  ];

  async function sendTopUp() {
    if (!topAmt || !child?.id) return;
    const amt = +topAmt;
    try {
      const result = await api.topup(child.id, amt);
      setBalance(result.balance);
      setTxs(p => [{ ...result.transaction, date: fmtDate(result.transaction.date) }, ...p]);
      setShowTopUp(false); setTopAmt("");
      setTopToast(`£${amt.toFixed(2)} sent to ${child.name}!`);
      setTimeout(() => setTopToast(null), 2200);
    } catch (err) {
      console.error("Top-up error:", err);
    }
  }

  function renderScreen() {
    if (screen === "overview") return <ParentOverview balance={balance} chores={chores} goals={goals} onTopUp={() => setShowTopUp(true)} child={child} />;
    if (screen === "activity") return <ParentActivity txs={txs} />;
    if (screen === "manage")   return <ParentManage chores={chores} setChores={setChores} goals={goals} setGoals={setGoals} setTxs={setTxs} setBalance={setBalance} child={child} />;
    if (screen === "controls") return <ParentControls />;
    if (screen === "more")     return <ParentMore onLogout={onLogout} />;
  }

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "calc(env(safe-area-inset-top, 0px) + 12px) 20px 10px", background: C.white, borderBottom: `1px solid ${C.cardB}`, flexShrink: 0 }}>
        <Logo size={14} color={C.pinkD} />
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Pill color={C.pinkD}>Parent View</Pill>
          <div style={{ width: 30, height: 30, borderRadius: "50%", background: `linear-gradient(135deg,${C.pink},${C.pinkD})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>👩</div>
        </div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", background: C.parentBg }}>{renderScreen()}</div>
      <div style={{ display: "flex", background: C.white, borderTop: `1px solid ${C.cardB}`, padding: "8px 4px calc(env(safe-area-inset-bottom, 0px) + 8px)", flexShrink: 0 }}>
        {NAV.map(s => (
          <button key={s.id} onClick={() => setScreen(s.id)} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2, background: "none", border: "none", cursor: "pointer", padding: "4px 0" }}>
            <div style={{ position: "relative", display: "inline-block" }}>
              <div style={{ fontSize: 17, filter: screen===s.id ? "none" : "grayscale(1) opacity(0.3)", transform: screen===s.id ? "scale(1.12)" : "scale(1)", transition: "all 0.18s ease" }}>{s.icon}</div>
              {s.id === "manage" && pendingCount > 0 && (
                <div style={{ position: "absolute", top: -3, right: -5, width: 14, height: 14, borderRadius: "50%", background: C.pinkD, color: C.white, fontSize: 8, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", border: `1.5px solid ${C.white}` }}>{pendingCount}</div>
              )}
            </div>
            <div style={{ fontSize: 8, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: screen===s.id ? C.pinkD : C.muted }}>{s.label}</div>
            <div style={{ width: 16, height: 2.5, borderRadius: 99, background: screen===s.id ? C.pinkD : "transparent", marginTop: 1 }} />
          </button>
        ))}
      </div>

      <Modal show={showTopUp} onClose={() => { setShowTopUp(false); setTopAmt(""); }} title={`💝 Send Money to ${child?.name || "Child"}`}>
        <div style={{ color: C.muted, fontSize: 13, marginBottom: 16, marginTop: -8 }}>Adds directly to {child?.name || "their"} Coink balance</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          {["5","10","20","50"].map(a => (
            <button key={a} onClick={() => setTopAmt(a)} style={{ flex: 1, padding: "11px 4px", background: topAmt===a ? C.pinkPale : C.white, border: `1.5px solid ${topAmt===a ? C.pink : C.cardB}`, borderRadius: 12, color: topAmt===a ? C.pinkD : C.slate, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>£{a}</button>
          ))}
        </div>
        <Input type="number" placeholder="Or custom amount" value={topAmt} onChange={e => setTopAmt(e.target.value)} />
        <Btn onClick={sendTopUp} disabled={!topAmt}>{topAmt ? `Send £${topAmt} to ${child?.name || "Child"} 💝` : "Enter an amount"}</Btn>
      </Modal>

      {topToast && (
        <div style={{ position: "fixed", top: "35%", left: "50%", transform: "translate(-50%,-50%)", background: C.white, border: `2px solid ${C.sage}`, borderRadius: 24, padding: "26px 40px", textAlign: "center", zIndex: 600, boxShadow: "0 20px 60px rgba(0,0,0,0.15)", animation: "popIn 0.3s ease" }}>
          <div style={{ fontSize: 46 }}>💝</div>
          <div style={{ color: C.sageD, fontWeight: 900, fontSize: 22, marginTop: 6 }}>{topToast}</div>
        </div>
      )}
    </>
  );
}

// ─────────────────────────────────────────────
//  ROOT
// ─────────────────────────────────────────────
export default function App() {
  useStyles();
  const [phase,   setPhase]   = useState("checking"); // checking → login | app | splash
  const [user,    setUser]    = useState(null);
  const [child,   setChild]   = useState(null);       // parent's view: the child they manage
  const [balance, setBalance] = useState(0);
  const [chores,  setChores]  = useState([]);
  const [goals,   setGoals]   = useState([]);
  const [txs,     setTxs]     = useState([]);

  // ── Try to restore session from refresh-token cookie on mount ──────────────
  // useRef guard prevents React 18 StrictMode's double-invocation from rotating
  // the refresh token twice (second call would invalidate the first's access token)
  const _refreshCalled = useRef(false);
  useEffect(() => {
    if (_refreshCalled.current) return;
    _refreshCalled.current = true;
    api.refresh().then(data => {
      if (data?.user) {
        setUser(data.user);
        loadAppData(data.user).then(() => setPhase("app"));
      } else {
        setPhase("login");
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load all data for the logged-in user ───────────────────────────────────
  async function loadAppData(u) {
    try {
      if (u.role === "child") {
        setBalance(u.balance ?? 0);
        const [c, g, t] = await Promise.all([
          api.getChores(),
          api.getGoals(),
          api.getTransactions(),
        ]);
        setChores(c);
        setGoals(g);
        setTxs(t.map(tx => ({ ...tx, date: fmtDate(tx.date) })));
      } else {
        // Parent: find the child in the family, then load child's data
        const members = await api.getFamily();
        const kid = members.find(m => m.role === "child");
        if (kid) {
          setChild(kid);
          setBalance(kid.balance ?? 0);
          const [c, g, t] = await Promise.all([
            api.getChores(kid.id),
            api.getGoals(kid.id),
            api.getTransactions(kid.id),
          ]);
          setChores(c);
          setGoals(g);
          setTxs(t.map(tx => ({ ...tx, date: fmtDate(tx.date) })));
        }
      }
    } catch (err) {
      console.error("loadAppData error:", err);
    }
  }

  async function handleLogin(u) {
    setUser(u);
    await loadAppData(u);
    setPhase("app");
  }

  async function handleLogout() {
    await api.logout();
    setUser(null); setChild(null);
    setBalance(0); setChores([]); setGoals([]); setTxs([]);
    setPhase("login");
  }

  const sharedState = { balance, setBalance, chores, setChores, goals, setGoals, txs, setTxs, child, user };

  // ── Splash / checking loader ───────────────────────────────────────────────
  if (phase === "checking") {
    return (
      <div style={{ width: "100%", height: "100dvh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 }}>
        <div style={{ fontSize: 54, animation: "bounce 2s ease infinite" }}>🐷</div>
        <Logo size={20} color={C.pinkD} />
        <div style={{ color: C.muted, fontSize: 12, marginTop: 4 }}>Loading…</div>
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height: "100dvh", background: user?.role === "parent" ? C.white : C.bg, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
      {phase === "splash" && <SplashScreen onDone={() => setPhase("login")} />}
      {phase === "login"  && <LoginScreen onLogin={handleLogin} onSplash={() => setPhase("splash")} />}
      {phase === "app" && user?.role === "child"  && <ChildApp  onLogout={handleLogout} sharedState={sharedState} />}
      {phase === "app" && user?.role === "parent" && <ParentApp onLogout={handleLogout} sharedState={sharedState} />}
    </div>
  );
}
