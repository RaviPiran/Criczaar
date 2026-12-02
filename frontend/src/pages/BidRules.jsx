import React, { useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  Sliders,
  Timer,
  Gavel,
  Coins,
  ShieldCheck,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import API from '../utils/api';
import CricBg from '../components/CricBg';

const DEFAULT_RULES = {
  basePrice: 100,
  bidIncrement: 10,
  timerSeconds: 30,
  rtmCards: 2,
  bidBonusRules: [
    { minBid: 100, maxBid: 250, bonusPoints: 10, label: 'Silver' },
    { minBid: 250, maxBid: 500, bonusPoints: 25, label: 'Gold' },
    { minBid: 500, maxBid: 1000, bonusPoints: 50, label: 'Platinum' },
  ],
};

const TIER_PALETTE = [
  { color: '#94A3B8', bg: 'rgba(148,163,184,0.12)', border: 'rgba(148,163,184,0.30)' },
  { color: '#F59E0B', bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.35)' },
  { color: '#38BDF8', bg: 'rgba(56,189,248,0.12)', border: 'rgba(56,189,248,0.35)' },
  { color: '#A855F7', bg: 'rgba(168,85,247,0.12)', border: 'rgba(168,85,247,0.35)' },
  { color: '#10B981', bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.35)' },
  { color: '#F43F5E', bg: 'rgba(244,63,94,0.12)', border: 'rgba(244,63,94,0.35)' },
];

function getTierTheme(label = '', index = 0) {
  const l = label.toLowerCase();
  if (l.includes('silver')) return TIER_PALETTE[0];
  if (l.includes('gold')) return TIER_PALETTE[1];
  if (l.includes('plat')) return TIER_PALETTE[2];
  if (l.includes('diam') || l.includes('elite')) return TIER_PALETTE[3];
  return TIER_PALETTE[index % TIER_PALETTE.length];
}

export default function BidRules() {
  const { state, dispatch } = useAuction();
  const { room } = state;

  const initialRules = room?.rules || DEFAULT_RULES;
  const [rules, setRules] = useState(initialRules);
  const [saving, setSaving] = useState(false);
  const [simPrice, setSimPrice] = useState(300);

  const isDirty = useMemo(
    () => JSON.stringify(rules) !== JSON.stringify(room?.rules || DEFAULT_RULES),
    [rules, room?.rules]
  );

  const upd = (k, v) => setRules((r) => ({ ...r, [k]: v }));

  const updBonus = (i, k, v) =>
    setRules((r) => {
      const arr = [...(r.bidBonusRules || [])];
      if (k === 'label') {
        arr[i] = { ...arr[i], label: v };
      } else if (k === 'bidIncrement') {
        arr[i] = { ...arr[i], bidIncrement: v === '' ? '' : parseFloat(v) || 0 };
      } else {
        arr[i] = { ...arr[i], [k]: parseFloat(v) || 0 };
      }
      return { ...r, bidBonusRules: arr };
    });

  const addBonus = () =>
    setRules((r) => {
      const existing = r.bidBonusRules || [];
      const lastMax = existing.length > 0 ? existing[existing.length - 1].maxBid || 0 : r.basePrice || 100;
      return {
        ...r,
        bidBonusRules: [
          ...existing,
          {
            minBid: lastMax,
            maxBid: lastMax + 250,
            bonusPoints: 15,
            bidIncrement: r.bidIncrement || 10,
            label: `Tier ${existing.length + 1}`,
          },
        ],
      };
    });

  const removeBonus = (i) =>
    setRules((r) => ({
      ...r,
      bidBonusRules: (r.bidBonusRules || []).filter((_, idx) => idx !== i),
    }));

  const resetRules = () => {
    setRules(room?.rules || DEFAULT_RULES);
    toast.success('Reverted changes');
  };

  const save = async () => {
    if (!room) return toast.error('No active room');
    setSaving(true);
    try {
      const { data } = await API.patch(`/rooms/${room._id}/rules`, { rules });
      dispatch({ type: 'SET_ROOM', payload: { ...room, rules: data.data.rules } });
      toast.success('Rules saved!');
    } catch {
      toast.error('Failed to save rules');
    }
    setSaving(false);
  };

  const matchedTierIndex = useMemo(() => {
    const tiers = rules.bidBonusRules || [];
    return tiers.findIndex((t) => simPrice >= (t.minBid || 0) && simPrice <= (t.maxBid || 0));
  }, [rules.bidBonusRules, simPrice]);

  const matchedTier =
    matchedTierIndex >= 0 ? (rules.bidBonusRules || [])[matchedTierIndex] : null;
  const effectiveIncrement =
    matchedTier && matchedTier.bidIncrement !== '' && matchedTier.bidIncrement != null
      ? matchedTier.bidIncrement
      : rules.bidIncrement;

  const coreCards = [
    {
      k: 'basePrice',
      label: 'Base Price',
      unit: 'pts',
      icon: Coins,
      color: '#F59E0B',
      step: 10,
      min: 0.1,
      presets: [50, 100, 200, 500],
    },
    {
      k: 'bidIncrement',
      label: 'Default Step',
      unit: 'pts',
      icon: TrendingUp,
      color: '#6366F1',
      step: 5,
      min: 0.1,
      presets: [5, 10, 25, 50],
    },
    {
      k: 'timerSeconds',
      label: 'Clock Timer',
      unit: 'sec',
      icon: Timer,
      color: '#38BDF8',
      step: 5,
      min: 5,
      presets: [15, 30, 45, 60],
    },
    {
      k: 'rtmCards',
      label: 'RTM Cards',
      unit: '/ team',
      icon: ShieldCheck,
      color: '#10B981',
      step: 1,
      min: 0,
      presets: [0, 1, 2, 3],
    },
  ];

  const tiers = rules.bidBonusRules || [];
  const maxTierSpan = Math.max(100, ...tiers.map((t) => Number(t.maxBid) || 0));

  return (
    <CricBg className="min-h-[calc(100vh-64px)] flex flex-col">
      <div className="p-5 flex-1 flex flex-col gap-5 animate-fade-in">
        {/* Compact Command Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Sliders className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="font-display text-2xl text-slate-900 tracking-wide">Bid Rules</h2>
              {isDirty && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-400">
                  Unsaved
                </span>
              )}
              {!room && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-red-400">
                  No active room
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isDirty && (
              <button onClick={resetRules} className="btn-ghost px-3.5 py-2 text-xs">
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            )}
            <button onClick={save} disabled={saving || !room} className="btn-primary px-5 py-2 text-sm">
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Rules'}
            </button>
          </div>
        </div>

        {/* Core Auction Mechanics — 4 Dials */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {coreCards.map(({ k, label, unit, icon: Icon, color, step, min, presets }) => (
            <div
              key={k}
              className="relative rounded-2xl bg-[#121829]/90 backdrop-blur-md border border-white/[0.08] px-4 py-3.5 overflow-hidden"
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center border flex-shrink-0"
                    style={{ background: `${color}18`, borderColor: `${color}40`, color }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800 truncate">{label}</span>
                </div>
                <span className="text-[10px] font-mono text-slate-400 uppercase">{unit}</span>
              </div>

              <div className="flex items-center gap-1.5 mb-2.5">
                <button
                  type="button"
                  onClick={() => upd(k, Math.max(min, Number(((rules[k] || 0) - step).toFixed(2))))}
                  className="w-8 h-9 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-slate-700 font-bold text-sm flex items-center justify-center transition-colors flex-shrink-0"
                >
                  −
                </button>
                <input
                  className="input text-center font-orbitron text-lg font-bold py-1.5 px-2"
                  type="number"
                  step={step}
                  min={min}
                  value={rules[k]}
                  onChange={(e) => upd(k, parseFloat(e.target.value) || 0)}
                />
                <button
                  type="button"
                  onClick={() => upd(k, Number(((rules[k] || 0) + step).toFixed(2)))}
                  className="w-8 h-9 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-slate-700 font-bold text-sm flex items-center justify-center transition-colors flex-shrink-0"
                >
                  +
                </button>
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {presets.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => upd(k, p)}
                    className={`flex-1 py-1 rounded-md text-[11px] font-mono transition-colors border ${
                      Number(rules[k]) === p
                        ? 'font-bold'
                        : 'bg-white/[0.02] border-white/[0.06] text-slate-400 hover:text-slate-700'
                    }`}
                    style={
                      Number(rules[k]) === p
                        ? { background: `${color}22`, borderColor: `${color}55`, color }
                        : undefined
                    }
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Main Split: Bonus Tiers Ladder (Left) + Live Bid Simulator (Right) — fills full remaining height */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch flex-1">
          {/* Bid Bonus Point Tiers */}
          <div className="xl:col-span-8 rounded-2xl bg-[#121829]/90 backdrop-blur-md border border-white/[0.08] p-6 flex flex-col gap-4 shadow-lg h-full">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <h3 className="font-display text-xl text-slate-900 tracking-wide">
                  Bid Bonus Point Tiers
                </h3>
                <span className="text-xs font-mono text-slate-400 hidden sm:inline">
                  · {tiers.length} tiers
                </span>
              </div>
              <button className="btn-blue px-4 py-2 text-xs" onClick={addBonus}>
                <Plus className="w-4 h-4" /> Add Tier
              </button>
            </div>

            {/* Price Spectrum Bar */}
            {tiers.length > 0 && (
              <div className="rounded-xl bg-[#0A0F1D]/80 border border-white/[0.06] px-4 py-3 flex flex-col gap-2">
                <div className="flex h-2.5 rounded-full overflow-hidden bg-white/[0.04] gap-0.5">
                  {tiers.map((t, i) => {
                    const theme = getTierTheme(t.label, i);
                    const span = Math.max(0, (Number(t.maxBid) || 0) - (Number(t.minBid) || 0));
                    const widthPct = Math.max(8, Math.round((span / maxTierSpan) * 100));
                    return (
                      <div
                        key={i}
                        title={`${t.label}: ${t.minBid} – ${t.maxBid} (+${t.bonusPoints} pts)`}
                        className="h-full rounded-sm transition-all duration-300"
                        style={{ width: `${widthPct}%`, background: theme.color }}
                      />
                    );
                  })}
                </div>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex flex-wrap gap-4">
                    {tiers.map((t, i) => {
                      const theme = getTierTheme(t.label, i);
                      return (
                        <div key={i} className="flex items-center gap-1.5 text-xs text-slate-600">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ background: theme.color }} />
                          <span className="font-medium">{t.label || `Tier ${i + 1}`}</span>
                          <span className="font-mono text-slate-400 text-[11px]">
                            ({t.minBid}–{t.maxBid})
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    Max {maxTierSpan.toLocaleString()}
                  </span>
                </div>
              </div>
            )}

            {/* Column Headers (desktop) */}
            {tiers.length > 0 && (
              <div className="hidden md:grid grid-cols-12 gap-3 px-4 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                <div className="col-span-3">Tier Name</div>
                <div className="col-span-2">Min Bid</div>
                <div className="col-span-2">Max Bid</div>
                <div className="col-span-2">Bonus Pts</div>
                <div className="col-span-2">Step</div>
                <div className="col-span-1 text-right">Del</div>
              </div>
            )}

            {/* Single-Row Tier Strips — evenly fills remaining height */}
            <div className="flex-1 flex flex-col justify-between gap-3">
              {tiers.map((rule, i) => {
                const theme = getTierTheme(rule.label, i);
                return (
                  <div
                    key={i}
                    className="rounded-xl px-4 py-3 border transition-all bg-[#0A0F1D]/60 hover:bg-[#0A0F1D]/85 grid grid-cols-2 md:grid-cols-12 gap-3 items-center flex-1"
                    style={{ borderColor: theme.border }}
                  >
                    <div className="col-span-2 md:col-span-3 flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ background: theme.color, boxShadow: `0 0 8px ${theme.color}` }}
                      />
                      <input
                        className="input py-2 px-3 text-sm font-semibold"
                        value={rule.label}
                        onChange={(e) => updBonus(i, 'label', e.target.value)}
                        placeholder="Tier Name"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <input
                        className="input font-orbitron text-sm py-2 px-3"
                        type="number"
                        step="0.5"
                        value={rule.minBid}
                        onChange={(e) => updBonus(i, 'minBid', e.target.value)}
                        title="Min Bid"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <input
                        className="input font-orbitron text-sm py-2 px-3"
                        type="number"
                        step="0.5"
                        value={rule.maxBid}
                        onChange={(e) => updBonus(i, 'maxBid', e.target.value)}
                        title="Max Bid"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <input
                        className="input font-orbitron text-sm py-2 px-3 text-emerald-400 font-semibold"
                        type="number"
                        value={rule.bonusPoints}
                        onChange={(e) => updBonus(i, 'bonusPoints', e.target.value)}
                        title="Bonus Points"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <input
                        className="input font-orbitron text-sm py-2 px-3"
                        type="number"
                        step="0.5"
                        value={rule.bidIncrement ?? ''}
                        placeholder={String(rules.bidIncrement)}
                        onChange={(e) => updBonus(i, 'bidIncrement', e.target.value)}
                        title="Bid Increment Override"
                      />
                    </div>

                    <div className="col-span-2 md:col-span-1 flex justify-end">
                      <button
                        onClick={() => removeBonus(i)}
                        title="Remove tier"
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {tiers.length === 0 && (
                <div className="flex-1 flex flex-col items-center justify-center py-10 text-slate-400 border border-dashed border-white/[0.12] rounded-xl bg-white/[0.02]">
                  <p className="text-sm">No bonus tiers configured. Click &ldquo;+ Add Tier&rdquo; to create one.</p>
                </div>
              )}
            </div>
          </div>

          {/* Live Bid Rule Simulator + Active Rules Snapshot */}
          <div className="xl:col-span-4 rounded-2xl bg-[#121829]/90 backdrop-blur-md border border-white/[0.08] p-6 flex flex-col justify-between gap-4 shadow-lg h-full">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg text-slate-900 tracking-wide">
                      Live Rule Simulator
                    </h3>
                    <p className="text-xs text-slate-400">Test any winning bid</p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#0A0F1D]/80 border border-white/[0.07] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    Test Bid
                  </span>
                  <input
                    type="number"
                    value={simPrice}
                    onChange={(e) => setSimPrice(Number(e.target.value) || 0)}
                    className="input font-orbitron text-sm font-bold text-amber-400 py-1.5 px-3 w-28 text-right"
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1000, maxTierSpan)}
                  step={5}
                  value={simPrice}
                  onChange={(e) => setSimPrice(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  {[rules.basePrice || 100, 250, 500, 1000, 2500].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setSimPrice(v)}
                      className={`flex-1 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                        simPrice === v
                          ? 'bg-amber-500/20 border-amber-500/40 text-amber-400 font-bold'
                          : 'bg-white/[0.02] border-white/[0.06] text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3 text-center">
                  <div className="text-[10px] font-mono uppercase text-slate-400 mb-1">Tier</div>
                  {matchedTier ? (
                    <span
                      className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border inline-block truncate max-w-full"
                      style={{
                        background: getTierTheme(matchedTier.label, matchedTierIndex).bg,
                        borderColor: getTierTheme(matchedTier.label, matchedTierIndex).border,
                        color: getTierTheme(matchedTier.label, matchedTierIndex).color,
                      }}
                    >
                      {matchedTier.label || `T${matchedTierIndex + 1}`}
                    </span>
                  ) : (
                    <span className="text-xs font-mono text-slate-500">—</span>
                  )}
                </div>

                <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3 text-center">
                  <div className="text-[10px] font-mono uppercase text-slate-400 mb-1">Bonus</div>
                  <div className="font-orbitron text-base font-bold text-emerald-400">
                    +{matchedTier ? matchedTier.bonusPoints || 0 : 0}
                  </div>
                </div>

                <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3 text-center">
                  <div className="text-[10px] font-mono uppercase text-slate-400 mb-1">Next Step</div>
                  <div className="font-orbitron text-base font-bold text-sky-400">
                    +{effectiveIncrement}
                  </div>
                </div>
              </div>
            </div>

            {/* Active Rules Snapshot — anchored to bottom edge */}
            <div className="rounded-xl bg-[#0A0F1D]/65 border border-white/[0.06] p-4 space-y-2.5 mt-auto">
              <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                <Gavel className="w-3.5 h-3.5 text-indigo-400" /> Active Rules Snapshot
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center justify-between bg-white/[0.025] rounded-lg px-3 py-2">
                  <span className="text-slate-400">Next Bid</span>
                  <span className="font-orbitron font-bold text-slate-800">
                    {(simPrice + (Number(effectiveIncrement) || 0)).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between bg-white/[0.025] rounded-lg px-3 py-2">
                  <span className="text-slate-400">Clock</span>
                  <span className="font-orbitron font-bold text-sky-400">{rules.timerSeconds}s</span>
                </div>
                <div className="flex items-center justify-between bg-white/[0.025] rounded-lg px-3 py-2">
                  <span className="text-slate-400">RTM Cards</span>
                  <span className="font-orbitron font-bold text-emerald-400">{rules.rtmCards}</span>
                </div>
                <div className="flex items-center justify-between bg-white/[0.025] rounded-lg px-3 py-2">
                  <span className="text-slate-400">Tiers</span>
                  <span className="font-orbitron font-bold text-indigo-400">{tiers.length}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CricBg>
  );
}
