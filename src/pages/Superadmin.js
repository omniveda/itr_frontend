import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { getAgents, getSubadmins, getCAs, updateITRstatusAndOtp, getCustomers, getPayments, getDashboardStats, toggleAgentVerification, adjustAgentWallet, createSubadmin, updateSubadmin, deleteSubadmin, getSubadminPermissions, updateSubadminPermissions, getSubadminPassword, duplicateSubadmin, toggleSubadminStatus, toggleSubadminRejectPermission, createCA, updateCA, deleteCA, toggleCAStatus, updateAgent, getCustomerFormFields, updateCustomerFormField, getITRs, allotCustomersToSubadmin, removeCustomerAllotment, allotCustomersToCA, removeCustomerAllotmentFromCA, getCAPermissions, updateCAPermissions, getAgentPermissions, updateAgentPermissions, getSubadminAgentPermissions, updateSubadminAgentPermissions, getSubadminCustomerPermissions, updateSubadminCustomerPermissions, getCACustomerPermissions, updateCACustomerPermissions, updatefileCharge, assignCAtoITR, deleteITRDocument, uploadITRDocument, toggleAgentDownloadStatus, toggleCaRejectPermission } from '../api/superadmin';
import { getSentMessages, getRecipients, sendMessage } from '../api/messages';
import { getAllAgentWallets, getAgentWalletTransactions } from '../api/wallet';
import AgentWalletList from '../components/wallet/AgentWalletList';
import RechargeModal from '../components/wallet/RechargeModal';
import Ratecard from '../components/Ratecard';
import SubadminChatSystem from './SubadminChatSystem';
import { CiWallet } from "react-icons/ci";
import { IoIosPerson } from "react-icons/io";

const DocumentDisplay = ({ label, fieldName, url, itrId, onUpdate }) => {
  const getFullUrl = (u) => {
    if (!u) return '';
    if (u.startsWith('http') || u.startsWith('blob:')) return u;
    // If it's a relative path (e.g., starts with backend/uploads or /backend/uploads)
    const baseUrl = 'http://localhost:3000/uploads';
    return `${baseUrl}${u.startsWith('/') ? '' : '/'}${u}`;
  };

  const fullUrl = getFullUrl(url);
  const lowerUrl = (url || '').toLowerCase();
  const isPDF = lowerUrl.endsWith('.pdf');
  const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(lowerUrl);

  const handleDelete = async () => {
    if (window.confirm(`Are you sure you want to delete ${label}?`)) {
      try {
        await deleteITRDocument(itrId, fieldName);
        onUpdate();
        alert(`${label} deleted successfully`);
      } catch (error) {
        console.error('Error deleting document:', error);
        alert(`Failed to delete ${label}`);
      }
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        await uploadITRDocument(itrId, fieldName, file);
        onUpdate();
        alert(`${label} uploaded successfully`);
      } catch (error) {
        console.error('Error uploading document:', error);
        alert(`Failed to upload ${label}`);
      }
    }
  };

  return (
    <div className="border border-gray-300 rounded-lg p-3 bg-white shadow-sm hover:shadow-md transition-shadow">
      <div className="flex justify-between items-center mb-2">
        <label className="block text-sm font-semibold text-gray-800">{label}</label>
        <div className="flex space-x-2">
          {url && (
            <>
              <a
                href={fullUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 hover:text-indigo-800 text-xs font-medium underline"
              >
                View
              </a>
              <button
                onClick={handleDelete}
                className="text-red-500 hover:text-red-700 text-xs font-medium"
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      {url ? (
        <div className="relative w-full h-40 border border-gray-200 rounded overflow-hidden bg-gray-50 flex items-center justify-center">
          {isPDF ? (
            <iframe
              src={fullUrl}
              className="w-full h-full border-none"
              title={`${label} Preview`}
            />
          ) : isImage ? (
            <img
              src={fullUrl}
              alt={label}
              className="max-w-full max-h-full object-contain"
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.parentElement.querySelector('.fallback-preview').style.display = 'flex';
              }}
            />
          ) : (
            <div className="flex flex-col items-center text-gray-400 text-xs text-center p-2">
              <span className="text-2xl mb-1">📄</span>
              No preview available.<br />Click "View" to open.
            </div>
          )}
          <div className="fallback-preview hidden absolute inset-0 flex-col items-center justify-center bg-gray-50 text-gray-400 text-xs text-center p-2">
            <span className="text-2xl mb-1">⚠️</span>
            Preview fail.<br />Click "View" to open.
          </div>
        </div>
      ) : (
        <div className="w-full h-40 border-2 border-dashed border-gray-300 rounded flex flex-col items-center justify-center bg-gray-50 text-gray-500 hover:bg-gray-100 transition-colors">
          <input
            type="file"
            id={`upload-${fieldName}`}
            className="hidden"
            onChange={handleFileChange}
          />
          <label
            htmlFor={`upload-${fieldName}`}
            className="cursor-pointer flex flex-col items-center space-y-1 hover:text-indigo-600 transition-colors w-full h-full justify-center"
          >
            <span className="text-3xl">+</span>
            <span className="text-sm font-medium">Upload {label}</span>
          </label>
        </div>
      )}
    </div>
  );
};

