import React, { useContext, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { getSubadminPermissions } from '../api/subadmin';
import { getAgentPermissions } from '../api/agent';
import logo from '../Assets/jba-logo.png';
import { CiWallet } from "react-icons/ci";
import { getWalletBalance, getWalletTransactions } from '../api/wallet';
import WalletCard from './wallet/WalletCard';
import { IoMdChatboxes } from "react-icons/io";
import { IoMdNotifications, IoIosArrowBack, IoMdSend } from 'react-icons/io';
import { CiLogout } from "react-icons/ci";
import { getChatRooms, getChatMessages, sendChatMessage } from '../api/chat';
import API from '../api/axios';
import { IoIosArrowForward } from "react-icons/io";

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

const getColorForSender = (senderId, role) => {
  if (role) return getRoleStyles(role).bg;

  const colors = [
    '#E1ECC8', '#E0F4FF', '#F0E4FF', '#FFE4E4', '#FFF4E0', '#E0FFE4', '#FFF0F5', '#F5F5DC'
  ];
  let hash = 0;
  const strId = String(senderId);
  for (let i = 0; i < strId.length; i++) {
    hash = strId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

const ProfileInfoCard = ({ icon, label, value, isAddress }) => (
  <div className="group flex items-start gap-4 p-3 bg-gray-50 rounded-xl hover:bg-purple-50 transition-colors border border-gray-100 hover:border-purple-100">
    <div className="w-9 h-9 shrink-0 rounded-lg bg-white flex items-center justify-center text-purple-600 shadow-sm mt-0.5">
      <i className={`fas fa-${icon}`}></i>
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">{label}</p>
      <p className={`text-sm font-semibold text-gray-700 ${isAddress ? 'line-clamp-3 leading-snug' : 'truncate'}`}>
        {value || <span className="text-gray-300 font-normal italic">Not provided</span>}
      </p>
    </div>
  </div>
);

const ProfileInput = ({ label, value, onChange, placeholder, type = "text" }) => (
  <div className="space-y-1">
    <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">{label}</label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full text-sm p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none transition-all font-medium"
      placeholder={placeholder}
    />
  </div>
);

const Navbar = () => {
  const { logout, user } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const activeNav = useMemo(() => location.pathname === '/' ? 'dashboard' : location.pathname === '/itr-application' ? 'itr' : location.pathname === '/customer' ? 'customer' : location.pathname === '/itr' ? 'itr-form' : location.pathname === '/customer-form' ? 'customer-form' : location.pathname === '/itr-history' ? 'itr-history' : 'dashboard', [location.pathname]);
  // console.log(location.pathname);
  const activeNav2 = useMemo(() => location.pathname === '/subadmin' ? 'subdashboard' : location.pathname === '/itr-application' ? 'itr' : location.pathname === '/customer' ? 'customer' : location.pathname === '/itr' ? 'itr-form' : location.pathname === '/customer-form' ? 'customer-form' : location.pathname === '/itr-history' ? 'itr-history' : 'dashboard', [location.pathname]);
  // console.log(activeNav2);
  const [subadminPermissions, setSubadminPermissions] = useState([]);
  const [agentPermissions, setAgentPermissions] = useState([]);
  const [walletBalance, setWalletBalance] = useState(user?.wbalance || 0);
  const [showWallet, setShowWallet] = useState(false);
  const [fetchtransactiondata, SetFetchTransactionData] = useState(false);
  const [walletTransaction, setWalletTransaction] = useState([]);
  const [showChatDropdown, setShowChatDropdown] = useState(false);
  const [chatRooms, setChatRooms] = useState([]);
  const [chatRoomCount, setChatRoomCount] = useState(0);
  const [isLoadingChat, setIsLoadingChat] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessageInput, setNewMessageInput] = useState("");
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const chatContainerRef = useRef(null);

  // Profile Dropdown States
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.mail_id || user?.email || '',
    mobile_no: user?.mobile_no || '',
    profile_photo: user?.profile_photo || '',
    father_name: user?.father_name || '',
    address: user?.address || '',
    alternate_mobile_no: user?.alternate_mobile_no || ''
  });
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const handleUpdateProfile = async () => {
    setIsUpdatingProfile(true);
    try {
      const response = await API.put('/agent/profile', {
        name: profileForm.name,
        mail_id: profileForm.email,
        mobile_no: profileForm.mobile_no,
        father_name: profileForm.father_name,
        address: profileForm.address,
        profile_photo: profileForm.profile_photo,
        alternate_mobile_no: profileForm.alternate_mobile_no
      });

      if (response.status === 200 || response.status === 201) {
        const newUser = {
          ...user,
          name: profileForm.name,
          mail_id: profileForm.email,
          mobile_no: profileForm.mobile_no,
          father_name: profileForm.father_name,
          address: profileForm.address,
          profile_photo: profileForm.profile_photo,
          alternate_mobile_no: profileForm.alternate_mobile_no
        };
        localStorage.setItem('user', JSON.stringify(newUser));
        alert("Profile updated successfully!");
        setIsEditingProfile(false);
        window.location.reload();
      } else {
        alert(response.data?.message || response.data?.error || "Failed to update profile");
      }
    } catch (err) {
      console.error(err);
      alert("Error connecting to server");
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploadingPhoto(true);
    try {
      const formDataObj = new FormData();
      formDataObj.append('file', file);
      const response = await API.post('/upload/image', formDataObj, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      const data = response.data;
      if (data.url) {
        setProfileForm(prev => ({ ...prev, profile_photo: data.url }));
      }
    } catch (error) {
      console.error("Photo upload failed", error);
      alert("Failed to upload photo");
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, selectedRoom]);

  useEffect(() => {
    // Debounce fetching wallet transactions to avoid rapid repeated calls when `user` changes
    if (user?.isagent !== "verified") return;
    if (!fetchtransactiondata) return;
    let mounted = true;
    const timeout = setTimeout(() => {
      (async () => {
        try {
          const walletTransaction = await getWalletTransactions();
          if (!mounted) return;
          setWalletTransaction(walletTransaction);
        } catch (err) {
          console.error('Failed to fetch wallet transactions:', err);
        }
      })();
    }, 500); // 500ms debounce

    return () => {
      mounted = false;
      clearTimeout(timeout);
    };
  }, [user]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      const isSubadmin = user && (user.issubadmin === true || user.issubadmin === 'subadmin' || user.issubadmin === 'true' || user.issubadmin === 1);
      const isAgent = user && (user.isagent === 'verified' || user.isagent === true || user.isagent === 'true');

      if (isAgent) {
        // Fetch wallet balance for agent
        const fetchWalletBalance = async () => {
          try {
            const walletData = await getWalletBalance();

            setWalletBalance(walletData.balance);

          } catch (error) {
            console.error('Failed to fetch wallet balance:', error);
          }
        };

        fetchWalletBalance();

        // Refresh wallet balance every 2 minutes
        const walletInterval = setInterval(fetchWalletBalance, 2 * 60 * 1000);
        window.walletInterval = walletInterval;
      }

      if (isSubadmin) {
        const fetchPermissions = () => {
          getSubadminPermissions()
            .then(permissions => {
              setSubadminPermissions(permissions);
              localStorage.setItem('subadminPermissions', JSON.stringify(permissions));
              localStorage.setItem('permissionsTimestamp', Date.now().toString());
            })
            .catch(error => console.error('Failed to fetch subadmin permissions:', error));
        };

        // Check cache
        const cachedPermissions = localStorage.getItem('subadminPermissions');
        const cachedTimestamp = localStorage.getItem('permissionsTimestamp');
        const now = Date.now();
        const thirtyMinutes = 30 * 60 * 1000;

        if (cachedPermissions && cachedTimestamp && (now - parseInt(cachedTimestamp)) < thirtyMinutes) {
          setSubadminPermissions(JSON.parse(cachedPermissions));
        } else {
          fetchPermissions();
        }

        // Refresh every 30 minutes
        const interval = setInterval(() => {
          fetchPermissions();
        }, thirtyMinutes);

        // Store interval for cleanup
        window.subadminInterval = interval;
      } else if (isAgent) {
        const fetchAgentPermissions = () => {
          getAgentPermissions(user.id)
            .then(permissions => {
              setAgentPermissions(permissions);
              localStorage.setItem('agentPermissions', JSON.stringify(permissions));
              localStorage.setItem('agentPermissionsTimestamp', Date.now().toString());
            })
            .catch(error => console.error('Failed to fetch agent permissions:', error));
        };

        // Check cache for agent permissions
        const cachedAgentPermissions = localStorage.getItem('agentPermissions');
        const cachedAgentTimestamp = localStorage.getItem('agentPermissionsTimestamp');
        const now = Date.now();
        const thirtyMinutes = 30 * 60 * 1000;

        if (cachedAgentPermissions && cachedAgentTimestamp && (now - parseInt(cachedAgentTimestamp)) < thirtyMinutes) {
          setAgentPermissions(JSON.parse(cachedAgentPermissions));
        } else {
          fetchAgentPermissions();
        }

        // Refresh every 30 minutes
        const interval = setInterval(() => {
          fetchAgentPermissions();
        }, thirtyMinutes);

        // Store interval for cleanup
        window.agentInterval = interval;
      }
    }, 500); // Debounce delay

    return () => {
      clearTimeout(timeout);
      if (window.subadminInterval) clearInterval(window.subadminInterval);
      if (window.agentInterval) clearInterval(window.agentInterval);
      if (window.walletInterval) clearInterval(window.walletInterval);
      if (window.chatInterval) clearInterval(window.chatInterval);
    };
  }, [user]);

  const fetchRooms = useCallback(async () => {
    if (!user) return;
    try {
      const rooms = await getChatRooms();
      setChatRooms(rooms);
      setChatRoomCount(rooms.length);
    } catch (error) {
      console.error("Failed to fetch chat room count", error);
    }
  }, [user]);

  // Effect to fetch initial chat room count
  useEffect(() => {
    if (user) {
      fetchRooms();
    }
  }, [user?.id, fetchRooms]);

  // If no user (logged out), render minimal or empty navbar
  if (!user) {
    return (
      <nav className="fixed top-0 left-0 right-0 bg-white shadow-md py-4 px-8 flex justify-between items-center z-50">
        <div className="flex items-center gap-3">
          <img src={logo} alt="Logo" className="w-12 h-12" />
          <span className="ml-1 font-bold text-[20px] text-purple-700">JAIN BANDHU ASSOCIATE</span>
        </div>
      </nav>
    );
  }

  // If logged in, render full navbars with active state and click handlers
  // NOTE: backend sometimes stores issubadmin as boolean or string; be defensive.
  const isSubadmin = user && (user.issubadmin === true || user.issubadmin === 'subadmin' || user.issubadmin === 'true' || user.issubadmin === 1);
  // agent verification: isagent can be 'verified' or 'unverified'
  const isAgentVerified = user && (user.isagent === 'verified' || user.isagent === true || user.isagent === 'true');
  // CA role check: isca true/1/'true'
  const isCA = user && user.isca;
  // Superadmin role check
  const isSuperadmin = user && user.issuperadmin;

  const myRole = isSuperadmin ? 'Admin' : isCA ? 'CA' : isSubadmin ? 'Subadmin' : 'Agent';

  return (
    <div>
      {/* Top Navbar */}
      <nav className="fixed top-0 left-64 inline-block border-b right-0 bg-white py-4 pl-4 pr-8 flex justify-between items-center z-50 shadow-sm">
        <div className='text-2xl font-semibold'>
          {myRole} Dashboard
        </div>
        <div className="flex items-center gap-4">
          <span className="text-gray-700 font-medium hidden md:block border-r pr-4 border-gray-200">Welcome, <span className="font-bold text-purple-700">{user.name || user.username}</span></span>

          {isAgentVerified && (
            <div onClick={() => navigate('/wallet')} className={`text-white font-bold hover:bg-gray-800 transition-all duration-200 cursor-pointer shadow-md hover:shadow-lg flex items-center gap-2 px-4 py-2 rounded-xl group ${walletBalance < 1000 ? 'bg-red-600 animate-pulse' : 'bg-gray-700'}`}>
              <CiWallet className='h-6 w-6 group-hover:scale-110 transition-transform' />
              <span>₹ {parseFloat(walletBalance || 0).toFixed(2)}</span>
            </div>
          )}

          {isAgentVerified && (
            <div className='relative'>
              <div
                className='hover:bg-green-50 rounded-full cursor-pointer p-2 relative transition-colors group'
                onClick={async () => {
                  if (!showChatDropdown) {
                    setIsLoadingChat(true);
                    await fetchRooms();
                    setIsLoadingChat(false);
                  }
                  setShowChatDropdown(!showChatDropdown);
                  setShowProfileDropdown(false);
                }}
              >
                <IoMdChatboxes className='text-green-600 h-8 w-8 group-hover:text-green-500 transition-colors' />
                {chatRoomCount > 0 && (
                  <span className="absolute top-1 right-1 bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center border-2 border-white shadow-sm">
                    {chatRoomCount}
                  </span>
                )}
              </div>

              {showChatDropdown && (
                <div className='absolute right-0 mt-3 w-85 bg-white border border-gray-100 rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col animate-in fade-in slide-in-from-top-2 duration-200' style={{ maxHeight: '450px', height: '450px' }}>
                  {!selectedRoom ? (
                    <>
                      <div className="bg-[#7A306D] text-white px-5 py-4 text-sm font-bold flex justify-between items-center shrink-0 shadow-md">
                        <div className="flex items-center gap-2">
                          <IoMdChatboxes className="w-5 h-5" />
                          <span>Discovery Chat Rooms</span>
                        </div>
                        <span className="text-xs bg-white/20 text-white px-3 py-1 rounded-full backdrop-blur-sm">{chatRooms.length}</span>
                      </div>
                      <div className='flex-1 overflow-y-auto custom-scrollbar bg-gray-50/50'>
                        {isLoadingChat ? (
                          <div className='flex flex-col items-center justify-center h-full gap-2'>
                            <div className="w-8 h-8 border-3 border-purple-200 border-t-purple-600 rounded-full animate-spin"></div>
                            <p className="text-xs text-gray-400 font-medium">Fetching rooms...</p>
                          </div>
                        ) : chatRooms.length > 0 ? (
                          <ul className='divide-y divide-gray-100 p-2'>
                            {chatRooms.map((room) => (
                              <li
                                key={room.id}
                                className='m-1 px-4 py-3 bg-white hover:bg-purple-50 rounded-xl cursor-pointer transition-all flex items-center gap-3 border border-transparent hover:border-purple-100 shadow-sm'
                                onClick={async () => {
                                  setSelectedRoom(room);
                                  setIsLoadingMessages(true);
                                  try {
                                    const msgs = await getChatMessages(room.id);
                                    setMessages(msgs);
                                  } catch (error) {
                                    console.error("Failed to fetch messages", error);
                                  } finally {
                                    setIsLoadingMessages(false);
                                  }
                                }}
                              >
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-100 to-purple-200 flex items-center justify-center text-[#7A306D] font-black text-xs shrink-0 shadow-inner">
                                  {room.name.substring(0, 2).toUpperCase()}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className='font-bold text-gray-800 text-sm truncate'>{room.name}</p>
                                  <p className='text-[11px] text-gray-500 truncate flex items-center gap-1'>
                                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span> Active session
                                  </p>
                                </div>
                                <i className="fas fa-chevron-right text-gray-300 text-[10px]"></i>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className='flex flex-col items-center justify-center h-full text-gray-400 p-8 text-center'>
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                              <IoMdChatboxes className="w-8 h-8 text-gray-300" />
                            </div>
                            <p className="text-sm font-semibold text-gray-500">No rooms available</p>
                            <p className="text-xs mt-1">You aren't associated with any chat rooms yet.</p>
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="bg-[#7A306D] text-white px-4 py-4 text-sm font-bold flex items-center gap-3 shrink-0 shadow-lg relative z-10">
                        <button
                          onClick={() => setSelectedRoom(null)}
                          className="hover:bg-white/20 p-1.5 rounded-lg transition-colors group"
                        >
                          <IoIosArrowBack className="w-5 h-5 transition-transform group-hover:-translate-x-1" />
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className="truncate text-sm">{selectedRoom.name}</p>
                          <p className="text-[10px] text-purple-200 font-medium">Communication Channel</p>
                        </div>
                      </div>

                      <div
                        ref={chatContainerRef}
                        className='flex-1 overflow-y-auto p-4 bg-[#f8f9fc] flex flex-col space-y-4 custom-scrollbar'
                      >
                        {isLoadingMessages ? (
                          <div className='flex flex-col items-center justify-center h-full gap-2'>
                            <div className="w-6 h-6 border-2 border-purple-200 border-t-purple-600 rounded-full animate-spin"></div>
                          </div>
                        ) : messages.length > 0 ? (
                          messages.map((msg) => {
                            const isMe = msg.sender_id === user.id && (msg.sender_role || '').toLowerCase() === myRole.toLowerCase();
                            const roleStyles = getRoleStyles(msg.sender_role);
                            const bubbleColor = isMe ? '#7A306D' : '#ffffff';

                            return (
                              <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in slide-in-from-${isMe ? 'right' : 'left'}-4 duration-300`}>
                                <div
                                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 shadow-sm text-sm ${isMe ? 'rounded-br-none text-white' : 'rounded-bl-none text-gray-800 border border-gray-100'}`}
                                  style={{ backgroundColor: bubbleColor }}
                                >
                                  {!isMe && (
                                    <div className="flex items-center gap-2 mb-1.5">
                                      <span className="text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-gray-100" style={{ color: roleStyles.text }}>
                                        {msg.sender_role || 'Member'}
                                      </span>
                                    </div>
                                  )}
                                  <p className="leading-relaxed font-medium">{msg.message}</p>
                                  <div className={`flex items-center justify-end gap-1 mt-1.5 ${isMe ? 'text-purple-200' : 'text-gray-400'}`}>
                                    <span className="text-[9px] font-bold">
                                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                    {isMe && <i className="fas fa-check-double text-[8px]"></i>}
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div className="flex flex-col items-center justify-center h-full text-gray-400 space-y-2">
                            <i className="far fa-comments text-3xl opacity-20"></i>
                            <p className="text-xs font-semibold">Start the conversation</p>
                          </div>
                        )}
                      </div>

                      <div className="p-3 bg-white border-t border-gray-100 shrink-0">
                        <div className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-2xl border border-gray-100 focus-within:border-purple-300 focus-within:ring-4 focus-within:ring-purple-500/5 transition-all">
                          <input
                            type="text"
                            value={newMessageInput}
                            onChange={(e) => setNewMessageInput(e.target.value)}
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') {
                                const btn = document.getElementById('send-msg-btn');
                                if (btn) btn.click();
                              }
                            }}
                            placeholder="Type message here..."
                            className="flex-1 bg-transparent px-3 py-1.5 text-sm focus:outline-none font-medium placeholder:text-gray-400"
                          />
                          <button
                            id="send-msg-btn"
                            disabled={!newMessageInput.trim()}
                            onClick={async () => {
                              if (!newMessageInput.trim()) return;
                              const text = newMessageInput;
                              setNewMessageInput("");
                              try {
                                await sendChatMessage(selectedRoom.id, text);
                                await fetchRooms();
                                const msgs = await getChatMessages(selectedRoom.id);
                                setMessages(msgs);
                              } catch (error) {
                                console.error("Failed to send message", error);
                                setNewMessageInput(text);
                              }
                            }}
                            className={`w-10 h-10 flex items-center justify-center rounded-xl text-white transition-all shadow-md active:scale-90 ${newMessageInput.trim() ? 'bg-gradient-to-br from-purple-600 to-purple-800 hover:shadow-purple-500/30' : 'bg-gray-300 cursor-not-allowed shadow-none'
                              }`}
                          >
                            <IoMdSend className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {isAgentVerified && (
            <div className='relative'>
              <div
                className='hover:bg-purple-100 rounded-full cursor-pointer p-1 pr-3 flex items-center gap-2 group transition-all duration-200 border border-transparent hover:border-purple-200'
                onClick={() => {
                  setShowProfileDropdown(!showProfileDropdown);
                  setShowChatDropdown(false);
                  setIsEditingProfile(false);
                }}
              >
                {user.profile_photo ? (
                  <img src={user.profile_photo} alt="Profile" className="w-9 h-9 rounded-full border-2 border-purple-200 group-hover:border-purple-400 object-cover transition-colors" />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold group-hover:bg-purple-700 transition-colors shadow-sm">
                    {(user.name || user.username || 'A').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="hidden lg:block text-left">
                  <p className="text-sm font-bold text-gray-800 leading-tight truncate max-w-[120px]">{user.name || user.username}</p>
                  <p className="text-[10px] text-purple-600 font-semibold uppercase tracking-wider">Agent</p>
                </div>
              </div>

              {showProfileDropdown && (
                <div className='absolute right-0 mt-3 w-85 bg-white border border-gray-100 rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col animate-in fade-in slide-in-from-top-2 duration-200' style={{ width: '340px' }}>
                  <div className="bg-[#7A306D] text-white px-6 py-6 text-center relative overflow-hidden shrink-0">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
                    <div className="absolute bottom-0 left-0 w-24 h-24 bg-purple-400/10 rounded-full -ml-12 -mb-12 blur-xl"></div>

                    <div className="relative inline-block mb-3 group">
                      {profileForm.profile_photo ? (
                        <img src={profileForm.profile_photo} alt="Profile" className="w-20 h-20 rounded-full border-4 border-white/20 mx-auto object-cover shadow-lg" />
                      ) : (
                        <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center text-3xl font-bold mx-auto border-4 border-white/20 shadow-lg">
                          {(user.name || user.username || 'A').charAt(0).toUpperCase()}
                        </div>
                      )}
                      {isEditingProfile && (
                        <label className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                          {isUploadingPhoto ? (
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                          ) : (
                            <i className="fas fa-camera text-white"></i>
                          )}
                          <input type="file" className="hidden" accept="image/*" onChange={handlePhotoChange} disabled={isUploadingPhoto} />
                        </label>
                      )}
                      <div className="absolute bottom-1 right-1 bg-green-500 w-4 h-4 rounded-full border-2 border-purple-800"></div>
                    </div>
                    <h3 className="font-bold text-lg truncate px-2">{user.name || user.username}</h3>
                    <p className="text-purple-200 text-xs truncate px-2 opacity-90">{user.mail_id || user.email}</p>
                  </div>

                  <div className="flex-1 overflow-y-auto custom-scrollbar" style={{ maxHeight: '400px' }}>
                    <div className="p-5 space-y-4">
                      {!isEditingProfile ? (
                        <>
                          <div className="grid grid-cols-1 gap-3">
                            <ProfileInfoCard icon="user-tag" label="Name" value={user.name} />
                            <ProfileInfoCard icon="user-friends" label="Father's Name" value={user.father_name} />
                            <ProfileInfoCard icon="phone-alt" label="Mobile Number" value={user.mobile_no} />
                            <ProfileInfoCard icon="phone-square-alt" label="Alt. Mobile" value={user.alternate_mobile_no} />
                            <ProfileInfoCard icon="envelope" label="Email ID" value={user.mail_id || user.email} />
                            <ProfileInfoCard icon="map-marker-alt" label="Address" value={user.address} isAddress />
                          </div>

                          <button
                            onClick={() => {
                              setProfileForm({
                                name: user.name || '',
                                email: user.mail_id || user.email || '',
                                mobile_no: user.mobile_no || '',
                                profile_photo: user.profile_photo || '',
                                father_name: user.father_name || '',
                                address: user.address || '',
                                alternate_mobile_no: user.alternate_mobile_no || ''
                              });
                              setIsEditingProfile(true);
                            }}
                            className="w-full flex items-center justify-center gap-3 py-3 text-sm font-bold text-purple-700 bg-purple-50 rounded-xl hover:bg-purple-100 transition-all active:scale-95 border border-purple-100"
                          >
                            <i className="fas fa-user-edit"></i> Edit Profile
                          </button>
                        </>
                      ) : (
                        <div className="space-y-4 animate-in slide-in-from-bottom-2 duration-300">
                          <ProfileInput label="Full Name" value={profileForm.name} onChange={(val) => setProfileForm({ ...profileForm, name: val })} placeholder="Enter your full name" />
                          <ProfileInput label="Father's Name" value={profileForm.father_name} onChange={(val) => setProfileForm({ ...profileForm, father_name: val })} placeholder="Enter father's name" />
                          <ProfileInput label="Mobile Number" value={profileForm.mobile_no} onChange={(val) => setProfileForm({ ...profileForm, mobile_no: val })} placeholder="Enter mobile number" />
                          <ProfileInput label="Alt. Mobile" value={profileForm.alternate_mobile_no} onChange={(val) => setProfileForm({ ...profileForm, alternate_mobile_no: val })} placeholder="Enter alternate mobile" />
                          <ProfileInput label="Email Address" value={profileForm.email} onChange={(val) => setProfileForm({ ...profileForm, email: val })} placeholder="Enter email address" type="email" />
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Address</label>
                            <textarea
                              value={profileForm.address}
                              onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                              className="w-full text-sm p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none transition-all font-medium min-h-[80px] resize-none"
                              placeholder="Enter your full address"
                            />
                          </div>

                          <div className="flex gap-3 pt-2">
                            <button
                              onClick={() => setIsEditingProfile(false)}
                              className="flex-1 py-3 text-sm font-bold text-gray-500 hover:text-gray-700 bg-gray-50 rounded-xl transition-colors"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={handleUpdateProfile}
                              disabled={isUpdatingProfile || isUploadingPhoto}
                              className="flex-1 py-3 text-sm font-bold bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-xl hover:shadow-lg hover:shadow-purple-500/30 transition-all active:scale-95 disabled:opacity-50 disabled:scale-100"
                            >
                              {isUpdatingProfile ? (
                                <div className="flex items-center justify-center gap-2">
                                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                  <span>Saving</span>
                                </div>
                              ) : 'Save Changes'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-4 bg-gray-50 border-t border-gray-100 shrink-0">
                    <button
                      onClick={() => {
                        localStorage.clear();
                        logout();
                        navigate('/login');
                      }}
                      className="w-full flex items-center justify-center gap-3 py-3 text-sm font-bold text-red-600 bg-white rounded-xl hover:bg-red-50 hover:text-red-700 transition-all active:scale-95 border border-red-100 group shadow-sm"
                    >
                      <CiLogout className="h-5 w-5 transition-transform group-hover:-translate-x-1" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
          {isCA && (
            <div className='relative'>
              <div
                className='hover:bg-green-100 rounded-full cursor-pointer p-2 relative'
                onClick={async () => {
                  if (!showChatDropdown) {
                    setIsLoadingChat(true);
                    await fetchRooms();
                    setIsLoadingChat(false);
                  }
                  setShowChatDropdown(!showChatDropdown);
                }}
              >
                <IoMdChatboxes className='text-green-600 h-8 w-8 hover:text-green-500' />
                {chatRoomCount > 0 && (
                  <span className="absolute top-1 right-1 bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center border-2 border-white shadow-sm">
                    {chatRoomCount}
                  </span>
                )}
              </div>

              {showChatDropdown && (
                <div className='absolute right-0 mt-2 w-80 bg-white border rounded-lg shadow-xl z-50 overflow-hidden flex flex-col' style={{ maxHeight: '400px', height: '400px' }}>
                  {!selectedRoom ? (
                    // Room List View
                    <>
                      <div className="bg-[#7A306D] text-white px-4 py-3 text-sm font-semibold flex justify-between items-center shrink-0">
                        <span>Chat Rooms</span>
                        <span className="text-xs bg-white text-[#7A306D] px-2 py-0.5 rounded-full">{chatRooms.length}</span>
                      </div>
                      <div className='flex-1 overflow-y-auto'>
                        {isLoadingChat ? (
                          <div className='p-4 text-center text-gray-500 text-sm'>Loading...</div>
                        ) : chatRooms.length > 0 ? (
                          <ul className='divide-y divide-gray-100'>
                            {chatRooms.map((room) => (
                              <li
                                key={room.id}
                                className='px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors flex items-center gap-3'
                                onClick={async () => {
                                  setSelectedRoom(room);
                                  setIsLoadingMessages(true);
                                  try {
                                    const msgs = await getChatMessages(room.id);
                                    setMessages(msgs);
                                  } catch (error) {
                                    console.error("Failed to fetch messages", error);
                                  } finally {
                                    setIsLoadingMessages(false);
                                  }
                                }}
                              >
                                <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-[#7A306D] font-bold text-xs shrink-0">
                                  {room.name.substring(0, 2).toUpperCase()}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className='font-medium text-gray-800 text-sm truncate'>{room.name}</p>
                                  <p className='text-xs text-gray-500 truncate'>Click to view messages</p>
                                </div>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className='flex flex-col items-center justify-center h-full text-gray-500 p-4'>
                            <IoMdChatboxes className="w-12 h-12 text-gray-300 mb-2" />
                            <p className="text-sm">You are not in any chat room</p>
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    // Chat View
                    <>
                      <div className="bg-[#7A306D] text-white px-3 py-3 text-sm font-semibold flex items-center gap-2 shrink-0 shadow-sm">
                        <button
                          onClick={() => setSelectedRoom(null)}
                          className="hover:bg-purple-800 p-1 rounded-full transition-colors"
                        >
                          <IoIosArrowBack className="w-5 h-5" />
                        </button>
                        <span className="truncate flex-1">{selectedRoom.name}</span>
                      </div>

                      <div
                        ref={chatContainerRef}
                        className='flex-1 overflow-y-auto p-3 bg-gray-50 flex flex-col space-y-3'
                      >
                        {isLoadingMessages ? (
                          <div className='flex items-center justify-center h-full'>
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#7A306D]"></div>
                          </div>
                        ) : messages.length > 0 ? (
                          messages.map((msg) => {
                            const isMe = msg.sender_id === user.id && (msg.sender_role || '').toLowerCase() === myRole.toLowerCase();
                            const roleStyles = getRoleStyles(msg.sender_role);
                            const bubbleColor = isMe ? '#7A306D' : roleStyles.bg;

                            return (
                              <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                <div
                                  className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${isMe ? 'rounded-br-none text-white' : 'rounded-bl-none shadow-sm text-gray-800'}`}
                                  style={{ backgroundColor: bubbleColor }}
                                >
                                  {!isMe && (
                                    <p className="text-[10px] font-bold mb-1" style={{ color: roleStyles.text }}>
                                      {msg.sender_role ? msg.sender_role.toUpperCase() : `MEMBER ${msg.sender_id}`}
                                    </p>
                                  )}
                                  <p>{msg.message}</p>
                                  <p className={`text-[10px] mt-1 ${isMe ? 'text-purple-200' : 'text-gray-500'}`}>
                                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </p>
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div className="text-center text-gray-400 text-sm my-auto">No messages yet</div>
                        )}
                      </div>

                      <div className="p-2 bg-white border-t shrink-0">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={newMessageInput}
                            onChange={(e) => setNewMessageInput(e.target.value)}
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') {
                                // Trigger send
                                const btn = document.getElementById('send-msg-btn');
                                if (btn) btn.click();
                              }
                            }}
                            placeholder="Type a message..."
                            className="flex-1 border rounded-full px-4 py-2 text-sm focus:outline-none focus:border-[#7A306D] focus:ring-1 focus:ring-[#7A306D]"
                          />
                          <button
                            id="send-msg-btn"
                            disabled={!newMessageInput.trim()}
                            onClick={async () => {
                              if (!newMessageInput.trim()) return;
                              const text = newMessageInput;
                              setNewMessageInput(""); // clear immediately
                              try {
                                await sendChatMessage(selectedRoom.id, text);
                                // Refresh messages to see new one
                                const msgs = await getChatMessages(selectedRoom.id);
                                setMessages(msgs);
                              } catch (error) {
                                console.error("Failed to send message", error);
                                setNewMessageInput(text); // restore on fail
                              }
                            }}
                            className={`p-2 rounded-full text-white transition-colors ${newMessageInput.trim() ? 'bg-[#7A306D] hover:bg-purple-800' : 'bg-gray-300 cursor-not-allowed'
                              }`}
                          >
                            <IoMdSend className="w-5 h-5 pl-0.5" />
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
          {!isAgentVerified && (
            <button
              onClick={() => {
                localStorage.clear();
                logout();
              }}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-md font-medium transition duration-300 ease-in-out"
            >
              Logout
            </button>
          )}
        </div>
      </nav>

      {/* Vertical Sidebar */}
      {
        isSuperadmin ? (
          // Superadmin left-nav: show superadmin specific links
          <aside className="fixed top-0 left-0 h-screen w-64 bg-[#7A306D] text-white flex flex-col pt-4 space-y-1 z-50 border-r border-purple-800 shadow-xl overflow-y-auto">
            <div className="flex items-center gap-3 px-6 py-4 mb-2">
              <img src={logo} alt="Logo" className="w-10 h-10 bg-white rounded-lg p-1" />
              <span className="font-bold text-sm tracking-tight text-white">JBA ASSOCIATE</span>
            </div>

            <button
              onClick={() => navigate('/superadmin')}
              className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname === '/superadmin' ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
            >
              <i className="fas fa-tachometer-alt w-5"></i>
              <span className="text-sm font-medium">Dashboard</span>
            </button>

            <button
              onClick={() => navigate('/superadmin/agents')}
              className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/superadmin/agents') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
            >
              <i className="fas fa-user-tie w-5"></i>
              <span className="text-sm font-medium">Agents</span>
            </button>

            <button
              onClick={() => navigate('/superadmin/ratecard')}
              className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/superadmin/ratecard') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
            >
              <i className="fas fa-file-invoice-dollar w-5"></i>
              <span className="text-sm font-medium">Rate Card/Penalty</span>
            </button>

            <button
              onClick={() => navigate('/superadmin/wallets')}
              className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/superadmin/wallets') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
            >
              <i className="fas fa-wallet w-5"></i>
              <span className="text-sm font-medium">Wallets</span>
            </button>

            <button
              onClick={() => navigate('/superadmin/subadmins')}
              className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/superadmin/subadmins') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
            >
              <i className="fas fa-users-cog w-5"></i>
              <span className="text-sm font-medium">Subadmins</span>
            </button>

            <button
              onClick={() => navigate('/superadmin/reports')}
              className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/superadmin/reports') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
            >
              <i className="fas fa-chart-bar w-5"></i>
              <span className="text-sm font-medium">Reports</span>
            </button>

            <button
              onClick={() => navigate('/superadmin/cas')}
              className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/superadmin/cas') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
            >
              <i className="fas fa-user-graduate w-5"></i>
              <span className="text-sm font-medium">CAs</span>
            </button>

            <button
              onClick={() => navigate('/superadmin/customers')}
              className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/superadmin/customers') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
            >
              <i className="fas fa-users w-5"></i>
              <span className="text-sm font-medium">Customers</span>
            </button>

            <button
              onClick={() => navigate('/superadmin/payments')}
              className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/superadmin/payments') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
            >
              <i className="fas fa-credit-card w-5"></i>
              <span className="text-sm font-medium">Payments</span>
            </button>

            <button
              onClick={() => navigate('/superadmin/customer-form-fields')}
              className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/superadmin/customer-form-fields') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
            >
              <i className="fas fa-list-alt w-5"></i>
              <span className="text-sm font-medium">Form Fields</span>
            </button>

            <button
              onClick={() => navigate('/superadmin/ITR')}
              className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/superadmin/ITR') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
            >
              <i className="fas fa-file-alt w-5"></i>
              <span className="text-sm font-medium">ITR</span>
            </button>

            <button
              onClick={() => navigate('/superadmin/chat-rooms')}
              className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/superadmin/chat-rooms') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
            >
              <i className="fas fa-comments w-5"></i>
              <span className="text-sm font-medium">Chat Rooms</span>
            </button>
          </aside>
        ) : isCA ? (
          // CA left-nav: only show ITRs Assigned
          <aside className="fixed top-0 left-0 h-screen w-64 bg-[#7A306D] text-white flex flex-col pt-4 space-y-2 z-50 border-r border-purple-800 shadow-xl">
            <div className="flex items-center gap-3 px-6 py-4 mb-4">
              <img src={logo} alt="Logo" className="w-10 h-10 bg-white rounded-lg p-1" />
              <span className="font-bold text-sm tracking-tight text-white">CA PANEL</span>
            </div>
            <button
              onClick={() => navigate('/ca')}
              className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname === '/ca' ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
            >
              <i className="fas fa-file-alt w-5"></i>
              <span className="text-sm font-medium">ITRs Assigned</span>
            </button>
            <button
              onClick={() => navigate('/ca/reports')}
              className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname === '/ca/reports' ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
            >
              <i className="fas fa-chart-bar w-5"></i>
              <span className="text-sm font-medium">Reports</span>
            </button>
          </aside>
        ) : isSubadmin ? (
          // Subadmin left-nav: show subadmin specific links based on permissions
          <aside className="fixed top-0 left-0 h-screen w-64 bg-[#7A306D] text-white flex flex-col pt-4 space-y-1 z-50 border-r border-purple-800 shadow-xl overflow-y-auto">
            <div className="flex items-center gap-3 px-6 py-4 mb-4">
              <img src={logo} alt="Logo" className="w-10 h-10 bg-white rounded-lg p-1" />
              <span className="font-bold text-sm tracking-tight text-white">SUBADMIN PANEL</span>
            </div>

            {subadminPermissions.includes('manage_itr') && (
              <button
                onClick={() => navigate('/subadmin/customers')}
                className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/subadmin/customers') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
              >
                <i className="fas fa-cogs w-5"></i>
                <span className="text-sm font-medium">Manage ITRs</span>
              </button>
            )}

            {subadminPermissions.includes('manage_customers') && (
              <button
                onClick={() => navigate('/subadmin/customers')}
                className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/subadmin/customers') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
              >
                <i className="fas fa-users w-5"></i>
                <span className="text-sm font-medium">Customers</span>
              </button>
            )}

            {subadminPermissions.includes('manage_agents') && (
              <button
                onClick={() => navigate('/subadmin/agents')}
                className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/subadmin/agents') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
              >
                <i className="fas fa-user-tie w-5"></i>
                <span className="text-sm font-medium">Agents</span>
              </button>
            )}

            {subadminPermissions.includes('manage_chat_room') && (
              <button
                onClick={() => navigate('/subadmin/settings')}
                className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/subadmin/settings') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
              >
                <i className="fas fa-sliders-h w-5"></i>
                <span className="text-sm font-medium">Manage Chat Room</span>
              </button>
            )}

            {subadminPermissions.includes('view_reports') && (
              <button
                onClick={() => navigate('/subadmin/reports')}
                className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/subadmin/reports') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
              >
                <i className="fas fa-chart-bar w-5"></i>
                <span className="text-sm font-medium">Reports</span>
              </button>
            )}

            {subadminPermissions.includes('manage_payments') && (
              <button
                onClick={() => navigate('/subadmin/payments')}
                className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/subadmin/payments') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
              >
                <i className="fas fa-credit-card w-5"></i>
                <span className="text-sm font-medium">Payments</span>
              </button>
            )}

            {subadminPermissions.includes('manage_everification_otpcheck') && (
              <button
                onClick={() => navigate('/subadmin/everification-otpcheck')}
                className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname.includes('/subadmin/everification-otpcheck') ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
              >
                <i className="fas fa-check-double w-5"></i>
                <span className="text-sm font-medium">OTP Check</span>
              </button>
            )}
          </aside>
        ) : (
          // Agent left-nav: show full nav only if agent is verified
          <aside className="fixed top-0 left-0 h-screen w-64 bg-[#7A306D] text-white flex flex-col pt-4 space-y-1 z-50 border-r border-purple-800 shadow-xl overflow-y-auto">
            {!isAgentVerified ? (
              <div className="text-center text-purple-200 p-6">
                <i className="fas fa-user-clock text-4xl mb-4 opacity-50"></i>
                <p className="font-bold text-lg">Account Pending</p>
                <p className="text-xs opacity-70">Your agent account is not verified yet.</p>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 px-6 py-4 mb-4">
                  <img src={logo} alt="Logo" className="w-10 h-10 bg-white rounded-lg p-1" />
                  <span className="font-bold text-sm tracking-tight text-white">AGENT PANEL</span>
                </div>

                <button
                  onClick={() => navigate('/itr-application')}
                  className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname === '/itr-application' ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
                >
                  <i className="fas fa-file-invoice w-5"></i>
                  <span className="font-medium">Customer's</span>
                </button>

                <button
                  onClick={() => navigate('/customer-form')}
                  className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname === '/customer-form' ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
                >
                  <i className="fas fa-user-plus w-5"></i>
                  <span className="font-medium">Add New Customer</span>
                </button>

                <button
                  onClick={() => navigate('/itr-history')}
                  className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname === '/itr-history' ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
                >
                  <i className="fas fa-history w-5"></i>
                  <span className="font-medium">ITR History</span>
                </button>

                <button
                  onClick={() => navigate('/wallet')}
                  className={`text-left px-4 py-2 mx-3 rounded-md transition-all duration-200 flex items-center gap-3 ${location.pathname === '/wallet' ? 'bg-purple-900 shadow-md' : 'hover:bg-purple-600 hover:pl-5'}`}
                >
                  <i className="fas fa-wallet w-5"></i>
                  <span className="font-medium">Wallet Transactions</span>
                </button>
              </>
            )}
          </aside>
        )
      }
    </div>
  );
};

export default Navbar;
