import React, { useState, useMemo } from 'react';
import { useAuction } from '../context/AuctionContext';
import CricBg from '../components/CricBg';
import { useNavigate } from 'react-router-dom';
import {
  Trophy,
  TrendingUp,
  Users,
  Award,
  Shield,
  Search,
  Sparkles,
  Lock,
  CheckCircle2,
  Flame,
} from 'lucide-react';

const ROLE_ICON = {
  'Batsman': '🏏',
  'Bowler': '⚾',
  'All-rounder': '⭐',
  'All-Rounder': '⭐',
  'Wicket-keeper': '🧤',
  'Wicket-Keeper': '🧤',
};

const PODIUM_STYLE = [
  {
    rank: 1,
    medal: '🥇',
    label: 'TOP BUY · MVP',
    border: 'rgba(245, 158, 11, 0.7)',
    glow: '245, 158, 11',
    badgeBg: 'linear-gradient(135deg, #FCD34D, #F59E0B)',
    badgeText: '#0A0F1D',
    height: 'md:-mt-4',
  },
  {
    rank: 2,
    medal: '🥈',
    label: '2ND HIGHEST',
    border: 'rgba(148, 163, 184, 0.5)',
    glow: '148, 163, 184',
    badgeBg: 'linear-gradient(135deg, #E2E8F0, #94A3B8)',
    badgeText: '#0A0F1D',
    height: '',
  },
  {
    rank: 3,
    medal: '🥉',
    label: '3RD HIGHEST',
    border: 'rgba(217, 119, 6, 0.5)',
    glow: '217, 119, 6',
    badgeBg: 'linear-gradient(135deg, #FDBA74, #D97706)',
    badgeText: '#0A0F1D',
    height: '',
  },
];

