import React, { useState } from 'react';
import toast from 'react-hot-toast';
import {
  Download,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Lock,
  KeyRound,
  Copy,
  Check,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import { downloadTeamCard } from '../utils/teamPoster';

export default function TeamCard({
  team,
  basePrice = 100,
  onSelect,
  onEdit,
  onDelete,
  roomCode,
}) {
  const { state } = useAuction();
  const [expanded, setExpanded] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const [downloading, setDownloading] = useState(false);

  const color = team.color || '#F59E0B';
  const spent = Math.max(0, (team.budget || 0) - (team.budgetLeft ?? 0));
  const pct = team.budget > 0 ? Math.min(100, Math.round((spent / team.budget) * 100)) : 0;
  const playerCount = team.players?.length || 0;
  const slotsLeft = Math.max(0, (team.slots || 0) - playerCount);
  const retainedCnt = team.players?.filter((p) => p.isRetained)?.length || 0;

  // Max pts for ONE player = budgetLeft minus basePrice reserved for each remaining slot
  const maxPtsPerPlayer =
    slotsLeft > 0
      ? Math.max(0, Math.floor((team.budgetLeft ?? 0) - (slotsLeft - 1) * basePrice))
      : 0;

  const copyText = (text, key, label) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success(`${label} copied!`);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleDownload = async (e) => {
    e.stopPropagation();
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadTeamCard(team, state.room);
      toast.success('Card downloaded!');
    } catch {
      toast.error('Could not generate card');
    }
    setDownloading(false);
  };

  const bidLink = roomCode ? `${window.location.origin}/team/${roomCode}` : '';

  return (
    <div
      className="group relative rounded-2xl bg-[#121829]/90 backdrop-blur-md border border-white/[0.08] overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-white/[0.16] shadow-lg shadow-black/30 flex flex-col"
    >
      {/* Ambient team-color glow */}
      <div
        className="pointer-events-none absolute -top-16 -left-16 w-48 h-48 rounded-full opacity-[0.14] blur-2xl transition-opacity duration-300 group-hover:opacity-[0.24]"
        style={{ background: color }}
      />
      {/* Top accent bar */}
      <div className="h-1 w-full flex-shrink-0" style={{ background: color }} />

      <div className="p-5 flex-1 flex flex-col relative z-10">
        {/* Header: Crest + Name + Quick Actions */}
        <div className="flex items-start gap-3.5 mb-4">
          <div
            onClick={() => onSelect?.(team)}
            className="w-12 h-12 rounded-2xl overflow-hidden border-2 flex-shrink-0 cursor-pointer shadow-md transition-transform duration-200 group-hover:scale-105"
            style={{ borderColor: color, boxShadow: `0 0 16px ${color}30` }}
          >
            {team.logo ? (
              <img src={team.logo} alt={team.name} className="w-full h-full object-cover" />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center font-display text-xl text-white"
                style={{ background: `linear-gradient(135deg, ${color}, ${color}99)` }}
              >
                {team.name?.[0] || '?'}
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 cursor-pointer" onClick={() => onSelect?.(team)}>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-lg text-slate-900 tracking-wide leading-tight truncate">
                {team.name}
              </h3>
              {slotsLeft === 0 && (
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex-shrink-0">
                  Full
                </span>
              )}
            </div>
            <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-slate-400 mt-1">
              <span className="inline-flex items-center gap-1">
                <Users className="w-3 h-3" style={{ color }} />
                <strong className="text-slate-700 font-semibold">{playerCount}</strong>/{team.slots}
              </span>
              {retainedCnt > 0 && (
                <span className="inline-flex items-center gap-1 text-sky-400">
                  · <Lock className="w-3 h-3" /> {retainedCnt} retained
                </span>
              )}
            </div>
          </div>

          {/* Compact Icon Toolbar */}
          <div className="flex items-center gap-1 flex-shrink-0">
            {team.teamCode && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowCode((s) => !s);
                }}
                title="Team Bid Link & Code"
                className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-colors ${
                  showCode
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                    : 'border-white/[0.07] bg-white/[0.03] text-slate-400 hover:text-amber-400 hover:border-amber-500/30'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={handleDownload}
              title="Download team card"
              className="w-7 h-7 rounded-lg flex items-center justify-center border border-white/[0.07] bg-white/[0.03] text-slate-400 hover:text-slate-800 hover:border-white/20 transition-colors"
            >
              {downloading ? (
                <span className="w-3 h-3 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
            </button>
            {onEdit && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(team);
                }}
                title="Edit team"
                className="w-7 h-7 rounded-lg flex items-center justify-center border border-white/[0.07] bg-white/[0.03] text-slate-400 hover:text-sky-400 hover:border-sky-500/30 transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(team._id);
                }}
                title="Remove team"
                className="w-7 h-7 rounded-lg flex items-center justify-center border border-white/[0.07] bg-white/[0.03] text-slate-400 hover:text-red-400 hover:border-red-500/30 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Bid Link & Code Drawer */}
        {showCode && team.teamCode && (
          <div className="mb-4 rounded-xl bg-[#0A0F1D]/80 border border-amber-500/25 p-2.5 flex items-center justify-between gap-2 text-xs animate-fade-in">
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Team Bid Code
              </div>
              <div className="font-mono font-bold tracking-[0.2em] text-amber-400 text-sm">
                {team.teamCode}
              </div>
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {bidLink && (
                <button
                  onClick={() => copyText(bidLink, 'link', 'Bid link')}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-slate-700 text-[11px] flex items-center gap-1 transition-colors"
                >
                  {copiedKey === 'link' ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  Link
                </button>
              )}
              <button
                onClick={() => copyText(team.teamCode, 'code', 'Team code')}
                className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 text-[11px] flex items-center gap-1 transition-colors"
              >
                {copiedKey === 'code' ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                Code
              </button>
            </div>
          </div>
        )}

        {/* Hero Purse Remaining + Progress Bar */}
        <div className="rounded-xl bg-[#0A0F1D]/70 border border-white/[0.06] p-3.5 mb-3.5">
          <div className="flex items-end justify-between gap-2 mb-2">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400 flex items-center gap-1">
                <Wallet className="w-3 h-3" style={{ color }} /> Purse Left
              </div>
              <div className="font-orbitron text-2xl font-bold text-slate-900 leading-tight mt-0.5">
                {Math.round(team.budgetLeft ?? 0).toLocaleString()}
                <span className="text-xs font-normal text-slate-400 ml-1">pts</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-slate-400">
                Spent{' '}
                <span className="font-orbitron font-semibold" style={{ color }}>
                  {Math.round(spent).toLocaleString()}
                </span>
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-0.5">{pct}% used</div>
            </div>
          </div>
          <div className="w-full bg-white/[0.06] rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${pct}%`,
                background: color,
                boxShadow: `0 0 10px ${color}80`,
              }}
            />
          </div>
        </div>

        {/* Clean 2-Metric Row: Max Bid & Open Slots */}
        <div className="grid grid-cols-2 gap-2.5 mb-3.5">
          <div className="rounded-xl bg-white/[0.025] border border-white/[0.06] px-3 py-2 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">Max / Player</span>
            <span className="font-orbitron text-sm font-bold text-sky-400">
              {slotsLeft === 0 ? '—' : maxPtsPerPlayer.toLocaleString()}
            </span>
          </div>
          <div className="rounded-xl bg-white/[0.025] border border-white/[0.06] px-3 py-2 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">Open Slots</span>
            <span
              className={`font-orbitron text-sm font-bold ${
                slotsLeft === 0 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {slotsLeft === 0 ? 'Full' : slotsLeft}
            </span>
          </div>
        </div>

        {/* Footer Actions: Quick Squad Toggle & Full View */}
        <div className="mt-auto pt-1 flex items-center gap-2">
          {playerCount > 0 ? (
            <button
              onClick={() => setExpanded((e) => !e)}
              className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] rounded-xl py-2 transition-colors"
            >
              {expanded ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" /> Hide Squad
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" /> Quick Squad ({playerCount})
                </>
              )}
            </button>
          ) : (
            <div className="flex-1 text-center text-[11px] text-slate-500 py-2 border border-dashed border-white/[0.06] rounded-xl">
              No players yet
            </div>
          )}

          <button
            onClick={() => onSelect?.(team)}
            className="px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1 border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.09] text-slate-700 transition-colors"
            title="Open full squad view"
          >
            View <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Expanded Mini-Roster */}
        {expanded && playerCount > 0 && (
          <div className="mt-3 pt-3 border-t border-white/[0.07] space-y-1.5 max-h-48 overflow-y-auto animate-fade-in pr-1">
            {(team.players || []).map((entry, i) => {
              const p = entry.player || entry;
              return (
                <div
                  key={p._id || i}
                  className={`flex items-center gap-2.5 py-1.5 px-2.5 rounded-xl text-xs ${
                    entry.isRetained
                      ? 'bg-sky-500/10 border border-sky-500/20'
                      : 'bg-white/[0.025] border border-white/[0.04]'
                  }`}
                >
                  <div className="w-6 h-6 rounded-full overflow-hidden flex-shrink-0 border border-white/15">
                    {p.photo ? (
                      <img src={p.photo} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center text-[10px] font-bold text-white"
                        style={{ background: color }}
                      >
                        {p.name?.[0] || '?'}
                      </div>
                    )}
                  </div>
                  <span className="flex-1 text-slate-700 font-medium truncate">{p.name}</span>
                  {entry.isRetained && (
                    <Lock className="w-3 h-3 text-sky-400 flex-shrink-0" title="Retained" />
                  )}
                  <span className="font-orbitron text-[11px] font-semibold text-amber-400 flex-shrink-0">
                    {Math.round(entry.soldPrice || p.soldPrice || 0).toLocaleString()} pts
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
