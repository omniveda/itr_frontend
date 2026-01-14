import React, { useState, useEffect, useMemo } from 'react';
import { getITRs, reapplyWithWallet } from '../api/itr';
import { getITRHistory } from '../api/subadmin';
import { FaFileDownload, FaDownload, FaCheckSquare, FaSquare, FaRegCopy } from "react-icons/fa";
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { CiFilter } from "react-icons/ci";
import { getWalletBalance } from '../api/wallet';
import LowBalanceAlert from '../components/wallet/LowBalanceAlert';
import Swal from 'sweetalert2';
import API from '../api/axios';
import DocumentPreviewModal from '../components/modals/DocumentPreviewModal';

export default function ITRHistory() {
  const [itrs, setItrs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedITR, setSelectedITR] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [snapshotData, setSnapshotData] = useState(null);
  const [snapshotLoading, setSnapshotLoading] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [previewType, setPreviewType] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [selectedItrForDocs, setSelectedItrForDocs] = useState(null);
  const [wbalance, setWbalance] = useState('');
  const [downloadStatus, setDownloadStatus] = useState('');
  const [filters, setFilters] = useState({
    customerName: '',
    panNumber: '',
    assessmentYear: '',
    mobileNo: '',
    status: '',
    createdFrom: '',
    createdTo: '',
    updatedFrom: '',
    updatedTo: ''
  });
  const [showReapplyModal, setShowReapplyModal] = useState(false);
  const [itrForReapply, setItrForReapply] = useState(null);
  const [reapplying, setReapplying] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('wallet');
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedItrHistory, setSelectedItrHistory] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  // const [showITRFlowModal, setShowITRFlowModal] = useState(false);
  // const [selectedITRFlow, setSelectedITRFlow] = useState(null);
  // const [itrFlowHistory, setItrFlowHistory] = useState(null);

  const fetchSnapshot = async (itrId) => {
    setSnapshotLoading(true);
    try {
      const response = await API.get(`/customer/snapshot/${itrId}`);
      setSnapshotData(response.data);
    } catch (err) {
      console.error('Error fetching snapshot:', err);
      setSnapshotData(null);
    } finally {
      setSnapshotLoading(false);
    }
  };

  const handleEditSnapshotSubmit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      await API.put(`/customer/snapshot/${selectedITR.id}`, editFormData);
      Swal.fire('Success', 'Snapshot updated successfully!', 'success');
      setShowEditModal(false);
      // Refresh snapshot data
      fetchSnapshot(selectedITR.id);
      // Refresh ITR list to update agentedit status
      const data = await getITRs();
      setItrs(data);
    } catch (err) {
      console.error('Error updating snapshot:', err);
      Swal.fire('Error', err.response?.data?.message || 'Failed to update snapshot', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  useEffect(() => {
    const fetchITRs = async () => {
      try {
        const data = await getITRs();
        const account = JSON.parse(localStorage.getItem('user'));
        setWbalance(account.wbalance);
        setDownloadStatus(account.isdownload);
        // Fetch current wallet balance from API
        const walletData = await getWalletBalance();
        setWbalance(walletData.balance);
        // Filter for completed ITRs only
        // const completedITRs = data.filter(itr => itr.status === 'Completed');
        setItrs(data);
      } catch (err) {
        setError('Failed to fetch ITR history');
        console.error('Error fetching ITRs:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchITRs();
  }, []);

  const statusCounts = useMemo(() => {
    return itrs.reduce((acc, itr) => {
      acc[itr.status] = (acc[itr.status] || 0) + 1;
      return acc;
    }, { Completed: 0, Rejected: 0, Pending: 0, 'E-verification': 0, Filled: 0 });
  }, [itrs]);

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    const Toast = Swal.mixin({
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
      didOpen: (toast) => {
        toast.addEventListener('mouseenter', Swal.stopTimer)
        toast.addEventListener('mouseleave', Swal.resumeTimer)
      }
    });

    Toast.fire({
      icon: 'success',
      title: 'Copied successfully'
    });
  };

  // const handleViewITRFlow = async (itr) => {
  //   setSelectedITRFlow(itr);
  //   try {
  //     const token = localStorage.getItem('token');
  //     const response = await axios.get(`http://85.217.170.83/customer/itr-flow/${itr.id}`, {
  //       headers: { Authorization: `Bearer ${token}` }
  //     });
  //     setItrFlowHistory(response.data);
  //   } catch (error) {
  //     console.error('Error fetching ITR flow history:', error);
  //     setItrFlowHistory(null);
  //   }
  //   setShowITRFlowModal(true);
  // };

  const handleViewHistory = async (itrId) => {
    setLoadingHistory(true);
    setIsHistoryModalOpen(true);
    try {
      const result = await getITRHistory(itrId);
      setSelectedItrHistory(result);
    } catch (err) {
      console.error('Error fetching history:', err);
      Swal.fire('Error', 'Failed to fetch payment history.', 'error');
      setIsHistoryModalOpen(false);
    } finally {
      setLoadingHistory(false);
    }
  };

  const PaymentHistoryModal = ({ isOpen, onClose, historyData, loading }) => {
    if (!isOpen) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[70]">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden animate-slideUp">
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

          <div className="p-6 overflow-y-auto flex-1 bg-white border-t border-b">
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

          <div className="px-6 py-4 bg-gray-50 flex justify-end">
            <button onClick={onClose} className="px-6 py-2 bg-purple-600 text-white font-bold rounded-lg hover:bg-purple-700 transition-colors shadow-md">
              Close
            </button>
          </div>
        </div>
      </div>
    );
  };


  if (loading) {
    return (
      <div className="bg-purple-100 min-h-screen p-5">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-10">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading ITR History...</p>
          </div>
        </div>


      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-purple-100 min-h-screen p-5">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-10">
            <p className="text-red-600">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  // Filter ITRs based on search term (PAN, Name, Mobile) and filters
  const filteredItrs = itrs.filter(itr => {
    const matchesSearch = !searchTerm ||
      (itr.customer_pan && itr.customer_pan.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (itr.customer_name && itr.customer_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (itr.customer_mobile_no && itr.customer_mobile_no.includes(searchTerm));
    const matchesCustomerName = !filters.customerName || (itr.customer_name && itr.customer_name.toLowerCase().includes(filters.customerName.toLowerCase()));
    const matchesPanNumber = !filters.panNumber || (itr.customer_pan && itr.customer_pan.toLowerCase().includes(filters.panNumber.toLowerCase()));
    const matchesAssessmentYear = !filters.assessmentYear || (itr.asst_year && itr.asst_year.toString().includes(filters.assessmentYear));
    const matchesMobileNo = !filters.mobileNo || (itr.customer_mobile_no && itr.customer_mobile_no.includes(filters.mobileNo));
    const matchesStatus = !filters.status || itr.status === filters.status;
    const matchesCreatedFrom = !filters.createdFrom || new Date(itr.created_at) >= new Date(filters.createdFrom);
    const matchesCreatedTo = !filters.createdTo || new Date(itr.created_at) <= new Date(filters.createdTo);
    const matchesUpdatedFrom = !filters.updatedFrom || (itr.updated_at && new Date(itr.updated_at) >= new Date(filters.updatedFrom));
    const matchesUpdatedTo = !filters.updatedTo || (itr.updated_at && new Date(itr.updated_at) <= new Date(filters.updatedTo));

    return matchesSearch && matchesCustomerName && matchesPanNumber && matchesAssessmentYear && matchesMobileNo && matchesStatus && matchesCreatedFrom && matchesCreatedTo && matchesUpdatedFrom && matchesUpdatedTo;
  });

  return (
    <div className="flex-1 ml-64 bg-purple-100 min-h-screen p-5 pt-24">
      <div className="max-w-7xl mx-auto">
        {/* Low Balance Alert */}
        <LowBalanceAlert
          balance={wbalance}
          threshold={1000}
          onTopUpClick={() => alert('Please contact superadmin for wallet recharge')}
        />

        <div className="bg-white rounded-xl shadow-lg p-6">
          <h1 className="text-3xl font-bold text-center text-gray-900 mb-6">ITR History</h1>

          {/* Search Box */}
          <div className="mb-6 flex justify-between">
            <div className=''>
              <label htmlFor="pan-search" className="block text-sm font-medium text-gray-700 mb-2">
                Search by PAN, Name, or Mobile
              </label>
              <input
                type="text"
                id="pan-search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Enter PAN, Name, or Mobile..."
                className="w-full max-w-xl px-6 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
              /></div>
            <div className='flex gap-2 items-end'>
              <div
                onClick={() => setFilters(prev => ({ ...prev, status: '' }))}
                className={`px-3 py-1 flex items-center gap-2 rounded-xl shadow-md cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 ${!filters.status ? 'bg-purple-600 ring-2 ring-purple-300' : 'bg-[#7A306D]'}`}
              >
                <div className="text-white text-sm font-medium">All ({itrs.length})</div>
              </div>
              <div
                onClick={() => setFilters(prev => ({ ...prev, status: 'Completed' }))}
                className={`px-3 py-1 flex items-center gap-2 rounded-xl shadow-md cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 ${filters.status === 'Completed' ? 'bg-green-600 ring-2 ring-green-300' : 'bg-green-600 ring-2 ring-green-300'} hover:bg-green-800 hover:ring-green-300`}
              >
                <div className="text-white text-sm font-medium">Completed ({statusCounts.Completed})</div>
              </div>
              <div
                onClick={() => setFilters(prev => ({ ...prev, status: 'Rejected' }))}
                className={`px-3 py-1 flex items-center gap-2 rounded-xl shadow-md cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 ${filters.status === 'Rejected' ? 'bg-red-600 ring-2 ring-red-300' : 'bg-red-600 ring-2 ring-red-300'} hover:bg-red-800 hover:ring-red-300`}
              >
                <div className="text-white text-sm font-medium">Rejected ({statusCounts.Rejected})</div>
              </div>
              <div
                onClick={() => setFilters(prev => ({ ...prev, status: 'Pending' }))}
                className={`px-3 py-1 flex items-center gap-2 rounded-xl shadow-md cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 ${filters.status === 'Pending' ? 'bg-yellow-600 ring-2 ring-yellow-300' : 'bg-yellow-600 ring-2 ring-yellow-300'} hover:bg-yellow-800 hover:ring-yellow-300`}
              >
                <div className="text-white text-sm font-medium">Pending ({statusCounts.Pending})</div>
              </div>
              <div
                onClick={() => setFilters(prev => ({ ...prev, status: 'E-verification' }))}
                className={`px-3 py-1 flex items-center gap-2 rounded-xl shadow-md cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 ${filters.status === 'E-verification' ? 'bg-[#00BCD4] ring-2 ring-[#00BCD5]' : 'bg-[#00BCD4] ring-2 ring-[#00BCD4]'} hover:bg-[#00BCD5] hover:ring-[#00BCD5]`}
              >
                <div className="text-white text-sm font-medium">E-verification ({statusCounts['E-verification']})</div>
              </div>
              <div
                onClick={() => setFilters(prev => ({ ...prev, status: 'Filled' }))}
                className={`px-3 py-1 flex items-center gap-2 rounded-xl shadow-md cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 ${filters.status === 'Filled' ? 'bg-[#9C27B0] ring-2 ring-[#9C27B0]' : 'bg-[#9C27B0] ring-2 ring-[#9C27B0]'} hover:bg-[#9C27B1] hover:ring-[#9C27B1]`}
              >
                <div className="text-white text-sm font-medium">Filled ({statusCounts.Filled})</div>
              </div>
            </div>


            <div className=''>
              <label className='block text-sm font-medium text-gray-700 mb-2'>Filter</label>
              <CiFilter onClick={() => setShowFilterModal(true)} className='w-[40px] h-[40px] p-2 bg-gray-200 rounded-xl cursor-pointer hover:bg-gray-400 hover:text-white' />
            </div>
          </div>

          {filteredItrs.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-gray-600">
                {searchTerm ? 'No ITRs found matching the search criteria.' : 'No completed ITRs found.'}
              </p>
            </div>
          ) : (
            <div className="">
              <table className="min-w-full bg-white border border-gray-300">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-4 py-3 text-left text-sm font-bold text-gray-500 uppercase tracking-wider">ID</th>
                    <th className="px-4 py-3 text-left text-sm font-bold text-gray-500 uppercase tracking-wider">Customer Name</th>
                    <th className="px-4 py-3 text-left text-sm font-bold text-gray-500 uppercase tracking-wider">PAN Number</th>
                    <th className="px-4 py-3 text-left text-sm font-bold text-gray-500 uppercase tracking-wider">Assessment Year</th>
                    <th className="px-4 py-3 text-left text-sm font-bold text-gray-500 uppercase tracking-wider">Mobile No.</th>
                    <th className="px-4 py-3 text-left text-sm font-bold text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-left text-sm font-bold text-gray-500 uppercase tracking-wider">Created At</th>
                    <th className="px-4 py-3 text-left text-sm font-bold text-gray-500 uppercase tracking-wider">Updated At</th>
                    <th className="px-4 py-3 text-left text-sm font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredItrs.map((itr) => (
                    <tr key={itr.id} className='hover:bg-gray-50 transition-all hover:scale-105 cursor-pointer ease-in-out duration-300'>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-500">
                        {itr.id}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-500">
                        {itr.customer_name}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div className="flex items-center space-x-2">
                          <span>{itr.customer_pan}</span>
                          <button
                            onClick={() => copyToClipboard(itr.customer_pan)}
                            className="text-gray-400 hover:text-purple-600 transition-colors"
                            title="Copy PAN"
                          >
                            <FaRegCopy size={14} />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                        {itr.asst_year}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div className="flex items-center space-x-2">
                          <span>{itr.customer_mobile_no}</span>
                          <button
                            onClick={() => copyToClipboard(itr.customer_mobile_no)}
                            className="text-gray-400 hover:text-purple-600 transition-colors"
                            title="Copy Mobile"
                          >
                            <FaRegCopy size={14} />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap relative group/status">
                        {(() => {
                          const status = itr.status || 'Pending';
                          let bgColor = '#FFA500';

                          if (status === 'Pending') bgColor = '#FFA500';
                          else if (status.includes('Progress')) bgColor = '#2196F3';
                          else if (status === 'Filled') bgColor = '#9C27B0';
                          else if (status === 'E-verification') bgColor = '#00BCD4';
                          else if (status === 'Completed') bgColor = '#4CAF50';
                          else if (status === 'Rejected') bgColor = '#F44336';

                          return (
                            <div className="relative">
                              <span
                                className="px-2 inline-block w-24 text-center text-xs leading-5 font-semibold rounded-full p-2 text-white cursor-help"
                                style={{ backgroundColor: bgColor }}
                              >
                                {status}
                              </span>

                              {status === 'Rejected' && itr.Comment && (
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-gray-300 text-black text-[12px] p-2 rounded shadow-xl opacity-0 invisible group-hover/status:opacity-100 group-hover/status:visible transition-all z-50">
                                  <div className="font-bold border-b border-gray-600 pb-1 mb-1 text-red-600">Rejection Reason:</div>
                                  <div className="whitespace-normal leading-relaxed">{itr.Comment}</div>
                                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-gray-800"></div>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(itr.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                        {itr.updated_at ? new Date(itr.updated_at).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => {
                              setSelectedITR(itr);
                              setShowModal(true);
                              fetchSnapshot(itr.id);
                            }}
                            className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-1 rounded-md text-sm font-medium transition duration-150 ease-in-out"
                          >
                            View
                          </button>
                          {/* <button
                            onClick={() => handleViewITRFlow(itr)}
                            className="bg-[#7A306D] hover:bg-[#95598A] text-white px-3 py-1 rounded-md text-sm font-medium transition duration-150 ease-in-out"
                          >
                            Flow
                          </button> */}
                          {itr.status === 'Rejected' && itr.extra_charge > 0 && (
                            <button
                              onClick={() => {
                                setItrForReapply(itr);
                                setShowReapplyModal(true);
                              }}
                              className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded-md text-sm font-bold transition duration-150 ease-in-out shadow-sm"
                            >
                              Pay & Reapply
                            </button>
                          )}
                          {!(wbalance < 20) && (downloadStatus === "verified") && (itr.Superadmin_doc1 || itr.Ca_doc1 || itr.Ca_doc2 || itr.Ca_doc3 || itr.Subadmin_doc1 || itr.Subadmin_doc2) && (
                            <button onClick={() => {
                              setSelectedItrForDocs(itr);
                              setShowDownloadModal(true);
                            }}>
                              <FaFileDownload className='text-green-600 h-8 w-6 hover:text-green-800 transition-colors' />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal for viewing ITR details */}
      {showModal && selectedITR && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
          <div className="relative mx-auto p-5 mt-[26rem] border w-11/12 max-w-4xl shadow-lg rounded-md bg-white my-10">
            <div className="mt-3">
              <div className="flex justify-between items-center mb-6 border-b pb-4">
                <h3 className="text-2xl font-bold text-gray-900">ITR & Customer Details</h3>
                <div className="flex items-center gap-4">
                  <h3 className={`text-lg font-medium px-4 py-1 rounded-full ${selectedITR.status === 'Pending' ? 'text-red-700 bg-yellow-100' : selectedITR.status === 'Completed' ? 'text-green-700 bg-green-100' : 'text-gray-700 bg-gray-100'}`}>
                    {selectedITR.status}
                  </h3>
                  <button
                    onClick={() => handleViewHistory(selectedITR.id)}
                    className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-1 rounded-full text-sm font-bold flex items-center gap-2 transition-all shadow-md active:scale-95"
                  >
                    <i className="fas fa-history"></i> Payment History
                  </button>
                  {/* <button
                    onClick={() => handleViewITRFlow(selectedITR)}
                    className="bg-[#7A306D] hover:bg-[#95598A] text-white px-4 py-1 rounded-full text-sm font-bold flex items-center gap-2 transition-all shadow-md active:scale-95"
                  >
                    <i className="fas fa-project-diagram"></i> ITR Flow
                  </button> */}
                  <button onClick={() => { setShowModal(false); setSelectedITR(null); }} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">×</button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                <div className="space-y-1">
                  <p className="text-xs text-gray-500 uppercase font-semibold">ITR ID</p>
                  <p className="text-sm font-medium">{selectedITR.id}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-gray-500 uppercase font-semibold">Customer Name</p>
                  <p className="text-sm font-medium">{selectedITR.customer_name}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-gray-500 uppercase font-semibold">PAN Number</p>
                  <p className="text-sm font-medium">{selectedITR.customer_pan}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-gray-500 uppercase font-semibold">Assessment Year</p>
                  <p className="text-sm font-medium">{selectedITR.asst_year}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-gray-500 uppercase font-semibold">Mobile No.</p>
                  <p className="text-sm font-medium">{selectedITR.customer_mobile_no}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-gray-500 uppercase font-semibold">Created At</p>
                  <p className="text-sm font-medium">{new Date(selectedITR.created_at).toLocaleDateString()}</p>
                </div>
              </div>

              <div className="border-t pt-6">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-lg font-semibold text-gray-800">Customer Data</h4>
                  {selectedITR.agentedit === 1 && (
                    <button
                      onClick={() => {
                        setEditFormData(snapshotData);
                        setShowEditModal(true);
                      }}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all shadow-md hover:shadow-lg"
                    >
                      <i className="fas fa-edit"></i> Edit Customer Data
                    </button>
                  )}
                </div>

                {snapshotLoading ? (
                  <div className="flex justify-center py-10">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                  </div>
                ) : snapshotData ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 bg-gray-50 p-6 rounded-xl border border-gray-200">
                    {Object.entries(snapshotData).map(([key, value]) => {
                      if (['id', 'itr_id', 'agent_id', 'snapshot_date', 'created_at', 'updated_at'].includes(key)) return null;
                      if (!value) return null;

                      const isAttachment = key.startsWith('attachments_') || key === 'profile_photo';

                      if (isAttachment) {
                        const fileUrl = `/api/uploads/${value}`;
                        const isPdf = value.toLowerCase().endsWith('.pdf');

                        return (
                          <div key={key} className="p-4 bg-white rounded-lg border border-gray-100 shadow-sm flex flex-col items-center text-center">
                            <p className="text-[10px] text-gray-400 uppercase font-bold mb-2 w-full text-left">{key.replace(/_/g, ' ')}</p>
                            <div className="relative group w-full flex justify-center h-32 bg-gray-50 rounded-md overflow-hidden border border-gray-200">
                              {isPdf ? (
                                <div className="flex flex-col items-center justify-center w-full">
                                  <iframe src={fileUrl} className="w-full h-full pointer-events-none opacity-40" />
                                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    <i className="fas fa-file-pdf text-4xl text-red-500 mb-1"></i>
                                    <span className="text-[10px] font-bold text-gray-600">PDF Document</span>
                                  </div>
                                </div>
                              ) : (
                                <img src={fileUrl} alt={key} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                              )}
                              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all flex items-center justify-center">
                                <button
                                  onClick={() => {
                                    setPreviewFile(fileUrl);
                                    setPreviewType(isPdf ? 'pdf' : 'image');
                                    setShowPreviewModal(true);
                                  }}
                                  className="bg-white text-gray-800 p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0"
                                >
                                  <i className="fas fa-eye"></i>
                                </button>
                              </div>
                            </div>
                            <button
                              onClick={() => {
                                setPreviewFile(fileUrl);
                                setPreviewType(isPdf ? 'pdf' : 'image');
                                setShowPreviewModal(true);
                              }}
                              className="mt-3 text-[10px] bg-purple-50 text-purple-700 px-3 py-1 rounded-full font-bold hover:bg-purple-100 transition-colors border border-purple-100 uppercase tracking-tighter"
                            >
                              View Attachment
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div key={key} className="p-3 bg-white rounded-lg border border-gray-100 shadow-sm">
                          <p className="text-[10px] text-gray-400 uppercase font-bold mb-1">{key.replace(/_/g, ' ')}</p>
                          <p className="text-sm text-gray-700 truncate font-medium" title={value}>{value}</p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-4 italic">No data available for this ITR.</p>
                )}
              </div>

              <div className="flex justify-end mt-8 pt-4 border-t">
                <button
                  onClick={() => { setShowModal(false); setSelectedITR(null); }}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-2 rounded-lg text-sm font-bold transition-all border border-gray-300"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Snapshot Modal */}
      {showEditModal && snapshotData && (
        <div className="fixed inset-0 bg-black bg-opacity-60 overflow-y-auto h-full w-full z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden animate-slideIn">
            <div className="bg-[#7A306D] p-6 text-white flex justify-between items-center shadow-md">
              <div>
                <h3 className="text-2xl font-bold">Edit Customer</h3>
                <p className="text-purple-200 text-xs mt-1">Updates will ONLY affect this specific ITR entry.</p>
              </div>
              <button onClick={() => setShowEditModal(false)} className="text-white hover:text-purple-200 text-3xl font-light">&times;</button>
            </div>

            <form onSubmit={handleEditSnapshotSubmit} className="flex-1 overflow-y-auto p-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Object.entries(snapshotData).map(([key, value]) => {
                  if (['id', 'itr_id', 'agent_id', 'snapshot_date', 'created_at', 'updated_at', 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5', 'attachments_6', 'profile_photo'].includes(key)) return null;

                  return (
                    <div key={key} className="space-y-2">
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">
                        {key.replace(/_/g, ' ')}
                      </label>
                      <input
                        type="text"
                        value={editFormData[key] || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, [key]: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all text-sm font-medium"
                        placeholder={`Enter ${key.replace(/_/g, ' ')}`}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end gap-4 pt-8 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-8 py-3 bg-white text-gray-600 rounded-xl font-bold hover:bg-gray-50 transition-all border border-gray-200 shadow-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-10 py-3 bg-gradient-to-r from-[#7A306D] to-[#924b85] text-white rounded-xl font-bold hover:shadow-lg transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {savingEdit ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full font-bold"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-save font-bold"></i> Save Updates
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Download Documents Modal */}
      {showDownloadModal && selectedItrForDocs && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-[60] flex items-center justify-center p-4">
          <div className="relative bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden animate-slideUp">
            <div className="bg-[#7A306D] p-4 text-white flex justify-between items-center">
              <h3 className="text-xl font-bold">Download Documents</h3>
              <button
                onClick={() => {
                  setShowDownloadModal(false);
                  setSelectedItrForDocs(null);
                }}
                className="text-2xl hover:text-gray-200"
              >
                &times;
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-500">
                Select documents to download for <strong>{selectedItrForDocs.customer_name}</strong>
              </p>

              <div className="space-y-2 max-h-80 overflow-y-auto">
                {[
                  { key: 'Ca_doc1', label: 'CA Document 1' },
                  { key: 'Ca_doc2', label: 'CA Document 2' },
                  { key: 'Ca_doc3', label: 'CA Document 3' },
                  { key: 'Subadmin_doc1', label: 'Subadmin Document 1' },
                  { key: 'Subadmin_doc2', label: 'Subadmin Document 2' },
                  { key: 'Superadmin_doc1', label: 'Superadmin Document 1' },
                ].filter(doc => selectedItrForDocs[doc.key]).map((doc) => (
                  <div key={doc.key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <span className="text-sm font-medium text-gray-700">{doc.label}</span>
                    <button
                      onClick={() => {
                        const link = document.createElement('a');
                        link.href = selectedItrForDocs[doc.key];
                        link.download = selectedItrForDocs[doc.key].split('/').pop();
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                      }}
                      className="text-[#7A306D] hover:text-purple-800 p-2"
                    >
                      <FaDownload />
                    </button>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t flex gap-3">
                <button
                  onClick={async () => {
                    const zip = new JSZip();
                    const docs = [
                      { key: 'Ca_doc1', label: 'CA_Doc1' },
                      { key: 'Ca_doc2', label: 'CA_Doc2' },
                      { key: 'Ca_doc3', label: 'CA_Doc3' },
                      { key: 'Subadmin_doc1', label: 'Subadmin_Doc1' },
                      { key: 'Subadmin_doc2', label: 'Subadmin_Doc2' },
                      { key: 'Superadmin_doc1', label: 'Superadmin_Doc1' },
                    ].filter(d => selectedItrForDocs[d.key]);

                    if (docs.length === 0) return;

                    const downloadPromises = docs.map(async (doc) => {
                      const response = await fetch(selectedItrForDocs[doc.key]);
                      const blob = await response.blob();
                      const fileName = selectedItrForDocs[doc.key].split('/').pop();
                      zip.file(fileName, blob);
                    });

                    try {
                      await Promise.all(downloadPromises);
                      const content = await zip.generateAsync({ type: "blob" });
                      saveAs(content, `Documents_${selectedItrForDocs.customer_name}_${selectedItrForDocs.asst_year}.zip`);
                    } catch (error) {
                      console.error("Error creating zip:", error);
                      alert("Failed to download all documents. Please try individual downloads.");
                    }
                  }}
                  className="flex-1 bg-[#7A306D] text-white py-2 rounded-lg font-bold hover:bg-purple-800 transition-colors flex items-center justify-center gap-2"
                >
                  <FaDownload /> Download All
                </button>
                <button
                  onClick={() => {
                    setShowDownloadModal(false);
                    setSelectedItrForDocs(null);
                  }}
                  className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg font-bold hover:bg-gray-300 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter Modal */}

      {showFilterModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className='flex justify-between'>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Filter ITRs</h3>
                <h3 className='text-lg font-bold text-gray-900 cursor-pointer' onClick={() => { setShowFilterModal(false) }}>✕</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Assessment Year</label>
                  <select
                    value={filters.assessmentYear}
                    onChange={(e) => setFilters({ ...filters, assessmentYear: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="2023-24">2023-24</option>
                    <option value="2024-25">2024-25</option>
                    <option value="2025-26">2025-26</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="">All Statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                    <option value="E-verify">E-Verify</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Created From</label>
                  <input
                    type="date"
                    value={filters.createdFrom}
                    onChange={(e) => setFilters({ ...filters, createdFrom: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Created To</label>
                  <input
                    type="date"
                    value={filters.createdTo}
                    onChange={(e) => setFilters({ ...filters, createdTo: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Updated From</label>
                  <input
                    type="date"
                    value={filters.updatedFrom}
                    onChange={(e) => setFilters({ ...filters, updatedFrom: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Updated To</label>
                  <input
                    type="date"
                    value={filters.updatedTo}
                    onChange={(e) => setFilters({ ...filters, updatedTo: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setFilters({
                      customerName: '',
                      panNumber: '',
                      assessmentYear: '',
                      mobileNo: '',
                      status: '',
                      createdFrom: '',
                      createdTo: '',
                      updatedFrom: '',
                      updatedTo: ''
                    });
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Clear Filters
                </button>
                <button
                  onClick={() => setShowFilterModal(false)}
                  className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <PaymentHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        historyData={selectedItrHistory}
        loading={loadingHistory}
      />

      {/* Attachment Preview Modal */}
      {showPreviewModal && previewFile && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-[100] p-4 sm:p-10">
          <div className="bg-white rounded-xl w-full h-full max-w-5xl overflow-hidden flex flex-col relative shadow-2xl scale-in-center">
            <div className="bg-gray-100 p-4 flex justify-between items-center border-b">
              <h3 className="font-bold text-gray-700 truncate mr-10">{previewFile.split('/').pop()}</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = previewFile;
                    link.download = previewFile.split('/').pop();
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-1 rounded-md text-sm font-bold flex items-center gap-2 transition-all shadow-md"
                >
                  <FaDownload size={14} /> Download
                </button>
                <button
                  onClick={() => setShowPreviewModal(false)}
                  className="bg-white hover:bg-gray-200 text-gray-800 p-2 rounded-full w-10 h-10 flex items-center justify-center transition-colors shadow-md border"
                >
                  &times;
                </button>
              </div>
            </div>
            <div className="flex-1 bg-gray-50 p-2 overflow-auto flex items-center justify-center">
              {previewType === 'pdf' ? (
                <iframe src={previewFile} title="PDF Preview" className="w-full h-full" />
              ) : (
                <img src={previewFile} alt="Preview" className="max-w-full max-h-full object-contain shadow-inner rounded" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reapply & Payment Modal */}
      {showReapplyModal && itrForReapply && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[70] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-slideUp">
            <div className="bg-red-600 p-6 text-white flex justify-between items-center">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <i className="fas fa-credit-card"></i> Pay & Reapply
              </h3>
              <button
                onClick={() => { setShowReapplyModal(false); setItrForReapply(null); }}
                className="text-white hover:text-red-100 text-3xl font-light"
              >
                &times;
              </button>
            </div>

            <div className="p-8">
              <div className="mb-6 p-4 bg-red-50 rounded-xl border border-red-100">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-red-600 font-bold uppercase tracking-wider">Extra Charge</span>
                  <span className="text-2xl font-black text-red-700">₹{itrForReapply.extra_charge}</span>
                </div>
                <p className="text-xs text-red-500 italic">This payment is required to re-process your rejected ITR.</p>
              </div>

              <div className="space-y-4 mb-8">
                <label className="block text-sm font-bold text-gray-700 uppercase tracking-tight ml-1">Select Payment Method</label>

                <div
                  onClick={() => setPaymentMethod('wallet')}
                  className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${paymentMethod === 'wallet' ? 'border-purple-600 bg-purple-50' : 'border-gray-100 hover:border-purple-200'}`}
                >
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'wallet' ? 'border-purple-600' : 'border-gray-300'}`}>
                    {paymentMethod === 'wallet' && <div className="w-3 h-3 bg-purple-600 rounded-full"></div>}
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-gray-800">Agent Wallet</p>
                    <p className="text-xs text-gray-500">Fast & Secure (Balance: ₹{wbalance})</p>
                  </div>
                  <i className="fas fa-wallet text-2xl text-purple-600"></i>
                </div>

                <div
                  onClick={() => setPaymentMethod('razorpay')}
                  className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${paymentMethod === 'razorpay' ? 'border-blue-600 bg-blue-50' : 'border-gray-100 hover:border-blue-200'}`}
                >
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'razorpay' ? 'border-blue-600' : 'border-gray-300'}`}>
                    {paymentMethod === 'razorpay' && <div className="w-3 h-3 bg-blue-600 rounded-full"></div>}
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-gray-800">Razorpay</p>
                    <p className="text-xs text-gray-500">Cards, UPI, NetBanking</p>
                  </div>
                  <i className="fab fa-razorpay text-2xl text-blue-600"></i>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  disabled={reapplying}
                  onClick={async () => {
                    if (paymentMethod === 'razorpay') {
                      Swal.fire('Info', 'Razorpay integration for extra charges coming soon. Please use Wallet.', 'info');
                      return;
                    }

                    if (parseFloat(wbalance) < parseFloat(itrForReapply.extra_charge)) {
                      Swal.fire('Insufficient Balance', 'Your wallet balance is too low.', 'error');
                      return;
                    }

                    setReapplying(true);
                    try {
                      const result = await reapplyWithWallet(itrForReapply.id);
                      Swal.fire({
                        icon: 'success',
                        title: 'Success!',
                        text: result.message,
                        timer: 2000,
                        showConfirmButton: false
                      });

                      const data = await getITRs();
                      setItrs(data);
                      const walletData = await getWalletBalance();
                      setWbalance(walletData.balance);

                      setShowReapplyModal(false);
                      setItrForReapply(null);
                    } catch (err) {
                      Swal.fire('Error', err || 'Reapplication failed', 'error');
                    } finally {
                      setReapplying(false);
                    }
                  }}
                  className={`w-full py-4 rounded-xl font-black text-white text-lg shadow-lg transform transition-all active:scale-95 ${reapplying ? 'bg-gray-400 cursor-not-allowed' : 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800'}`}
                >
                  {reapplying ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="animate-spin h-5 w-5 border-3 border-white border-t-transparent rounded-full font-bold"></div>
                      Processing...
                    </div>
                  ) : (
                    <>Confirm & Pay ₹{itrForReapply.extra_charge}</>
                  )}
                </button>
                <button
                  onClick={() => setShowReapplyModal(false)}
                  className="w-full py-2 text-sm font-bold text-gray-400 hover:text-gray-600 transition-colors"
                >
                  Maybe Later
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <DocumentPreviewModal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        previewFile={previewFile}
        previewType={previewType}
      />
    </div>
  );
}
