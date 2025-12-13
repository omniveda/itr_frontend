import React, { useState, useEffect } from 'react';
import { getAgents, toggleAgentVerification, getSubadminAgentPermissions } from '../api/subadmin';

export default function SubadminAgents() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [agentFilter, setAgentFilter] = useState('all');
  const [agentPermissions, setAgentPermissions] = useState({ wbalance: 0 });
  const [viewAgentData,setViewAgentData] = useState(false);
  const [agentData,setAgentData] = useState("");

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
      <div className="max-w-7xl bg-purple-100 min-h-screen ml-64 mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className=" shadow rounded-lg">
            <div className="px-4 bg-white rounded-lg py-5 sm:p-6">
              <div className='flex  items-center gap-3 mb-2'>
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">All Agents</h3>
              <div
                role="button"
                aria-pressed={agentFilter === 'all'}
                onClick={() => setAgentFilter('all')}
                className={`bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${agentFilter === 'all' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
              >
                <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                <div className="text-white text-sm">Total Agents</div>
                <div className="text-3xl font-bold text-white mb-1">{agents.length}</div>
              </div>
                  <div
                    role="button"
                    aria-pressed={agentFilter === 'verified'}
                    onClick={() => setAgentFilter('verified')}
                    className={`bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${agentFilter === 'verified' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
                  >
                    <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                    <div className="text-white text-sm">Verified Agents</div>
                    <div className="text-3xl font-bold text-white mb-1">{verifiedCount}</div>
                  </div>
                  <div
                    role="button"
                    aria-pressed={agentFilter === 'unverified'}
                    onClick={() => setAgentFilter('unverified')}
                    className={`bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${agentFilter === 'unverified' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
                  >
                    <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                    <div className="text-white text-sm">Unverified Agents</div>
                    <div className="text-3xl font-bold text-white mb-1">{unverifiedCount}</div>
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
                      {filteredAgents.map((agent) => (
                        <tr key={agent.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{agent.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.mobile_no}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.mail_id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">₹{agent.wbalance}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.isagent}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button
                              onClick={() => {handleViewAgent(agent)
                                      {setViewAgentData(true)}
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
                </div>
              )}
            </div>
          </div>
        </div>
        {viewAgentData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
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
                    <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                      agentData.isagent === 'verified' 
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
