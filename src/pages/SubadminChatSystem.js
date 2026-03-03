import io from 'socket.io-client';
import API from '../api/axios';
import { useState, useEffect, useRef, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const getRoleStyles = (role) => {
  const r = (role || '').toUpperCase();
  switch (r) {
    case 'AGENT':
      return { bg: '#fee2e2', text: '#991b1b' }; // Red
    case 'CA':
      return { bg: '#dbeafe', text: '#1e40af' }; // Blue
    case 'SUBADMIN':
      return { bg: '#dcfce7', text: '#166534' }; // Green
    case 'SUPERADMIN':
      return { bg: '#f3e8ff', text: '#6b21a8' }; // Purple
    default:
      return { bg: '#f3f4f6', text: '#374151' }; // Gray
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
  const [roomMembers, setRoomMembers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [messages, setMessages] = useState([]);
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
    const socket = io(window.location.origin, {
      path: '/api/socket.io',
      auth: { token: token ? token : null },
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Socket connected (frontend):', socket.id);
    });

    socket.on('room_message', (msg) => {
      if (selectedRoom && msg.room_id === selectedRoom.id) {
        setMessages(prev => [...prev, msg]);
      }
    });

    // fetch rooms
    API.get('/chat/rooms').then(res => setRooms(res.data)).catch(err => console.error(err));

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
  // I will fix this by using a ref for selectedRoom.
  const selectedRoomRef = useRef(selectedRoom);
  useEffect(() => {
    selectedRoomRef.current = selectedRoom;
  }, [selectedRoom]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;

    const handleMessage = (msg) => {
      if (selectedRoomRef.current && msg.room_id === selectedRoomRef.current.id) {
        setMessages(prev => [...prev, msg]);
      }
    };

    socket.off('room_message'); // clear previous
    socket.on('room_message', handleMessage);

    return () => {
      socket.off('room_message', handleMessage);
    }
  }, [selectedRoom]); // Re-bind when selectedRoom changes OR use ref inside static listener.
  // To match original behavior better but fix the bug:

  useEffect(() => {
    if (socketRef.current) {
      socketRef.current.off('room_message');
      socketRef.current.on('room_message', (msg) => {
        if (selectedRoomRef.current && msg.room_id === selectedRoomRef.current.id) {
          setMessages(prev => [...prev, msg]);
        }
      });
    }
  }, [selectedRoom]); // Actually, if we use ref, we don't need to re-bind, but safer.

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

  const sendMessage = async () => {
    if (!selectedRoom || !newMessage) return;
    try {
      await API.post(`/chat/rooms/${selectedRoom.id}/messages`, { message: newMessage });
      // rely on server emit to add message locally
      setNewMessage('');
    } catch (error) {
      console.error('Failed to send message', error);
    }
  };

  return (
    <div className={`block font-sans bg-purple-100 mt-16  min-h-[calc(100vh-4rem)] ${isNested ? '' : `${isCollapsed ? 'md:ml-20' : 'md:ml-64'}`} p-2 md:p-6`}>
      <div className=" mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="col-span-1 bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-3">Chat Rooms</h3>
          <div className="mb-3">
            <input value={newRoomName} onChange={(e) => setNewRoomName(e.target.value)} placeholder="Room name" className="border rounded px-2 py-1 w-full" />
            {(() => {
              const user = JSON.parse(localStorage.getItem('user'));
              if (user && user.issuperadmin) {
                return (
                  <div className="mt-2 text-xs">
                    <label className="block mb-1 font-medium">Assign to Subadmin (Optional)</label>
                    <select
                      className="border rounded px-2 py-1 w-full"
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
            <button onClick={createRoom} className="mt-2 w-full bg-blue-500 text-white rounded py-1">Create</button>
          </div>
          <div className="space-y-2 relative">
            {rooms.length === 0 && <p className="text-gray-500 text-sm">No rooms found.</p>}
            {rooms.map(room => (
              <div key={room.id} className={`p-2 rounded border flex items-center justify-between ${selectedRoom?.id === room.id ? 'bg-blue-100' : ''}`}
                onClick={e => {
                  // Only select room if not clicking menu
                  if (e.target.closest('.room-menu-btn') || e.target.closest('.room-menu-dropdown')) return;
                  selectRoom(room);
                }}>
                <div>
                  <div className="font-medium">{room.name}</div>
                  <div className="text-xs text-gray-500">{room.is_active ? 'Active' : 'Inactive'}</div>
                </div>
                <div className="relative">
                  <button
                    className="room-menu-btn px-2 py-1 text-gray-600 hover:text-black focus:outline-none"
                    onClick={e => {
                      e.stopPropagation();
                      setOpenMenuRoomId(openMenuRoomId === room.id ? null : room.id);
                    }}
                  >
                    <span style={{ fontSize: '20px', fontWeight: 'bold' }}>⋮</span>
                  </button>
                  {openMenuRoomId === room.id && (
                    <div className="room-menu-dropdown absolute right-0 z-10 bg-white border rounded shadow p-2 w-40 mt-1">
                      <button
                        className="block w-full text-left px-2 py-1 hover:bg-gray-100 text-sm"
                        onClick={async e => {
                          e.stopPropagation();
                          setShowMembersModal(true);
                          setModalRoomName(room.name);
                          setModalMembers([]);
                          setDisableLoading(false);
                          setDeleteLoading(false);
                          setOpenMenuRoomId(null);
                          // fetch members for modal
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
                      >View Members</button>
                      <button
                        className="block w-full text-left px-2 py-1 hover:bg-gray-100 text-sm"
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
                      >{room.is_active ? 'Disable Room' : 'Enable Room'}</button>
                      <button
                        className="block w-full text-left px-2 py-1 hover:bg-red-100 text-sm text-red-600"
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
                      >Delete Room</button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          {/* Room Members List (inline for selected room) */}
          {selectedRoom && (
            <div className="mt-6">
              <h4 className="font-semibold mb-2">Room Members</h4>
              {loadingMembers ? (
                <div className="text-gray-500 text-sm">Loading members...</div>
              ) : roomMembers.length === 0 ? (
                <div className="text-gray-400 text-sm">No members in this room.</div>
              ) : (
                <ul className="mb-2 space-y-1">
                  {roomMembers.map((m) => (
                    <li key={m.id} className="text-sm flex items-center gap-2">
                      <span className="font-medium">{m.display_name || m.user_id}</span>
                      <span className="text-xs text-gray-500">[{m.user_role}]</span>
                      <button
                        className="ml-2 px-2 py-0.5 text-xs bg-red-100 text-red-600 rounded hover:bg-red-200"
                        title="Remove member"
                        onClick={() => handleRemoveMember(m.id, selectedRoom.id, false)}
                      >Remove</button>
                    </li>
                  ))}
                </ul>
              )}
              <button
                className="w-full bg-green-500 text-white rounded py-1 mb-2"
                onClick={() => setShowAddMember((v) => !v)}
              >
                {showAddMember ? 'Close Add Member' : 'Add Member'}
              </button>
              {showAddMember && (
                <form className="space-y-2 bg-gray-50 p-3 rounded" onSubmit={handleAddMember}>
                  {/* User selection by role */}
                  <label className="block text-sm font-medium">Role</label>
                  <select
                    className="border rounded px-2 py-1 w-full"
                    value={memberUserRole}
                    onChange={e => setMemberUserRole(e.target.value)}
                  >
                    <option value="agent">Agent</option>
                    <option value="ca">CA</option>
                    <option value="subadmin">Subadmin</option>
                    <option value="superadmin">Superadmin</option>
                  </select>
                  {/* User dropdown for agent/ca, text for others */}
                  {memberUserRole === 'agent' ? (
                    <>
                      <label className="block text-sm font-medium">Select Agent</label>
                      <select
                        className="border rounded px-2 py-1 w-full"
                        value={memberUserId}
                        onChange={e => setMemberUserId(e.target.value)}
                        required
                        disabled={loadingAgents}
                      >
                        <option value="">{loadingAgents ? 'Loading agents...' : 'Select agent'}</option>
                        {agents.map(agent => (
                          <option key={agent.id} value={agent.id}>{agent.name || agent.username || agent.mobile_no || `Agent #${agent.id}`}</option>
                        ))}
                      </select>
                    </>
                  ) : memberUserRole === 'ca' ? (
                    <>
                      <label className="block text-sm font-medium">Select CA</label>
                      <select
                        className="border rounded px-2 py-1 w-full"
                        value={memberUserId}
                        onChange={e => setMemberUserId(e.target.value)}
                        required
                        disabled={loadingCAs}
                      >
                        <option value="">{loadingCAs ? 'Loading CAs...' : 'Select CA'}</option>
                        {cas.map(ca => (
                          <option key={ca.id} value={ca.id}>{ca.name || ca.username || ca.mobile_no || `CA #${ca.id}`}</option>
                        ))}
                      </select>
                    </>
                  ) : (
                    <input
                      type="text"
                      className="border rounded px-2 py-1 w-full"
                      placeholder="User ID"
                      value={memberUserId}
                      onChange={e => setMemberUserId(e.target.value)}
                      required
                    />
                  )}
                  <input
                    type="text"
                    className="border rounded px-2 py-1 w-full"
                    placeholder="Display Name (optional)"
                    value={memberDisplayName}
                    onChange={e => setMemberDisplayName(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="w-full bg-blue-600 text-white rounded py-1"
                    disabled={addMemberLoading}
                  >
                    {addMemberLoading ? 'Adding...' : 'Add Member'}
                  </button>
                  {addMemberError && <div className="text-red-500 text-sm">{addMemberError}</div>}
                  {addMemberSuccess && <div className="text-green-600 text-sm">{addMemberSuccess}</div>}
                </form>
              )}
            </div>
          )}
          {/* Modal for viewing members from hamburger menu */}
          {showMembersModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
              <div className="bg-white rounded-lg shadow-lg p-6 min-w-[300px] max-w-[90vw]">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="font-semibold text-lg">Members of {modalRoomName}</h3>
                  <button className="text-xl px-2" onClick={() => setShowMembersModal(false)}>&times;</button>
                </div>
                {loadingMembers ? (
                  <div className="text-gray-500 text-sm">Loading members...</div>
                ) : modalMembers.length === 0 ? (
                  <div className="text-gray-400 text-sm">No members in this room.</div>
                ) : (
                  <ul className="space-y-1">
                    {modalMembers.map((m) => (
                      <li key={m.id} className="text-sm flex items-center gap-2">
                        <span className="font-medium">{m.display_name || m.user_id}</span>
                        <span className="text-xs text-gray-500">[{m.user_role}]</span>
                        <button
                          className="ml-2 px-2 py-0.5 text-xs bg-red-100 text-red-600 rounded hover:bg-red-200"
                          title="Remove member"
                          onClick={() => handleRemoveMember(m.id, rooms.find(r => r.name === modalRoomName)?.id, true)}
                        >Remove</button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="col-span-1 md:col-span-2 bg-white p-4 rounded-lg shadow flex flex-col h-[70vh]">
          <div className="flex-1 overflow-auto px-2 py-3">
            {!selectedRoom && <div className="text-gray-500">Select a room to view messages</div>}
            {selectedRoom && (
              <div>
                <h3 className="font-semibold mb-2">{selectedRoom.name}</h3>
                {/* Add user detection logic here */}
                {(() => {
                  const user = JSON.parse(localStorage.getItem('user'));
                  const isSubadmin = user && (user.issubadmin === true || user.issubadmin === 'subadmin' || user.issubadmin === 'true' || user.issubadmin === 1);
                  const isSuperadmin = user && user.issuperadmin;
                  const myRole = isSuperadmin ? 'Superadmin' : isSubadmin ? 'Subadmin' : 'Agent';

                  return (
                    <div className="space-y-2">
                      {messages.map((msg) => {
                        const isMe = msg.sender_id === user.id && (msg.sender_role || '').toLowerCase() === myRole.toLowerCase();
                        const roleStyles = getRoleStyles(msg.sender_role);
                        return (
                          <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                            <div
                              className={`max-w-[80%] p-3 rounded-lg border shadow-sm ${isMe ? 'rounded-br-none' : 'rounded-bl-none'}`}
                              style={{ backgroundColor: isMe ? '#e9d5ff' : roleStyles.bg }}
                            >
                              <div className="text-[10px] font-extrabold mb-1" style={{ color: isMe ? '#6b21a8' : roleStyles.text }}>
                                {msg.sender_role ? msg.sender_role.toUpperCase() : `MEMBER ${msg.sender_id}`} {isMe && '(ME)'}
                              </div>
                              <div className="text-sm text-gray-800">{msg.message}</div>
                              <div className="text-[10px] text-gray-500 mt-1">{new Date(msg.timestamp).toLocaleDateString('en-GB')}</div>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={messageEndRef} />
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
          {selectedRoom && (
            <div className="mt-2 flex gap-2">
              <input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                className="flex-1 border rounded px-3 py-2"
                placeholder="Type a message"
              />
              <button className="bg-blue-500 text-white px-4 rounded" onClick={sendMessage}>Send</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
