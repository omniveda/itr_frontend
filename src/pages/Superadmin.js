import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { getAgents, getSubadmins, getCAs, getCustomers, getPayments, getDashboardStats, toggleAgentVerification, adjustAgentWallet, createSubadmin, updateSubadmin, deleteSubadmin, getSubadminPermissions, updateSubadminPermissions, createCA, updateCA, deleteCA, toggleCAStatus, updateAgent } from '../api/superadmin';
import { getSentMessages, getRecipients, sendMessage } from '../api/messages';

const Superadmin = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [activeSection, setActiveSection] = useState('dashboard');
  const [agents, setAgents] = useState([]);
  const [subadmins, setSubadmins] = useState([]);
  const [cas, setCas] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dashboardStats, setDashboardStats] = useState({ agents: 0, subadmins: 0, cas: 0, customers: 0, totalRevenue: 0 });
  const [walletAmount, setWalletAmount] = useState({});
  const [showSubadminModal, setShowSubadminModal] = useState(false);
  const [editingSubadmin, setEditingSubadmin] = useState(null);
  const [subadminForm, setSubadminForm] = useState({ username: '', password: '' });
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [selectedSubadmin, setSelectedSubadmin] = useState(null);
  const [permissionsForm, setPermissionsForm] = useState([]);
  const [showCAModal, setShowCAModal] = useState(false);
  const [editingCA, setEditingCA] = useState(null);
  const [caForm, setCaForm] = useState({ name: '', username: '', email: '', password: '' });
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [sentMessages, setSentMessages] = useState([]);
  const [recipients, setRecipients] = useState({ subadmins: [], agents: [], cas: [] });
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageForm, setMessageForm] = useState({ recipientType: '', recipientId: '', message: '' });
  const [editingAgent, setEditingAgent] = useState(null);
  const [agentForm, setAgentForm] = useState({ name: '', mobile_no: '', mail_id: '', father_name: '', address: '', alternate_mobile_no: '', isagent: '', profile_photo: '', wbalance: '' });
  const [showAgentModal, setShowAgentModal] = useState(false);
  const [showAgentViewModal, setShowAgentViewModal] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState(null);

  useEffect(() => {
    const path = location.pathname;
    if (path === '/superadmin') setActiveSection('dashboard');
    else if (path === '/superadmin/agents') setActiveSection('agents');
    else if (path === '/superadmin/subadmins') setActiveSection('subadmins');
    else if (path === '/superadmin/cas') setActiveSection('cas');
    else if (path === '/superadmin/customers') setActiveSection('customers');
    else if (path === '/superadmin/payments') setActiveSection('payments');
    else if (path === '/superadmin/reports') setActiveSection('reports');
    else if (path === '/superadmin/messages') setActiveSection('messages');
  }, [location.pathname]);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return; // Only fetch if user is authenticated

      setLoading(true);
      try {
        const [agentsData, subadminsData, casData, customersData, paymentsData, statsData] = await Promise.all([
          getAgents(),
          getSubadmins(),
          getCAs(),
          getCustomers(),
          getPayments(),
          getDashboardStats()
        ]);
        setAgents(agentsData);
        setSubadmins(subadminsData);
        setCas(casData);
        setCustomers(customersData);
        setPayments(paymentsData);
        setDashboardStats(statsData);
      } catch (error) {
        console.error('Error fetching data:', error);
        // If we get a 401 error, the axios interceptor will handle logout
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]); // Add user as dependency

  useEffect(() => {
    const fetchMessagesData = async () => {
      if (!user) return; // Only fetch if user is authenticated

      try {
        const [sentMsgs, recips] = await Promise.all([
          getSentMessages(),
          getRecipients()
        ]);
        setSentMessages(sentMsgs);
        setRecipients(recips);
      } catch (error) {
        console.error('Error fetching messages data:', error);
      }
    };

    fetchMessagesData();
  }, [user]); // Add user as dependency

  const handleSectionChange = (section) => {
    setActiveSection(section);
    navigate(`/superadmin${section === 'dashboard' ? '' : `/${section}`}`);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleToggleVerification = async (agentId) => {
    try {
      await toggleAgentVerification(agentId);
      // Refresh agents list
      const agentsData = await getAgents();
      setAgents(agentsData);
    } catch (error) {
      console.error('Error toggling verification:', error);
      alert('Failed to toggle verification status');
    }
  };

  const handleWalletAdjustment = async (agentId) => {
    const amount = walletAmount[agentId];
    if (!amount || isNaN(amount)) {
      alert('Please enter a valid amount');
      return;
    }
    try {
      await adjustAgentWallet(agentId, parseFloat(amount));
      // Refresh agents list
      const agentsData = await getAgents();
      setAgents(agentsData);
      // Clear the input
      setWalletAmount({ ...walletAmount, [agentId]: '' });
    } catch (error) {
      console.error('Error adjusting wallet:', error);
      alert('Failed to adjust wallet balance');
    }
  };

  const handleEditAgent = (agent) => {
    setEditingAgent(agent);
    setAgentForm({
      name: agent.name,
      father_name: agent.father_name,
      mobile_no: agent.mobile_no,
      mail_id: agent.mail_id,
      address: agent.address,
      alternate_mobile_no: agent.alternate_mobile_no,
      isagent: agent.isagent,
      profile_photo: agent.profile_photo,
      wbalance: agent.wbalance
    });
    setShowAgentModal(true);
  };

  const handleUpdateAgent = async () => {
    if (!agentForm.name || !agentForm.mobile_no || !agentForm.mail_id) {
      alert('Please fill in required fields: name, mobile number, and email');
      return;
    }
    try {
      await updateAgent(editingAgent.id, agentForm);
      // Refresh agents list
      const agentsData = await getAgents();
      setAgents(agentsData);
      setShowAgentModal(false);
      setEditingAgent(null);
      setAgentForm({ name: '', mobile_no: '', mail_id: '', father_name: '', address: '', alternate_mobile_no: '', isagent: '', profile_photo: '', wbalance: '' });
      alert('Agent updated successfully');
    } catch (error) {
      console.error('Error updating agent:', error);
      alert('Failed to update agent');
    }
  };

  const handleViewAgent = (agent) => {
    setSelectedAgent(agent);
    setShowAgentViewModal(true);
  };

  const handleCreateSubadmin = async () => {
    if (!subadminForm.username || !subadminForm.password) {
      alert('Please fill in all fields');
      return;
    }
    try {
      await createSubadmin(subadminForm.username, subadminForm.password);
      // Refresh subadmins list
      const subadminsData = await getSubadmins();
      setSubadmins(subadminsData);
      setShowSubadminModal(false);
      setSubadminForm({ username: '', password: '' });
      alert('Subadmin created successfully');
    } catch (error) {
      console.error('Error creating subadmin:', error);
      alert('Failed to create subadmin');
    }
  };

  const handleEditSubadmin = (subadmin) => {
    setEditingSubadmin(subadmin);
    setSubadminForm({ username: subadmin.username, password: '' });
    setShowSubadminModal(true);
  };

  const handleUpdateSubadmin = async () => {
    if (!subadminForm.username) {
      alert('Username is required');
      return;
    }
    try {
      await updateSubadmin(editingSubadmin.id, subadminForm.username, subadminForm.password || undefined);
      // Refresh subadmins list
      const subadminsData = await getSubadmins();
      setSubadmins(subadminsData);
      setShowSubadminModal(false);
      setEditingSubadmin(null);
      setSubadminForm({ username: '', password: '' });
      alert('Subadmin updated successfully');
    } catch (error) {
      console.error('Error updating subadmin:', error);
      alert('Failed to update subadmin');
    }
  };

  const handleDeleteSubadmin = async (subadminId) => {
    if (!window.confirm('Are you sure you want to delete this subadmin?')) {
      return;
    }
    try {
      await deleteSubadmin(subadminId);
      // Refresh subadmins list
      const subadminsData = await getSubadmins();
      setSubadmins(subadminsData);
      alert('Subadmin deleted successfully');
    } catch (error) {
      console.error('Error deleting subadmin:', error);
      alert('Failed to delete subadmin');
    }
  };

  const handleManagePermissions = async (subadmin) => {
    setSelectedSubadmin(subadmin);
    try {
      const permissions = await getSubadminPermissions(subadmin.id);
      setPermissionsForm(permissions);
    } catch (error) {
      console.error('Error fetching permissions:', error);
      setPermissionsForm([]);
    }
    setShowPermissionsModal(true);
  };

  const handleUpdatePermissions = async () => {
    if (!selectedSubadmin) return;
    try {
      await updateSubadminPermissions(selectedSubadmin.id, permissionsForm);
      // Refresh subadmins list
      const subadminsData = await getSubadmins();
      setSubadmins(subadminsData);
      setShowPermissionsModal(false);
      setSelectedSubadmin(null);
      setPermissionsForm([]);
      alert('Permissions updated successfully');
    } catch (error) {
      console.error('Error updating permissions:', error);
      alert('Failed to update permissions');
    }
  };

  const openCreateModal = () => {
    setEditingSubadmin(null);
    setSubadminForm({ username: '', password: '' });
    setShowSubadminModal(true);
  };

  const handleCreateCA = async () => {
    if (!caForm.name || !caForm.username || !caForm.email || !caForm.password) {
      alert('Please fill in all fields');
      return;
    }
    try {
      await createCA(caForm.name, caForm.username, caForm.email, caForm.password);
      // Refresh CAs list
      const casData = await getCAs();
      setCas(casData);
      setShowCAModal(false);
      setCaForm({ name: '', username: '', email: '', password: '' });
      alert('CA created successfully');
    } catch (error) {
      console.error('Error creating CA:', error);
      alert('Failed to create CA');
    }
  };

  const handleEditCA = (ca) => {
    setEditingCA(ca);
    setCaForm({ name: ca.name, username: ca.username, email: ca.email, password: '' });
    setShowCAModal(true);
  };

  const handleUpdateCA = async () => {
    if (!caForm.name || !caForm.username || !caForm.email) {
      alert('Please fill in all required fields');
      return;
    }
    try {
      await updateCA(editingCA.id, caForm.name, caForm.username, caForm.email, caForm.password || undefined);
      // Refresh CAs list
      const casData = await getCAs();
      setCas(casData);
      setShowCAModal(false);
      setEditingCA(null);
      setCaForm({ name: '', username: '', email: '', password: '' });
      alert('CA updated successfully');
    } catch (error) {
      console.error('Error updating CA:', error);
      alert('Failed to update CA');
    }
  };

  const handleDeleteCA = async (caId) => {
    if (!window.confirm('Are you sure you want to delete this CA?')) {
      return;
    }
    try {
      await deleteCA(caId);
      // Refresh CAs list
      const casData = await getCAs();
      setCas(casData);
      alert('CA deleted successfully');
    } catch (error) {
      console.error('Error deleting CA:', error);
      alert('Failed to delete CA');
    }
  };

  const handleToggleCAStatus = async (caId) => {
    try {
      await toggleCAStatus(caId);
      // Refresh CAs list
      const casData = await getCAs();
      setCas(casData);
    } catch (error) {
      console.error('Error toggling CA status:', error);
      alert('Failed to toggle CA status');
    }
  };

  const openCreateCAModal = () => {
    setEditingCA(null);
    setCaForm({ name: '', username: '', email: '', password: '' });
    setShowCAModal(true);
  };

  const renderDashboard = () => (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Dashboard Cards */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center">
                    <span className="text-white text-sm font-medium">A</span>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Total Agents</dt>
                    <dd className="text-lg font-medium text-gray-900">{agents.length}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                    <span className="text-white text-sm font-medium">S</span>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Total Subadmins</dt>
                    <dd className="text-lg font-medium text-gray-900">{subadmins.length}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-purple-500 rounded-md flex items-center justify-center">
                    <span className="text-white text-sm font-medium">C</span>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Total CAs</dt>
                    <dd className="text-lg font-medium text-gray-900">{cas.length}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Management Sections */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Manage Users</h3>
              <div className="space-y-3">
                <button
                  onClick={() => handleSectionChange('agents')}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  View All Agents
                </button>
                <button
                  onClick={() => handleSectionChange('subadmins')}
                  className="w-full bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  View All Subadmins
                </button>
                <button
                  onClick={() => handleSectionChange('cas')}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  View All CAs
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">System Settings</h3>
              <div className="space-y-3">
                <button
                  onClick={() => handleSectionChange('customers')}
                  className="w-full bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  View Customers
                </button>
                <button
                  onClick={() => handleSectionChange('payments')}
                  className="w-full bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  View Payments
                </button>
                <button
                  onClick={() => handleSectionChange('messages')}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  View Messages
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderAgents = () => (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">All Agents</h3>
            {loading ? (
              <p>Loading agents...</p>
            ) : agents.length === 0 ? (
              <p>No agents found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mobile</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Wallet Balance</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {agents.map((agent) => (
                      <tr key={agent.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{agent.name}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.mobile_no}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.mail_id}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() => handleToggleVerification(agent.id)}
                            className={`px-2 py-1 text-xs leading-5 font-semibold rounded-full ${
                              agent.isagent === 'verified' ? 'bg-green-100 text-green-800 hover:bg-green-200' : 'bg-red-100 text-red-800 hover:bg-red-200'
                            }`}
                          >
                            {agent.isagent}
                          </button>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div className="flex items-center space-x-2">
                            <span>₹{agent.wbalance}</span>
                            <input
                              type="number"
                              placeholder="Amount"
                              value={walletAmount[agent.id] || ''}
                              onChange={(e) => setWalletAmount({ ...walletAmount, [agent.id]: e.target.value })}
                              className="w-20 px-2 py-1 text-xs border border-gray-300 rounded"
                            />
                            <button
                              onClick={() => handleWalletAdjustment(agent.id)}
                              className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700"
                            >
                              Adjust
                            </button>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => handleViewAgent(agent)}
                            className="text-blue-600 hover:text-blue-900 mr-4"
                          >
                            View
                          </button>
                          <button
                            onClick={() => handleEditAgent(agent)}
                            className="text-indigo-600 hover:text-indigo-900"
                          >
                            Edit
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
    </div>
  );

  const renderSubadmins = () => (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900">All Subadmins</h3>
              <button
                onClick={openCreateModal}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Create Subadmin
              </button>
            </div>
            {loading ? (
              <p>Loading subadmins...</p>
            ) : subadmins.length === 0 ? (
              <p>No subadmins found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Username</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Permissions</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {subadmins.map((subadmin) => (
                      <tr key={subadmin.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{subadmin.username}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                            Active
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {subadmin.permissions && subadmin.permissions.length > 0 ? subadmin.permissions.join(', ') : 'No permissions'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => handleEditSubadmin(subadmin)}
                            className="text-indigo-600 hover:text-indigo-900 mr-4"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleManagePermissions(subadmin)}
                            className="text-blue-600 hover:text-blue-900 mr-4"
                          >
                            Permissions
                          </button>
                          <button
                            onClick={() => handleDeleteSubadmin(subadmin.id)}
                            className="text-red-600 hover:text-red-900"
                          >
                            Delete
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
    </div>
  );

  const renderCas = () => (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900">All CAs</h3>
              <button
                onClick={openCreateCAModal}
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Create CA
              </button>
            </div>
            {loading ? (
              <p>Loading CAs...</p>
            ) : cas.length === 0 ? (
              <p>No CAs found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Username</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {cas.map((ca) => (
                      <tr key={ca.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{ca.name}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{ca.username}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{ca.email}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                            {ca.isca ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => handleEditCA(ca)}
                            className="text-indigo-600 hover:text-indigo-900 mr-4"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleToggleCAStatus(ca.id)}
                            className="text-yellow-600 hover:text-yellow-900 mr-4"
                          >
                            Toggle Status
                          </button>
                          <button
                            onClick={() => handleDeleteCA(ca.id)}
                            className="text-red-600 hover:text-red-900"
                          >
                            Delete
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
    </div>
  );

  const handleViewCustomer = (customer) => {
    setSelectedCustomer(customer);
    setShowCustomerModal(true);
  };

  const handleViewPayment = (payment) => {
    setSelectedPayment(payment);
    setShowPaymentModal(true);
  };

  const renderCustomers = () => (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">All Customers</h3>
            {loading ? (
              <p>Loading customers...</p>
            ) : customers.length === 0 ? (
              <p>No customers found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mobile</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {customers.map((customer) => (
                      <tr key={customer.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{customer.name}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.mobile_no}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.mail_id}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                            Active
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => handleViewCustomer(customer)}
                            className="text-indigo-600 hover:text-indigo-900"
                          >
                            View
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
    </div>
  );

  const renderPayments = () => (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">All Payments</h3>
            {loading ? (
              <p>Loading payments...</p>
            ) : payments.length === 0 ? (
              <p>No payments found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {payments.map((payment) => (
                      <tr key={payment.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{payment.id}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">₹{payment.amount}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            payment.paid ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {payment.paid ? 'Paid' : 'Pending'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(payment.created_at).toLocaleDateString()}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => handleViewPayment(payment)}
                            className="text-indigo-600 hover:text-indigo-900"
                          >
                            View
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
    </div>
  );

  const renderReports = () => (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        {/* Analytics Section */}
        <div className="bg-white shadow rounded-lg mb-6">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Analytics</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-blue-900">Total Agents</h4>
                <p className="text-2xl font-bold text-blue-600">{agents.length}</p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-green-900">Total Subadmins</h4>
                <p className="text-2xl font-bold text-green-600">{subadmins.length}</p>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-purple-900">Total CAs</h4>
                <p className="text-2xl font-bold text-purple-600">{cas.length}</p>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-yellow-900">Total Customers</h4>
                <p className="text-2xl font-bold text-yellow-600">{customers.length}</p>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-red-900">Total Payments</h4>
                <p className="text-2xl font-bold text-red-600">{payments.length}</p>
              </div>
              <div className="bg-indigo-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-indigo-900">Total Revenue</h4>
                <p className="text-2xl font-bold text-indigo-600">₹{dashboardStats.totalRevenue}</p>
              </div>
              <div className="bg-teal-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-teal-900">Active Users</h4>
                <p className="text-2xl font-bold text-teal-600">{agents.length + subadmins.length + cas.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Reports Section */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Reports</h3>
            <div className="space-y-6">
              {/* Agents Report */}
              <div>
                <h4 className="text-md font-medium text-gray-900 mb-2">Agents Overview</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mobile</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Wallet Balance</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {agents.slice(0, 5).map((agent) => (
                        <tr key={agent.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{agent.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.mobile_no}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                              agent.isagent === 'verified' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {agent.isagent}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">₹{agent.wbalance}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Subadmins Report */}
              <div>
                <h4 className="text-md font-medium text-gray-900 mb-2">Subadmins Overview</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Username</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Permissions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {subadmins.slice(0, 5).map((subadmin) => (
                        <tr key={subadmin.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{subadmin.username}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                              Active
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {subadmin.permissions && subadmin.permissions.length > 0 ? subadmin.permissions.join(', ') : 'No permissions'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* CAs Report */}
              <div>
                <h4 className="text-md font-medium text-gray-900 mb-2">CAs Overview</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Username</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {cas.slice(0, 5).map((ca) => (
                        <tr key={ca.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{ca.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{ca.username}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{ca.email}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                              {ca.isca ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Customers Report */}
              <div>
                <h4 className="text-md font-medium text-gray-900 mb-2">Recent Customers</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mobile</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Filing Type</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {customers.slice(0, 5).map((customer) => (
                        <tr key={customer.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{customer.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.mobile_no}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.mail_id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.filling_type}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Payments Report */}
              <div>
                <h4 className="text-md font-medium text-gray-900 mb-2">Recent Payments</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {payments.slice(0, 5).map((payment) => (
                        <tr key={payment.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{payment.id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">₹{payment.amount}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                              payment.paid ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {payment.paid ? 'Paid' : 'Pending'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(payment.created_at).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderMessages = () => (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900">Messages</h3>
              <button
                onClick={() => setShowMessageModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Send New Message
              </button>
            </div>
            {loading ? (
              <p>Loading messages...</p>
            ) : sentMessages.length === 0 ? (
              <p>No messages sent yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Recipient</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Message</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {sentMessages.map((message) => (
                      <tr key={message.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {message.recipient_subadmin?.username || message.recipient_agent?.name || message.recipient_ca?.name || 'Unknown'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 capitalize">
                          {message.recipient_type}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                          {message.message}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(message.created_at).toLocaleDateString()}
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
    </div>
  );

  const handleSendMessage = async () => {
    if (!messageForm.recipientType || !messageForm.recipientId || !messageForm.message) {
      alert('Please fill in all fields');
      return;
    }
    try {
      await sendMessage(messageForm.recipientId, messageForm.recipientType, messageForm.message);
      // Refresh sent messages
      const sentMsgs = await getSentMessages();
      setSentMessages(sentMsgs);
      setShowMessageModal(false);
      setMessageForm({ recipientType: '', recipientId: '', message: '' });
      alert('Message sent successfully');
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    }
  };

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return renderDashboard();
      case 'agents':
        return renderAgents();
      case 'subadmins':
        return renderSubadmins();
      case 'cas':
        return renderCas();
      case 'customers':
        return renderCustomers();
      case 'payments':
        return renderPayments();
      case 'reports':
        return renderReports();
      case 'messages':
        return renderMessages();
      default:
        return renderDashboard();
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 ml-64 mt-16">
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">
                {activeSection.charAt(0).toUpperCase() + activeSection.slice(1)}
              </h1>
            </div>
          </div>
        </div>
      </div>
      {renderContent()}

      {/* Subadmin Modal */}
      {showSubadminModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {editingSubadmin ? 'Edit Subadmin' : 'Create Subadmin'}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Username</label>
                  <input
                    type="text"
                    value={subadminForm.username}
                    onChange={(e) => setSubadminForm({ ...subadminForm, username: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter username"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Password</label>
                  <input
                    type="password"
                    value={subadminForm.password}
                    onChange={(e) => setSubadminForm({ ...subadminForm, password: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter password"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowSubadminModal(false);
                    setEditingSubadmin(null);
                    setSubadminForm({ username: '', password: '' });
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={editingSubadmin ? handleUpdateSubadmin : handleCreateSubadmin}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  {editingSubadmin ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Permissions Modal */}
      {showPermissionsModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Manage Permissions for {selectedSubadmin?.username}
              </h3>
              <div className="space-y-4">
                {['manage_agents', 'manage_subadmins', 'view_reports', 'manage_customers', 'manage_payments'].map((permission) => (
                  <div key={permission} className="flex items-center">
                    <input
                      type="checkbox"
                      id={permission}
                      checked={permissionsForm.includes(permission)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setPermissionsForm([...permissionsForm, permission]);
                        } else {
                          setPermissionsForm(permissionsForm.filter(p => p !== permission));
                        }
                      }}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor={permission} className="ml-2 block text-sm text-gray-900 capitalize">
                      {permission.replace('_', ' ')}
                    </label>
                  </div>
                ))}
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowPermissionsModal(false);
                    setSelectedSubadmin(null);
                    setPermissionsForm([]);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdatePermissions}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  Update Permissions
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CA Modal */}
      {showCAModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {editingCA ? 'Edit CA' : 'Create CA'}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Name</label>
                  <input
                    type="text"
                    value={caForm.name}
                    onChange={(e) => setCaForm({ ...caForm, name: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Username</label>
                  <input
                    type="text"
                    value={caForm.username}
                    onChange={(e) => setCaForm({ ...caForm, username: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter username"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  <input
                    type="email"
                    value={caForm.email}
                    onChange={(e) => setCaForm({ ...caForm, email: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter email"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Password</label>
                  <input
                    type="password"
                    value={caForm.password}
                    onChange={(e) => setCaForm({ ...caForm, password: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter password"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowCAModal(false);
                    setEditingCA(null);
                    setCaForm({ name: '', username: '', email: '', password: '' });
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={editingCA ? handleUpdateCA : handleCreateCA}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  {editingCA ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Customer Modal */}
      {showCustomerModal && selectedCustomer && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white max-h-screen overflow-y-auto">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Customer Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">ID</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Name</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.name}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Father's Name</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.father_name}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Date of Birth</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.dob}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">PAN Number</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.pan_number}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Aadhaar Number</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.adhar_number}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Account Number</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.account_number}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Bank Name</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.bank_name}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">IFSC Code</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.ifsc_code}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">TDS Amount</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.tds_amount}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">ITR Password</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.itr_password}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Assessment Year (3yr)</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.asst_year_3yr}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Income Type</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.income_type}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Mobile</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.mobile_no}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.mail_id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Filing Type</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.filling_type}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Last AY Income</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.last_ay_income}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Profile Photo</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.profile_photo}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">User ID</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.user_id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Password</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.password}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Attachment 1</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.attachments_1}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Attachment 2</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.attachments_2}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Attachment 3</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.attachments_3}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Attachment 4</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.attachments_4}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Attachment 5</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.attachments_5}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">File Charge</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.file_charge}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Apply Date</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.apply_date}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Updated Date</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.updated_date}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Income Slab</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.income_slab}</p>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">Comment Box</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.comment_box}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Customer Type</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.customer_type}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Agent ID</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedCustomer.agent_id}</p>
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowCustomerModal(false);
                    setSelectedCustomer(null);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && selectedPayment && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Payment Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">ID</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedPayment.id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Amount</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">₹{selectedPayment.amount}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      selectedPayment.paid ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {selectedPayment.paid ? 'Paid' : 'Pending'}
                    </span>
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Date</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{new Date(selectedPayment.created_at).toLocaleString()}</p>
                </div>
                {selectedPayment.customer_id && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Customer ID</label>
                    <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedPayment.customer_id}</p>
                  </div>
                )}
                {selectedPayment.agent_id && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Agent ID</label>
                    <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedPayment.agent_id}</p>
                  </div>
                )}
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowPaymentModal(false);
                    setSelectedPayment(null);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Message Modal */}
      {showMessageModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Send New Message</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Recipient Type</label>
                  <select
                    value={messageForm.recipientType}
                    onChange={(e) => setMessageForm({ ...messageForm, recipientType: e.target.value, recipientId: '' })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="">Select Type</option>
                    <option value="subadmin">Subadmin</option>
                    <option value="agent">Agent</option>
                    <option value="ca">CA</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Recipient</label>
                  <select
                    value={messageForm.recipientId}
                    onChange={(e) => setMessageForm({ ...messageForm, recipientId: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    disabled={!messageForm.recipientType}
                  >
                    <option value="">Select Recipient</option>
                    {messageForm.recipientType === 'subadmin' && recipients.subadmins?.map((subadmin) => (
                      <option key={subadmin.id} value={subadmin.id}>{subadmin.username}</option>
                    ))}
                    {messageForm.recipientType === 'agent' && recipients.agents?.map((agent) => (
                      <option key={agent.id} value={agent.id}>{agent.name}</option>
                    ))}
                    {messageForm.recipientType === 'ca' && recipients.cas?.map((ca) => (
                      <option key={ca.id} value={ca.id}>{ca.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Message</label>
                  <textarea
                    value={messageForm.message}
                    onChange={(e) => setMessageForm({ ...messageForm, message: e.target.value })}
                    rows={4}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter your message"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowMessageModal(false);
                    setMessageForm({ recipientType: '', recipientId: '', message: '' });
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSendMessage}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Send Message
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Agent Modal */}
      {showAgentModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Edit Agent
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Name</label>
                  <input
                    type="text"
                    value={agentForm.name}
                    onChange={(e) => setAgentForm({ ...agentForm, name: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Father's Name</label>
                  <input
                    type="text"
                    value={agentForm.father_name}
                    onChange={(e) => setAgentForm({ ...agentForm, father_name: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter father's name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Mobile</label>
                  <input
                    type="text"
                    value={agentForm.mobile_no}
                    onChange={(e) => setAgentForm({ ...agentForm, mobile_no: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter mobile"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Alternate Mobile</label>
                  <input
                    type="text"
                    value={agentForm.alternate_mobile_no}
                    onChange={(e) => setAgentForm({ ...agentForm, alternate_mobile_no: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter alternate mobile"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  <input
                    type="email"
                    value={agentForm.mail_id}
                    onChange={(e) => setAgentForm({ ...agentForm, mail_id: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter email"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Address</label>
                  <input
                    type="text"
                    value={agentForm.address}
                    onChange={(e) => setAgentForm({ ...agentForm, address: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter address"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Profile Photo</label>
                  {agentForm.profile_photo && (
                    <div className="mt-2 mb-2">
                      <img
                        src={agentForm.profile_photo}
                        alt="Profile"
                        className="w-24 h-24 object-cover rounded border"
                        onError={() => setAgentForm({ ...agentForm, profile_photo: '' })}
                      />
                    </div>
                  )}
                  <input
                    type="text"
                    value={agentForm.profile_photo}
                    onChange={(e) => setAgentForm({ ...agentForm, profile_photo: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter profile photo URL"
                  />
                  {agentForm.profile_photo && (
                    <button
                      type="button"
                      onClick={() => setAgentForm({ ...agentForm, profile_photo: '' })}
                      className="mt-2 px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Wallet Balance</label>
                  <input
                    type="number"
                    value={agentForm.wbalance}
                    onChange={(e) => setAgentForm({ ...agentForm, wbalance: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter wallet balance"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowAgentModal(false);
                    setEditingAgent(null);
                    setAgentForm({ name: '', mobile_no: '', mail_id: '' });
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateAgent}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Agent View Modal */}
      {showAgentViewModal && selectedAgent && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Agent Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">ID</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedAgent.id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Name</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedAgent.name}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Mobile</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedAgent.mobile_no}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedAgent.mail_id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      selectedAgent.isagent === 'verified' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {selectedAgent.isagent}
                    </span>
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Wallet Balance</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">₹{selectedAgent.wbalance}</p>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">Profile Photo</label>
                  {selectedAgent.profile_photo ? (
                    <img
                      src={selectedAgent.profile_photo}
                      alt="Profile"
                      className="w-24 h-24 object-cover rounded border mt-2"
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-500">No profile photo</p>
                  )}
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowAgentViewModal(false);
                    setSelectedAgent(null);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Superadmin;
