import React, { useContext, useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { getSubadminPermissions } from '../api/subadmin';
import { getAgentPermissions } from '../api/agent';
import logo from '../Assets/jba-logo.png';
import { CiWallet } from "react-icons/ci";
import { getWalletBalance, getWalletTransactions } from '../api/wallet';
import WalletCard from './wallet/WalletCard';
import { IoMdChatboxes } from "react-icons/io";
import { getChatRooms, getChatMessages, sendChatMessage } from '../api/chat';
import { IoIosArrowBack, IoMdSend } from "react-icons/io";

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

const Navbar = () => {
  const { logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user'));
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

  // Effect to fetch chat room count and poll every 15 minutes
  useEffect(() => {
    if (!user) return;

    const fetchRooms = async () => {
      try {
        const rooms = await getChatRooms();
        setChatRooms(rooms); // Sync the dropdown list too if needed
        setChatRoomCount(rooms.length);
      } catch (error) {
        console.error("Failed to fetch chat room count", error);
      }
    };

    fetchRooms();
    const interval = setInterval(fetchRooms, 15 * 60 * 1000); // 15 minutes polling
    window.chatInterval = interval;

    return () => clearInterval(interval);
  }, [user]);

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

  const myRole = isSuperadmin ? 'Superadmin' : isCA ? 'CA' : isSubadmin ? 'Subadmin' : 'Agent';

  return (
    <div>
      {/* Top Navbar */}
      <nav className="fixed top-0 left-0 border-b right-0 bg-white py-4 px-8 flex justify-between items-center z-50">
        <div className="flex items-center gap-3">
          <img src={logo} alt="Logo" className="w-10 h-10" />
          <span className="ml-0 font-semibold text-[14px] text-[#7A306D]">JAIN BANDHU ASSOCIATE</span>
        </div>
        <div className="flex items-center gap-6">
          <span className="text-gray-700 font-medium">Welcome, {user.name || user.username}</span>
          {isAgentVerified && <span onClick={() => navigate('/wallet')} className={`text-white font-medium hover:bg-gray-500 cursor-pointer shadow-xl hover:shadow-sm flex items-center px-3 py-1 rounded-xl ${walletBalance < 1000 ? 'bg-red-500' : 'bg-gray-700'
            }`}><CiWallet className='h-[25px] w-[25px]' /> <span className="font-bold">₹ {parseFloat(walletBalance || 0).toFixed(2)}</span></span>}
          {isAgentVerified && (
            <div className='relative'>
              <div
                className='hover:bg-green-100 rounded-full cursor-pointer p-2 relative'
                onClick={async () => {
                  if (!showChatDropdown) {
                    setIsLoadingChat(true);
                    try {
                      const rooms = await getChatRooms();
                      setChatRooms(rooms);
                      setChatRoomCount(rooms.length);
                    } catch (error) {
                      console.error("Failed to fetch chat rooms", error);
                    } finally {
                      setIsLoadingChat(false);
                    }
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

                      <div className='flex-1 overflow-y-auto p-3 bg-gray-50 flex flex-col space-y-3'>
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
          {isCA && (
            <div className='relative'>
              <div
                className='hover:bg-green-100 rounded-full cursor-pointer p-2 relative'
                onClick={async () => {
                  if (!showChatDropdown) {
                    setIsLoadingChat(true);
                    try {
                      const rooms = await getChatRooms();
                      setChatRooms(rooms);
                      setChatRoomCount(rooms.length);
                    } catch (error) {
                      console.error("Failed to fetch chat rooms", error);
                    } finally {
                      setIsLoadingChat(false);
                    }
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

                      <div className='flex-1 overflow-y-auto p-3 bg-gray-50 flex flex-col space-y-3'>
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
          <button
            onClick={logout}
            className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-md font-medium transition duration-300 ease-in-out"
          >
            Logout
          </button>
        </div>
      </nav>

      {/* Vertical Sidebar */}
      {isSuperadmin ? (
        // Superadmin left-nav: show superadmin specific links
        <aside className="fixed top-16 left-0 h-[calc(100vh-4rem)] w-64 bg-white text-black flex flex-col pt-6 space-y-1 z-40 border-r">

          <button
            onClick={() => navigate('/superadmin')}
            className={`text-left px-4 py-3 mx-2 rounded-md transition bg-[#7A306D] hover:bg-purple-900 ring-2 ring-purple-900 hover:ring-[#7A306D] hover:scale-105 text-white`}
          >
            <i className="fas fa-tachometer-alt mr-3"></i>
            Dashboard
          </button>
          <p className='border'></p>
          <button
            onClick={() => navigate('/superadmin/agents')}
            className={`text-left px-4 py-3 mx-2 rounded-md transition bg-[#7A306D] hover:bg-purple-900 ring-2 ring-purple-900 hover:ring-[#7A306D] hover:scale-105 text-white`}
          >
            <i className="fas fa-user-tie mr-3"></i>
            Agents
          </button>
          <p className='border'></p>
          <button
            onClick={() => navigate('/superadmin/ratecard')}
            className={`text-left px-4 py-3 mx-2 rounded-md transition bg-[#7A306D] hover:bg-purple-900 ring-2 ring-purple-900 hover:ring-[#7A306D] hover:scale-105 text-white`}
          >
            <i className="fas fa-user-tie mr-3"></i>
            Rate Card/Panelty
          </button>
          <p className='border'></p>
          <button
            onClick={() => navigate('/superadmin/wallets')}
            className={`text-left px-4 py-3 mx-2 rounded-md transition bg-[#7A306D] hover:bg-purple-900 ring-2 ring-purple-900 hover:ring-[#7A306D] hover:scale-105 text-white`}
          >
            <i className="fas fa-user-tie mr-3"></i>
            Wallets
          </button>
          <p className='border'></p>
          <button
            onClick={() => navigate('/superadmin/subadmins')}
            className={`text-left px-4 py-3 mx-2 rounded-md transition bg-[#7A306D] hover:bg-purple-900 ring-2 ring-purple-900 hover:ring-[#7A306D] hover:scale-105 text-white`}
          >
            <i className="fas fa-users-cog mr-3"></i>
            Subadmins
          </button>
          <p className='border'></p>
          <button
            onClick={() => navigate('/superadmin/reports')}
            className={`text-left px-4 py-3 mx-2 rounded-md transition bg-[#7A306D] hover:bg-purple-900 ring-2 ring-purple-900 hover:ring-[#7A306D] hover:scale-105 text-white`}
          >
            <i className="fas fa-chart-bar mr-3"></i>
            Reports
          </button>
          <p className='border'></p>
          <button
            onClick={() => navigate('/superadmin/cas')}
            className={`text-left px-4 py-3 mx-2 rounded-md transition bg-[#7A306D] hover:bg-purple-900 ring-2 ring-purple-900 hover:ring-[#7A306D] hover:scale-105 text-white`}
          >
            <i className="fas fa-user-graduate mr-3"></i>
            CAs
          </button>
          <p className='border'></p>
          <button
            onClick={() => navigate('/superadmin/customers')}
            className={`text-left px-4 py-3 mx-2 rounded-md transition bg-[#7A306D] hover:bg-purple-900 ring-2 ring-purple-900 hover:ring-[#7A306D] hover:scale-105 text-white`}
          >
            <i className="fas fa-users mr-3"></i>
            Customers
          </button>
          <p className='border'></p>
          {/* <button
            onClick={() => navigate('/superadmin/payments')}
            className={`text-left px-4 py-3 mx-2 rounded-md transition bg-[#7A306D] hover:bg-purple-900 ring-2 ring-purple-900 hover:ring-[#7A306D] hover:scale-105 text-white`}
          >
            <i className="fas fa-credit-card mr-3"></i>
            Payments
          </button> */}

          <p className='border'></p>
          <button
            onClick={() => navigate('/superadmin/customer-form-fields')}
            className={`text-left px-4 py-3 mx-2 rounded-md transition bg-[#7A306D] hover:bg-purple-900 ring-2 ring-purple-900 hover:ring-[#7A306D] hover:scale-105 text-white`}
          >
            <i className="fas fa-list-alt mr-3"></i>
            Customer Form Fields
          </button>
          <p className='border'></p>
          <button
            onClick={() => navigate('/superadmin/ITR')}
            className={`text-left px-4 py-3 mx-2 rounded-md transition bg-[#7A306D] hover:bg-purple-900 ring-2 ring-purple-900 hover:ring-[#7A306D] hover:scale-105 text-white`}
          >
            <i className="fas fa-list-alt mr-3"></i>
            ITR
          </button>
          <p className='border'></p>
          <button
            onClick={() => navigate('/superadmin/chat-rooms')}
            className={`text-left px-4 py-3 mx-2 rounded-md transition bg-[#7A306D] hover:bg-purple-900 ring-2 ring-purple-900 hover:ring-[#7A306D] hover:scale-105 text-white`}
          >
            <i className="fas fa-list-alt mr-3"></i>
            Chat Rooms
          </button>
          <p className='border'></p>
        </aside>
      ) : isCA ? (
        // CA left-nav: only show ITRs Assigned
        <aside className="fixed top-16 left-0 h-[calc(100vh-4rem)] w-64 bg-white text-black flex flex-col py-6 space-y-4 z-40">
          <h3 className="text-gray-700 font-semibold px-6 text-lg">CA Panel</h3>
          <button
            onClick={() => navigate('/ca')}
            className={`text-left px-4 mx-2 py-2 rounded-md bg-[#7A306D] text-white transition ${activeNav === 'ca' ? 'bg-purple-900 text-white' : 'hover:bg-[#7A306D] hover:text-white'
              }`}
          >
            <i className="fas fa-file-alt mr-3"></i>
            ITRs Assigned
          </button>
          <p className='border w-full border-gray-300'></p>
        </aside>
      ) : isSubadmin ? (
        // Subadmin left-nav: show subadmin specific links based on permissions
        <aside className="fixed top-16 left-0 h-[calc(100vh-4rem)] w-64 bg-white text-black flex flex-col pt-6 space-y-4 z-40">
          {/* {subadminPermissions.includes('manage_itr') && (
            <button
              onClick={() => window.location.href='/subadmin'}
              className={`text-left px-4 mx-2 py-3 rounded-md transition ${
                activeNav2 === 'subdashboard' ? 'hover:bg-[#7A306D] hover:text-white' : 'hover:bg-[#7A306D] hover:text-white'
              }`}
            >
              <i className="fas fa-cogs mr-3"></i>
              Dashboard
            </button>
          )} */}
          {/* <p className='border'/> */}
          {subadminPermissions.includes('manage_itr') && (
            <button
              onClick={() => window.location.href = "/subadmin/customers"}
              className={`text-left px-4 mx-2 py-3 rounded-md transition bg-[#7A306D] hover:bg-purple-900 hover:scale-105 text-white`}
            >
              <i className="fas fa-cogs mr-3"></i>
              Manage ITRs
            </button>
          )}
          {subadminPermissions.includes('manage_itr') && <p className='border' />}
          {subadminPermissions.includes('manage_customers') && (
            <button
              onClick={() => window.location.href = ('/subadmin/customers')}
              className={`text-left px-4 py-3 rounded-md transition bg-[#7A306D] hover:bg-purple-900 hover:scale-105 text-white`}
            >
              <i className="fas fa-users mr-3"></i>
              Customers
            </button>
          )}
          {subadminPermissions.includes('manage_customers') && <p className='border' />}
          {subadminPermissions.includes('manage_agents') && (
            <button
              onClick={() => window.location.href = ('/subadmin/agents')}
              className={`text-left px-4 mx-2 py-3 rounded-md transition bg-[#7A306D] hover:bg-purple-900 hover:scale-105 text-white`}
            >
              <i className="fas fa-user-tie mr-3"></i>
              Agents
            </button>
          )}
          {subadminPermissions.includes('manage_agents') && <p className='border' />}
          {subadminPermissions.includes('manage_chat_room') && (
            <button
              onClick={() => window.location.href = ('/subadmin/settings')}
              className={`text-left px-4 mx-2 py-3 rounded-md transition bg-[#7A306D] hover:bg-purple-900 hover:scale-105 text-white`}
            >
              <i className="fas fa-sliders-h mr-3"></i>
              Manage Chat Room
            </button>
          )}
          {subadminPermissions.includes('manage_chat_room') && <p className='border' />}
          {subadminPermissions.includes('view_reports') && (
            <button
              onClick={() => window.location.href = ('/subadmin/reports')}
              className={`text-left px-4 mx-2 py-3 rounded-md transition bg-[#7A306D] hover:bg-purple-900 hover:scale-105 text-white`}
            >
              <i className="fas fa-chart-bar mr-3"></i>
              Reports
            </button>
          )}
          {subadminPermissions.includes('view_reports') && <p className='border' />}
          {subadminPermissions.includes('manage_payments') && (
            <button
              onClick={() => window.location.href = ('/subadmin/payments')}
              className={`text-left px-4 py-3 rounded-md transition bg-[#7A306D] hover:bg-purple-900 hover:scale-105 text-white`}
            >
              <i className="fas fa-chart-bar mr-3"></i>
              Payments
            </button>
          )}
          {subadminPermissions.includes('manage_everification_otpcheck') && (
            <button
              onClick={() => window.location.href = ('/subadmin/everification-otpcheck')}
              className={`text-left px-4 mx-2 py-3 rounded-md transition bg-[#7A306D] hover:bg-purple-900 hover:scale-105 text-white`}
            >
              <i className="fas fa-chart-bar mr-3"></i>
              Manage Everification OTP Check
            </button>
          )}
        </aside>
      ) : (
        // Agent left-nav: show full nav only if agent is verified
        <aside className="fixed top-16 left-0 h-[calc(100vh-4rem)] w-64 bg-white text-black flex flex-col py-6 space-y-2 z-40">
          {!isAgentVerified ? (
            <div className="text-center text-gray-600 p-4">
              <p className="font-semibold">Account Pending</p>
              <p className="text-sm">Your agent account is not verified yet.</p>
            </div>
          ) : (
            <>
              {/* <button
                onClick={() => window.location.href = '/'}
                className={`flex items-center gap-3 px-4 py-3 rounded-md transition ${
                  activeNav === 'dashboard' ? 'bg-purple-900 text-white' : 'hover:bg-[#7A306D] hover:text-white'
                }`}
              >
                <i className="fas fa-tachometer-alt"></i>
                Dashboard
              </button> */}
              <button
                onClick={() => window.location.href = '/itr-application'}
                className={`flex items-center gap-3 px-4 py-3 mx-2 rounded-md transition ${activeNav === 'itr' ? 'bg-[#7A306D] text-white' : 'hover:bg-[#7A306D] hover:text-white'
                  }`}
              >
                <i className="fas fa-file-alt"></i>
                Customer
              </button>
              <p className='border' />
              <button
                onClick={() => navigate('/customer-form')}
                className={`flex items-center gap-3 px-4 mx-2 py-3 rounded-md transition ${activeNav === 'customer-form' ? 'bg-[#7A306D] text-white' : 'hover:bg-[#7A306D] hover:text-white'
                  }`}
              >
                <i className="fas fa-user-edit"></i>
                Add new ITR/Customer
              </button>
              <p className='border' />
              <button
                onClick={() => window.location.href = '/itr-history'}
                className={`flex items-center gap-3 px-4 py-3 mx-2 rounded-md transition ${activeNav === 'itr-history' ? 'bg-[#7A306D] text-white' : 'hover:bg-[#7A306D] hover:text-white'
                  }`}
              >
                <i className="fas fa-history"></i>
                ITR History
              </button>
              <p className='border' />
              <button
                onClick={() => window.location.href = '/wallet'}
                className={`flex items-center gap-3 px-4 py-3 mx-2 rounded-md transition ${activeNav === 'wallet' ? 'bg-[#7A306D] text-white' : 'hover:bg-[#7A306D] hover:text-white'
                  }`}
              >
                <i className="fas fa-wallet"></i>
                Wallet
              </button>
            </>
          )}
        </aside>
      )}

      <div className="h-16"></div>
    </div>
  );
};

export default Navbar;
