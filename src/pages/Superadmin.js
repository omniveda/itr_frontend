import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, PieChart, Pie, Cell } from 'recharts';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { getAgents, getSubadmins, getCAs, updateITRstatusAndOtp, getCustomers, getPayments, getDashboardStats, toggleAgentVerification, adjustAgentWallet, createSubadmin, updateSubadmin, deleteSubadmin, getSubadminPermissions, updateSubadminPermissions, getSubadminPassword, duplicateSubadmin, toggleSubadminStatus, toggleSubadminRejectPermission, createCA, updateCA, deleteCA, toggleCAStatus, updateAgent, getCustomerFormFields, updateCustomerFormField, getITRs, allotCustomersToSubadmin, removeCustomerAllotment, allotCustomersToCA, removeCustomerAllotmentFromCA, getCAPermissions, updateCAPermissions, getAgentPermissions, updateAgentPermissions, getSubadminAgentPermissions, updateSubadminAgentPermissions, getSubadminCustomerPermissions, updateSubadminCustomerPermissions, getCACustomerPermissions, updateCACustomerPermissions, updatefileCharge, assignCAtoITR, deleteITRDocument, uploadITRDocument, toggleAgentDownloadStatus, toggleCaRejectPermission, toggleCaHistoryPermission, rejectITR, getITRFlowHistory, getSubadminItrPermissions, toggleSubadminItrPermission, getITRHistory, undoRejectITR } from '../api/superadmin';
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
    const baseUrl = '/api/uploads';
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
  const [itrFlowHistory, setItrFlowHistory] = useState(null);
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
  const [subadminItrPermissions, setSubadminItrPermissions] = useState(null);
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [selectedForReject, setSelectedForReject] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectType, setRejectType] = useState('reason_only'); // 'reason_only' or 'reason_extra'
  const [extraCharge, setExtraCharge] = useState('');
  const [rejectChecked, setRejectChecked] = useState(false);
  const [subadminSearchQuery, setSubadminSearchQuery] = useState('');
  const [caSearchQuery, setCaSearchQuery] = useState('');
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [itrSearchQuery, setItrSearchQuery] = useState('');
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [itrHistoryData, setItrHistoryData] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [paymentSearchQuery, setPaymentSearchQuery] = useState('');
  const [paymentFilters, setPaymentFilters] = useState({ mobile: '', pan: '', agent: '', method: '' });
  const [revenueTab, setRevenueTab] = useState('daily');

  const filteredPayments = useMemo(() => {
    return payments.filter(payment => {
      const searchStr = `${payment.customer_name} ${payment.customer_pan} ${payment.customer_mobile} ${payment.agent_name}`.toLowerCase();
      const matchesSearch = searchStr.includes(paymentSearchQuery.toLowerCase());

      const matchesMobile = !paymentFilters.mobile || payment.customer_mobile?.includes(paymentFilters.mobile);
      const matchesPAN = !paymentFilters.pan || payment.customer_pan?.toLowerCase().includes(paymentFilters.pan.toLowerCase());
      const matchesAgent = !paymentFilters.agent || payment.agent_name?.toLowerCase().includes(paymentFilters.agent.toLowerCase());
      const matchesMethod = !paymentFilters.method || payment.payment_method === paymentFilters.method;
      return matchesSearch && matchesMobile && matchesPAN && matchesAgent && matchesMethod;
    });
  }, [payments, paymentSearchQuery, paymentFilters]);

  const revenueStats = useMemo(() => {
    const stats = {
      daily: [],
      weekly: [],
      monthly: [],
      yearly: [],
      methodDistribution: []
    };

    if (!payments.length) return stats;

    const now = new Date();

    // Daily (Last 7 days)
    const dailyMap = new Map();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      dailyMap.set(key, 0);
    }

    // Weekly (Last 4 weeks)
    const weeklyMap = new Map();
    for (let i = 3; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - (i * 7));
      // Get week start (Sunday)
      d.setDate(d.getDate() - d.getDay());
      const key = `Week ${d.getDate()}/${d.getMonth() + 1}`;
      weeklyMap.set(key, 0);
    }

    // Monthly (Last 12 months)
    const monthlyMap = new Map();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toLocaleString('default', { month: 'short', year: '2-digit' });
      monthlyMap.set(key, 0);
    }

    // Yearly (Last 5 years)
    const yearlyMap = new Map();
    for (let i = 4; i >= 0; i--) {
      const key = (now.getFullYear() - i).toString();
      yearlyMap.set(key, 0);
    }

    const methodMap = new Map();

    payments.forEach(p => {
      if (!p.paid) return;
      const amount = parseFloat(p.amount) || 0;
      const date = new Date(p.created_at);

      // Daily
      const dKey = date.toISOString().split('T')[0];
      if (dailyMap.has(dKey)) dailyMap.set(dKey, dailyMap.get(dKey) + amount);

      // Weekly
      const wD = new Date(date);
      wD.setDate(wD.getDate() - wD.getDay());
      const wKey = `Week ${wD.getDate()}/${wD.getMonth() + 1}`;
      if (weeklyMap.has(wKey)) weeklyMap.set(wKey, weeklyMap.get(wKey) + amount);

      // Monthly
      const mKey = date.toLocaleString('default', { month: 'short', year: '2-digit' });
      if (monthlyMap.has(mKey)) monthlyMap.set(mKey, monthlyMap.get(mKey) + amount);

      // Yearly
      const yKey = date.getFullYear().toString();
      if (yearlyMap.has(yKey)) yearlyMap.set(yKey, yearlyMap.get(yKey) + amount);

      // Method
      const method = p.payment_method || 'other';
      methodMap.set(method, (methodMap.get(method) || 0) + amount);
    });

    stats.daily = Array.from(dailyMap).map(([name, value]) => ({ name, value }));
    stats.weekly = Array.from(weeklyMap).map(([name, value]) => ({ name, value }));
    stats.monthly = Array.from(monthlyMap).map(([name, value]) => ({ name, value }));
    stats.yearly = Array.from(yearlyMap).map(([name, value]) => ({ name, value }));
    stats.methodDistribution = Array.from(methodMap).map(([name, value]) => ({ name, value }));

    return stats;
  }, [payments]);

  const dashboardAnalytics = useMemo(() => {
    const stats = {
      verification: {
        agents: [
          { name: 'Verified', value: agents.filter(a => a.isagent === 'verified').length },
          { name: 'Unverified', value: agents.filter(a => a.isagent !== 'verified').length }
        ],
        cas: [
          { name: 'Active', value: cas.filter(c => c.isca).length },
          { name: 'Inactive', value: cas.filter(c => !c.isca).length }
        ],
        subadmins: [
          { name: 'Active', value: subadmins.filter(s => s.issubadmin).length },
          { name: 'Inactive', value: subadmins.filter(s => !s.issubadmin).length }
        ],
        customers: [
          { name: 'Active', value: customers.length },
          { name: 'Inactive', value: 0 }
        ]
      },
      itrAY: [],
      itr2025Count: itrs.filter(i => i.asst_year === '2025-26').length,
      itrStatus: [
        { name: 'Pending', value: itrs.filter(i => i.status !== 'completed' && i.status !== 'rejected').length },
        { name: 'Completed', value: itrs.filter(i => i.status === 'completed').length },
        { name: 'Rejected', value: itrs.filter(i => i.status === 'rejected').length },
      ],
      revenueGrowth: revenueStats.monthly.slice(-6)
    };

    const ayMap = {};
    itrs.forEach(i => {
      const ay = i.asst_year || 'N/A';
      ayMap[ay] = (ayMap[ay] || 0) + 1;
    });
    stats.itrAY = Object.entries(ayMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.name.localeCompare(a.name));

    return stats;
  }, [agents, cas, subadmins, itrs, revenueStats, customers]);

  const reportsAnalytics = useMemo(() => {
    return {
      entityDistribution: [
        { name: 'Agents', value: agents.length, color: '#6366f1' },
        { name: 'Subadmins', value: subadmins.length, color: '#10b981' },
        { name: 'CAs', value: cas.length, color: '#8b5cf6' },
        { name: 'Customers', value: customers.length, color: '#f59e0b' },
      ],
      itrPerformance: [
        { name: 'Pending', count: dashboardStats.itrpending || 0 },
        { name: 'Completed', count: dashboardStats.itrcompleted || 0 },
      ],
      financialSummary: [
        { name: 'Payments', count: payments.length },
        { name: 'Revenue (k)', count: (dashboardStats.totalRevenue / 1000) || 0 },
      ]
    };
  }, [agents, subadmins, cas, customers, dashboardStats, payments]);

  const DashboardCard = ({ title, value, icon, color, onClick }) => (
    <div
      onClick={onClick}
      className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all cursor-pointer group flex items-center gap-6"
    >
      <div className={`${color} w-14 h-14 rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg group-hover:scale-110 transition-transform`}>
        {icon}
      </div>
      <div>
        <h4 className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">{title}</h4>
        <div className="text-3xl font-black text-gray-800">{value}</div>
      </div>
    </div>
  );

  const handleRejectITR = async () => {
    if (!rejectReason) {
      alert('Please provide a reason for rejection');
      return;
    }
    if (rejectType === 'reason_extra' && (!extraCharge || isNaN(extraCharge))) {
      alert('Please provide a valid extra charge amount');
      return;
    }
    if (!rejectChecked) {
      alert('Please confirm the rejection by checking the box');
      return;
    }

    try {
      await rejectITR(selectedForReject.id, rejectReason, rejectType === 'reason_extra' ? parseFloat(extraCharge) : null);
      // Refresh ITRs list
      const itrsData = await getITRs();
      setItrs(itrsData);
      setIsRejectOpen(false);
      setSelectedForReject(null);
      setRejectReason('');
      setRejectType('reason_only');
      setExtraCharge('');
      setRejectChecked(false);
      alert('ITR rejected successfully');
    } catch (error) {
      console.error('Error rejecting ITR:', error);
      alert('Failed to reject ITR');
    }
  };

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
    }
  };

  const ReportTable = ({ title, icon, data, columns, onViewAll }) => (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
      <div className="px-8 py-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 shadow-sm">
            <i className={`fas ${icon}`}></i>
          </div>
          <h3 className="text-lg font-black text-gray-800 tracking-tight">{title}</h3>
        </div>
        <button
          onClick={onViewAll}
          className="text-[10px] font-black text-indigo-600 hover:text-indigo-800 uppercase tracking-widest transition-colors"
        >
          View All
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-white">
              {columns.map((col, idx) => (
                <th key={idx} className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {data.map((row, rowIdx) => (
              <tr key={rowIdx} className="hover:bg-indigo-50/30 transition-colors group">
                {columns.map((col, colIdx) => (
                  <td key={colIdx} className="px-8 py-4 whitespace-nowrap">
                    {col.badge ? (
                      <span className={`px-3 py-1 text-[10px] font-black rounded-full uppercase tracking-widest ${(row[col.key] === 'verified' || row[col.key] === true || col.constant === 'Active')
                        ? 'bg-green-100 text-green-700'
                        : 'bg-amber-100 text-amber-700'
                        }`}>
                        {col.constant || (col.boolean ? (row[col.key] ? 'Active' : 'Inactive') : row[col.key])}
                      </span>
                    ) : col.currency ? (
                      <div className="text-sm font-bold text-gray-700 italic">₹{(row[col.key] || 0).toLocaleString()}</div>
                    ) : col.array ? (
                      <div className="flex flex-wrap gap-1">
                        {row[col.key]?.slice(0, 2).map((item, i) => (
                          <span key={i} className="px-1.5 py-0.5 bg-gray-100 rounded-[4px] text-[9px] font-bold text-gray-500">{item}</span>
                        ))}
                        {row[col.key]?.length > 2 && <span className="text-[9px] text-gray-400">+{row[col.key].length - 2}</span>}
                      </div>
                    ) : (
                      <div className={`text-sm ${col.bold ? 'font-black text-gray-800' : 'font-medium text-gray-500'}`}>
                        {row[col.key] || 'N/A'}
                      </div>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const PaymentHistoryModal = ({ isOpen, onClose, historyData, loading }) => {
    if (!isOpen) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
            <div>
              <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <i className="fas fa-history text-purple-600"></i>
                ITR Payment & Rejection History
              </h3>
              {historyData && (
                <p className="text-xs text-gray-500 mt-1">
                  ITR ID: #{historyData.itrDetails.itrId} | Asst. Year: {historyData.itrDetails.asst_year}
                </p>
              )}
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
              <i className="fas fa-times text-xl"></i>
            </button>
          </div>

          <div className="p-6 overflow-y-auto flex-1 bg-white">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-10">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600 mb-4"></div>
                <p className="text-gray-500">Loading history...</p>
              </div>
            ) : historyData && historyData.history.length > 0 ? (
              <div className="relative">
                {/* Timeline vertical line */}
                <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-gray-200"></div>

                <div className="space-y-8">
                  {historyData.history.map((item, idx) => (
                    <div key={idx} className="relative pl-10">
                      {/* Timeline dot */}
                      <div className={`absolute left-0 w-8 h-8 rounded-full flex items-center justify-center z-10 -ml-0
                        ${item.type === 'payment' ? 'bg-green-100' : 'bg-red-100'}`}>
                        <i className={`fas ${item.type === 'payment' ? 'fa-wallet text-green-600' : 'fa-exclamation-circle text-red-600'} text-xs`}></i>
                      </div>

                      <div className={`p-4 rounded-lg border shadow-sm
                        ${item.type === 'payment' ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
                        <div className="flex justify-between items-start mb-2">
                          <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded-full
                            ${item.type === 'payment' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
                            {item.type === 'payment' ? (item.amount > 0 ? 'Payment Received' : 'Payment Status') : 'Rejection Recorded'}
                          </span>
                          <span className="text-xs text-gray-500">
                            {new Date(item.created_at).toLocaleString()}
                          </span>
                        </div>

                        {item.type === 'payment' ? (
                          <div className="space-y-1">
                            <div className="flex justify-between">
                              <span className="text-sm font-semibold text-gray-700">Amount:</span>
                              <span className="text-sm font-bold text-green-700">₹{item.amount}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-sm text-gray-600">Method:</span>
                              <span className="text-sm font-medium text-gray-700 capitalize">{item.payment_method}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-sm text-gray-600">Status:</span>
                              <span className={`text-sm font-bold ${item.paid ? 'text-green-600' : 'text-red-600'}`}>
                                {item.paid ? 'Success' : 'Pending'}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-sm font-semibold text-gray-700">Rejected by:</span>
                              <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-gray-200 text-gray-700">
                                {item.rejected_by_type === 'subadmin' ? 'Subadmin' : 'CA'}
                              </span>
                            </div>
                            <div>
                              <span className="text-sm font-semibold text-gray-700 block mb-1">Reason:</span>
                              <p className="text-sm text-gray-600 bg-white p-2 rounded border border-red-50 italic">
                                "{item.reason}"
                              </p>
                            </div>
                            {item.extra_charge && (
                              <div className="flex justify-between items-center bg-red-100 px-3 py-1 rounded">
                                <span className="text-xs font-bold text-red-700 uppercase tracking-wider">Extra Charge Set:</span>
                                <span className="text-sm font-bold text-red-700">₹{item.extra_charge}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-10">
                <i className="fas fa-info-circle text-4xl text-gray-300 mb-4"></i>
                <p className="text-gray-500">No payment or rejection history found for this ITR.</p>
              </div>
            )}
          </div>

          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end">
            <button onClick={onClose} className="px-6 py-2 bg-purple-600 text-white font-bold rounded-lg hover:bg-purple-700 transition-colors shadow-md">
              Close
            </button>
          </div>
        </div>
      </div>
    );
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

  const handleViewSubadmin = async (subadmin) => {
    setSelectedSubadminForView(subadmin);
    setShowSubadminViewModal(true);
    try {
      const permissions = await getSubadminItrPermissions(subadmin.id);
      setSubadminItrPermissions(permissions);
    } catch (error) {
      console.error('Error fetching ITR permissions:', error);
    }
  };

  const handleToggleItrPermission = async (subadminId, field) => {
    try {
      const updatedPermissions = await toggleSubadminItrPermission(subadminId, field);
      setSubadminItrPermissions(updatedPermissions);
    } catch (error) {
      console.error('Error toggling ITR permission:', error);
      alert('Failed to update permission');
    }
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
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 bg-gray-50/30">
      <div className="flex flex-col gap-10">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-black text-gray-900 leading-tight">Superadmin Dashboard</h1>
            <p className="text-gray-500 font-medium">System-wide performance and user analytics overview.</p>
          </div>
          <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span className="text-xs font-bold text-gray-600 uppercase tracking-widest">System Online</span>
          </div>
        </div>

        {/* Top Highlight Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <DashboardCard
            title="Total Agents"
            value={agents.length}
            icon={<i className="fas fa-users"></i>}
            color="bg-gradient-to-br from-blue-500 to-indigo-600"
            onClick={() => setActiveSection('agents')}
          />
          <DashboardCard
            title="Active Subadmins"
            value={subadmins.filter(s => s.issubadmin).length}
            icon={<i className="fas fa-user-shield"></i>}
            color="bg-gradient-to-br from-green-500 to-emerald-600"
            onClick={() => setActiveSection('subadmins')}
          />
          <DashboardCard
            title="Chartered Accountants"
            value={cas.length}
            icon={<i className="fas fa-user-tie"></i>}
            color="bg-gradient-to-br from-purple-500 to-violet-600"
            onClick={() => setActiveSection('cas')}
          />
          <DashboardCard
            title="Total ITR Cases"
            value={itrs.length}
            icon={<i className="fas fa-file-invoice-dollar"></i>}
            color="bg-gradient-to-br from-amber-500 to-orange-600"
            onClick={() => setActiveSection('itr')}
          />
        </div>

        {/* Analytics Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ITR Breakdown */}
          <div className="lg:col-span-2 bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-10">
              <h3 className="text-xl font-bold text-gray-800">ITR Performance Metrics</h3>
              <div className="flex gap-2">
                <span className="flex items-center gap-1.5 text-[10px] font-bold text-gray-400 uppercase">
                  <span className="w-2 h-2 rounded-full bg-indigo-500"></span> Status Breakdown
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 h-80">
              <div className="h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboardAnalytics.itrStatus}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '15px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={40}>
                      {dashboardAnalytics.itrStatus.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.name === 'Completed' ? '#10b981' : entry.name === 'Rejected' ? '#ef4444' : '#6366f1'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={dashboardAnalytics.itrAY}
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {dashboardAnalytics.itrAY.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '15px' }} />
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* User Verification Pie Charts */}
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-col">
            <h3 className="text-xl font-bold text-gray-800 mb-2">User Verifications</h3>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-8">Verification split by Role</p>

            <div className="flex-1 grid grid-cols-1 gap-6 overflow-y-auto pr-2">
              {Object.entries(dashboardAnalytics.verification).map(([role, data]) => (
                <div key={role} className="flex flex-col border-b border-gray-50 pb-4 last:border-0">
                  <div className="flex justify-between items-center mb-2 px-2">
                    <span className="text-sm font-bold text-gray-700 capitalize">{role}</span>
                    <span className="text-xs font-bold text-indigo-600">{(data[0].value / (data[0].value + data[1].value) * 100 || 0).toFixed(0)}% Verified</span>
                  </div>
                  <div className="h-24">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data}
                          innerRadius={25}
                          outerRadius={40}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          <Cell fill="#10b981" />
                          <Cell fill="#f1f5f9" />
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: '10px', fontSize: '10px' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Management Quick Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Manage Wallets', icon: 'fa-wallet', section: 'wallets', color: 'hover:bg-amber-600 bg-amber-500' },
            { label: 'System Settings', icon: 'fa-cog', section: 'settings', color: 'hover:bg-gray-700 bg-gray-600' },
            { label: 'Communications', icon: 'fa-envelope', section: 'messages', color: 'hover:bg-indigo-600 bg-indigo-500' },
            { label: 'Revenue Logs', icon: 'fa-chart-line', section: 'payments', color: 'hover:bg-purple-600 bg-purple-500' },
          ].map((link, idx) => (
            <button
              key={idx}
              onClick={() => handleSectionChange(link.section)}
              className={`${link.color} text-white p-4 rounded-2xl flex items-center justify-between group transition-all transform hover:-translate-y-1 shadow-lg`}
            >
              <div className="flex items-center gap-3">
                <i className={`fas ${link.icon} text-lg`}></i>
                <span className="font-bold text-sm tracking-tight">{link.label}</span>
              </div>
              <i className="fas fa-chevron-right text-xs opacity-0 group-hover:opacity-100 transition-opacity"></i>
            </button>
          ))}
        </div>

        {/* Recent Activity Mini-Tables */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Recent ITRs */}
          <div className="xl:col-span-2 bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-8 py-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
              <h3 className="text-lg font-black text-gray-800">Recent ITR Applications</h3>
              <button onClick={() => setActiveSection('itr')} className="text-xs font-black text-indigo-600 hover:text-indigo-800 uppercase tracking-widest">View All</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-white">
                    <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">ID</th>
                    <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Customer</th>
                    <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">AY</th>
                    <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</th>
                    <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {itrs.slice(0, 6).map((itr) => (
                    <tr key={itr.id} className="hover:bg-indigo-50/30 transition-colors group">
                      <td className="px-8 py-4 whitespace-nowrap text-sm font-bold text-gray-800">#{itr.id}</td>
                      <td className="px-8 py-4 whitespace-nowrap">
                        <div className="text-sm font-bold text-gray-700">{itr.customer_name || 'N/A'}</div>
                        <div className="text-[10px] text-gray-400 font-medium">Agent ID: {itr.agent_id}</div>
                      </td>
                      <td className="px-8 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 bg-gray-100 rounded text-[10px] font-black text-gray-600">{itr.asst_year}</span>
                      </td>
                      <td className="px-8 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 text-[10px] font-black rounded-full uppercase tracking-widest ${itr.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                          {itr.status || 'Pending'}
                        </span>
                      </td>
                      <td className="px-8 py-4 whitespace-nowrap text-[11px] font-bold text-gray-500">
                        {new Date(itr.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* User Status Summary */}
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
            <div className="px-8 py-6 border-b border-gray-50 bg-gray-50/50">
              <h3 className="text-lg font-black text-gray-800">Quick Stats</h3>
            </div>
            <div className="p-8 flex flex-col gap-6">
              {[
                { label: 'Verified Agents', count: dashboardAnalytics.verification.agents[0].value, total: agents.length, color: 'bg-indigo-600' },
                { label: 'Active Subadmins', count: dashboardAnalytics.verification.subadmins[0].value, total: subadmins.length, color: 'bg-green-600' },
                { label: 'Active CAs', count: dashboardAnalytics.verification.cas[0].value, total: cas.length, color: 'bg-purple-600' },
              ].map((stat, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between text-xs font-black uppercase tracking-widest">
                    <span className="text-gray-500">{stat.label}</span>
                    <span className="text-gray-800">{stat.count}/{stat.total}</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`${stat.color} h-full transition-all duration-1000`}
                      style={{ width: `${(stat.count / stat.total) * 100 || 0}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-auto p-8 border-t border-gray-50">
              <div className="flex items-center gap-4 text-xs font-black text-gray-400 uppercase tracking-widest mb-4">
                <i className="fas fa-info-circle"></i>
                System Utilization
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-blue-50 p-4 rounded-2xl">
                  <div className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1">Success Rate</div>
                  <div className="text-xl font-black text-blue-900">{(itrs.filter(i => i.status === 'completed').length / (itrs.length || 1) * 100).toFixed(1)}%</div>
                </div>
                <div className="bg-amber-50 p-4 rounded-2xl">
                  <div className="text-[10px] font-bold text-amber-400 uppercase tracking-widest mb-1">Avg Load</div>
                  <div className="text-xl font-black text-amber-900">High</div>
                </div>
              </div>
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
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                  <div className="text-white text-sm">Total Agents</div>
                  <div className="text-3xl font-bold text-white mb-1">{agents.length}</div>
                </div>
                <div
                  role="button"
                  aria-pressed={agentFilter === 'verified'}
                  onClick={() => setAgentFilter('verified')}
                  className={`bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${agentFilter === 'verified' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                  <div className="text-white text-sm">Verified Agents</div>
                  <div className="text-3xl font-bold text-white mb-1">{verifiedCount}</div>
                </div>
                <div
                  role="button"
                  aria-pressed={agentFilter === 'unverified'}
                  onClick={() => setAgentFilter('unverified')}
                  className={`bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${agentFilter === 'unverified' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                  <div className="text-white text-sm">Unverified Agents</div>
                  <div className="text-3xl font-bold text-white mb-1">{unverifiedCount}</div>
                </div>
                <div className="bg-red-700 flex items-center px-2 gap-2 rounded-sm shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl" onClick={() => { navigate("/superadmin/wallets") }}>
                  <div className="text-4xl mb-1 bg-red-300 bg-clip-text text-transparent"></div>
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
                <div className="">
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
        <div className="flex items-end justify-center min-h-screen lg:pt-8 pt-4 lg:pl-[10rem]  px-4 pb-20 text-center sm:block sm:p-0">
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setShowSubadminViewModal(false)}></div>
          <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
          <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full lg:max-w-5xl">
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
                      <div className='flex gap-4'>
                        <div className='bg-gray-50 p-2 flex flex-col w-[30%] gap-2'>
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
                        </div>
                        <div className="p-2 flex flex-col w-[70%] bg-gray-50 gap-2">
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
                        </div></div>

                      <div className="mt-6 border-t pt-4">
                        <h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                          <i className="fas fa-shield-alt text-blue-600"></i>
                          Detailed ITR Flow Permissions
                        </h4>
                        {!subadminItrPermissions ? (
                          <div className="flex justify-center p-4">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                          </div>
                        ) : (
                          <div className="overflow-x-auto border rounded-lg">
                            <table className="min-w-full divide-y divide-gray-200">
                              <thead className="bg-gray-50">
                                <tr>
                                  <th className="px-3 py-2 text-left text-[10px] font-bold text-gray-500 uppercase">Sub-ID</th>
                                  <th className="px-3 py-2 text-left text-[10px] font-bold text-gray-500 uppercase">Name</th>
                                  {['pending', 'in_progress', 'e_verification', 'completed', 'rejected', 'flow', 'ca_change', 'recharge_not', 'itr_history'].map(field => (
                                    <th key={field} className="px-2 py-2 text-center text-[10px] font-bold text-gray-500 uppercase whitespace-nowrap">
                                      {field.replace('_', ' ').replace('not', 'notif')}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="bg-white divide-y divide-gray-200">
                                <tr className="hover:bg-gray-50 transition-colors">
                                  <td className="px-3 py-3 whitespace-nowrap text-xs font-semibold text-gray-900">
                                    #{selectedSubadminForView.id}
                                  </td>
                                  <td className="px-3 py-3 whitespace-nowrap text-xs text-gray-600">
                                    {selectedSubadminForView.username}
                                  </td>
                                  {['pending', 'in_progress', 'e_verification', 'completed', 'rejected', 'flow', 'ca_change', 'recharge_not', 'itr_history'].map((field) => (
                                    <td key={field} className="px-2 py-3 text-center whitespace-nowrap">
                                      <button
                                        onClick={() => handleToggleItrPermission(selectedSubadminForView.id, field)}
                                        className={`w-10 h-5 flex items-center rounded-full p-1 transition-all duration-200 ease-in-out mx-auto ${subadminItrPermissions[field] ? 'bg-green-500' : 'bg-red-400'
                                          }`}
                                      >
                                        <div
                                          className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${subadminItrPermissions[field] ? 'translate-x-5' : 'translate-x-0'
                                            }`}
                                        />
                                      </button>
                                    </td>
                                  ))}
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        )}
                        <p className="mt-2 text-[10px] text-gray-500 italic">
                          * Toggling these will immediately affect the subadmin's visibility and actions for corresponding ITR statuses.
                        </p>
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
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900">All Subadmins</h3>
              <div className="flex flex-1 max-w-md relative group">
                <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors"></i>
                <input
                  type="text"
                  placeholder="Search subadmins by username..."
                  className="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-gray-400 font-medium"
                  value={subadminSearchQuery}
                  onChange={(e) => setSubadminSearchQuery(e.target.value)}
                />
              </div>
              <div className='flex'>
                <button
                  onClick={openCreateModal}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-md hover:shadow-xl transition-all active:scale-95 flex items-center gap-2"
                >
                  <i className="fas fa-plus"></i>
                  Create Subadmin
                </button>
              </div>
            </div>
            {loading ? (
              <div className="flex flex-col items-center justify-center py-10">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mb-4"></div>
                <p className="text-gray-500 font-medium">Loading subadmins...</p>
              </div>
            ) : subadmins.length === 0 ? (
              <p className="text-center py-10 text-gray-500 italic">No subadmins found.</p>
            ) : (
              <div className="">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Username</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {subadmins
                      .filter(s => s.username?.toLowerCase().includes(subadminSearchQuery.toLowerCase()))
                      .map((subadmin) => (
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

                        <div className="flex items-center justify-between mt-4">
                          <span className="text-sm font-medium text-gray-700">History Permission: <span className={selectedCAForView.history ? 'text-green-600' : 'text-red-600'}>{selectedCAForView.history ? 'Enabled' : 'Disabled'}</span></span>
                          <button
                            onClick={async () => {
                              try {
                                await toggleCaHistoryPermission(selectedCAForView.id);
                                // Refresh CA list and update view
                                const casData = await getCAs();
                                setCas(casData);
                                const updatedCA = casData.find(c => c.id === selectedCAForView.id);
                                if (updatedCA) setSelectedCAForView(updatedCA);
                                alert(`History permission ${updatedCA?.history ? 'enabled' : 'disabled'}`);
                              } catch (error) {
                                console.error('Error toggling history permission:', error);
                                alert('Failed to toggle history permission');
                              }
                            }}
                            className={`inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 text-base font-medium sm:text-sm ${selectedCAForView.history ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-green-50 text-green-700 hover:bg-green-100'}`}
                          >
                            {selectedCAForView.history ? 'Disable' : 'Enable'}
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
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900">All Charted Accountants</h3>
              <div className="flex flex-1 max-w-md relative group">
                <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-purple-500 transition-colors"></i>
                <input
                  type="text"
                  placeholder="Search CAs by name or username..."
                  className="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all placeholder:text-gray-400 font-medium"
                  value={caSearchQuery}
                  onChange={(e) => setCaSearchQuery(e.target.value)}
                />
              </div>
              <button
                onClick={openCreateCAModal}
                className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-md hover:shadow-xl transition-all active:scale-95 flex items-center gap-2"
              >
                <i className="fas fa-plus"></i>
                Create CA
              </button>
            </div>
            {loading ? (
              <div className="flex flex-col items-center justify-center py-10">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600 mb-4"></div>
                <p className="text-gray-500 font-medium">Loading CAs...</p>
              </div>
            ) : cas.length === 0 ? (
              <p className="text-center py-10 text-gray-500 italic">No CAs found.</p>
            ) : (
              <div className="">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Name</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Username</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-50">
                    {cas
                      .filter(ca =>
                        ca.name?.toLowerCase().includes(caSearchQuery.toLowerCase()) ||
                        ca.username?.toLowerCase().includes(caSearchQuery.toLowerCase())
                      )
                      .map((ca) => (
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
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900">All Customers</h3>
              <div className="flex flex-1 max-w-md relative group">
                <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors"></i>
                <input
                  type="text"
                  placeholder="Search by name, email, mobile or PAN..."
                  className="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all placeholder:text-gray-400 font-medium"
                  value={customerSearchQuery}
                  onChange={(e) => setCustomerSearchQuery(e.target.value)}
                />
              </div>
            </div>
            {loading ? (
              <div className="flex flex-col items-center justify-center py-10">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mb-4"></div>
                <p className="text-gray-500 font-medium">Loading customers...</p>
              </div>
            ) : customers.length === 0 ? (
              <p className="text-center py-10 text-gray-500 italic">No customers found.</p>
            ) : (
              <div className="">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Name</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Mobile</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Email</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-50">
                    {customers
                      .filter(c =>
                        c.name?.toLowerCase().includes(customerSearchQuery.toLowerCase()) ||
                        c.mail_id?.toLowerCase().includes(customerSearchQuery.toLowerCase()) ||
                        c.mobile_no?.toString().includes(customerSearchQuery) ||
                        c.pan_number?.toLowerCase().includes(customerSearchQuery.toLowerCase())
                      )
                      .map((customer) => (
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

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

  const renderPayments = () => (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-4 sm:px-0">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Payment Analytics & Management</h2>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
              <h3 className="text-lg font-semibold text-gray-800">Revenue Trends</h3>
              <div className="flex p-1 bg-gray-100 rounded-xl">
                {['daily', 'weekly', 'monthly', 'yearly'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setRevenueTab(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all uppercase ${revenueTab === tab ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ height: '300px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueStats[revenueTab]} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#8884d8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    formatter={(value) => [`₹${value.toLocaleString()}`, 'Revenue']}
                  />
                  <Area type="monotone" dataKey="value" stroke="#8884d8" fillOpacity={1} fill="url(#revenueGradient)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col">
            <h3 className="text-lg font-semibold mb-6 text-gray-800">Payment Methods</h3>
            <div style={{ height: '300px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={revenueStats.methodDistribution}
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    animationBegin={0}
                    animationDuration={1500}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {revenueStats.methodDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    formatter={(value) => [`₹${value.toLocaleString()}`, 'Total']}
                  />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col gap-4 mb-8">
          {/* Global Search Bar */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="bg-indigo-50 p-2.5 rounded-xl text-indigo-600">
              <i className="fas fa-search text-lg"></i>
            </div>
            <div className="flex-1">
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Global Transaction Search</label>
              <input
                type="text"
                placeholder="Search by customer name, PAN, mobile or agent name..."
                className="w-full bg-transparent text-gray-800 font-bold placeholder:text-gray-300 outline-none text-base"
                value={paymentSearchQuery}
                onChange={(e) => setPaymentSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Advanced Filters */}
          <div className="bg-gray-50/50 p-5 rounded-2xl border border-gray-100">
            <div className="flex items-center gap-2 mb-4">
              <i className="fas fa-filter text-xs text-gray-400"></i>
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Advanced Filters</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-600">Filter by PAN</label>
                <div className="relative">
                  <i className="fas fa-id-card absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs"></i>
                  <input
                    type="text"
                    placeholder="Enter PAN Number"
                    className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium"
                    value={paymentFilters.pan}
                    onChange={(e) => setPaymentFilters({ ...paymentFilters, pan: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-600">Filter by Mobile</label>
                <div className="relative">
                  <i className="fas fa-mobile-alt absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs"></i>
                  <input
                    type="text"
                    placeholder="Enter Mobile Phone"
                    className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium"
                    value={paymentFilters.mobile}
                    onChange={(e) => setPaymentFilters({ ...paymentFilters, mobile: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-600">Filter by Agent</label>
                <div className="relative">
                  <i className="fas fa-user-tie absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs"></i>
                  <input
                    type="text"
                    placeholder="Search Agent Name"
                    className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium"
                    value={paymentFilters.agent}
                    onChange={(e) => setPaymentFilters({ ...paymentFilters, agent: e.target.value })}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900">Payments List</h3>
              <span className="text-sm text-gray-500">Showing {filteredPayments.length} results</span>
            </div>
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                <span className="ml-3 text-gray-600">Loading payments...</span>
              </div>
            ) : filteredPayments.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500">No payments found matching your criteria.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PAN / Mobile</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Agent</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredPayments.map((payment, index) => (
                      <tr key={payment.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{index + 1}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-semibold text-gray-900">{payment.customer_name}</div>
                          <div className="text-xs text-gray-500">ID: {payment.customer_id}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{payment.customer_pan || 'N/A'}</div>
                          <div className="text-xs text-gray-500">{payment.customer_mobile || 'N/A'}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{payment.agent_name}</div>
                          <div className="text-xs text-gray-500">ID: {payment.agent_id}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div className="font-bold">₹{payment.amount}</div>
                          <div className="text-xs text-gray-400 capitalize">{payment.payment_method}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${payment.paid ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                            {payment.paid ? 'Paid' : 'Pending'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(payment.created_at).toLocaleDateString()}<br />
                          {new Date(payment.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => handleViewPayment(payment)}
                            className="bg-indigo-50 text-indigo-600 hover:bg-indigo-100 px-3 py-1 rounded-md transition-colors"
                          >
                            Details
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
    <div className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8 bg-gray-50/30">
      <div className="flex flex-col gap-12">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-end gap-6">
          <div>
            <h1 className="text-4xl font-black text-gray-900 tracking-tight mb-2">Detailed Reports & Analytics</h1>
            <p className="text-gray-500 font-medium text-lg">A comprehensive overview of system entities, financial status, and user activity.</p>
          </div>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-6 py-3 bg-white border border-gray-200 rounded-2xl text-sm font-bold text-gray-700 shadow-sm hover:shadow-md transition-all active:scale-95"
          >
            <i className="fas fa-print"></i>
            Export PDF
          </button>
        </div>

        {/* Top-Level Summary Analytics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <DashboardCard title="Total Agents" value={agents.length} icon={<i className="fas fa-users-cog"></i>} color="bg-indigo-500" />
          <DashboardCard title="Total Subadmins" value={subadmins.length} icon={<i className="fas fa-user-shield"></i>} color="bg-emerald-500" />
          <DashboardCard title="Total CAs" value={cas.length} icon={<i className="fas fa-user-tie"></i>} color="bg-violet-500" />
          <DashboardCard title="Total Customers" value={customers.length} icon={<i className="fas fa-users"></i>} color="bg-amber-500" />
          <DashboardCard title="Total Payments" value={payments.length} icon={<i className="fas fa-credit-card"></i>} color="bg-rose-500" />
          <DashboardCard title="Total Revenue" value={`₹${(dashboardStats.totalRevenue || 0).toLocaleString()}`} icon={<i className="fas fa-wallet"></i>} color="bg-sky-500" />
          <DashboardCard title="ITR Pending" value={dashboardStats.itrpending || 0} icon={<i className="fas fa-clock"></i>} color="bg-orange-500" />
          <DashboardCard title="ITR Completed" value={dashboardStats.itrcompleted || 0} icon={<i className="fas fa-check-circle"></i>} color="bg-green-500" />
        </div>

        {/* Advanced Data Visualization */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Entity Distribution Bar Chart */}
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-col h-[400px]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">Entity Distribution</h3>
              <i className="fas fa-chart-bar text-gray-300"></i>
            </div>
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reportsAnalytics.entityDistribution} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    cursor={{ fill: '#f8fafc' }}
                  />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={45}>
                    {reportsAnalytics.entityDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* ITR Performance Overview */}
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-col h-[400px]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">Operational Performance</h3>
              <i className="fas fa-tachometer-alt text-gray-300"></i>
            </div>
            <div className="grid grid-cols-2 gap-4 flex-1">
              <div className="flex flex-col gap-4">
                <div className="bg-indigo-50/50 p-6 rounded-2xl border border-indigo-100/50">
                  <div className="text-xs font-black text-indigo-400 uppercase tracking-widest mb-1">Queue Status</div>
                  <div className="text-2xl font-black text-indigo-900">{dashboardStats.itrpending || 0} Pending</div>
                </div>
                <div className="bg-emerald-50/50 p-6 rounded-2xl border border-emerald-100/50">
                  <div className="text-xs font-black text-emerald-400 uppercase tracking-widest mb-1">Completion Rate</div>
                  <div className="text-2xl font-black text-emerald-900">{((dashboardStats.itrcompleted / (dashboardStats.itrpending + dashboardStats.itrcompleted || 1)) * 100).toFixed(1)}%</div>
                </div>
              </div>
              <div className="h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Pending', value: dashboardStats.itrpending || 0 },
                        { name: 'Completed', value: dashboardStats.itrcompleted || 0 }
                      ]}
                      innerRadius={50}
                      outerRadius={70}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      <Cell fill="#fcd34d" />
                      <Cell fill="#10b981" />
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '15px' }} />
                    <Legend verticalAlign="bottom" align="center" iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Report Tables */}
        <div className="space-y-12">
          {/* Section: User Overviews */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-10">
            {/* Recent Agents */}
            <ReportTable
              title="Agents Performance Overview"
              icon="fa-users-cog"
              data={agents.slice(0, 5)}
              columns={[
                { header: 'Agent Name', key: 'name', bold: true },
                { header: 'Mobile', key: 'mobile_no' },
                { header: 'Status', key: 'isagent', badge: true },
                { header: 'W. Balance', key: 'wbalance', currency: true }
              ]}
              onViewAll={() => setActiveSection('agents')}
            />

            {/* Recent Subadmins */}
            <ReportTable
              title="Subadmins Activity"
              icon="fa-user-shield"
              data={subadmins.slice(0, 5)}
              columns={[
                { header: 'Username', key: 'username', bold: true },
                { header: 'Permissions', key: 'permissions', array: true },
                { header: 'Status', key: 'status', constant: 'Active', badge: true }
              ]}
              onViewAll={() => setActiveSection('subadmins')}
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-10">
            {/* Recent CAs */}
            <ReportTable
              title="CA Operational Status"
              icon="fa-user-tie"
              data={cas.slice(0, 5)}
              columns={[
                { header: 'CA Name', key: 'name', bold: true },
                { header: 'Email', key: 'email' },
                { header: 'Status', key: 'isca', boolean: true, badge: true }
              ]}
              onViewAll={() => setActiveSection('cas')}
            />

            {/* Recent Customers */}
            <ReportTable
              title="Recent Customer Influx"
              icon="fa-users"
              data={customers.slice(0, 5)}
              columns={[
                { header: 'Customer', key: 'name', bold: true },
                { header: 'Mobile', key: 'mobile_no' },
                { header: 'Filing Type', key: 'filling_type' }
              ]}
              onViewAll={() => setActiveSection('customers')}
            />
          </div>

          {/* Large Transactional Overview */}
          <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-10 py-8 border-b border-gray-50 flex justify-between items-center bg-gray-50/30">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-rose-500 rounded-2xl flex items-center justify-center text-white text-xl shadow-lg ring-4 ring-rose-50">
                  <i className="fas fa-donate"></i>
                </div>
                <div>
                  <h3 className="text-2xl font-black text-gray-800 tracking-tight">Financial Transaction Log</h3>
                  <p className="text-sm font-medium text-gray-400">Real-time payment and revenue tracking across the platform.</p>
                </div>
              </div>
              <button
                onClick={() => setActiveSection('payments')}
                className="px-6 py-2 bg-rose-500 text-white rounded-xl text-sm font-black hover:bg-rose-600 transition-all shadow-lg shadow-rose-200 active:scale-95"
              >
                Full Ledger
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-white">
                    <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Transaction ID</th>
                    <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Customer Details</th>
                    <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Amount</th>
                    <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Method</th>
                    <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Status</th>
                    <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50/50">
                  {payments.slice(0, 8).map((p) => (
                    <tr key={p.id} className="hover:bg-rose-50/20 transition-colors group">
                      <td className="px-10 py-6 whitespace-nowrap">
                        <span className="px-3 py-1.5 bg-gray-100 rounded-lg text-xs font-black text-gray-600">#{p.id}</span>
                      </td>
                      <td className="px-10 py-6 whitespace-nowrap">
                        <div className="text-sm font-black text-gray-800">{p.customer_name || 'Anonymous'}</div>
                        <div className="text-xs font-bold text-gray-400">PAN: {p.pan_number || 'N/A'}</div>
                      </td>
                      <td className="px-10 py-6 whitespace-nowrap">
                        <div className="text-sm font-black text-gray-900 italic">₹{(p.amount || 0).toLocaleString()}</div>
                      </td>
                      <td className="px-10 py-6 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <i className={`fas ${p.payment_method === 'online' ? 'fa-globe' : 'fa-money-bill-wave'} text-xs text-gray-300`}></i>
                          <span className="text-xs font-bold text-gray-600 capitalize">{p.payment_method || 'Other'}</span>
                        </div>
                      </td>
                      <td className="px-10 py-6 whitespace-nowrap">
                        <span className={`px-4 py-2 text-[10px] font-black rounded-full uppercase tracking-widest shadow-sm ${p.paid ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                          {p.paid ? 'Confirmed' : 'Pending Verification'}
                        </span>
                      </td>
                      <td className="px-10 py-6 whitespace-nowrap text-xs font-bold text-gray-500">
                        {new Date(p.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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

  const handleUndoReject = async (itrId) => {
    if (!window.confirm('Are you sure you want to cancel this rejection and set it back to Pending?')) {
      return;
    }
    try {
      const response = await undoRejectITR(itrId);
      alert(response.message || 'Rejection cancelled successfully');
      // Refresh ITRs list
      const itrsData = await getITRs();
      setItrs(itrsData);
    } catch (error) {
      console.error('Error undoing rejection:', error);
      alert('Failed to cancel rejection');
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

  const handleViewITRFlow = async (itr) => {
    setSelectedITRFlow(itr);
    try {
      const history = await getITRFlowHistory(itr.id);
      setItrFlowHistory(history);
    } catch (error) {
      console.error('Error fetching ITR flow history:', error);
      setItrFlowHistory(null);
    }
    setShowITRFlowModal(true);
  };

  const handleViewHistory = async (itr) => {
    setSelectedITR(itr);
    setLoadingHistory(true);
    setShowHistoryModal(true);
    try {
      const history = await getITRHistory(itr.id);
      setItrHistoryData(history);
    } catch (error) {
      console.error('Error fetching ITR history:', error);
      alert('Failed to fetch ITR history');
      setShowHistoryModal(false);
    } finally {
      setLoadingHistory(false);
    }
  };

  const renderITR = () => {
    const normalize = (s) => (s || '').toLowerCase();
    const completedCount = itrs.filter(i => normalize(i.status) === 'completed').length;
    const inProgressCount = itrs.filter(i => normalize(i.status).includes('progress')).length;
    const eVerificationCount = itrs.filter(i => normalize(i.status) === 'e-verification').length;
    const rejectedCount = itrs.filter(i => normalize(i.status) === 'rejected').length;
    const pendingCount = itrs.length - completedCount - inProgressCount - eVerificationCount - rejectedCount;
    const FilledCount = itrs.filter(i => normalize(i.status) === 'filled').length;

    const filteredItrs = itrs.filter(itr => {
      const s = normalize(itr.status);
      const query = itrSearchQuery.toLowerCase();

      const matchesFilter = (
        itrFilter === 'all' ||
        (itrFilter === 'completed' && s === 'completed') ||
        (itrFilter === 'inprogress' && s.includes('progress')) ||
        (itrFilter === 'e-verification' && s === 'e-verification') ||
        (itrFilter === 'pending' && s === 'pending') ||
        (itrFilter === 'Filled' && s === 'filled') ||
        (itrFilter === 'rejected' && s === 'rejected')
      );

      const matchesSearch = (
        itr.customer_name?.toLowerCase().includes(query) ||
        itr.pan_number?.toLowerCase().includes(query) ||
        itr.mobile_no?.toString().includes(query) ||
        itr.id?.toString().includes(query)
      );

      return matchesFilter && matchesSearch;
    });
    return (
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                <div className="flex items-center gap-4">
                  <h3 className="text-lg leading-6 font-medium text-gray-900">All ITRs</h3>
                  <div className="flex flex-1 max-w-sm relative group">
                    <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#7A306D] transition-colors"></i>
                    <input
                      type="text"
                      placeholder="Search by name, PAN, mobile, ID..."
                      className="w-full pl-11 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7A306D] transition-all placeholder:text-gray-400 font-medium"
                      value={itrSearchQuery}
                      onChange={(e) => setItrSearchQuery(e.target.value)}
                    />
                  </div>
                </div>
                <div
                  role="button"
                  aria-pressed={itrFilter === 'all'}
                  onClick={() => setItrFilter('all')}
                  className={`bg-[#7A306D] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${itrFilter === 'all' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                  <div className="text-white text-sm">Total ITR</div>
                  <div className="text-3xl font-bold text-white mb-1">{itrs.length}</div>
                </div>
                <div
                  role="button"
                  aria-pressed={itrFilter === 'inprogress'}
                  onClick={() => setItrFilter('inprogress')}
                  className={`bg-blue-600 hover:bg-blue-700 ring-2 ring-blue-500 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${itrFilter === 'inprogress' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                  <div className="text-white text-sm">In Progress</div>
                  <div className="text-3xl font-bold text-white mb-1">{inProgressCount}</div>
                </div>
                <div
                  role="button"
                  aria-pressed={itrFilter === 'pending'}
                  onClick={() => setItrFilter('pending')}
                  className={`bg-yellow-600 hover:bg-yellow-700 ring-2 ring-yellow-500 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${itrFilter === 'pending' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                  <div className="text-white text-sm">Pending</div>
                  <div className="text-3xl font-bold text-white mb-1">{pendingCount}</div>
                </div>
                <div
                  role="button"
                  aria-pressed={itrFilter === 'Filled'}
                  onClick={() => setItrFilter('Filled')}
                  className={`bg-purple-600 hover:bg-purple-700 ring-2 ring-purple-500 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${itrFilter === 'Filled' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                  <div className="text-white text-sm">Filled</div>
                  <div className="text-3xl font-bold text-white mb-1">{FilledCount}</div>
                </div>
                <div
                  role="button"
                  aria-pressed={itrFilter === 'e-verification'}
                  onClick={() => setItrFilter('e-verification')}
                  className={`bg-teal-500 hover:bg-teal-600 ring-2 ring-teal-400 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${itrFilter === 'e-verification' ? 'ring-2 ring-offset-2 ring-teal-300' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                  <div className="text-white text-sm">E-verify</div>
                  <div className="text-3xl font-bold text-white mb-1">{eVerificationCount}</div>
                </div>
                <div
                  role="button"
                  aria-pressed={itrFilter === 'completed'}
                  onClick={() => setItrFilter('completed')}
                  className={`bg-green-600 hover:bg-green-700 ring-2 ring-green-500 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${itrFilter === 'completed' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                  <div className="text-white text-sm">Completed</div>
                  <div className="text-3xl font-bold text-white mb-1">{completedCount}</div>
                </div>
                <div
                  role="button"
                  aria-pressed={itrFilter === 'rejected'}
                  onClick={() => setItrFilter('rejected')}
                  className={`bg-red-600 hover:bg-red-700 ring-2 ring-red-500 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${itrFilter === 'rejected' ? 'ring-2 ring-offset-2 ring-bg-red-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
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
                <div className="">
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
                                <div className="relative group">
                                  <span
                                    className="px-2 inline-block w-24 text-center text-xs leading-5 font-semibold rounded-full p-2 text-white"
                                    style={{ backgroundColor: bgColor }}
                                  >
                                    {status}
                                  </span>
                                  {status === 'Rejected' && (
                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block bg-gray-900/90 text-white text-[10px] py-1.5 px-3 rounded-lg whitespace-normal min-w-[150px] max-w-[250px] backdrop-blur-sm border border-white/10 shadow-xl z-50">
                                      <div className="relative p-1.5">
                                        <p className="font-bold mb-1 border-b border-white/20 pb-1 flex justify-between items-center">
                                          Rejection Reason:
                                          <button
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleUndoReject(itr.id);
                                            }}
                                            className="ml-2 bg-red-600 hover:bg-red-700 text-white text-[8px] px-1.5 py-0.5 rounded cursor-pointer transition-colors duration-200"
                                          >
                                            Cancel Rejection
                                          </button>
                                        </p>
                                        <div className="mb-2">
                                          {itr.Comment || 'No comment provided'}
                                        </div>
                                        {itr.extra_charge && (
                                          <p className='bg-red-500/30 text-red-200 border border-red-500/50 rounded-md px-1.5 py-0.5 inline-block text-[9px] font-medium'>
                                            Extra Charge: ₹{itr.extra_charge}
                                          </p>
                                        )}
                                        <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-gray-900/90"></div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{itr.agent_id || 'N/A'}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(itr.created_at).toLocaleDateString()}</td>
                          <td className="px-6 py-4 hover:scale-105 cursor-pointer transition-all duration-300 whitespace-nowrap text-sm text-gray-500">
                            {itr.status === 'Filled' ? (
                              <select
                                className="bg-white border border-gray-300 rounded-full px-2 py-1 focus:ring-indigo-500 focus:border-indigo-500 hover:scale-105 cursor-pointer transition-all duration-300"
                                value={itr.ca_id || ''}
                                onChange={(e) => handleUpdateAssignCA(itr.id, e.target.value)}
                              >
                                <option value="">Select CA</option>
                                {cas.map(ca => (
                                  <option key={ca.id} value={ca.id}>{ca.name}</option>
                                ))}
                              </select>
                            ) : (
                              <span className='bg-pink-300 text-white text-md py-2 ring-2 ring-pink-400 font-bold rounded-full w-24 inline-block text-center'>{cas.find(ca => ca.id === itr.ca_id)?.name || 'N/A'}</span>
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
                              onClick={() => handleViewITRFlow(itr)}
                              className="m-2 bg-[#7A306D] p-2 text-white rounded-[10px] hover:bg-[#95598A] transition-all duration-300 hover:scale-105"
                            >
                              Flow
                            </button>
                            {(itr.status === "E-verification") && <button onClick={() => {
                              setSelectedITRForOtp(itr);
                              setShowOtpCheckModal(true);
                            }} className={`m-2 p-2 text-white hover:scale-105 transition-all duration-300 rounded-[10px] hover:opacity-80 ${itr.Superadmin_doc1 ? 'bg-green-600' : 'bg-[#7A306D] hover:bg-[#95598A]'}`}>OTP check</button>}
                            <button
                              onClick={() => handleViewHistory(itr)}
                              className="m-2 bg-purple-600 p-2 text-white rounded-[10px] hover:bg-purple-700 transition-all duration-300 hover:scale-105"
                            >
                              History
                            </button>
                            {(itr.status === "Completed") && <button onClick={() => {
                              setSelectedFilledDocument(itr.Superadmin_doc1);
                              setShowFilledDocumentModal(true);
                            }} className={`m-2 p-2 text-white hover:scale-105 transition-all duration-300 rounded-[10px] hover:opacity-80 ${itr.Superadmin_doc1 ? 'bg-green-600' : 'bg-[#7A306D] hover:bg-[#95598A]'}`}>Filled</button>}
                            {!itr.Superadmin_doc1 && (
                              <button
                                onClick={() => {
                                  setSelectedForReject(itr);
                                  setIsRejectOpen(true);
                                }}
                                className="m-2 bg-red-600 p-2 text-white rounded-[10px] hover:bg-red-700 transition-all duration-300 hover:scale-105"
                              >
                                Reject
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <PaymentHistoryModal
                isOpen={showHistoryModal}
                onClose={() => {
                  setShowHistoryModal(false);
                  setItrHistoryData(null);
                }}
                historyData={itrHistoryData}
                loading={loadingHistory}
              />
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
      case 'payments':
        return renderPayments();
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
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
          <div className="relative mx-auto border w-full max-w-5xl shadow-2xl rounded-xl bg-white max-h-[90vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#7A306D] text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-lg">
                  <i className="fas fa-user-tie text-xl text-white"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold">Customer Profile</h3>
                  <p className="text-blue-100 text-xs">ID: #{selectedCustomer.id} | Created: {new Date(selectedCustomer.apply_date).toLocaleDateString()}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowCustomerModal(false);
                  setSelectedCustomer(null);
                }}
                className="text-white/80 hover:text-white transition-colors bg-white/10 hover:bg-white/20 p-2 rounded-full"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 bg-gray-50/50">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Personal & Identity */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Personal Information */}
                  <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <i className="fas fa-info-circle text-blue-500"></i>
                      Personal Details
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                      {[
                        { label: 'Full Name', value: selectedCustomer.name, icon: 'fa-user' },
                        { label: "Father's Name", value: selectedCustomer.father_name, icon: 'fa-male' },
                        { label: 'Date of Birth', value: selectedCustomer.dob, icon: 'fa-calendar-alt' },
                        { label: 'Mobile Number', value: selectedCustomer.mobile_no, icon: 'fa-mobile-alt' },
                        { label: 'Email Address', value: selectedCustomer.mail_id, icon: 'fa-envelope' },
                        { label: 'Customer Type', value: selectedCustomer.customer_type, icon: 'fa-tags', tag: true },
                      ].map((item, idx) => (
                        <div key={idx} className="flex flex-col">
                          <span className="text-xs font-medium text-gray-500 mb-1">{item.label}</span>
                          <div className="flex items-center gap-2">
                            <i className={`fas ${item.icon} text-gray-400 text-xs shrink-0`}></i>
                            <span className={`text-sm font-bold text-gray-800 ${item.tag ? 'bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-[10px]' : ''}`}>
                              {item.value || 'N/A'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Identity & Tax Info */}
                  <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <i className="fas fa-id-card text-indigo-500"></i>
                      Identity & Taxation
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                      {[
                        { label: 'PAN Number', value: selectedCustomer.pan_number, icon: 'fa-id-badge' },
                        { label: 'Aadhaar Number', value: selectedCustomer.adhar_number, icon: 'fa-fingerprint' },
                        { label: 'ITR Password', value: selectedCustomer.itr_password, icon: 'fa-key' },
                        { label: 'Assessment Year', value: selectedCustomer.asst_year_3yr, icon: 'fa-calendar-check' },
                        { label: 'Income Type', value: selectedCustomer.income_type, icon: 'fa-wallet' },
                        { label: 'Income Slab', value: selectedCustomer.income_slab, icon: 'fa-chart-line' },
                      ].map((item, idx) => (
                        <div key={idx} className="flex flex-col">
                          <span className="text-xs font-medium text-gray-500 mb-1">{item.label}</span>
                          <div className="flex items-center gap-2">
                            <i className={`fas ${item.icon} text-gray-400 text-xs shrink-0`}></i>
                            <span className="text-sm font-bold text-gray-800 uppercase tracking-tight">{item.value || 'N/A'}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Banking Info */}
                  <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <i className="fas fa-university text-green-500"></i>
                      Banking Information
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      {[
                        { label: 'Bank Name', value: selectedCustomer.bank_name, icon: 'fa-building' },
                        { label: 'Account Number', value: selectedCustomer.account_number, icon: 'fa-hashtag' },
                        { label: 'IFSC Code', value: selectedCustomer.ifsc_code, icon: 'fa-code' },
                      ].map((item, idx) => (
                        <div key={idx} className="flex flex-col">
                          <span className="text-xs font-medium text-gray-500 mb-1">{item.label}</span>
                          <div className="flex items-center gap-2">
                            <i className={`fas ${item.icon} text-gray-400 text-xs shrink-0`}></i>
                            <span className="text-sm font-bold text-gray-800">{item.value || 'N/A'}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Column: Files & Attachments */}
                <div className="space-y-6">
                  {/* Filing Summary */}
                  <div className="bg-gradient-to-br from-gray-800 to-gray-900 p-5 rounded-xl text-white shadow-lg">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Filing Summary</h4>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center border-b border-white/10 pb-2">
                        <span className="text-xs text-white/60">Filing Type</span>
                        <span className="text-xs font-bold bg-white/20 px-2 py-0.5 rounded uppercase">{selectedCustomer.filling_type || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-white/10 pb-2">
                        <span className="text-xs text-white/60">File Charge</span>
                        <span className="text-lg font-bold text-green-400">₹{selectedCustomer.file_charge || 0}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-white/60">TDS Amount</span>
                        <span className="text-sm font-bold">₹{selectedCustomer.tds_amount || 0}</span>
                      </div>
                    </div>
                  </div>

                  {/* Attachments Section */}
                  <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <i className="fas fa-paperclip text-purple-500"></i>
                      Attachments
                    </h4>
                    <div className="space-y-3">
                      {[
                        { label: 'ID Photo', field: 'profile_photo' },
                        { label: 'Doc 1', field: 'attachments_1' },
                        { label: 'Doc 2', field: 'attachments_2' },
                        { label: 'Doc 3', field: 'attachments_3' },
                        { label: 'Doc 4', field: 'attachments_4' },
                        { label: 'Doc 5', field: 'attachments_5' },
                      ].map((doc, idx) => {
                        const fileUrl = selectedCustomer[doc.field];
                        if (!fileUrl) return null;

                        const fullUrl = fileUrl.startsWith('http') ? fileUrl : `/api/uploads/${fileUrl}`;
                        const isPDF = fileUrl.toLowerCase().endsWith('.pdf');

                        return (
                          <div key={idx} className="group border rounded-lg p-2 bg-gray-50 hover:bg-white hover:border-blue-200 transition-all">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] font-bold text-gray-500 uppercase">{doc.label}</span>
                              <a
                                href={fullUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 text-[10px] font-bold flex items-center gap-1"
                              >
                                OPEN <i className="fas fa-external-link-alt text-[8px]"></i>
                              </a>
                            </div>
                            <div className="relative aspect-video w-full border rounded overflow-hidden bg-gray-200">
                              {isPDF ? (
                                <iframe src={fullUrl} className="w-full h-full pointer-events-none" />
                              ) : (
                                <img src={fullUrl} className="w-full h-full object-cover" alt={doc.label} />
                              )}
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                                <i className="fas fa-search-plus text-white text-xl"></i>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {!['profile_photo', 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5'].some(f => selectedCustomer[f]) && (
                        <p className="text-xs text-center text-gray-400 py-4 italic">No documents attached</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Comments Section */}
              {selectedCustomer.comment_box && (
                <div className="mt-6 bg-yellow-50 p-5 rounded-xl border border-yellow-100">
                  <h4 className="text-sm font-bold text-yellow-800 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <i className="fas fa-comment-alt"></i>
                    Agent Comments
                  </h4>
                  <p className="text-sm text-yellow-900 bg-white/50 p-3 rounded-lg border border-yellow-200/50 italic leading-relaxed">
                    "{selectedCustomer.comment_box}"
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t flex justify-end shrink-0">
              <button
                onClick={() => {
                  setShowCustomerModal(false);
                  setSelectedCustomer(null);
                }}
                className="px-6 py-2 bg-white border border-gray-300 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-all text-sm shadow-sm active:scale-95"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && selectedPayment && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden transform transition-all duration-300 scale-100 border border-gray-100 flex flex-col">
            {/* Header */}
            <div className="bg-[#7A306D] px-6 py-6 text-white shrink-0">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="bg-white/20 p-3 rounded-xl backdrop-blur-md">
                    <i className="fas fa-receipt text-2xl"></i>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">Transaction Details</h3>
                    <p className="text-blue-100 text-sm opacity-90">ID: #{selectedPayment.id} | {new Date(selectedPayment.created_at).toLocaleString()}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowPaymentModal(false);
                    setSelectedPayment(null);
                  }}
                  className="bg-white/10 hover:bg-white/20 p-2 rounded-xl transition-colors"
                >
                  <i className="fas fa-times text-xl"></i>
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 bg-gray-50/50">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Payment Overview */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <i className="fas fa-info-circle text-indigo-500"></i>
                    Payment Status
                  </h4>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Amount</span>
                      <span className="text-xl font-black text-gray-900">₹{selectedPayment.amount}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Method</span>
                      <span className="px-3 py-1 bg-gray-100 rounded-lg text-xs font-bold text-gray-700 uppercase">{selectedPayment.payment_method}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Status</span>
                      <span className={`px-3 py-1 rounded-lg text-xs font-bold uppercase ${selectedPayment.paid ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {selectedPayment.paid ? 'Confirmed' : 'Pending'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Customer Info */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 text-[#7A306D]">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <i className="fas fa-user text-[#7A306D]"></i>
                    Customer Details
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <span className="text-[10px] font-bold text-gray-400 uppercase">Customer Name</span>
                      <p className="text-sm font-bold text-gray-800">{selectedPayment.customer_name || 'N/A'}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-gray-400 uppercase">PAN</span>
                        <p className="text-xs font-bold text-gray-700 font-mono">{selectedPayment.customer_pan || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-gray-400 uppercase">Mobile</span>
                        <p className="text-xs font-bold text-gray-700">{selectedPayment.customer_mobile || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Agent Info */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 col-span-1 md:col-span-2">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <i className="fas fa-user-tie text-blue-500"></i>
                    Agent Information
                  </h4>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center text-blue-600 font-bold">
                      {selectedPayment.agent_name?.charAt(0) || 'A'}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-800">{selectedPayment.agent_name || 'N/A'}</p>
                      <p className="text-[10px] text-gray-500">Agent ID: #{selectedPayment.agent_id}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t flex justify-end shrink-0">
              <button
                onClick={() => {
                  setShowPaymentModal(false);
                  setSelectedPayment(null);
                }}
                className="px-8 py-2 bg-white border-2 border-gray-200 text-gray-600 font-bold rounded-xl hover:bg-gray-100 transition-all text-sm"
              >
                Close
              </button>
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
                {['manage_itr', 'manage_reports'].map((permission) => (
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
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity duration-300">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden transform transition-all duration-300 scale-100 border border-gray-100 flex flex-col">
            {/* Header */}
            <div className="bg-[#7A306D] px-8 py-6 text-white shrink-0">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="bg-white/20 p-3 rounded-xl backdrop-blur-md">
                    <i className="fas fa-project-diagram text-2xl"></i>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold">ITR Processing Workflow</h3>
                    <p className="text-blue-100 text-sm opacity-90">Tracking ID: #{selectedITRFlow.id} | Customer: {selectedITRFlow.customer_name}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowITRFlowModal(false);
                    setSelectedITRFlow(null);
                    setItrFlowHistory(null);
                  }}
                  className="bg-white/10 hover:bg-white/20 p-2 rounded-xl transition-colors"
                >
                  <i className="fas fa-times text-xl"></i>
                </button>
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Left Side: Timeline */}
                <div className="lg:col-span-7 space-y-8">
                  <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest pl-1 mb-6 flex items-center gap-2">
                    <i className="fas fa-stream text-blue-500"></i>
                    Progress Timeline
                  </h4>

                  <div className="relative pl-8 space-y-12 before:content-[''] before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-100 before:z-0">
                    {/* Stage 1: Application Created */}
                    <div className="relative">
                      <div className={`absolute -left-[29px] w-6 h-6 rounded-full border-4 border-white shadow-md z-10 flex items-center justify-center ${itrFlowHistory?.flow?.itr_date ? 'bg-green-500' : 'bg-gray-300'}`}>
                        {itrFlowHistory?.flow?.itr_date && <i className="fas fa-check text-[10px] text-white"></i>}
                      </div>
                      <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100 shadow-sm transition-all hover:shadow-md">
                        <div className="flex justify-between items-start mb-2">
                          <h5 className="font-bold text-gray-800">ITR Application Started</h5>
                          <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full uppercase">Initiated</span>
                        </div>
                        <p className="text-xs text-gray-500 flex items-center gap-2">
                          <i className="far fa-calendar-alt"></i>
                          {itrFlowHistory?.flow?.itr_date ? new Date(itrFlowHistory.flow.itr_date).toLocaleString() : 'Pending'}
                        </p>
                      </div>
                    </div>

                    {/* Stage 2: Subadmin Review */}
                    <div className="relative">
                      <div className={`absolute -left-[29px] w-6 h-6 rounded-full border-4 border-white shadow-md z-10 flex items-center justify-center ${itrFlowHistory?.flow?.subadmin_take_date ? 'bg-blue-500' : 'bg-gray-300'}`}>
                        {itrFlowHistory?.flow?.subadmin_take_date && <i className="fas fa-check text-[10px] text-white"></i>}
                      </div>
                      <div className={`rounded-2xl p-5 border shadow-sm transition-all hover:shadow-md ${itrFlowHistory?.flow?.subadmin_take_date ? 'bg-blue-50/30 border-blue-100' : 'bg-gray-50/50 border-gray-100'}`}>
                        <div className="flex justify-between items-start mb-2">
                          <h5 className={`font-bold ${itrFlowHistory?.flow?.subadmin_take_date ? 'text-blue-900' : 'text-gray-400'}`}>Subadmin Verification</h5>
                          {itrFlowHistory?.flow?.subadmin_take_date && (
                            <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full uppercase">In Review</span>
                          )}
                        </div>
                        {itrFlowHistory?.flow?.subadmin_take_date ? (
                          <div className="space-y-2">
                            <p className="text-xs text-gray-600 flex items-center gap-2">
                              <i className="fas fa-user-shield opacity-70"></i>
                              Taken by: <span className="font-bold">{itrFlowHistory.flow.subadmin_username}</span>
                            </p>
                            <p className="text-xs text-blue-600/70 flex items-center gap-2">
                              <i className="far fa-clock"></i>
                              {new Date(itrFlowHistory.flow.subadmin_take_date).toLocaleString()}
                            </p>
                          </div>
                        ) : (
                          <p className="text-xs text-gray-400 italic">Waiting for subadmin to pick up...</p>
                        )}
                      </div>
                    </div>

                    {/* Stage 3: CA Assignment */}
                    <div className="relative">
                      <div className={`absolute -left-[29px] w-6 h-6 rounded-full border-4 border-white shadow-md z-10 flex items-center justify-center ${itrFlowHistory?.flow?.ca_assign_date ? 'bg-purple-500' : 'bg-gray-300'}`}>
                        {itrFlowHistory?.flow?.ca_assign_date && <i className="fas fa-check text-[10px] text-white"></i>}
                      </div>
                      <div className={`rounded-2xl p-5 border shadow-sm transition-all hover:shadow-md ${itrFlowHistory?.flow?.ca_assign_date ? 'bg-purple-50/30 border-purple-100' : 'bg-gray-50/50 border-gray-100'}`}>
                        <div className="flex justify-between items-start mb-2">
                          <h5 className={`font-bold ${itrFlowHistory?.flow?.ca_assign_date ? 'text-purple-900' : 'text-gray-400'}`}>CA Assignment & Filling</h5>
                          {itrFlowHistory?.flow?.ca_assign_date && (
                            <span className="text-[10px] font-bold bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full uppercase">Assigned</span>
                          )}
                        </div>
                        {itrFlowHistory?.flow?.ca_assign_date ? (
                          <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">Assigned To</p>
                                <p className="text-xs text-gray-700 font-bold">{itrFlowHistory.flow.ca_name}</p>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">Assignment Date</p>
                                <p className="text-xs text-gray-600">{new Date(itrFlowHistory.flow.ca_assign_date).toLocaleString()}</p>
                              </div>
                            </div>
                            {itrFlowHistory.flow.ca_filled_date && (
                              <div className="pt-3 border-t border-purple-100/50">
                                <p className="text-[10px] font-bold text-purple-400 uppercase tracking-tighter mb-1">Filing Completed</p>
                                <p className="text-xs text-purple-700 font-bold flex items-center gap-2">
                                  <i className="fas fa-file-invoice text-purple-400"></i>
                                  {new Date(itrFlowHistory.flow.ca_filled_date).toLocaleString()}
                                </p>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-gray-400 italic">Waiting for CA assignment...</p>
                        )}
                      </div>
                    </div>

                    {/* Stage 4: E-verification */}
                    <div className="relative">
                      <div className={`absolute -left-[29px] w-6 h-6 rounded-full border-4 border-white shadow-md z-10 flex items-center justify-center ${itrFlowHistory?.flow?.everification_date ? 'bg-teal-500' : 'bg-gray-300'}`}>
                        {itrFlowHistory?.flow?.everification_date && <i className="fas fa-check text-[10px] text-white"></i>}
                      </div>
                      <div className={`rounded-2xl p-5 border shadow-sm transition-all hover:shadow-md ${itrFlowHistory?.flow?.everification_date ? 'bg-teal-50/30 border-teal-100' : 'bg-gray-50/50 border-gray-100'}`}>
                        <div className="flex justify-between items-start mb-2">
                          <h5 className={`font-bold ${itrFlowHistory?.flow?.everification_date ? 'text-teal-900' : 'text-gray-400'}`}>E-Verification & Final Audit</h5>
                        </div>
                        {itrFlowHistory?.flow?.everification_date ? (
                          <p className="text-xs text-teal-700 font-bold flex items-center gap-2">
                            <i className="fas fa-shield-check"></i>
                            Verified on: {new Date(itrFlowHistory.flow.everification_date).toLocaleString()}
                          </p>
                        ) : (
                          <p className="text-xs text-gray-400 italic">Pending verification...</p>
                        )}
                      </div>
                    </div>

                    {/* Stage 5: Completion */}
                    <div className="relative">
                      <div className={`absolute -left-[29px] w-6 h-6 rounded-full border-4 border-white shadow-md z-10 flex items-center justify-center ${itrFlowHistory?.flow?.completed_date ? 'bg-emerald-600' : 'bg-gray-300'}`}>
                        {itrFlowHistory?.flow?.completed_date ? <i className="fas fa-trophy text-[10px] text-white"></i> : <i className="fas fa-flag-checkered text-[10px] text-gray-400"></i>}
                      </div>
                      <div className={`rounded-2xl p-6 border-2 shadow-lg transition-all ${itrFlowHistory?.flow?.completed_date ? 'bg-emerald-50 border-emerald-200' : 'bg-gray-50 border-gray-100'}`}>
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl ${itrFlowHistory?.flow?.completed_date ? 'bg-emerald-500 text-white' : 'bg-gray-200 text-gray-400'}`}>
                            <i className="fas fa-check-double"></i>
                          </div>
                          <div>
                            <h5 className={`text-lg font-black ${itrFlowHistory?.flow?.completed_date ? 'text-emerald-900' : 'text-gray-400'}`}>Processing Complete</h5>
                            {itrFlowHistory?.flow?.completed_date && (
                              <p className="text-sm text-emerald-700 font-bold">Successfully completed on {new Date(itrFlowHistory.flow.completed_date).toLocaleDateString()}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Side: Rejection History & Details */}
                <div className="lg:col-span-5 space-y-6">
                  {/* Rejection History */}
                  <div className="bg-white rounded-2xl border-2 border-red-50 overflow-hidden flex flex-col max-h-[400px]">
                    <div className="bg-red-50 px-6 py-4 flex items-center justify-between border-b border-red-100">
                      <h4 className="font-bold text-red-800 flex items-center gap-2">
                        <i className="fas fa-history text-red-500"></i>
                        Rejection History
                      </h4>
                      <span className="text-[10px] font-bold bg-white text-red-600 px-3 py-1 rounded-full shadow-sm">
                        {itrFlowHistory?.rejections?.length || 0} Events
                      </span>
                    </div>
                    <div className="p-4 overflow-y-auto custom-scrollbar flex-1 space-y-3">
                      {itrFlowHistory?.rejections?.length > 0 ? (
                        itrFlowHistory.rejections.map((rej, i) => (
                          <div key={rej.id} className="relative pl-4 before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:bg-red-200 before:rounded-full">
                            <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 group transition-all hover:border-red-200">
                              <div className="flex justify-between items-start mb-2">
                                <div className="flex items-center gap-2">
                                  <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-md ${rej.rejected_by_type === 'ca' ? 'bg-purple-100 text-purple-700' : rej.rejected_by_type === 'subadmin' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                                    {rej.rejected_by_type}
                                  </span>
                                  <span className="text-xs font-bold text-gray-800">{rej.rejected_by_name}</span>
                                </div>
                                <span className="text-[10px] text-gray-400">{new Date(rej.created_at).toLocaleDateString()}</span>
                              </div>
                              <p className="text-xs text-gray-600 bg-white p-2 rounded-lg border border-gray-50 italic">"{rej.reason}"</p>
                              {rej.extra_charge && (
                                <div className="mt-2 text-[10px] font-bold text-red-600 flex items-center gap-1">
                                  <i className="fas fa-exclamation-circle text-[9px]"></i>
                                  Penalty Charged: ₹{rej.extra_charge}
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center text-gray-300 py-10">
                          <i className="fas fa-shield-check text-4xl mb-2 opacity-20"></i>
                          <p className="text-sm font-medium">No rejections recorded</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Summary Details */}
                  <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest pl-1 mb-6 flex items-center gap-2">
                      <i className="fas fa-info-circle text-gray-400"></i>
                      Application Info
                    </h4>
                    <div className="grid grid-cols-2 gap-y-6 gap-x-4">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">PAN Number</p>
                        <p className="text-sm text-gray-800 font-bold font-mono">{selectedITRFlow.pan_number || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">Assessment Year</p>
                        <p className="text-sm text-gray-800 font-bold">{selectedITRFlow.asst_year || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">Filing Type</p>
                        <span className="px-3 py-1 bg-white border border-gray-200 rounded-lg text-xs font-bold text-indigo-600">{selectedITRFlow.filling_type || 'N/A'}</span>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">Income Slab</p>
                        <p className="text-sm text-gray-800 font-bold">{selectedITRFlow.income_slab || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#7A306D] rounded-3xl p-6 text-white shadow-xl shadow-indigo-100 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold text-indigo-200 uppercase tracking-widest mb-1">Current Status</p>
                      <h5 className="text-xl font-black">{selectedITRFlow.status}</h5>
                    </div>
                    <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center text-xl">
                      <i className="fas fa-sync-alt fa-spin"></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="px-8 py-4 bg-gray-50 border-t border-gray-100 flex justify-end shrink-0">
              <button
                onClick={() => {
                  setShowITRFlowModal(false);
                  setSelectedITRFlow(null);
                  setItrFlowHistory(null);
                }}
                className="px-10 py-3 bg-white border-2 border-gray-200 text-gray-600 font-bold rounded-2xl hover:bg-gray-100 transition-all shadow-sm"
              >
                Close Workflow
              </button>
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

      {/* Rejection Modal */}
      {isRejectOpen && selectedForReject && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity duration-300">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden transform transition-all duration-300 scale-100 border border-gray-100">
            {/* Header */}
            <div className="bg-gradient-to-r from-red-500 to-red-600 px-6 py-6 text-white relative">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-xl backdrop-blur-md">
                  <i className="fas fa-exclamation-circle text-2xl"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold">Reject Application</h3>
                  <p className="text-red-100 text-sm opacity-90">ITR: {selectedForReject.id}</p>
                </div>
              </div>
              <button
                onClick={() => setIsRejectOpen(false)}
                className="absolute top-6 right-6 text-white hover:text-red-100 transition-colors"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>

            {/* Body */}
            <div className="p-8 space-y-6">
              {/* Reject Type Selector */}
              <div className="grid grid-cols-2 gap-4 p-1 bg-gray-100 rounded-2xl">
                <button
                  onClick={() => {
                    setRejectType('reason_only');
                    setExtraCharge('');
                  }}
                  className={`py-3 px-4 rounded-xl text-sm font-semibold transition-all duration-300 ${rejectType === 'reason_only'
                    ? 'bg-white text-red-600 shadow-md transform scale-[1.02]'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  Reason Only
                </button>
                <button
                  onClick={() => setRejectType('reason_extra')}
                  className={`py-3 px-4 rounded-xl text-sm font-semibold transition-all duration-300 ${rejectType === 'reason_extra'
                    ? 'bg-white text-red-600 shadow-md transform scale-[1.02]'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  Reason + Extra Payment
                </button>
              </div>

              {/* Reason Field */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700 ml-1">Rejection Reason</label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Explain why this application is being rejected..."
                  className="w-full h-32 px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-red-500 focus:ring-0 transition-all duration-300 resize-none placeholder:text-gray-400"
                />
              </div>

              {/* Extra Payment Field */}
              {rejectType === 'reason_extra' && (
                <div className="space-y-2 animate-in fade-in slide-in-from-top-4 duration-300">
                  <label className="text-sm font-bold text-gray-700 ml-1">Extra Payment (₹)</label>
                  <div className="relative">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">₹</div>
                    <input
                      type="number"
                      value={extraCharge}
                      onChange={(e) => setExtraCharge(e.target.value)}
                      placeholder="Enter amount"
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-red-500 focus:ring-0 transition-all duration-300 placeholder:text-gray-400 font-semibold"
                    />
                  </div>
                </div>
              )}

              {/* Confirmation Checkbox */}
              <label className="flex items-center gap-3 p-4 bg-red-50 rounded-2xl cursor-pointer hover:bg-red-100/80 transition-colors group">
                <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${rejectChecked ? 'bg-red-500 border-red-500' : 'bg-white border-red-200 group-hover:border-red-400'}`}>
                  {rejectChecked && <i className="fas fa-check text-white text-xs"></i>}
                  <input
                    type="checkbox"
                    className="hidden"
                    checked={rejectChecked}
                    onChange={(e) => setRejectChecked(e.target.checked)}
                  />
                </div>
                <span className="text-sm font-semibold text-red-900">
                  I confirm that I want to reject this application
                </span>
              </label>
            </div>

            {/* Footer */}
            <div className="px-8 py-6 bg-gray-50 flex gap-4">
              <button
                onClick={() => setIsRejectOpen(false)}
                className="flex-1 py-3 px-6 bg-white border-2 border-gray-200 text-gray-600 font-bold rounded-2xl hover:bg-gray-100 hover:border-gray-300 transition-all duration-300"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectITR}
                className={`flex-[1.5] py-3 px-6 font-bold rounded-2xl shadow-lg transition-all duration-300 flex items-center justify-center gap-2 ${rejectChecked && rejectReason && (rejectType === 'reason_only' || extraCharge)
                  ? 'bg-red-500 text-white hover:bg-red-600 hover:shadow-red-200 transform hover:-translate-y-1'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
              >
                <i className="fas fa-ban"></i>
                Reject Now
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Superadmin;
