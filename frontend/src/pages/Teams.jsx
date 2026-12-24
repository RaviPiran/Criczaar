import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Shield,
  Plus,
  Search,
  LayoutGrid,
  Table2,
  X,
  Upload,
  Download,
  Pencil,
  Trash2,
  KeyRound,
  Copy,
  Check,
  Users,
  Lock,
  Wallet,
} from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import { getTeamsByRoom, createTeam, updateTeam, deleteTeam } from '../utils/api';
import TeamCard from '../components/TeamCard';
import PlayerCard from '../components/PlayerCard';
import CricBg from '../components/CricBg';
import { downloadTeamCard } from '../utils/teamPoster';

const COLORS = [
  '#F59E0B',
  '#6366F1',
  '#10B981',
  '#EF4444',
  '#38BDF8',
  '#F97316',
  '#A855F7',
  '#F43F5E',
  '#14B8A6',
  '#FBBF24',
];

function toBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

// Compact Bid Link & Code bar used inside the Team Detail Modal
function TeamBidLinkBar({ team, roomCode }) {
  const [copied, setCopied] = useState(null);
  if (!team?.teamCode || !roomCode) return null;
  const link = `${window.location.origin}/team/${roomCode}`;

  const copy = (text, key, label) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    toast.success(`${label} copied!`);
    setTimeout(() => setCopied(null), 1800);
  };

  return (
    <div className="mx-5 mt-4 rounded-2xl bg-[#0A0F1D]/80 border border-amber-500/25 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 flex-shrink-0">
          <KeyRound className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
            Franchise Bid Link · Code{' '}
            <span className="text-amber-400 font-bold tracking-[0.2em] ml-1">{team.teamCode}</span>
          </div>
          <div className="truncate text-slate-600 font-mono text-[11px] mt-0.5">{link}</div>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          onClick={() => copy(link, 'link', 'Bid link')}
          className="btn-ghost px-3 py-1.5 text-[11px]"
        >
          {copied === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          Copy Link
        </button>
        <button
          onClick={() => copy(team.teamCode, 'code', 'Team code')}
          className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 font-semibold text-[11px] flex items-center gap-1.5 transition-colors"
        >
          {copied === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          Copy Code
        </button>
      </div>
    </div>
  );
}

// Popup shown when a team is clicked — squad as full player cards
function TeamDetailModal({ team, onClose, room }) {
  if (!team) return null;
  const spent = Math.max(0, (team.budget || 0) - (team.budgetLeft ?? 0));
  const pct = team.budget > 0 ? Math.round((spent / team.budget) * 100) : 0;
  const entries = team.players || [];
  const color = team.color || '#F59E0B';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="glass-card rounded-3xl w-full max-w-4xl max-h-[88vh] overflow-hidden flex flex-col border border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1.5 w-full flex-shrink-0" style={{ background: color }} />
        <div className="p-5 flex items-center gap-4 border-b border-white/[0.08] flex-shrink-0">
          <div
            className="w-14 h-14 rounded-2xl overflow-hidden border-2 flex-shrink-0 shadow-lg"
            style={{ borderColor: color }}
          >
            {team.logo ? (
              <img src={team.logo} alt={team.name} className="w-full h-full object-cover" />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center font-display text-2xl text-white"
                style={{ background: color }}
              >
                {team.name?.[0]}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-display text-2xl text-slate-900 tracking-wide truncate">
              {team.name}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 mt-1">
              <span>
                Spent <strong style={{ color }}>{Math.round(spent).toLocaleString()} pts</strong>
              </span>
              <span>·</span>
              <span>
                Left <strong className="text-slate-700">{Math.round(team.budgetLeft ?? 0).toLocaleString()} pts</strong>
              </span>
              <span>·</span>
              <span>{pct}% used</span>
              <span>·</span>
              <span>
                {entries.length}/{team.slots} slots filled
              </span>
            </div>
          </div>
          <button
            onClick={() =>
              downloadTeamCard(team, room)
                .then(() => toast.success('Card downloaded!'))
                .catch(() => toast.error('Could not generate card'))
            }
            className="btn-ghost px-3.5 py-2 text-xs flex-shrink-0"
          >
            <Download className="w-3.5 h-3.5" /> Download Card
          </button>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-white/[0.06] transition-colors flex-shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <TeamBidLinkBar team={team} roomCode={room?.code} />

        <div className="p-5 overflow-y-auto">
          {entries.length === 0 ? (
            <div className="text-center text-slate-400 py-16">
              <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No players bought yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {entries.map((entry, i) => {
                const p = entry.player || entry;
                const flatPlayer = {
                  ...p,
                  status: entry.isRetained ? 'retained' : 'sold',
                  soldPrice: entry.soldPrice ?? p.soldPrice,
                  soldTo: { name: team.name, color },
                };
                return <PlayerCard key={p._id || i} player={flatPlayer} />;
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Centered Modal for Adding or Editing a Team
function TeamFormModal({ open, editingTeam, form, setForm, loading, logoRef, onLogo, onSave, onClose }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="glass-card rounded-3xl w-full max-w-lg overflow-hidden border border-white/10 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1.5 w-full" style={{ background: form.color || '#F59E0B' }} />
        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl overflow-hidden border-2 flex items-center justify-center font-display text-lg text-white"
                style={{ borderColor: form.color, background: form.logo ? 'transparent' : form.color }}
              >
                {form.logo ? (
                  <img src={form.logo} alt="preview" className="w-full h-full object-cover" />
                ) : (
                  (form.name?.[0] || 'T').toUpperCase()
                )}
              </div>
              <div>
                <h3 className="font-display text-xl text-slate-900 tracking-wide">
                  {editingTeam ? `Edit ${editingTeam.name}` : 'New Franchise'}
                </h3>
                <p className="text-xs text-slate-400">Configure purse, squad slots & identity</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-white/[0.06] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="label">Team Name *</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Mumbai Indians"
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && onSave()}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Budget (pts)</label>
                <input
                  className="input font-orbitron"
                  type="number"
                  value={form.budget}
                  min="100"
                  onChange={(e) => setForm((f) => ({ ...f, budget: +e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Player Slots</label>
                <input
                  className="input font-orbitron"
                  type="number"
                  value={form.slots}
                  min="3"
                  max="25"
                  onChange={(e) => setForm((f) => ({ ...f, slots: +e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className="label">Franchise Color</label>
              <div className="flex items-center gap-2 flex-wrap">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, color: c }))}
                    className={`w-7 h-7 rounded-full transition-transform ${
                      form.color === c ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#121829]' : 'opacity-75 hover:opacity-100'
                    }`}
                    style={{ background: c }}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="label">Team Logo</label>
              <div
                onClick={() => logoRef.current?.click()}
                className="input flex items-center justify-between gap-3 cursor-pointer min-h-[46px] hover:border-amber-500/40"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {form.logo ? (
                    <>
                      <img src={form.logo} alt="logo" className="h-7 w-7 rounded-lg object-cover" />
                      <span className="text-xs text-slate-700 truncate">Logo uploaded</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-400 text-sm">Click to upload logo (&lt; 2MB)</span>
                    </>
                  )}
                </div>
                {form.logo && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setForm((f) => ({ ...f, logo: '' }));
                      if (logoRef.current) logoRef.current.value = '';
                    }}
                    className="text-xs text-red-400 hover:text-red-300 px-2 py-0.5 rounded bg-red-500/10"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input type="file" accept="image/*" ref={logoRef} className="hidden" onChange={onLogo} />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/[0.07]">
            <button className="btn-ghost px-5 py-2.5 text-sm" onClick={onClose}>
              Cancel
            </button>
            <button className="btn-primary px-6 py-2.5 text-sm" onClick={onSave} disabled={loading}>
              {loading ? 'Saving...' : editingTeam ? 'Save Changes' : 'Create Franchise'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Teams() {
  const navigate = useNavigate();
  const { state, dispatch } = useAuction();
  const { room, teams } = state;

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', budget: 5000, slots: 11, logo: '', color: COLORS[0] });
  const [loading, setLoading] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [editingTeam, setEditingTeam] = useState(null);

  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('default'); // default | purse | squad | spent
  const [viewMode, setViewMode] = useState('cards'); // cards | table
  const logoRef = useRef();

  useEffect(() => {
    if (!room) {
      navigate('/dashboard');
      return;
    }
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    try {
      const { data } = await getTeamsByRoom(room._id);
      dispatch({ type: 'UPDATE_TEAMS', payload: data.data });
    } catch {
      toast.error('Failed to load teams');
    }
  };

  const handleLogo = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) {
      toast.error('Logo must be under 2MB');
      return;
    }
    const b64 = await toBase64(f);
    setForm((frm) => ({ ...frm, logo: b64 }));
  };

  const openAddModal = () => {
    setEditingTeam(null);
    setForm({
      name: '',
      budget: 5000,
      slots: 11,
      logo: '',
      color: COLORS[teams.length % COLORS.length],
    });
    setShowAdd(true);
  };

  const handleEditClick = (team) => {
    setEditingTeam(team);
    setForm({
      name: team.name,
      budget: team.budget,
      slots: team.slots,
      logo: team.logo || '',
      color: team.color || COLORS[0],
    });
    setShowAdd(true);
  };

  const closeForm = () => {
    setShowAdd(false);
    setEditingTeam(null);
    setForm({ name: '', budget: 5000, slots: 11, logo: '', color: COLORS[0] });
    if (logoRef.current) logoRef.current.value = '';
  };

  const handleSave = async () => {
    if (!form.name.trim()) return toast.error('Enter team name');
    setLoading(true);
    try {
      if (editingTeam) {
        // Keep "spent so far" consistent when the budget is changed
        const delta = form.budget - editingTeam.budget;
        const { data } = await updateTeam(editingTeam._id, {
          name: form.name.trim(),
          budget: form.budget,
          slots: form.slots,
          logo: form.logo,
          color: form.color,
          budgetLeft: Math.max(0, (editingTeam.budgetLeft ?? form.budget) + delta),
        });
        dispatch({
          type: 'UPDATE_TEAMS',
          payload: teams.map((t) => (t._id === data.data._id ? { ...t, ...data.data } : t)),
        });
        toast.success('Team updated!');
      } else {
        const { data } = await createTeam({
          ...form,
          name: form.name.trim(),
          budgetLeft: form.budget,
          room: room._id,
          players: [],
          retainedPlayers: [],
        });
        dispatch({ type: 'UPDATE_TEAMS', payload: [...teams, data.data] });
        toast.success('Team added!');
      }
      closeForm();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this team?')) return;
    try {
      await deleteTeam(id);
      dispatch({ type: 'UPDATE_TEAMS', payload: teams.filter((t) => t._id !== id) });
      toast.success('Deleted');
    } catch {
      toast.error('Failed');
    }
  };

  // Aggregate league stats
  const totalBudget = teams.reduce((s, t) => s + (t.budget || 0), 0);
  const totalSpent = teams.reduce((s, t) => s + ((t.budget || 0) - (t.budgetLeft ?? 0)), 0);
  const totalPlayers = teams.reduce((s, t) => s + (t.players?.length || 0), 0);
  const totalSlots = teams.reduce((s, t) => s + (t.slots || 0), 0);
  const totalRetained = teams.reduce(
    (s, t) => s + (t.retainedPlayers?.length || t.players?.filter((p) => p.isRetained)?.length || 0),
    0
  );
  const overallSpendPct = totalBudget > 0 ? Math.min(100, Math.round((totalSpent / totalBudget) * 100)) : 0;

  // Filtered & sorted teams
  const visibleTeams = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q ? teams.filter((t) => t.name?.toLowerCase().includes(q)) : [...teams];
    if (sortBy === 'purse') {
      list.sort((a, b) => (b.budgetLeft ?? 0) - (a.budgetLeft ?? 0));
    } else if (sortBy === 'squad') {
      list.sort((a, b) => (b.players?.length || 0) - (a.players?.length || 0));
    } else if (sortBy === 'spent') {
      list.sort((a, b) => (b.budget - b.budgetLeft) - (a.budget - a.budgetLeft));
    }
    return list;
  }, [teams, search, sortBy]);

  return (
    <CricBg>
      <div className="p-6 space-y-6 animate-fade-in">
        {/* Page Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-lg shadow-amber-500/10">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-3xl text-slate-900 tracking-wide">Teams</h2>
                <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.08] text-slate-600">
                  {teams.length} registered
                </span>
              </div>
              <p className="text-slate-400 text-xs mt-0.5">
                Manage franchises, track purse remaining &amp; inspect live squads
              </p>
            </div>
          </div>

          <button className="btn-primary px-5 py-2.5 text-sm" onClick={openAddModal}>
            <Plus className="w-4 h-4" /> Add Team
          </button>
        </div>

        {/* Unified League Purse & Roster Strip */}
        <div className="rounded-2xl bg-[#121829]/85 backdrop-blur-md border border-white/[0.08] p-4 sm:p-5 shadow-lg shadow-black/25">
          <div className="grid grid-cols-2 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-2 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-slate-500">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <div className="font-orbitron text-lg font-bold text-slate-900">{teams.length}</div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                  Franchises
                </div>
              </div>
            </div>

            <div className="lg:col-span-3 flex items-center gap-3 lg:border-l lg:border-white/[0.07] lg:pl-4">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <div className="font-orbitron text-lg font-bold text-indigo-400">
                  {totalPlayers}
                  <span className="text-xs font-normal text-slate-500"> / {totalSlots}</span>
                </div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                  Squads Filled
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 flex items-center gap-3 lg:border-l lg:border-white/[0.07] lg:pl-4">
              <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <div className="font-orbitron text-lg font-bold text-sky-400">{totalRetained}</div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                  Retained
                </div>
              </div>
            </div>

            <div className="col-span-2 lg:col-span-5 lg:border-l lg:border-white/[0.07] lg:pl-5">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-amber-400" /> League Purse Spent
                </span>
                <span className="font-orbitron text-xs font-semibold text-slate-700">
                  <span className="text-amber-400">{Math.round(totalSpent).toLocaleString()}</span>
                  <span className="text-slate-500"> / {totalBudget.toLocaleString()} pts ({overallSpendPct}%)</span>
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${overallSpendPct}%`,
                    background: 'linear-gradient(90deg, #F59E0B, #6366F1)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Search, Sort & View Controls */}
        {teams.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search franchise..."
                className="input pl-10 py-2 text-sm rounded-xl"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center flex-wrap gap-2">
              <div className="flex items-center bg-[#121829] border border-white/[0.08] rounded-xl p-1 gap-0.5 text-xs">
                {[
                  ['default', 'Default'],
                  ['purse', 'Purse Left'],
                  ['squad', 'Squad Size'],
                  ['spent', 'Spent'],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setSortBy(key)}
                    className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                      sortBy === key
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        : 'text-slate-400 hover:text-slate-700 border border-transparent'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center bg-[#121829] border border-white/[0.08] rounded-xl p-1 gap-0.5">
                <button
                  onClick={() => setViewMode('cards')}
                  title="Cards View"
                  className={`p-1.5 rounded-lg transition-colors ${
                    viewMode === 'cards'
                      ? 'bg-white/[0.1] text-amber-400'
                      : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('table')}
                  title="Table View"
                  className={`p-1.5 rounded-lg transition-colors ${
                    viewMode === 'table'
                      ? 'bg-white/[0.1] text-amber-400'
                      : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  <Table2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Teams List / Empty State */}
        {teams.length === 0 ? (
          <div className="glass-card text-center py-20 text-slate-400 rounded-3xl border border-dashed border-white/[0.12]">
            <Shield className="w-12 h-12 mx-auto mb-4 opacity-30 text-amber-400" />
            <p className="text-base text-slate-600 font-medium">No franchises registered yet</p>
            <p className="text-xs text-slate-400 mt-1 mb-5">
              Add teams here or configure them in the Setup Room.
            </p>
            <button className="btn-primary px-5 py-2.5 text-sm mx-auto" onClick={openAddModal}>
              <Plus className="w-4 h-4" /> Add First Team
            </button>
          </div>
        ) : visibleTeams.length === 0 ? (
          <div className="glass-card text-center py-14 text-slate-400 rounded-2xl">
            No teams matching &ldquo;{search}&rdquo;
          </div>
        ) : viewMode === 'cards' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {visibleTeams.map((t) => (
              <TeamCard
                key={t._id}
                team={t}
                roomCode={room?.code}
                onSelect={setSelectedTeam}
                onEdit={handleEditClick}
                onDelete={handleDelete}
              />
            ))}
          </div>
        ) : (
          /* High-Density Comparison Table View */
          <div className="rounded-2xl bg-[#121829]/90 border border-white/[0.08] overflow-hidden shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-[#0A0F1D]/60 text-[10px] font-mono uppercase tracking-widest text-slate-400">
                    <th className="py-3.5 px-4">Franchise</th>
                    <th className="py-3.5 px-3">Squad</th>
                    <th className="py-3.5 px-3">Purse Left</th>
                    <th className="py-3.5 px-3">Spent</th>
                    <th className="py-3.5 px-3">Max / Player</th>
                    <th className="py-3.5 px-3">Code</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-sm">
                  {visibleTeams.map((t) => {
                    const color = t.color || '#F59E0B';
                    const spent = Math.max(0, (t.budget || 0) - (t.budgetLeft ?? 0));
                    const pct = t.budget > 0 ? Math.round((spent / t.budget) * 100) : 0;
                    const playerCount = t.players?.length || 0;
                    const slotsLeft = Math.max(0, (t.slots || 0) - playerCount);
                    const maxPts =
                      slotsLeft > 0
                        ? Math.max(0, Math.floor((t.budgetLeft ?? 0) - (slotsLeft - 1) * 100))
                        : 0;
                    return (
                      <tr
                        key={t._id}
                        onClick={() => setSelectedTeam(t)}
                        className="hover:bg-white/[0.03] cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-9 h-9 rounded-xl overflow-hidden border-2 flex-shrink-0"
                              style={{ borderColor: color }}
                            >
                              {t.logo ? (
                                <img src={t.logo} alt={t.name} className="w-full h-full object-cover" />
                              ) : (
                                <div
                                  className="w-full h-full flex items-center justify-center font-display text-sm text-white"
                                  style={{ background: color }}
                                >
                                  {t.name?.[0]}
                                </div>
                              )}
                            </div>
                            <span className="font-display text-base text-slate-900 tracking-wide">
                              {t.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-orbitron text-xs text-slate-700">
                          {playerCount}/{t.slots}
                          {slotsLeft === 0 && (
                            <span className="ml-2 text-[10px] font-mono text-emerald-400">FULL</span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-orbitron font-bold text-slate-900">
                          {Math.round(t.budgetLeft ?? 0).toLocaleString()}
                          <span className="text-[11px] font-normal text-slate-400 ml-1">pts</span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <span className="font-orbitron text-xs font-semibold" style={{ color }}>
                              {Math.round(spent).toLocaleString()}
                            </span>
                            <span className="text-[10px] font-mono text-slate-500">({pct}%)</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-orbitron text-xs text-sky-400">
                          {slotsLeft === 0 ? '—' : maxPts.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-amber-400 tracking-wider">
                          {t.teamCode || '—'}
                        </td>
                        <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => handleEditClick(t)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-white/[0.06]"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(t._id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-white/[0.06]"
                              title="Remove"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <TeamFormModal
        open={showAdd}
        editingTeam={editingTeam}
        form={form}
        setForm={setForm}
        loading={loading}
        logoRef={logoRef}
        onLogo={handleLogo}
        onSave={handleSave}
        onClose={closeForm}
      />

      <TeamDetailModal
        team={selectedTeam}
        room={room}
        onClose={() => setSelectedTeam(null)}
      />
    </CricBg>
  );
}
