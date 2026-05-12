import { useState, useEffect, useRef } from "react";

// ─── CONSTANTS ───────────────────────────────────────────────────────────────
const WHATSAPP_NUMBER = "524462602139";
const BARBERS = [
  { id: 1, name: "Alan",  avatar: "✂️", color: "#c9a84c" },
  { id: 2, name: "Santi", avatar: "💈", color: "#a87c3e" },
];

const generateSlots = () => {
  const slots = [];
  let h = 11, m = 0;
  while (h < 13) {
    slots.push(`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`);
    m += 30; if (m === 60) { m = 0; h++; }
  }
  h = 14; m = 0;
  while (!(h === 19 && m === 0)) {
    slots.push(`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`);
    m += 30; if (m === 60) { m = 0; h++; }
  }
  return slots;
};
const ALL_SLOTS = generateSlots();

const INITIAL_APPOINTMENTS = {};
const INITIAL_BLOCKED = { 1: [], 2: [] };
const INITIAL_PRODUCTS = [
  {
    id: 1, name: "Cera Mate Premium", price: "$180",
    desc: "Control fuerte, acabado mate natural. Ideal para looks modernos.",
    images: [
      "https://images.unsplash.com/photo-1585751119414-ef2636f8aede?w=400&q=80",
      "https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?w=400&q=80",
      "https://images.unsplash.com/photo-1563804447971-6e113ab80713?w=400&q=80",
    ],
    barberId: 1,
  },
  {
    id: 2, name: "Crema Hidratante Barba", price: "$220",
    desc: "Hidrata y suaviza la barba, aroma a cedro y vetiver.",
    images: [
      "https://images.unsplash.com/photo-1621607505975-4f9b85a4a98e?w=400&q=80",
      "https://images.unsplash.com/photo-1547194935-2ad16afc90f0?w=400&q=80",
      "https://images.unsplash.com/photo-1610975606-55d7c56a2455?w=400&q=80",
    ],
    barberId: 2,
  },
];

// ─── STORAGE ──────────────────────────────────────────────────────────────────
const load = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

// ─── UTILS ───────────────────────────────────────────────────────────────────
const fmt = (t) => { const [h, m] = t.split(":"); const hr = parseInt(h); return `${hr > 12 ? hr - 12 : hr}:${m} ${hr >= 12 ? "PM" : "AM"}`; };

// ─── AI ASSISTANT ─────────────────────────────────────────────────────────────
async function askAssistant(messages, appointments, products, blocked) {
  const stats = Object.values(appointments).flat();
  const context = `Eres el asistente personal de Barberlocos.
Datos actuales: ${stats.length} citas totales, ${products.length} productos en catálogo.
Horarios bloqueados: Alan=${blocked[1]?.length || 0}, Santi=${blocked[2]?.length || 0}.
Ayuda a los barberos con productividad, gestión, consejos de servicio, marketing, etc.
Sé conciso, profesional y útil. Responde en español.`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 600,
      system: context,
      messages,
    }),
  });
  const data = await res.json();
  return data.content?.[0]?.text || "Lo siento, ocurrió un error.";
}

// ═══════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [view, setView] = useState("home");
  const [appointments, setAppointments] = useState(() => load("bl_appts", INITIAL_APPOINTMENTS));
  const [blocked, setBlocked] = useState(() => load("bl_blocked", INITIAL_BLOCKED));
  const [products, setProducts] = useState(() => load("bl_products", INITIAL_PRODUCTS));
  const [adminBarber, setAdminBarber] = useState(null);
  const [adminPass, setAdminPass] = useState("");
  const [adminError, setAdminError] = useState("");
  const [notification, setNotification] = useState(null);

  useEffect(() => { save("bl_appts", appointments); }, [appointments]);
  useEffect(() => { save("bl_blocked", blocked); }, [blocked]);
  useEffect(() => { save("bl_products", products); }, [products]);

  const notify = (msg, type = "success") => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleAdminLogin = (barberId) => {
    const pass = barberId === 1 ? "alan123" : "santi123";
    if (adminPass === pass) {
      setAdminBarber(barberId);
      setAdminPass("");
      setAdminError("");
      setView("admin");
    } else {
      setAdminError("Contraseña incorrecta");
    }
  };

  return (
    <div style={styles.root}>
      <style>{globalCSS}</style>

      {notification && (
        <div style={{ ...styles.notif, background: notification.type === "error" ? "#8b1c1c" : "#1a4a2e" }}>
          {notification.type === "error" ? "⚠️" : "✅"} {notification.msg}
        </div>
      )}

      <nav style={styles.nav}>
        <div style={styles.navBrand} onClick={() => setView("home")}>
          <span style={styles.navIcon}>💈</span>
          <span style={styles.navTitle}>BARBER<span style={{ color: "#c9a84c" }}>LOCOS</span></span>
        </div>
        <div style={styles.navLinks}>
          <NavBtn active={view === "home"} onClick={() => setView("home")}>Inicio</NavBtn>
          <NavBtn active={view === "book"} onClick={() => setView("book")}>Agendar</NavBtn>
          <NavBtn active={view === "products"} onClick={() => setView("products")}>Productos</NavBtn>
          {adminBarber
            ? <NavBtn active={view === "admin"} onClick={() => setView("admin")} gold>Panel Admin</NavBtn>
            : <NavBtn onClick={() => setView("login")} gold>🔑 Barberos</NavBtn>
          }
        </div>
      </nav>

      <main style={styles.main}>
        {view === "home"     && <HomeView setView={setView} />}
        {view === "book"     && <BookView appointments={appointments} setAppointments={setAppointments} blocked={blocked} notify={notify} />}
        {view === "products" && <ProductsView products={products} setProducts={setProducts} adminBarber={adminBarber} notify={notify} />}
        {view === "login"    && <LoginView adminPass={adminPass} setAdminPass={setAdminPass} adminError={adminError} setAdminError={setAdminError} handleAdminLogin={handleAdminLogin} />}
        {view === "admin" && adminBarber && (
          <AdminView barberId={adminBarber} appointments={appointments} setAppointments={setAppointments}
            blocked={blocked} setBlocked={setBlocked} products={products} setProducts={setProducts}
            notify={notify} setAdminBarber={setAdminBarber} setView={setView} />
        )}
      </main>

      <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer" style={styles.wafab} title="Contactar por WhatsApp">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
      </a>
    </div>
  );
}

