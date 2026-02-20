import React, { useState, useEffect, useContext } from 'react';
import { getAgents, toggleAgentVerification, getSubadminAgentPermissions } from '../api/subadmin';
import { AuthContext } from '../context/AuthContext';

export default function SubadminAgents() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [agentFilter, setAgentFilter] = useState('all');
  const [agentPermissions, setAgentPermissions] = useState({ wbalance: 0 });
  const [viewAgentData, setViewAgentData] = useState(false);
  const [agentData, setAgentData] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const getPaginationRange = (current, total) => {
    const delta = 2;
    const range = [];
    const rangeWithDots = [];
    let l;

    range.push(1);
    for (let i = current - delta; i <= current + delta; i++) {
      if (i < total && i > 1) {
        range.push(i);
      }
    }
    if (total > 1) range.push(total);

    for (let i of range) {
      if (l) {
        if (i - l === 2) {
          rangeWithDots.push(l + 1);
        } else if (i - l !== 1) {
          rangeWithDots.push('...');
        }
      }
      rangeWithDots.push(i);
      l = i;
    }
    return rangeWithDots;
  };
  const { isCollapsed } = useContext(AuthContext);

  useEffect(() => {
    (async () => {
      try {
        const perm = await getSubadminAgentPermissions();
        setAgentPermissions(perm || { wbalance: 0 });
      } catch (err) {
        console.error('Failed to fetch agent permissions:', err);
      }
      await fetchAgents();
    })();
  }, []);

  const fetchAgents = async () => {
    try {
      setLoading(true);
      const data = await getAgents();
      setAgents(data);
    } catch (error) {
      console.error('Failed to fetch agents:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleVerify = async (agent) => {
    try {
      await toggleAgentVerification(agent.id);
      setAgents(prev => prev.map(a => a.id === agent.id ? { ...a, isagent: a.isagent === 'verified' ? 'unverified' : 'verified' } : a));
    } catch (error) {
      console.error('Failed to toggle verification:', error);
      alert(error?.response?.data?.message || error.message || 'Failed to verify agent');
    }
  };

  const handleViewAgent = (agent) => {
    // Placeholder: implement view agent details if needed
    console.log('View agent', agent);
  };

  const handleManageAgentPermissions = (agent) => {
    // Placeholder: navigate to permissions UI or open modal
    console.log('Manage permissions for', agent);
  };

  const subadminPermissions = JSON.parse(localStorage.getItem('subadminPermissions') || '[]');
  const canManageAgents = subadminPermissions.includes('manage_agents');

  const verifiedCount = agents.filter(a => a.isagent === 'verified').length;
  const unverifiedCount = agents.filter(a => a.isagent !== 'verified').length;
  const filteredAgents = agents.filter(a => {
    if (agentFilter === 'all') return true;
    if (agentFilter === 'verified') return a.isagent === 'verified';
    if (agentFilter === 'unverified') return a.isagent !== 'verified';
    return true;
  });
  return (
    <div className={`max-w-7xl bg-purple-100 min-h-screen ${isCollapsed ? 'md:ml-20' : 'md:ml-64'} mx-auto pt-20 pb-6 px-2 md:px-6 lg:px-8 transition-all-300`}>
      <div className="py-6 sm:px-0">
        <div className=" shadow rounded-lg">
          <div className="px-4 bg-white rounded-lg py-5 sm:p-6">
            <div className='flex flex-wrap items-center gap-3 mb-4'>
              <h3 className="text-lg leading-6 font-medium text-gray-900 w-full sm:w-auto mb-2 sm:mb-0">All Agents</h3>
              <div
                role="button"
                aria-pressed={agentFilter === 'all'}
                onClick={() => {
                  setAgentFilter('all');
                  setCurrentPage(1);
                }}
                className={`bg-[#AF83A7] flex-grow sm:flex-grow-0 flex items-center px-4 py-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${agentFilter === 'all' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
              >
                <div className="text-white text-sm">Total Agents</div>
                <div className="text-2xl font-bold text-white mb-1">{agents.length}</div>
              </div>
              <div
                role="button"
                aria-pressed={agentFilter === 'verified'}
                onClick={() => {
                  setAgentFilter('verified');
                  setCurrentPage(1);
                }}
                className={`bg-[#AF83A7] flex-grow sm:flex-grow-0 flex items-center px-4 py-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${agentFilter === 'verified' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
              >
                <div className="text-white text-sm">Verified Agents</div>
                <div className="text-2xl font-bold text-white mb-1">{verifiedCount}</div>
              </div>
              <div
                role="button"
                aria-pressed={agentFilter === 'unverified'}
                onClick={() => {
                  setAgentFilter('unverified');
                  setCurrentPage(1);
                }}
                className={`bg-[#AF83A7] flex-grow sm:flex-grow-0 flex items-center px-4 py-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${agentFilter === 'unverified' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
              >
                <div className="text-white text-sm">Unverified Agents</div>
                <div className="text-2xl font-bold text-white mb-1">{unverifiedCount}</div>
              </div>
            </div>
            {loading ? (
              <p>Loading agents...</p>
            ) : agents.length === 0 ? (
              <p>No agents found.</p>
            ) : filteredAgents.length === 0 ? (
              <p>No agents match the selected filter.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mobile</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Wallet Balance</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Permissions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredAgents
                      .slice((currentPage - 1) * 10, currentPage * 10)
                      .map((agent) => (
                        <tr key={agent.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{agent.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.mobile_no}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.mail_id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">₹{agent.wbalance}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.isagent}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button
                              onClick={() => {
                                handleViewAgent(agent)
                                { setViewAgentData(true) }
                                setAgentData(agent)
                              }}
                              className="text-blue-600 hover:text-blue-900 mr-4"
                            >
                              View
                            </button>
                            <button
                              onClick={() => handleToggleVerify(agent)}
                              className={`px-2 py-1 text-xs rounded ${agent.isagent === 'verified' ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-green-600 text-white hover:bg-green-700'}`}
                              disabled={!canManageAgents}
                              title={!canManageAgents ? 'You do not have permission to manage agents' : ''}
                            >
                              {agent.isagent === 'verified' ? 'Unverify' : 'Verify'}
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>

                {/* Pagination Controls */}
                <div className="px-4 py-8 flex items-center justify-between border-t border-gray-100 bg-gray-50/30 mt-6 rounded-b-xl">
                  <div className="flex-1 flex justify-between sm:hidden">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-4 py-2 border border-gray-200 text-xs font-black uppercase tracking-widest rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
                    >
                      Prev
                    </button>
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredAgents.length / 10)))}
                      disabled={currentPage === Math.ceil(filteredAgents.length / 10) || filteredAgents.length === 0}
                      className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-200 text-xs font-black uppercase tracking-widest rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
                    >
                      Next
                    </button>
                  </div>
                  <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">
                        Showing <span className="text-purple-600">{(currentPage - 1) * 10 + 1}</span> - <span className="text-purple-600">{Math.min(currentPage * 10, filteredAgents.length)}</span> of{' '}
                        <span className="text-gray-900">{filteredAgents.length}</span> results
                      </p>
                    </div>
                    <nav className="relative z-0 inline-flex gap-1" aria-label="Pagination">
                      <button
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-500 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                      >
                        <i className="fas fa-chevron-left text-xs"></i>
                      </button>

                      {getPaginationRange(currentPage, Math.ceil(filteredAgents.length / 10)).map((page, index) => (
                        <button
                          key={index}
                          onClick={() => typeof page === 'number' && setCurrentPage(page)}
                          className={`relative inline-flex items-center px-4 py-2 rounded-xl text-xs font-black tracking-widest transition-all duration-300 min-w-[42px] justify-center ${currentPage === page
                            ? 'z-10 bg-purple-600 text-white shadow-lg shadow-purple-200 scale-110'
                            : page === '...'
                              ? 'text-gray-400 cursor-default'
                              : 'bg-white border border-gray-200 text-gray-600 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 shadow-sm active:scale-90'
                            }`}
                        >
                          {page}
                        </button>
                      ))}

                      <button
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredAgents.length / 10)))}
                        disabled={currentPage === Math.ceil(filteredAgents.length / 10) || filteredAgents.length === 0}
                        className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-500 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                      >
                        <i className="fas fa-chevron-right text-xs"></i>
                      </button>
                    </nav>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      {viewAgentData && (
        <div className="fixed inset-0 z-50 px-2 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md transform transition-all duration-300 ease-in-out">
            {/* Header */}
            <div className="bg-gray-100 rounded-t-2xl px-6 py-4 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Agent Details</h2>
              <button
                onClick={() => setViewAgentData(false)}
                className="text-gray-500 hover:text-gray-800 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Body */}
            <div className="p-6">
              {/* Profile Section */}
              <div className="flex items-center gap-5 mb-6">
                <img
                  src={agentData.profile_photo || 'https://via.placeholder.com/150'}
                  alt="Profile"
                  className="w-20 h-20 rounded-full object-cover border-4 border-purple-200"
                />
                <div>
                  <h3 className="text-2xl font-bold text-gray-900">{agentData.name}</h3>
                  <span className={`px-3 py-1 text-xs font-semibold rounded-full ${agentData.isagent === 'verified'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                    }`}>
                    {agentData.isagent}
                  </span>
                </div>
              </div>

              {/* Agent Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
                <div className="flex flex-col">
                  <span className="font-semibold text-gray-500">Father Name</span>
                  <p className="text-gray-800">{agentData.father_name}</p>
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-gray-500">Email</span>
                  <p className="text-gray-800">{agentData.mail_id}</p>
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-gray-500">Mobile</span>
                  <p className="text-gray-800">{agentData.mobile_no}</p>
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-gray-500">Alternate Mobile</span>
                  <p className="text-gray-800">{agentData.alternate_mobile_no}</p>
                </div>
                <div className="flex flex-col sm:col-span-2">
                  <span className="font-semibold text-gray-500">Address</span>
                  <p className="text-gray-800">{agentData.address}</p>
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-gray-500">Wallet Balance</span>
                  <p className="text-lg font-bold text-purple-600">₹ {agentData.wbalance}</p>
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-gray-500">File Charge</span>
                  <p className="text-lg font-bold text-purple-600">₹ {agentData.file_charge}</p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-gray-50 rounded-b-2xl px-6 py-4 flex justify-end">
              <button
                onClick={() => setViewAgentData(false)}
                className="px-5 py-2 bg-purple-600 text-white font-semibold rounded-lg shadow-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-75 transition-transform transform hover:scale-105"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
