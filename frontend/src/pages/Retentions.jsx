import React, { useState, useMemo } from 'react';
import { useAuction } from '../context/AuctionContext';
import { retainPlayerAPI, releaseRetention, getFullRoom } from '../utils/api';
import toast from 'react-hot-toast';
import CricBg from '../components/CricBg';
import { useNavigate } from 'react-router-dom';
import {
  Lock,
  Unlock,
  Shield,
  Users,
  TrendingUp,
  Search,
  Sparkles,
  Check,
  AlertTriangle,
  ArrowRight,
  Coins,
} from 'lucide-react';

const ROLE_ICON = {
  'Batsman': '🏏',
  'Bowler': '⚾',
  'All-rounder': '⭐',
  'All-Rounder': '⭐',
  'Wicket-keeper': '🧤',
  'Wicket-Keeper': '🧤',
};

export default function Retentions() {
  const { state, dispatch } = useAuction();
  const { room, teams = [], players = [] } = state;
  const navigate = useNavigate();

  const [form, setForm]           = useState({ teamId: '', playerId: '', price: '' });
  const [loading, setLoading]     = useState(false);
  const [releasing, setReleasing] = useState(null);
  const [playerSearch, setPlayerSearch] = useState('');
  const [teamFilter, setTeamFilter]     = useState('ALL');
  const [vaultSearch, setVaultSearch]   = useState('');

  const availablePlayers = useMemo(
    () => players.filter(p => p.status === 'remaining' && !p.isRetained),
    [players]
  );

  const retainedPlayers = useMemo(
    () => players.filter(p => p.status === 'retained' || p.isRetained === true),
    [players]
  );

  const totalLockedPurse = useMemo(
    () => retainedPlayers.reduce((sum, p) => sum + (p.retainPrice ?? p.soldPrice ?? 0), 0),
    [retainedPlayers]
  );

  const filteredAvailablePlayers = useMemo(() => {
    const q = playerSearch.trim().toLowerCase();
    if (!q) return availablePlayers;
    return availablePlayers.filter(
      p => (p.name || '').toLowerCase().includes(q) || (p.role || '').toLowerCase().includes(q)
    );
  }, [availablePlayers, playerSearch]);

  const filteredRetainedPlayers = useMemo(() => {
    const q = vaultSearch.trim().toLowerCase();
    return retainedPlayers.filter(p => {
      const teamId = p.retainedBy?._id || p.retainedBy || p.soldTo?._id || p.soldTo;
      const matchesTeam = teamFilter === 'ALL' || teamId === teamFilter;
      const matchesSearch =
        !q ||
        (p.name || '').toLowerCase().includes(q) ||
        (p.role || '').toLowerCase().includes(q) ||
        (p.club || '').toLowerCase().includes(q);
      return matchesTeam && matchesSearch;
    });
  }, [retainedPlayers, teamFilter, vaultSearch]);

  const handlePlayerChange = (playerId) => {
    const player = players.find(p => p._id === playerId);
    setForm(f => ({
      ...f,
      playerId,
      price: player ? String(player.basePrice ?? 0.5) : f.price,
    }));
  };

  const reload = async () => {
    if (!room?._id) return;
    try {
      const { data } = await getFullRoom(room._id);
      dispatch({ type: 'SET_FULL_DATA', payload: data.data });
    } catch { /* silent */ }
  };

  const handleRetain = async () => {
    if (!form.teamId)   return toast.error('Select a franchise team');
    if (!form.playerId) return toast.error('Select a player to retain');
    if (!room)          return toast.error('No active room');

    const price = parseFloat(form.price);
    if (isNaN(price) || price < 0) return toast.error('Enter a valid retain price');

    const team   = teams.find(t => t._id === form.teamId);
    const player = players.find(p => p._id === form.playerId);

    if (team && price > (team.budgetLeft ?? 0)) {
      return toast.error(`❌ ${team.name} only has ${team.budgetLeft} pts left — can't retain at ${price} pts`);
    }

    if (player && player.status !== 'remaining') {
      return toast.error(`${player.name} is no longer available (status: ${player.status})`);
    }

    dispatch({
      type: 'RETAIN_PLAYER',
      payload: { playerId: form.playerId, teamId: form.teamId, price },
    });
    setForm({ teamId: '', playerId: '', price: '' });
    setPlayerSearch('');

    setLoading(true);
    try {
      await retainPlayerAPI(room._id, {
        teamId:      form.teamId,
        playerId:    form.playerId,
        retainPrice: price,
      });
      toast.success(`🔒 ${player?.name || 'Player'} retained!`);
      await reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to retain player');
      await reload();
    }
    setLoading(false);
  };

  const handleRelease = async (player) => {
    if (!window.confirm(`Release ${player.name} back to auction pool?`)) return;
    setReleasing(player._id);
    try {
      await releaseRetention(room._id, player._id);
      toast.success(`🔓 ${player.name} released back to pool`);
      await reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to release');
    }
    setReleasing(null);
  };

  const selectedTeam   = teams.find(t => t._id === form.teamId);
  const selectedPlayer = players.find(p => p._id === form.playerId);
  const budgetLeft     = selectedTeam?.budgetLeft ?? 0;
  const retainPrice    = parseFloat(form.price) || 0;
  const budgetAfter    = Math.max(0, budgetLeft - retainPrice);
  const budgetOk       = !form.teamId || retainPrice <= budgetLeft;

  if (!room) {
    return (
      <CricBg>
        <div className="p-6 text-center text-slate-400 min-h-full flex flex-col items-center justify-center gap-4">
          <div className="text-6xl opacity-30">🔒</div>
          <p>No active room.</p>
          <button onClick={() => navigate('/tournaments')} className="btn-primary px-5 py-2">
            ← Go to Tournaments
          </button>
        </div>
      </CricBg>
    );
  }

  return (
    <CricBg>
      <div className="p-6 w-full space-y-7 animate-fade-in">

        {/* ── WAR ROOM HERO HEADER ──────────────────────────────────────────── */}
        <div
          className="rounded-3xl border border-white/10 p-6 relative overflow-hidden"
          style={{
            background:
              'radial-gradient(90% 120% at 90% 0%, rgba(99,102,241,0.18) 0%, transparent 60%), radial-gradient(80% 100% at 10% 100%, rgba(245,158,11,0.14) 0%, transparent 60%), rgba(18,24,41,0.85)',
          }}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-400/35 text-indigo-300 text-[10px] font-mono font-bold uppercase tracking-widest">
                  <Sparkles className="w-3 h-3" /> Pre-Auction Vault
                </span>
                <span className="text-[11px] font-mono text-slate-400 bg-white/5 px-2.5 py-0.5 rounded-full border border-white/10">
                  {room.name} · {room.code}
                </span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl text-white tracking-wide">
                🔒 FRANCHISE <span className="text-amber-400">RETENTIONS</span>
              </h2>
              <p className="text-slate-400 text-xs sm:text-sm max-w-xl">
                Lock marquee players into franchise squads before the gavel drops. Purse deductions apply immediately.
              </p>
            </div>
          </div>

          {/* Telemetry KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-white/10 relative z-10">
            <div className="rounded-2xl bg-black/25 border border-indigo-500/25 p-3.5">
              <div className="flex items-center justify-between text-indigo-400 text-[10px] font-mono uppercase">
                <span>Retained</span>
                <Lock className="w-3.5 h-3.5" />
              </div>
              <div className="font-orbitron text-2xl font-extrabold text-white mt-1">{retainedPlayers.length}</div>
            </div>

            <div className="rounded-2xl bg-black/25 border border-amber-500/25 p-3.5">
              <div className="flex items-center justify-between text-amber-400 text-[10px] font-mono uppercase">
                <span>Purse Locked</span>
                <Coins className="w-3.5 h-3.5" />
              </div>
              <div className="font-orbitron text-2xl font-extrabold text-amber-400 mt-1">
                {Math.round(totalLockedPurse)} <span className="text-xs font-normal text-amber-300/70">pts</span>
              </div>
            </div>

            <div className="rounded-2xl bg-black/25 border border-emerald-500/25 p-3.5">
              <div className="flex items-center justify-between text-emerald-400 text-[10px] font-mono uppercase">
                <span>Available Pool</span>
                <Users className="w-3.5 h-3.5" />
              </div>
              <div className="font-orbitron text-2xl font-extrabold text-white mt-1">{availablePlayers.length}</div>
            </div>

            <div className="rounded-2xl bg-black/25 border border-white/10 p-3.5">
              <div className="flex items-center justify-between text-slate-300 text-[10px] font-mono uppercase">
                <span>Franchises</span>
                <Shield className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <div className="font-orbitron text-2xl font-extrabold text-white mt-1">{teams.length}</div>
            </div>
          </div>
        </div>

        {/* ── LOCK-IN RETENTION CONSOLE ──────────────────────────────────────── */}
        <div className="rounded-3xl border border-amber-500/25 bg-surface-hi/80 backdrop-blur-xl overflow-hidden shadow-xl">
          <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-indigo-500 to-amber-500" />
          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-mono text-xs tracking-widest uppercase text-amber-400 font-bold flex items-center gap-2">
                <Lock className="w-3.5 h-3.5" /> Lock-In Retention Console
              </h3>
              {selectedTeam && selectedPlayer && (
                <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 rounded-full">
                  Ready to lock
                </span>
              )}
            </div>

            {availablePlayers.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-sm border border-dashed border-white/15 rounded-2xl bg-black/20">
                No available players to retain. All players are already retained or sold.
              </div>
            ) : (
              <div className="space-y-5">
                {/* Step 1: Visual Team Picker */}
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-2">
                    1. Select Franchise
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                    {teams.map(t => {
                      const active = form.teamId === t._id;
                      const tColor = t.color || '#F59E0B';
                      return (
                        <button
                          key={t._id}
                          type="button"
                          onClick={() => setForm(f => ({ ...f, teamId: t._id }))}
                          className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 relative ${
                            active
                              ? 'bg-white/10 scale-[1.01]'
                              : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                          }`}
                          style={
                            active
                              ? { borderColor: tColor, boxShadow: `0 0 18px ${tColor}33` }
                              : undefined
                          }
                        >
                          <div
                            className="w-9 h-9 rounded-xl overflow-hidden border flex-shrink-0 flex items-center justify-center bg-ink-950 text-sm font-bold"
                            style={{ borderColor: tColor, color: tColor }}
                          >
                            {t.logo ? (
                              <img src={t.logo} alt={t.name} className="w-full h-full object-cover" />
                            ) : (
                              t.name?.[0]
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-white truncate">{t.name}</div>
                            <div className="text-[10px] font-mono text-emerald-400 truncate">
                              {(t.budgetLeft ?? 0).toFixed(1)} pts left
                            </div>
                          </div>
                          {active && (
                            <Check className="w-3.5 h-3.5 flex-shrink-0" style={{ color: tColor }} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 2 & 3: Player Picker + Retain Price + Live Preview */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
                  {/* Player Picker with quick search */}
                  <div className="lg:col-span-5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                        2. Select Player ({filteredAvailablePlayers.length})
                      </label>
                    </div>
                    <div className="relative mb-2">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={playerSearch}
                        onChange={(e) => setPlayerSearch(e.target.value)}
                        placeholder="Filter player name or role..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-black/30 border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60"
                      />
                    </div>
                    <select
                      className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-white/5 border border-white/15 text-white focus:outline-none focus:border-amber-400"
                      value={form.playerId}
                      onChange={e => handlePlayerChange(e.target.value)}
                    >
                      <option value="" style={{ background: '#121829' }}>-- Choose Player --</option>
                      {filteredAvailablePlayers.map(p => (
                        <option key={p._id} value={p._id} style={{ background: '#121829' }}>
                          {p.name} {p.role ? `(${p.role})` : ''} — Base {p.basePrice} pts
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Retain Price + Budget Impact */}
                  <div className="lg:col-span-4 space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400">
                      3. Retain Price (pts)
                    </label>
                    <input
                      className={`w-full rounded-xl px-3.5 py-2.5 text-sm font-mono bg-white/5 border text-white focus:outline-none ${
                        !budgetOk && form.price
                          ? 'border-red-500 bg-red-500/10'
                          : 'border-white/15 focus:border-amber-400'
                      }`}
                      type="number"
                      step="0.5"
                      min="0"
                      value={form.price}
                      onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                      placeholder="Enter retain price (pts)"
                    />
                    {selectedTeam && (
                      <div className="text-[11px] font-mono flex items-center gap-1.5 pt-0.5">
                        {budgetOk ? (
                          <span className="text-emerald-400 flex items-center gap-1">
                            Purse: {budgetLeft.toFixed(1)} <ArrowRight className="w-3 h-3" /> {budgetAfter.toFixed(1)} pts
                          </span>
                        ) : (
                          <span className="text-red-400 flex items-center gap-1 font-bold">
                            <AlertTriangle className="w-3.5 h-3.5" /> Exceeds {budgetLeft.toFixed(1)} pts budget!
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Lock Button */}
                  <div className="lg:col-span-3">
                    <button
                      type="button"
                      onClick={handleRetain}
                      disabled={loading || !form.teamId || !form.playerId || !form.price || !budgetOk}
                      className="w-full py-3 px-5 rounded-xl font-display tracking-wider text-sm font-extrabold text-ink-950 transition-all hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed shadow-glow-sm flex items-center justify-center gap-2"
                      style={{ background: 'linear-gradient(135deg, #FBBF24, #F59E0B)' }}
                    >
                      <Lock className="w-4 h-4" />
                      {loading ? 'Locking...' : 'Lock Retention'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── RETAINED PLAYERS VAULT GRID ─────────────────────────────────────── */}
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <h3 className="font-mono text-xs tracking-widest uppercase text-indigo-300 font-bold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-400" />
              Retained Players Vault ({filteredRetainedPlayers.length})
            </h3>

            {retainedPlayers.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={vaultSearch}
                    onChange={(e) => setVaultSearch(e.target.value)}
                    placeholder="Search retained..."
                    className="pl-9 pr-3 py-1.5 rounded-xl text-xs bg-white/5 border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <select
                  value={teamFilter}
                  onChange={(e) => setTeamFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl text-xs font-mono bg-white/5 border border-white/10 text-slate-200 focus:outline-none focus:border-indigo-400"
                >
                  <option value="ALL">All Teams</option>
                  {teams.map(t => (
                    <option key={t._id} value={t._id}>{t.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {filteredRetainedPlayers.length === 0 ? (
            <div className="text-center py-14 text-slate-400 border border-dashed border-white/15 rounded-2xl bg-white/[0.03]">
              <div className="text-4xl mb-3 opacity-35">🔒</div>
              <p className="font-display text-lg text-white/70">
                {retainedPlayers.length === 0 ? 'No retentions locked yet.' : 'No matching retentions found.'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Use the Lock-In Console above to retain players to their franchises.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRetainedPlayers.map(p => {
                const team = teams.find(t =>
                  t._id === (p.retainedBy?._id || p.retainedBy) ||
                  t._id === (p.soldTo?._id || p.soldTo)
                );
                const tColor = team?.color || '#6366F1';
                const priceVal = p.retainPrice ?? p.soldPrice ?? 0;

                return (
                  <div
                    key={p._id}
                    className="rounded-2xl border border-white/10 bg-surface-hi/80 overflow-hidden flex flex-col justify-between transition-all hover:-translate-y-0.5 hover:border-white/25 shadow-lg"
                  >
                    {/* Franchise Color Bar */}
                    <div className="h-1.5 w-full" style={{ background: `linear-gradient(90deg, ${tColor}, #F59E0B)` }} />

                    {/* Top Franchise Strip */}
                    <div className="px-4 py-2.5 bg-black/25 border-b border-white/5 flex items-center justify-between gap-2">
                      {team ? (
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className="w-6 h-6 rounded-lg overflow-hidden border flex-shrink-0 flex items-center justify-center bg-ink-950 text-[11px] font-bold"
                            style={{ borderColor: tColor, color: tColor }}
                          >
                            {team.logo ? (
                              <img src={team.logo} alt={team.name} className="w-full h-full object-cover" />
                            ) : (
                              team.name?.[0]
                            )}
                          </div>
                          <span className="text-xs font-bold text-white truncate">{team.name}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500 italic">Unknown team</span>
                      )}

                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 flex-shrink-0">
                        <Lock className="w-2.5 h-2.5" /> RETAINED
                      </span>
                    </div>

                    {/* Player Showcase */}
                    <div className="p-4 flex items-center gap-3.5 flex-1">
                      <div
                        className="w-16 h-16 rounded-2xl overflow-hidden border-2 flex-shrink-0 bg-ink-950 flex items-center justify-center"
                        style={{ borderColor: tColor, boxShadow: `0 0 18px ${tColor}30` }}
                      >
                        {p.photo ? (
                          <img src={p.photo} alt={p.name} className="w-full h-full object-cover object-top" />
                        ) : (
                          <span className="font-display text-2xl font-bold" style={{ color: tColor }}>
                            {p.name?.[0]}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <h4 className="font-display text-lg text-white font-bold truncate">{p.name}</h4>
                        <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400">
                          {p.role && (
                            <span className="font-mono text-[11px] text-slate-300">
                              {ROLE_ICON[p.role] || '🏏'} {p.role}
                            </span>
                          )}
                          {p.club && <span className="truncate">· {p.club}</span>}
                        </div>
                      </div>
                    </div>

                    {/* Footer: Price & Release */}
                    <div className="px-4 py-2.5 bg-black/25 border-t border-white/10 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[9px] font-mono uppercase text-slate-400 block">Retain Price</span>
                        <span className="font-orbitron text-base font-extrabold text-amber-400">
                          {priceVal} <span className="text-[11px] font-normal text-amber-300/70">pts</span>
                        </span>
                      </div>

                      <button
                        onClick={() => handleRelease(p)}
                        disabled={releasing === p._id}
                        className="px-3 py-1.5 rounded-xl text-xs font-mono font-bold text-amber-400 hover:text-white border border-amber-500/30 hover:bg-amber-500/20 transition-all disabled:opacity-40 flex items-center gap-1.5"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        {releasing === p._id ? 'Releasing...' : 'Release'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </CricBg>
  );
}
