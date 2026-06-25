import React, { useState, useEffect, useContext, useMemo, useCallback } from 'react';
import { useLocation } from 'react-router-dom';

import ViewCustomerModal from '../components/modals/ViewCustomerModal';
import EditCustomerModal from '../components/modals/EditCustomerModal';
import DownloadDocModal from '../components/modals/DownloadDocModal';
import { getCustomersITR, toggleAgentEdit, getAllCAs, assignCAtoITR, updateCustomerBySubadmin, takeITR, rejectITR, getTakenITRs, getRejectedITRs, getITRHistory, getITRFlowHistory } from '../api/subadmin';
import { updateCustomer, importCustomers } from '../api/customer';
import DocumentPreviewModal from '../components/modals/DocumentPreviewModal';
import { FaDownload, FaSortAmountDown, FaSortAmountUp, FaChevronDown, FaChevronUp } from "react-icons/fa";
import { AuthContext } from '../context/AuthContext';
import { IoMdClose } from 'react-icons/io';
import Swal from 'sweetalert2';

export default function SubadminCustomers() {
  const [data, setData] = useState([]);
  const [permissions, setPermissions] = useState({});
  const [flowPermissions, setFlowPermissions] = useState({});
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isReappliedModalOpen, setIsReappliedModalOpen] = useState(false);
  const [reappliedSolvedChecked, setReappliedSolvedChecked] = useState(false);
  const [reappliedChangeStatusChecked, setReappliedChangeStatusChecked] = useState(false);
  const [caList, setCaList] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [previewFile, setPreviewFile] = useState('');
  const [previewType, setPreviewType] = useState('');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [selectedFilter, setSelectedFilter] = useState('Pending');
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectComment, setRejectComment] = useState('');
  const [rejectChecked, setRejectChecked] = useState(false);
  const [rejectingItrId, setRejectingItrId] = useState(null);
  const [rejectType, setRejectType] = useState('reason'); // 'reason' or 'payment'
  const [extraCharge, setExtraCharge] = useState('');
  const [takenItrs, setTakenItrs] = useState([]);
  const [wbalance, setWbalance] = useState('');
  const [user, setUser] = useState('');
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedItrHistory, setSelectedItrHistory] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [showITRFlowModal, setShowITRFlowModal] = useState(false);
  const [selectedITRFlow, setSelectedITRFlow] = useState(null);
  const [itrFlowHistory, setItrFlowHistory] = useState(null);
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc' or 'desc'
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [localSearchQuery, setLocalSearchQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [selectedCustomerForDownload, setSelectedCustomerForDownload] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [customerTypeFilter, setCustomerTypeFilter] = useState('all');
  const [assessmentYearFilter, setAssessmentYearFilter] = useState('all');
  const [fillingTypeFilter, setFillingTypeFilter] = useState('all');
  const { isCollapsed, socket } = useContext(AuthContext);

  const handleRefresh = useCallback(async () => {
    console.log('Refreshing data...');
    try {
      const [itrResult, takenResult] = await Promise.all([
        getCustomersITR(),
        getTakenITRs()
      ]);
      setData(itrResult.data);
      setTakenItrs(takenResult.data || []);
      if (selectedCustomer) {
        const updated = itrResult.data.find(c => (c.itr_id === (selectedCustomer.itr_id || selectedCustomer.id)) || (c.id === (selectedCustomer.itr_id || selectedCustomer.id)));
        if (updated) setSelectedCustomer(updated);
      }
    } catch (err) {
      console.error('Error refreshing data:', err);
    }
  }, [selectedCustomer]);


  useEffect(() => {
    if (socket) {
      const handleItrAssigned = (data) => {
        console.log('--- REAL-TIME REFRESH TRIGGER ---');
        console.log('Event: itr_assigned');
        console.log('Data:', data);
        handleRefresh();
      };

      socket.on('itr_assigned', handleItrAssigned);

      return () => {
        socket.off('itr_assigned', handleItrAssigned);
      };
    }
  }, [socket, handleRefresh]);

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

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [itrResult, caResult, takenResult] = await Promise.all([
          getCustomersITR(),
          getAllCAs(),
          getTakenITRs()
        ]);
        setData(itrResult.data);
        setPermissions(itrResult.permissions);
        setFlowPermissions(itrResult.flowPermissions || {});
        setCaList(caResult);
        setTakenItrs(takenResult.data || []);
        const account = JSON.parse(localStorage.getItem('user'));
        setWbalance(account?.wbalance || '');
        setUser(account);

        // Fetch rejected data if current filter is Rejected
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData(); // Initial call

    const interval = setInterval(fetchData, 30000000); // Every 5 minutes

    return () => clearInterval(interval); // Cleanup on unmount
  }, [selectedFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [localSearchQuery, selectedFilter]);

  const location = useLocation();

  useEffect(() => {
    if (location.state && location.state.openViewModal && location.state.customerData) {
      setSelectedCustomer(location.state.customerData);
      setIsViewModalOpen(true);
      // Clear navigation state to prevent re-opening on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  console.log('Fetched customers ITR data:', data);

  const getIsTakenByMe = (row) => takenItrs.some(ti => ti.itr_id === (row.itr_id || row.id));

  const filteredData = data.filter(row => {
    // Search filter
    const searchLow = searchQuery.toLowerCase();
    const matchesSearch = !searchQuery ||
      (row.name && row.name.toLowerCase().includes(searchLow)) ||
      (row.pan_number && row.pan_number.toLowerCase().includes(searchLow)) ||
      (row.mobile_no && row.mobile_no.toString().toLowerCase().includes(searchLow));

    if (!matchesSearch) return false;

    // Date range filter
    if (startDate || endDate) {
      const applyDate = new Date(row.apply_date || row.snapshot_date || 0);
      applyDate.setHours(0, 0, 0, 0);

      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        if (applyDate < start) return false;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (applyDate > end) return false;
      }
    }

    // Customer Type filter
    if (customerTypeFilter !== 'all') {
      const type = row.customer_type || '';
      if (customerTypeFilter === 'PRIME' && type !== 'PRIME') return false;
      if (customerTypeFilter === 'NON PRIME' && (type !== 'NON PRIME' && type !== '')) return false;
    }

    // Assessment Year filter
    if (assessmentYearFilter !== 'all') {
      if (row.asst_year !== assessmentYearFilter) return false;
    }

    // Filling Type filter
    if (fillingTypeFilter !== 'all') {
      if (row.filling_type !== fillingTypeFilter) return false;
    }

    const isTakenByMe = getIsTakenByMe(row);

    // Check flow permissions for the current row status
    const statusMap = {
      'Pending': 'pending',
      'In Progress': 'in_progress',
      'E-verification': 'e_verification',
      'Completed': 'completed',
      'Rejected': 'rejected'
    };
    const permissionField = statusMap[row.status];
    if (permissionField && flowPermissions[permissionField] === 0) return false;

    if (selectedFilter === 'All') {
      // Show all ITRs that are 'Pending' (universal pool)
      return row.status === 'Pending' || row.status === "Rejected";
    }
    if (selectedFilter === 'Rejected') {
      // Universal pool for Rejected
      return row.status === 'Rejected';
    }
    if (selectedFilter === 'Total') {
      // All personally taken records
      return isTakenByMe;
    }
    // For specific subadmin workflow tabs, show only those 'Taken' by this subadmin
    if (['In Progress', 'Filled', 'Completed', 'E-verification'].includes(selectedFilter)) {
      return row.status === selectedFilter && isTakenByMe;
    }
    return row.status === selectedFilter;
  }).sort((a, b) => {
    const dateA = new Date(a.snapshot_date || 0);
    const dateB = new Date(b.snapshot_date || 0);
    return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
  });



  const availableYears = useMemo(() => {
    const years = [...new Set(data.map(item => item.asst_year).filter(Boolean))];
    return years.sort((a, b) => b.localeCompare(a));
  }, [data]);

  // ITR fields (dynamically include reason for Rejected view)
  const itrFields = useMemo(() => {
    const baseFields = ['time', 'asst_year', 'pan_number', 'name', 'status'];
    if (selectedFilter === 'Rejected') {
      return [...baseFields, 'reason'];
    }
    return baseFields;
  }, [selectedFilter]);

  if (loading) return <div className="block font-sans bg-purple-100 min-h-screen ml-64 mt-16 p-5">Loading...</div>;
  if (error) return <div className="block font-sans bg-purple-100 min-h-screen ml-64 mt-16 p-5">Error: {error}</div>;

  // Define all possible customer fields
  const customerFields = [
    'name', 'father_name', 'dob', 'pan_number', 'adhar_number', 'account_number', 'bank_name', 'ifsc_code',
    'tds_amount', 'itr_password', 'asst_year_3yr', 'income_type', 'mobile_no', 'mail_id', 'filling_type',
    'last_ay_income', 'profile_photo', 'user_id', 'password', 'attachments_1', 'attachments_2', 'attachments_3',
    'attachments_4', 'attachments_5', 'attachments_6', 'file_charge', 'apply_date', 'updated_date', 'income_slab', 'comment_box', 'customer_type'
  ];

  // Filter fields based on permissions
  const allowedCustomerFields = customerFields.filter(field => permissions[field] === 1);


  const handleTakeITR = async (itrId) => {
    const confirmResult = await Swal.fire({
      title: 'Take ITR?',
      text: 'Are you sure you want to take this ITR?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#7A306D',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, Take it!'
    });

    if (!confirmResult.isConfirmed) return;

    try {
      await takeITR(itrId);
      // Refresh data
      const result = await getCustomersITR();
      setData(result.data);
      Swal.fire({
        icon: 'success',
        title: 'Success!',
        text: 'ITR taken successfully! Status updated to In Progress.',
        confirmButtonColor: '#7A306D'
      });
    } catch (err) {
      console.error('Error taking ITR:', err);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err || 'Failed to take ITR.',
        confirmButtonColor: '#7A306D'
      });
    }
  };

  const handleViewITRFlow = async (itr) => {
    setSelectedITRFlow(itr);
    try {
      const history = await getITRFlowHistory(itr.itr_id || itr.id);
      setItrFlowHistory(history);
    } catch (error) {
      console.error('Error fetching ITR flow history:', error);
      setItrFlowHistory(null);
    }
    setShowITRFlowModal(true);
  };

  const openEditModal = (customerData) => {
    setEditFormData({ ...customerData });
    setIsEditModalOpen(true);
    setIsViewModalOpen(false);
  };

  const handleEditChange = (e) => {
    let { name, value, type, files } = e.target;

    if (type === 'file') {
      value = files[0];
    } else {
      // Input Validation
      if (name === 'name' || name === 'father_name') {
        value = value.replace(/[^a-zA-Z\s]/g, '');
      } else if (name === 'pan_number') {
        value = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
      } else if (name === 'ifsc_code') {
        value = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11);
      } else if (name === 'adhar_number') {
        value = value.replace(/[^0-9]/g, '').slice(0, 12);
      } else if (name === 'mobile_no') {
        value = value.replace(/[^0-9]/g, '').slice(0, 10);
      } else if (name === 'account_number') {
        value = value.replace(/[^0-9]/g, '');
      }
    }

    setEditFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    const result = await Swal.fire({
      title: 'Save Changes?',
      text: 'Are you sure you want to save the changes?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#7A306D',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, Save!'
    });

    if (!result.isConfirmed) {
      return;
    }
    setIsSaving(true);
    try {
      // Call the update customer API for subadmin using itr_id (snapshot update)
      // The API function updateCustomerBySubadmin handles FormData if files are present.
      await updateCustomerBySubadmin(editFormData.itr_id, editFormData);
      console.log("Subadmin customer snapshot updated");
      // Refresh data
      const result = await getCustomersITR();
      setData(result.data);
      setIsEditModalOpen(false);
      setIsSaving(false);
      Swal.fire({
        icon: 'success',
        title: 'Updated!',
        text: 'Customer updated successfully!',
        confirmButtonColor: '#7A306D'
      });
    } catch (error) {
      setIsSaving(false);
      console.error('Error updating customer:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to update customer.',
        confirmButtonColor: '#7A306D'
      });
    }
  };

  const handleViewHistory = async (itrId) => {
    setLoadingHistory(true);
    setIsHistoryModalOpen(true);
    try {
      const result = await getITRHistory(itrId);
      setSelectedItrHistory(result);
    } catch (err) {
      console.error('Error fetching history:', err);
      alert('Failed to fetch payment history.');
      setIsHistoryModalOpen(false);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleImportSubmit = async (e) => {
    e.preventDefault();
    if (!importFile) return alert('Please select a CSV file');

    setImporting(true);
    try {
      const result = await importCustomers(importFile);
      alert(`Import completed!\nSuccess: ${result.summary.success}\nFailed: ${result.summary.failed}`);
      if (result.summary.details.length > 0) {
        console.table(result.summary.details);
      }
      setIsImportModalOpen(false);
      setImportFile(null);
      // Refresh data
      const customersResult = await getCustomersITR();
      setData(customersResult.data);
    } catch (error) {
      console.error('Import error:', error);
      alert(error.message || 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = () => {
    const csvContent = "name,mobile_no,mail_id,pan_number,income_slab,father_name,dob,account_number,bank_name,ifsc_code\nJohn Doe,9876543210,john@example.com,ABCDE1234F,5L-10L,James Doe,1985-07-15,1234567890,SBI,SBIN0001";
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'itr_customer_import_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const PaymentHistoryModal = ({ isOpen, onClose, historyData, loading }) => {
    if (!isOpen) return null;

    return (
      <div className="fixed inset-0 px-2 bg-black/60 backdrop-blur-sm transition-opacity duration-300 flex items-center justify-center z-[60]">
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
                            {new Date(item.created_at).toLocaleDateString('en-GB')}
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
                                {item.rejected_by_type === 'superadmin' ? 'JBA' : item.rejected_by_type}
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



  return (
    <div className={`block font-sans bg-purple-100 pt-20 min-h-screen ${isCollapsed ? 'md:ml-20' : 'md:ml-64'} transition-all-300`}>
      <div className="max-w-7xl mx-auto p-2 md:p-5">
        <div className="bg-white p-4 md:p-6 rounded-xl shadow-lg">
          <div className="text-xl text-gray-800 mb-5 flex flex-wrap items-center gap-2 md:gap-2.5">
            <i className="fas fa-users"></i>
            ITR Management

            {flowPermissions.pending !== 0 && (
              <div onClick={() => { setSelectedFilter('Pending'); setCurrentPage(1); }} className={`bg-[#7A306D] hover:bg-[#AF83A7] flex items-center px-4 py-0 gap-2 rounded-xl transition-all duration-300 ease-in-out cursor-pointer hover:-translate-y-1 hover:shadow-2xl ${selectedFilter === 'Pending' ? '-translate-y-1 shadow-2xl ring-2 ring-white scale-105' : 'shadow-lg'}`}>
                <div className="text-white text-sm font-bold">Pending</div>
                <div className="text-2xl font-black text-white">
                  {data.filter(itr => itr.status === 'Pending').length}
                </div>
              </div>
            )}
            {flowPermissions.in_progress !== 0 && (
              <div onClick={() => { setSelectedFilter('In Progress'); setCurrentPage(1); }} className={`bg-orange-600 hover:bg-orange-700 flex items-center px-4 py-0 gap-2 rounded-xl transition-all duration-300 ease-in-out cursor-pointer hover:-translate-y-1 hover:shadow-2xl ${selectedFilter === 'In Progress' ? '-translate-y-1 shadow-2xl ring-2 ring-white scale-105' : 'shadow-lg'}`}>
                <div className="text-white text-sm font-bold">In Progress</div>
                <div className="text-2xl font-black text-white">
                  {data.filter(itr => itr.status === 'In Progress' && getIsTakenByMe(itr)).length}
                </div>
              </div>
            )}
            {flowPermissions.filled !== 0 && (
              <div onClick={() => { setSelectedFilter('Filled'); setCurrentPage(1); }} className={`bg-purple-600 hover:bg-purple-700 flex items-center px-4 py-0 gap-2 rounded-xl transition-all duration-300 ease-in-out cursor-pointer hover:-translate-y-1 hover:shadow-2xl ${selectedFilter === 'Filled' ? '-translate-y-1 shadow-2xl ring-2 ring-white scale-105' : 'shadow-lg'}`}>
                <div className="text-white text-sm font-bold">CA</div>
                <div className="text-2xl font-black text-white">{data.filter(itr => itr.status === 'Filled' && getIsTakenByMe(itr)).length}</div>
              </div>
            )}
            {flowPermissions.e_verification !== 0 && (
              <div onClick={() => { setSelectedFilter('E-verification'); setCurrentPage(1); }} className={`bg-[#00BCD4] hover:bg-cyan-600 flex items-center px-4 py-0 gap-2 rounded-xl transition-all duration-300 ease-in-out cursor-pointer hover:-translate-y-1 hover:shadow-2xl ${selectedFilter === 'E-verification' ? '-translate-y-1 shadow-2xl ring-2 ring-white scale-105' : 'shadow-lg'}`}>
                <div className="text-white text-sm font-bold">E-verification</div>
                <div className="text-2xl font-black text-white">{data.filter(itr => itr.status === 'E-verification' && getIsTakenByMe(itr)).length}</div>
              </div>
            )}
            {flowPermissions.completed !== 0 && (
              <div onClick={() => { setSelectedFilter('Completed'); setCurrentPage(1); }} className={`bg-green-600 hover:bg-green-700 flex items-center px-4 py-0 gap-2 rounded-xl transition-all duration-300 ease-in-out cursor-pointer hover:-translate-y-1 hover:shadow-2xl ${selectedFilter === 'Completed' ? '-translate-y-1 shadow-2xl ring-2 ring-white scale-105' : 'shadow-lg'}`}>
                <div className="text-white text-sm font-bold">Completed</div>
                <div className="text-2xl font-black text-white">{data.filter(itr => itr.status === 'Completed' && getIsTakenByMe(itr)).length}</div>
              </div>
            )}
            {flowPermissions.rejected !== 0 && (
              <div
                onClick={() => { setSelectedFilter('Rejected'); setCurrentPage(1); }}
                className={`relative group bg-red-600 hover:bg-red-700 flex items-center px-4 py-0 gap-2 rounded-xl transition-all duration-300 ease-in-out cursor-pointer hover:-translate-y-1 hover:shadow-2xl ${selectedFilter === 'Rejected' ? '-translate-y-1 shadow-2xl ring-2 ring-white scale-105' : 'shadow-lg'}`}
              >
                <div className="text-white text-sm font-bold">Rejected</div>
                <div className="text-2xl font-black text-white">{data.filter(itr => itr.status === 'Rejected').length}</div>
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 hidden group-hover:block bg-gray-900/90 text-white text-[10px] py-1.5 px-3 rounded-lg whitespace-nowrap backdrop-blur-sm border border-white/10 shadow-xl z-50">
                  <div className="relative">
                    All the past record of the rejection made by you
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 border-8 border-transparent border-b-gray-900/90"></div>
                  </div>
                </div>
              </div>
            )}

            {flowPermissions.total_itr !== 0 && (
              <div
                onClick={() => { setSelectedFilter('Total'); setCurrentPage(1); }}
                className={`relative group bg-blue-700 hover:bg-blue-800 flex items-center px-4 py-0 gap-2 rounded-xl transition-all duration-300 ease-in-out cursor-pointer hover:-translate-y-1 hover:shadow-2xl ${selectedFilter === 'Total' ? '-translate-y-1 shadow-2xl ring-2 ring-white scale-105' : 'shadow-lg'}`}
              >
                <div className="text-white text-sm font-bold">Total ITR</div>
                <div className="text-2xl font-black text-white">{data.filter(itr => getIsTakenByMe(itr)).length}</div>
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 hidden group-hover:block bg-gray-900/90 text-white text-[10px] py-1.5 px-3 rounded-lg whitespace-nowrap backdrop-blur-sm border border-white/10 shadow-xl z-50">
                  <div className="relative">
                    Summary of all records assigned to you
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 border-8 border-transparent border-b-gray-900/90"></div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="bg-purple-50/50 p-4 rounded-2xl border border-purple-100 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-black text-purple-400 uppercase tracking-widest ml-1">Created From</label>
                <div className="relative group">
                  <i className="fas fa-calendar-alt absolute left-3 top-1/2 -translate-y-1/2 text-purple-300 text-xs"></i>
                  <input
                    type="date"
                    className="w-full pl-9 pr-3 py-2 bg-white border border-purple-100 rounded-xl text-xs font-bold focus:ring-2 focus:ring-purple-500 outline-none transition-all"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      setCurrentPage(1);
                    }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-black text-purple-400 uppercase tracking-widest ml-1">Created To</label>
                <div className="relative group">
                  <i className="fas fa-calendar-check absolute left-3 top-1/2 -translate-y-1/2 text-purple-300 text-xs"></i>
                  <input
                    type="date"
                    className="w-full pl-9 pr-3 py-2 bg-white border border-purple-100 rounded-xl text-xs font-bold focus:ring-2 focus:ring-purple-500 outline-none transition-all"
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setCurrentPage(1);
                    }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-black text-purple-400 uppercase tracking-widest ml-1">Customer Type</label>
                <div className="relative group">
                  <i className="fas fa-user-tag absolute left-3 top-1/2 -translate-y-1/2 text-purple-300 text-xs"></i>
                  <select
                    className="w-full pl-9 pr-3 py-2 bg-white border border-purple-100 rounded-xl text-xs font-bold focus:ring-2 focus:ring-purple-500 outline-none appearance-none transition-all cursor-pointer"
                    value={customerTypeFilter}
                    onChange={(e) => {
                      setCustomerTypeFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="all">All Types</option>
                    <option value="PRIME">Prime</option>
                    <option value="NON PRIME">Non-Prime</option>
                  </select>
                  <i className="fas fa-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-purple-300 text-[10px] pointer-events-none"></i>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-black text-purple-400 uppercase tracking-widest ml-1">Assmt. Year</label>
                <div className="relative group">
                  <i className="fas fa-history absolute left-3 top-1/2 -translate-y-1/2 text-purple-300 text-xs"></i>
                  <select
                    className="w-full pl-9 pr-3 py-2 bg-white border border-purple-100 rounded-xl text-xs font-bold focus:ring-2 focus:ring-purple-500 outline-none appearance-none transition-all cursor-pointer"
                    value={assessmentYearFilter}
                    onChange={(e) => {
                      setAssessmentYearFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="all">All Years</option>
                    {availableYears.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                  <i className="fas fa-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-purple-300 text-[10px] pointer-events-none"></i>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-black text-purple-400 uppercase tracking-widest ml-1">Filling Type</label>
                <div className="relative group flex items-center gap-2">
                  <div className="relative flex-1">
                    <i className="fas fa-file-invoice absolute left-3 top-1/2 -translate-y-1/2 text-purple-300 text-xs"></i>
                    <select
                      className="w-full pl-9 pr-3 py-2 bg-white border border-purple-100 rounded-xl text-xs font-bold focus:ring-2 focus:ring-purple-500 outline-none appearance-none transition-all cursor-pointer"
                      value={fillingTypeFilter}
                      onChange={(e) => {
                        setFillingTypeFilter(e.target.value);
                        setCurrentPage(1);
                      }}
                    >
                      <option value="all">All Fillings</option>
                      <option value="New">New</option>
                      <option value="Renew">Renew</option>
                    </select>
                    <i className="fas fa-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-purple-300 text-[10px] pointer-events-none"></i>
                  </div>
                  <button
                    onClick={() => {
                      setStartDate('');
                      setEndDate('');
                      setCustomerTypeFilter('all');
                      setAssessmentYearFilter('all');
                      setFillingTypeFilter('all');
                      setLocalSearchQuery('');
                      setSearchQuery('');
                      setCurrentPage(1);
                    }}
                    className="p-2 bg-white border border-purple-100 text-purple-400 rounded-xl hover:bg-purple-500 hover:text-white transition-all shadow-sm group"
                    title="Clear All Filters"
                  >
                    <i className="fas fa-sync-alt text-xs group-hover:rotate-180 transition-transform duration-500"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Full Width Search Bar */}
          <div className="mb-6 w-full">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative group flex-1">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-purple-400 group-focus-within:text-purple-600 transition-colors">
                  <i className="fas fa-search text-sm"></i>
                </div>
                <input
                  type="text"
                  placeholder="Search across all customer records (Name, PAN, Mobile)..."
                  value={localSearchQuery}
                  onChange={(e) => setLocalSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setSearchQuery(localSearchQuery);
                      setCurrentPage(1);
                    }
                  }}
                  className="block w-full pl-12 pr-4 py-3 border-2 border-purple-50 rounded-2xl leading-5 bg-purple-50/30 placeholder-purple-300 focus:outline-none focus:ring-4 focus:ring-purple-500/10 focus:border-purple-500 focus:bg-white transition-all shadow-sm font-medium text-lg"
                />
              </div>
              <button
                onClick={() => {
                  setSearchQuery(localSearchQuery);
                  setCurrentPage(1);
                }}
                className="px-8 py-3 bg-purple-600 text-white font-bold rounded-2xl hover:bg-purple-700 transition-all active:scale-95 shadow-md flex items-center justify-center gap-2"
              >
                <i className="fas fa-search"></i>
                SEARCH
              </button>
            </div>
          </div>

          <div className="mb-4 flex items-center justify-between bg-purple-50 p-2 rounded-lg border border-purple-100">
            <div className="text-[10px] font-bold text-purple-700 uppercase tracking-widest flex items-center gap-2">
              <i className="fas fa-filter text-purple-400 text-xs"></i>
              Active View: <span className="bg-purple-600 text-white px-2 py-0.5 rounded shadow-sm">{selectedFilter}</span>
            </div>
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest flex items-center gap-2">
              <i className="fas fa-search-plus text-gray-400 text-xs shadow-sm"></i>
              Results: <span className="text-purple-700 bg-white px-2 py-0.5 rounded shadow-sm">{filteredData.length}</span>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[600px] overflow-y-auto custom-scrollbar">
            <table className="min-w-full bg-white border border-gray-300 shadow-md rounded-lg">
              <thead className="sticky top-0 z-10 shadow-sm">
                <tr className="bg-gray-100 font-bold border-b border-gray-200">
                  {itrFields.map(field => (
                    <th key={field} className="py-2 px-4 border-b text-left bg-gray-100">
                      {field === 'time' ? (
                        <div
                          className="flex items-center gap-2 cursor-pointer hover:text-purple-600 transition-colors"
                          onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                        >
                          TIME
                          {sortOrder === 'asc' ? <FaSortAmountUp /> : <FaSortAmountDown />}
                        </div>
                      ) : (
                        field.charAt(0).toUpperCase() + field.slice(1).toLowerCase()
                      )}
                    </th>
                  ))}
                  <th className="py-2 px-4 border-b text-left bg-gray-100">Assigned CA</th>
                  <th className="py-2 px-4 border-b text-left bg-gray-100">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredData
                  .slice((currentPage - 1) * 10, currentPage * 10)
                  .map((row, index) => (
                    <tr key={index} className={`hover:bg-gray-50`}>
                      {itrFields.map(field => (
                        <td key={field} className="py-2 px-4 border-b text-sm">
                          {field === 'time' ? (
                            row.snapshot_date ? new Date(row.snapshot_date).toLocaleDateString('en-GB') : 'N/A'
                          ) : field === 'status' ? (
                            (() => {
                              const status = row[field] || 'Pending';
                              let bgColor = '#FFA500'; // Default Pending

                              if (status === 'Pending') bgColor = '#FFA500';
                              else if (status === 'In Progress') bgColor = '#2196F3';
                              else if (status === 'Filled') bgColor = '#9C27B0';
                              else if (status === 'E-verification') bgColor = '#00BCD4';
                              else if (status === 'Completed') bgColor = '#4CAF50';
                              else if (status === 'Rejected') bgColor = '#F44336';

                              return (
                                <span
                                  className="px-2 w-24 text-center inline-block text-[10px] leading-5 font-semibold rounded-full p-1 text-white uppercase tracking-tighter"
                                  style={{ backgroundColor: bgColor }}
                                >
                                  {status}
                                </span>
                              );
                            })()
                          ) : (
                            row[field]
                          )}
                        </td>
                      ))}
                      <td className="py-2 px-4 text-sm">
                        {row.ca_id ? (caList.find(ca => ca.id === row.ca_id)?.name || 'Assigned') : (
                          <span className="text-gray-400 italic">Not Assigned</span>
                        )}
                      </td>
                      <td className="py-2 px-4 flex gap-2">
                        <button
                          onClick={async () => {
                            // Check if ITR needs to be taken first
                            if (row.status !== 'In Progress' && row.status !== 'Completed' && row.status !== 'Filled' && row.status !== 'E-verification' && row.status !== 'Rejected') {
                              const confirmResult = await Swal.fire({
                                title: 'Take ITR?',
                                text: 'Do you want to take this ITR?',
                                icon: 'question',
                                showCancelButton: true,
                                confirmButtonColor: '#7A306D',
                                cancelButtonColor: '#d33',
                                confirmButtonText: 'Yes, Take it!'
                              });

                              if (confirmResult.isConfirmed) {
                                try {
                                  await takeITR(row.itr_id || row.id);
                                  // Refresh data
                                  const result = await getCustomersITR();
                                  setData(result.data);
                                  // Find the updated row to view
                                  const updatedRow = result.data.find(r => (r.itr_id === row.itr_id) || (r.id === row.id));
                                  if (updatedRow) {
                                    setSelectedCustomer(updatedRow);
                                    setIsViewModalOpen(true);
                                  }
                                } catch (err) {
                                  console.error('Error taking ITR:', err);
                                  Swal.fire({
                                    icon: 'error',
                                    title: 'Error',
                                    text: err || 'Failed to take ITR.',
                                    confirmButtonColor: '#7A306D'
                                  });
                                }
                              }
                            } else {
                              // Already taken or in a status where we just view
                              setSelectedCustomer(row);
                              setIsViewModalOpen(true);
                            }
                          }}
                          className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-[10px] font-bold"
                        >
                          View
                        </button>
                        {/* {row.status === 'In Progress' && <button
                            onClick={async () => {
                              if (!window.confirm('Are you sure you want to toggle agent edit?')) return;
                              try {
                                await toggleAgentEdit(row.itr_id);
                                // Refresh data
                                const result = await getCustomersITR();
                                setData(result.data);
                              } catch (err) {
                                console.error('Error toggling agent edit:', err);
                              }
                            }}

                            className={`px-3 py-1 rounded text-[10px] font-bold text-white ${row.agentedit ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'}`}
                          >
                            {row.agentedit ? 'Disable Edit' : 'Enable Edit'}
                          </button>} */}

                        {(row.Ca_doc1 || row.Ca_doc2 || row.Ca_doc3 || row.Superadmin_doc1) && (
                          <button
                            onClick={() => {
                              setSelectedCustomerForDownload(row);
                              setIsDownloadModalOpen(true);
                            }}
                            className="p-2 mr-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-lg transition-all active:scale-95 shadow-sm border border-emerald-100"
                            title="Download CA/Superadmin Documents"
                          >
                            <FaDownload className='h-4 w-4' />
                          </button>
                        )}
                        {(row.status == "Rejected") && <button className='bg-blue-500 text-white hover:bg-blue-600 px-3 rounded-md text-[10px] font-bold' onClick={() => {
                          setSelectedCustomer(row);
                          setIsReappliedModalOpen(true);
                        }}>InProgress</button>}

                        {flowPermissions.itr_history !== 0 && (
                          <button
                            onClick={() => handleViewHistory(row.itr_id || row.id)}
                            className="bg-purple-500 hover:bg-purple-600 text-white px-3 py-1 rounded text-[10px] font-bold"
                            title="Payment History"
                          >
                            History
                          </button>
                        )}
                        {flowPermissions.flow !== 0 && <button
                          onClick={() => handleViewITRFlow(row)}
                          className="bg-[#7A306D] hover:bg-[#95598A] text-white px-3 py-1 rounded text-[10px] font-bold"
                          title="ITR Flow"
                        >
                          Flow
                        </button>}


                      </td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="px-6 py-8 flex flex-col md:flex-row items-center justify-between border-t border-gray-100 bg-gray-50/30 mt-6 rounded-b-xl gap-6">
            <div className="flex-1 flex justify-between w-full md:hidden">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="relative inline-flex items-center px-6 py-3 border border-gray-200 text-xs font-black uppercase tracking-widest rounded-2xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
              >
                Prev
              </button>
              <button
                onClick={() => {
                  const total = filteredData.length;
                  setCurrentPage(prev => Math.min(prev + 1, Math.ceil(total / 10)));
                }}
                disabled={(() => {
                  const total = filteredData.length;
                  return currentPage === Math.ceil(total / 10) || total === 0;
                })()}
                className="relative inline-flex items-center px-6 py-3 border border-gray-200 text-xs font-black uppercase tracking-widest rounded-2xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
              >
                Next
              </button>
            </div>
            <div className="hidden md:flex-1 md:flex md:items-center md:justify-between">
              <div>
                <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">
                  {(() => {
                    const total = filteredData.length;
                    return (
                      <>
                        Showing <span className="text-purple-600">{(currentPage - 1) * 10 + 1}</span> - <span className="text-purple-600">{Math.min(currentPage * 10, total)}</span> of{' '}
                        <span className="text-gray-900">{total}</span> records
                      </>
                    );
                  })()}
                </p>
              </div>
              <nav className="relative z-0 inline-flex gap-2" aria-label="Pagination">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-4 py-3 rounded-2xl border border-gray-100 bg-white text-gray-500 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-gray-100 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                >
                  <i className="fas fa-chevron-left text-xs"></i>
                </button>

                {(() => {
                  const total = filteredData.length;
                  return getPaginationRange(currentPage, Math.ceil(total / 10)).map((page, index) => (
                    <button
                      key={index}
                      onClick={() => typeof page === 'number' && setCurrentPage(page)}
                      className={`relative inline-flex items-center px-5 py-3 rounded-2xl text-xs font-black tracking-widest transition-all duration-300 min-w-[48px] justify-center ${currentPage === page
                        ? 'z-10 bg-purple-600 text-white shadow-xl shadow-purple-100 scale-110'
                        : page === '...'
                          ? 'text-gray-400 cursor-default'
                          : 'bg-white border border-gray-100 text-gray-500 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 shadow-sm active:scale-90'
                        }`}
                    >
                      {page}
                    </button>
                  ));
                })()}

                <button
                  onClick={() => {
                    const total = filteredData.length;
                    setCurrentPage(prev => Math.min(prev + 1, Math.ceil(total / 10)));
                  }}
                  disabled={(() => {
                    const total = filteredData.length;
                    return currentPage === Math.ceil(total / 10) || total === 0;
                  })()}
                  className="relative inline-flex items-center px-4 py-3 rounded-2xl border border-gray-100 bg-white text-gray-500 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-gray-100 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                >
                  <i className="fas fa-chevron-right text-xs"></i>
                </button>
              </nav>
            </div>
          </div>
        </div>
        {selectedCustomer && (
          <ViewCustomerModal
            isOpen={isViewModalOpen}
            onClose={() => setIsViewModalOpen(false)}
            customerViewData={selectedCustomer}
            openEditModal={openEditModal}
            closeCustomerViewModal={() => setIsViewModalOpen(false)}
            setPreviewFile={setPreviewFile}
            setPreviewType={setPreviewType}
            setShowModal={setShowModal}
            caList={caList}
            onAssignCA={async (itrId, caId) => {
              try {
                await assignCAtoITR(itrId, caId);
                const result = await getCustomersITR();
                setData(result.data);
                // Update selected customer to reflect changes in modal
                const updatedCustomer = result.data.find(c => c.itr_id === itrId);
                if (updatedCustomer) setSelectedCustomer(updatedCustomer);
              } catch (err) {
                console.error('Error assigning CA:', err);
                throw err;
              }
            }}
            onReject={() => {
              setRejectingItrId(selectedCustomer.itr_id || selectedCustomer.id);
              setIsRejectModalOpen(true);
              setIsViewModalOpen(false); // Close view modal when opening reject modal
            }}
            permissions={permissions}
            flowPermissions={flowPermissions}
            onRefresh={handleRefresh}
          />
        )}
        {
          isEditModalOpen && (
            <EditCustomerModal
              isOpen={isEditModalOpen}
              onClose={() => setIsEditModalOpen(false)}
              editFormData={editFormData}
              handleEditChange={handleEditChange}
              handleEditSubmit={handleEditSubmit}
              setPreviewFile={setPreviewFile}
              setPreviewType={setPreviewType}
              setShowModal={setShowModal}
              permissions={permissions}
              isSaving={isSaving}
            />
          )
        }

        {
          isReappliedModalOpen && selectedCustomer && (
            <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 px-2">
              <div className="bg-white rounded-lg shadow-lg p-6 min-w-full md:min-w-[400px] relative">
                <button
                  className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
                  onClick={() => {
                    setIsReappliedModalOpen(false);
                    setReappliedSolvedChecked(false);
                    setReappliedChangeStatusChecked(false);
                  }}
                >
                  <IoMdClose size={24} />
                </button>
                <h3 className="text-lg font-bold mb-4">Reapplied Application</h3>
                <div className="mb-4">
                  <p className="text-sm text-gray-600"><b>Customer PAN:</b> {selectedCustomer.pan_number}</p>
                  <p className="text-sm text-gray-600"><b>Assessment Year:</b> {selectedCustomer.asst_year}</p>
                </div>
                <div className="mb-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      className="mr-2"
                      checked={reappliedSolvedChecked}
                      onChange={(e) => setReappliedSolvedChecked(e.target.checked)}
                    />
                    Are you sure you solved the issue and Ready to Reapplied.
                  </label>
                </div>
                <div className="mb-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      className="mr-2"
                      checked={reappliedChangeStatusChecked}
                      onChange={(e) => setReappliedChangeStatusChecked(e.target.checked)}
                    />
                    Are you sure for change the status and Reapplied
                  </label>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Previous Rejection Comment</label>
                  <p className='text-red-500 font-medium'>{selectedCustomer.reason}</p>
                </div>
                {selectedCustomer.extra_charge && (
                  <div className="mb-4 p-3 bg-red-50 rounded-lg border border-red-100">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-semibold text-red-700">Extra Charge:</span>
                      <span className="text-lg font-bold text-red-600">₹{selectedCustomer.extra_charge}</span>
                    </div>
                    <p className="text-xs text-red-500 mt-1 italic flex items-center gap-1">
                      <i className="fas fa-info-circle"></i>
                      Note: These charges have not been paid yet.
                    </p>
                  </div>
                )}
                <div className="flex justify-end gap-2 border-t pt-4">
                  <button
                    onClick={() => {
                      setIsReappliedModalOpen(false);
                      setReappliedSolvedChecked(false);
                      setReappliedChangeStatusChecked(false);
                    }}
                  >Cancel</button>
                  <button
                    disabled={!(reappliedSolvedChecked && reappliedChangeStatusChecked)}
                    className={`px-3 py-1 rounded text-sm text-white ${reappliedSolvedChecked && reappliedChangeStatusChecked ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300 cursor-not-allowed'}`}
                    onClick={async () => {
                      try {
                        // call backend to reapply (clear comment and set status to In Progress)
                        const { reapplyITR } = await import('../api/subadmin');
                        await reapplyITR(selectedCustomer.itr_id);
                        // Automatically take the ITR after reapply
                        await takeITR(selectedCustomer.itr_id);

                        // Refresh data
                        const result = await getCustomersITR();
                        setData(result.data);
                        setIsReappliedModalOpen(false);
                        setReappliedSolvedChecked(false);
                        setReappliedChangeStatusChecked(false);

                        // Find the updated ITR and open view modal
                        const updatedITR = result.data.find(itr => (itr.itr_id === selectedCustomer.itr_id) || (itr.id === selectedCustomer.itr_id));
                        if (updatedITR) {
                          setSelectedCustomer(updatedITR);
                          setIsViewModalOpen(true);
                        }

                        // fetch taken itrs to update counts
                        const takenResult = await getTakenITRs();
                        setTakenItrs(takenResult.data || []);
                      } catch (err) {
                        console.error('Error reapplying ITR:', err);
                        Swal.fire({
                          icon: 'error',
                          title: 'Reapply Failed',
                          text: 'Failed to reapply ITR, Already assigned.',
                          confirmButtonColor: '#7A306D'
                        });
                      }
                    }}
                  >Reapply</button>
                </div>
              </div>
            </div>
          )
        }

        {
          isRejectModalOpen && (
            <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 px-2">
              <div className="bg-white rounded-lg shadow-lg p-6 min-w-full md:min-w-[450px] relative">
                <button
                  className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
                  onClick={() => {
                    setIsRejectModalOpen(false);
                    setRejectComment('');
                    setRejectChecked(false);
                    setRejectingItrId(null);
                    setRejectType('reason');
                    setExtraCharge('');
                  }}
                >
                  <IoMdClose size={24} />
                </button>
                <h3 className="text-xl font-bold mb-4 text-red-600 flex items-center gap-2">
                  <i className="fas fa-exclamation-triangle"></i>
                  Reject ITR Application
                </h3>

                {/* Rejection Type Switch */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Rejection Mode</label>
                  <div className="flex p-1 bg-gray-100 rounded-lg w-full max-w-[300px]">
                    <button
                      onClick={() => setRejectType('reason')}
                      className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${rejectType === 'reason' ? 'bg-white shadow-sm text-red-600' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                      Reason Only
                    </button>
                    <button
                      onClick={() => setRejectType('payment')}
                      className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${rejectType === 'payment' ? 'bg-white shadow-sm text-red-600' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                      Reason + Extra Payment
                    </button>
                  </div>
                </div>

                {rejectType === 'payment' && (
                  <div className="mb-6 animate-fade-in">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Extra Payment Amount (₹)
                    </label>
                    <input
                      type="number"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-red-500 outline-none"
                      placeholder="Enter amount to be charged..."
                      value={extraCharge}
                      onChange={(e) => setExtraCharge(e.target.value)}
                    />
                  </div>
                )}

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Reason for Rejection
                  </label>
                  <textarea
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-red-500 outline-none h-32 resize-none"
                    placeholder="Please explain why this ITR is being rejected..."
                    value={rejectComment}
                    onChange={(e) => setRejectComment(e.target.value)}
                  />
                </div>

                <div className="mb-6">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-1 w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                      checked={rejectChecked}
                      onChange={(e) => setRejectChecked(e.target.checked)}
                    />
                    <span className="text-sm text-gray-600 font-medium">
                      I confirm that I want to reject this ITR. This will notify the agent and stop current processing.
                    </span>
                  </label>
                </div>

                <div className="flex justify-end gap-3 border-t pt-4">
                  <button
                    onClick={() => {
                      setIsRejectModalOpen(false);
                      setRejectComment('');
                      setRejectChecked(false);
                      setRejectingItrId(null);
                      setRejectType('reason');
                      setExtraCharge('');
                    }}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={!rejectChecked || !rejectComment.trim() || (rejectType === 'payment' && !extraCharge)}
                    onClick={async () => {
                      try {
                        await rejectITR(rejectingItrId, rejectComment, rejectType === 'payment' ? extraCharge : null);
                        const result = await getCustomersITR();
                        setData(result.data);
                        setIsRejectModalOpen(false);
                        setRejectComment('');
                        setRejectChecked(false);
                        setRejectingItrId(null);
                        setRejectType('reason');
                        setExtraCharge('');
                        Swal.fire({
                          icon: 'success',
                          title: 'Rejected',
                          text: 'ITR has been rejected.',
                          confirmButtonColor: '#d33'
                        });
                      } catch (err) {
                        console.error('Error rejecting ITR:', err);
                        Swal.fire({
                          icon: 'error',
                          title: 'Error',
                          text: err || 'Failed to reject ITR',
                          confirmButtonColor: '#d33'
                        });
                      }
                    }}
                    className={`px-4 py-2 rounded-md text-white font-bold transition-all ${rejectChecked && rejectComment.trim() && (rejectType === 'reason' || extraCharge)
                      ? 'bg-red-600 hover:bg-red-700 shadow-md'
                      : 'bg-gray-300 cursor-not-allowed'
                      }`}
                  >
                    Submit
                  </button>
                </div>
              </div>
            </div>
          )
        }

        {/* Bulk Import Modal */}
        {
          isImportModalOpen && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[70] px-4">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden transform transition-all">
                <div className="bg-green-600 px-6 py-4 flex justify-between items-center text-white">
                  <h3 className="text-xl font-bold flex items-center gap-2">
                    <i className="fas fa-file-csv"></i>
                    Bulk Import Customers
                  </h3>
                  <button onClick={() => setIsImportModalOpen(false)} className="hover:rotate-90 transition-transform">
                    <IoMdClose size={24} />
                  </button>
                </div>

                <div className="p-6 space-y-6">
                  <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded-r-lg">
                    <p className="text-sm text-blue-700 font-medium">
                      Use our standardized CSV format to import multiple customers at once based on basic details.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <button
                      onClick={downloadTemplate}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-white border-2 border-green-600 text-green-600 rounded-xl font-bold hover:bg-green-50 transition-colors"
                    >
                      <i className="fas fa-download"></i>
                      Download CSV Template
                    </button>
                  </div>

                  <form onSubmit={handleImportSubmit} className="space-y-4 pt-4 border-t">
                    <label className="block text-sm font-bold text-gray-700">Select CSV File</label>
                    <div className="relative border-2 border-dashed border-gray-300 rounded-xl p-4 hover:border-green-500 transition-colors">
                      <input
                        type="file"
                        accept=".csv"
                        onChange={(e) => setImportFile(e.target.files[0])}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <div className="text-center">
                        <i className="fas fa-cloud-upload-alt text-3xl text-gray-400 mb-2"></i>
                        <p className="text-sm text-gray-500">
                          {importFile ? importFile.name : "Drag & drop or click to upload"}
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                      <button
                        type="button"
                        onClick={() => setIsImportModalOpen(false)}
                        className="px-4 py-2 text-gray-600 font-medium"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={importing || !importFile}
                        className={`px-8 py-2 rounded-xl font-bold text-white shadow-lg transition-all ${importing || !importFile ? 'bg-gray-300 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700 hover:scale-105'}`}
                      >
                        {importing ? 'Importing...' : 'Start Import'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )
        }

        <DocumentPreviewModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          previewFile={previewFile}
          previewType={previewType}
        />

        <DownloadDocModal
          isOpen={isDownloadModalOpen}
          onClose={() => {
            setIsDownloadModalOpen(false);
            setSelectedCustomerForDownload(null);
          }}
          customer={selectedCustomerForDownload}
        />

        <PaymentHistoryModal
          isOpen={isHistoryModalOpen}
          onClose={() => setIsHistoryModalOpen(false)}
          historyData={selectedItrHistory}
          loading={loadingHistory}
        />

        {/* ITR Flow Modal */}
        {
          showITRFlowModal && selectedITRFlow && (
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
                        <p className="text-blue-100 text-sm opacity-90">Tracking ID: #{selectedITRFlow.itr_id || selectedITRFlow.id} | Customer: {selectedITRFlow.name}</p>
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
                      <IoMdClose size={24} />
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
                              {itrFlowHistory?.flow?.itr_date ? new Date(itrFlowHistory.flow.itr_date).toLocaleDateString('en-GB') : 'Pending'}
                            </p>
                          </div>
                        </div>

                        {/* Stage 2-5: Processing OR Rejection Milestone */}
                        {selectedITRFlow.status?.toLowerCase() === 'rejected' ? (
                          <div className="relative">
                            <div className="absolute -left-[29px] w-6 h-6 rounded-full border-4 border-white shadow-md z-10 flex items-center justify-center bg-red-500">
                              <i className="fas fa-times text-[10px] text-white"></i>
                            </div>
                            <div className="bg-red-50 rounded-2xl p-6 border-2 border-red-100 shadow-sm transition-all hover:shadow-md">
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-red-500 text-white flex items-center justify-center text-xl shadow-lg shadow-red-200">
                                  <i className="fas fa-exclamation-triangle"></i>
                                </div>
                                <div>
                                  <h5 className="text-lg font-black text-red-900">Application Rejected</h5>
                                  <p className="text-sm text-red-700 font-bold">
                                    {itrFlowHistory?.rejections?.[(itrFlowHistory?.rejections?.length || 0) - 1]?.reason || selectedITRFlow.Comment || 'Review the rejection details on the right.'}
                                  </p>
                                  <p className="text-[10px] text-red-400 uppercase tracking-widest mt-1 font-bold">
                                    Rejected on: {itrFlowHistory?.rejections?.[(itrFlowHistory?.rejections?.length || 0) - 1]?.created_at ? new Date(itrFlowHistory.rejections[itrFlowHistory.rejections.length - 1].created_at).toLocaleDateString('en-GB') : 'N/A'}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <>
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
                                      {new Date(itrFlowHistory.flow.subadmin_take_date).toLocaleDateString('en-GB')}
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
                                    <div className="grid grid-cols-3 gap-4">
                                      <div>
                                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">Assigned By</p>
                                        <p className="text-xs text-gray-700 font-bold">
                                          {[...(itrFlowHistory?.assignments || [])].reverse().find(asg => asg.assigned_to_username === itrFlowHistory?.flow?.ca_name)?.assigned_by_username || itrFlowHistory?.flow?.subadmin_username}
                                        </p>
                                      </div>
                                      <div>
                                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">Assigned To</p>
                                        <p className="text-xs text-gray-700 font-bold">{itrFlowHistory.flow.ca_name}</p>
                                      </div>
                                      <div>
                                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">Assignment Date</p>
                                        <p className="text-xs text-gray-600">{new Date(itrFlowHistory.flow.ca_assign_date).toLocaleDateString('en-GB')}</p>
                                      </div>
                                    </div>
                                    {itrFlowHistory.flow.ca_filled_date && (
                                      <div className="pt-3 border-t border-purple-100/50">
                                        <p className="text-[10px] font-bold text-purple-400 uppercase tracking-tighter mb-1">Filing Completed</p>
                                        <p className="text-xs text-purple-700 font-bold flex items-center gap-2">
                                          <i className="fas fa-file-invoice text-purple-400"></i>
                                          {new Date(itrFlowHistory.flow.ca_filled_date).toLocaleDateString('en-GB')}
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
                                    Verified on: {new Date(itrFlowHistory.flow.everification_date).toLocaleDateString('en-GB')}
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
                                      <p className="text-sm text-emerald-700 font-bold">Successfully completed on {new Date(itrFlowHistory.flow.completed_date).toLocaleDateString('en-GB')}</p>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Right Side: Rejection History & Details */}
                    <div className="lg:col-span-5 space-y-6">
                      {/* Assignment History */}
                      <div className="bg-white rounded-2xl border-2 border-blue-50 overflow-hidden flex flex-col max-h-[300px]">
                        <div className="bg-blue-50 px-6 py-4 flex items-center justify-between border-b border-blue-100">
                          <h4 className="font-bold text-blue-800 flex items-center gap-2">
                            <i className="fas fa-exchange-alt text-blue-500"></i>
                            Assignment History
                          </h4>
                          <span className="text-[10px] font-bold bg-white text-blue-600 px-3 py-1 rounded-full shadow-sm">
                            {itrFlowHistory?.assignments?.length || 0} Events
                          </span>
                        </div>
                        <div className="p-4 overflow-y-auto custom-scrollbar flex-1 space-y-3">
                          {itrFlowHistory?.assignments?.length > 0 ? (
                            itrFlowHistory.assignments.map((asg, i) => (
                              <div key={asg.id} className="relative pl-4 before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:bg-blue-200 before:rounded-full">
                                <div className="bg-gray-50 rounded-xl p-3 border border-gray-100 group transition-all hover:border-blue-200">
                                  <div className="flex justify-between items-start mb-1">
                                    <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-md bg-blue-100 text-blue-700`}>
                                      {asg.status}
                                    </span>
                                    <span className="text-[10px] text-gray-400">{new Date(asg.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}</span>
                                  </div>
                                  <div className="text-xs space-y-1">
                                    <p className="text-gray-600"><span className="font-bold text-gray-400">By:</span> {asg.assigned_by_username}</p>
                                    <p className="text-gray-800"><span className="font-bold text-gray-400">To:</span> <span className="font-bold">{asg.assigned_to_username}</span> ({asg.assigned_to_type})</p>
                                  </div>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="h-full flex flex-col items-center justify-center text-gray-300 py-6">
                              <i className="fas fa-user-clock text-3xl mb-2 opacity-20"></i>
                              <p className="text-xs font-medium">No assignment history</p>
                            </div>
                          )}
                        </div>
                      </div>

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
                                    <span className="text-[10px] text-gray-400">{new Date(rej.created_at).toLocaleDateString('en-GB')}</span>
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
          )
        }

      </div>
    </div>
  );
}
