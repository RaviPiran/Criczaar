import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  LayoutDashboard,
  Users,
  Tv,
  Sliders,
  CalendarClock,
  ScrollText,
  ArrowLeft,
  RefreshCw,
  Search,
  X,
  Trash2,
  Coins,
  Trophy,
  Shield,
  Radio,
  Plus,
  Check,
  Pencil,
  RotateCcw,
  Clock,
  UserCog,
  AlertTriangle,
  UserPlus,
  KeyRound,
  Ban,
  CheckCircle2,
  Pause,
  Play,
  Square,
  Monitor,
  Copy,
  Download,
  UserCheck,
  ChevronRight,
  Crown,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getAdminStats,
  getAdminUsers,
  createAdminUser,
  updateUserRole,
  toggleUserSuspend,
  resetUserPassword,
  deleteUserAPI,
  getAdminRooms,
  adminDeleteRoom,
  adminSetRoomStatus,
  adminSetRoomSchedule,
  getAdminRoomPlayers,
  getAdminRoomTeams,
  getAdminRoomSnapshot,
  adminCorrectPrice,
  adminRevertPlayer,
  adminResetUnsold,
  adminAssignPlayer,
  getAdminLogs,
  createRoom,
} from '../utils/api';
import { getSocket } from '../utils/socket';
import CricBg from '../components/CricBg';
import criczaarLogo from '../logo.png';

const statusColors = {
  active: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  paused: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  completed: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
  setup: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
};

const roleColors = {
  admin: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  auctioneer: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
  viewer: 'bg-white/[0.06] text-slate-500 border-white/15',
};

const playerStatusColors = {
  sold: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  retained: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  unsold: 'bg-red-500/15 text-red-400 border-red-500/30',
  remaining: 'bg-white/[0.06] text-slate-400 border-white/15',
};

const actionMeta = {
  role_change: { icon: UserCog, color: 'text-sky-400', bg: 'bg-sky-500/15 border-sky-500/30' },
  user_delete: { icon: Trash2, color: 'text-red-400', bg: 'bg-red-500/15 border-red-500/30' },
  user_create: { icon: UserPlus, color: 'text-emerald-400', bg: 'bg-emerald-500/15 border-emerald-500/30' },
  user_suspend: { icon: Ban, color: 'text-amber-400', bg: 'bg-amber-500/15 border-amber-500/30' },
  password_reset: { icon: KeyRound, color: 'text-indigo-400', bg: 'bg-indigo-500/15 border-indigo-500/30' },
  room_status: { icon: RefreshCw, color: 'text-amber-400', bg: 'bg-amber-500/15 border-amber-500/30' },
  room_delete: { icon: Trash2, color: 'text-red-400', bg: 'bg-red-500/15 border-red-500/30' },
  price_correction: { icon: Coins, color: 'text-emerald-400', bg: 'bg-emerald-500/15 border-emerald-500/30' },
  player_revert: { icon: RotateCcw, color: 'text-amber-400', bg: 'bg-amber-500/15 border-amber-500/30' },
  player_assign: { icon: UserCheck, color: 'text-emerald-400', bg: 'bg-emerald-500/15 border-emerald-500/30' },
  pool_reset: { icon: RefreshCw, color: 'text-sky-400', bg: 'bg-sky-500/15 border-sky-500/30' },
};

