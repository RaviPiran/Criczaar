import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';
import {
  User,
  MapPin,
  Phone,
  Shield,
  Camera,
  X,
  Check,
  Share2,
  ChevronDown,
  Sparkles,
  Trophy,
  Copy,
} from 'lucide-react';
import criczaarLogo from '../logo.png';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const ROLES = [
  {
    key: 'Batsman',
    icon: '🏏',
    tag: 'Run Machine',
    color: '#6366F1',
    glow: '99,102,241',
    gradient: 'linear-gradient(135deg, rgba(99,102,241,0.28), rgba(18,24,41,0.9))',
  },
  {
    key: 'Bowler',
    icon: '⚾',
    tag: 'Strike Attack',
    color: '#F59E0B',
    glow: '245,158,11',
    gradient: 'linear-gradient(135deg, rgba(245,158,11,0.28), rgba(18,24,41,0.9))',
  },
  {
    key: 'All-rounder',
    icon: '⭐',
    tag: 'Game Changer',
    color: '#38BDF8',
    glow: '56,189,248',
    gradient: 'linear-gradient(135deg, rgba(56,189,248,0.28), rgba(18,24,41,0.9))',
  },
  {
    key: 'Wicket-keeper',
    icon: '🧤',
    tag: 'Stump Guardian',
    color: '#A855F7',
    glow: '168,85,247',
    gradient: 'linear-gradient(135deg, rgba(168,85,247,0.28), rgba(18,24,41,0.9))',
  },
];

const BAT_STYLE = ['Right-hand Bat', 'Left-hand Bat'];

const BOWL_STYLE = [
  'Right-arm Fast',
  'Right-arm Medium',
  'Right-arm Off-spin',
  'Right-arm Leg-spin',
  'Left-arm Fast',
  'Left-arm Medium',
  'Left-arm Orthodox',
  'Left-arm Wrist-spin',
  'N/A',
];

const MASS_CSS = `
@property --pr-ang { syntax:'<angle>'; initial-value:0deg; inherits:false; }
@keyframes prSpin { to { --pr-ang: 360deg; } }
@keyframes prSweep {
  0%   { transform: translateX(-140%) skewX(-18deg); }
  55%, 100% { transform: translateX(300%) skewX(-18deg); }
}
.pr-holo-border::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1.5px;
  pointer-events: none;
  z-index: 1;
  background: conic-gradient(
    from var(--pr-ang),
    rgba(245,158,11,0.85),
    rgba(255,255,255,0.06) 25%,
    rgba(99,102,241,0.85) 50%,
    rgba(255,255,255,0.06) 75%,
    rgba(245,158,11,0.85)
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  animation: prSpin 8s linear infinite;
}
.pr-sheen {
  animation: prSweep 4.8s 1s ease-in-out infinite;
}
`;

