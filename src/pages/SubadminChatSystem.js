import io from 'socket.io-client';
import API from '../api/axios';
import { useState, useEffect, useRef, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { playSendSound, playReceiveSound } from '../utils/audio';

const getRoleStyles = (role) => {
  const r = (role || '').toUpperCase();
  switch (r) {
    case 'AGENT':
      return {
        bg: 'rgba(239, 68, 68, 0.08)',
        text: '#b91c1c',
        border: 'rgba(239, 68, 68, 0.2)',
        icon: 'fa-user-tie'
      };
    case 'CA':
      return {
        bg: 'rgba(59, 130, 246, 0.08)',
        text: '#1d4ed8',
        border: 'rgba(59, 130, 246, 0.2)',
        icon: 'fa-user-shield'
      };
    case 'SUBADMIN':
      return {
        bg: 'rgba(16, 185, 129, 0.08)',
        text: '#047857',
        border: 'rgba(16, 185, 129, 0.2)',
        icon: 'fa-user-cog'
      };
    case 'SUPERADMIN':
      return {
        bg: 'rgba(139, 92, 246, 0.08)',
        text: '#6d28d9',
        border: 'rgba(139, 92, 246, 0.2)',
        icon: 'fa-user-star'
      };
    default:
      return {
        bg: 'rgba(107, 114, 128, 0.08)',
        text: '#374151',
        border: 'rgba(107, 114, 128, 0.2)',
        icon: 'fa-user'
      };
  }
};

export default function SubadminChatSystem({ isNested = false }) {
  // Hamburger menu state
  const [openMenuRoomId, setOpenMenuRoomId] = useState(null);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [modalMembers, setModalMembers] = useState([]);
  const [modalRoomName, setModalRoomName] = useState('');
  const [disableLoading, setDisableLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  // For agent/CA lists

  const [rooms, setRooms] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [roomMembers, setRoomMembers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    if (selectedRoom) {
      setUnreadCounts(prev => ({
        ...prev,
        [selectedRoom.id]: 0
      }));
      localStorage.setItem(`chat_room_viewed_${selectedRoom.id}`, new Date().toISOString());
      sessionStorage.setItem('active_chat_room_id', selectedRoom.id);
    } else {
      sessionStorage.removeItem('active_chat_room_id');
    }
    return () => {
      sessionStorage.removeItem('active_chat_room_id');
    };
  }, [selectedRoom?.id]);
  const [newRoomName, setNewRoomName] = useState('');
  const [newMessage, setNewMessage] = useState('');
  // Add member state
  const [showAddMember, setShowAddMember] = useState(false);
  const [memberUserId, setMemberUserId] = useState('');
  const [memberUserRole, setMemberUserRole] = useState('agent');
  const [memberDisplayName, setMemberDisplayName] = useState('');
  const [addMemberLoading, setAddMemberLoading] = useState(false);
  const [addMemberError, setAddMemberError] = useState('');
  const [addMemberSuccess, setAddMemberSuccess] = useState('');
  const socketRef = useRef(null);
  const selectedRoomRef = useRef(selectedRoom);
  const processedMessagesRef = useRef(new Set());
  const messageEndRef = useRef(null);
  const [agents, setAgents] = useState([]);
  const [cas, setCAs] = useState([]);
  const [loadingAgents, setLoadingAgents] = useState(false);
  const [loadingCAs, setLoadingCAs] = useState(false);
  const [subadmins, setSubadmins] = useState([]);
  const [loadingSubadmins, setLoadingSubadmins] = useState(false);
  const [newRoomSubadminId, setNewRoomSubadminId] = useState('');
  const { isCollapsed } = useContext(AuthContext);

  // Fetch agents and CAs when Add Member UI is opened or role changes
  useEffect(() => {
    if (showAddMember && memberUserRole === 'agent' && agents.length === 0) {
      setLoadingAgents(true);
      API.get('/subadmin/agents')
        .then(res => setAgents(res.data))
        .catch(() => setAgents([]))
        .finally(() => setLoadingAgents(false));
    }
    if (showAddMember && memberUserRole === 'ca' && cas.length === 0) {
      setLoadingCAs(true);
      API.get('/ca')
        .then(res => setCAs(res.data))
        .catch(() => setCAs([]))
        .finally(() => setLoadingCAs(false));
    }

    const user = JSON.parse(localStorage.getItem('user'));
    const isSuperadmin = user && user.issuperadmin;
    if (isSuperadmin && subadmins.length === 0) {
      setLoadingSubadmins(true);
      API.get('/superadmin/subadmins')
        .then(res => setSubadmins(res.data))
        .catch(() => setSubadmins([]))
        .finally(() => setLoadingSubadmins(false));
    }
  }, [showAddMember, memberUserRole, agents.length, cas.length, subadmins.length]);

  // Remove member from room
  const handleRemoveMember = async (memberId, roomId, isModal = false) => {
    if (!roomId || !memberId) return;
    if (!window.confirm('Are you sure you want to remove this member from the room?')) return;
    try {
      await API.delete(`/chat/rooms/${roomId}/members/${memberId}`);
      if (isModal) {
        setModalMembers(members => members.filter(m => m.id !== memberId));
      } else {
        setRoomMembers(members => members.filter(m => m.id !== memberId));
      }
    } catch (err) {
      alert('Failed to remove member.');
    }
  };

  // Fetch members for selected room
  const fetchRoomMembers = async (roomId) => {
    setLoadingMembers(true);
    try {
      const res = await API.get(`/chat/rooms/${roomId}/members`);
      setRoomMembers(res.data || []);
    } catch (err) {
      setRoomMembers([]);
    } finally {
      setLoadingMembers(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedRoom || !memberUserId || !memberUserRole) return;
    setAddMemberLoading(true);
    setAddMemberError('');
    setAddMemberSuccess('');
    try {
      await API.post(`/chat/rooms/${selectedRoom.id}/members`, {
        user_id: memberUserId,
        user_role: memberUserRole,
        display_name: memberDisplayName,
      });
      setAddMemberSuccess('Member added successfully!');
      setMemberUserId('');
      setMemberUserRole('agent');
      setMemberDisplayName('');
      // Refresh members list
      fetchRoomMembers(selectedRoom.id);
    } catch (err) {
      setAddMemberError('Failed to add member.');
    } finally {
      setAddMemberLoading(false);
    }
  };

  useEffect(() => {
    // connect socket
    const token = localStorage.getItem('token');
    const baseURL = API.defaults.baseURL || '';
    const socketUrl = baseURL.endsWith('/api') ? baseURL.slice(0, -4) : window.location.origin;
    const socket = io(socketUrl, {
      path: '/api/socket.io',
      auth: { token: token ? token : null },
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Socket connected (frontend):', socket.id);
    });

    socket.on('room_message', (msg) => {
      if (processedMessagesRef.current.has(msg.id)) return;
      processedMessagesRef.current.add(msg.id);
      if (processedMessagesRef.current.size > 100) {
        const firstVal = processedMessagesRef.current.values().next().value;
        processedMessagesRef.current.delete(firstVal);
      }

      const localUser = JSON.parse(localStorage.getItem('user'));
      const isSubadmin = localUser && (localUser.issubadmin === true || localUser.issubadmin === 'subadmin' || localUser.issubadmin === 'true' || localUser.issubadmin === 1);
      const isSuperadmin = localUser && localUser.issuperadmin;
      const myRole = isSuperadmin ? 'Superadmin' : isSubadmin ? 'Subadmin' : 'Agent';
      const isMe = msg.sender_id === localUser?.id && (msg.sender_role || '').toLowerCase() === myRole.toLowerCase();

      if (selectedRoomRef.current && msg.room_id === selectedRoomRef.current.id) {
        setMessages(prev => {
          if (prev.find(m => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
        localStorage.setItem(`chat_room_viewed_${msg.room_id}`, new Date().toISOString());
        if (!isMe) {
          playReceiveSound();
        }
      } else {
        if (!isMe) {
          playReceiveSound();
          setUnreadCounts(prev => ({
            ...prev,
            [msg.room_id]: (prev[msg.room_id] || 0) + 1
          }));
        }
      }

      // Update room list in real-time
      setRooms(prevRooms => {
        return prevRooms.map(r => {
          if (r.id === msg.room_id) {
            return {
              ...r,
              last_message: msg.message,
              last_message_time: msg.timestamp
            };
          }
          return r;
        });
      });
    });

    // fetch rooms
    API.get('/chat/rooms')
      .then(res => {
        const roomsData = res.data || [];
        setRooms(roomsData);
        
        // Initialize unread counts based on last viewed timestamp
        const initialUnreads = {};
        roomsData.forEach(room => {
          if (room.last_message) {
            const lastViewed = localStorage.getItem(`chat_room_viewed_${room.id}`);
            if (!lastViewed || new Date(room.last_message_time) > new Date(lastViewed)) {
              initialUnreads[room.id] = 1;
            }
          }
        });
        setUnreadCounts(initialUnreads);
      })
      .catch(err => console.error(err));

    return () => {
      socket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Remove selectedRoom from dependency to avoid infinite reconnect/refetch loops, logic for msg handles selectedRoom check

  // Update messages listener when selectedRoom changes? No, listener has closure?
  // Actually, socket listeners with closure capturing stale state is a common React bug.
  // Ideally use useRef for selectedRoom or update listener.
  // But for now, let's keep it simple as it was before.
  // Wait, the previous code had:
  /*
    socket.on('room_message', (msg) => {
      if (selectedRoom && msg.room_id === selectedRoom.id) {
        setMessages(prev => [...prev, msg]);
      }
    });
  */
  // If `selectedRoom` changes, this listener is NOT recreated in `useEffect([], ...)`?
  // Yes, `selectedRoom` inside the callback will be the INITIAL null value!
  // This is a bug in the original code, but fixing it might be out of scope unless it causes "nothing to show".
  // However, `selectedRoom` is used in the condition.
  useEffect(() => {
    selectedRoomRef.current = selectedRoom;
  }, [selectedRoom]);

  useEffect(() => {
    // auto scroll
    if (messageEndRef.current) {
      messageEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const createRoom = async () => {
    if (!newRoomName) return;
    try {
      const res = await API.post('/chat/rooms', {
        name: newRoomName,
        subadmin_id: newRoomSubadminId || null
      });
      setRooms(prev => [...prev, { id: res.data.roomId, name: newRoomName, is_active: 1 }]);
      setNewRoomName('');
      setNewRoomSubadminId('');
    } catch (error) {
      console.error('Failed to create room', error);
    }
  };

  const selectRoom = async (room) => {
    setSelectedRoom(room);
    setUnreadCounts(prev => ({
      ...prev,
      [room.id]: 0
    }));
    localStorage.setItem(`chat_room_viewed_${room.id}`, new Date().toISOString());
    try {
      const res = await API.get(`/chat/rooms/${room.id}/messages`);
      setMessages(res.data || []);
      // join socket room
      socketRef.current?.emit('join_room', { roomId: room.id });
      // fetch members
      fetchRoomMembers(room.id);
    } catch (error) {
      console.error('Failed to fetch messages', error);
    }
  };

  useEffect(() => {
    if (rooms.length > 0) {
      const autoSelectId = sessionStorage.getItem('auto_select_chat_room_id');
      if (autoSelectId) {
        const roomToSelect = rooms.find(r => String(r.id) === String(autoSelectId));
        if (roomToSelect) {
          selectRoom(roomToSelect);
        }
        sessionStorage.removeItem('auto_select_chat_room_id');
      }
    }
  }, [rooms]);

  const sendMessage = async () => {
    if (!selectedRoom || !newMessage) return;
    try {
      playSendSound();
      await API.post(`/chat/rooms/${selectedRoom.id}/messages`, { message: newMessage });
      // rely on server emit to add message locally
      setNewMessage('');
    } catch (error) {
      console.error('Failed to send message', error);
    }
  };

  return (
    <div className={`block font-sans bg-[#f3f4f9] mt-16 min-h-[calc(100vh-4rem)] ${isNested ? '' : `${isCollapsed ? 'md:ml-20' : 'md:ml-64'}`} p-4 md:p-8 transition-all duration-500`}>
      <div className="max-w-[1600px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Room Sidebar */}
        <div className="col-span-1 bg-white/60 backdrop-blur-xl p-6 rounded-[2.5rem] shadow-xl shadow-purple-500/5 border border-white/40 flex flex-col h-[85vh]">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl shadow-lg shadow-purple-200">
              <i className="fas fa-comments text-white text-lg"></i>
            </div>
            <h3 className="text-xl font-bold text-gray-800 tracking-tight uppercase">Chat Rooms</h3>
          </div>

          <div className="mb-8 space-y-3">
            <div className="relative group">
              <i className="fas fa-plus absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-purple-500 transition-colors"></i>
              <input
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="New room name..."
                className="w-full pl-11 pr-4 py-3 bg-white/50 border border-gray-100 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition-all placeholder:text-gray-300"
              />
            </div>

            {(() => {
              const user = JSON.parse(localStorage.getItem('user'));
              if (user && user.issuperadmin) {
                return (
                  <div className="mt-2 text-xs">
                    <label className="block mb-2 font-bold text-gray-400 uppercase tracking-widest text-[9px]">Assign to Subadmin</label>
                    <select
                      className="w-full px-4 py-3 bg-white/50 border border-gray-100 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-all cursor-pointer"
                      value={newRoomSubadminId}
                      onChange={(e) => setNewRoomSubadminId(e.target.value)}
                    >
                      <option value="">No Subadmin (Universal)</option>
                      {subadmins.map(s => (
                        <option key={s.id} value={s.id}>{s.username}</option>
                      ))}
                    </select>
                  </div>
                );
              }
              return null;
            })()}

            <button
              onClick={createRoom}
              className="w-full py-4 bg-gray-900 text-white rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-black transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
            >
              <i className="fas fa-plus-circle"></i> Create Room
            </button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2">
            <h4 className="text-[9px] font-bold text-gray-400 uppercase tracking-[0.2em] mb-4">Active Channels</h4>
            {rooms.length === 0 && (
              <div className="text-center py-10">
                <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-3">
                  <i className="fas fa-folder-open text-gray-200"></i>
                </div>
                <p className="text-gray-400 text-[11px] font-medium leading-relaxed">No chat rooms<br />available yet</p>
              </div>
            )}
            {rooms.map(room => (
              <div
                key={room.id}
                className={`group relative p-4 rounded-3xl border transition-all cursor-pointer flex items-center justify-between ${selectedRoom?.id === room.id
                  ? 'bg-gradient-to-r from-purple-50 to-indigo-50 border-purple-100 shadow-sm'
                  : 'bg-white/40 border-transparent hover:bg-white hover:border-gray-100 hover:shadow-sm'
                  }`}
                onClick={e => {
                  if (e.target.closest('.room-menu-btn') || e.target.closest('.room-menu-dropdown')) return;
                  selectRoom(room);
                }}
              >
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all ${selectedRoom?.id === room.id ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-400 group-hover:bg-purple-100 group-hover:text-purple-600'
                    }`}>
                    <i className="fas fa-hashtag text-sm"></i>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className={`text-xs font-bold transition-all truncate ${selectedRoom?.id === room.id ? 'text-purple-900' : 'text-gray-700'}`}>
                      {room.name}
                    </div>
                    <div className="text-[10px] text-gray-500 truncate max-w-[150px]">
                      {room.last_message ? (
                        <span className="font-medium text-gray-600">{room.last_message}</span>
                      ) : (
                        <span className={`font-bold uppercase tracking-wider ${room.is_active ? 'text-green-500' : 'text-gray-400'}`}>
                          {room.is_active ? 'Online' : 'Disabled'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {unreadCounts[room.id] > 0 && (
                    <span className="bg-red-500 text-white text-[9px] font-bold rounded-full px-1.5 py-0.5 min-w-[16px] text-center shadow-sm">
                      {unreadCounts[room.id]}
                    </span>
                  )}
                  <div className="relative">
                    <button
                      className="room-menu-btn w-8 h-8 flex items-center justify-center text-gray-300 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all"
                      onClick={e => {
                        e.stopPropagation();
                        setOpenMenuRoomId(openMenuRoomId === room.id ? null : room.id);
                      }}
                    >
                      <i className="fas fa-ellipsis-v text-xs"></i>
                    </button>
                  {openMenuRoomId === room.id && (
                    <div className="room-menu-dropdown absolute right-0 z-[101] bg-white border border-gray-100 rounded-2xl shadow-2xl p-2 w-48 mt-2 animate-in zoom-in-95 duration-200">
                      <button
                        className="flex items-center gap-3 w-full text-left px-3 py-2.5 hover:bg-purple-50 rounded-xl text-[11px] font-bold text-gray-700 transition-all hover:text-purple-700"
                        onClick={async e => {
                          e.stopPropagation();
                          setShowMembersModal(true);
                          setModalRoomName(room.name);
                          setModalMembers([]);
                          setDisableLoading(false);
                          setDeleteLoading(false);
                          setOpenMenuRoomId(null);
                          setLoadingMembers(true);
                          try {
                            const res = await API.get(`/chat/rooms/${room.id}/members`);
                            setModalMembers(res.data || []);
                          } catch {
                            setModalMembers([]);
                          } finally {
                            setLoadingMembers(false);
                          }
                        }}
                      >
                        <i className="fas fa-users-cog"></i> Members Settings
                      </button>
                      <button
                        className="flex items-center gap-3 w-full text-left px-3 py-2.5 hover:bg-orange-50 rounded-xl text-[11px] font-bold text-gray-700 transition-all hover:text-orange-700"
                        disabled={disableLoading}
                        onClick={async e => {
                          e.stopPropagation();
                          setDisableLoading(true);
                          try {
                            await API.put(`/chat/rooms/${room.id}/disable`, { is_active: !room.is_active });
                            setRooms(rooms => rooms.map(r => r.id === room.id ? { ...r, is_active: r.is_active ? 0 : 1 } : r));
                          } catch { }
                          setDisableLoading(false);
                          setOpenMenuRoomId(null);
                        }}
                      >
                        <i className={`fas ${room.is_active ? 'fa-pause-circle' : 'fa-play-circle'}`}></i>
                        {room.is_active ? 'Deactivate Room' : 'Activate Room'}
                      </button>
                      <div className="my-1 border-t border-gray-50"></div>
                      <button
                        className="flex items-center gap-3 w-full text-left px-3 py-2.5 hover:bg-red-50 rounded-xl text-[11px] font-bold text-red-600 transition-all"
                        disabled={deleteLoading}
                        onClick={async e => {
                          e.stopPropagation();
                          setDeleteLoading(true);
                          try {
                            await API.delete(`/chat/rooms/${room.id}`);
                            setRooms(rooms => rooms.filter(r => r.id !== room.id));
                            if (selectedRoom?.id === room.id) setSelectedRoom(null);
                          } catch { }
                          setDeleteLoading(false);
                          setOpenMenuRoomId(null);
                        }}
                      >
                        <i className="fas fa-trash-alt"></i> Permanently Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          </div>

          {/* Members Subsection */}
          {selectedRoom && (
            <div className="mt-6 pt-6 border-t border-gray-100 flex flex-col min-h-0">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Live Members</h4>
                <button
                  className="w-8 h-8 bg-green-50 text-green-600 rounded-xl flex items-center justify-center hover:bg-green-100 transition-all active:scale-95"
                  onClick={() => setShowAddMember((v) => !v)}
                  title={showAddMember ? 'Close Add Member' : 'Add Member'}
                >
                  <i className={`fas ${showAddMember ? 'fa-times' : 'fa-plus'} text-xs`}></i>
                </button>
              </div>

              {showAddMember && (
                <form className="space-y-3 bg-gray-50/50 p-4 rounded-3xl mb-4 animate-in slide-in-from-top-2 duration-300" onSubmit={handleAddMember}>
                  <select
                    className="w-full px-3 py-2 bg-white border border-gray-100 rounded-xl text-[11px] font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    value={memberUserRole}
                    onChange={e => setMemberUserRole(e.target.value)}
                  >
                    <option value="agent">Agent</option>
                    <option value="ca">CA</option>
                    <option value="subadmin">Subadmin</option>
                  </select>
                  {memberUserRole === 'agent' ? (
                    <select
                      className="w-full px-3 py-2 bg-white border border-gray-100 rounded-xl text-[11px] font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                      value={memberUserId}
                      onChange={e => setMemberUserId(e.target.value)}
                      required
                      disabled={loadingAgents}
                    >
                      <option value="">{loadingAgents ? 'Loading agents...' : 'Select Agent'}</option>
                      {agents.map(agent => (
                        <option key={agent.id} value={agent.id}>{agent.name || agent.username || `Agent #${agent.id}`}</option>
                      ))}
                    </select>
                  ) : memberUserRole === 'ca' ? (
                    <select
                      className="w-full px-3 py-2 bg-white border border-gray-100 rounded-xl text-[11px] font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                      value={memberUserId}
                      onChange={e => setMemberUserId(e.target.value)}
                      required
                      disabled={loadingCAs}
                    >
                      <option value="">{loadingCAs ? 'Loading CAs...' : 'Select CA'}</option>
                      {cas.map(ca => (
                        <option key={ca.id} value={ca.id}>{ca.name || ca.username || `CA #${ca.id}`}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      className="w-full px-3 py-2 bg-white border border-gray-100 rounded-xl text-[11px] font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                      placeholder="User ID"
                      value={memberUserId}
                      onChange={e => setMemberUserId(e.target.value)}
                      required
                    />
                  )}
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-indigo-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-indigo-700 transition-all active:scale-95"
                    disabled={addMemberLoading}
                  >
                    {addMemberLoading ? 'Adding...' : 'Confirm'}
                  </button>
                  {addMemberError && <div className="text-red-500 text-[9px] font-bold text-center mt-1 uppercase">{addMemberError}</div>}
                  {addMemberSuccess && <div className="text-green-600 text-[9px] font-bold text-center mt-1 uppercase">{addMemberSuccess}</div>}
                </form>
              )}

              <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2">
                {loadingMembers ? (
                  <div className="flex justify-center p-4">
                    <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : roomMembers.length === 0 ? (
                  <p className="text-gray-400 text-[9px] italic text-center p-4">No members assigned yet</p>
                ) : (
                  roomMembers.map((m) => {
                    const styles = getRoleStyles(m.user_role);
                    return (
                      <div key={m.id} className="group/member flex items-center justify-between p-2 rounded-xl hover:bg-white transition-all">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: styles.bg }}>
                            <i className={`fas ${styles.icon} text-xs`} style={{ color: styles.text }}></i>
                          </div>
                          <div>
                            <p className="text-[11px] font-bold text-gray-800">{m.display_name || m.user_id}</p>
                            <p className="text-[8px] font-bold opacity-60 uppercase tracking-tighter" style={{ color: styles.text }}>{m.user_role}</p>
                          </div>
                        </div>
                        <button
                          className="opacity-0 group-hover/member:opacity-100 p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-all"
                          onClick={() => handleRemoveMember(m.id, selectedRoom.id, false)}
                        >
                          <i className="fas fa-user-minus text-[10px]"></i>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Main Chat Area */}
        <div className="col-span-1 md:col-span-2 bg-white/60 backdrop-blur-xl rounded-[2.5rem] shadow-xl shadow-purple-500/5 border border-white/40 flex flex-col h-[85vh] overflow-hidden">
          {selectedRoom ? (
            <>
              {/* Chat Header */}
              <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-200">
                    <i className="fas fa-hashtag text-white text-xl"></i>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-800 tracking-tight uppercase">{selectedRoom.name}</h3>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{roomMembers.length} Members Active</span>
                    </div>
                  </div>
                </div>
                <div className="flex -space-x-3 overflow-hidden">
                  {roomMembers.slice(0, 5).map(m => (
                    <div key={m.id} className="inline-block h-8 w-8 rounded-full ring-2 ring-white bg-gray-200 flex items-center justify-center text-[10px] font-bold text-gray-500">
                      {m.display_name?.charAt(0).toUpperCase() || '?'}
                    </div>
                  ))}
                  {roomMembers.length > 5 && (
                    <div className="inline-block h-8 w-8 rounded-full ring-2 ring-white bg-purple-100 flex items-center justify-center text-[10px] font-bold text-purple-600">
                      +{roomMembers.length - 5}
                    </div>
                  )}
                </div>
              </div>

              {/* Messages Content */}
              <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
                {(() => {
                  const user = JSON.parse(localStorage.getItem('user'));
                  const isSubadmin = user && (user.issubadmin === true || user.issubadmin === 'subadmin' || user.issubadmin === 'true' || user.issubadmin === 1);
                  const isSuperadmin = user && user.issuperadmin;
                  const myRole = isSuperadmin ? 'Superadmin' : isSubadmin ? 'Subadmin' : 'Agent';

                  return (
                    <>
                      {messages.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center py-20">
                          <div className="w-20 h-20 bg-purple-50 rounded-[2.5rem] flex items-center justify-center mb-6">
                            <i className="fas fa-paper-plane text-purple-400 text-3xl"></i>
                          </div>
                          <h4 className="text-lg font-bold text-gray-800 mb-2 uppercase tracking-wide">Start the conversation</h4>
                          <p className="text-gray-400 text-xs font-medium max-w-[200px]">Send a message to everyone in #{selectedRoom.name}</p>
                        </div>
                      ) : (
                        messages.map((msg, index) => {
                          const isMe = msg.sender_id === user.id && (msg.sender_role || '').toLowerCase() === myRole.toLowerCase();
                          const styles = getRoleStyles(msg.sender_role);
                          const prevMsg = index > 0 ? messages[index - 1] : null;
                          const isNewSender = !prevMsg || prevMsg.sender_id !== msg.sender_id || prevMsg.sender_role !== msg.sender_role;

                          return (
                            <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} ${isNewSender ? 'mt-4' : 'mt-1'}`}>
                              {isNewSender && !isMe && (
                                <div className="flex items-center gap-2 mb-2 ml-1">
                                  <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ backgroundColor: styles.bg }}>
                                    <i className={`fas ${styles.icon} text-[8px]`} style={{ color: styles.text }}></i>
                                  </div>
                                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{msg.display_name || msg.sender_role || 'Member'}</span>
                                </div>
                              )}
                              <div className={`group relative max-w-[70%] transition-all ${isMe ? 'items-end' : 'items-start'}`}>
                                <div
                                  className={`px-5 py-3.5 shadow-sm transition-all duration-300 ${isMe
                                    ? 'bg-gradient-to-br from-purple-600 to-indigo-700 text-white rounded-[1.5rem] rounded-tr-none'
                                    : 'bg-white border border-gray-100 text-gray-800 rounded-[1.5rem] rounded-tl-none group-hover:border-purple-100'
                                    }`}
                                >
                                  <div className="text-[13px] font-medium leading-relaxed tracking-tight">{msg.message}</div>
                                </div>
                                <div className={`text-[8px] font-bold text-gray-300 uppercase tracking-[0.2em] mt-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity ${isMe ? 'text-right' : 'text-left'}`}>
                                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                      <div ref={messageEndRef} />
                    </>
                  );
                })()}
              </div>

              {/* Input Area */}
              <div className="p-8 border-t border-gray-100 shrink-0 bg-gray-50/50">
                <div className="relative flex items-center gap-4">
                  <div className="flex-1 relative group">
                    <input
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          sendMessage();
                        }
                      }}
                      className="w-full pl-6 pr-14 py-4 bg-white border border-gray-100 rounded-[1.8rem] text-sm font-semibold focus:outline-none focus:ring-4 focus:ring-purple-500/10 focus:border-purple-200 transition-all shadow-xl shadow-purple-500/5 placeholder:text-gray-300"
                      placeholder="Share your thoughts..."
                    />
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                      <button className="w-8 h-8 rounded-full hover:bg-gray-50 text-gray-300 transition-colors flex items-center justify-center">
                        <i className="fas fa-paperclip text-sm"></i>
                      </button>
                    </div>
                  </div>
                  <button
                    className="w-14 h-14 bg-gray-900 text-white rounded-[1.8rem] flex items-center justify-center hover:bg-black hover:rotate-6 transition-all shadow-2xl active:scale-90"
                    onClick={sendMessage}
                  >
                    <i className="fas fa-paper-plane text-lg"></i>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-20">
              <div className="w-32 h-32 bg-purple-50 rounded-[3.5rem] flex items-center justify-center mb-8 animate-float">
                <i className="fas fa-ghost text-purple-200 text-5xl"></i>
              </div>
              <h3 className="text-3xl font-bold text-gray-900 mb-4 tracking-tighter uppercase">It's quiet in here...</h3>
              <p className="text-gray-400 text-sm font-medium max-w-sm mx-auto leading-relaxed">
                Select a channel from the sidebar or create a new one to start collaborating with your team.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Members Modal Overlay */}
      {showMembersModal && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="px-8 py-6 bg-gradient-to-r from-gray-900 to-gray-800 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold text-white tracking-tight uppercase">Room Settings</h3>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Editing #{modalRoomName}</p>
              </div>
              <button
                className="w-10 h-10 bg-white/10 text-white hover:bg-white/20 rounded-2xl transition-all hover:rotate-90 flex items-center justify-center"
                onClick={() => setShowMembersModal(false)}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="p-8 max-h-[60vh] overflow-y-auto custom-scrollbar">
              <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-6">Currently Enrolled Members</h4>
              {loadingMembers ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                  <div className="w-10 h-10 border-4 border-purple-100 border-t-purple-600 rounded-full animate-spin"></div>
                  <p className="text-[10px] font-bold text-purple-500 uppercase tracking-widest">Retrieving Data...</p>
                </div>
              ) : modalMembers.length === 0 ? (
                <div className="text-center py-10 bg-gray-50 rounded-3xl">
                  <i className="fas fa-user-slash text-gray-300 text-3xl mb-4"></i>
                  <p className="text-gray-400 text-xs font-semibold">This room is empty</p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {modalMembers.map((m) => {
                    const styles = getRoleStyles(m.user_role);
                    return (
                      <li key={m.id} className="flex items-center justify-between p-4 bg-gray-50 hover:bg-white border border-transparent hover:border-gray-100 rounded-2xl transition-all shadow-sm group">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: styles.bg }}>
                            <i className={`fas ${styles.icon}`} style={{ color: styles.text }}></i>
                          </div>
                          <div>
                            <p className="text-sm font-bold text-gray-800 leading-none mb-1">{m.display_name || m.user_id}</p>
                            <span className="text-[9px] font-bold uppercase tracking-widest p-1 px-2 rounded-lg" style={{ backgroundColor: styles.bg, color: styles.text }}>
                              {m.user_role}
                            </span>
                          </div>
                        </div>
                        <button
                          className="px-4 py-2 text-[9px] font-bold bg-red-50 text-red-600 rounded-xl hover:bg-red-600 hover:text-white transition-all uppercase tracking-widest"
                          onClick={() => handleRemoveMember(m.id, rooms.find(r => r.name === modalRoomName)?.id, true)}
                        >
                          Remove
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="p-8 bg-gray-50 border-t border-gray-100">
              <button
                className="w-full py-4 bg-gray-900 text-white rounded-[1.5rem] text-[11px] font-bold uppercase tracking-widest transition-all shadow-xl active:scale-95"
                onClick={() => setShowMembersModal(false)}
              >
                Confirm Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