// ═══ HOME VIEW ════════════════════════════════════════════════════════════════
function HomeView({ setView }) {
  return (
    <div style={styles.homeWrap}>
      <div style={styles.heroBg}>
        <div style={styles.heroContent}>
          <div style={styles.heroTag}>✦ Estilo & Precisión desde 2018</div>
          <h1 style={styles.heroTitle}>El Arte del<br /><span style={{ color: "#c9a84c" }}>Buen Corte</span></h1>
          <p style={styles.heroSub}>Agenda tu cita con los mejores barberos de la ciudad. Servicio premium, ambiente exclusivo.</p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
            <GoldBtn onClick={() => setView("book")}>Agendar Cita →</GoldBtn>
            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer">
              <GoldBtn outline>WhatsApp</GoldBtn>
            </a>
          </div>
        </div>
      </div>

      <div style={styles.rulesBox}>
        <h3 style={styles.rulesTitle}>📋 Políticas de la Barbería</h3>
        <div style={styles.rulesList}>
          {[
            ["⏰", "Llega 5 minutos antes de tu cita. Si llegas tarde, tu cita se cancelará automáticamente."],
            ["✂️", "Cada corte tiene una duración de 30 minutos. Puntualidad es respeto."],
            ["🕐", "Horario: Lunes a Sábado 11:00 AM – 7:00 PM (Comida 1:00–2:00 PM)"],
            ["📲", "Cancela con mínimo 1 hora de anticipación por WhatsApp."],
          ].map(([icon, text], i) => (
            <div key={i} style={styles.ruleItem}>
              <span style={styles.ruleIcon}>{icon}</span>
              <span style={styles.ruleTxt}>{text}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={styles.barbersGrid}>
        {BARBERS.map((b) => (
          <div key={b.id} style={styles.barberCard}>
            <div style={{ ...styles.barberAvatar, background: `linear-gradient(135deg,${b.color}33,${b.color}11)`, border: `2px solid ${b.color}66` }}>
              {b.avatar}
            </div>
            <h3 style={styles.barberName}>{b.name}</h3>
            <p style={styles.barberRole}>Master Barber</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══ BOOK VIEW ═══════════════════════════════════════════════════════════════
function BookView({ appointments, setAppointments, blocked, notify }) {
  const [step, setStep] = useState(1);
  const [selBarber, setSelBarber] = useState(null);
  const [selSlot, setSelSlot] = useState(null);
  const [form, setForm] = useState({ name: "", phone: "" });
  const [done, setDone] = useState(false);
  const [suggestionSlot, setSuggestionSlot] = useState(null);

  const getSlotStatus = (barberId, slot) => {
    const bl = blocked[barberId] || [];
    if (bl.includes(slot)) return "blocked";
    const taken = (appointments[barberId] || []).some((a) => a.slot === slot);
    return taken ? "taken" : "free";
  };

  const handleSlotClick = (slot) => {
    const status = getSlotStatus(selBarber, slot);
    if (status === "blocked") { notify("Este horario está bloqueado por el barbero.", "error"); return; }
    if (status === "taken") {
      const idx = ALL_SLOTS.indexOf(slot);
      let next = null;
      for (let i = idx + 1; i < ALL_SLOTS.length; i++) {
        if (getSlotStatus(selBarber, ALL_SLOTS[i]) === "free") { next = ALL_SLOTS[i]; break; }
      }
      setSuggestionSlot(next);
      notify(`⚠️ Ese horario ya está ocupado. ${next ? `Te sugerimos: ${fmt(next)}` : "No hay más horarios disponibles."}`, "error");
      return;
    }
    setSuggestionSlot(null);
    setSelSlot(slot);
    setStep(3);
  };

  const handleConfirm = () => {
    if (!form.name.trim() || !form.phone.trim()) { notify("Completa todos los campos", "error"); return; }
    const newAppt = { slot: selSlot, name: form.name, phone: form.phone, ts: Date.now() };
    setAppointments((prev) => ({ ...prev, [selBarber]: [...(prev[selBarber] || []), newAppt] }));
    setDone(true);
  };

  if (done) return (
    <div style={styles.doneWrap}>
      <div style={styles.doneCard}>
        <div style={styles.doneCheck}>✓</div>
        <h2 style={styles.doneTitle}>¡Cita Agendada!</h2>
        <p style={styles.doneSub}>Con <b>{BARBERS.find((b) => b.id === selBarber)?.name}</b> a las <b>{fmt(selSlot)}</b></p>
        <div style={styles.doneRules}>
          <p>⚠️ Recuerda llegar <b>5 minutos antes</b>. Si no llegas a tiempo, tu cita será cancelada.</p>
        </div>
        <a href={`https://wa.me/${WHATSAPP_NUMBER}?text=Hola! Acabo de agendar una cita para las ${selSlot} con ${BARBERS.find((b) => b.id === selBarber)?.name}. Mi nombre es ${form.name}.`} target="_blank" rel="noreferrer">
          <GoldBtn>Confirmar por WhatsApp</GoldBtn>
        </a>
        <br /><br />
        <GoldBtn outline onClick={() => { setDone(false); setStep(1); setSelBarber(null); setSelSlot(null); setForm({ name: "", phone: "" }); }}>
          Nueva Cita
        </GoldBtn>
      </div>
    </div>
  );

  return (
    <div style={styles.bookWrap}>
      <div style={styles.bookHeader}>
        <h2 style={styles.sectionTitle}>Agendar <span style={{ color: "#c9a84c" }}>Cita</span></h2>
        <div style={styles.steps}>
          {["Barbero", "Horario", "Datos"].map((s, i) => (
            <div key={i} style={{ ...styles.stepItem, opacity: step >= i + 1 ? 1 : 0.3 }}>
              <div style={{ ...styles.stepNum, background: step >= i + 1 ? "#c9a84c" : "#333" }}>{i + 1}</div>
              <span style={styles.stepLabel}>{s}</span>
            </div>
          ))}
        </div>
      </div>

      {step === 1 && (
        <div>
          <p style={styles.stepGuide}>¿Con quién quieres tu cita?</p>
          <div style={styles.barbersGrid}>
            {BARBERS.map((b) => (
              <div key={b.id}
                style={{ ...styles.barberCard, cursor: "pointer", border: selBarber === b.id ? `2px solid #c9a84c` : "2px solid #2a2a2a" }}
                onClick={() => { setSelBarber(b.id); setStep(2); }}>
                <div style={{ ...styles.barberAvatar, background: `linear-gradient(135deg,${b.color}33,${b.color}11)`, border: `2px solid ${b.color}66` }}>
                  {b.avatar}
                </div>
                <h3 style={styles.barberName}>{b.name}</h3>
                <p style={styles.barberRole}>Master Barber</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <p style={styles.stepGuide}>Selecciona tu horario</p>
          <div style={styles.slotsGrid}>
            {ALL_SLOTS.map((slot) => {
              const status = getSlotStatus(selBarber, slot);
              const isSugg = slot === suggestionSlot;
              return (
                <div key={slot} onClick={() => handleSlotClick(slot)}
                  style={{
                    ...styles.slotBtn,
                    background: status === "free" ? (isSugg ? "#c9a84c22" : "#1a1a1a") : "#111",
                    border: status === "free" ? (isSugg ? "2px solid #c9a84c" : "2px solid #2a2a2a") : "2px solid #111",
                    color: status === "free" ? (isSugg ? "#c9a84c" : "#e0e0e0") : "#444",
                    cursor: status === "free" ? "pointer" : "not-allowed",
                    textDecoration: status === "taken" ? "line-through" : "none",
                  }}>
                  {fmt(slot)}
                  {status === "taken"   && <span style={styles.takenBadge}>Ocupado</span>}
                  {status === "blocked" && <span style={styles.blockedBadge}>Bloqueado</span>}
                  {isSugg               && <span style={styles.suggBadge}>✦ Sugerido</span>}
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 16 }}>
            <GoldBtn outline onClick={() => setStep(1)}>← Cambiar Barbero</GoldBtn>
          </div>
        </div>
      )}

      {step === 3 && (
        <div style={styles.formWrap}>
          <p style={styles.stepGuide}>Confirma tus datos</p>
          <div style={styles.summaryBox}>
            <span>✂️ {BARBERS.find((b) => b.id === selBarber)?.name}</span>
            <span>⏰ {fmt(selSlot)}</span>
          </div>
          <input style={styles.input} placeholder="Tu nombre completo" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          <input style={styles.input} placeholder="Tu número de teléfono" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
          <div style={{ marginTop: 8, fontSize: 12, color: "#888" }}>⚠️ Al agendar aceptas llegar 5 min antes o tu cita será cancelada.</div>
          <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
            <GoldBtn onClick={handleConfirm}>Confirmar Cita</GoldBtn>
            <GoldBtn outline onClick={() => { setStep(2); setSelSlot(null); }}>← Cambiar Hora</GoldBtn>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══ PRODUCTS VIEW ═══════════════════════════════════════════════════════════
function ProductsView({ products, setProducts, adminBarber, notify }) {
  const [showForm, setShowForm] = useState(false);
  const [editProd, setEditProd] = useState(null);
  const [form, setForm] = useState({ name: "", price: "", desc: "", images: [] });
  const [activeImg, setActiveImg] = useState({});
  const fileRefs = [useRef(), useRef(), useRef()];

  const openNew  = () => { setForm({ name: "", price: "", desc: "", images: [] }); setEditProd(null); setShowForm(true); };
  const openEdit = (p)  => { setForm({ name: p.name, price: p.price, desc: p.desc, images: [...p.images] }); setEditProd(p.id); setShowForm(true); };

  const handleImgUpload = (i, e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setForm((prev) => { const imgs = [...prev.images]; imgs[i] = ev.target.result; return { ...prev, images: imgs }; });
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!form.name || !form.price) { notify("Nombre y precio son requeridos", "error"); return; }
    if (editProd) {
      setProducts((prev) => prev.map((p) => p.id === editProd ? { ...p, ...form, barberId: adminBarber } : p));
      notify("Producto actualizado");
    } else {
      setProducts((prev) => [...prev, { ...form, id: Date.now(), barberId: adminBarber }]);
      notify("Producto agregado");
    }
    setShowForm(false);
  };

  const handleDelete = (id) => { setProducts((prev) => prev.filter((p) => p.id !== id)); notify("Producto eliminado"); };

  return (
    <div style={styles.prodWrap}>
      <div style={styles.bookHeader}>
        <h2 style={styles.sectionTitle}>Productos <span style={{ color: "#c9a84c" }}>& Estilo</span></h2>
        {adminBarber && <GoldBtn onClick={openNew}>+ Agregar Producto</GoldBtn>}
      </div>

      {showForm && adminBarber && (
        <div style={styles.prodForm}>
          <h3 style={{ color: "#c9a84c", marginBottom: 16 }}>{editProd ? "Editar Producto" : "Nuevo Producto"}</h3>
          <input style={styles.input} placeholder="Nombre del producto" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          <input style={styles.input} placeholder="Precio (ej: $180)" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} />
          <textarea style={{ ...styles.input, height: 80, resize: "vertical" }} placeholder="Descripción" value={form.desc} onChange={(e) => setForm((p) => ({ ...p, desc: e.target.value }))} />
          <p style={{ color: "#888", fontSize: 13, marginBottom: 8 }}>Sube hasta 3 imágenes del producto:</p>
          <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={styles.imgUploadBox} onClick={() => fileRefs[i].current.click()}>
                {form.images[i] ? <img src={form.images[i]} style={styles.imgThumb} alt="" /> : <span style={{ color: "#555", fontSize: 24 }}>+</span>}
                <input ref={fileRefs[i]} type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => handleImgUpload(i, e)} />
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <GoldBtn onClick={handleSave}>Guardar</GoldBtn>
            <GoldBtn outline onClick={() => setShowForm(false)}>Cancelar</GoldBtn>
          </div>
        </div>
      )}

      <div style={styles.prodGrid}>
        {products.map((p) => {
          const imgIdx = activeImg[p.id] || 0;
          return (
            <div key={p.id} style={styles.prodCard}>
              <div style={styles.prodImgWrap}>
                {p.images?.length > 0
                  ? <img src={p.images[imgIdx]} style={styles.prodImg} alt={p.name} />
                  : <div style={{ ...styles.prodImg, background: "#1a1a1a", display: "flex", alignItems: "center", justifyContent: "center", color: "#444" }}>Sin imagen</div>
                }
                {p.images?.length > 1 && (
                  <div style={styles.imgDots}>
                    {p.images.map((_, i) => (
                      <div key={i} style={{ ...styles.imgDot, background: i === imgIdx ? "#c9a84c" : "#444" }}
                        onClick={() => setActiveImg((prev) => ({ ...prev, [p.id]: i }))} />
                    ))}
                  </div>
                )}
              </div>
              <div style={styles.prodInfo}>
                <div style={styles.prodBarber}>{BARBERS.find((b) => b.id === p.barberId)?.name || "Barberlocos"}</div>
                <h3 style={styles.prodName}>{p.name}</h3>
                <p style={styles.prodDesc}>{p.desc}</p>
                <div style={styles.prodFooter}>
                  <span style={styles.prodPrice}>{p.price}</span>
                  {adminBarber === p.barberId && (
                    <div style={{ display: "flex", gap: 8 }}>
                      <button style={styles.editBtn} onClick={() => openEdit(p)}>✏️</button>
                      <button style={styles.delBtn} onClick={() => handleDelete(p.id)}>🗑️</button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ═══ LOGIN VIEW ═══════════════════════════════════════════════════════════════
function LoginView({ adminPass, setAdminPass, adminError, setAdminError, handleAdminLogin }) {
  return (
    <div style={styles.loginWrap}>
      <div style={styles.loginCard}>
        <div style={{ fontSize: 48, marginBottom: 8 }}>💈</div>
        <h2 style={{ color: "#c9a84c", marginBottom: 4 }}>Panel Barberos</h2>
        <p style={{ color: "#666", marginBottom: 24, fontSize: 14 }}>Acceso exclusivo para el equipo</p>
        <input style={styles.input} type="password" placeholder="Contraseña"
          value={adminPass} onChange={(e) => { setAdminPass(e.target.value); setAdminError(""); }}
          onKeyDown={(e) => { if (e.key === "Enter") handleAdminLogin(1); }} />
        {adminError && <p style={{ color: "#e05555", fontSize: 13, marginBottom: 8 }}>{adminError}</p>}
        <div style={{ display: "flex", gap: 12, marginTop: 8, flexWrap: "wrap", justifyContent: "center" }}>
          <GoldBtn onClick={() => handleAdminLogin(1)}>Entrar como Alan</GoldBtn>
          <GoldBtn outline onClick={() => handleAdminLogin(2)}>Entrar como Santi</GoldBtn>
        </div>
        <p style={{ color: "#333", fontSize: 11, marginTop: 16 }}>alan123 / santi123</p>
      </div>
    </div>
  );
}

// ═══ ADMIN VIEW ═══════════════════════════════════════════════════════════════
function AdminView({ barberId, appointments, setAppointments, blocked, setBlocked, products, setProducts, notify, setAdminBarber, setView }) {
  const [tab, setTab] = useState("citas");
  const [chatMsgs, setChatMsgs] = useState([{ role: "assistant", content: "¡Hola! Soy tu asistente de Barberlocos. ¿En qué puedo ayudarte hoy?" }]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatRef = useRef();

  const myAppts   = (appointments[barberId] || []).sort((a, b) => a.slot.localeCompare(b.slot));
  const myBlocked = blocked[barberId] || [];
  const barberName = BARBERS.find((b) => b.id === barberId)?.name;

  const toggleBlock = (slot) => {
    setBlocked((prev) => {
      const curr = prev[barberId] || [];
      const hasAppt = (appointments[barberId] || []).some((a) => a.slot === slot);
      if (hasAppt) { notify("No puedes bloquear un horario con cita activa", "error"); return prev; }
      const updated = curr.includes(slot) ? curr.filter((s) => s !== slot) : [...curr, slot];
      return { ...prev, [barberId]: updated };
    });
  };

  const cancelAppt = (slot) => {
    setAppointments((prev) => ({ ...prev, [barberId]: (prev[barberId] || []).filter((a) => a.slot !== slot) }));
    notify("Cita cancelada");
  };

  const sendChat = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const userMsg = { role: "user", content: chatInput };
    const newMsgs = [...chatMsgs, userMsg];
    setChatMsgs(newMsgs);
    setChatInput("");
    setChatLoading(true);
    try {
      const reply = await askAssistant(newMsgs.map((m) => ({ role: m.role, content: m.content })), appointments, products, blocked);
      setChatMsgs((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch {
      setChatMsgs((prev) => [...prev, { role: "assistant", content: "Error de conexión." }]);
    }
    setChatLoading(false);
    setTimeout(() => chatRef.current?.scrollTo(0, chatRef.current.scrollHeight), 100);
  };

  const totalToday = myAppts.length;
  const revenue    = myAppts.length * 150;

  return (
    <div style={styles.adminWrap}>
      <div style={styles.adminHeader}>
        <div>
          <h2 style={styles.sectionTitle}>Panel de <span style={{ color: "#c9a84c" }}>{barberName}</span></h2>
          <p style={{ color: "#666", fontSize: 14 }}>Gestiona tu día desde aquí</p>
        </div>
        <GoldBtn outline onClick={() => { setAdminBarber(null); setView("home"); }}>Cerrar Sesión</GoldBtn>
      </div>

      <div style={styles.statsGrid}>
        <StatCard icon="📅" label="Citas Hoy"      val={totalToday} />
        <StatCard icon="💵" label="Ingreso Est."    val={`$${revenue}`} />
        <StatCard icon="⛔" label="Bloqueados"      val={myBlocked.length} />
        <StatCard icon="✂️" label="Disponibles"     val={ALL_SLOTS.length - totalToday - myBlocked.length} />
      </div>

      <div style={styles.tabs}>
        {[["citas", "📅 Citas"], ["horario", "🔒 Horario"], ["asistente", "🤖 Asistente"]].map(([k, l]) => (
          <button key={k} style={{ ...styles.tab, borderBottom: tab === k ? "2px solid #c9a84c" : "2px solid transparent", color: tab === k ? "#c9a84c" : "#666" }} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === "citas" && (
        <div>
          {myAppts.length === 0
            ? <p style={{ color: "#555", textAlign: "center", padding: 40 }}>No hay citas agendadas.</p>
            : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {myAppts.map((a, i) => (
                  <div key={i} style={styles.apptCard}>
                    <div>
                      <div style={{ color: "#c9a84c", fontWeight: 700, fontSize: 18 }}>{fmt(a.slot)}</div>
                      <div style={{ color: "#e0e0e0", fontSize: 15 }}>{a.name}</div>
                      <div style={{ color: "#666", fontSize: 13 }}>{a.phone}</div>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <a href={`https://wa.me/${a.phone.replace(/\D/g, "")}?text=Hola ${a.name}, tu cita en Barberlocos es a las ${a.slot}. Recuerda llegar 5 minutos antes.`} target="_blank" rel="noreferrer">
                        <button style={styles.waBtn}>💬 WA</button>
                      </a>
                      <button style={styles.delBtn} onClick={() => cancelAppt(a.slot)}>✕</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </div>
      )}

      {tab === "horario" && (
        <div>
          <p style={{ color: "#888", marginBottom: 16, fontSize: 14 }}>Haz clic en un horario para bloquearlo o desbloquearlo. No puedes bloquear horarios con cita activa.</p>
          <div style={styles.slotsGrid}>
            {ALL_SLOTS.map((slot) => {
              const isBlocked = myBlocked.includes(slot);
              const hasAppt   = myAppts.some((a) => a.slot === slot);
              return (
                <div key={slot} onClick={() => !hasAppt && toggleBlock(slot)}
                  style={{
                    ...styles.slotBtn,
                    background: hasAppt ? "#1a2a1a" : isBlocked ? "#2a1a1a" : "#1a1a1a",
                    border: hasAppt ? "2px solid #2a6a2a" : isBlocked ? "2px solid #6a2a2a" : "2px solid #2a2a2a",
                    color: hasAppt ? "#4caf50" : isBlocked ? "#e05555" : "#e0e0e0",
                    cursor: hasAppt ? "default" : "pointer",
                  }}>
                  {fmt(slot)}
                  <span style={{ fontSize: 10, display: "block", color: hasAppt ? "#4caf50" : isBlocked ? "#e05555" : "#555" }}>
                    {hasAppt ? "Con cita" : isBlocked ? "Bloqueado" : "Libre"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "asistente" && (
        <div style={styles.chatWrap}>
          <div style={styles.chatHeader}>
            <span style={{ fontSize: 24 }}>🤖</span>
            <div>
              <div style={{ color: "#c9a84c", fontWeight: 700 }}>Asistente Barberlocos</div>
              <div style={{ color: "#555", fontSize: 12 }}>IA para tu negocio</div>
            </div>
          </div>
          <div style={styles.chatMessages} ref={chatRef}>
            {chatMsgs.map((m, i) => (
              <div key={i} style={{ ...styles.chatMsg, alignSelf: m.role === "user" ? "flex-end" : "flex-start", background: m.role === "user" ? "#c9a84c22" : "#1a1a1a", border: m.role === "user" ? "1px solid #c9a84c44" : "1px solid #2a2a2a" }}>
                {m.role === "assistant" && <span style={{ color: "#c9a84c", fontSize: 11, display: "block", marginBottom: 4 }}>🤖 Asistente</span>}
                <span style={{ color: "#e0e0e0", fontSize: 14, whiteSpace: "pre-wrap" }}>{m.content}</span>
              </div>
            ))}
            {chatLoading && (
              <div style={{ ...styles.chatMsg, background: "#1a1a1a", border: "1px solid #2a2a2a", alignSelf: "flex-start" }}>
                <span style={{ color: "#666" }}>Pensando...</span>
              </div>
            )}
          </div>
          <div style={styles.chatInput}>
            <input style={{ ...styles.input, margin: 0, flex: 1 }} placeholder="Pregunta algo a tu asistente..."
              value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendChat()} />
            <GoldBtn onClick={sendChat}>Enviar</GoldBtn>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
            {["¿Cómo mejorar mis ventas?", "Consejos para fidelizar clientes", "Ideas para promociones", "Analiza mi productividad"].map((q) => (
              <button key={q} style={styles.quickBtn} onClick={() => setChatInput(q)}>{q}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── SHARED COMPONENTS ────────────────────────────────────────────────────────
function GoldBtn({ children, onClick, outline }) {
  return (
    <button onClick={onClick} style={{
      padding: "10px 22px", borderRadius: 6,
      fontFamily: "'Cormorant Garamond',serif", fontWeight: 700, fontSize: 15, letterSpacing: 1,
      background: outline ? "transparent" : "linear-gradient(135deg,#c9a84c,#a87c3e)",
      color: outline ? "#c9a84c" : "#0d0d0d",
      border: outline ? "2px solid #c9a84c" : "none",
      cursor: "pointer", transition: "all .2s", whiteSpace: "nowrap",
    }}>{children}</button>
  );
}

function NavBtn({ children, onClick, active, gold }) {
  return (
    <button onClick={onClick} style={{
      background: "none", border: "none",
      color: active || gold ? "#c9a84c" : "#888",
      cursor: "pointer", fontSize: 14,
      fontFamily: "'Cormorant Garamond',serif", fontWeight: 700, letterSpacing: 1,
      padding: "6px 14px",
      borderBottom: active ? "2px solid #c9a84c" : "2px solid transparent",
      transition: "all .2s",
    }}>{children}</button>
  );
}

function StatCard({ icon, label, val }) {
  return (
    <div style={styles.statCard}>
      <span style={{ fontSize: 28 }}>{icon}</span>
      <div style={{ color: "#c9a84c", fontSize: 24, fontWeight: 700, fontFamily: "'Cormorant Garamond',serif" }}>{val}</div>
      <div style={{ color: "#666", fontSize: 13 }}>{label}</div>
    </div>
  );
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const globalCSS = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600;700&family=Montserrat:wght@300;400;500&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0d0d0d; }
  ::-webkit-scrollbar { width: 6px; }
  ::-webkit-scrollbar-track { background: #111; }
  ::-webkit-scrollbar-thumb { background: #333; border-radius: 3px; }
`;

const styles = {
  root: { minHeight: "100vh", background: "#0d0d0d", fontFamily: "'Montserrat',sans-serif", color: "#e0e0e0", position: "relative" },
  nav: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 28px", background: "#080808", borderBottom: "1px solid #1e1e1e", position: "sticky", top: 0, zIndex: 100, flexWrap: "wrap", gap: 10 },
  navBrand: { display: "flex", alignItems: "center", gap: 10, cursor: "pointer" },
  navIcon: { fontSize: 28 },
  navTitle: { fontFamily: "'Cormorant Garamond',serif", fontWeight: 700, fontSize: 24, letterSpacing: 3, color: "#e0e0e0" },
  navLinks: { display: "flex", gap: 4, flexWrap: "wrap" },
  main: { minHeight: "calc(100vh - 60px)" },
  notif: { position: "fixed", top: 70, right: 20, padding: "12px 20px", borderRadius: 8, zIndex: 200, color: "white", fontSize: 14, maxWidth: 360, boxShadow: "0 4px 20px rgba(0,0,0,0.5)" },
  wafab: { position: "fixed", bottom: 24, right: 24, width: 56, height: 56, borderRadius: "50%", background: "#25D366", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 20px rgba(37,211,102,0.4)", zIndex: 150, textDecoration: "none" },

  homeWrap: { maxWidth: 1100, margin: "0 auto", padding: "0 20px 60px" },
  heroBg: { background: "linear-gradient(135deg,#0d0d0d 0%,#1a1208 50%,#0d0d0d 100%)", borderBottom: "1px solid #1e1e1e", padding: "80px 0 60px", textAlign: "center" },
  heroContent: { position: "relative", zIndex: 2 },
  heroTag: { display: "inline-block", color: "#c9a84c", fontSize: 13, letterSpacing: 3, textTransform: "uppercase", marginBottom: 20, border: "1px solid #c9a84c44", padding: "4px 16px", borderRadius: 20 },
  heroTitle: { fontFamily: "'Cormorant Garamond',serif", fontWeight: 700, fontSize: "clamp(48px,8vw,88px)", lineHeight: 1.1, marginBottom: 20, color: "#f0f0f0" },
  heroSub: { color: "#888", fontSize: 16, maxWidth: 500, margin: "0 auto 32px", lineHeight: 1.6 },
  rulesBox: { background: "#111", border: "1px solid #1e1e1e", borderRadius: 12, padding: 28, margin: "40px 0" },
  rulesTitle: { color: "#c9a84c", fontFamily: "'Cormorant Garamond',serif", fontSize: 22, marginBottom: 20 },
  rulesList: { display: "flex", flexDirection: "column", gap: 14 },
  ruleItem: { display: "flex", gap: 14, alignItems: "flex-start" },
  ruleIcon: { fontSize: 20, flexShrink: 0 },
  ruleTxt: { color: "#aaa", fontSize: 14, lineHeight: 1.6 },
  barbersGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 20, margin: "32px 0" },
  barberCard: { background: "#111", border: "2px solid #1e1e1e", borderRadius: 12, padding: 28, textAlign: "center", transition: "all .3s" },
  barberAvatar: { width: 72, height: 72, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, margin: "0 auto 14px" },
  barberName: { fontFamily: "'Cormorant Garamond',serif", fontSize: 22, color: "#e0e0e0", marginBottom: 4 },
  barberRole: { color: "#666", fontSize: 12, letterSpacing: 2, textTransform: "uppercase" },

  bookWrap: { maxWidth: 800, margin: "0 auto", padding: "40px 20px" },
  bookHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32, flexWrap: "wrap", gap: 12 },
  sectionTitle: { fontFamily: "'Cormorant Garamond',serif", fontSize: 36, fontWeight: 700, color: "#e0e0e0" },
  steps: { display: "flex", gap: 20 },
  stepItem: { display: "flex", alignItems: "center", gap: 8, transition: "opacity .3s" },
  stepNum: { width: 28, height: 28, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "#0d0d0d" },
  stepLabel: { fontSize: 13, color: "#888" },
  stepGuide: { color: "#888", marginBottom: 20, fontSize: 15 },
  slotsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(120px,1fr))", gap: 10 },
  slotBtn: { padding: "14px 8px", borderRadius: 8, textAlign: "center", fontSize: 14, fontWeight: 500, transition: "all .2s", position: "relative", userSelect: "none" },
  takenBadge: { display: "block", fontSize: 9, color: "#555", marginTop: 4, letterSpacing: 1 },
  blockedBadge: { display: "block", fontSize: 9, color: "#444", marginTop: 4, letterSpacing: 1 },
  suggBadge: { display: "block", fontSize: 9, color: "#c9a84c", marginTop: 4, letterSpacing: 1 },
  formWrap: { background: "#111", border: "1px solid #1e1e1e", borderRadius: 12, padding: 28 },
  summaryBox: { display: "flex", gap: 20, marginBottom: 20, padding: "12px 16px", background: "#1a1a1a", borderRadius: 8, color: "#c9a84c", fontWeight: 600 },
  input: { width: "100%", background: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: 8, padding: "12px 16px", color: "#e0e0e0", fontSize: 14, marginBottom: 12, outline: "none", fontFamily: "'Montserrat',sans-serif" },
  doneWrap: { display: "flex", alignItems: "center", justifyContent: "center", minHeight: "70vh", padding: 20 },
  doneCard: { background: "#111", border: "1px solid #c9a84c44", borderRadius: 16, padding: 48, textAlign: "center", maxWidth: 420 },
  doneCheck: { width: 72, height: 72, borderRadius: "50%", background: "linear-gradient(135deg,#c9a84c,#a87c3e)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, margin: "0 auto 24px", color: "#0d0d0d", fontWeight: 900 },
  doneTitle: { fontFamily: "'Cormorant Garamond',serif", fontSize: 36, color: "#c9a84c", marginBottom: 8 },
  doneSub: { color: "#aaa", marginBottom: 20 },
  doneRules: { background: "#1a1208", border: "1px solid #c9a84c22", borderRadius: 8, padding: 14, marginBottom: 24, fontSize: 14, color: "#aaa" },

  prodWrap: { maxWidth: 1100, margin: "0 auto", padding: "40px 20px" },
  prodGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 24 },
  prodCard: { background: "#111", border: "1px solid #1e1e1e", borderRadius: 12, overflow: "hidden" },
  prodImgWrap: { position: "relative", height: 220, overflow: "hidden", background: "#0d0d0d" },
  prodImg: { width: "100%", height: "100%", objectFit: "cover" },
  imgDots: { position: "absolute", bottom: 8, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 6 },
  imgDot: { width: 8, height: 8, borderRadius: "50%", cursor: "pointer", transition: "background .2s" },
  prodInfo: { padding: 20 },
  prodBarber: { color: "#c9a84c", fontSize: 11, letterSpacing: 2, textTransform: "uppercase", marginBottom: 6 },
  prodName: { fontFamily: "'Cormorant Garamond',serif", fontSize: 22, color: "#e0e0e0", marginBottom: 8 },
  prodDesc: { color: "#777", fontSize: 13, lineHeight: 1.6, marginBottom: 16 },
  prodFooter: { display: "flex", alignItems: "center", justifyContent: "space-between" },
  prodPrice: { color: "#c9a84c", fontWeight: 700, fontSize: 20, fontFamily: "'Cormorant Garamond',serif" },
  prodForm: { background: "#111", border: "1px solid #c9a84c44", borderRadius: 12, padding: 28, marginBottom: 32 },
  imgUploadBox: { width: 100, height: 100, border: "2px dashed #2a2a2a", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", overflow: "hidden" },
  imgThumb: { width: "100%", height: "100%", objectFit: "cover" },
  editBtn: { background: "#1a1a2a", border: "1px solid #3a3a6a", borderRadius: 6, color: "#aaa", cursor: "pointer", padding: "6px 10px" },
  delBtn: { background: "#2a1a1a", border: "1px solid #6a2a2a", borderRadius: 6, color: "#e05555", cursor: "pointer", padding: "6px 10px" },

  loginWrap: { display: "flex", alignItems: "center", justifyContent: "center", minHeight: "80vh", padding: 20 },
  loginCard: { background: "#111", border: "1px solid #c9a84c44", borderRadius: 16, padding: 48, textAlign: "center", maxWidth: 400, width: "100%" },

  adminWrap: { maxWidth: 900, margin: "0 auto", padding: "40px 20px" },
  adminHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28, flexWrap: "wrap", gap: 12 },
  statsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: 16, marginBottom: 32 },
  statCard: { background: "#111", border: "1px solid #1e1e1e", borderRadius: 12, padding: 20, textAlign: "center", display: "flex", flexDirection: "column", gap: 6 },
  tabs: { display: "flex", gap: 0, borderBottom: "1px solid #1e1e1e", marginBottom: 28 },
  tab: { background: "none", border: "none", cursor: "pointer", padding: "12px 24px", fontSize: 14, fontFamily: "'Montserrat',sans-serif", fontWeight: 500, letterSpacing: 1, transition: "all .2s" },
  apptCard: { background: "#111", border: "1px solid #1e1e1e", borderRadius: 10, padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" },
  waBtn: { background: "#1a2a1a", border: "1px solid #2a6a2a", borderRadius: 6, color: "#4caf50", cursor: "pointer", padding: "6px 12px", fontSize: 13 },

  chatWrap: { background: "#111", border: "1px solid #1e1e1e", borderRadius: 12, padding: 20, display: "flex", flexDirection: "column", gap: 12 },
  chatHeader: { display: "flex", gap: 12, alignItems: "center", borderBottom: "1px solid #1e1e1e", paddingBottom: 14 },
  chatMessages: { height: 320, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10, padding: "8px 0" },
  chatMsg: { maxWidth: "85%", padding: "10px 14px", borderRadius: 10 },
  chatInput: { display: "flex", gap: 10 },
  quickBtn: { background: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: 6, color: "#888", cursor: "pointer", padding: "6px 12px", fontSize: 12, fontFamily: "'Montserrat',sans-serif" },
};
