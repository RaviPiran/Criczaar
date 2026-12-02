import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Trophy,
  Plus,
  Search,
  X,
  Upload,
  ArrowRight,
  BarChart3,
  Radio,
  Calendar,
  Hash,
  Copy,
  Check,
  Shield,
  LogOut,
  Sparkles,
  Play,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAuction } from '../context/AuctionContext';
import { getUserRooms, getFullRoom } from '../utils/api';
import CricBg from '../components/CricBg';
import criczaarLogo from '../logo.png';

function toBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

const STATUS_META = {
  active: {
    cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35',
    dot: 'bg-emerald-400 animate-pulse',
    accent: '#10B981',
    label: 'Live',
  },
  paused: {
    cls: 'bg-amber-500/15 text-amber-400 border-amber-500/35',
    dot: 'bg-amber-400',
    accent: '#F59E0B',
    label: 'Paused',
  },
  completed: {
    cls: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
    dot: 'bg-sky-400',
    accent: '#38BDF8',
    label: 'Completed',
  },
  setup: {
    cls: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/35',
    dot: 'bg-indigo-400',
    accent: '#6366F1',
    label: 'Setup',
  },
};

function StatusPill({ status }) {
  const s = STATUS_META[status] || STATUS_META.setup;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold border ${s.cls}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

export default function Tournaments() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { state, dispatch } = useAuction();

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [switching, setSwitching] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [tName, setTName] = useState('');
  const [tLogo, setTLogo] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all | live | completed
  const [selectedLeague, setSelectedLeague] = useState(null);
  const [copiedCode, setCopiedCode] = useState(null);
  const logoRef = useRef();

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    setLoading(true);
    try {
      const { data } = await getUserRooms();
      setRooms(data.data || []);
    } catch {
      /* silent */
    }
    setLoading(false);
  };

  // Group all rooms by tournament name
  const allLeagues = useMemo(() => {
    const map = {};
    rooms.forEach((room) => {
      const name = room.tournament?.name?.trim() || 'General Auctions';
      if (!map[name]) {
        map[name] = {
          name,
          logo: room.tournament?.logo || '',
          rooms: [],
          hasActive: false,
          hasLoaded: false,
        };
      }
      map[name].rooms.push(room);
      if (room.status === 'active' || room.status === 'paused') map[name].hasActive = true;
      if (state.room?._id === room._id) map[name].hasLoaded = true;
    });
    return Object.values(map);
  }, [rooms, state.room?._id]);

  // Filter leagues in sidebar by search
  const visibleLeagues = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allLeagues;
    return allLeagues.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.rooms.some(
          (r) => r.name?.toLowerCase().includes(q) || r.code?.toLowerCase().includes(q)
        )
    );
  }, [allLeagues, search]);

  // Keep a valid league selected automatically
  const activeLeague = useMemo(() => {
    if (visibleLeagues.length === 0) return null;
    if (selectedLeague) {
      const found = visibleLeagues.find((l) => l.name === selectedLeague);
      if (found) return found;
    }
    return visibleLeagues.find((l) => l.hasLoaded) || visibleLeagues[0];
  }, [visibleLeagues, selectedLeague]);

  const stageRooms = useMemo(() => {
    if (!activeLeague) return [];
    const q = search.trim().toLowerCase();
    return activeLeague.rooms.filter((r) => {
      const okStatus =
        statusFilter === 'all'
          ? true
          : statusFilter === 'completed'
          ? r.status === 'completed'
          : r.status !== 'completed';
      if (!okStatus) return false;
      if (!q || activeLeague.name.toLowerCase().includes(q)) return true;
      return r.name?.toLowerCase().includes(q) || r.code?.toLowerCase().includes(q);
    });
  }, [activeLeague, statusFilter, search]);

  const featuredRoom = useMemo(() => {
    if (!activeLeague) return null;
    return (
      activeLeague.rooms.find((r) => state.room?._id === r._id && r.status !== 'completed') ||
      activeLeague.rooms.find((r) => r.status === 'active') ||
      activeLeague.rooms.find((r) => r.status === 'paused') ||
      null
    );
  }, [activeLeague, state.room?._id]);

  const handleEnterRoom = async (room) => {
    const roomId = room._id || room;
    setSwitching(roomId);
    try {
      const { data } = await getFullRoom(roomId);
      dispatch({ type: 'SET_FULL_DATA', payload: data.data });
      setSwitching(null);
      if (data.data?.room?.status === 'completed') {
        navigate('/results');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setSwitching(null);
      toast.error(err?.response?.data?.message || 'Failed to load auction');
    }
  };

  const handleCreateNew = () => {
    if (!tName.trim()) {
      setShowCreate(true);
      return;
    }
    dispatch({ type: 'RESET' });
    navigate('/setup', { state: { tournament: { name: tName.trim(), logo: tLogo } } });
  };

  const copyCode = (e, code) => {
    e.stopPropagation();
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success(`Room code ${code} copied!`);
    setTimeout(() => setCopiedCode(null), 1600);
  };

  return (
    <CricBg className="min-h-screen flex flex-col">
      {/* Sleek Top Navigation */}
      <header className="relative z-10 flex items-center justify-between px-6 py-3.5 border-b border-white/[0.08] bg-[#0A0F1D]/85 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl border border-amber-500/30 p-1 flex items-center justify-center overflow-hidden"
            style={{ background: 'linear-gradient(135deg,rgba(245,158,11,0.22),rgba(10,15,29,0.9))' }}
          >
            <img src={criczaarLogo} alt="CricZaar" className="w-full h-full object-contain" />
          </div>
          <div>
            <div className="font-display text-xl text-white leading-none tracking-wide">
              CRIC<span className="text-amber-500">ZAAR</span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono tracking-[0.2em] uppercase mt-0.5">
              League Hub
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.07] text-xs text-slate-700">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            {user?.name}
          </div>
          {user?.role === 'admin' && (
            <button
              onClick={() => navigate('/admin')}
              className="text-xs font-semibold text-amber-400 hover:text-amber-300 transition-colors border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 rounded-xl flex items-center gap-1.5"
            >
              <Shield className="w-3.5 h-3.5" /> Admin
            </button>
          )}
          <button
            onClick={logout}
            className="text-xs font-semibold text-slate-400 hover:text-red-400 transition-colors border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 rounded-xl flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </header>

      {/* Split-Pane League Command Center */}
      <main className="relative z-10 flex-1 p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* LEFT RAIL: League Shelf */}
        <aside className="lg:col-span-4 xl:col-span-3 rounded-3xl bg-[#121829]/90 backdrop-blur-md border border-white/[0.08] p-4 flex flex-col gap-4 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="font-display text-xl text-white tracking-wide">Tournaments</h1>
              <p className="text-[11px] text-slate-400">
                {allLeagues.length} league{allLeagues.length !== 1 ? 's' : ''} · {rooms.length} auctions
              </p>
            </div>
            <button
              onClick={() => setShowCreate(true)}
              className="btn-primary px-3.5 py-2 text-xs rounded-xl"
            >
              <Plus className="w-3.5 h-3.5" /> New
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Find league or code..."
              className="input pl-9 py-2 text-xs rounded-xl"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* League List */}
          <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
            {loading ? (
              <div className="text-center py-12 text-xs text-slate-400">Loading leagues...</div>
            ) : visibleLeagues.length === 0 ? (
              <div className="text-center py-12 px-3 rounded-2xl border border-dashed border-white/[0.08] text-slate-400 text-xs">
                No leagues found.
              </div>
            ) : (
              visibleLeagues.map((league) => {
                const isSelected = activeLeague?.name === league.name;
                return (
                  <button
                    key={league.name}
                    onClick={() => setSelectedLeague(league.name)}
                    className={`w-full text-left rounded-2xl p-3 border transition-all flex items-center gap-3 ${
                      isSelected
                        ? 'bg-amber-500/12 border-amber-500/45 shadow-md shadow-amber-500/5'
                        : 'bg-[#0A0F1D]/55 border-white/[0.06] hover:border-white/[0.14] hover:bg-[#0A0F1D]/80'
                    }`}
                  >
                    <div
                      className={`w-11 h-11 rounded-xl overflow-hidden border flex items-center justify-center flex-shrink-0 ${
                        isSelected ? 'border-amber-500/50' : 'border-white/10 bg-[#121829]'
                      }`}
                    >
                      {league.logo ? (
                        <img src={league.logo} alt={league.name} className="w-full h-full object-cover" />
                      ) : (
                        <Trophy
                          className={`w-5 h-5 ${isSelected ? 'text-amber-400' : 'text-slate-500'}`}
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-display text-base tracking-wide truncate ${
                            isSelected ? 'text-white' : 'text-slate-700'
                          }`}
                        >
                          {league.name}
                        </span>
                        {league.hasActive && (
                          <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0" />
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                        {league.rooms.length} season{league.rooms.length !== 1 ? 's' : ''}
                      </div>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 flex-shrink-0 transition-transform ${
                        isSelected ? 'text-amber-400 translate-x-0.5' : 'text-slate-600'
                      }`}
                    />
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT STAGE: Selected League Arena */}
        <section className="lg:col-span-8 xl:col-span-9 rounded-3xl bg-[#121829]/85 backdrop-blur-md border border-white/[0.08] p-6 flex flex-col gap-6 shadow-xl relative overflow-hidden">
          {/* Ambient corner glow */}
          <div
            className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full opacity-[0.14] blur-3xl"
            style={{ background: 'radial-gradient(circle, #F59E0B, transparent 70%)' }}
          />

          {!activeLeague ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-20">
              <div className="w-16 h-16 rounded-3xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4">
                <Trophy className="w-8 h-8" />
              </div>
              <h2 className="font-display text-2xl text-white tracking-wide">
                Welcome to CricZaar
              </h2>
              <p className="text-slate-400 text-sm mt-1 max-w-md mb-6">
                Create your first tournament to set up teams, import players, and run a live cricket auction.
              </p>
              <button onClick={() => setShowCreate(true)} className="btn-primary px-6 py-3 text-sm rounded-2xl">
                <Plus className="w-4 h-4" /> Create First Tournament
              </button>
            </div>
          ) : (
            <>
              {/* League Spotlight Header */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-amber-500/40 bg-[#0A0F1D] flex items-center justify-center shadow-lg shadow-amber-500/10 flex-shrink-0">
                    {activeLeague.logo ? (
                      <img
                        src={activeLeague.logo}
                        alt={activeLeague.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Trophy className="w-7 h-7 text-amber-400" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="font-display text-3xl text-white tracking-wide">
                        {activeLeague.name}
                      </h2>
                      <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.08] text-slate-500">
                        {activeLeague.rooms.length} Season{activeLeague.rooms.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Select any season pass below to enter the auction room or inspect final squads.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <div className="flex items-center bg-[#0A0F1D] border border-white/[0.08] rounded-xl p-1 gap-0.5 text-xs">
                    {[
                      ['all', 'All'],
                      ['live', 'Active'],
                      ['completed', 'Done'],
                    ].map(([k, lbl]) => (
                      <button
                        key={k}
                        onClick={() => setStatusFilter(k)}
                        className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                          statusFilter === k
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'text-slate-400 hover:text-slate-700 border border-transparent'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => {
                      dispatch({ type: 'RESET' });
                      navigate('/setup', {
                        state: {
                          tournament: {
                            name: activeLeague.name === 'General Auctions' ? '' : activeLeague.name,
                            logo: activeLeague.logo,
                          },
                        },
                      });
                    }}
                    className="btn-primary px-4 py-2 text-xs rounded-xl"
                  >
                    <Plus className="w-4 h-4" /> New Season
                  </button>
                </div>
              </div>

              {/* Featured Live / Active Room Banner */}
              {featuredRoom && statusFilter !== 'completed' && (
                <div className="relative z-10 rounded-2xl bg-gradient-to-r from-amber-500/15 via-[#0A0F1D]/90 to-indigo-500/10 border border-amber-500/35 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 flex-shrink-0">
                      <Radio className="w-5 h-5 animate-pulse" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-bold flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> Active Room
                        </span>
                        <StatusPill status={featuredRoom.status} />
                      </div>
                      <div className="font-display text-xl text-white tracking-wide truncate mt-0.5">
                        {featuredRoom.name}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => copyCode(e, featuredRoom.code)}
                      className="px-3 py-2 rounded-xl bg-[#0A0F1D]/80 border border-white/[0.1] hover:border-amber-500/40 font-mono text-xs text-slate-600 hover:text-amber-400 flex items-center gap-1.5 transition-colors"
                    >
                      <Hash className="w-3.5 h-3.5" />
                      {featuredRoom.code}
                      {copiedCode === featuredRoom.code ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 opacity-60" />
                      )}
                    </button>

                    <button
                      onClick={() =>
                        state.room?._id === featuredRoom._id
                          ? navigate('/dashboard')
                          : handleEnterRoom(featuredRoom)
                      }
                      disabled={switching === featuredRoom._id}
                      className="btn-primary px-5 py-2.5 text-xs rounded-xl"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      {switching === featuredRoom._id
                        ? 'Loading...'
                        : state.room?._id === featuredRoom._id
                        ? 'Resume Room'
                        : 'Enter Room'}
                    </button>
                  </div>
                </div>
              )}

              {/* Seasons Grid */}
              <div className="relative z-10 flex-1">
                {stageRooms.length === 0 ? (
                  <div className="text-center py-14 rounded-2xl border border-dashed border-white/[0.1] text-slate-400 text-sm">
                    No seasons match this filter.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {stageRooms.map((room) => {
                      const isCurrentlyLoaded = state.room?._id === room._id;
                      const isSwitching = switching === room._id;
                      const isCompleted = room.status === 'completed';
                      const meta = STATUS_META[room.status] || STATUS_META.setup;

                      return (
                        <div
                          key={room._id}
                          className={`group rounded-2xl border overflow-hidden transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between ${
                            isCurrentlyLoaded
                              ? 'bg-amber-500/[0.06] border-amber-500/45'
                              : 'bg-[#0A0F1D]/75 border-white/[0.08] hover:border-white/[0.18]'
                          }`}
                        >
                          <div className="h-1 w-full" style={{ background: meta.accent }} />
                          <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                            <div>
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <h3 className="font-display text-lg text-white tracking-wide truncate">
                                  {room.name}
                                </h3>
                                <StatusPill status={room.status} />
                              </div>

                              <div className="flex items-center justify-between gap-2 mt-3 text-xs text-slate-400">
                                <button
                                  type="button"
                                  onClick={(e) => copyCode(e, room.code)}
                                  className="inline-flex items-center gap-1 font-mono px-2 py-0.5 rounded-lg bg-white/[0.04] border border-white/[0.07] hover:border-amber-500/40 text-slate-600 hover:text-amber-400 transition-colors"
                                >
                                  <Hash className="w-3 h-3" />
                                  {room.code}
                                  {copiedCode === room.code ? (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3 h-3 opacity-50" />
                                  )}
                                </button>

                                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                                  <Calendar className="w-3 h-3" />
                                  {new Date(room.createdAt).toLocaleDateString('en-IN', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                  })}
                                </span>
                              </div>
                            </div>

                            {isCurrentlyLoaded && !isCompleted ? (
                              <button
                                onClick={() => navigate('/dashboard')}
                                className="w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border border-amber-500/45 bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 transition-colors"
                              >
                                <Radio className="w-3.5 h-3.5 animate-pulse" />
                                Currently Active
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            ) : isCompleted ? (
                              <button
                                onClick={() => handleEnterRoom(room)}
                                disabled={isSwitching}
                                className="w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border border-sky-500/35 bg-sky-500/10 text-sky-400 hover:bg-sky-500/20 transition-colors disabled:opacity-40"
                              >
                                <BarChart3 className="w-3.5 h-3.5" />
                                {isSwitching ? 'Loading...' : 'View Results'}
                              </button>
                            ) : (
                              <button
                                onClick={() => handleEnterRoom(room)}
                                disabled={isSwitching}
                                className="w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border border-indigo-500/40 bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25 transition-colors disabled:opacity-40"
                              >
                                {isSwitching ? 'Loading...' : 'Enter Auction'}
                                {!isSwitching && <ArrowRight className="w-3.5 h-3.5" />}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </main>

      {/* Create Tournament Modal */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowCreate(false)}
        >
          <div
            className="glass-card rounded-3xl w-full max-w-md overflow-hidden border border-white/10 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1.5 w-full bg-amber-500" />
            <div className="p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl text-white tracking-wide">
                      Create Tournament
                    </h2>
                    <p className="text-xs text-slate-400">Set up a new league &amp; first auction</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCreate(false)}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col items-center gap-2.5">
                <div
                  onClick={() => logoRef.current?.click()}
                  className="w-24 h-24 rounded-2xl border-2 border-dashed border-white/20 bg-white/[0.03] flex items-center justify-center cursor-pointer hover:border-amber-400/60 transition-colors overflow-hidden"
                >
                  {tLogo ? (
                    <img src={tLogo} alt="logo" className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-center text-slate-400">
                      <Upload className="w-6 h-6 mx-auto mb-1 opacity-70" />
                      <div className="text-[11px]">Upload Logo</div>
                    </div>
                  )}
                </div>
                <input
                  ref={logoRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    if (e.target.files[0]) setTLogo(await toBase64(e.target.files[0]));
                  }}
                />
                {tLogo && (
                  <button
                    onClick={() => {
                      setTLogo('');
                      if (logoRef.current) logoRef.current.value = '';
                    }}
                    className="text-xs text-slate-400 hover:text-red-400 transition-colors"
                  >
                    Remove logo
                  </button>
                )}
              </div>

              <div>
                <label className="label">Tournament Name *</label>
                <input
                  value={tName}
                  onChange={(e) => setTName(e.target.value)}
                  placeholder="e.g. IPL 2025, Office League..."
                  autoFocus
                  onKeyDown={(e) => e.key === 'Enter' && tName.trim() && handleCreateNew()}
                  className="input"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/[0.07]">
                <button onClick={() => setShowCreate(false)} className="btn-ghost px-5 py-2.5 text-sm">
                  Cancel
                </button>
                <button
                  onClick={handleCreateNew}
                  disabled={!tName.trim()}
                  className="btn-primary px-6 py-2.5 text-sm"
                >
                  Setup Auction <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </CricBg>
  );
}
