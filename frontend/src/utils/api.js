import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
});

// Inject token
API.interceptors.request.use(cfg => {
  const t = localStorage.getItem('ca_token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

// Auth
export const loginAPI    = (d) => API.post('/auth/login', d);
export const registerAPI = (d) => API.post('/auth/register', d);
export const getMeAPI    = ()  => API.get('/auth/me');

// Rooms
export const createRoom       = (d) => API.post('/rooms', d);
export const getRoomByCode    = (c) => API.get(`/rooms/${c}`);
export const getFullRoom      = (id)=> API.get(`/rooms/${id}/full`);
export const getUserRooms     = ()  => API.get('/rooms/user/all');
export const startRound2      = (id) => API.post(`/rooms/${id}/round2`);
export const updateRoomStatus = (id, status) => API.patch(`/rooms/${id}/status`, { status });
export const completeAuction  = (id) => API.patch(`/rooms/${id}/status`, { status: 'completed' });
export const nextPlayer       = (id, body={})=> API.post(`/rooms/${id}/next-player`, body);
export const placeBidAPI      = (id, d) => API.post(`/rooms/${id}/bid`, d);
export const sellPlayer       = (id, d) => API.post(`/rooms/${id}/sell`, d);
export const markUnsoldAPI    = (id)=> API.post(`/rooms/${id}/unsold`);
export const retainPlayerAPI  = (id, d) => API.post(`/rooms/${id}/retain`, d);
export const releaseRetention = (id, playerId) => API.delete(`/rooms/${id}/retain/${playerId}`);
export const pickUnsoldPlayer = (id, d) => API.post(`/rooms/${id}/pick-unsold`, d);

// Admin
export const getAdminStats       = ()        => API.get('/admin/stats');
export const getAdminUsers       = ()        => API.get('/admin/users');
export const createAdminUser     = (d)       => API.post('/admin/users', d);
export const updateUserRole      = (id, role)=> API.patch(`/admin/users/${id}/role`, { role });
export const toggleUserSuspend   = (id, suspended) => API.patch(`/admin/users/${id}/suspend`, { suspended });
export const resetUserPassword   = (id, password)  => API.patch(`/admin/users/${id}/password`, { password });
export const deleteUserAPI       = (id)      => API.delete(`/admin/users/${id}`);
export const getAdminRooms       = ()        => API.get('/admin/rooms');
export const adminDeleteRoom     = (id)      => API.delete(`/admin/rooms/${id}`);
export const adminSetRoomStatus  = (id, status) => API.patch(`/admin/rooms/${id}/status`, { status });
export const adminSetRoomSchedule = (id, scheduledAt) => API.patch(`/admin/rooms/${id}/schedule`, { scheduledAt });
export const getAdminRoomPlayers = (roomId)  => API.get(`/admin/rooms/${roomId}/players`);
export const getAdminRoomTeams   = (roomId)  => API.get(`/admin/rooms/${roomId}/teams`);
export const getAdminRoomSnapshot = (roomId) => API.get(`/admin/rooms/${roomId}/snapshot`);
export const adminCorrectPrice   = (playerId, soldPrice) => API.patch(`/admin/players/${playerId}/price`, { soldPrice });
export const adminRevertPlayer   = (playerId)=> API.post(`/admin/players/${playerId}/revert`);
export const adminResetUnsold    = (roomId)  => API.post(`/admin/rooms/${roomId}/reset-unsold`);
export const adminAssignPlayer   = (playerId, teamId, price) => API.post(`/admin/players/${playerId}/assign`, { teamId, price });
export const getAdminLogs        = (limit=200) => API.get('/admin/logs', { params: { limit } });

// Teams
export const createTeam    = (d)  => API.post('/teams', d);
export const getTeamsByRoom= (rid)=> API.get(`/teams/room/${rid}`);
export const updateTeam    = (id,d)=> API.put(`/teams/${id}`, d);
export const deleteTeam    = (id) => API.delete(`/teams/${id}`);

// Players
export const createPlayer    = (d)  => API.post('/players', d);
export const bulkCreate      = (d)  => API.post('/players/bulk', d);
export const getPlayersByRoom= (rid,p)=> API.get(`/players/room/${rid}`, { params: p });
export const updatePlayer    = (id,d)=> API.put(`/players/${id}`, d);
export const deletePlayer    = (id) => API.delete(`/players/${id}`);

export default API;