function compressImage(file, maxDimension = 800, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No file provided'));
    if (!file.type.startsWith('image/')) {
      return reject(new Error('Please select an image file (PNG, JPG, WEBP)'));
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function ConfettiBurst() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);
    const colors = ['#F59E0B', '#FBBF24', '#6366F1', '#38BDF8', '#10B981', '#FFFFFF'];
    const particles = Array.from({ length: 85 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h * 0.35 - 40,
      r: Math.random() * 5 + 3,
      dx: (Math.random() - 0.5) * 4,
      dy: Math.random() * 3.5 + 2,
      tilt: Math.random() * 10 - 10,
      tiltInc: Math.random() * 0.08 + 0.04,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    let raf;
    const render = () => {
      ctx.clearRect(0, 0, w, h);
      particles.forEach((p) => {
        p.tilt += p.tiltInc;
        p.x += p.dx;
        p.y += p.dy;
        ctx.beginPath();
        ctx.lineWidth = p.r;
        ctx.strokeStyle = p.color;
        ctx.moveTo(p.x + p.tilt + p.r / 2, p.y);
        ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 2);
        ctx.stroke();
      });
      raf = requestAnimationFrame(render);
    };
    render();
    const onResize = () => {
      if (!canvas) return;
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, []);
  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-50" />;
}

export default function PlayerRegister() {
  const { roomCode } = useParams();
  const fileInputRef = useRef(null);

  const [room,      setRoom]      = useState(null);
  const [roomErr,   setRoomErr]   = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [regResult, setRegResult] = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [checking,  setChecking]  = useState(true);

  const [form, setForm] = useState({
    name: '', gsDivision: '', phone: '', club: '',
    role: '', battingStyle: '', bowlingStyle: '', photo: '',
  });
  const [photoPreview, setPhotoPreview] = useState('');
  const [errors, setErrors] = useState({});

  const activeRole = ROLES.find((r) => r.key === form.role) || ROLES[1];

  useEffect(() => {
    if (!roomCode) { setRoomErr('No room code in URL.'); setChecking(false); return; }
    axios.get(`${API_URL}/rooms/${roomCode.toUpperCase()}`)
      .then(({ data }) => {
        if (data.success && data.data) {
          if (data.data.status === 'completed') {
            setRoomErr('This auction has already concluded. Registrations are closed.');
          } else {
            setRoom(data.data);
          }
        } else {
          setRoomErr('Auction room not found.');
        }
      })
      .catch(() => setRoomErr('Auction room not found. Check your link.'))
      .finally(() => setChecking(false));
  }, [roomCode]);

  const set = (field, value) => {
    setForm(f => ({ ...f, [field]: value }));
    setErrors(e => ({ ...e, [field]: '' }));
  };

  const handlePhoto = async (file) => {
    if (!file) return;
    try {
      toast.loading('Optimizing photo...', { id: 'photo-opt' });
      const b64 = await compressImage(file, 800, 0.82);
      setPhotoPreview(b64);
      setForm(f => ({ ...f, photo: b64 }));
      toast.success('Photo locked in!', { id: 'photo-opt' });
    } catch (err) {
      toast.error(err.message || 'Could not process photo', { id: 'photo-opt' });
    }
  };

  const removePhoto = (e) => {
    e.stopPropagation();
    setPhotoPreview('');
    setForm(f => ({ ...f, photo: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Full name is required';
    else if (form.name.trim().length < 2) e.name = 'Name must be at least 2 characters';
    if (!form.role) e.role = 'Select your playing role';
    if (!form.gsDivision.trim()) e.gsDivision = 'GS Division is required';
    if (form.phone && form.phone.replace(/\D/g, '').length < 6) e.phone = 'Enter a valid phone number';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    if (ev) ev.preventDefault();
    if (!validate()) {
      toast.error('Please check the highlighted fields');
      return;
    }
    setLoading(true);
    try {
      const { data } = await axios.post(
        `${API_URL}/player-requests/register/${roomCode.toUpperCase()}`,
        { ...form }
      );
      if (data.success) {
        setRegResult(data.data || null);
        setSubmitted(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        toast.error(data.message || 'Registration failed');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Something went wrong. Try again.');
    }
    setLoading(false);
  };

  const resetForm = () => {
    setSubmitted(false);
    setRegResult(null);
    setForm({
      name: '', gsDivision: '', phone: '', club: '',
      role: '', battingStyle: '', bowlingStyle: '', photo: '',
    });
    setPhotoPreview('');
    setErrors({});
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const shareWhatsApp = () => {
    const refText = regResult?.id ? `\n📋 Ref: CRIC-${regResult.id.toString().slice(-6).toUpperCase()}` : '';
    const text = `🏏 I just entered the *${room?.name || roomCode}* Auction Draft!\n👤 ${form.name} (${form.role})${form.gsDivision ? `\n📍 GS: ${form.gsDivision}` : ''}${form.club ? `\n🛡 ${form.club}` : ''}${refText}\n🏟 Room: ${roomCode?.toUpperCase()}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  // ── Loading state ──────────────────────────────────────────────────────────
  if (checking) return (
    <div className="min-h-screen flex items-center justify-center"
      style={{ background: 'radial-gradient(circle at 50% 35%, rgba(245,158,11,0.12), transparent 55%), #070B14' }}>
      <div className="text-center space-y-3">
        <div className="text-5xl animate-bounce">🏏</div>
        <p className="text-amber-400/80 font-mono tracking-[0.25em] text-xs uppercase">Entering Stadium...</p>
      </div>
    </div>
  );

  // ── Room not found ─────────────────────────────────────────────────────────
  if (roomErr) return (
    <div className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'radial-gradient(circle at 50% 35%, rgba(248,113,113,0.10), transparent 55%), #070B14' }}>
      <div className="max-w-sm w-full rounded-3xl p-8 border border-white/10 bg-surface/85 backdrop-blur-xl text-center space-y-4 shadow-2xl">
        <div className="text-5xl">❌</div>
        <h2 className="text-white font-display text-2xl tracking-wide">Invalid Link</h2>
        <p className="text-slate-400 text-sm">{roomErr}</p>
        <p className="text-slate-500 text-xs font-mono">Contact your auction organiser for the correct link.</p>
      </div>
    </div>
  );

  // ── Success screen (Holographic Draft Pass) ────────────────────────────────
  if (submitted) {
    const refCode = regResult?.id ? `CRIC-${regResult.id.toString().slice(-6).toUpperCase()}` : 'CRIC-DRAFT';
    return (
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
        style={{ background: 'radial-gradient(circle at 50% 20%, rgba(16,185,129,0.14), transparent 55%), #070B14' }}>
        <style>{MASS_CSS}</style>
        <ConfettiBurst />
        <Toaster position="top-center" />

        <div className="max-w-md w-full rounded-3xl pr-holo-border relative bg-surface/90 backdrop-blur-2xl overflow-hidden shadow-2xl animate-slide-up">
          <div className="relative z-10 p-6 sm:p-8 text-center space-y-5">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 font-mono text-[11px] font-bold uppercase tracking-widest">
              <Check className="w-3.5 h-3.5" /> Draft Entry Confirmed
            </div>

            <div className="space-y-1">
              <h2 className="text-white font-display text-3xl tracking-wide">
                YOU'RE IN THE <span className="text-amber-400">POOL!</span>
              </h2>
              <p className="text-slate-400 text-xs">
                Registered for <span className="text-white font-semibold">{room?.name || roomCode}</span>
              </p>
            </div>

            {/* Official Holographic Pass Card */}
            <div
              className="rounded-2xl p-4 text-left space-y-3 border border-white/10 relative overflow-hidden"
              style={{
                background: `radial-gradient(120% 100% at 90% 10%, rgba(${activeRole.glow}, 0.22), rgba(10,15,29,0.95) 70%)`,
              }}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2">
                  <img src={criczaarLogo} alt="" className="w-4 h-4 object-contain" />
                  <span className="text-[10px] font-mono uppercase tracking-widest text-slate-300 font-bold">
                    OFFICIAL DRAFT PASS
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => { navigator.clipboard.writeText(refCode); toast.success('Ref code copied!'); }}
                  className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded hover:bg-amber-500/20"
                >
                  {refCode} <Copy className="w-2.5 h-2.5" />
                </button>
              </div>

              <div className="flex items-center gap-3.5">
                <div
                  className="w-16 h-16 rounded-2xl overflow-hidden border-2 flex-shrink-0 bg-ink-950 flex items-center justify-center"
                  style={{ borderColor: activeRole.color, boxShadow: `0 0 18px rgba(${activeRole.glow},0.35)` }}
                >
                  {photoPreview ? (
                    <img src={photoPreview} alt={form.name} className="w-full h-full object-cover object-top" />
                  ) : (
                    <span className="font-display text-2xl font-bold" style={{ color: activeRole.color }}>
                      {form.name?.[0]?.toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="font-display text-xl text-white font-bold truncate">{form.name}</div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full text-white"
                      style={{ background: activeRole.color }}
                    >
                      {activeRole.icon} {form.role}
                    </span>
                    {form.gsDivision && <span className="text-xs text-sky-300 truncate">📍 {form.gsDivision}</span>}
                    {form.club && <span className="text-xs text-slate-300 truncate">🛡 {form.club}</span>}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] font-mono">
                {form.battingStyle && (
                  <div className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/5 truncate">
                    <span className="text-slate-400 text-[9px] block uppercase">Batting</span>
                    <span className="text-white font-semibold">{form.battingStyle}</span>
                  </div>
                )}
                {form.bowlingStyle && (
                  <div className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/5 truncate">
                    <span className="text-slate-400 text-[9px] block uppercase">Bowling</span>
                    <span className="text-white font-semibold">{form.bowlingStyle}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                onClick={shareWhatsApp}
                className="w-full py-3.5 rounded-xl font-bold text-xs tracking-wider uppercase text-white transition-all hover:-translate-y-0.5 flex items-center justify-center gap-2 shadow-lg"
                style={{ background: 'linear-gradient(135deg,#25D366,#128C7E)' }}
              >
                <Share2 className="w-4 h-4" /> Share Draft Pass on WhatsApp
              </button>

              <button
                onClick={resetForm}
                className="w-full py-3 rounded-xl font-display tracking-wider text-sm text-white bg-white/5 hover:bg-white/10 border border-white/15 transition-all"
              >
                ➕ Register Another Player
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Main Mass UI Registration Form (Centered Single-Column Pattern) ───────
  return (
    <div
      className="min-h-screen py-8 px-4 relative overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse 80% 45% at 50% -10%, rgba(245,158,11,0.16) 0%, transparent 65%), radial-gradient(ellipse 60% 45% at 85% 95%, rgba(99,102,241,0.14) 0%, transparent 65%), #070B14',
      }}
    >
      <style>{MASS_CSS}</style>
      <Toaster position="top-center" />

      {/* Subtle Stadium Pitch Grid Overlay */}
      <div
        className="fixed inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="max-w-lg mx-auto space-y-5 relative z-10">

        {/* Brand & Tournament Header */}
        <div className="text-center space-y-2.5 pt-1">
          <div className="inline-flex items-center gap-3 mb-1">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center p-1.5 border border-amber-400/40 shadow-glow-sm overflow-hidden"
              style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.25), rgba(10,15,29,0.95))' }}
            >
              <img src={criczaarLogo} alt="CricZaar" className="w-full h-full object-contain" />
            </div>
            <div className="text-left">
              <div className="font-display text-2xl text-white leading-none tracking-wider">
                CRIC<span className="text-amber-400">ZAAR</span>
              </div>
              <div className="text-[9px] text-amber-400/70 font-mono tracking-[0.26em] uppercase mt-0.5">
                STADIUM DRAFT PORTAL
              </div>
            </div>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl text-white tracking-wide leading-tight">
            PLAYER <span className="text-amber-400">REGISTRATION</span>
          </h1>

          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-white/10 bg-white/[0.04] backdrop-blur-md shadow-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-slate-100 font-semibold text-xs sm:text-sm">{room?.name}</span>
            <span className="text-amber-400 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold">
              {roomCode?.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Live Mini Auction Card Strip (Updates in real-time as you fill!) */}
        <div
          className="rounded-2xl p-3.5 border border-white/10 relative overflow-hidden transition-all duration-300 shadow-xl"
          style={{
            background: form.role
              ? activeRole.gradient
              : 'linear-gradient(135deg, rgba(23,30,51,0.92), rgba(10,15,29,0.96))',
            boxShadow: `0 12px 32px rgba(0,0,0,0.45), 0 0 24px rgba(${activeRole.glow}, 0.14)`,
          }}
        >
          {/* Light sweep */}
          <div
            className="absolute inset-y-0 left-0 w-24 pointer-events-none pr-sheen"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.09), transparent)' }}
          />

          <div className="relative z-10 flex items-center gap-3.5">
            {/* Interactive Photo Ring */}
            <div className="relative flex-shrink-0">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-20 h-20 rounded-2xl overflow-hidden border-2 cursor-pointer flex items-center justify-center bg-ink-950 group transition-all"
                style={{
                  borderColor: photoPreview || form.role ? activeRole.color : 'rgba(245,158,11,0.5)',
                  boxShadow: `0 0 20px rgba(${activeRole.glow}, 0.30)`,
                }}
              >
                {photoPreview ? (
                  <>
                    <img src={photoPreview} alt="preview" className="w-full h-full object-cover object-top" />
                    <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <Camera className="w-5 h-5 text-white" />
                    </div>
                  </>
                ) : (
                  <div className="text-center space-y-1">
                    <Camera className="w-6 h-6 mx-auto text-amber-400 group-hover:scale-110 transition-transform" />
                    <div className="text-[9px] font-mono text-slate-300 uppercase font-bold">Photo</div>
                  </div>
                )}
              </div>

              {photoPreview && (
                <button
                  type="button"
                  onClick={removePhoto}
                  title="Remove photo"
                  className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-ink-950 border border-white/25 text-slate-300 hover:text-red-400 flex items-center justify-center shadow"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Live Card Text */}
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[9px] font-mono uppercase tracking-widest text-amber-400 font-bold">
                  <Sparkles className="w-2.5 h-2.5" /> Live Card Preview
                </span>
                {form.role && (
                  <span
                    className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full text-white"
                    style={{ background: activeRole.color }}
                  >
                    {activeRole.icon} {form.role}
                  </span>
                )}
              </div>

              <div className="font-display text-xl text-white font-bold truncate uppercase tracking-wide">
                {form.name.trim() || 'YOUR PLAYER NAME'}
              </div>

              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-300 truncate">
                <span>{form.club.trim() ? `🛡 ${form.club.trim()}` : '🏏 Tap photo to upload'}</span>
                {form.gsDivision.trim() && <span>• 📍 {form.gsDivision.trim()}</span>}
                {form.battingStyle && <span>• {form.battingStyle.split(' ')[0]} Bat</span>}
              </div>
            </div>
          </div>

          <input
            ref={fileInputRef}
            id="photo-input"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={e => e.target.files[0] && handlePhoto(e.target.files[0])}
          />
        </div>

        {/* Main Holographic Form Card */}
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl pr-holo-border relative overflow-hidden shadow-2xl"
          style={{ background: 'rgba(14, 19, 34, 0.88)', backdropFilter: 'blur(20px)' }}
        >
          <div className="relative z-10 p-6 sm:p-7 space-y-5">

            {/* Full Name */}
            <div>
              <label className="block text-[11px] text-slate-300 font-mono uppercase tracking-widest mb-1.5 font-semibold">
                Full Name <span className="text-amber-400">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-400/70 pointer-events-none" />
                <input
                  value={form.name}
                  onChange={e => set('name', e.target.value)}
                  placeholder="Enter your full name"
                  className={`w-full rounded-xl pl-10 pr-4 py-3 text-white text-sm placeholder:text-slate-500 focus:outline-none transition-all border ${
                    errors.name
                      ? 'border-red-500 bg-red-500/10'
                      : 'border-white/10 bg-white/[0.04] focus:border-amber-400 focus:bg-white/[0.07]'
                  }`}
                />
              </div>
              {errors.name && <p className="text-red-400 text-xs mt-1 font-mono">{errors.name}</p>}
            </div>

            {/* Mass Role Cards (2x2) */}
            <div>
              <label className="block text-[11px] text-slate-300 font-mono uppercase tracking-widest mb-2 font-semibold">
                Playing Role <span className="text-amber-400">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {ROLES.map((r) => {
                  const active = form.role === r.key;
                  return (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() => set('role', r.key)}
                      className={`p-3 rounded-2xl text-left transition-all border relative overflow-hidden ${
                        active
                          ? 'text-white scale-[1.01]'
                          : 'border-white/10 text-slate-300 hover:border-white/25 bg-white/[0.03]'
                      }`}
                      style={
                        active
                          ? {
                              background: r.gradient,
                              borderColor: r.color,
                              boxShadow: `0 6px 20px rgba(${r.glow}, 0.28)`,
                            }
                          : undefined
                      }
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xl">{r.icon}</span>
                        {active && (
                          <span
                            className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] text-white font-bold"
                            style={{ background: r.color }}
                          >
                            ✓
                          </span>
                        )}
                      </div>
                      <div className="font-display text-sm font-bold mt-1.5 tracking-wide">
                        {r.key}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        {r.tag}
                      </div>
                    </button>
                  );
                })}
              </div>
              {errors.role && <p className="text-red-400 text-xs mt-1 font-mono">{errors.role}</p>}
            </div>

            {/* Batting style */}
            <div>
              <label className="block text-[11px] text-slate-300 font-mono uppercase tracking-widest mb-1.5 font-semibold">
                Batting Style
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {BAT_STYLE.map(s => {
                  const active = form.battingStyle === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => set('battingStyle', s)}
                      className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all border flex items-center justify-center gap-1.5 ${
                        active
                          ? 'border-indigo-400 text-white shadow-glow-indigo'
                          : 'border-white/10 text-slate-300 hover:border-white/25 hover:text-white bg-white/[0.03]'
                      }`}
                      style={active ? { background: 'rgba(99,102,241,0.28)' } : undefined}
                    >
                      {active && <Check className="w-3.5 h-3.5 text-indigo-300" />}
                      <span>{s}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bowling style */}
            <div>
              <label className="block text-[11px] text-slate-300 font-mono uppercase tracking-widest mb-1.5 font-semibold">
                Bowling Style
              </label>
              <div className="relative">
                <select
                  value={form.bowlingStyle}
                  onChange={e => set('bowlingStyle', e.target.value)}
                  className="w-full appearance-none rounded-xl pl-4 pr-10 py-3 text-white text-sm border border-white/10 bg-white/[0.04] focus:outline-none focus:border-amber-400 transition-all cursor-pointer"
                >
                  <option value="" style={{ background: '#121829' }}>-- Select Bowling Style --</option>
                  {BOWL_STYLE.map(s => (
                    <option key={s} value={s} style={{ background: '#121829' }}>{s}</option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Club */}
            <div>
              <label className="block text-[11px] text-slate-300 font-mono uppercase tracking-widest mb-1.5 font-semibold">
                Club / Team
              </label>
              <div className="relative">
                <Shield className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-400/70 pointer-events-none" />
                <input
                  value={form.club}
                  onChange={e => set('club', e.target.value)}
                  placeholder="Your club or local team name"
                  className="w-full rounded-xl pl-10 pr-4 py-3 text-white text-sm placeholder:text-slate-500 border border-white/10 bg-white/[0.04] focus:outline-none focus:border-amber-400 focus:bg-white/[0.07] transition-all"
                />
              </div>
            </div>

            {/* Phone & GS Division */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] text-slate-300 font-mono uppercase tracking-widest mb-1.5 font-semibold">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-400/70 pointer-events-none" />
                  <input
                    value={form.phone}
                    onChange={e => set('phone', e.target.value)}
                    type="tel"
                    placeholder="e.g. 9876543210"
                    className={`w-full rounded-xl pl-10 pr-4 py-3 text-white text-sm placeholder:text-slate-500 focus:outline-none transition-all border ${
                      errors.phone
                        ? 'border-red-500 bg-red-500/10'
                        : 'border-white/10 bg-white/[0.04] focus:border-amber-400 focus:bg-white/[0.07]'
                    }`}
                  />
                </div>
                {errors.phone && <p className="text-red-400 text-xs mt-1 font-mono">{errors.phone}</p>}
              </div>

              <div>
                <label className="block text-[11px] text-slate-300 font-mono uppercase tracking-widest mb-1.5 font-semibold">
                  GS Division <span className="text-amber-400">*</span>
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-sky-400/70 pointer-events-none" />
                  <input
                    value={form.gsDivision}
                    onChange={e => set('gsDivision', e.target.value)}
                    type="text"
                    placeholder="e.g. J/2**"
                    className={`w-full rounded-xl pl-10 pr-4 py-3 text-white text-sm placeholder:text-slate-500 focus:outline-none transition-all border ${
                      errors.gsDivision
                        ? 'border-red-500 bg-red-500/10'
                        : 'border-white/10 bg-white/[0.04] focus:border-amber-400 focus:bg-white/[0.07]'
                    }`}
                  />
                </div>
                {errors.gsDivision && <p className="text-red-400 text-xs mt-1 font-mono">{errors.gsDivision}</p>}
              </div>
            </div>

            {/* Mass Submit CTA */}
            <button
              type="submit"
              disabled={loading}
              className="relative overflow-hidden w-full py-4 rounded-2xl font-display tracking-widest text-ink-950 text-base font-extrabold transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed shadow-glow mt-2"
              style={{ background: loading ? '#475569' : 'linear-gradient(135deg,#FCD34D 0%,#F59E0B 100%)' }}
            >
              <span
                className="absolute inset-y-0 left-0 w-24 pointer-events-none pr-sheen"
                style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)' }}
              />
              <span className="relative z-10">
                {loading ? '⏳ ENTERING AUCTION...' : '🏏 REGISTER FOR AUCTION'}
              </span>
            </button>

            <p className="text-center text-slate-400 text-[11px] font-mono">
              Reviewed by the auction organiser before entering the live bidding pool.
            </p>
          </div>
        </form>

        <p className="text-center text-slate-500 text-xs font-mono pb-6 flex items-center justify-center gap-1.5">
          <img src={criczaarLogo} alt="" className="w-4 h-4 object-contain inline-block opacity-60" />
          Powered by CricZaar Auction Platform
        </p>
      </div>
    </div>
  );
}