function formatCountdown(targetMs, nowMs) {
  const diff = targetMs - nowMs;
  if (diff <= 0) return { text: 'Starting now', overdue: diff < -60000 };
  const totalSec = Math.floor(diff / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const parts = [];
  if (d) parts.push(`${d}d`);
  if (d || h) parts.push(`${h}h`);
  if (d || h || m) parts.push(`${m}m`);
  parts.push(`${s}s`);
  return { text: parts.join(' '), overdue: false };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function formatDateTime(dateLike) {
  const d = new Date(dateLike);
  if (isNaN(d.getTime())) return '—';
  let h = d.getHours();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${h}:${mm} ${ampm}`;
}

function useCountUp(target, duration = 700) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    const to = Number(target);
    if (Number.isNaN(to)) return;
    let raf, start;
    const step = (t) => {
      if (!start) start = t;
      const p = Math.min((t - start) / duration, 1);
      setVal(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

function MetricCard({ label, value, icon: Icon, color = '#F59E0B' }) {
  const numeric = typeof value === 'number' || (typeof value === 'string' && /^[\d,]+$/.test(value));
  const raw = numeric ? Number(String(value).replace(/,/g, '')) : 0;
  const n = useCountUp(raw);
  return (
    <div className="relative rounded-2xl bg-[#121829]/90 backdrop-blur-md border border-white/[0.08] p-5 overflow-hidden hover:border-white/[0.16] transition-all duration-200 hover:-translate-y-0.5 shadow-lg">
      <div
        className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full opacity-[0.12] blur-2xl"
        style={{ background: color }}
      />
      <div className="flex items-center justify-between mb-3 relative z-10">
        <span className="text-[11px] font-mono uppercase tracking-widest text-slate-400">{label}</span>
        {Icon && (
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center border"
            style={{ background: `${color}18`, borderColor: `${color}40`, color }}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className="font-orbitron font-bold text-2xl sm:text-3xl text-white relative z-10">
        {numeric ? n.toLocaleString() : value}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [userQuery, setUserQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [roomQuery, setRoomQuery] = useState('');
  const [roomStatusFilter, setRoomStatusFilter] = useState('all');

  // Live Control tab
  const [liveRoomId, setLiveRoomId] = useState('');
  const [livePlayers, setLivePlayers] = useState([]);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveStatusFilter, setLiveStatusFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [editPrice, setEditPrice] = useState('');
  const [snapshot, setSnapshot] = useState(null);
  const [snapshotLoading, setSnapshotLoading] = useState(false);

  // Activity Log tab
  const [logs, setLogs] = useState([]);
  const [logsLoaded, setLogsLoaded] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);

  // Upcoming Auctions tab
  const [now, setNow] = useState(Date.now());
  const [scheduleEditId, setScheduleEditId] = useState(null);
  const [scheduleEditValue, setScheduleEditValue] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newRoom, setNewRoom] = useState({ name: '', tournament: '', scheduledAt: '' });
  const [creating, setCreating] = useState(false);

  // User & Access Management modals
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUserForm, setNewUserForm] = useState({ name: '', email: '', password: '', role: 'auctioneer' });
  const [creatingUser, setCreatingUser] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');
  const [resettingPassword, setResettingPassword] = useState(false);

  // Live Control: teams, force-assign & bulk actions
  const [liveQuery, setLiveQuery] = useState('');
  const [liveTeams, setLiveTeams] = useState([]);
  const [assignTarget, setAssignTarget] = useState(null);
  const [assignTeamId, setAssignTeamId] = useState('');
  const [assignPrice, setAssignPrice] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [resettingPool, setResettingPool] = useState(false);

  useEffect(() => {
    if (tab !== 'upcoming') return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [tab]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [s, u, r] = await Promise.all([getAdminStats(), getAdminUsers(), getAdminRooms()]);
      setStats(s.data.data);
      setUsers(u.data.data);
      setRooms(r.data.data);
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Failed to load admin data';
      setLoadError(msg);
      toast.error(msg);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRoleChange = async (id, role) => {
    try {
      await updateUserRole(id, role);
      setUsers((prev) => prev.map((u) => (u._id === id ? { ...u, role } : u)));
      toast.success('Role updated');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update role');
    }
  };

  const handleDeleteUser = async (id, name) => {
    if (!window.confirm(`Delete user "${name}"? This cannot be undone.`)) return;
    try {
      await deleteUserAPI(id);
      setUsers((prev) => prev.filter((u) => u._id !== id));
      toast.success('User deleted');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to delete user');
    }
  };

  const handleCreateUser = async () => {
    if (!newUserForm.name.trim() || !newUserForm.email.trim() || !newUserForm.password) {
      toast.error('Fill in name, email, and password');
      return;
    }
    if (newUserForm.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setCreatingUser(true);
    try {
      const { data } = await createAdminUser(newUserForm);
      setUsers((prev) => [data.data, ...prev]);
      setNewUserForm({ name: '', email: '', password: '', role: 'auctioneer' });
      setShowCreateUser(false);
      toast.success(`Account created for ${data.data.name}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create user');
    }
    setCreatingUser(false);
  };

  const handleToggleSuspend = async (u) => {
    const nextSuspended = !u.suspended;
    try {
      await toggleUserSuspend(u._id, nextSuspended);
      setUsers((prev) => prev.map((x) => (x._id === u._id ? { ...x, suspended: nextSuspended } : x)));
      toast.success(nextSuspended ? `${u.name} suspended` : `${u.name} reactivated`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update user status');
    }
  };

  const handleResetPassword = async () => {
    if (!resetTarget) return;
    if (!resetPasswordVal || resetPasswordVal.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setResettingPassword(true);
    try {
      await resetUserPassword(resetTarget._id, resetPasswordVal);
      toast.success(`Password updated for ${resetTarget.name}`);
      setResetTarget(null);
      setResetPasswordVal('');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to reset password');
    }
    setResettingPassword(false);
  };

  const handleRoomStatus = async (id, status) => {
    try {
      await adminSetRoomStatus(id, status);
      setRooms((prev) => prev.map((r) => (r._id === id ? { ...r, status } : r)));
      toast.success('Status updated');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDeleteRoom = async (id, name) => {
    if (!window.confirm(`Delete room "${name}" and ALL its teams/players? This cannot be undone.`)) return;
    try {
      await adminDeleteRoom(id);
      setRooms((prev) => prev.filter((r) => r._id !== id));
      toast.success('Room deleted');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to delete room');
    }
  };

  const handleSetSchedule = async (id, isoValue) => {
    try {
      const scheduledAt = isoValue ? new Date(isoValue).toISOString() : null;
      const { data } = await adminSetRoomSchedule(id, scheduledAt);
      setRooms((prev) => prev.map((r) => (r._id === id ? { ...r, scheduledAt: data.data.scheduledAt } : r)));
      setScheduleEditId(null);
      toast.success(scheduledAt ? 'Schedule set' : 'Schedule cleared');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to set schedule');
    }
  };

  const handleCreateScheduledRoom = async () => {
    if (!newRoom.name.trim()) {
      toast.error('Enter a room name');
      return;
    }
    setCreating(true);
    try {
      const { data } = await createRoom({
        name: newRoom.name.trim(),
        tournament: { name: newRoom.tournament.trim() },
        scheduledAt: newRoom.scheduledAt ? new Date(newRoom.scheduledAt).toISOString() : null,
      });
      const room = data.data;
      setRooms((prev) => [
        {
          _id: room._id,
          name: room.name,
          code: room.code,
          status: room.status,
          tournament: room.tournament,
          createdAt: room.createdAt,
          scheduledAt: room.scheduledAt,
          owner: { name: user?.name, email: user?.email },
          teamCount: 0,
          playerCount: 0,
        },
        ...prev,
      ]);
      setNewRoom({ name: '', tournament: '', scheduledAt: '' });
      setShowCreateForm(false);
      toast.success(`"${room.name}" created${room.scheduledAt ? ' and scheduled' : ''}. Code: ${room.code}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create room');
    }
    setCreating(false);
  };

  // Live Control
  const loadLivePlayers = async (roomId) => {
    setLiveRoomId(roomId);
    setEditingId(null);
    if (!roomId) {
      setLivePlayers([]);
      setLiveTeams([]);
      setSnapshot(null);
      return;
    }
    setLiveLoading(true);
    try {
      const [pRes, tRes] = await Promise.all([
        getAdminRoomPlayers(roomId),
        getAdminRoomTeams(roomId),
      ]);
      setLivePlayers(pRes.data.data);
      setLiveTeams(tRes.data.data);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load players');
    }
    setLiveLoading(false);
  };

  const handleLiveTakeover = async (nextStatus) => {
    if (!liveRoomId) return;
    if (nextStatus === 'completed' && !window.confirm('End this auction and mark it completed?')) return;
    try {
      await adminSetRoomStatus(liveRoomId, nextStatus);
      setRooms((prev) => prev.map((r) => (r._id === liveRoomId ? { ...r, status: nextStatus } : r)));
      setSnapshot((prev) => (prev ? { ...prev, status: nextStatus } : prev));
      notifyRoom();
      toast.success(`Room set to ${nextStatus}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update room status');
    }
  };

  const handleResetUnsold = async () => {
    if (!liveRoomId) return;
    const unsoldCount = livePlayers.filter((p) => p.status === 'unsold').length;
    if (unsoldCount === 0) {
      toast.error('No unsold players to reset');
      return;
    }
    if (!window.confirm(`Reset ${unsoldCount} unsold player(s) back to the remaining pool?`)) return;
    setResettingPool(true);
    try {
      const { data } = await adminResetUnsold(liveRoomId);
      setLivePlayers((prev) => prev.map((p) => (p.status === 'unsold' ? { ...p, status: 'remaining' } : p)));
      notifyRoom();
      toast.success(`Reset ${data.data.modifiedCount} unsold player(s) to pool`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to reset unsold players');
    }
    setResettingPool(false);
  };

  const handleExportCSV = () => {
    if (livePlayers.length === 0) {
      toast.error('No players to export');
      return;
    }
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Name', 'Role', 'Status', 'Team', 'Price (pts)'],
      ...livePlayers.map((p) => [
        p.name,
        p.role || '',
        p.status,
        p.soldTo?.name || p.retainedBy?.name || '',
        ['sold', 'retained'].includes(p.status) ? p.soldPrice ?? 0 : '',
      ]),
    ];
    const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${snapshot?.code || 'auction'}-players.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exported!');
  };

  const openAssignModal = (player) => {
    setAssignTarget(player);
    setAssignTeamId(liveTeams[0]?._id || '');
    setAssignPrice(String(player.basePrice || 100));
  };

  const handleAssignPlayer = async () => {
    if (!assignTarget || !assignTeamId) {
      toast.error('Select a team');
      return;
    }
    const price = Number(assignPrice);
    if (Number.isNaN(price) || price < 0) {
      toast.error('Enter a valid price');
      return;
    }
    setAssigning(true);
    try {
      const { data } = await adminAssignPlayer(assignTarget._id, assignTeamId, price);
      setLivePlayers((prev) => prev.map((p) => (p._id === assignTarget._id ? data.data : p)));
      setLiveTeams((prev) =>
        prev.map((t) =>
          t._id === assignTeamId
            ? { ...t, budgetLeft: Math.round(((t.budgetLeft ?? 0) - price) * 100) / 100, players: [...(t.players || []), { player: assignTarget._id }] }
            : t
        )
      );
      notifyRoom();
      toast.success(`${assignTarget.name} assigned for ${price} pts`);
      setAssignTarget(null);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to assign player');
    }
    setAssigning(false);
  };

  useEffect(() => {
    if (!liveRoomId) return;
    let cancelled = false;
    setSnapshotLoading(true);
    getAdminRoomSnapshot(liveRoomId)
      .then(({ data }) => {
        if (!cancelled) setSnapshot(data.data);
      })
      .catch((err) => toast.error(err?.response?.data?.message || 'Failed to load snapshot'))
      .finally(() => {
        if (!cancelled) setSnapshotLoading(false);
      });

    const s = getSocket();
    s.emit('join-room', liveRoomId);

    const onBidUpdate = ({ currentBid, currentBidder }) =>
      setSnapshot((prev) => (prev ? { ...prev, currentBid, currentBidder } : prev));
    const onNextPlayer = (player) =>
      setSnapshot((prev) =>
        prev ? { ...prev, currentPlayer: player, currentBid: player?.basePrice || 0, currentBidder: null } : prev
      );
    const onRefreshSnapshot = () =>
      getAdminRoomSnapshot(liveRoomId)
        .then(({ data }) => setSnapshot(data.data))
        .catch(() => {});

    s.on('bid-update', onBidUpdate);
    s.on('next-player', onNextPlayer);
    s.on('player-result', onRefreshSnapshot);
    s.on('auction-paused', onRefreshSnapshot);
    s.on('auction-resumed', onRefreshSnapshot);
    s.on('admin-update', onRefreshSnapshot);

    return () => {
      cancelled = true;
      s.off('bid-update', onBidUpdate);
      s.off('next-player', onNextPlayer);
      s.off('player-result', onRefreshSnapshot);
      s.off('auction-paused', onRefreshSnapshot);
      s.off('auction-resumed', onRefreshSnapshot);
      s.off('admin-update', onRefreshSnapshot);
    };
  }, [liveRoomId]);

  const notifyRoom = () => {
    getSocket().emit('admin-update', { roomId: liveRoomId });
  };

  const startEditPrice = (player) => {
    setEditingId(player._id);
    setEditPrice(String(player.soldPrice ?? ''));
  };

  const saveEditPrice = async (player) => {
    const price = Number(editPrice);
    if (Number.isNaN(price) || price < 0) {
      toast.error('Enter a valid price');
      return;
    }
    try {
      await adminCorrectPrice(player._id, price);
      setLivePlayers((prev) => prev.map((p) => (p._id === player._id ? { ...p, soldPrice: price } : p)));
      setEditingId(null);
      notifyRoom();
      toast.success(`${player.name}'s price corrected to ${price} pts`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to correct price');
    }
  };

  const handleRevert = async (player) => {
    if (!window.confirm(`Send "${player.name}" back to the pool for re-auction? Any sale will be refunded to the team.`))
      return;
    try {
      await adminRevertPlayer(player._id);
      setLivePlayers((prev) =>
        prev.map((p) =>
          p._id === player._id
            ? { ...p, status: 'remaining', soldTo: null, soldPrice: null, retainedBy: null, retainPrice: null, isRetained: false }
            : p
        )
      );
      notifyRoom();
      toast.success(`${player.name} sent back to the pool`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to revert player');
    }
  };

  // Activity Log
  const loadLogs = async () => {
    setLogsLoading(true);
    try {
      const { data } = await getAdminLogs();
      setLogs(data.data);
      setLogsLoaded(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load activity log');
    }
    setLogsLoading(false);
  };

  useEffect(() => {
    if (tab === 'logs' && !logsLoaded) loadLogs();
  }, [tab, logsLoaded]);

  const filteredUsers = useMemo(
    () =>
      users.filter((u) => {
        if (roleFilter === 'suspended') {
          if (!u.suspended) return false;
        } else if (roleFilter !== 'all' && u.role !== roleFilter) {
          return false;
        }
        if (!userQuery.trim()) return true;
        const q = userQuery.toLowerCase();
        return u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
      }),
    [users, userQuery, roleFilter]
  );

  const filteredRooms = useMemo(
    () =>
      rooms.filter((r) => {
        if (roomStatusFilter !== 'all' && r.status !== roomStatusFilter) return false;
        if (!roomQuery.trim()) return true;
        const q = roomQuery.toLowerCase();
        return (
          r.name?.toLowerCase().includes(q) ||
          r.code?.toLowerCase().includes(q) ||
          r.owner?.email?.toLowerCase().includes(q)
        );
      }),
    [rooms, roomQuery, roomStatusFilter]
  );

  const filteredLivePlayers = useMemo(
    () =>
      livePlayers.filter((p) => {
        if (liveStatusFilter !== 'all' && p.status !== liveStatusFilter) return false;
        if (!liveQuery.trim()) return true;
        const q = liveQuery.toLowerCase();
        return (
          p.name?.toLowerCase().includes(q) ||
          p.soldTo?.name?.toLowerCase().includes(q) ||
          p.retainedBy?.name?.toLowerCase().includes(q)
        );
      }),
    [livePlayers, liveStatusFilter, liveQuery]
  );

  const upcomingRooms = useMemo(
    () =>
      rooms
        .filter((r) => r.status === 'setup' && r.scheduledAt)
        .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt)),
    [rooms]
  );
  const unscheduledRooms = useMemo(
    () => rooms.filter((r) => r.status === 'setup' && !r.scheduledAt),
    [rooms]
  );

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Users', count: users.length, icon: Users },
    { id: 'rooms', label: 'Rooms', count: rooms.length, icon: Tv },
    { id: 'live', label: 'Live Control', icon: Sliders },
    { id: 'upcoming', label: 'Upcoming', count: upcomingRooms.length, icon: CalendarClock },
    { id: 'logs', label: 'Activity Log', icon: ScrollText },
  ];

  const totalStatusRooms = stats
    ? Math.max(
        1,
        (stats.roomsByStatus.active || 0) +
          (stats.roomsByStatus.paused || 0) +
          (stats.roomsByStatus.setup || 0) +
          (stats.roomsByStatus.completed || 0)
      )
    : 1;

function AdminTrendChart({ rooms }) {
  const points = useMemo(() => {
    const counts = rooms.slice(0, 10).map((r) => (r.playerCount || 0) + (r.teamCount || 0) * 2);
    if (counts.length < 2) return [12, 24, 18, 34, 28, 42, 36, 52, 46, 60];
    return counts.reverse();
  }, [rooms]);

  const width = 520;
  const height = 110;
  const padX = 12;
  const padY = 14;
  const maxVal = Math.max(10, ...points);

  const coords = points.map((v, i) => {
    const x = padX + (i / Math.max(1, points.length - 1)) * (width - padX * 2);
    const y = height - padY - (v / maxVal) * (height - padY * 2);
    return { x, y };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height - 4} L ${coords[0].x.toFixed(1)} ${height - 4} Z`;

  return (
    <div className="w-full pt-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-28 overflow-visible">
        <defs>
          <linearGradient id="adminAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((r) => (
          <line
            key={r}
            x1={padX}
            y1={padY + r * (height - padY * 2)}
            x2={width - padX}
            y2={padY + r * (height - padY * 2)}
            stroke="rgba(148,163,184,0.12)"
            strokeDasharray="3 4"
          />
        ))}
        <path d={areaPath} fill="url(#adminAreaGrad)" />
        <path
          d={linePath}
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {coords.map((c, i) => (
          <circle key={i} cx={c.x} cy={c.y} r="3.2" fill="#121829" stroke="#38BDF8" strokeWidth="2" />
        ))}
      </svg>
    </div>
  );
}

  const activeRoomsPct = stats && stats.totalRooms > 0
    ? Math.round((((stats.roomsByStatus.active || 0) + (stats.roomsByStatus.completed || 0)) / stats.totalRooms) * 100)
    : 0;

  return (
    <CricBg className="min-h-screen">
      <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col lg:flex-row">
      {/* Left Sidebar matching reference */}
      <aside
        className="relative z-20 lg:w-64 lg:h-full lg:overflow-y-auto flex-shrink-0 border-b lg:border-b-0 lg:border-r border-white/[0.07] flex flex-col justify-between shadow-2xl"
        style={{ background: 'linear-gradient(180deg, #0D1324 0%, #0A0F1D 100%)' }}
      >
        <div className="p-4 space-y-5">
          {/* Brand */}
          <div className="flex items-center justify-between lg:justify-start gap-3 px-1">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-amber-400 p-1.5 flex items-center justify-center flex-shrink-0 shadow-lg shadow-amber-500/15 overflow-hidden">
                <img src={criczaarLogo} alt="CricZaar" className="w-full h-full object-contain" />
              </div>
              <div>
                <div className="font-display text-lg leading-none text-white tracking-wide">
                  CRIC<span className="text-amber-400">ZAAR</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Admin Console</div>
              </div>
            </div>

            <button
              onClick={() => navigate('/tournaments')}
              className="lg:hidden text-xs font-semibold text-slate-400 hover:text-white border border-white/[0.08] px-3 py-1.5 rounded-xl flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> App
            </button>
          </div>

          {/* Nav Items with solid orange active pill */}
          <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all flex-shrink-0 lg:w-full ${
                    active
                      ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-[#0A0F1D] font-semibold shadow-lg shadow-amber-500/20'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-400'}`} />
                    <span>{t.label}</span>
                  </span>
                  {t.count !== undefined && (
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                        active ? 'bg-black/20 text-white' : 'bg-white/[0.07] text-slate-400'
                      }`}
                    >
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Reference Cards (Live Spotlight + Usage + Visit App) */}
        <div className="hidden lg:block px-3.5 pb-4 space-y-2.5">
          <div
            className="rounded-2xl border border-white/[0.08] p-3.5 text-center space-y-2"
            style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)' }}
          >
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
              <Crown className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Live Room Control</div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                Take over bids, purses &amp; pools
              </div>
            </div>
            <button
              onClick={() => setTab('live')}
              className="w-full py-1.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 shadow-md shadow-amber-500/15 transition-all"
            >
              Open Live Control
            </button>
          </div>

          {stats && (
            <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Active / Done</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              </div>
              <div className="font-orbitron text-lg font-bold text-white">{activeRoomsPct}%</div>
              <div className="w-full h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-500"
                  style={{ width: `${activeRoomsPct}%` }}
                />
              </div>
              <div className="text-[10px] text-slate-400 font-mono">
                {(stats.roomsByStatus.active || 0) + (stats.roomsByStatus.completed || 0)} / {stats.totalRooms} rooms
              </div>
            </div>
          )}

          <button
            onClick={() => navigate('/tournaments')}
            className="w-full py-2 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-slate-300 hover:text-white flex items-center justify-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-amber-400" /> Visit Tournaments
          </button>
        </div>
      </aside>

      {/* Main Ocean-Blue Console */}
      <div
        className="relative z-10 flex-1 flex flex-col min-w-0 lg:h-full lg:overflow-hidden"
        style={{
          background:
            'radial-gradient(900px 500px at 85% 0%, rgba(99,102,241,0.12), transparent 60%), radial-gradient(800px 500px at 15% 100%, rgba(245,158,11,0.08), transparent 60%)',
        }}
      >
        {/* Top Welcome Header */}
        <header className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/[0.07]">
          <div>
            <h1 className="font-display text-2xl text-white tracking-wide">
              Welcome back, {user?.name?.split(' ')[0] || 'Admin'}!
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Here&apos;s what&apos;s happening across CricZaar today.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-xs font-semibold text-sky-300">
              Admin Pro
            </span>
            <button
              onClick={loadAll}
              title="Refresh data"
              className="text-xs font-semibold text-slate-300 hover:text-white transition-colors border border-white/[0.1] bg-white/[0.05] px-3.5 py-2 rounded-xl flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </header>

        {/* Main Body */}
        <main className={`flex-1 p-5 sm:p-6 ${tab === 'live' ? 'flex flex-col lg:overflow-hidden' : 'space-y-6 overflow-y-auto'}`}>
          <div key={tab} className={tab === 'live' ? 'page-enter flex-1 flex flex-col min-h-0' : 'page-enter'}>
            {loading ? (
              <div className="rounded-3xl bg-[#121829]/75 border border-white/[0.08] text-center py-20 text-slate-400">
                Loading admin telemetry...
              </div>
            ) : loadError ? (
              <div className="rounded-3xl bg-[#121829]/85 border border-red-500/30 text-center py-16 space-y-3">
                <AlertTriangle className="w-8 h-8 text-red-400 mx-auto" />
                <div className="text-red-400 font-semibold">{loadError}</div>
                <div className="text-slate-400 text-xs">
                  Check that <code className="text-amber-400">/api/admin</code> routes are mounted and you are signed in as admin.
                </div>
                <button onClick={loadAll} className="btn-ghost px-4 py-2 text-xs mx-auto">
                  Retry
                </button>
              </div>
            ) : tab === 'overview' ? (
              !stats ? null : (
                <div className="space-y-6">
                  {/* Ocean-Blue Hero Spotlight Banner (exact reference style) */}
                  <div
                    className="relative rounded-3xl border border-amber-500/30 p-6 sm:p-8 overflow-hidden shadow-2xl"
                    style={{
                      background: 'linear-gradient(120deg, #171E33 0%, #1D2542 55%, #121829 100%)',
                    }}
                  >
                    <div
                      className="pointer-events-none absolute -top-20 right-16 w-72 h-72 rounded-full opacity-35 blur-3xl"
                      style={{ background: '#38BDF8' }}
                    />
                    <div
                      className="pointer-events-none absolute -bottom-24 right-0 w-72 h-72 rounded-full opacity-20 blur-3xl"
                      style={{ background: '#F59E0B' }}
                    />

                    <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                      <div className="space-y-3 max-w-xl">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest bg-amber-500 text-white shadow">
                          PLATFORM CONTROL
                        </span>
                        <h2 className="font-display text-3xl sm:text-4xl text-white leading-tight tracking-wide">
                          Smart Control.
                          <br />
                          <span className="text-amber-400">Bigger Auctions.</span>
                        </h2>
                        <p className="text-sm text-sky-100/75 leading-relaxed">
                          {stats.totalMoneyTransacted.toLocaleString()} pts transacted across {stats.totalRooms} rooms, {stats.totalTeams} teams &amp; {stats.totalUsers} users.
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <button
                            onClick={() => setTab('live')}
                            className="px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 shadow-lg shadow-amber-500/25 flex items-center gap-1.5 transition-all hover:-translate-y-0.5"
                          >
                            Explore Live Control <ChevronRight className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setTab('users');
                              setShowCreateUser(true);
                            }}
                            className="px-4 py-2.5 rounded-full text-xs font-semibold text-sky-100 bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 transition-colors"
                          >
                            + Create User
                          </button>
                        </div>
                      </div>

                      {/* Styled Emblem Card on right */}
                      <div className="hidden md:flex items-center pr-2">
                        <div className="relative w-48 h-36 flex items-center justify-center">
                          <div className="absolute inset-0 rounded-3xl bg-sky-400/15 border border-sky-300/20 backdrop-blur-md rotate-3" />
                          <div className="relative z-10 flex flex-col items-center gap-2">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-400 p-2.5 shadow-xl shadow-amber-500/25 flex items-center justify-center">
                              <Shield className="w-8 h-8 text-white" />
                            </div>
                            <div className="px-3 py-1 rounded-full bg-[#0A0F1D]/80 border border-sky-400/30 text-[11px] font-mono text-sky-200">
                              {stats.roomsByStatus.active || 0} LIVE ROOMS
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 3-Column Admin Tools (matching Marketing Tools in reference) */}
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-lg text-white tracking-wide">Admin Tools</h3>
                      <button
                        onClick={() => setTab('logs')}
                        className="text-xs text-sky-300 hover:text-white flex items-center gap-1"
                      >
                        View activity log <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Tool 1: Users & Access */}
                      <div
                        onClick={() => setTab('users')}
                        className="group cursor-pointer rounded-2xl bg-[#121829]/85 hover:bg-[#171E33] border border-white/[0.08] hover:border-amber-500/40 p-5 flex items-center justify-between gap-4 transition-all duration-200 hover:-translate-y-1 shadow-lg"
                      >
                        <div className="space-y-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-500/35 flex items-center justify-center text-sky-400">
                            <Users className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="font-display text-lg text-white tracking-wide">Users &amp; Access</h4>
                            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                              Manage {stats.totalUsers} accounts, roles &amp; suspensions.
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30 group-hover:bg-amber-500 group-hover:text-white group-hover:border-transparent transition-colors">
                            Manage Users <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                        <div className="hidden sm:flex w-20 h-24 rounded-2xl bg-[#0A0F1D] border border-white/[0.08] p-2.5 flex-col justify-between flex-shrink-0">
                          <div className="w-7 h-7 rounded-full bg-sky-500/30 border border-sky-400/40 mx-auto" />
                          <div className="space-y-1">
                            <div className="w-full h-1.5 rounded bg-white/25" />
                            <div className="w-3/4 h-1.5 rounded bg-emerald-400/40 mx-auto" />
                          </div>
                        </div>
                      </div>

                      {/* Tool 2: Auction Rooms */}
                      <div
                        onClick={() => setTab('rooms')}
                        className="group cursor-pointer rounded-2xl bg-[#121829]/85 hover:bg-[#171E33] border border-white/[0.08] hover:border-amber-500/40 p-5 flex items-center justify-between gap-4 transition-all duration-200 hover:-translate-y-1 shadow-lg"
                      >
                        <div className="space-y-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-orange-500/35 flex items-center justify-center text-amber-400">
                            <Tv className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="font-display text-lg text-white tracking-wide">Auction Rooms</h4>
                            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                              Control {stats.totalRooms} rooms, statuses &amp; live takeovers.
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 group-hover:bg-amber-500 group-hover:text-white group-hover:border-transparent transition-colors">
                            View Rooms <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                        <div className="hidden sm:flex w-20 h-24 rounded-2xl bg-[#0A0F1D] border border-white/[0.08] p-2.5 flex-col justify-between flex-shrink-0">
                          <div className="w-full h-2 rounded bg-amber-500/70" />
                          <div className="w-full py-1 rounded bg-emerald-500/20 border border-emerald-400/30 text-[8px] font-bold text-center text-emerald-300">
                            LIVE
                          </div>
                          <div className="w-3/4 h-1.5 rounded bg-white/20" />
                        </div>
                      </div>

                      {/* Tool 3: Scheduled Auctions */}
                      <div
                        onClick={() => setTab('upcoming')}
                        className="group cursor-pointer rounded-2xl bg-[#121829]/85 hover:bg-[#171E33] border border-white/[0.08] hover:border-amber-500/40 p-5 flex items-center justify-between gap-4 transition-all duration-200 hover:-translate-y-1 shadow-lg"
                      >
                        <div className="space-y-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/35 flex items-center justify-center text-indigo-400">
                            <CalendarClock className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="font-display text-lg text-white tracking-wide">Scheduler</h4>
                            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                              {upcomingRooms.length} scheduled &amp; {unscheduledRooms.length} pending rooms.
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 group-hover:bg-amber-500 group-hover:text-white group-hover:border-transparent transition-colors">
                            Open Schedule <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                        <div className="hidden sm:flex w-20 h-24 rounded-2xl bg-[#0A0F1D] border border-white/[0.08] p-2.5 flex-col justify-between flex-shrink-0">
                          <div className="grid grid-cols-3 gap-1">
                            <div className="h-2 rounded bg-sky-400/30" />
                            <div className="h-2 rounded bg-orange-400/70" />
                            <div className="h-2 rounded bg-sky-400/30" />
                          </div>
                          <div className="w-full h-5 rounded bg-white/[0.06]" />
                          <div className="w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center ml-auto">
                            +
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Split: Performance Overview (4 KPIs + Chart) & Recent Rooms */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    <div className="lg:col-span-7 rounded-2xl bg-[#121829]/85 border border-white/[0.08] p-5 flex flex-col justify-between shadow-lg">
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="font-display text-lg text-white tracking-wide">Performance Overview</h3>
                          <span className="text-[11px] font-mono text-sky-300/80 flex items-center gap-1">
                            <TrendingUp className="w-3.5 h-3.5" /> All Rooms
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-2">
                          {[
                            { label: 'Users', val: stats.totalUsers, sub: 'registered', icon: Users, color: '#38BDF8' },
                            { label: 'Leagues', val: stats.totalTournaments, sub: 'tournaments', icon: Trophy, color: '#F59E0B' },
                            { label: 'Teams', val: stats.totalTeams, sub: 'franchises', icon: Shield, color: '#10B981' },
                            { label: 'Players', val: stats.totalPlayers, sub: 'in registry', icon: Coins, color: '#A855F7' },
                          ].map(({ label, val, sub, icon: Icon, color }) => (
                            <div
                              key={label}
                              className="rounded-xl bg-[#0A0F1D]/80 border border-white/[0.06] p-3 space-y-1"
                            >
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                                <span
                                  className="w-5 h-5 rounded-md flex items-center justify-center"
                                  style={{ background: `${color}22`, color }}
                                >
                                  <Icon className="w-3 h-3" />
                                </span>
                                {label}
                              </div>
                              <div className="font-orbitron font-bold text-lg text-white">
                                {Number(val || 0).toLocaleString()}
                              </div>
                              <div className="text-[10px] font-mono text-slate-400">{sub}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <AdminTrendChart rooms={rooms} />
                    </div>

                    <div className="lg:col-span-5 rounded-2xl bg-[#121829]/85 border border-white/[0.08] p-5 flex flex-col justify-between shadow-lg">
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="font-display text-lg text-white tracking-wide">Recent Rooms</h3>
                          <button
                            onClick={() => setTab('rooms')}
                            className="text-xs text-sky-300 hover:text-white"
                          >
                            View all
                          </button>
                        </div>

                        <div className="space-y-2.5">
                          {rooms.slice(0, 5).map((r) => (
                            <div
                              key={r._id}
                              onClick={() => {
                                setTab('live');
                                loadLivePlayers(r._id);
                              }}
                              className="flex items-center justify-between gap-3 rounded-xl bg-[#0A0F1D]/75 border border-white/[0.06] hover:border-amber-500/35 px-3.5 py-2.5 text-xs cursor-pointer transition-colors"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 flex-shrink-0">
                                  <Tv className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <div className="font-semibold text-white truncate">{r.name}</div>
                                  <div className="text-[10px] font-mono text-slate-400 truncate">
                                    {r.code} · {r.teamCount} teams · {r.playerCount} players
                                  </div>
                                </div>
                              </div>
                              <span
                                className={`text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full border flex-shrink-0 ${
                                  statusColors[r.status] || statusColors.setup
                                }`}
                              >
                                {r.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
          ) : tab === 'users' ? (
            <div className="space-y-5">
              {/* Mini Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  ['Total Users', users.length, 'text-sky-400', '#38BDF8'],
                  ['Admins', users.filter((u) => u.role === 'admin').length, 'text-amber-400', '#F59E0B'],
                  ['Auctioneers', users.filter((u) => u.role === 'auctioneer').length, 'text-indigo-400', '#6366F1'],
                  ['Suspended', users.filter((u) => u.suspended).length, 'text-red-400', '#EF4444'],
                ].map(([lbl, val, txt, dot]) => (
                  <div
                    key={lbl}
                    className="rounded-2xl bg-[#121829]/85 border border-white/[0.08] px-4 py-3 flex items-center justify-between shadow"
                  >
                    <span className="flex items-center gap-2 text-xs text-slate-300">
                      <span className="w-2 h-2 rounded-full" style={{ background: dot }} />
                      {lbl}
                    </span>
                    <span className={`font-orbitron font-bold text-xl ${txt}`}>{val}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    placeholder="Search by name or email..."
                    className="input pl-10 py-2 text-sm rounded-xl"
                  />
                  {userQuery && (
                    <button
                      onClick={() => setUserQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center flex-wrap gap-2">
                  <div className="flex items-center bg-[#0A0F1D] border border-white/[0.08] rounded-xl p-1 gap-0.5 text-xs">
                    {['all', 'admin', 'auctioneer', 'viewer', 'suspended'].map((r) => (
                      <button
                        key={r}
                        onClick={() => setRoleFilter(r)}
                        className={`px-3 py-1.5 rounded-lg capitalize font-medium transition-colors ${
                          roleFilter === r
                            ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-[#0A0F1D] border border-transparent shadow-sm'
                            : 'text-slate-400 hover:text-white border border-transparent'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setShowCreateUser(true)}
                    className="px-4 py-2 text-xs font-bold rounded-xl text-white bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 shadow-md shadow-amber-500/15 flex items-center gap-1.5 transition-all"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Create User
                  </button>
                </div>
              </div>

              {filteredUsers.length === 0 ? (
                <div className="rounded-2xl bg-[#121829]/70 border border-dashed border-white/[0.08] text-center py-16 text-slate-400">
                  No users found
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredUsers.map((u) => (
                    <div
                      key={u._id}
                      className={`rounded-2xl bg-[#121829]/90 border border-white/[0.08] hover:border-amber-500/35 overflow-hidden shadow-lg transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between ${
                        u.suspended ? 'opacity-75' : ''
                      }`}
                    >
                      <div className={`h-1 w-full ${u.suspended ? 'bg-red-500' : 'bg-emerald-500'}`} />
                      <div className="p-5 space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-orange-500/25 to-sky-500/20 border border-sky-400/30 text-amber-300 font-bold text-base flex items-center justify-center flex-shrink-0">
                              {u.name?.[0]?.toUpperCase() || '?'}
                            </div>
                            <div className="min-w-0">
                              <div className="font-display text-lg text-white truncate">{u.name}</div>
                              <div className="text-xs text-slate-400 truncate">{u.email}</div>
                            </div>
                          </div>

                          {u.suspended ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30 flex-shrink-0">
                              <Ban className="w-3 h-3" /> Suspended
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex-shrink-0">
                              <CheckCircle2 className="w-3 h-3" /> Active
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#0A0F1D]/80 border border-white/[0.06] p-3 text-xs">
                          <div>
                            <div className="text-[10px] font-mono uppercase text-slate-400 mb-1">Role</div>
                            <select
                              value={u.role}
                              onChange={(e) => handleRoleChange(u._id, e.target.value)}
                              disabled={u._id === user?._id}
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-lg border bg-transparent cursor-pointer w-full ${
                                roleColors[u.role] || roleColors.viewer
                              } disabled:opacity-50`}
                            >
                              <option value="admin" className="bg-surface">admin</option>
                              <option value="auctioneer" className="bg-surface">auctioneer</option>
                              <option value="viewer" className="bg-surface">viewer</option>
                            </select>
                          </div>
                          <div className="text-center">
                            <div className="text-[10px] font-mono uppercase text-slate-400 mb-1">Rooms</div>
                            <div className="font-orbitron font-bold text-sm text-sky-300">{u.roomCount}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] font-mono uppercase text-slate-400 mb-1">Joined</div>
                            <div className="text-[11px] text-slate-300">
                              {new Date(u.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            onClick={() => {
                              setResetTarget(u);
                              setResetPasswordVal('');
                            }}
                            className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <KeyRound className="w-3.5 h-3.5" /> Reset Pass
                          </button>
                          <button
                            onClick={() => handleToggleSuspend(u)}
                            disabled={u._id === user?._id}
                            className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
                              u.suspended
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                                : 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25'
                            }`}
                          >
                            {u.suspended ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" /> Unsuspend
                              </>
                            ) : (
                              <>
                                <Ban className="w-3.5 h-3.5" /> Suspend
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => handleDeleteUser(u._id, u.name)}
                            disabled={u._id === user?._id}
                            title="Delete user"
                            className="p-2 rounded-xl text-slate-400 hover:text-red-400 bg-white/[0.03] hover:bg-red-500/10 border border-white/[0.07] disabled:opacity-25 disabled:cursor-not-allowed transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : tab === 'rooms' ? (
            <div className="space-y-5">
              {/* Mini Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  ['Total Rooms', rooms.length, 'text-sky-400', '#38BDF8'],
                  ['Active', rooms.filter((r) => r.status === 'active').length, 'text-emerald-400', '#10B981'],
                  ['Paused', rooms.filter((r) => r.status === 'paused').length, 'text-amber-400', '#F59E0B'],
                  ['Completed', rooms.filter((r) => r.status === 'completed').length, 'text-indigo-400', '#6366F1'],
                ].map(([lbl, val, txt, dot]) => (
                  <div
                    key={lbl}
                    className="rounded-2xl bg-[#121829]/85 border border-white/[0.08] px-4 py-3 flex items-center justify-between shadow"
                  >
                    <span className="flex items-center gap-2 text-xs text-slate-300">
                      <span className="w-2 h-2 rounded-full" style={{ background: dot }} />
                      {lbl}
                    </span>
                    <span className={`font-orbitron font-bold text-xl ${txt}`}>{val}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    value={roomQuery}
                    onChange={(e) => setRoomQuery(e.target.value)}
                    placeholder="Search by room name, code, or owner..."
                    className="input pl-10 py-2 text-sm rounded-xl"
                  />
                  {roomQuery && (
                    <button
                      onClick={() => setRoomQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center bg-[#0A0F1D] border border-white/[0.08] rounded-xl p-1 gap-0.5 text-xs">
                  {['all', 'active', 'paused', 'setup', 'completed'].map((st) => (
                    <button
                      key={st}
                      onClick={() => setRoomStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-lg capitalize font-medium transition-colors ${
                        roomStatusFilter === st
                          ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-[#0A0F1D] border border-transparent shadow-sm'
                          : 'text-slate-400 hover:text-white border border-transparent'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {filteredRooms.length === 0 ? (
                <div className="rounded-2xl bg-[#121829]/70 border border-dashed border-white/[0.08] text-center py-16 text-slate-400">
                  No rooms found
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredRooms.map((r) => {
                    const accent =
                      r.status === 'active'
                        ? '#10B981'
                        : r.status === 'paused'
                        ? '#F59E0B'
                        : r.status === 'completed'
                        ? '#38BDF8'
                        : '#6366F1';
                    return (
                      <div
                        key={r._id}
                        className="rounded-2xl bg-[#121829]/90 border border-white/[0.08] hover:border-amber-500/35 overflow-hidden shadow-lg transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between"
                      >
                        <div className="h-1 w-full" style={{ background: accent }} />
                        <div className="p-5 space-y-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-display text-lg text-white truncate">{r.name}</div>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-[#0A0F1D] border border-white/[0.08] text-amber-400">
                                  {r.code}
                                </span>
                                <span className="text-xs text-slate-400 truncate">
                                  {r.tournament?.name || 'No tournament'}
                                </span>
                              </div>
                            </div>
                            <select
                              value={r.status}
                              onChange={(e) => handleRoomStatus(r._id, e.target.value)}
                              className={`text-xs font-bold px-2.5 py-1 rounded-lg border bg-transparent cursor-pointer flex-shrink-0 ${
                                statusColors[r.status] || statusColors.setup
                              }`}
                            >
                              <option value="setup" className="bg-surface">setup</option>
                              <option value="active" className="bg-surface">active</option>
                              <option value="paused" className="bg-surface">paused</option>
                              <option value="completed" className="bg-surface">completed</option>
                            </select>
                          </div>

                          <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#0A0F1D]/80 border border-white/[0.06] p-3 text-xs">
                            <div className="col-span-1">
                              <div className="text-[10px] font-mono uppercase text-slate-400">Teams</div>
                              <div className="font-orbitron font-bold text-sm text-sky-300 mt-0.5">{r.teamCount}</div>
                            </div>
                            <div className="col-span-1">
                              <div className="text-[10px] font-mono uppercase text-slate-400">Players</div>
                              <div className="font-orbitron font-bold text-sm text-emerald-400 mt-0.5">{r.playerCount}</div>
                            </div>
                            <div className="col-span-1 text-right min-w-0">
                              <div className="text-[10px] font-mono uppercase text-slate-400">Owner</div>
                              <div className="text-[11px] text-slate-300 truncate mt-0.5">
                                {r.owner?.name || r.owner?.email || '—'}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              onClick={() => {
                                setTab('live');
                                loadLivePlayers(r._id);
                              }}
                              className="flex-1 py-2 px-3 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 shadow-md shadow-amber-500/15 flex items-center justify-center gap-1.5 transition-all"
                            >
                              <Sliders className="w-3.5 h-3.5" /> Open Live Control
                            </button>
                            <button
                              onClick={() => handleDeleteRoom(r._id, r.name)}
                              title="Delete room"
                              className="p-2 rounded-xl text-slate-400 hover:text-red-400 bg-white/[0.03] hover:bg-red-500/10 border border-white/[0.07] transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : tab === 'live' ? (
            <div className="flex-1 flex flex-col gap-3.5 min-h-0">
              {/* Top Control Bar: Room Selector + Search + Status Filter */}
              <div className="flex-shrink-0 rounded-2xl bg-[#121829]/85 border border-white/[0.08] p-3 flex flex-wrap items-center justify-between gap-2.5 shadow-lg">
                <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
                  <select
                    value={liveRoomId}
                    onChange={(e) => loadLivePlayers(e.target.value)}
                    className="input max-w-xs py-2 text-sm rounded-xl"
                  >
                    <option value="" className="bg-surface">Select a room...</option>
                    {rooms.map((r) => (
                      <option key={r._id} value={r._id} className="bg-surface">
                        {r.name} ({r.code}) — {r.status}
                      </option>
                    ))}
                  </select>

                  {liveRoomId && (
                    <div className="relative flex-1 min-w-[180px] max-w-xs">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        value={liveQuery}
                        onChange={(e) => setLiveQuery(e.target.value)}
                        placeholder="Search player or team..."
                        className="input pl-10 py-2 text-sm rounded-xl"
                      />
                      {liveQuery && (
                        <button
                          onClick={() => setLiveQuery('')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {liveRoomId && (
                  <div className="flex items-center bg-[#0A0F1D] border border-white/[0.08] rounded-xl p-1 gap-0.5 text-xs">
                    {['all', 'sold', 'retained', 'remaining', 'unsold'].map((st) => (
                      <button
                        key={st}
                        onClick={() => setLiveStatusFilter(st)}
                        className={`px-2.5 py-1.5 rounded-lg capitalize font-medium transition-colors ${
                          liveStatusFilter === st
                            ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-[#0A0F1D] border border-transparent shadow-sm'
                            : 'text-slate-400 hover:text-white border border-transparent'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {!liveRoomId ? (
                <div className="rounded-3xl bg-[#121829]/70 border border-dashed border-white/[0.08] text-center py-20 text-slate-400">
                  <Sliders className="w-10 h-10 mx-auto mb-3 opacity-30 text-amber-400" />
                  <p>Pick a room above to inspect live bids and manage player prices.</p>
                </div>
              ) : (
                <>
                  {/* Hero Broadcast Stage Card */}
                  {snapshotLoading ? (
                    <div className="flex-shrink-0 rounded-2xl bg-[#121829]/85 border border-white/[0.08] text-center py-6 text-slate-400 text-sm">
                      Loading live snapshot...
                    </div>
                  ) : (
                    snapshot && (
                      <div
                        className="flex-shrink-0 relative rounded-2xl border border-amber-500/30 p-4 overflow-hidden shadow-xl space-y-3"
                        style={{
                          background: 'linear-gradient(120deg, #171E33 0%, #1D2542 55%, #121829 100%)',
                        }}
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 relative z-10">
                          <div className="rounded-xl bg-[#0A0F1D]/70 border border-white/[0.08] px-3.5 py-2.5">
                            <div className="text-[10px] font-mono uppercase tracking-widest text-sky-300/80 flex items-center gap-1.5">
                              <Radio className="w-3 h-3 text-amber-400 animate-pulse" /> On The Block
                            </div>
                            <div className="font-display text-xl text-white mt-0.5 truncate">
                              {snapshot.currentPlayer?.name || '— none —'}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {snapshot.currentPlayer?.role || 'Waiting for next player'}
                            </div>
                          </div>

                          <div className="rounded-xl bg-[#0A0F1D]/70 border border-white/[0.08] px-3.5 py-2.5">
                            <div className="text-[10px] font-mono uppercase tracking-widest text-sky-300/80">
                              Current Bid
                            </div>
                            <div className="font-orbitron font-bold text-2xl text-emerald-400 mt-0.5">
                              {snapshot.currentPlayer ? `${snapshot.currentBid} pts` : '—'}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400">
                              {livePlayers.filter((p) => p.status === 'sold').length} sold ·{' '}
                              {livePlayers.filter((p) => p.status === 'remaining').length} remaining
                            </div>
                          </div>

                          <div className="rounded-xl bg-[#0A0F1D]/70 border border-white/[0.08] px-3.5 py-2.5">
                            <div className="text-[10px] font-mono uppercase tracking-widest text-sky-300/80">
                              Leading Franchise
                            </div>
                            <div className="font-display text-xl text-white mt-0.5 flex items-center gap-2 flex-wrap">
                              <span className="truncate">{snapshot.currentBidder?.name || '— no bid yet —'}</span>
                              {snapshot.status === 'paused' && (
                                <span className="text-[9px] font-mono px-2 py-0.5 rounded-full border bg-amber-500/20 text-amber-300 border-amber-400/40">
                                  PAUSED
                                </span>
                              )}
                              {snapshot.status === 'active' && (
                                <span className="text-[9px] font-mono px-2 py-0.5 rounded-full border bg-emerald-500/20 text-emerald-300 border-emerald-400/40">
                                  LIVE
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400">
                              Room {snapshot.code}
                            </div>
                          </div>
                        </div>

                        {/* Integrated Takeover & Pool Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/[0.1] relative z-10">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {snapshot.status === 'active' ? (
                              <button
                                onClick={() => handleLiveTakeover('paused')}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-400/40 hover:bg-amber-500/30 flex items-center gap-1.5 transition-colors"
                              >
                                <Pause className="w-3 h-3" /> Pause
                              </button>
                            ) : snapshot.status !== 'completed' ? (
                              <button
                                onClick={() => handleLiveTakeover('active')}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 hover:bg-emerald-500/30 flex items-center gap-1.5 transition-colors"
                              >
                                <Play className="w-3 h-3" /> Resume
                              </button>
                            ) : null}

                            {snapshot.status !== 'completed' && (
                              <button
                                onClick={() => handleLiveTakeover('completed')}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-500/20 text-red-300 border border-red-400/35 hover:bg-red-500/30 flex items-center gap-1.5 transition-colors"
                              >
                                <Square className="w-3 h-3" /> End
                              </button>
                            )}

                            <button
                              onClick={() => window.open(`/projector/${snapshot.code}`, '_blank')}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/[0.08] hover:bg-white/[0.15] text-white border border-white/15 flex items-center gap-1.5 transition-colors"
                            >
                              <Monitor className="w-3 h-3" /> Projector
                            </button>

                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(`${window.location.origin}/live/${snapshot.code}`);
                                toast.success('Spectator link copied!');
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/[0.08] hover:bg-white/[0.15] text-white border border-white/15 flex items-center gap-1.5 transition-colors"
                            >
                              <Copy className="w-3 h-3" /> Spectator
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              onClick={handleResetUnsold}
                              disabled={resettingPool}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-500/20 text-indigo-200 border border-indigo-400/35 hover:bg-indigo-500/30 flex items-center gap-1.5 transition-colors disabled:opacity-40"
                            >
                              <RefreshCw className={`w-3 h-3 ${resettingPool ? 'animate-spin' : ''}`} />
                              Reset Unsold
                            </button>

                            <button
                              onClick={handleExportCSV}
                              className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 shadow-md shadow-amber-500/15 flex items-center gap-1.5 transition-all"
                            >
                              <Download className="w-3 h-3" /> Export CSV
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  )}

                  {/* Scrollable Compact Player Pool Cards Grid */}
                  <div className="flex-1 min-h-0 overflow-y-auto pr-1">
                    {liveLoading ? (
                      <div className="rounded-2xl bg-[#121829]/85 border border-white/[0.08] text-center py-12 text-slate-400 text-sm">
                        Loading players...
                      </div>
                    ) : filteredLivePlayers.length === 0 ? (
                      <div className="rounded-2xl bg-[#121829]/70 border border-dashed border-white/[0.08] text-center py-12 text-slate-400 text-sm">
                        No players match this filter
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 pb-2">
                        {filteredLivePlayers.map((p) => {
                          const accent =
                            p.status === 'sold'
                              ? '#10B981'
                              : p.status === 'retained'
                              ? '#A855F7'
                              : p.status === 'unsold'
                              ? '#EF4444'
                              : '#38BDF8';
                          return (
                            <div
                              key={p._id}
                              className="rounded-xl bg-[#121829]/90 border border-white/[0.08] hover:border-amber-500/40 overflow-hidden shadow transition-all duration-150 hover:-translate-y-0.5 flex flex-col justify-between"
                            >
                              <div className="h-0.5 w-full" style={{ background: accent }} />
                              <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                                <div>
                                  <div className="flex items-start justify-between gap-1.5">
                                    <div className="min-w-0">
                                      <div className="font-display text-sm text-white truncate leading-tight">
                                        {p.name}
                                      </div>
                                      <div className="text-[10px] text-slate-400 truncate">
                                        {p.role || 'Player'}
                                      </div>
                                    </div>
                                    <span
                                      className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded-full border flex-shrink-0 ${
                                        playerStatusColors[p.status] || playerStatusColors.remaining
                                      }`}
                                    >
                                      {p.status}
                                    </span>
                                  </div>

                                  <div className="mt-2 rounded-lg bg-[#0A0F1D]/80 border border-white/[0.06] px-2.5 py-1.5 flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-medium text-slate-300 truncate">
                                      {p.soldTo?.name || p.retainedBy?.name || '—'}
                                    </span>
                                    {editingId === p._id ? (
                                      <input
                                        autoFocus
                                        type="number"
                                        value={editPrice}
                                        onChange={(e) => setEditPrice(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && saveEditPrice(p)}
                                        className="input w-16 py-0.5 px-1.5 text-[11px] font-orbitron text-right"
                                      />
                                    ) : (
                                      <span className="font-orbitron text-[11px] font-bold text-amber-400 flex-shrink-0">
                                        {['sold', 'retained'].includes(p.status) ? `${p.soldPrice}p` : '—'}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 pt-0.5">
                                  {['sold', 'retained'].includes(p.status) &&
                                    (editingId === p._id ? (
                                      <>
                                        <button
                                          onClick={() => saveEditPrice(p)}
                                          className="flex-1 py-1 px-2 rounded-lg text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 flex items-center justify-center gap-1"
                                        >
                                          <Check className="w-3 h-3" /> Save
                                        </button>
                                        <button
                                          onClick={() => setEditingId(null)}
                                          className="py-1 px-2 rounded-lg text-[10px] font-semibold text-slate-400 hover:text-white bg-white/[0.04]"
                                        >
                                          Cancel
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        onClick={() => startEditPrice(p)}
                                        className="flex-1 py-1 px-2 rounded-lg text-[10px] font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 flex items-center justify-center gap-1 transition-colors"
                                      >
                                        <Pencil className="w-2.5 h-2.5" /> Fix
                                      </button>
                                    ))}
                                  {p.status !== 'remaining' && (
                                    <button
                                      onClick={() => handleRevert(p)}
                                      className="flex-1 py-1 px-2 rounded-lg text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 flex items-center justify-center gap-1 transition-colors"
                                    >
                                      <RotateCcw className="w-2.5 h-2.5" /> Pool
                                    </button>
                                  )}
                                  {['remaining', 'unsold'].includes(p.status) && (
                                    <button
                                      onClick={() => openAssignModal(p)}
                                      className="flex-1 py-1 px-2 rounded-lg text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 flex items-center justify-center gap-1 transition-colors"
                                    >
                                      <UserCheck className="w-2.5 h-2.5" /> Assign
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          ) : tab === 'upcoming' ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <span className="text-xs text-slate-400">
                  Scheduled auctions ordered soonest first.
                </span>
                <button
                  onClick={() => setShowCreateForm((v) => !v)}
                  className="btn-primary px-4 py-2 text-xs rounded-xl"
                >
                  {showCreateForm ? (
                    <>
                      <X className="w-3.5 h-3.5" /> Cancel
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" /> New Scheduled Auction
                    </>
                  )}
                </button>
              </div>

              {showCreateForm && (
                <div className="rounded-2xl bg-[#121829]/90 border border-amber-500/30 p-5 space-y-4 shadow-lg">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="label">Room Name *</label>
                      <input
                        value={newRoom.name}
                        onChange={(e) => setNewRoom((f) => ({ ...f, name: e.target.value }))}
                        placeholder="e.g. IPL Mega Auction"
                        className="input text-sm"
                      />
                    </div>
                    <div>
                      <label className="label">Tournament (optional)</label>
                      <input
                        value={newRoom.tournament}
                        onChange={(e) => setNewRoom((f) => ({ ...f, tournament: e.target.value }))}
                        placeholder="e.g. IPL 2026"
                        className="input text-sm"
                      />
                    </div>
                    <div>
                      <label className="label">Scheduled Start</label>
                      <input
                        type="datetime-local"
                        value={newRoom.scheduledAt}
                        onChange={(e) => setNewRoom((f) => ({ ...f, scheduledAt: e.target.value }))}
                        className="input text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between flex-wrap gap-3 pt-2 border-t border-white/[0.07]">
                    <p className="text-xs text-slate-400">
                      Creates an empty room owned by you — add teams/players later from Setup.
                    </p>
                    <button
                      onClick={handleCreateScheduledRoom}
                      disabled={creating}
                      className="btn-green px-5 py-2 text-xs rounded-xl"
                    >
                      {creating ? 'Creating...' : 'Create Room'}
                    </button>
                  </div>
                </div>
              )}

              {upcomingRooms.length === 0 ? (
                <div className="rounded-2xl bg-[#121829]/70 border border-dashed border-white/[0.08] text-center py-14 text-slate-400">
                  <CalendarClock className="w-10 h-10 mx-auto mb-3 opacity-30 text-amber-400" />
                  <p>No scheduled auctions yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {upcomingRooms.map((r) => {
                    const cd = formatCountdown(new Date(r.scheduledAt).getTime(), now);
                    return (
                      <div
                        key={r._id}
                        className="rounded-2xl bg-[#121829]/85 border border-white/[0.08] p-5 space-y-3 shadow-lg"
                      >
                        <div>
                          <div className="font-display text-lg text-white truncate">{r.name}</div>
                          <div className="text-xs text-slate-400 mt-0.5 truncate">
                            {r.tournament?.name || 'No tournament'} · {r.owner?.email || '— none —'}
                          </div>
                        </div>
                        <div className="text-xs text-slate-400 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          {formatDateTime(r.scheduledAt)}
                        </div>
                        <div
                          className={`font-orbitron font-bold text-2xl ${
                            cd.overdue ? 'text-amber-400' : 'text-emerald-400'
                          }`}
                        >
                          {cd.overdue ? 'Overdue' : cd.text}
                        </div>
                        {scheduleEditId === r._id ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="datetime-local"
                              value={scheduleEditValue}
                              onChange={(e) => setScheduleEditValue(e.target.value)}
                              className="input py-1 px-2 text-xs flex-1"
                            />
                            <button
                              onClick={() => handleSetSchedule(r._id, scheduleEditValue)}
                              className="text-xs font-bold text-emerald-400 hover:text-emerald-300"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setScheduleEditId(null)}
                              className="text-xs font-bold text-slate-400 hover:text-white"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3 pt-1">
                            <button
                              onClick={() => {
                                setScheduleEditId(r._id);
                                setScheduleEditValue(r.scheduledAt?.slice(0, 16) || '');
                              }}
                              className="text-xs font-semibold text-sky-400 hover:text-sky-300"
                            >
                              Reschedule
                            </button>
                            <button
                              onClick={() => handleSetSchedule(r._id, null)}
                              className="text-xs font-semibold text-slate-400 hover:text-red-400"
                            >
                              Clear
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {unscheduledRooms.length > 0 && (
                <div className="space-y-3">
                  <div className="text-[11px] font-mono uppercase tracking-widest text-slate-400">
                    Not yet scheduled ({unscheduledRooms.length})
                  </div>
                  <div className="rounded-2xl bg-[#121829]/85 border border-white/[0.08] divide-y divide-white/[0.06] overflow-hidden">
                    {unscheduledRooms.map((r) => (
                      <div key={r._id} className="flex items-center justify-between px-4 py-3 gap-3">
                        <div className="min-w-0">
                          <div className="font-semibold text-white text-sm truncate">{r.name}</div>
                          <div className="text-xs text-slate-400 truncate">{r.owner?.email || '— none —'}</div>
                        </div>
                        {scheduleEditId === r._id ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="datetime-local"
                              value={scheduleEditValue}
                              onChange={(e) => setScheduleEditValue(e.target.value)}
                              className="input py-1 px-2 text-xs"
                            />
                            <button
                              onClick={() => handleSetSchedule(r._id, scheduleEditValue)}
                              className="text-xs font-bold text-emerald-400 hover:text-emerald-300"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setScheduleEditId(null)}
                              className="text-xs font-bold text-slate-400 hover:text-white"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setScheduleEditId(r._id);
                              setScheduleEditValue('');
                            }}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-500/15 text-sky-400 border border-sky-500/30 hover:bg-sky-500/25 flex-shrink-0"
                          >
                            Set Schedule
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  Most recent admin actions across the platform.
                </span>
                <button onClick={loadLogs} className="btn-ghost px-3.5 py-1.5 text-xs">
                  <RefreshCw className={`w-3.5 h-3.5 ${logsLoading ? 'animate-spin' : ''}`} /> Refresh
                </button>
              </div>
              {logsLoading ? (
                <div className="rounded-2xl bg-[#121829]/85 border border-white/[0.08] text-center py-16 text-slate-400">
                  Loading activity log...
                </div>
              ) : (
                <div className="rounded-2xl bg-[#121829]/85 border border-white/[0.08] divide-y divide-white/[0.05] overflow-hidden shadow-lg">
                  {logs.map((l) => {
                    const meta = actionMeta[l.action] || {
                      icon: ScrollText,
                      color: 'text-slate-400',
                      bg: 'bg-white/[0.05] border-white/10',
                    };
                    const Icon = meta.icon;
                    return (
                      <div key={l._id} className="flex items-start gap-3.5 px-4 py-3.5 hover:bg-white/[0.02] transition-colors">
                        <div className={`w-8 h-8 rounded-xl border flex items-center justify-center flex-shrink-0 ${meta.bg} ${meta.color}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-white font-medium">{l.message}</div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            {l.admin?.name || 'Unknown admin'} ·{' '}
                            {new Date(l.createdAt).toLocaleString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {logs.length === 0 && (
                    <div className="px-4 py-12 text-center text-slate-400">No admin activity yet</div>
                  )}
                </div>
              )}
            </div>
          )}
          </div>
        </main>
      </div>

      {/* Create User Modal */}
      {showCreateUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowCreateUser(false)}
        >
          <div
            className="glass-card rounded-3xl w-full max-w-md overflow-hidden border border-white/10 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1.5 w-full bg-amber-500" />
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg text-white tracking-wide">Create User</h3>
                    <p className="text-xs text-slate-400">Provision a new platform account</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCreateUser(false)}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.06]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="label">Full Name *</label>
                  <input
                    className="input text-sm"
                    value={newUserForm.name}
                    onChange={(e) => setNewUserForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Rahul Sharma"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="label">Email *</label>
                  <input
                    className="input text-sm"
                    type="email"
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="e.g. rahul@criczaar.com"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Password *</label>
                    <input
                      className="input text-sm"
                      type="password"
                      value={newUserForm.password}
                      onChange={(e) => setNewUserForm((f) => ({ ...f, password: e.target.value }))}
                      placeholder="Min 6 chars"
                    />
                  </div>
                  <div>
                    <label className="label">Role</label>
                    <select
                      className="input text-sm"
                      value={newUserForm.role}
                      onChange={(e) => setNewUserForm((f) => ({ ...f, role: e.target.value }))}
                    >
                      <option value="auctioneer" className="bg-surface">auctioneer</option>
                      <option value="admin" className="bg-surface">admin</option>
                      <option value="viewer" className="bg-surface">viewer</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.07]">
                <button onClick={() => setShowCreateUser(false)} className="btn-ghost px-4 py-2 text-xs">
                  Cancel
                </button>
                <button
                  onClick={handleCreateUser}
                  disabled={creatingUser}
                  className="btn-primary px-5 py-2 text-xs"
                >
                  {creatingUser ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
          onClick={() => setResetTarget(null)}
        >
          <div
            className="glass-card rounded-3xl w-full max-w-sm overflow-hidden border border-white/10 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1.5 w-full bg-indigo-500" />
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg text-white tracking-wide">Reset Password</h3>
                    <p className="text-xs text-slate-400 truncate max-w-[190px]">{resetTarget.email}</p>
                  </div>
                </div>
                <button
                  onClick={() => setResetTarget(null)}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.06]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="label">New Password *</label>
                <input
                  className="input text-sm"
                  type="password"
                  value={resetPasswordVal}
                  onChange={(e) => setResetPasswordVal(e.target.value)}
                  placeholder="Minimum 6 characters"
                  autoFocus
                  onKeyDown={(e) => e.key === 'Enter' && handleResetPassword()}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.07]">
                <button onClick={() => setResetTarget(null)} className="btn-ghost px-4 py-2 text-xs">
                  Cancel
                </button>
                <button
                  onClick={handleResetPassword}
                  disabled={resettingPassword}
                  className="btn-blue px-5 py-2 text-xs"
                >
                  {resettingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Force-Assign Player Modal */}
      {assignTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
          onClick={() => setAssignTarget(null)}
        >
          <div
            className="glass-card rounded-3xl w-full max-w-md overflow-hidden border border-white/10 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1.5 w-full bg-emerald-500" />
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg text-white tracking-wide">Force-Assign Player</h3>
                    <p className="text-xs text-slate-400">{assignTarget.name}</p>
                  </div>
                </div>
                <button
                  onClick={() => setAssignTarget(null)}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.06]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="label">Target Franchise *</label>
                  <select
                    className="input text-sm"
                    value={assignTeamId}
                    onChange={(e) => setAssignTeamId(e.target.value)}
                  >
                    {liveTeams.length === 0 && <option value="">No teams in this room</option>}
                    {liveTeams.map((t) => (
                      <option key={t._id} value={t._id} className="bg-surface">
                        {t.name} ({Math.round(t.budgetLeft ?? 0)} pts left · {(t.players?.length || 0)}/{t.slots} slots)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Sale Price (pts) *</label>
                  <input
                    className="input font-orbitron text-sm"
                    type="number"
                    min="0"
                    value={assignPrice}
                    onChange={(e) => setAssignPrice(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAssignPlayer()}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.07]">
                <button onClick={() => setAssignTarget(null)} className="btn-ghost px-4 py-2 text-xs">
                  Cancel
                </button>
                <button
                  onClick={handleAssignPlayer}
                  disabled={assigning || liveTeams.length === 0}
                  className="btn-green px-5 py-2 text-xs"
                >
                  {assigning ? 'Assigning...' : 'Assign Player'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </CricBg>
  );
}
