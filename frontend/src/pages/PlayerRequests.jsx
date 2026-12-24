import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuction } from '../context/AuctionContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Eye,
  Check,
  X,
  Trash2,
  Search,
  RefreshCw,
  Copy,
  ExternalLink,
  Phone,
  MapPin,
  Shield,
  Award,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react';
import CricBg from '../components/CricBg';

const API = axios.create({ baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api' });
API.interceptors.request.use(cfg => {
  const t = localStorage.getItem('ca_token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

const TABS = ['pending', 'approved', 'rejected'];
const TAB_STYLE = {
  pending:  { active: 'bg-amber-500 text-ink-950 shadow-glow-sm', inactive: 'text-amber-400 hover:bg-amber-500/10', dot: 'bg-amber-400' },
  approved: { active: 'bg-emerald-500 text-white',                inactive: 'text-emerald-400 hover:bg-emerald-500/10', dot: 'bg-emerald-400' },
  rejected: { active: 'bg-red-500 text-white',                    inactive: 'text-red-400 hover:bg-red-500/10',     dot: 'bg-red-400' },
};

const ROLE_META = {
  'Batsman':       { icon: '🏏', color: '#6366F1', glow: '99,102,241',  badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40' },
  'Bowler':        { icon: '⚾', color: '#F59E0B', glow: '245,158,11',  badge: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
  'All-Rounder':   { icon: '⭐', color: '#0EA5E9', glow: '14,165,233',  badge: 'bg-sky-500/15 text-sky-300 border-sky-500/40' },
  'All-rounder':   { icon: '⭐', color: '#0EA5E9', glow: '14,165,233',  badge: 'bg-sky-500/15 text-sky-300 border-sky-500/40' },
  'Wicket-Keeper': { icon: '🧤', color: '#A855F7', glow: '168,85,247',  badge: 'bg-purple-500/15 text-purple-300 border-purple-500/40' },
  'Wicket-keeper': { icon: '🧤', color: '#A855F7', glow: '168,85,247',  badge: 'bg-purple-500/15 text-purple-300 border-purple-500/40' },
};

const getRoleMeta = (role) =>
  ROLE_META[role] || { icon: '🏏', color: '#6366F1', glow: '99,102,241', badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40' };

export default function PlayerRequests() {
  const { state } = useAuction();
  const { room } = state;
  const navigate = useNavigate();

  const [tab,        setTab]        = useState('pending');
  const [requests,   setRequests]   = useState([]);
  const [counts,     setCounts]     = useState({ pending: 0, approved: 0, rejected: 0 });
  const [loading,    setLoading]    = useState(false);
  const [actioning,  setActioning]  = useState(null);

  // Search & Role filter
  const [search,     setSearch]     = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Detail Inspection Modal
  const [detailReq,  setDetailReq]  = useState(null);
  const [detailBasePrice, setDetailBasePrice] = useState('');
  const [detailRejectMode, setDetailRejectMode] = useState(false);
  const [detailRejectMsg,  setDetailRejectMsg]  = useState('');

  // Quick Approve / Reject dialogs (for direct card actions)
  const [rejectId,   setRejectId]   = useState(null);
  const [rejectMsg,  setRejectMsg]  = useState('');
  const [basePrice,  setBasePrice]  = useState('');
  const [approveId,  setApproveId]  = useState(null);

  // Multi-select
  const [selected,      setSelected]      = useState(new Set());
  const [bulkActioning, setBulkActioning] = useState(false);

  useEffect(() => { setSelected(new Set()); }, [tab]);

  // Public player registration link — share this with players
  const registrationUrl = room
    ? `${window.location.origin}/register/${room.code}`
    : '';

  const fetchRequests = useCallback(async () => {
    if (!room?._id) return;
    setLoading(true);
    try {
      const { data } = await API.get(`/player-requests/room/${room._id}?status=${tab}`);
      setRequests(data.data || []);
      setCounts(data.counts || { pending: 0, approved: 0, rejected: 0 });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load requests');
    }
    setLoading(false);
  }, [room?._id, tab]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  const filteredRequests = useMemo(() => {
    return requests.filter(r => {
      const matchesRole =
        roleFilter === 'ALL' ||
        (r.role || '').toLowerCase() === roleFilter.toLowerCase();
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.club || '').toLowerCase().includes(q) ||
        (r.phone || '').toLowerCase().includes(q) ||
        (r.gsDivision || '').toLowerCase().includes(q);
      return matchesRole && matchesSearch;
    });
  }, [requests, roleFilter, search]);

  const openDetailModal = (req) => {
    setDetailReq(req);
    setDetailBasePrice('');
    setDetailRejectMode(false);
    setDetailRejectMsg('');
  };

  const handleApprove = async (id, customBasePrice) => {
    setActioning(id);
    try {
      const parsed = parseFloat(customBasePrice);
      await API.post(`/player-requests/${id}/approve`, {
        basePrice: !isNaN(parsed) ? parsed : undefined,
      });
      toast.success('✅ Player approved and added to auction!');
      setApproveId(null);
      setBasePrice('');
      if (detailReq?._id === id) setDetailReq(null);
      fetchRequests();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Approval failed');
    }
    setActioning(null);
  };

  const handleReject = async (id, reason) => {
    if (!id) return;
    setActioning(id);
    try {
      await API.post(`/player-requests/${id}/reject`, { reason });
      toast.success('Registration rejected');
      setRejectId(null);
      setRejectMsg('');
      if (detailReq?._id === id) setDetailReq(null);
      fetchRequests();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Rejection failed');
    }
    setActioning(null);
  };

  const handleDelete = async (id, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm('Delete this request permanently?')) return;
    try {
      await API.delete(`/player-requests/${id}`);
      toast.success('Deleted');
      if (detailReq?._id === id) setDetailReq(null);
      fetchRequests();
    } catch { toast.error('Delete failed'); }
  };

  const toggleSelect = (id, e) => {
    if (e) e.stopPropagation();
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === filteredRequests.length && filteredRequests.length > 0) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filteredRequests.map(r => r._id)));
    }
  };

  const handleBulkApprove = async () => {
    if (!selected.size) return;
    if (!window.confirm(`Approve ${selected.size} player${selected.size > 1 ? 's' : ''}?`)) return;
    setBulkActioning(true);
    let ok = 0, fail = 0;
    for (const id of selected) {
      try {
        await API.post(`/player-requests/${id}/approve`, {});
        ok++;
      } catch { fail++; }
    }
    setBulkActioning(false);
    setSelected(new Set());
    if (ok)   toast.success(`✅ ${ok} player${ok > 1 ? 's' : ''} approved!`);
    if (fail) toast.error(`${fail} failed`);
    fetchRequests();
  };

  const handleBulkReject = async () => {
    if (!selected.size) return;
    if (!window.confirm(`Reject ${selected.size} player${selected.size > 1 ? 's' : ''}?`)) return;
    setBulkActioning(true);
    let ok = 0, fail = 0;
    for (const id of selected) {
      try {
        await API.post(`/player-requests/${id}/reject`, { reason: 'Bulk rejected' });
        ok++;
      } catch { fail++; }
    }
    setBulkActioning(false);
    setSelected(new Set());
    if (ok)   toast.success(`${ok} rejected`);
    if (fail) toast.error(`${fail} failed`);
    fetchRequests();
  };

  if (!room) return (
    <CricBg>
      <div className="p-6 text-center text-slate-400 min-h-full flex flex-col items-center justify-center gap-4">
        <div className="text-6xl opacity-30">📋</div>
        <p>No active room.</p>
        <button onClick={() => navigate('/tournaments')} className="btn-primary px-5 py-2">
          ← Go to Tournaments
        </button>
      </div>
    </CricBg>
  );

  return (
    <CricBg>
      <div className="p-6 w-full space-y-6 animate-fade-in">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl text-white tracking-wide">📋 Player Registrations</h2>
            <p className="text-slate-400 text-sm mt-1">
              Inspect player cards, verify their details, and approve them into the live auction pool.
            </p>
          </div>
          <button onClick={fetchRequests}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-mono font-bold border border-white/10 bg-white/5 text-slate-300 hover:text-white hover:border-white/25 transition-all">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Player Registration Link — share this with players */}
        <div className="glass-card rounded-2xl p-5 space-y-3 border" style={{borderColor:'rgba(245,158,11,0.28)', background:'rgba(245,158,11,0.03)'}}>
          <div className="flex items-center gap-2">
            <span className="text-lg">🏏</span>
            <h3 className="font-mono text-xs uppercase tracking-widest text-amber-400 font-bold">
              Player Registration Link — Share this with players
            </h3>
          </div>
          <p className="text-xs text-slate-400">Players open this link, fill their details, and their card appears in the Pending tab below.</p>
          <div className="flex items-center gap-3 flex-wrap">
            <code className="flex-1 bg-amber-500/10 border border-amber-500/25 rounded-xl px-4 py-2.5 text-sm text-amber-300 font-mono break-all select-all font-semibold">
              {registrationUrl}
            </code>
            <div className="flex gap-2 flex-shrink-0">
              <button
                onClick={() => { navigator.clipboard.writeText(registrationUrl); toast.success('Link copied!'); }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border border-amber-400/40 text-amber-300 hover:bg-amber-500/10 transition-all whitespace-nowrap">
                <Copy className="w-3.5 h-3.5" /> Copy Link
              </button>
              <a
                href={registrationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border border-white/15 text-slate-300 hover:border-amber-400/50 hover:text-white transition-all whitespace-nowrap">
                <Eye className="w-3.5 h-3.5" /> Preview
              </a>
            </div>
          </div>
        </div>

        {/* Tab bar + Search & Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex gap-2 flex-wrap">
            {TABS.map(t => {
              const s = TAB_STYLE[t];
              const count = counts[t] || 0;
              return (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition-all ${
                    tab === t ? s.active : `bg-white/5 border border-white/10 ${s.inactive}`
                  }`}>
                  <span className={`w-2 h-2 rounded-full ${tab === t ? 'bg-current' : s.dot}`}/>
                  {t}
                  <span className={`ml-1 px-2 py-0.5 rounded-full text-[11px] ${tab === t ? 'bg-black/20' : 'bg-white/5 text-slate-400'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search name, club, phone..."
                className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-white/5 border border-white/10 text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400/50"
              />
            </div>

            <select
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs font-mono bg-white/5 border border-white/10 text-slate-200 focus:outline-none focus:border-amber-400/50"
            >
              <option value="ALL">All Roles</option>
              <option value="Batsman">Batsman</option>
              <option value="Bowler">Bowler</option>
              <option value="All-Rounder">All-Rounder</option>
              <option value="Wicket-Keeper">Wicket-Keeper</option>
            </select>
          </div>
        </div>

        {/* Bulk action toolbar — only on pending tab */}
        {tab === 'pending' && filteredRequests.length > 0 && (
          <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl border border-white/10 bg-white/5 flex-wrap">
            <label className="flex items-center gap-2 cursor-pointer flex-shrink-0">
              <input type="checkbox"
                checked={selected.size === filteredRequests.length && filteredRequests.length > 0}
                onChange={toggleSelectAll}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"/>
              <span className="text-xs font-mono text-slate-300">
                {selected.size === 0 ? `Select all (${filteredRequests.length})` : `${selected.size} selected`}
              </span>
            </label>
            {selected.size > 0 && (
              <>
                <div className="w-px h-5 bg-white/10"/>
                <button onClick={handleBulkApprove} disabled={bulkActioning}
                  className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white transition-all disabled:opacity-40 flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" /> Approve {selected.size}
                </button>
                <button onClick={handleBulkReject} disabled={bulkActioning}
                  className="px-3.5 py-1.5 text-xs font-bold rounded-lg border border-red-500/40 text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-40 flex items-center gap-1.5">
                  <X className="w-3.5 h-3.5" /> Reject {selected.size}
                </button>
                <button onClick={() => setSelected(new Set())}
                  className="ml-auto text-xs font-mono text-slate-400 hover:text-white transition-colors">
                  Clear
                </button>
              </>
            )}
          </div>
        )}

        {/* Request Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-64 rounded-2xl border border-white/10 bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="text-center py-16 text-slate-400 border border-dashed border-white/15 rounded-2xl bg-white/5">
            <div className="text-4xl mb-3 opacity-40">
              {tab === 'pending' ? '⏳' : tab === 'approved' ? '✅' : '❌'}
            </div>
            <p className="font-display text-lg text-white/70">
              {search || roleFilter !== 'ALL' ? 'No matching registrations found.' : `No ${tab} registrations yet.`}
            </p>
            {tab === 'pending' && !search && roleFilter === 'ALL' && (
              <p className="text-xs mt-2 text-slate-400">
                Share the registration link above with players — submissions will appear here as cards.
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {filteredRequests.map(req => {
              const meta = getRoleMeta(req.role);
              const isSelected = selected.has(req._id);
              const refCode = `CRIC-${req._id.toString().slice(-6).toUpperCase()}`;

              return (
                <div
                  key={req._id}
                  onClick={() => openDetailModal(req)}
                  className={`group relative rounded-xl border overflow-hidden cursor-pointer transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between ${
                    isSelected
                      ? 'border-amber-400 ring-2 ring-amber-400/30 bg-surface-hi'
                      : 'border-white/10 hover:border-amber-400/40 bg-surface-hi/80'
                  }`}
                  style={{
                    boxShadow: isSelected
                      ? `0 8px 22px rgba(245,158,11,0.18)`
                      : '0 6px 18px rgba(0,0,0,0.3)',
                  }}
                >
                  {/* Top role accent line */}
                  <div
                    className="h-1 w-full flex-shrink-0"
                    style={{ background: `linear-gradient(90deg, ${meta.color}, #F59E0B)` }}
                  />

                  {/* Compact Top Meta Bar */}
                  <div
                    className="px-3 py-1.5 flex items-center justify-between gap-2 border-b border-white/5 bg-black/20"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-1.5">
                      {tab === 'pending' && (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => toggleSelect(req._id, e)}
                          className="w-3.5 h-3.5 accent-amber-500 rounded cursor-pointer"
                        />
                      )}
                      <span className="text-[10px] font-mono font-bold text-slate-300 bg-white/5 px-1.5 py-0.5 rounded border border-white/10">
                        {refCode}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono text-slate-400">
                        {new Date(req.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                      </span>
                      <button
                        onClick={(e) => handleDelete(req._id, e)}
                        title="Delete request"
                        className="p-1 rounded-md text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Compact, Centered Photo Showcase */}
                  <div className="relative w-full h-40 bg-ink-950 overflow-hidden flex items-center justify-center flex-shrink-0 border-b border-white/5">
                    {req.photo ? (
                      <>
                        {/* Soft blurred ambient background */}
                        <img
                          src={req.photo}
                          alt=""
                          aria-hidden="true"
                          className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-35 scale-110"
                        />
                        {/* Full, centered, uncropped photo */}
                        <img
                          src={req.photo}
                          alt={req.name}
                          className="relative z-10 max-h-full max-w-full object-contain object-center transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </>
                    ) : (
                      <div
                        className="w-full h-full flex flex-col items-center justify-center gap-1.5"
                        style={{
                          background: `radial-gradient(circle at 50% 45%, rgba(${meta.glow}, 0.2), #0A0F1D 80%)`,
                        }}
                      >
                        <div
                          className="w-14 h-14 rounded-full flex items-center justify-center font-display text-2xl font-bold border-2"
                          style={{
                            borderColor: `rgba(${meta.glow}, 0.45)`,
                            color: meta.color,
                            background: 'rgba(10,15,29,0.75)',
                          }}
                        >
                          {req.name?.[0]?.toUpperCase() || '?'}
                        </div>
                        <span className="text-[9px] font-mono uppercase tracking-widest text-slate-500">
                          No Photo
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Compact Card Body */}
                  <div className="p-3 space-y-2 flex-1">
                    {/* Name, Club, Role & Jersey # */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-base text-white font-bold truncate group-hover:text-amber-400 transition-colors">
                          {req.name}
                        </h3>
                        {req.club && (
                          <p className="text-[11px] text-slate-400 truncate flex items-center gap-1">
                            <Shield className="w-2.5 h-2.5 text-amber-400 flex-shrink-0" />
                            <span className="truncate">{req.club}</span>
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        {req.role && (
                          <span className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${meta.badge}`}>
                            <span>{meta.icon}</span>
                            <span>{req.role}</span>
                          </span>
                        )}
                        {req.jerseyNumber && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-400/30 text-[9px] font-mono font-bold text-amber-400">
                            #{req.jerseyNumber}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Compact Cricket Grid */}
                    <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
                      <div className="px-2 py-1 rounded-lg bg-white/5 border border-white/5 truncate">
                        <span className="text-white/50 block text-[8px] uppercase">Batting</span>
                        <span className="text-white font-semibold truncate block">
                          {req.battingStyle || '—'}
                        </span>
                      </div>
                      <div className="px-2 py-1 rounded-lg bg-white/5 border border-white/5 truncate">
                        <span className="text-white/50 block text-[8px] uppercase">Bowling</span>
                        <span className="text-white font-semibold truncate block">
                          {req.bowlingStyle && req.bowlingStyle !== 'N/A' ? req.bowlingStyle : 'N/A'}
                        </span>
                      </div>
                    </div>

                    {/* Quick contact / GS Division chips */}
                    {(req.phone || req.gsDivision) && (
                      <div className="flex flex-wrap gap-1 text-[10px] text-white/90">
                        {req.phone && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 border border-white/5">
                            <Phone className="w-2.5 h-2.5 text-emerald-400" /> {req.phone}
                          </span>
                        )}
                        {req.gsDivision && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 border border-white/5">
                            <MapPin className="w-2.5 h-2.5 text-sky-400" /> {req.gsDivision}
                          </span>
                        )}
                      </div>
                    )}

                    {req.status === 'rejected' && req.rejectReason && (
                      <div className="text-[11px] text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-2.5 py-1 truncate">
                        Reason: {req.rejectReason}
                      </div>
                    )}
                  </div>

                  {/* Compact Card Footer Actions */}
                  <div
                    className="px-3 py-2 bg-black/25 border-t border-white/10 flex items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => openDetailModal(req)}
                      className="flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-mono font-bold text-white bg-white/5 hover:bg-white/10 border border-white/10 hover:border-amber-400/50 transition-all flex items-center justify-center gap-1"
                    >
                      <Eye className="w-3 h-3 text-amber-400" /> Details
                    </button>

                    {tab === 'pending' && (
                      <>
                        <button
                          onClick={() => { setApproveId(req._id); setBasePrice(''); }}
                          disabled={actioning === req._id}
                          title="Quick Approve"
                          className="py-1.5 px-2.5 rounded-lg text-[11px] font-bold bg-emerald-500 hover:bg-emerald-600 text-white transition-all disabled:opacity-40 flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" /> Accept
                        </button>
                        <button
                          onClick={() => { setRejectId(req._id); setRejectMsg(''); }}
                          disabled={actioning === req._id}
                          title="Reject"
                          className="py-1.5 px-2 rounded-lg text-[11px] font-bold border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-40"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </>
                    )}

                    {tab === 'rejected' && (
                      <button
                        onClick={() => { setApproveId(req._id); setBasePrice(''); }}
                        disabled={actioning === req._id}
                        className="py-1.5 px-2.5 rounded-lg text-[11px] font-bold bg-emerald-500 hover:bg-emerald-600 text-white transition-all disabled:opacity-40 flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" /> Approve
                      </button>
                    )}

                    {tab === 'approved' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-emerald-400 px-2">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Added
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── PLAYER DETAILS INSPECTION MODAL ─────────────────────────────────── */}
        {detailReq && (() => {
          const meta = getRoleMeta(detailReq.role);
          const refCode = `CRIC-${detailReq._id.toString().slice(-6).toUpperCase()}`;
          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
              style={{ background: 'rgba(5, 8, 18, 0.78)', backdropFilter: 'blur(8px)' }}
              onClick={() => setDetailReq(null)}
            >
              <div
                className="relative w-full max-w-lg rounded-3xl border border-white/15 bg-surface overflow-hidden shadow-2xl animate-slide-up my-auto"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Accent Header Bar */}
                <div
                  className="h-1.5 w-full"
                  style={{ background: `linear-gradient(90deg, ${meta.color}, #F59E0B, ${meta.color})` }}
                />

                {/* Modal Photo Showcase + Header */}
                <div className="relative border-b border-white/10">
                  <button
                    onClick={() => setDetailReq(null)}
                    className="absolute top-3 right-3 z-20 p-2 rounded-xl bg-black/60 backdrop-blur-md border border-white/15 text-slate-300 hover:text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  {/* Large Clear Photo Area */}
                  {detailReq.photo ? (
                    <div className="relative w-full h-64 bg-ink-950 overflow-hidden flex items-center justify-center">
                      {/* Blurred ambient fill behind photo */}
                      <img
                        src={detailReq.photo}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-35 scale-110"
                      />
                      <img
                        src={detailReq.photo}
                        alt={detailReq.name}
                        className="relative z-10 max-h-full max-w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div
                      className="w-full h-36 flex items-center justify-center"
                      style={{
                        background: `radial-gradient(circle at 50% 40%, rgba(${meta.glow}, 0.22), #0A0F1D 85%)`,
                      }}
                    >
                      <div
                        className="w-20 h-20 rounded-full flex items-center justify-center font-display text-4xl font-bold border-2"
                        style={{
                          borderColor: `rgba(${meta.glow}, 0.5)`,
                          color: meta.color,
                          background: 'rgba(10,15,29,0.75)',
                        }}
                      >
                        {detailReq.name?.[0]?.toUpperCase() || '?'}
                      </div>
                    </div>
                  )}

                  {/* Player Identity Strip */}
                  <div
                    className="p-5 space-y-2"
                    style={{
                      background: `radial-gradient(100% 100% at 90% 0%, rgba(${meta.glow}, 0.14) 0%, transparent 70%)`,
                    }}
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-md font-bold">
                        {refCode}
                      </span>
                      <span className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                        detailReq.status === 'approved'
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : detailReq.status === 'rejected'
                          ? 'bg-red-500/15 text-red-400 border-red-500/30'
                          : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                      }`}>
                        {detailReq.status === 'approved' ? <CheckCircle2 className="w-3 h-3" /> : detailReq.status === 'rejected' ? <XCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        {detailReq.status?.toUpperCase()}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <h3 className="font-display text-2xl text-white font-bold leading-tight">
                        {detailReq.name}
                      </h3>
                      <div className="flex items-center gap-2 flex-wrap">
                        {detailReq.role && (
                          <span className={`inline-flex items-center gap-1 text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full border ${meta.badge}`}>
                            {meta.icon} {detailReq.role}
                          </span>
                        )}
                        {detailReq.club && (
                          <span className="text-xs text-white/90 font-semibold flex items-center gap-1">
                            <Shield className="w-3.5 h-3.5 text-amber-400" /> {detailReq.club}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Modal Body: Full Details */}
                <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
                  {/* Cricket Profile & Club */}
                  <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                      <span className="text-[10px] text-white/50 uppercase block tracking-wider">Batting Style</span>
                      <span className="text-white font-semibold mt-1 block">{detailReq.battingStyle || 'Not specified'}</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                      <span className="text-[10px] text-white/50 uppercase block tracking-wider">Bowling Style</span>
                      <span className="text-white font-semibold mt-1 block">{detailReq.bowlingStyle || 'N/A'}</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                      <span className="text-[10px] text-white/50 uppercase block tracking-wider">Club / Team</span>
                      <span className="text-white font-semibold mt-1 block truncate">{detailReq.club || 'Independent'}</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                      <span className="text-[10px] text-white/50 uppercase block tracking-wider">Submitted</span>
                      <span className="text-white font-semibold mt-1 block">
                        {new Date(detailReq.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                  </div>

                  {/* Contact & GS Division */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                      <span className="text-[10px] font-mono text-white/50 uppercase block tracking-wider mb-1">Phone Number</span>
                      <div className="flex items-center gap-2 text-white font-semibold">
                        <Phone className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                        {detailReq.phone ? (
                          <a href={`tel:${detailReq.phone}`} className="hover:text-amber-400 transition-colors font-mono">
                            {detailReq.phone}
                          </a>
                        ) : <span className="text-white/40 font-normal">Not provided</span>}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 min-w-0">
                      <span className="text-[10px] font-mono text-white/50 uppercase block tracking-wider mb-1">GS Division</span>
                      <div className="flex items-center gap-2 text-white font-semibold min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
                        {detailReq.gsDivision ? (
                          <span className="truncate font-mono">{detailReq.gsDivision}</span>
                        ) : <span className="text-white/40 font-normal">Not provided</span>}
                      </div>
                    </div>
                  </div>

                  {detailReq.cricHeroesProfile && (
                    <a
                      href={detailReq.cricHeroesProfile}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-400 hover:text-amber-300"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> View CricHeroes / Stats Profile
                    </a>
                  )}

                  {/* Achievements */}
                  {detailReq.achievements && (
                    <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-1.5">
                      <div className="text-[10px] font-mono uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5" /> Career Highlights & Achievements
                      </div>
                      <p className="text-xs text-white/90 leading-relaxed">{detailReq.achievements}</p>
                    </div>
                  )}

                  {/* Reject Reason if already rejected */}
                  {detailReq.status === 'rejected' && detailReq.rejectReason && (
                    <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/25 text-xs text-red-300">
                      <span className="font-bold">Rejection Reason:</span> {detailReq.rejectReason}
                    </div>
                  )}

                  {/* Inline Reject Form */}
                  {detailRejectMode && (
                    <div className="p-4 rounded-2xl bg-red-500/5 border border-red-500/30 space-y-3 animate-fade-in">
                      <label className="block text-xs font-mono text-red-300 uppercase">
                        Rejection Reason (Optional)
                      </label>
                      <textarea
                        rows={2}
                        value={detailRejectMsg}
                        onChange={(e) => setDetailRejectMsg(e.target.value)}
                        placeholder="e.g. Incomplete info, duplicate entry..."
                        className="w-full rounded-xl p-3 text-xs bg-black/30 border border-red-500/30 text-white placeholder:text-slate-500 focus:outline-none focus:border-red-400 resize-none"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleReject(detailReq._id, detailRejectMsg)}
                          disabled={actioning === detailReq._id}
                          className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-red-500 hover:bg-red-600 text-white transition-all disabled:opacity-40"
                        >
                          {actioning === detailReq._id ? 'Rejecting...' : 'Confirm Reject'}
                        </button>
                        <button
                          onClick={() => setDetailRejectMode(false)}
                          className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-300 bg-white/5 hover:bg-white/10"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Modal Footer: Base Price + Accept / Reject */}
                {detailReq.status !== 'approved' && !detailRejectMode && (
                  <div className="p-5 bg-black/30 border-t border-white/10 space-y-3">
                    <div>
                      <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1.5">
                        Base Price (pts) — leave blank for room default ({room?.rules?.basePrice ?? 0.5} pts)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={detailBasePrice}
                        onChange={(e) => setDetailBasePrice(e.target.value)}
                        placeholder={`Default: ${room?.rules?.basePrice ?? 0.5} pts`}
                        className="w-full rounded-xl px-3.5 py-2.5 text-sm font-mono bg-white/5 border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                    <div className="flex gap-2.5">
                      <button
                        onClick={() => handleApprove(detailReq._id, detailBasePrice)}
                        disabled={actioning === detailReq._id}
                        className="flex-1 py-3 rounded-xl font-bold text-sm text-white bg-emerald-500 hover:bg-emerald-600 transition-all disabled:opacity-40 flex items-center justify-center gap-2 shadow-lg"
                      >
                        <Check className="w-4 h-4" />
                        {actioning === detailReq._id ? 'Adding to Auction...' : 'Accept & Add to Auction'}
                      </button>
                      {detailReq.status === 'pending' && (
                        <button
                          onClick={() => setDetailRejectMode(true)}
                          disabled={actioning === detailReq._id}
                          className="px-5 py-3 rounded-xl font-bold text-sm text-red-400 border border-red-500/35 hover:bg-red-500/10 transition-all flex items-center gap-1.5"
                        >
                          <X className="w-4 h-4" /> Reject
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {detailReq.status === 'approved' && (
                  <div className="p-4 bg-black/30 border-t border-white/10 flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Player is in the auction pool
                    </span>
                    <button
                      onClick={() => setDetailReq(null)}
                      className="px-5 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/15 text-white"
                    >
                      Close
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Quick Approve dialog (from card button) */}
        {approveId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(5, 8, 18, 0.75)', backdropFilter: 'blur(6px)' }}>
            <div className="glass-card rounded-3xl p-7 w-full max-w-sm space-y-5 shadow-2xl border border-white/15">
              <h3 className="font-display text-2xl text-white">✅ Accept Player</h3>
              <p className="text-sm text-slate-400">
                This will add the player to your auction pool as a bidding candidate.
              </p>
              <div>
                <label className="label">Base Price (pts) — leave blank to use room default</label>
                <input
                  className="input"
                  type="number" step="0.5" min="0"
                  placeholder={`Default: ${room?.rules?.basePrice ?? 0.5} pts`}
                  value={basePrice}
                  onChange={e => setBasePrice(e.target.value)}
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => handleApprove(approveId, basePrice)}
                  disabled={actioning === approveId}
                  className="flex-1 py-3 rounded-xl font-bold text-white text-sm bg-emerald-500 hover:bg-emerald-600 transition-all disabled:opacity-40">
                  {actioning === approveId ? '⏳ Adding...' : '✅ Confirm Accept'}
                </button>
                <button
                  onClick={() => setApproveId(null)}
                  className="px-5 py-3 rounded-xl font-bold text-slate-300 border border-white/15 hover:bg-white/5 text-sm transition-all">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Reject dialog (from card button) */}
        {rejectId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(5, 8, 18, 0.75)', backdropFilter: 'blur(6px)' }}>
            <div className="glass-card rounded-3xl p-7 w-full max-w-sm space-y-5 shadow-2xl border border-white/15">
              <h3 className="font-display text-2xl text-white">❌ Reject Registration</h3>
              <div>
                <label className="label">Reason (optional)</label>
                <textarea
                  className="input resize-none"
                  rows={3}
                  placeholder="e.g. Already registered, incomplete info..."
                  value={rejectMsg}
                  onChange={e => setRejectMsg(e.target.value)}
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => handleReject(rejectId, rejectMsg)}
                  disabled={actioning === rejectId}
                  className="flex-1 py-3 rounded-xl font-bold text-white text-sm bg-red-500 hover:bg-red-600 transition-all disabled:opacity-40">
                  {actioning === rejectId ? '⏳...' : '❌ Confirm Reject'}
                </button>
                <button
                  onClick={() => setRejectId(null)}
                  className="px-5 py-3 rounded-xl font-bold text-slate-300 border border-white/15 hover:bg-white/5 text-sm transition-all">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </CricBg>
  );
}