export default function Results() {
  const { state } = useAuction();
  const navigate = useNavigate();
  const { room, teams = [], players = [] } = state;

  const [viewTab, setViewTab] = useState('all'); // all | podium | squads | unsold
  const [search, setSearch] = useState('');

  // Authoritative team player lookup (deduplicated)
  const getTeamPlayers = (team) => {
    if (team.players && team.players.length > 0) {
      return team.players
        .filter(tp => tp.player)
        .map(tp => ({
          ...(tp.player._id ? tp.player : { _id: tp.player, name: '—' }),
          soldPrice: tp.soldPrice,
          isRetained: tp.isRetained,
        }));
    }
    const seen = new Set();
    return players.filter(p => {
      const teamId = p.soldTo?._id || p.soldTo;
      if (teamId !== team._id) return false;
      if (seen.has(p._id)) return false;
      seen.add(p._id);
      return true;
    });
  };

  const sold = useMemo(() => players.filter(p => p.status === 'sold' || p.status === 'retained'), [players]);
  const unsold = useMemo(() => players.filter(p => p.status === 'unsold'), [players]);
  const totalSpent = useMemo(
    () => teams.reduce((s, t) => s + ((t.budget || 0) - (t.budgetLeft ?? t.budget ?? 0)), 0),
    [teams]
  );

  const teamById = useMemo(() => Object.fromEntries(teams.map(t => [t._id, t])), [teams]);

  const topSellers = useMemo(() => {
    return [...sold]
      .filter(p => (p.soldPrice || 0) > 0)
      .sort((a, b) => (b.soldPrice || 0) - (a.soldPrice || 0))
      .slice(0, 10)
      .map(p => ({ ...p, team: teamById[p.soldTo?._id || p.soldTo] }));
  }, [sold, teamById]);

  const topSale = topSellers[0];
  const avgSale = sold.length > 0 ? Math.round(totalSpent / sold.length) : 0;
  const sellRate = players.length > 0 ? Math.round((sold.length / players.length) * 100) : 0;

  const q = search.trim().toLowerCase();

  const filteredTeams = useMemo(() => {
    if (!q) return teams;
    return teams.filter(t => {
      const matchTeam = (t.name || '').toLowerCase().includes(q);
      const matchPlayer = getTeamPlayers(t).some(p => (p.name || '').toLowerCase().includes(q));
      return matchTeam || matchPlayer;
    });
  }, [teams, q, players]);

  const filteredUnsold = useMemo(() => {
    if (!q) return unsold;
    return unsold.filter(p => (p.name || '').toLowerCase().includes(q) || (p.role || '').toLowerCase().includes(q));
  }, [unsold, q]);

  if (!room) {
    return (
      <CricBg>
        <div className="p-6 text-center text-slate-400 min-h-full flex flex-col items-center justify-center gap-4">
          <div className="text-6xl opacity-30">📊</div>
          <p>No active room.</p>
          <button onClick={() => navigate('/tournaments')} className="btn-primary px-5 py-2">
            ← Go to Tournaments
          </button>
        </div>
      </CricBg>
    );
  }

  // Podium order: #2 (left), #1 (center elevated), #3 (right)
  const podiumOrder = [
    topSellers[1] ? { player: topSellers[1], style: PODIUM_STYLE[1] } : null,
    topSellers[0] ? { player: topSellers[0], style: PODIUM_STYLE[0] } : null,
    topSellers[2] ? { player: topSellers[2], style: PODIUM_STYLE[2] } : null,
  ].filter(Boolean);

  return (
    <CricBg>
      <div className="p-6 w-full space-y-7 animate-fade-in">

        {/* ── BROADCAST HERO HEADER ─────────────────────────────────────────── */}
        <div
          className="rounded-3xl border border-white/10 p-6 relative overflow-hidden"
          style={{
            background:
              'radial-gradient(90% 120% at 90% 0%, rgba(245,158,11,0.16) 0%, transparent 60%), radial-gradient(80% 100% at 10% 100%, rgba(99,102,241,0.14) 0%, transparent 60%), rgba(18,24,41,0.85)',
          }}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[10px] font-mono font-bold uppercase tracking-widest">
                  <Sparkles className="w-3 h-3" /> Auction Wrap-Up
                </span>
                <span className="text-[11px] font-mono text-slate-400 bg-white/5 px-2.5 py-0.5 rounded-full border border-white/10">
                  ROOM: {room.code}
                </span>
                {room.status === 'completed' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono font-bold uppercase">
                    <CheckCircle2 className="w-3 h-3" /> Completed
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-400 text-[10px] font-mono font-bold uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" /> Live Standings
                  </span>
                )}
              </div>

              <h2 className="font-display text-3xl sm:text-4xl text-white tracking-wide">
                {room.name} <span className="text-amber-400">Results</span>
              </h2>
            </div>

            {/* Search + View Switcher */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search player or team..."
                  className="w-full sm:w-52 pl-9 pr-3 py-2 rounded-xl text-xs bg-black/30 border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60"
                />
              </div>
            </div>
          </div>

          {/* View Tabs */}
          <div className="flex items-center gap-2 mt-5 pt-4 border-t border-white/10 flex-wrap relative z-10">
            {[
              { id: 'all', label: 'All Highlights', icon: '⚡' },
              { id: 'podium', label: `Top Buys (${topSellers.length})`, icon: '🏆' },
              { id: 'squads', label: `Team Squads (${teams.length})`, icon: '🛡' },
              { id: 'unsold', label: `Unsold (${unsold.length})`, icon: '📉' },
            ].map(t => (
              <button
                key={t.id}
                onClick={() => setViewTab(t.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-1.5 ${
                  viewTab === t.id
                    ? 'bg-amber-500 text-ink-950 shadow-glow-sm'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'
                }`}
              >
                <span>{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── TELEMETRY KPI STRIP ────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-2xl border border-emerald-500/25 bg-surface-hi/80 p-4 relative overflow-hidden">
            <div className="flex items-center justify-between text-emerald-400 mb-1.5">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Players Sold</span>
              <Users className="w-4 h-4" />
            </div>
            <div className="font-orbitron text-2xl font-extrabold text-white">{sold.length}</div>
            <div className="text-[11px] font-mono text-emerald-400 mt-1">{sellRate}% sell-through</div>
          </div>

          <div className="rounded-2xl border border-amber-500/25 bg-surface-hi/80 p-4 relative overflow-hidden">
            <div className="flex items-center justify-between text-amber-400 mb-1.5">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Total Purse Spent</span>
              <TrendingUp className="w-4 h-4" />
            </div>
            <div className="font-orbitron text-2xl font-extrabold text-amber-400">
              {Math.round(totalSpent)} <span className="text-xs font-normal text-amber-300/70">pts</span>
            </div>
            <div className="text-[11px] font-mono text-slate-400 mt-1">Avg {avgSale} pts / player</div>
          </div>

          <div className="rounded-2xl border border-indigo-500/25 bg-surface-hi/80 p-4 relative overflow-hidden">
            <div className="flex items-center justify-between text-indigo-400 mb-1.5">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Top Acquisition</span>
              <Flame className="w-4 h-4 text-amber-400" />
            </div>
            <div className="font-orbitron text-2xl font-extrabold text-white">
              {topSale ? `${Math.round(topSale.soldPrice || 0)} pts` : '—'}
            </div>
            <div className="text-[11px] font-mono text-indigo-300 mt-1 truncate">
              {topSale ? topSale.name : 'No sales yet'}
            </div>
          </div>

          <div className="rounded-2xl border border-red-500/20 bg-surface-hi/80 p-4 relative overflow-hidden">
            <div className="flex items-center justify-between text-red-400 mb-1.5">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Unsold Pool</span>
              <Award className="w-4 h-4" />
            </div>
            <div className="font-orbitron text-2xl font-extrabold text-white">{unsold.length}</div>
            <div className="text-[11px] font-mono text-slate-400 mt-1">
              {players.length} total registered
            </div>
          </div>
        </div>

        {/* ── TOP 3 MVP PODIUM & LEADERBOARD ────────────────────────────────── */}
        {(viewTab === 'all' || viewTab === 'podium') && topSellers.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-xs text-amber-400 uppercase tracking-widest font-bold flex items-center gap-2">
                <Trophy className="w-4 h-4" /> Top Acquisitions Leaderboard
              </h3>
            </div>

            {/* Podium for Top 3 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end pt-2">
              {podiumOrder.map(({ player: p, style }) => (
                <div
                  key={p._id}
                  className={`rounded-2xl border overflow-hidden relative transition-all hover:-translate-y-1 ${style.height}`}
                  style={{
                    borderColor: style.border,
                    background: `radial-gradient(120% 90% at 50% 0%, rgba(${style.glow}, 0.22), rgba(18,24,41,0.95) 70%)`,
                    boxShadow: `0 14px 35px rgba(0,0,0,0.45), 0 0 24px rgba(${style.glow}, 0.14)`,
                  }}
                >
                  <div className="p-4 flex items-center justify-between border-b border-white/10">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-extrabold tracking-wider uppercase"
                      style={{ background: style.badgeBg, color: style.badgeText }}
                    >
                      {style.medal} {style.label}
                    </span>
                    {p.isRetained && (
                      <span className="text-[10px] font-mono text-indigo-300 inline-flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Retained
                      </span>
                    )}
                  </div>

                  <div className="p-5 flex items-center gap-4">
                    <div
                      className="w-20 h-20 rounded-2xl overflow-hidden border-2 flex-shrink-0 bg-ink-950 flex items-center justify-center"
                      style={{ borderColor: style.border }}
                    >
                      {p.photo ? (
                        <img src={p.photo} alt={p.name} className="w-full h-full object-cover object-top" />
                      ) : (
                        <span className="font-display text-3xl font-bold text-amber-400">{p.name?.[0]}</span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <h4 className="font-display text-xl text-white font-bold truncate">{p.name}</h4>
                      <div className="text-xs text-slate-300 flex items-center gap-1.5 truncate">
                        {p.team && (
                          <span className="inline-flex items-center gap-1.5 font-semibold">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ background: p.team.color || '#F59E0B' }} />
                            {p.team.name}
                          </span>
                        )}
                      </div>
                      {p.role && (
                        <div className="text-[11px] font-mono text-slate-400">
                          {ROLE_ICON[p.role] || '🏏'} {p.role}
                        </div>
                      )}
                      <div className="font-orbitron text-xl font-extrabold text-amber-400 pt-1">
                        {Math.round(p.soldPrice || 0)} <span className="text-xs font-normal text-amber-300/80">pts</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Ranks #4 - #10 */}
            {topSellers.length > 3 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {topSellers.slice(3).map((p, idx) => (
                  <div
                    key={p._id}
                    className="rounded-xl border border-white/10 bg-surface-hi/60 px-4 py-2.5 flex items-center gap-3 hover:border-amber-400/30 transition-colors"
                  >
                    <div className="w-7 font-orbitron text-xs font-bold text-slate-400 text-center">
                      #{idx + 4}
                    </div>
                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-white/15 flex-shrink-0 bg-ink-950 flex items-center justify-center">
                      {p.photo ? (
                        <img src={p.photo} alt={p.name} className="w-full h-full object-cover object-top" />
                      ) : (
                        <span className="font-display text-sm font-bold text-amber-400">{p.name?.[0]}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-white truncate">{p.name}</div>
                      <div className="text-[11px] text-slate-400 truncate flex items-center gap-1.5">
                        {p.team && (
                          <span className="inline-flex items-center gap-1 text-slate-300">
                            <span className="w-2 h-2 rounded-full" style={{ background: p.team.color || '#F59E0B' }} />
                            {p.team.name}
                          </span>
                        )}
                        {p.role && <span>· {p.role}</span>}
                      </div>
                    </div>
                    <div className="font-orbitron text-sm font-bold text-amber-400 flex-shrink-0">
                      {Math.round(p.soldPrice || 0)} pts
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── FRANCHISE TEAM SQUADS ──────────────────────────────────────────── */}
        {(viewTab === 'all' || viewTab === 'squads') && (
          <div className="space-y-4">
            <h3 className="font-mono text-xs text-slate-300 uppercase tracking-widest font-bold flex items-center gap-2">
              <Shield className="w-4 h-4 text-amber-400" /> Franchise Squads ({filteredTeams.length})
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTeams.map(team => {
                const teamPlayers = getTeamPlayers(team);
                const spent = (team.budget || 0) - (team.budgetLeft ?? team.budget ?? 0);
                const spentPct = Math.min(Math.round((spent / (team.budget || 1)) * 100), 100);
                const teamColor = team.color || '#F59E0B';

                // Role counts
                const roleCounts = teamPlayers.reduce((acc, p) => {
                  const r = (p.role || '').toLowerCase();
                  if (r.includes('bat')) acc.bat++;
                  else if (r.includes('bowl')) acc.bowl++;
                  else if (r.includes('all')) acc.all++;
                  else if (r.includes('keep') || r.includes('wk')) acc.wk++;
                  return acc;
                }, { bat: 0, bowl: 0, all: 0, wk: 0 });

                return (
                  <div
                    key={team._id}
                    className="rounded-2xl border border-white/10 overflow-hidden bg-surface-hi/75 hover:border-white/25 transition-all shadow-lg"
                  >
                    <div className="h-1.5" style={{ background: `linear-gradient(90deg, ${teamColor}, rgba(99,102,241,0.7))` }} />

                    <div className="p-5 space-y-4">
                      {/* Team Header */}
                      <div className="flex items-center gap-3.5">
                        <div
                          className="w-12 h-12 rounded-2xl overflow-hidden border-2 flex-shrink-0 flex items-center justify-center bg-ink-950"
                          style={{ borderColor: teamColor }}
                        >
                          {team.logo ? (
                            <img src={team.logo} alt={team.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="font-display text-xl font-bold text-white" style={{ color: teamColor }}>
                              {team.name[0]}
                            </span>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-display text-xl text-white font-bold truncate">{team.name}</h4>
                            <span className="text-[11px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-lg flex-shrink-0">
                              {Math.round(team.budgetLeft ?? 0)} pts left
                            </span>
                          </div>
                          <div className="text-xs text-slate-400 font-mono mt-0.5">
                            {teamPlayers.length}/{team.slots} players · {Math.round(spent)} pts spent ({spentPct}%)
                          </div>
                        </div>
                      </div>

                      {/* Purse Bar + Role Breakdown */}
                      <div className="space-y-2">
                        <div className="w-full bg-black/40 rounded-full h-1.5 overflow-hidden border border-white/5">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${spentPct}%`, background: `linear-gradient(90deg, ${teamColor}, #F59E0B)` }}
                          />
                        </div>

                        <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                          <span className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                            🏏 {roleCounts.bat} BAT
                          </span>
                          <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                            ⚾ {roleCounts.bowl} BOWL
                          </span>
                          <span className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/20">
                            ⭐ {roleCounts.all} ALL
                          </span>
                          <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20">
                            🧤 {roleCounts.wk} WK
                          </span>
                        </div>
                      </div>

                      {/* Roster List */}
                      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                        {teamPlayers.length === 0 ? (
                          <div className="text-slate-500 text-xs text-center py-6 border border-dashed border-white/10 rounded-xl">
                            No players signed yet
                          </div>
                        ) : (
                          teamPlayers.map((p, i) => {
                            const isMatch = q && (p.name || '').toLowerCase().includes(q);
                            return (
                              <div
                                key={p._id || i}
                                className={`flex items-center gap-2.5 text-sm px-2.5 py-1.5 rounded-xl border transition-colors ${
                                  isMatch
                                    ? 'bg-amber-500/15 border-amber-400/40'
                                    : 'bg-white/[0.03] border-white/5 hover:bg-white/[0.06]'
                                }`}
                              >
                                <div className="w-8 h-8 rounded-lg overflow-hidden border border-white/15 flex-shrink-0 bg-ink-950 flex items-center justify-center">
                                  {p.photo ? (
                                    <img src={p.photo} alt={p.name} className="w-full h-full object-cover object-top" />
                                  ) : (
                                    <span className="text-xs font-bold text-amber-400">{(p.name || '?')[0]}</span>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                                    <span>{p.name || 'Unknown'}</span>
                                    {p.isRetained && <Lock className="w-3 h-3 text-indigo-400 flex-shrink-0" title="Retained" />}
                                  </div>
                                  {p.role && (
                                    <div className="text-[10px] font-mono text-slate-400 truncate">
                                      {ROLE_ICON[p.role] || '🏏'} {p.role}
                                    </div>
                                  )}
                                </div>
                                <span className="font-orbitron text-xs font-bold text-amber-400 flex-shrink-0">
                                  {Math.round(p.soldPrice || p.retainPrice || 0)} pts
                                </span>
                              </div>
                            );
                          })
                        )}
                      </div>

                      {/* Slot Fill Dots */}
                      <div className="flex gap-1 pt-1">
                        {Array.from({ length: team.slots || 0 }).map((_, i) => (
                          <div
                            key={i}
                            className="flex-1 h-1 rounded-full transition-all"
                            style={{ background: i < teamPlayers.length ? teamColor : 'rgba(255,255,255,0.08)' }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── UNSOLD PLAYERS POOL ────────────────────────────────────────────── */}
        {(viewTab === 'all' || viewTab === 'unsold') && filteredUnsold.length > 0 && (
          <div className="rounded-2xl border border-red-500/20 bg-surface-hi/70 p-5 space-y-3.5">
            <h3 className="font-mono text-xs text-red-400 uppercase tracking-widest font-bold">
              📉 Unsold Players ({filteredUnsold.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {filteredUnsold.map(p => (
                <div
                  key={p._id}
                  className="flex items-center gap-2.5 bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2"
                >
                  <div className="w-8 h-8 rounded-lg overflow-hidden border border-white/15 flex-shrink-0 bg-ink-950 flex items-center justify-center">
                    {p.photo ? (
                      <img src={p.photo} alt={p.name} className="w-full h-full object-cover object-top" />
                    ) : (
                      <span className="text-xs font-bold text-slate-400">{p.name?.[0]}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-white font-semibold truncate">{p.name}</div>
                    <div className="text-[10px] font-mono text-slate-400 truncate">
                      {p.role || 'Player'} · {p.basePrice} pts
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </CricBg>
  );
}