const Superadmin = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [activeSection, setActiveSection] = useState('dashboard');
  const [agents, setAgents] = useState([]);
  const [agentFilter, setAgentFilter] = useState('all');
  const [subadmins, setSubadmins] = useState([]);
  const [cas, setCas] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dashboardStats, setDashboardStats] = useState({ agents: 0, subadmins: 0, cas: 0, customers: 0, totalRevenue: 0, itrpending: 0, itrcompleted: 0 });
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
  const [customerFormFields, setCustomerFormFields] = useState([]);
  const [showCustomerFormFieldsModal, setShowCustomerFormFieldsModal] = useState(false);
  const [selectedCustomerFormField, setSelectedCustomerFormField] = useState(null);
  const [customerFormFieldForm, setCustomerFormFieldForm] = useState({ label: '', type: 'text', required: false });
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showViewPasswordModal, setShowViewPasswordModal] = useState(false);
  const [duplicateForm, setDuplicateForm] = useState({ username: '', password: '' });
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [rechargeModalOpen, setRechargeModalOpen] = useState(false);
  const [selectedWalletAgent, setSelectedWalletAgent] = useState(null);
  const [changePasswordForm, setChangePasswordForm] = useState({ password: '' });
  const [viewPasswordData, setViewPasswordData] = useState({ username: '', password: '' });
  const [itrs, setItrs] = useState([]);
  const [itrFilter, setItrFilter] = useState('all');
  const [showCustomerAllotModal, setShowCustomerAllotModal] = useState(false);
  const [selectedSubadminForAllot, setSelectedSubadminForAllot] = useState(null);
  const [selectedCustomers, setSelectedCustomers] = useState([]);
  const [dropdownSubadminId, setDropdownSubadminId] = useState(null);
  const [dropdownCAId, setDropdownCAId] = useState(null);
  const [showCAPermissionsModal, setShowCAPermissionsModal] = useState(false);
  const [selectedCA, setSelectedCA] = useState(null);
  const [caPermissionsForm, setCaPermissionsForm] = useState([]);
  const [showCACustomerAllotModal, setShowCACustomerAllotModal] = useState(false);
  const [selectedCAForAllot, setSelectedCAForAllot] = useState(null);
  const [selectedCustomersForCA, setSelectedCustomersForCA] = useState([]);
  const [customersForCA, setCustomersForCA] = useState([]);
  const [showAgentPermissionsModal, setShowAgentPermissionsModal] = useState(false);
  const [selectedAgentForPermissions, setSelectedAgentForPermissions] = useState(null);
  const [agentPermissionsForm, setAgentPermissionsForm] = useState([]);
  const [showSubadminAgentPermissionsModal, setShowSubadminAgentPermissionsModal] = useState(false);
  const [subadminAgentPermissionsForm, setSubadminAgentPermissionsForm] = useState({});
  const [showSubadminCustomerPermissionsModal, setShowSubadminCustomerPermissionsModal] = useState(false);
  const [subadminCustomerPermissionsForm, setSubadminCustomerPermissionsForm] = useState({});
  const [showCACustomerPermissionsModal, setShowCACustomerPermissionsModal] = useState(false);
  const [caCustomerPermissionsForm, setCaCustomerPermissionsForm] = useState({});
  const [showITRModal, setShowITRModal] = useState(false);
  const [selectedITR, setSelectedITR] = useState(null);
  const [showITRFlowModal, setShowITRFlowModal] = useState(false);
  const [selectedITRFlow, setSelectedITRFlow] = useState(null);
  const [newFileCharge, setNewFileCharge] = useState('');
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [showOtpCheckModal, setShowOtpCheckModal] = useState(false);
  const [selectedITRForOtp, setSelectedITRForOtp] = useState(null);
  const [otpCheckForm, setOtpCheckForm] = useState({ otpChecked: false, document: null, documentUrl: null });
  const [showFilledDocumentModal, setShowFilledDocumentModal] = useState(false);
  const [selectedFilledDocument, setSelectedFilledDocument] = useState(null);
  const [showCAViewModal, setShowCAViewModal] = useState(false);
  const [selectedCAForView, setSelectedCAForView] = useState(null);
  const [showSubadminViewModal, setShowSubadminViewModal] = useState(false);
  const [selectedSubadminForView, setSelectedSubadminForView] = useState(null);

  const handleUpdateFileCharge = async () => {
    if (!newFileCharge || isNaN(newFileCharge)) {
      alert('Please enter a valid file charge');
      return;
    }
    try {
      await updatefileCharge(selectedAgent.id, parseFloat(newFileCharge));
      // Refresh agents list
      const agentsData = await getAgents();
      setAgents(agentsData);
      setNewFileCharge('');
      alert('File charge updated successfully');
    } catch (error) {
      console.error('Error updating file charge:', error);
      alert('Failed to update file charge');
    }
  };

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
    else if (path === '/superadmin/customer-form-fields') setActiveSection('customer-form-fields');
    else if (path === '/superadmin/wallets') setActiveSection('wallets');
    else if (path === '/superadmin/ITR') setActiveSection('itr');
    else if (path === '/superadmin/chat-rooms') setActiveSection('chat-rooms');
    else if (path === '/superadmin/ratecard') setActiveSection('ratecard');
  }, [location.pathname]);

  // console.log("subadmins", subadmins);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return; // Only fetch if user is authenticated

      setLoading(true);
      try {
        const [agentsData, subadminsData, casData, customersData, paymentsData, statsData, customerFormFieldsData, itrsData] = await Promise.all([
          getAgents(),
          getSubadmins(),
          getCAs(),
          getCustomers(),
          getPayments(),
          getDashboardStats(),
          getCustomerFormFields(),
          getITRs()
        ]);
        setAgents(agentsData);
        setSubadmins(subadminsData);
        setCas(casData);
        setCustomers(customersData);
        setPayments(paymentsData);
        setDashboardStats(statsData);
        // Convert boolean fields from numbers to actual booleans
        const convertedCustomerFormFields = customerFormFieldsData.map(field => ({
          ...field,
          is_required: Boolean(field.is_required),
          is_recommended: Boolean(field.is_recommended)
        }));
        setCustomerFormFields(convertedCustomerFormFields);
        setItrs(itrsData);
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
      window.alert("Status of Agent is updated.");
    } catch (error) {
      console.error('Error toggling verification:', error);
      alert('Failed to toggle verification status');
    }
  };

  const handleToggleDownloadStatus = async (agentId) => {
    try {
      await toggleAgentDownloadStatus(agentId);
      // Refresh agents list
      const agentsData = await getAgents();
      setAgents(agentsData);
      // Update the selected agent in the modal
      const updatedAgent = agentsData.find(a => a.id === agentId);
      if (updatedAgent) {
        setSelectedAgent(updatedAgent);
      }
      window.alert("Download status of Agent is updated.");
    } catch (error) {
      console.error('Error toggling download status:', error);
      alert('Failed to toggle download status');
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
    setShowAgentViewModal(false);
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

  const handleViewCA = (ca) => {
    setSelectedCAForView(ca);
    setShowCAViewModal(true);
  };

  const handleViewSubadmin = (subadmin) => {
    setSelectedSubadminForView(subadmin);
    setShowSubadminViewModal(true);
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

  const handleManageSubadminAgentPermissions = async (subadmin) => {
    setSelectedSubadmin(subadmin);
    try {
      const permissions = await getSubadminAgentPermissions(subadmin.id);
      setSubadminAgentPermissionsForm(permissions);
    } catch (error) {
      console.error('Error fetching subadmin agent permissions:', error);
      setSubadminAgentPermissionsForm({ name: 0, father_name: 0, mobile_no: 0, mail_id: 0, address: 0, profile_photo: 0, alternate_mobile_no: 0, password: 0, wbalance: 0 });
    }
    setShowSubadminAgentPermissionsModal(true);
  };

  const handleUpdateSubadminAgentPermissions = async () => {
    if (!selectedSubadmin) return;
    try {
      await updateSubadminAgentPermissions(selectedSubadmin.id, subadminAgentPermissionsForm);
      setShowSubadminAgentPermissionsModal(false);
      setSelectedSubadmin(null);
      setSubadminAgentPermissionsForm({});
      alert('Subadmin agent permissions updated successfully');
    } catch (error) {
      console.error('Error updating subadmin agent permissions:', error);
      alert('Failed to update subadmin agent permissions');
    }
  };

  const handleManageSubadminCustomerPermissions = async (subadmin) => {
    setSelectedSubadmin(subadmin);
    try {
      const permissions = await getSubadminCustomerPermissions(subadmin.id);
      setSubadminCustomerPermissionsForm(permissions);
    } catch (error) {
      console.error('Error fetching subadmin customer permissions:', error);
      setSubadminCustomerPermissionsForm({ name: 0, father_name: 0, dob: 0, pan_number: 0, adhar_number: 0, account_number: 0, bank_name: 0, ifsc_code: 0, tds_amount: 0, itr_password: 0, asst_year_3yr: 0, income_type: 0, mobile_no: 0, mail_id: 0, filling_type: 0, last_ay_income: 0, profile_photo: 0, user_id: 0, password: 0, attachments_1: 0, attachments_2: 0, attachments_3: 0, attachments_4: 0, attachments_5: 0, file_charge: 0, apply_date: 0, updated_date: 0, income_slab: 0, comment_box: 0, customer_type: 0 });
    }
    setShowSubadminCustomerPermissionsModal(true);
  };

  const handleUpdateSubadminCustomerPermissions = async () => {
    if (!selectedSubadmin) return;
    try {
      await updateSubadminCustomerPermissions(selectedSubadmin.id, subadminCustomerPermissionsForm);
      setShowSubadminCustomerPermissionsModal(false);
      setSelectedSubadmin(null);
      setSubadminCustomerPermissionsForm({});
      alert('Subadmin customer permissions updated successfully');
    } catch (error) {
      console.error('Error updating subadmin customer permissions:', error);
      alert('Failed to update subadmin customer permissions');
    }
  };

  const handleManageCACustomerPermissions = async (ca) => {
    setSelectedCA(ca);
    try {
      const permissions = await getCACustomerPermissions(ca.id);
      setCaCustomerPermissionsForm(permissions);
    } catch (error) {
      console.error('Error fetching CA customer permissions:', error);
      setCaCustomerPermissionsForm({ name: 0, father_name: 0, dob: 0, pan_number: 0, adhar_number: 0, account_number: 0, bank_name: 0, ifsc_code: 0, tds_amount: 0, itr_password: 0, asst_year_3yr: 0, income_type: 0, mobile_no: 0, mail_id: 0, filling_type: 0, last_ay_income: 0, profile_photo: 0, user_id: 0, password: 0, attachments_1: 0, attachments_2: 0, attachments_3: 0, attachments_4: 0, attachments_5: 0, file_charge: 0, apply_date: 0, updated_date: 0, income_slab: 0, comment_box: 0, customer_type: 0 });
    }
    setShowCACustomerPermissionsModal(true);
  };

  const handleUpdateCACustomerPermissions = async () => {
    if (!selectedCA) return;
    try {
      await updateCACustomerPermissions(selectedCA.id, caCustomerPermissionsForm);
      setShowCACustomerPermissionsModal(false);
      setSelectedCA(null);
      setCaCustomerPermissionsForm({});
      alert('CA customer permissions updated successfully');
    } catch (error) {
      console.error('Error updating CA customer permissions:', error);
      alert('Failed to update CA customer permissions');
    }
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

  const handleManageCAPermissions = async (ca) => {
    setSelectedCA(ca);
    try {
      const permissions = await getCAPermissions(ca.id);
      setCaPermissionsForm(permissions);
    } catch (error) {
      console.error('Error fetching CA permissions:', error);
      setCaPermissionsForm([]);
    }
    setShowCAPermissionsModal(true);
  };

  const handleUpdateCAPermissions = async () => {
    if (!selectedCA) return;
    try {
      await updateCAPermissions(selectedCA.id, caPermissionsForm);
      // Refresh CAs list
      const casData = await getCAs();
      setCas(casData);
      setShowCAPermissionsModal(false);
      setSelectedCA(null);
      setCaPermissionsForm([]);
      alert('CA permissions updated successfully');
    } catch (error) {
      console.error('Error updating CA permissions:', error);
      alert('Failed to update CA permissions');
    }
  };

  const handleManageAgentPermissions = async (agent) => {
    setSelectedAgentForPermissions(agent);
    try {
      const permissions = await getAgentPermissions(agent.id);
      setAgentPermissionsForm(permissions);
    } catch (error) {
      console.error('Error fetching agent permissions:', error);
      setAgentPermissionsForm([]);
    }
    setShowAgentPermissionsModal(true);
  };

  const handleUpdateAgentPermissions = async () => {
    if (!selectedAgentForPermissions) return;
    try {
      await updateAgentPermissions(selectedAgentForPermissions.id, agentPermissionsForm);
      // Refresh agents list
      const agentsData = await getAgents();
      setAgents(agentsData);
      setShowAgentPermissionsModal(false);
      setSelectedAgentForPermissions(null);
      setAgentPermissionsForm([]);
      alert('Agent permissions updated successfully');
    } catch (error) {
      console.error('Error updating agent permissions:', error);
      alert('Failed to update agent permissions');
    }
  };

  const handleDuplicateSubadmin = async () => {
    if (!selectedSubadmin || !duplicateForm.username || !duplicateForm.password) {
      alert('Please fill in all fields');
      return;
    }
    try {
      await duplicateSubadmin(selectedSubadmin.id, duplicateForm.username, duplicateForm.password);
      // Refresh subadmins list
      const subadminsData = await getSubadmins();
      setSubadmins(subadminsData);
      setShowDuplicateModal(false);
      setSelectedSubadmin(null);
      setDuplicateForm({ username: '', password: '' });
      alert('Subadmin duplicated successfully');
    } catch (error) {
      console.error('Error duplicating subadmin:', error);
      alert('Failed to duplicate subadmin');
    }
  };

  const handleChangePassword = async () => {
    if (!selectedSubadmin || !changePasswordForm.password) {
      alert('Please enter a new password');
      return;
    }
    try {
      await updateSubadmin(selectedSubadmin.id, selectedSubadmin.username, changePasswordForm.password);
      // Refresh subadmins list
      const subadminsData = await getSubadmins();
      setSubadmins(subadminsData);
      setShowChangePasswordModal(false);
      setSelectedSubadmin(null);
      setChangePasswordForm({ password: '' });
      alert('Password changed successfully');
    } catch (error) {
      console.error('Error changing password:', error);
      alert('Failed to change password');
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
    <div className="max-w-7xl mx-auto py-2 sm:px-6 lg:px-4">
      <div className="px-4 py-6 sm:px-0">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Dashboard Cards */}
          <div onClick={() => setActiveSection('agents')} className="bg-white overflow-hidden hover:bg-gray-50 hover:scale-105 transition-all duration-300 ease-in-out cursor-pointer shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                    <span className="text-white"><IoIosPerson /></span>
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

          <div onClick={() => setActiveSection('subadmins')} className="bg-white overflow-hidden hover:bg-gray-50 hover:scale-105 transition-all duration-300 ease-in-out cursor-pointer shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                    <span className="text-white"><IoIosPerson /></span>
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

          <div onClick={() => setActiveSection('cas')} className="bg-white overflow-hidden hover:bg-gray-50 hover:scale-105 transition-all duration-300 ease-in-out cursor-pointer shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center">
                    <span className="text-white"><IoIosPerson /></span>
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
                  className="w-full bg-blue-600 hover:scale-105 transition-all duration-300 ease-in-out cursor-pointer hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  View All Agents
                </button>
                <button
                  onClick={() => handleSectionChange('wallets')}
                  className="w-full bg-yellow-600 hover:scale-105 transition-all duration-300 ease-in-out cursor-pointer hover:bg-yellow-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  Manage Wallets
                </button>
                <button
                  onClick={() => handleSectionChange('subadmins')}
                  className="w-full bg-green-600 hover:scale-105 transition-all duration-300 ease-in-out cursor-pointer hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  View All Subadmins
                </button>
                <button
                  onClick={() => handleSectionChange('cas')}
                  className="w-full bg-purple-600 hover:scale-105 transition-all duration-300 ease-in-out cursor-pointer hover:bg-purple-700 text-white px-4 py-2 rounded-md text-sm font-medium"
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
                  className="w-full bg-gray-600 hover:scale-105 transition-all duration-300 ease-in-out cursor-pointer hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  View Customers
                </button>
                <button
                  onClick={() => handleSectionChange('payments')}
                  className="w-full bg-yellow-600 hover:scale-105 transition-all duration-300 ease-in-out cursor-pointer hover:bg-yellow-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  View Payments
                </button>
                <button
                  onClick={() => handleSectionChange('messages')}
                  className="w-full bg-indigo-600 hover:scale-105 transition-all duration-300 ease-in-out cursor-pointer hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  View Messages
                </button>
                <button
                  onClick={() => handleSectionChange('itr')}
                  className="w-full bg-teal-600 hover:scale-105 transition-all duration-300 ease-in-out cursor-pointer hover:bg-teal-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  View ITRs
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Reports Data */}
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
          {/* Recent Agents */}
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl transition-shadow duration-300 border border-gray-100">
            <div className="px-6 py-5 bg-gradient-to-r from-purple-50 to-white border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-800">Recent Agents</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Mobile</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-50">
                  {agents.slice(0, 5).map((agent) => (
                    <tr key={agent.id} className="group hover:bg-purple-50 transition-all duration-300 hover:scale-[1.02] cursor-pointer">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-700 group-hover:text-purple-700 transition-colors">
                        {agent.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {agent.mobile_no}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full shadow-sm ${agent.isagent === 'verified'
                          ? 'bg-green-100 text-green-700 border border-green-200'
                          : 'bg-red-100 text-red-700 border border-red-200'
                          }`}>
                          {agent.isagent === 'verified' ? 'Verified' : 'Unverified'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {agents.length === 0 && (
                <div className="text-center py-8 text-gray-400 text-sm">No agents found</div>
              )}
            </div>
          </div>

          {/* Recent Subadmins */}
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl transition-shadow duration-300 border border-gray-100">
            <div className="px-6 py-5 bg-gradient-to-r from-blue-50 to-white border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-800">Recent Subadmins</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Username</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Role</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-50">
                  {subadmins.slice(0, 5).map((subadmin) => (
                    <tr key={subadmin.id} className="group hover:bg-blue-50 transition-all duration-300 hover:scale-[1.02] cursor-pointer">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-700 group-hover:text-blue-700 transition-colors">
                        {subadmin.username}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full shadow-sm ${subadmin.issubadmin
                          ? 'bg-green-100 text-green-700 border border-green-200'
                          : 'bg-gray-100 text-gray-700 border border-gray-200'
                          }`}>
                          {subadmin.issubadmin ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        Subadmin
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {subadmins.length === 0 && (
                <div className="text-center py-8 text-gray-400 text-sm">No subadmins found</div>
              )}
            </div>
          </div>

          {/* Recent CAs */}
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl transition-shadow duration-300 border border-gray-100">
            <div className="px-6 py-5 bg-gradient-to-r from-orange-50 to-white border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-800">Recent CAs</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-50">
                  {cas.slice(0, 5).map((ca) => (
                    <tr key={ca.id} className="group hover:bg-orange-50 transition-all duration-300 hover:scale-[1.02] cursor-pointer">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-700 group-hover:text-orange-700 transition-colors">
                        {ca.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {ca.email}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full shadow-sm ${ca.isca
                          ? 'bg-green-100 text-green-700 border border-green-200'
                          : 'bg-gray-100 text-gray-700 border border-gray-200'
                          }`}>
                          {ca.isca ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {cas.length === 0 && (
                <div className="text-center py-8 text-gray-400 text-sm">No CAs found</div>
              )}
            </div>
          </div>

          {/* Recent ITRs */}
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl transition-shadow duration-300 border border-gray-100">
            <div className="px-6 py-5 bg-gradient-to-r from-teal-50 to-white border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-800">Recent ITRs</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">ID</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Customer Name</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Agent ID</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Created At</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-50">
                  {itrs.slice(0, 5).map((itr) => (
                    <tr key={itr.id} className="group hover:bg-teal-50 transition-all duration-300 hover:scale-[1.02] cursor-pointer">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-700 group-hover:text-teal-700 transition-colors">
                        {itr.id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {itr.customer_name || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full shadow-sm ${itr.status === 'completed'
                          ? 'bg-green-100 text-green-700 border border-green-200'
                          : 'bg-yellow-100 text-yellow-700 border border-yellow-200'
                          }`}>
                          {itr.status || 'Pending'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {itr.agent_id || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(itr.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {itrs.length === 0 && (
                <div className="text-center py-8 text-gray-400 text-sm">No ITRs found</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderAgents = () => {
    const verifiedCount = agents.filter(a => a.isagent === 'verified').length;
    const unverifiedCount = agents.filter(a => a.isagent !== 'verified').length;
    const filteredAgents = agents.filter(a => {
      if (agentFilter === 'all') return true;
      if (agentFilter === 'verified') return a.isagent === 'verified';
      if (agentFilter === 'unverified') return a.isagent !== 'verified';
      return true;
    });
    return (
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className='flex items-center gap-3 mb-2'>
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
                <div className="bg-red-700 flex items-center px-2 gap-2 rounded-sm shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl" onClick={() => { navigate("/superadmin/wallets") }}>
                  <div className="text-4xl mb-1 bg-red-300 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                  <CiWallet className='text-3xl font-bold text-white mb-1 mt-1' />
                  <div className="text-white text-sm">Wallets</div>
                  {/* <div className="text-3xl font-bold text-white mb-1">1</div> */}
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
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Permissions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {filteredAgents.map((agent) => (
                        <tr key={agent.id} className='hover:bg-gray-50 transition-all hover:scale-105 cursor-pointer ease-in-out duration-300'>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{agent.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.mobile_no}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.mail_id}</td>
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
                              onClick={() => handleManageAgentPermissions(agent)}
                              className="text-green-600 hover:text-green-900"
                            >
                              Permissions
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
  };

  const renderSubadminViewModal = () => {
    if (!showSubadminViewModal || !selectedSubadminForView) return null;

    return (
      <div className="fixed z-10 mt-10 inset-0 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
        <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setShowSubadminViewModal(false)}></div>
          <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
          <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
            <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
              <div className="sm:flex sm:items-start">
                <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                  <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                    Subadmin Details: {selectedSubadminForView.username}
                  </h3>
                  <div className="mt-4 space-y-4">
                    <p><strong>Username:</strong> {selectedSubadminForView.username}</p>
                    <p><strong>Status:</strong> <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${selectedSubadminForView.issubadmin ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{selectedSubadminForView.issubadmin ? 'Active' : 'Inactive'}</span></p>

                    <div>
                      <strong>Permissions:</strong>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {selectedSubadminForView.permissions && selectedSubadminForView.permissions.length > 0 ? (
                          selectedSubadminForView.permissions.map(perm => (
                            <span key={perm} className="bg-blue-100 text-blue-800 px-2 py-1 rounded-md text-xs">{perm}</span>
                          ))
                        ) : <span className="text-gray-500 text-sm">No permissions assigned</span>}
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <h4 className="font-medium mb-2">Actions</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          onClick={() => {
                            handleEditSubadmin(selectedSubadminForView);
                            setShowSubadminViewModal(false);
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:text-sm"
                        >
                          Edit Profile
                        </button>
                        <button
                          onClick={async () => {
                            try {
                              await toggleSubadminStatus(selectedSubadminForView.id);
                              // Refresh subadmins list
                              const subadminsData = await getSubadmins();
                              setSubadmins(subadminsData);
                              const updatedSubadmin = subadminsData.find(s => s.id === selectedSubadminForView.id);
                              if (updatedSubadmin) setSelectedSubadminForView(updatedSubadmin);
                              alert(`Status ${updatedSubadmin?.issubadmin ? 'Enabled' : 'Disabled'}`);
                            } catch (error) {
                              console.error('Error toggling subadmin status:', error);
                              alert('Failed to toggle subadmin status');
                            }
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-yellow-50 text-base font-medium text-yellow-700 hover:bg-yellow-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 sm:text-sm"
                        >
                          Toggle Status
                        </button>
                        <button
                          onClick={() => {
                            handleManagePermissions(selectedSubadminForView);
                            setShowSubadminViewModal(false);
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-blue-50 text-base font-medium text-blue-700 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:text-sm"
                        >
                          Nav Permissions
                        </button>
                        {selectedSubadminForView.permissions.includes('manage_agents') && (
                          <button
                            onClick={() => {
                              handleManageSubadminAgentPermissions(selectedSubadminForView);
                              setShowSubadminViewModal(false);
                            }}
                            className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-green-50 text-base font-medium text-green-700 hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 sm:text-sm"
                          >
                            Manage Agents
                          </button>
                        )}
                        {selectedSubadminForView.permissions.includes('manage_itr') && (
                          <button
                            onClick={() => {
                              handleManageSubadminCustomerPermissions(selectedSubadminForView);
                              setShowSubadminViewModal(false);
                            }}
                            className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-green-50 text-base font-medium text-green-700 hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 sm:text-sm"
                          >
                            Manage Customers
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setSelectedSubadmin(selectedSubadminForView);
                            setDuplicateForm({ username: '', password: '' });
                            setShowDuplicateModal(true);
                            setShowSubadminViewModal(false);
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-green-50 text-base font-medium text-green-700 hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 sm:text-sm"
                        >
                          Duplicate
                        </button>
                        <button
                          onClick={async () => {
                            try {
                              const passwordData = await getSubadminPassword(selectedSubadminForView.id);
                              setSelectedSubadmin(selectedSubadminForView);
                              setViewPasswordData({ username: passwordData.username, password: passwordData.password });
                              setShowViewPasswordModal(true);
                              // Don't close main modal so they return to it? Or close it? Let's close it for now as ViewPassword is a modal too.
                              setShowSubadminViewModal(false);
                            } catch (error) {
                              console.error('Error fetching password:', error);
                              alert('Failed to fetch password');
                            }
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-blue-50 text-base font-medium text-blue-700 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:text-sm"
                        >
                          View Password
                        </button>
                        <button
                          onClick={() => {
                            setSelectedSubadmin(selectedSubadminForView);
                            setChangePasswordForm({ password: '' });
                            setShowChangePasswordModal(true);
                            setShowSubadminViewModal(false);
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-purple-50 text-base font-medium text-purple-700 hover:bg-purple-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 sm:text-sm"
                        >
                          Change Password
                        </button>
                        <button
                          onClick={() => {
                            handleDeleteSubadmin(selectedSubadminForView.id);
                            setShowSubadminViewModal(false);
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-red-50 text-base font-medium text-red-700 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:text-sm"
                        >
                          Delete Subadmin
                        </button>
                      </div>

                      <div className="mt-4 border-t pt-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-700">Reject Permission: <span className={selectedSubadminForView.reject ? 'text-green-600' : 'text-red-600'}>{selectedSubadminForView.reject ? 'Enabled' : 'Disabled'}</span></span>
                          <button
                            onClick={async () => {
                              await toggleSubadminRejectPermission(selectedSubadminForView.id);
                              const subadminsData = await getSubadmins();
                              setSubadmins(subadminsData);
                              const updated = subadminsData.find(s => s.id === selectedSubadminForView.id);
                              if (updated) setSelectedSubadminForView(updated);
                              alert(`Reject permission ${updated?.reject ? 'enabled' : 'disabled'}`);
                            }}
                            className={`inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 text-base font-medium sm:text-sm ${selectedSubadminForView.reject ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-green-50 text-green-700 hover:bg-green-100'}`}
                          >
                            {selectedSubadminForView.reject ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
              <button
                type="button"
                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                onClick={() => setShowSubadminViewModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderSubadmins = () => (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      {renderSubadminViewModal()}
      <div className="px-4 py-6 sm:px-0">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900">All Subadmins</h3>
              <div className='flex'>
                <div>

                </div>
                <button
                  onClick={openCreateModal}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  Create Subadmin
                </button></div>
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
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {subadmins.map((subadmin) => (
                      <tr key={subadmin.id} className='hover:bg-gray-50 transition-all hover:scale-105 cursor-pointer ease-in-out duration-300'>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{subadmin.username}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${subadmin.issubadmin ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                            {subadmin.issubadmin ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => handleViewSubadmin(subadmin)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded-md text-sm"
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

  const renderCaViewModal = () => {
    if (!showCAViewModal || !selectedCAForView) return null;

    return (
      <div className="fixed z-10 mt-10 inset-0 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
        <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setShowCAViewModal(false)}></div>
          <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
          <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
            <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
              <div className="sm:flex sm:items-start">
                <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                  <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                    CA Details: {selectedCAForView.name}
                  </h3>
                  <div className="mt-4 space-y-4">
                    <p><strong>Username:</strong> {selectedCAForView.username}</p>
                    <p><strong>Email:</strong> {selectedCAForView.email}</p>
                    <p><strong>Status:</strong> <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${selectedCAForView.isca ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{selectedCAForView.isca ? 'Active' : 'Inactive'}</span></p>

                    <div>
                      <strong>Permissions:</strong>
                      <div className="flex flex-wrap gap-2 mt-1">
                        <button className='bg-green-600 px-3 py-1 text-white rounded-md text-sm' onClick={() => {
                          handleManageCACustomerPermissions(selectedCAForView);
                          setShowCAViewModal(false);
                        }}>{selectedCAForView.permissions}</button>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <h4 className="font-medium mb-2">Actions</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          onClick={() => {
                            handleEditCA(selectedCAForView);
                            setShowCAViewModal(false);
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:text-sm"
                        >
                          Edit Profile
                        </button>
                        <button
                          onClick={() => {
                            handleToggleCAStatus(selectedCAForView.id);
                            setShowCAViewModal(false);
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-yellow-50 text-base font-medium text-yellow-700 hover:bg-yellow-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 sm:text-sm"
                        >
                          Toggle Status
                        </button>
                        <button
                          onClick={() => {
                            handleManageCAPermissions(selectedCAForView);
                            setShowCAViewModal(false);
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-blue-50 text-base font-medium text-blue-700 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:text-sm"
                        >
                          Manage Permissions
                        </button>
                        <button
                          onClick={() => {
                            setSelectedCAForAllot(selectedCAForView);
                            setShowCACustomerAllotModal(true);
                            setShowCAViewModal(false);
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-blue-50 text-base font-medium text-blue-700 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:text-sm"
                        >
                          Assign Customers
                        </button>
                        <button
                          onClick={() => {
                            handleDeleteCA(selectedCAForView.id);
                            setShowCAViewModal(false);
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-red-50 text-base font-medium text-red-700 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:text-sm"
                        >
                          Delete CA
                        </button>
                      </div>

                      <div className="mt-4 border-t pt-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-700">Reject Permission: <span className={selectedCAForView.reject ? 'text-green-600' : 'text-red-600'}>{selectedCAForView.reject ? 'Enabled' : 'Disabled'}</span></span>
                          <button
                            onClick={async () => {
                              await toggleCaRejectPermission(selectedCAForView.id);
                              // Refresh CA list and update view
                              const casData = await getCAs();
                              setCas(casData);
                              const updatedCA = casData.find(c => c.id === selectedCAForView.id);
                              if (updatedCA) setSelectedCAForView(updatedCA);
                              alert(`Reject permission ${updatedCA?.reject ? 'enabled' : 'disabled'}`);
                            }}
                            className={`inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 text-base font-medium sm:text-sm ${selectedCAForView.reject ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-green-50 text-green-700 hover:bg-green-100'}`}
                          >
                            {selectedCAForView.reject ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
              <button
                type="button"
                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                onClick={() => setShowCAViewModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderCas = () => (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      {renderCaViewModal()}
      <div className="px-4 py-6 sm:px-0">
        <div className="bg-white shadow h-[100%] rounded-lg">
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
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {cas.map((ca) => (
                      <tr key={ca.id} className='hover:bg-gray-50 transition-all hover:scale-105 cursor-pointer ease-in-out duration-300'>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{ca.name}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{ca.username}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${ca.isca ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                            {ca.isca ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => handleViewCA(ca)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded-md text-sm"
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
                      <tr key={customer.id} className='hover:bg-gray-50 transition-all hover:scale-105 cursor-pointer ease-in-out duration-300'>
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

  const renderWallets = () => (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-4">
      <div className="">
        <AgentWalletList
          onRechargeClick={(wallet) => {
            setSelectedWalletAgent(wallet);
            setRechargeModalOpen(true);
          }}
        />
      </div>
    </div>
  );

  const renderRatecard = () => (
    <Ratecard />
  );

  // const renderPayments = () => (
  //   <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
  //     <div className="px-4 py-6 sm:px-0">
  //       <div className="bg-white shadow rounded-lg">
  //         <div className="px-4 py-5 sm:p-6">
  //           <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">All Payments</h3>
  //           {loading ? (
  //             <p>Loading payments...</p>
  //           ) : payments.length === 0 ? (
  //             <p>No payments found.</p>
  //           ) : (
  //             <div className="overflow-x-auto">
  //               <table className="min-w-full divide-y divide-gray-200">
  //                 <thead className="bg-gray-50">
  //                   <tr>
  //                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
  //                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
  //                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
  //                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
  //                     <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>Method</th>
  //                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
  //                   </tr>
  //                 </thead>
  //                 <tbody className="bg-white divide-y divide-gray-200">
  //                   {payments.map((payment, index) => (
  //                     <tr key={payment.id}>
  //                       <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{index + 1}</td>
  //                       <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">₹{payment.amount}</td>
  //                       <td className="px-6 py-4 whitespace-nowrap">
  //                         <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${payment.paid ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
  //                           }`}>
  //                           {payment.paid ? 'Paid' : 'Pending'}
  //                         </span>
  //                       </td>
  //                       <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(payment.created_at).toLocaleDateString()}</td>
  //                       <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{payment.payment_method}</td>
  //                       <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
  //                         <button
  //                           onClick={() => handleViewPayment(payment)}
  //                           className="text-indigo-600 hover:text-indigo-900"
  //                         >
  //                           View
  //                         </button>
  //                       </td>
  //                     </tr>
  //                   ))}
  //                 </tbody>
  //               </table>
  //             </div>
  //           )}
  //         </div>
  //       </div>
  //     </div>
  //   </div>
  // );

  const renderReports = () => (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-1 py-2 sm:px-0">
        {/* Analytics Section */}
        <div className="bg-white shadow rounded-lg mb-6">
          <div className="px-2 py-1 sm:p-6">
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
                <h4 className="text-sm font-medium text-teal-900">ITR Pending</h4>
                <p className="text-2xl font-bold text-teal-600">{dashboardStats.itrpending}</p>
              </div>
              <div className="bg-teal-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-teal-900">ITR Completed</h4>
                <p className="text-2xl font-bold text-teal-600">{dashboardStats.itrcompleted}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Reports Section */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Dashboard</h3>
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
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${agent.isagent === 'verified' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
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
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${payment.paid ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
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

  const handleUpdateCustomerFormField = async (fieldId, settings) => {
    try {
      // Ensure boolean values are sent as booleans
      const booleanSettings = {
        is_required: Boolean(settings.is_required),
        is_recommended: Boolean(settings.is_recommended)
      };
      await updateCustomerFormField(fieldId, booleanSettings);
      // Refresh customer form fields
      const customerFormFieldsData = await getCustomerFormFields();
      setCustomerFormFields(customerFormFieldsData);
      alert('Field settings updated successfully');
    } catch (error) {
      console.error('Error updating customer form field:', error);
      alert('Failed to update field settings');
    }
  };

  const renderCustomerFormFields = () => (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Customer Form Fields</h3>
            {loading ? (
              <p>Loading customer form fields...</p>
            ) : customerFormFields.length === 0 ? (
              <p>No customer form fields found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Label</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Required</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Recommended</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {customerFormFields.map((field) => (
                      <tr key={field.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{field.field_label}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{field.field_type}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={field.is_required}
                            onChange={(e) => handleUpdateCustomerFormField(field.id, { is_required: e.target.checked, is_recommended: field.is_recommended })}
                            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={field.is_recommended}
                            onChange={(e) => handleUpdateCustomerFormField(field.id, { is_required: field.is_required, is_recommended: e.target.checked })}
                            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <span className="text-gray-500">Order: {field.display_order}</span>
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

  const handleUpdateAssignCA = async (itrId, caId) => {
    if (!caId) return;
    try {
      const response = await assignCAtoITR(itrId, caId);
      alert(response.message || 'CA assigned successfully');
      // Refresh ITRs list
      const itrsData = await getITRs();
      setItrs(itrsData);
    } catch (error) {
      console.error('Error assigning CA:', error);
      alert('Failed to assign CA');
    }
  };

  const refreshSelectedITR = async () => {
    if (!selectedITR) return;
    try {
      const itrsData = await getITRs();
      setItrs(itrsData);
      const updated = itrsData.find(i => i.id === selectedITR.id);
      if (updated) {
        setSelectedITR(updated);
      }
    } catch (error) {
      console.error('Error refreshing ITR data:', error);
    }
  };

  const renderITR = () => {
    const normalize = (s) => (s || '').toLowerCase();
    const completedCount = itrs.filter(i => normalize(i.status) === 'completed').length;
    const inProgressCount = itrs.filter(i => normalize(i.status).includes('progress')).length;
    const eVerificationCount = itrs.filter(i => normalize(i.status) === 'e-verification').length;
    const pendingCount = itrs.length - completedCount - inProgressCount - eVerificationCount;
    const FilledCount = itrs.filter(i => normalize(i.status) === 'filled').length;
    const rejectedCount = itrs.filter(i => normalize(i.status) === 'rejected').length;

    const filteredItrs = itrs.filter(itr => {
      const s = normalize(itr.status);
      if (itrFilter === 'all') return true;
      if (itrFilter === 'completed') return s === 'completed';
      if (itrFilter === 'inprogress') return s.includes('progress');
      if (itrFilter === 'e-verification') return s === 'e-verification';
      if (itrFilter === 'pending') return s === 'pending';
      if (itrFilter === 'Filled') return s === 'filled';
      if (itrFilter === 'rejected') return s === 'rejected';
      return true;
    });
    return (
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className='flex mb-2 gap-2 item-center'>
                <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">All ITRs</h3>
                <div
                  role="button"
                  aria-pressed={itrFilter === 'all'}
                  onClick={() => setItrFilter('all')}
                  className={`bg-[#7A306D] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${itrFilter === 'all' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                  <div className="text-white text-sm">Total ITR</div>
                  <div className="text-3xl font-bold text-white mb-1">{itrs.length}</div>
                </div>
                <div
                  role="button"
                  aria-pressed={itrFilter === 'inprogress'}
                  onClick={() => setItrFilter('inprogress')}
                  className={`bg-blue-600 hover:bg-blue-700 ring-2 ring-blue-500 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${itrFilter === 'inprogress' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                  <div className="text-white text-sm">In Progress</div>
                  <div className="text-3xl font-bold text-white mb-1">{inProgressCount}</div>
                </div>
                <div
                  role="button"
                  aria-pressed={itrFilter === 'pending'}
                  onClick={() => setItrFilter('pending')}
                  className={`bg-yellow-600 hover:bg-yellow-700 ring-2 ring-yellow-500 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${itrFilter === 'pending' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                  <div className="text-white text-sm">Pending</div>
                  <div className="text-3xl font-bold text-white mb-1">{pendingCount}</div>
                </div>
                <div
                  role="button"
                  aria-pressed={itrFilter === 'Filled'}
                  onClick={() => setItrFilter('Filled')}
                  className={`bg-purple-600 hover:bg-purple-700 ring-2 ring-purple-500 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${itrFilter === 'Filled' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                  <div className="text-white text-sm">Filled</div>
                  <div className="text-3xl font-bold text-white mb-1">{FilledCount}</div>
                </div>
                <div
                  role="button"
                  aria-pressed={itrFilter === 'e-verification'}
                  onClick={() => setItrFilter('e-verification')}
                  className={`bg-teal-500 hover:bg-teal-600 ring-2 ring-teal-400 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${itrFilter === 'e-verification' ? 'ring-2 ring-offset-2 ring-teal-300' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-check-circle"></i></div>
                  <div className="text-white text-sm">E-verify</div>
                  <div className="text-3xl font-bold text-white mb-1">{eVerificationCount}</div>
                </div>
                <div
                  role="button"
                  aria-pressed={itrFilter === 'completed'}
                  onClick={() => setItrFilter('completed')}
                  className={`bg-green-600 hover:bg-green-700 ring-2 ring-green-500 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${itrFilter === 'completed' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                  <div className="text-white text-sm">Completed</div>
                  <div className="text-3xl font-bold text-white mb-1">{completedCount}</div>
                </div>
                <div
                  role="button"
                  aria-pressed={itrFilter === 'rejected'}
                  onClick={() => setItrFilter('rejected')}
                  className={`bg-red-600 hover:bg-red-700 ring-2 ring-red-500 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${itrFilter === 'rejected' ? 'ring-2 ring-offset-2 ring-bg-red-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-times-circle"></i></div>
                  <div className="text-white text-sm">Rejected</div>
                  <div className="text-3xl font-bold text-white mb-1">{rejectedCount}</div>
                </div>
              </div>
              {loading ? (
                <p>Loading ITRs...</p>
              ) : itrs.length === 0 ? (
                <p>No ITRs found.</p>
              ) : filteredItrs.length === 0 ? (
                <p>No ITRs match the selected filter.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Agent ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created At</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assign CA</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {filteredItrs.map((itr, index) => (
                        <tr key={itr.id} className='cursor-pointer hover:scale-105 hover:bg-gray-100 transition-all duration-300'>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{index + 1}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{itr.customer_name || 'N/A'}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {(() => {
                              const status = itr.status || 'Pending';
                              let bgColor = '#FFA500'; // Default Pending

                              if (status === 'Pending') bgColor = '#FFA500';
                              else if (status.includes('Progress')) bgColor = '#2196F3';
                              else if (status === 'Filled') bgColor = '#9C27B0';
                              else if (status === 'E-verification') bgColor = '#00BCD4';
                              else if (status === 'Completed') bgColor = '#4CAF50';
                              else if (status === 'Rejected') bgColor = '#F44336';

                              return (
                                <span
                                  className="px-2 inline-block w-24 text-center text-xs leading-5 font-semibold rounded-full p-2 text-white"
                                  style={{ backgroundColor: bgColor }}
                                >
                                  {status}
                                </span>
                              );
                            })()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{itr.agent_id || 'N/A'}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(itr.created_at).toLocaleDateString()}</td>
                          <td className="px-6 py-4 hover:scale-105 cursor-pointer transition-all duration-300 whitespace-nowrap text-sm text-gray-500">
                            {itr.status === 'Filled' ? (
                              <select
                                className="bg-white border border-gray-300 rounded-md px-2 py-1 focus:ring-indigo-500 focus:border-indigo-500 hover:scale-105 cursor-pointer transition-all duration-300"
                                value={itr.ca_id || ''}
                                onChange={(e) => handleUpdateAssignCA(itr.id, e.target.value)}
                              >
                                <option value="">Select CA</option>
                                {cas.map(ca => (
                                  <option key={ca.id} value={ca.id}>{ca.name}</option>
                                ))}
                              </select>
                            ) : (
                              <span className='bg-pink-400 text-white text-md py-2 ring-2 ring-pink-600 font-bold rounded-md w-24 inline-block text-center'>{cas.find(ca => ca.id === itr.ca_id)?.name || 'N/A'}</span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button
                              onClick={() => {
                                setSelectedITR(itr);
                                setShowITRModal(true);
                              }}
                              className="m-2 bg-[#7A306D] p-2 text-white rounded-[10px] hover:bg-[#95598A] transition-all duration-300 hover:scale-105"
                            >
                              View
                            </button>
                            <button
                              onClick={() => {
                                setSelectedITRFlow(itr);
                                setShowITRFlowModal(true);
                              }}
                              className="m-2 bg-[#7A306D] p-2 text-white rounded-[10px] hover:bg-[#95598A] transition-all duration-300 hover:scale-105"
                            >
                              Flow
                            </button>
                            {(itr.status === "E-verification") && <button onClick={() => {
                              setSelectedITRForOtp(itr);
                              setShowOtpCheckModal(true);
                            }} className={`m-2 p-2 text-white hover:scale-105 transition-all duration-300 rounded-[10px] hover:opacity-80 ${itr.Superadmin_doc1 ? 'bg-green-600' : 'bg-[#7A306D] hover:bg-[#95598A]'}`}>OTP check</button>}
                            {(itr.status === "Completed") && <button onClick={() => {
                              setSelectedFilledDocument(itr.Superadmin_doc1);
                              setShowFilledDocumentModal(true);
                            }} className={`m-2 p-2 text-white hover:scale-105 transition-all duration-300 rounded-[10px] hover:opacity-80 ${itr.Superadmin_doc1 ? 'bg-green-600' : 'bg-[#7A306D] hover:bg-[#95598A]'}`}>Filled</button>}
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
      // case 'payments':
      //   return renderPayments();
      case 'reports':
        return renderReports();
      case 'messages':
        return renderMessages();
      case 'customer-form-fields':
        return renderCustomerFormFields();
      case 'itr':
        return renderITR();
      case 'wallets':
        return renderWallets();
      case 'ratecard':
        return renderRatecard();
      case 'chat-rooms':
        return (
          <div className="w-full">
            <SubadminChatSystem isNested={true} />
          </div>
        );
      default:
        return renderDashboard();
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 ml-64">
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
                {['manage_agents', 'view_reports', 'manage_payments', 'manage_itr', 'manage_chat_room', 'manage_everification_otpcheck'].map((permission) => (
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
                  <label className="block text-sm font-medium text-gray-700">Method</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 uppercase">{selectedPayment.payment_method}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${selectedPayment.paid ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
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
          <div className="relative top-20 mx-auto p-5 border w-[50%] shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Edit Agent
              </h3>
              <div className="space-y-0 grid grid-cols-1 gap-2">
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
                  <label className="block text-sm font-medium text-gray-700">Wallet Balance</label>
                  <input
                    type="number"
                    value={agentForm.wbalance}
                    onChange={(e) => setAgentForm({ ...agentForm, wbalance: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter wallet balance"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Profile Photo</label>
                  <input
                    type="text"
                    value={agentForm.profile_photo}
                    onChange={(e) => setAgentForm({ ...agentForm, profile_photo: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter profile photo URL"
                  />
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
              <h3 className="text-lg font-medium text-gray-900 mb-4">Agent Details & Permissions</h3>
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
                  <label className="block text-sm font-medium text-gray-700">Wallet Balance</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">₹{selectedAgent.wbalance}</p>
                </div>

                <div>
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
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${selectedAgent.isagent === 'verified' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                      {selectedAgent.isagent}
                    </span>
                  </p>
                  <button
                    onClick={() => handleToggleVerification(selectedAgent.id)}
                    className={`px-2 py-1 mt-[4px] text-xs items-right leading-5 font-semibold rounded-[10px] ${selectedAgent.isagent === 'verified' ? 'bg-green-600 text-white hover:bg-green-200' : 'bg-red-700 text-white hover:bg-red-200'
                      }`}
                  >
                    Change Status {selectedAgent.isagent}
                  </button>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Per File Charge</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">₹{selectedAgent.file_charge}</p>
                  <input
                    type="number"
                    value={newFileCharge}
                    onChange={(e) => setNewFileCharge(e.target.value)}
                    className="mt-2 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter new file charge"
                  />
                  <button
                    onClick={handleUpdateFileCharge}
                    className="mt-2 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                  >
                    Update File Charge
                  </button>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Document Download</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${selectedAgent.isdownload === 'verified' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                      {selectedAgent.isdownload}
                    </span>
                  </p>
                  <button
                    onClick={() => handleToggleDownloadStatus(selectedAgent.id)}
                    className={`px-2 py-1 mt-[4px] text-xs items-right leading-5 font-semibold rounded-[10px] ${selectedAgent.isdownload === 'verified' ? 'bg-green-600 text-white hover:bg-green-200' : 'bg-red-700 text-white hover:bg-red-200'
                      }`}
                  >
                    Change Status
                  </button>
                </div>
              </div>
              <div className="flex justify-end space-x-1 mt-6">
                <button
                  onClick={() => handleEditAgent(selectedAgent)}
                  className="text-white bg-[#7A306D] rounded-md py-2 px-5 hover:bg-purple-800 mr-4"
                >
                  Edit
                </button>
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

      {/* Duplicate Subadmin Modal */}
      {showDuplicateModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Duplicate Subadmin: {selectedSubadmin?.username}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">New Username</label>
                  <input
                    type="text"
                    value={duplicateForm.username}
                    onChange={(e) => setDuplicateForm({ ...duplicateForm, username: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter new username"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">New Password</label>
                  <input
                    type="password"
                    value={duplicateForm.password}
                    onChange={(e) => setDuplicateForm({ ...duplicateForm, password: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter new password"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowDuplicateModal(false);
                    setSelectedSubadmin(null);
                    setDuplicateForm({ username: '', password: '' });
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDuplicateSubadmin}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  Duplicate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {showChangePasswordModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Change Password for {selectedSubadmin?.username}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">New Password</label>
                  <input
                    type="password"
                    value={changePasswordForm.password}
                    onChange={(e) => setChangePasswordForm({ password: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter new password"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowChangePasswordModal(false);
                    setSelectedSubadmin(null);
                    setChangePasswordForm({ password: '' });
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleChangePassword}
                  className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
                >
                  Change Password
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Password Modal */}
      {showViewPasswordModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Password for {viewPasswordData.username}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Username</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{viewPasswordData.username}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Password</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{viewPasswordData.password}</p>
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowViewPasswordModal(false);
                    setViewPasswordData({ username: '', password: '' });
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

      {/* Customer Allot Modal */}
      {showCustomerAllotModal && selectedSubadminForAllot && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Customer Allot for {selectedSubadminForAllot.username}
              </h3>
              <div className="space-y-4">
                {customers.length === 0 ? (
                  <p className="text-sm text-gray-600">No customers available for allotment.</p>
                ) : (
                  <div className="max-h-96 overflow-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50 sticky top-0">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Select</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Father's Name</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">DOB</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mobile</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PAN</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Aadhaar</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Account Number</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bank Name</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">IFSC</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">TDS Amount</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ITR Password</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assessment Year</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Income Type</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Filing Type</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last AY Income</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer Type</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Agent ID</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {customers.map((customer) => (
                          <tr key={customer.id}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {customer.assignedSubadminId ? (
                                <input
                                  type="checkbox"
                                  checked={true}
                                  onChange={async (e) => {
                                    if (!e.target.checked) {
                                      try {
                                        await removeCustomerAllotment(customer.assignedSubadminId, customer.id);
                                        // Refresh customers list
                                        const customersData = await getCustomers();
                                        setCustomers(customersData);
                                        setSelectedCustomers(selectedCustomers.filter(id => id !== customer.id));
                                      } catch (error) {
                                        console.error('Error removing customer allotment:', error);
                                        alert('Failed to remove customer allotment');
                                      }
                                    }
                                  }}
                                  className="h-4 w-4 text-green-600 focus:ring-green-500 border-green-300 rounded"
                                />
                              ) : (
                                <input
                                  type="checkbox"
                                  checked={selectedCustomers.includes(customer.id)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedCustomers([...selectedCustomers, customer.id]);
                                    } else {
                                      setSelectedCustomers(selectedCustomers.filter(id => id !== customer.id));
                                    }
                                  }}
                                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                />
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{customer.name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.father_name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.dob}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.mobile_no}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.mail_id}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.pan_number}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.adhar_number}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.account_number}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.bank_name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.ifsc_code}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.tds_amount}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.itr_password}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.asst_year_3yr}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.income_type}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.filling_type}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.last_ay_income}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.customer_type}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.agent_id}</td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${customer.assignedSubadminId ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                }`}>
                                {customer.assignedSubadminId ? 'Assigned' : 'Unassigned'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                {selectedCustomers.length > 0 && (
                  <button
                    onClick={async () => {
                      try {
                        await allotCustomersToSubadmin(selectedSubadminForAllot.id, selectedCustomers);
                        setShowCustomerAllotModal(false);
                        setSelectedSubadminForAllot(null);
                        setSelectedCustomers([]);
                        alert('Customers allotted successfully');
                      } catch (error) {
                        console.error('Error allotting customers:', error);
                        alert('Failed to allot customers');
                      }
                    }}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    Send ({selectedCustomers.length})
                  </button>
                )}
                <button
                  onClick={() => {
                    setShowCustomerAllotModal(false);
                    setSelectedSubadminForAllot(null);
                    setSelectedCustomers([]);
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

      {/* CA Permissions Modal */}
      {showCAPermissionsModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Manage Permissions for {selectedCA?.name}
              </h3>
              <div className="space-y-4">
                {['manage_itr'].map((permission) => (
                  <div key={permission} className="flex items-center">
                    <input
                      type="checkbox"
                      id={`ca-${permission}`}
                      checked={caPermissionsForm.includes(permission)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setCaPermissionsForm([...caPermissionsForm, permission]);
                        } else {
                          setCaPermissionsForm(caPermissionsForm.filter(p => p !== permission));
                        }
                      }}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor={`ca-${permission}`} className="ml-2 block text-sm text-gray-900 capitalize">
                      {permission.replace('_', ' ')}
                    </label>
                  </div>
                ))}
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowCAPermissionsModal(false);
                    setSelectedCA(null);
                    setCaPermissionsForm([]);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateCAPermissions}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  Update Permissions
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CA Customer Allot Modal */}
      {showCACustomerAllotModal && selectedCAForAllot && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Customer Allot for {selectedCAForAllot.name}
              </h3>
              <div className="space-y-4">
                {customers.length === 0 ? (
                  <p className="text-sm text-gray-600">No customers available for allotment.</p>
                ) : (
                  <div className="max-h-96 overflow-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50 sticky top-0">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Select</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Father's Name</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">DOB</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mobile</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PAN</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Aadhaar</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Account Number</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bank Name</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">IFSC</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">TDS Amount</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ITR Password</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assessment Year</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Income Type</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Filing Type</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last AY Income</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer Type</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Agent ID</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {customers.map((customer) => (
                          <tr key={customer.id}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {customer.assignedCAId ? (
                                <input
                                  type="checkbox"
                                  checked={true}
                                  onChange={async (e) => {
                                    if (!e.target.checked) {
                                      try {
                                        await removeCustomerAllotment(customer.assignedCAId, customer.id);
                                        // Refresh customers list
                                        const customersData = await getCustomers();
                                        setCustomers(customersData);
                                        setSelectedCustomersForCA(selectedCustomersForCA.filter(id => id !== customer.id));
                                      } catch (error) {
                                        console.error('Error removing customer allotment:', error);
                                        alert('Failed to remove customer allotment');
                                      }
                                    }
                                  }}
                                  className="h-4 w-4 text-green-600 focus:ring-green-500 border-green-300 rounded"
                                />
                              ) : (
                                <input
                                  type="checkbox"
                                  checked={selectedCustomersForCA.includes(customer.id)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedCustomersForCA([...selectedCustomersForCA, customer.id]);
                                    } else {
                                      setSelectedCustomersForCA(selectedCustomersForCA.filter(id => id !== customer.id));
                                    }
                                  }}
                                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                />
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{customer.name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.father_name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.dob}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.mobile_no}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.mail_id}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.pan_number}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.adhar_number}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.account_number}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.bank_name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.ifsc_code}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.tds_amount}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.itr_password}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.asst_year_3yr}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.income_type}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.filling_type}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.last_ay_income}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.customer_type}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.agent_id}</td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${customer.assignedCAId ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                }`}>
                                {customer.assignedCAId ? 'Assigned' : 'Unassigned'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                {selectedCustomersForCA.length > 0 && (
                  <button
                    onClick={async () => {
                      try {
                        await allotCustomersToCA(selectedCAForAllot.id, selectedCustomersForCA);
                        setShowCACustomerAllotModal(false);
                        setSelectedCAForAllot(null);
                        setSelectedCustomersForCA([]);
                        alert('Customers allotted successfully');
                      } catch (error) {
                        console.error('Error allotting customers:', error);
                        alert('Failed to allot customers');
                      }
                    }}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    Send ({selectedCustomersForCA.length})
                  </button>
                )}
                <button
                  onClick={() => {
                    setShowCACustomerAllotModal(false);
                    setSelectedCAForAllot(null);
                    setSelectedCustomersForCA([]);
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

      {/* Agent Permissions Modal */}
      {showAgentPermissionsModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Manage Permissions for {selectedAgentForPermissions?.name}
              </h3>
              <div className="space-y-4">
                {['manage_dashboard', 'manage_customer_history', 'manage_add_new_itr', 'manage_itr_history'].map((permission) => (
                  <div key={permission} className="flex items-center">
                    <input
                      type="checkbox"
                      id={`agent-${permission}`}
                      checked={agentPermissionsForm.includes(permission)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setAgentPermissionsForm([...agentPermissionsForm, permission]);
                        } else {
                          setAgentPermissionsForm(agentPermissionsForm.filter(p => p !== permission));
                        }
                      }}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor={`agent-${permission}`} className="ml-2 block text-sm text-gray-900 capitalize">
                      {permission.replace('_', ' ')}
                    </label>
                  </div>
                ))}
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowAgentPermissionsModal(false);
                    setSelectedAgentForPermissions(null);
                    setAgentPermissionsForm([]);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateAgentPermissions}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  Update Permissions
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subadmin Agent Permissions Modal */}
      {showSubadminAgentPermissionsModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Manage Agent Permissions for {selectedSubadmin?.username}
              </h3>
              <div className="space-y-4">
                {['name', 'father_name', 'mobile_no', 'mail_id', 'address', 'profile_photo', 'alternate_mobile_no', 'password', 'wbalance'].map((field) => (
                  <div key={field} className="flex items-center">
                    <input
                      type="checkbox"
                      id={`subadmin-agent-${field}`}
                      checked={subadminAgentPermissionsForm[field] === 1}
                      onChange={(e) => {
                        setSubadminAgentPermissionsForm({
                          ...subadminAgentPermissionsForm,
                          [field]: e.target.checked ? 1 : 0
                        });
                      }}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor={`subadmin-agent-${field}`} className="ml-2 block text-sm text-gray-900 capitalize">
                      {field.replace('_', ' ')}
                    </label>
                  </div>
                ))}
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowSubadminAgentPermissionsModal(false);
                    setSelectedSubadmin(null);
                    setSubadminAgentPermissionsForm({});
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateSubadminAgentPermissions}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subadmin Customer Permissions Modal */}
      {showSubadminCustomerPermissionsModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white max-h-screen overflow-y-auto">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Manage Customer Permissions for {selectedSubadmin?.username}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  'name', 'father_name', 'dob', 'pan_number', 'adhar_number', 'account_number', 'bank_name', 'ifsc_code', 'tds_amount', 'itr_password', 'asst_year_3yr', 'income_type', 'mobile_no', 'mail_id', 'filling_type', 'last_ay_income', 'profile_photo', 'user_id', 'password', 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5', 'file_charge', 'apply_date', 'updated_date', 'income_slab', 'comment_box', 'customer_type'
                ].map((field) => (
                  <div key={field} className="flex items-center">
                    <input
                      type="checkbox"
                      id={`subadmin-customer-${field}`}
                      checked={subadminCustomerPermissionsForm[field] === 1}
                      onChange={(e) => {
                        setSubadminCustomerPermissionsForm({
                          ...subadminCustomerPermissionsForm,
                          [field]: e.target.checked ? 1 : 0
                        });
                      }}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor={`subadmin-customer-${field}`} className="ml-2 block text-sm text-gray-900 capitalize">
                      {field.replace('_', ' ')}
                    </label>
                  </div>
                ))}
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowSubadminCustomerPermissionsModal(false);
                    setSelectedSubadmin(null);
                    setSubadminCustomerPermissionsForm({});
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateSubadminCustomerPermissions}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CA Customer Permissions Modal */}
      {showCACustomerPermissionsModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white max-h-screen overflow-y-auto">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Manage Customer Permissions for {selectedCA?.name}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  'name', 'father_name', 'dob', 'pan_number', 'adhar_number', 'account_number', 'bank_name', 'ifsc_code', 'tds_amount', 'itr_password', 'asst_year_3yr', 'income_type', 'mobile_no', 'mail_id', 'filling_type', 'last_ay_income', 'profile_photo', 'user_id', 'password', 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5', 'file_charge', 'apply_date', 'updated_date', 'income_slab', 'comment_box', 'customer_type'
                ].map((field) => (
                  <div key={field} className="flex items-center">
                    <input
                      type="checkbox"
                      id={`ca-customer-${field}`}
                      checked={caCustomerPermissionsForm[field] === 1}
                      onChange={(e) => {
                        setCaCustomerPermissionsForm({
                          ...caCustomerPermissionsForm,
                          [field]: e.target.checked ? 1 : 0
                        });
                      }}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor={`ca-customer-${field}`} className="ml-2 block text-sm text-gray-900 capitalize">
                      {field.replace('_', ' ')}
                    </label>
                  </div>
                ))}
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowCACustomerPermissionsModal(false);
                    setSelectedCA(null);
                    setCaCustomerPermissionsForm({});
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateCACustomerPermissions}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ITR Modal */}
      {showITRModal && selectedITR && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white max-h-screen overflow-y-auto">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">ITR Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">ID</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Customer Name</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.customer_name || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${selectedITR.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                      }`}>
                      {selectedITR.status || 'Pending'}
                    </span>
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Agent ID</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.agent_id || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Created At</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{new Date(selectedITR.created_at).toLocaleString()}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Updated At</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.updated_at ? new Date(selectedITR.updated_at).toLocaleString() : 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Name</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.name || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Father's Name</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.father_name || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Date of Birth</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.dob || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">PAN Number</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.pan_number || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Aadhaar Number</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.adhar_number || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Account Number</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.account_number || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Bank Name</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.bank_name || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">IFSC Code</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.ifsc_code || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">TDS Details</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.tds_details || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">ITR Password</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.itr_password || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Assessment Year</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.asst_year || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Mobile (Aadhaar Registered)</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.mobile_no_adhar_registered || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.mail_id || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Income Slab</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.income_slab || 'N/A'}</p>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">Comment Box</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.comment_box || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Attachments</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.attachments || 'N/A'}</p>
                </div>




                <div>
                  <label className="block text-sm font-medium text-gray-700">CA ID</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.ca_id || 'N/A'}</p>
                </div>

              </div>

              {/* Uploads Section */}
              <div className="mt-6">
                <h4 className="text-xl font-bold text-gray-900 border-b pb-2 mb-4">Document Management</h4>

                {/* Customer Uploads */}
                <div className="mb-8">
                  <h5 className="text-md font-semibold text-indigo-700 mb-3 flex items-center">
                    <span className="w-2 h-2 bg-indigo-700 rounded-full mr-2"></span>
                    Customer Documents
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {['attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5'].map((field, idx) => (
                      <DocumentDisplay
                        key={field}
                        label={`Customer Doc ${idx + 1}`}
                        fieldName={field}
                        url={selectedITR[field]}
                        itrId={selectedITR.id}
                        onUpdate={refreshSelectedITR}
                      />
                    ))}
                  </div>
                </div>

                {/* Subadmin Uploads */}
                <div className="mb-8">
                  <h5 className="text-md font-semibold text-green-700 mb-3 flex items-center">
                    <span className="w-2 h-2 bg-green-700 rounded-full mr-2"></span>
                    Subadmin Documents
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {['Subadmin_doc1', 'Subadmin_doc2'].map((field, idx) => (
                      <DocumentDisplay
                        key={field}
                        label={`Subadmin Doc ${idx + 1}`}
                        fieldName={field}
                        url={selectedITR[field]}
                        itrId={selectedITR.id}
                        onUpdate={refreshSelectedITR}
                      />
                    ))}
                  </div>
                </div>

                {/* CA Uploads */}
                <div className="mb-8">
                  <h5 className="text-md font-semibold text-blue-700 mb-3 flex items-center">
                    <span className="w-2 h-2 bg-blue-700 rounded-full mr-2"></span>
                    CA Documents
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {['Ca_doc1', 'Ca_doc2', 'Ca_doc3'].map((field, idx) => (
                      <DocumentDisplay
                        key={field}
                        label={`CA Doc ${idx + 1}`}
                        fieldName={field}
                        url={selectedITR[field]}
                        itrId={selectedITR.id}
                        onUpdate={refreshSelectedITR}
                      />
                    ))}
                  </div>
                </div>

                {/* Superadmin Uploads */}
                <div className="mb-6">
                  <h5 className="text-md font-semibold text-purple-700 mb-3 flex items-center">
                    <span className="w-2 h-2 bg-purple-700 rounded-full mr-2"></span>
                    Superadmin Documents
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {['Superadmin_doc1'].map((field, idx) => (
                      <DocumentDisplay
                        key={field}
                        label="Superadmin Doc"
                        fieldName={field}
                        url={selectedITR[field]}
                        itrId={selectedITR.id}
                        onUpdate={refreshSelectedITR}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowITRModal(false);
                    setSelectedITR(null);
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

      {/* ITR Flow Modal */}
      {showITRFlowModal && selectedITRFlow && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white max-h-screen overflow-y-auto">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">ITR Flow Details</h3>
              <div className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="text-md font-semibold text-gray-800 mb-2">ITR Information</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">ITR ID</label>
                      <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-white">{selectedITRFlow.id}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Customer Name</label>
                      <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-white">{selectedITRFlow.customer_name || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Status</label>
                      <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-white">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${selectedITRFlow.status === 'Completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                          }`}>
                          {selectedITRFlow.status || 'Pending'}
                        </span>
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Agent ID</label>
                      <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-white">{selectedITRFlow.agent_id || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50 p-4 rounded-lg">
                  <h4 className="text-md font-semibold text-blue-800 mb-2">ITR Processing Flow</h4>
                  <div className="space-y-3">
                    <div className="flex items-center">
                      <div className={`w-4 h-4 rounded-full ${selectedITRFlow.status === 'Completed' ? 'bg-green-500' : 'bg-gray-300'} mr-3`}></div>
                      <span className="text-sm font-medium">ITR Created</span>
                      <span className="text-xs text-gray-500 ml-2">{new Date(selectedITRFlow.created_at).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center">
                      <div className={`w-4 h-4 rounded-full ${selectedITRFlow.status === 'Completed' ? 'bg-green-500' : 'bg-gray-300'} mr-3`}></div>
                      <span className="text-sm font-medium">Documents Submitted</span>
                    </div>
                    <div className="flex items-center">
                      <div className={`w-4 h-4 rounded-full ${selectedITRFlow.status === 'Completed' ? 'bg-green-500' : 'bg-gray-300'} mr-3`}></div>
                      <span className="text-sm font-medium">OTP Verification</span>
                    </div>
                    <div className="flex items-center">
                      <div className={`w-4 h-4 rounded-full ${selectedITRFlow.status === 'Completed' ? 'bg-green-500' : 'bg-gray-300'} mr-3`}></div>
                      <span className="text-sm font-medium">ITR Filed</span>
                    </div>
                    <div className="flex items-center">
                      <div className={`w-4 h-4 rounded-full ${selectedITRFlow.status === 'Completed' ? 'bg-green-500' : 'bg-gray-300'} mr-3`}></div>
                      <span className="text-sm font-medium">Processing Complete</span>
                    </div>
                  </div>
                </div>

                <div className="bg-green-50 p-4 rounded-lg">
                  <h4 className="text-md font-semibold text-green-800 mb-2">Key Details</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">PAN Number</label>
                      <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-white">{selectedITRFlow.pan_number || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Assessment Year</label>
                      <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-white">{selectedITRFlow.asst_year || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Filing Type</label>
                      <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-white">{selectedITRFlow.filling_type || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Income Type</label>
                      <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-white">{selectedITRFlow.income_type || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowITRFlowModal(false);
                    setSelectedITRFlow(null);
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

      {/* Document Modal */}
      {showDocumentModal && selectedDocument && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-5xl shadow-lg rounded-md bg-white max-h-screen overflow-y-auto">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Document Preview</h3>
              <div className="w-full h-96 border border-gray-200 rounded overflow-hidden">
                <iframe
                  src={selectedDocument}
                  className="w-full h-full"
                  title="Document Preview"
                />
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowDocumentModal(false);
                    setSelectedDocument(null);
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

      {/* OTP Check Modal */}
      {showOtpCheckModal && selectedITRForOtp && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-lg max-h-xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">OTP Check for ITR #{selectedITRForOtp.id}</h3>
              <div className="space-y-4">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="otpChecked"
                    checked={otpCheckForm.otpChecked}
                    onChange={(e) => setOtpCheckForm({ ...otpCheckForm, otpChecked: e.target.checked })}
                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                  />
                  <label htmlFor="otpChecked" className="ml-2 block text-sm text-gray-900">
                    OTP check is done
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Upload Document (Optional)</label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      setOtpCheckForm({
                        ...otpCheckForm,
                        document: file,
                        documentUrl: file ? URL.createObjectURL(file) : null
                      });
                    }}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  {otpCheckForm.documentUrl && (
                    <iframe src={otpCheckForm.documentUrl} className="mt-2 w-[50%] h-64 border border-gray-300 rounded"></iframe>
                  )}
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowOtpCheckModal(false);
                    setSelectedITRForOtp(null);
                    setOtpCheckForm({ otpChecked: false, document: null });
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    if (!otpCheckForm.otpChecked) {
                      alert('Please confirm that OTP check is done');
                      return;
                    }

                    if (window.confirm('Does the ITR is completed?')) {
                      try {
                        await updateITRstatusAndOtp(selectedITRForOtp.id, otpCheckForm.document);
                        // Refresh ITRs list
                        const itrsData = await getITRs();
                        setItrs(itrsData);
                        setShowOtpCheckModal(false);
                        setSelectedITRForOtp(null);
                        setOtpCheckForm({ otpChecked: false, document: null });
                        alert('OTP check completed successfully');
                      } catch (error) {
                        console.error('Error updating OTP check:', error);
                        alert('Failed to complete OTP check');
                      }
                    }
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filled Document Modal */}
      {showFilledDocumentModal && selectedFilledDocument && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-5xl shadow-lg rounded-md bg-white max-h-screen overflow-y-auto">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Filled Document Preview</h3>
              <div className="w-full h-96 border border-gray-200 rounded overflow-hidden">
                <iframe
                  src={selectedFilledDocument}
                  className="w-full h-full"
                  title="Filled Document Preview"
                />
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowFilledDocumentModal(false);
                    setSelectedFilledDocument(null);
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

      {/* Recharge Modal */}
      {rechargeModalOpen && selectedWalletAgent && (
        <RechargeModal
          isOpen={rechargeModalOpen}
          onClose={() => {
            setRechargeModalOpen(false);
            setSelectedWalletAgent(null);
          }}
          agent={selectedWalletAgent}
          onRechargeSuccess={async () => {
            setRechargeModalOpen(false);
            setSelectedWalletAgent(null);
            // Refresh wallet list
            const walletsData = await getAllAgentWallets();
            // You may want to refetch or update local state here
          }}
        />
      )}

    </div>
  );
};

export default Superadmin;
