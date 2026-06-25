import React, { useEffect, useState, useContext, useMemo } from 'react';
import { AuthContext } from '../context/AuthContext';
import API from '../api/axios';
import DocumentPreviewModal from '../components/modals/DocumentPreviewModal';
import { ImBin } from 'react-icons/im';
import { saveAs } from 'file-saver';
import { FaDownload, FaChevronDown, FaChevronUp } from 'react-icons/fa';
import jsPDF from 'jspdf';
import { getITRHistory } from '../api/subadmin';
import autoTable from 'jspdf-autotable';
import { IoMdClose } from 'react-icons/io';

export default function Ca() {
  const { logout, user, isCollapsed, socket } = useContext(AuthContext);
  const [assignedItrs, setAssignedItrs] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState('');
  const [previewType, setPreviewType] = useState('');
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedForUpload, setSelectedForUpload] = useState(null);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadFiles, setUploadFiles] = useState([null, null, null]);
  const [uploadFileNames, setUploadFileNames] = useState(['', '', '']);
  const [uploadFileUrls, setUploadFileUrls] = useState(['', '', '']);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [viewFile, setViewFile] = useState('');
  const [isCaDocsViewOpen, setIsCaDocsViewOpen] = useState(false);
  const [selectedCaDocs, setSelectedCaDocs] = useState(null);
  const [activeFilter, setActiveFilter] = useState('pending'); // 'pending', 'filled', 'rejected'
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [isRejectedOpen, setIsRejectedOpen] = useState(false);
  const [selectedForReject, setSelectedForReject] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [rejectType, setRejectType] = useState('reason'); // 'reason' or 'payment'
  const [extraCharge, setExtraCharge] = useState('');
  const [rejectChecked, setRejectChecked] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [rejectedData, setRejectedData] = useState([]);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedItrHistory, setSelectedItrHistory] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [localSearchQuery, setLocalSearchQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedPans, setExpandedPans] = useState([]);

  const togglePanExpansion = (pan) => {
    setExpandedPans(prev =>
      prev.includes(pan) ? prev.filter(p => p !== pan) : [...prev, pan]
    );
  };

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
    // Fetch ITRs assigned to this CA
    async function fetchData() {
      try {
        const caId = user?.id;
        const [assignedResponse, rejectedResponse] = await Promise.all([
          API.get(`/ca/assigned-itrs/${caId}`),
          getRejectedITRs(caId)
        ]);

        setAssignedItrs(assignedResponse.data);
        setRejectedData(rejectedResponse.data || []);

      } catch (error) {
        console.error('Error fetching CA data:', error);
        setAssignedItrs([]);
        setRejectedData([]);
      }
    }
    if (user?.id) {
      fetchData();
    }
  }, [user]);

  useEffect(() => {
    if (!socket || !user?.id) return;

    const handleItrAssigned = async (data) => {
      console.log('--- CA REAL-TIME REFRESH TRIGGER ---', data);

      // Refresh the entire list to ensure consistency
      try {
        const caId = user.id;
        const [assignedResponse, rejectedResponse] = await Promise.all([
          API.get(`/ca/assigned-itrs/${caId}`),
          getRejectedITRs(caId)
        ]);

        setAssignedItrs(assignedResponse.data);
        setRejectedData(rejectedResponse.data || []);

        // Logic to close detail modal if the ITR was removed or reassigned
        if (data.action === 'removed' || data.action === 'ca_assigned' || data.action === 'rejected') {
          if (selectedCustomer && (selectedCustomer.itr_id == data.itrId || selectedCustomer.id == data.itrId)) {
            // If we are superadmin/subadmin, we might not want to close it, 
            // but this is Ca.js, so if it's 'removed' or reassigned, 
            // it means this CA no longer has it.
            setSelectedCustomer(null);
          }
        }
      } catch (error) {
        console.error('Error refreshing CA data on socket event:', error);
      }
    };

    socket.on('itr_assigned', handleItrAssigned);

    return () => {
      socket.off('itr_assigned', handleItrAssigned);
    };
  }, [socket, user, selectedCustomer]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, activeFilter]);

  const filteredAssignedItrs = useMemo(() => {
    const s = searchQuery.toLowerCase();
    return assignedItrs.filter(item => {
      const matchesSearch = !searchQuery ||
        (item.customer_pan_number && item.customer_pan_number.toLowerCase().includes(s)) ||
        (item.itr_asst_year && item.itr_asst_year.toString().includes(s));

      if (!matchesSearch) return false;

      if (activeFilter === 'pending') return item.itr_status === 'Filled';
      if (activeFilter === 'filled') return (item.itr_status === 'E-verification' || item.itr_status === 'Completed');
      return true;
    });
  }, [assignedItrs, activeFilter, localSearchQuery]);

  const filteredRejectedData = useMemo(() => {
    const s = searchQuery.toLowerCase();
    return rejectedData.filter(row => {
      return !searchQuery ||
        (row.name && row.name.toLowerCase().includes(s)) ||
        (row.pan_number && row.pan_number.toLowerCase().includes(s)) ||
        (row.asst_year && row.asst_year.toString().includes(s));
    });
  }, [rejectedData, localSearchQuery]);

  const groupedRejectedData = useMemo(() => {
    const groups = {};
    filteredRejectedData.forEach(row => {
      if (!groups[row.pan_number]) {
        groups[row.pan_number] = [];
      }
      groups[row.pan_number].push(row);
    });

    return Object.keys(groups).map(pan => {
      const history = groups[pan].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return {
        ...history[0],
        history: history.slice(1)
      };
    }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }, [filteredRejectedData]);

  const handlePreview = (attachmentUrl) => {
    if (!attachmentUrl) return;
    const isString = typeof attachmentUrl === 'string';
    const isFull = isString && (attachmentUrl.startsWith('http') || attachmentUrl.startsWith('/') || attachmentUrl.startsWith('blob:'));
    const previewPath = isFull ? attachmentUrl : `/api/uploads/${attachmentUrl}`;
    const cleanUrl = isString ? attachmentUrl.split('?')[0] : '';
    const fileName = cleanUrl.split('/').pop();
    const fileType = fileName.split('.').pop().toLowerCase();
    setPreviewFile(previewPath);
    setPreviewType(fileType === 'pdf' ? 'pdf' : 'image');
    setIsPreviewOpen(true);
  };

  const handleUpload = async () => {
    const filesToUpload = uploadFiles.filter(file => file !== null);
    if (filesToUpload.length === 0) return;

    // Show confirmation dialog
    const confirmed = window.confirm('Are you sure? Please confirm the uploaded documents are correct.');
    if (!confirmed) return;

    const formData = new FormData();
    filesToUpload.forEach((file, index) => {
      formData.append('files', file);
    });
    formData.append('customer_id', selectedForUpload.customer_id);
    formData.append('ca_id', user?.id);

    try {
      const response = await API.post('/upload/ca-assessment', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      // Update the local state to reflect the upload
      setAssignedItrs(prev => prev.map(itr =>
        itr.customer_id === selectedForUpload.customer_id ? {
          ...itr,
          itr_ca_doc1: response.data.urls[0] || itr.itr_ca_doc1,
          itr_ca_doc2: response.data.urls[1] || itr.itr_ca_doc2,
          itr_ca_doc3: response.data.urls[2] || itr.itr_ca_doc3,
          itr_status: 'E-verification'
        } : itr
      ));
      setIsUploadOpen(false);
      setUploadFiles([null, null, null]);
      setUploadFileNames(['', '', '']);
      setUploadFileUrls(['', '', '']);
      setSelectedForUpload(null);
      setSelectedCustomer(null);
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const getRejectedITRs = async (caId) => {
    try {
      const response = await API.get('/ca/rejected-itrs', { params: { caId } });
      return response.data;
    } catch (error) {
      throw (error.response?.data?.message) || 'Failed to fetch rejected ITRs';
    }
  };

  const handleView = (file) => {
    const url = URL.createObjectURL(file);
    setViewFile(url);
    setIsViewOpen(true);
  };

  const handleCancel = (index) => {
    setUploadFiles(prev => prev.map((file, i) => i === index ? null : file));
    setUploadFileNames(prev => prev.map((name, i) => i === index ? '' : name));
    setUploadFileUrls(prev => prev.map((url, i) => i === index ? '' : url));
  };

  const handleDownloadHistory = () => {
    if (assignedItrs.length === 0) return;

    const doc = new jsPDF();

    // Add Header
    doc.setFontSize(18);
    doc.text(`Work History - ${user?.name || 'CA'}`, 14, 22);
    doc.setFontSize(11);
    doc.text(`Generated on: ${new Date().toLocaleDateString('en-GB')}`, 14, 30);

    const tableColumn = ["PAN Number", "Assessment Year", "Status", "Date"];
    const tableRows = [];

    assignedItrs.forEach(item => {
      const rowData = [
        item.customer_pan_number,
        item.itr_asst_year,
        (item.itr_status === "E-verification") ? "Filled" : "Not Filled",
        new Date(item.itr_created_at).toLocaleDateString('en-GB')
      ];
      tableRows.push(rowData);
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 40,
      theme: 'grid',
      styles: { fontSize: 8 },
      headStyles: { fillColor: [122, 48, 109] }, // Custom purple color
    });

    doc.save(`CA_History_${user?.name || 'User'}_${Date.now()}.pdf`);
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

          <div className="px-6 py-4 bg-gray-50 flex justify-end">
            <button onClick={onClose} className="px-6 py-2 bg-purple-600 text-white font-bold rounded-lg hover:bg-purple-700 transition-colors shadow-md">
              Close
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`block font-sans bg-purple-100 min-h-screen ${isCollapsed ? 'md:ml-20' : 'md:ml-64'} mt-16 transition-all-300`}>
      <div className="mx-auto p-2 md:p-5">
        <div className="bg-white p-5 rounded-xl shadow-lg mb-7 flex flex-wrap justify-between items-center gap-4">
          <div className="text-2xl font-bold text-gray-800">CA Dashboard</div>
          <button
            onClick={() => setIsHistoryOpen(true)}
            className="bg-[#7A306D] text-white px-5 py-2 rounded-xl shadow-lg hover:bg-[#AF83A7] transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl font-semibold"
          >
            <i className="fas fa-history mr-2"></i> Work History
          </button>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <div className="text-xl text-gray-800 mb-5 flex flex-wrap items-center gap-2 md:gap-2.5">
            <i className="fas fa-file-alt"></i>
            ITRs Assigned to You
            <div className={`px-2 ${activeFilter === 'pending' ? 'bg-[#AF83A7]' : 'bg-[#7A306D] hover:bg-[#AF83A7]'} flex items-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl`} onClick={() => { setActiveFilter('pending'); setCurrentPage(1); }}>
              <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
              <div className="text-white text-sm">Pending</div>
              <div className="text-3xl font-bold text-white mb-1">{assignedItrs.filter(itr => itr.itr_status === 'Filled').length}</div>
            </div>
            <div className={`px-2 ${activeFilter === 'filled' ? 'bg-[#AF83A7]' : 'bg-[#7A306D] hover:bg-[#AF83A7]'} flex items-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl`} onClick={() => { setActiveFilter('filled'); setCurrentPage(1); }}>
              <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
              <div className="text-white text-sm">Filled</div>
              <div className="text-3xl font-bold text-white mb-1">{assignedItrs.filter(itr => itr.itr_status === 'E-verification' || itr.itr_status === 'Completed').length}</div>
            </div>
            <div className={`px-2 ${activeFilter === 'rejected' ? 'bg-[#AF83A7]' : 'bg-[#7A306D] hover:bg-[#AF83A7]'} flex items-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl`} onClick={() => { setActiveFilter('rejected'); setCurrentPage(1); }}>
              <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
              <div className="text-white text-sm">Rejected</div>
              <div className="text-3xl font-bold text-white mb-1">{groupedRejectedData.length}</div>
            </div>

            {/* Local Search Input */}
            <div className="flex-1 max-w-md ml-auto flex gap-2">
              <div className="relative flex-1 group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-purple-400 group-focus-within:text-purple-600 transition-colors">
                  <i className="fas fa-search text-xs"></i>
                </div>
                <input
                  type="text"
                  placeholder="Search locally (PAN, Asst. Year, Name)..."
                  value={localSearchQuery}
                  onChange={(e) => setLocalSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setSearchQuery(localSearchQuery);
                    }
                  }}
                  className="block w-full pl-10 pr-4 py-2 border border-purple-100 rounded-xl leading-5 bg-purple-50/50 placeholder-purple-300 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent sm:text-sm transition-all shadow-sm font-medium"
                />
                {localSearchQuery && (
                  <button
                    onClick={() => {
                      setLocalSearchQuery('');
                      setSearchQuery('');
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-300 hover:text-purple-500"
                  >
                    <i className="fas fa-times-circle"></i>
                  </button>
                )}
              </div>
              <button
                onClick={() => setSearchQuery(localSearchQuery)}
                className="bg-[#7A306D] hover:bg-[#AF83A7] text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md transition-all active:scale-95"
              >
                SEARCH
              </button>
            </div>
          </div>
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto custom-scrollbar">
            <table className="w-full border-collapse mt-4">
              <thead className="sticky top-0 z-10 shadow-sm">
                <tr className="bg-gray-50">
                  {activeFilter === 'rejected' ? (
                    <>
                      <th className="p-3 text-left text-gray-800 font-semibold border-b bg-gray-50">Created Date</th>
                      <th className="p-3 text-left text-gray-800 font-semibold border-b bg-gray-50">ITR ID</th>
                      <th className="p-3 text-left text-gray-800 font-semibold border-b bg-gray-50">Customer Name</th>
                      <th className="p-3 text-left text-gray-800 font-semibold border-b bg-gray-50">PAN Number</th>
                      <th className="p-3 text-left text-gray-800 font-semibold border-b bg-gray-50">Asst. Year</th>
                      <th className="p-3 text-left text-gray-800 font-semibold border-b bg-gray-50">Rejection Reason</th>
                      <th className="p-3 text-left text-gray-800 font-semibold border-b bg-gray-50">Actions</th>
                    </>
                  ) : (
                    <>
                      <th className="p-3 text-left text-gray-800 font-semibold border-b bg-gray-50">Created Date</th>
                      <th className="p-3 text-left text-gray-800 font-semibold border-b bg-gray-50">PAN Number</th>
                      <th className="p-3 text-left text-gray-800 font-semibold border-b bg-gray-50">Assessment Year</th>
                      <th className="p-3 text-left text-gray-800 font-semibold border-b bg-gray-50">Details</th>
                      <th className="p-3 text-left text-gray-800 font-semibold border-b bg-gray-50">Status</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {activeFilter === 'rejected' ? (
                  groupedRejectedData
                    .slice((currentPage - 1) * 10, currentPage * 10)
                    .map((row, index) => (
                      <React.Fragment key={index}>
                        <tr className="hover:bg-red-100 transition-all transition-colors duration-150 group">
                          <td className="p-3 text-left border-b border-gray-100 text-sm">
                            <div className="font-medium text-gray-800">{new Date(row.created_at).toLocaleDateString('en-GB')}</div>
                            <div className="text-[10px] text-gray-500">{new Date(row.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true })}</div>
                          </td>
                          <td className="p-3 text-left border-b border-gray-100 text-sm font-medium">#{row.itr_id}</td>
                          <td className="p-3 text-left border-b border-gray-100 text-sm font-semibold text-gray-700">{row.name}</td>
                          <td className="p-3 text-left border-b border-gray-100 text-sm font-mono flex items-center gap-2">
                            {row.pan_number}
                            {row.history.length > 0 && (
                              <button
                                onClick={() => togglePanExpansion(row.pan_number)}
                                className="text-purple-600 hover:text-purple-800 transition-colors"
                              >
                                {expandedPans.includes(row.pan_number) ? <FaChevronUp className="inline" /> : <FaChevronDown className="inline" />}
                                <span className="ml-1 text-[8px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-full font-bold">
                                  {row.history.length + 1} Records
                                </span>
                              </button>
                            )}
                          </td>
                          <td className="p-3 text-left border-b border-gray-100 text-sm">{row.asst_year}</td>
                          <td className="p-3 text-left border-b border-gray-100 text-sm">
                            <div className="flex flex-col gap-1.5">
                              <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded self-start ${row.rejected_by_type === 'subadmin' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}>
                                {row.rejected_by_type === 'subadmin' ? 'Subadmin' : 'CA'}
                              </span>
                              <div
                                className="bg-red-50 text-red-700 px-3 py-1.5 rounded-lg border border-red-100 relative cursor-help font-medium inline-block max-w-xs"
                                title={`Rejected on: ${new Date(row.created_at).toLocaleDateString('en-GB')}`}
                              >
                                {row.reason}
                                <div className="hidden group-hover:block absolute top-full left-0 z-10 bg-gray-800 text-white text-[10px] py-1 px-2 rounded mt-1 whitespace-nowrap shadow-lg">
                                  Time: {new Date(row.created_at).toTimeString().split(' ')[0]}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="p-3 text-left border-b border-gray-100 text-sm">
                            {user.history && (
                              <button
                                onClick={() => handleViewHistory(row.itr_id || row.id)}
                                className="bg-purple-500 hover:bg-purple-600 text-white px-3 py-1 rounded text-[10px] font-bold"
                                title="Payment History"
                              >
                                History
                              </button>
                            )}
                          </td>
                        </tr>
                        {expandedPans.includes(row.pan_number) && row.history.map((h, i) => (
                          <tr key={`${index}-h-${i}`} className="bg-red-50/30 border-b border-dashed group/hist">
                            <td className="p-2 pl-4 text-left border-b border-gray-100 text-[10px] text-gray-400 font-medium italic">#{h.itr_id}</td>
                            <td className="p-2 text-left border-b border-gray-100 text-[10px] text-gray-400 italic">Previous Record</td>
                            <td className="p-2 text-left border-b border-gray-100 text-[10px] text-gray-400 font-mono italic">{h.pan_number}</td>
                            <td className="p-2 text-left border-b border-gray-100 text-[10px] text-gray-400 italic">{h.asst_year}</td>
                            <td className="p-2 text-left border-b border-gray-100 text-sm">
                              <div className="flex flex-col gap-1 opacity-60">
                                <div className="flex items-center gap-2">
                                  <span className={`text-[8px] font-bold uppercase px-1 py-0.5 rounded ${h.rejected_by_type === 'subadmin' ? 'bg-gray-200 text-gray-600' : 'bg-gray-200 text-gray-600'}`}>
                                    {h.rejected_by_type === 'subadmin' ? 'Subadmin' : 'CA'}
                                  </span>
                                  <span className="text-[8px] text-gray-500">{new Date(h.created_at).toLocaleDateString('en-GB')}</span>
                                </div>
                                <div className="text-[10px] text-gray-500 italic px-2 py-0.5 border-l-2 border-gray-200 ml-1">
                                  {h.reason}
                                </div>
                              </div>
                            </td>
                            <td className="p-2 text-left border-b border-gray-100 text-sm">
                              {user.history && (<button
                                onClick={() => handleViewHistory(h.itr_id || h.id)}
                                className="text-purple-400 hover:text-purple-600 text-[10px] font-bold underline"
                              >
                                History
                              </button>)}
                            </td>
                          </tr>
                        ))}
                      </React.Fragment>
                    ))
                ) : (
                  filteredAssignedItrs
                    .slice((currentPage - 1) * 10, currentPage * 10)
                    .map(item => (
                      <tr key={item.itr_id} className="hover:bg-gray-100 transition-all cursor-pointer transition-colors duration-150 group">
                        <td className="p-3 text-left border-b border-gray-200 text-sm">
                          <div className="font-medium text-gray-800">{new Date(item.itr_created_at).toLocaleDateString('en-GB')}</div>
                          <div className="text-[10px] text-gray-500">{new Date(item.itr_created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true })}</div>
                        </td>
                        <td className="p-3 text-left border-b border-gray-200">{item.customer_pan_number}</td>
                        <td className="p-3 text-left border-b border-gray-200 font-semibold text-purple-600">{item.itr_asst_year}</td>
                        <td className="p-3 text-left border-b border-gray-200">
                          <button
                            className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 text-xs font-bold shadow-sm transition-all"
                            onClick={() => setSelectedCustomer(item)}
                          >Details</button>
                        </td>
                        <td className="p-3 text-left border-b border-gray-200">
                          <div className="flex items-center gap-2">
                            {item.itr_status !== 'Rejected' && (
                              (item.itr_ca_doc1 || item.itr_ca_doc2 || item.itr_ca_doc3) ? (
                                <button
                                  className="bg-indigo-500 text-white px-3 py-1 rounded hover:bg-indigo-600 text-xs font-bold shadow-sm transition-all"
                                  onClick={() => {
                                    setSelectedCaDocs(item);
                                    setIsCaDocsViewOpen(true);
                                  }}
                                >
                                  View Docs
                                </button>
                              ) : (
                                <span className="text-gray-400 italic text-[10px]">No Docs</span>
                              )
                            )}
                            {(user.reject) && !(item.itr_status === "Completed" || item.itr_status === "E-verification") && (
                              item.itr_status === "Rejected" && (
                                <button
                                  className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 text-xs font-bold shadow-sm transition-all"
                                  onClick={() => {
                                    setSelectedForReject(item);
                                    setIsRejectedOpen(true);
                                  }}
                                >Rejected</button>
                              )
                            )}
                            {user.history && (
                              <button
                                onClick={() => handleViewHistory(item.itr_id)}
                                className="bg-purple-500 hover:bg-purple-600 text-white px-3 py-1 rounded text-[10px] font-bold"
                                title="Payment History"
                              >
                                History
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                )}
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
                  const total = activeFilter === 'rejected' ? groupedRejectedData.length : filteredAssignedItrs.length;
                  setCurrentPage(prev => Math.min(prev + 1, Math.ceil(total / 10)));
                }}
                disabled={(() => {
                  const total = activeFilter === 'rejected' ? groupedRejectedData.length : filteredAssignedItrs.length;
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
                    const total = activeFilter === 'rejected' ? groupedRejectedData.length : filteredAssignedItrs.length;
                    return (
                      <>
                        Showing <span className="text-purple-600">{(currentPage - 1) * 10 + 1}</span> - <span className="text-purple-600">{Math.min(currentPage * 10, total)}</span> of{' '}
                        <span className="text-gray-900">{total}</span> {activeFilter === 'rejected' ? 'groups' : 'results'}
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
                  const total = activeFilter === 'rejected' ? groupedRejectedData.length : filteredAssignedItrs.length;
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
                    const total = activeFilter === 'rejected' ? groupedRejectedData.length : filteredAssignedItrs.length;
                    setCurrentPage(prev => Math.min(prev + 1, Math.ceil(total / 10)));
                  }}
                  disabled={(() => {
                    const total = activeFilter === 'rejected' ? groupedRejectedData.length : filteredAssignedItrs.length;
                    return currentPage === Math.ceil(total / 10) || total === 0;
                  })()}
                  className="relative inline-flex items-center px-4 py-3 rounded-2xl border border-gray-100 bg-white text-gray-500 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-gray-100 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                >
                  <i className="fas fa-chevron-right text-xs"></i>
                </button>
              </nav>
            </div>
          </div>
          {/* Details Modal */}
          {selectedCustomer && (
            <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-opacity duration-300">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col relative transform transition-all scale-100">

                {/* Header */}
                <div className="bg-[#7A306D] p-6 flex justify-between items-center shrink-0">
                  <h3 className="text-2xl font-bold text-white flex items-center gap-3">
                    <div className="bg-white/20 p-2 rounded-lg">
                      <i className="fas fa-file-invoice text-white"></i>
                    </div>
                    <span>ITR Details <span className="text-purple-200 text-lg font-medium ml-1">#{selectedCustomer.itr_id}</span></span>
                  </h3>
                  <button
                    className="text-white/80 hover:text-white hover:bg-white/20 rounded-full p-2 transition-colors duration-200"
                    onClick={() => setSelectedCustomer(null)}
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                  </button>
                </div>

                {/* Content */}
                <div className="p-8 overflow-y-auto custom-scrollbar bg-gray-50 flex-1">

                  {/* ITR Overview Section */}
                  <div className="mb-8">
                    <h4 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2 flex items-center gap-2">
                      <i className="fas fa-info-circle text-purple-600"></i> ITR Information
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {/* <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Status</span>
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${selectedCustomer.itr_status === 'Filled' ? 'bg-green-500' : 'bg-orange-500'}`}></span>
                          <span className="font-bold text-gray-800 uppercase tracking-wide">{selectedCustomer.itr_status || 'N/A'}</span>
                        </div>
                      </div> */}
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Created At</span>
                        <div className="text-gray-800">
                          {selectedCustomer.itr_created_at ? new Date(selectedCustomer.itr_created_at).toLocaleString('en-GB') : 'N/A'}
                        </div>
                      </div>
                      {/* <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Last Updated</span>
                        <div className="text-gray-800">
                          {selectedCustomer.itr_updated_at ? new Date(selectedCustomer.itr_updated_at).toLocaleString('en-GB') : 'N/A'}
                        </div>
                      </div> */}
                    </div>
                  </div>

                  {/* Personal Info Section */}
                  <div className="mb-8">
                    <h4 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2 flex items-center gap-2">
                      <i className="fas fa-id-card text-purple-600"></i> Personal Information
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {selectedCustomer.customer_profile_photo && (
                        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center justify-center row-span-2">
                          <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Profile Photo</span>
                          <img
                            src={selectedCustomer.customer_profile_photo}
                            alt="Profile"
                            className="w-24 h-24 rounded-full object-cover border-4 border-purple-50 shadow-md"
                            onError={(e) => e.target.style.display = 'none'}
                          />
                        </div>
                      )}
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Full Name</span>
                        <div className="font-semibold text-gray-800 text-lg">{selectedCustomer.customer_name || 'N/A'}</div>
                      </div>
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">PAN Number</span>
                        <div className="font-mono text-gray-800 font-medium tracking-wide">{selectedCustomer.customer_pan_number || 'N/A'}</div>
                      </div>
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Date of Birth</span>
                        <div className="text-gray-800">
                          {selectedCustomer.customer_dob && !isNaN(new Date(selectedCustomer.customer_dob).getTime())
                            ? new Date(selectedCustomer.customer_dob).toLocaleDateString('en-GB')
                            : (selectedCustomer.customer_dob || 'N/A')}
                        </div>
                      </div>
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Father's Name</span>
                        <div className="text-gray-800">{selectedCustomer.customer_father_name || 'N/A'}</div>
                      </div>
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Aadhar Number</span>
                        <div className="font-mono text-gray-800 tracking-wide">{selectedCustomer.customer_adhar_number || 'N/A'}</div>
                      </div>
                      {/* <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Customer ID</span>
                        <div className="font-bold text-gray-800">#{selectedCustomer.customer_id || 'N/A'}</div>
                      </div> */}
                    </div>
                  </div>

                  {/* Contact Info */}
                  <div className="mb-8">
                    <h4 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2 flex items-center gap-2">
                      <i className="fas fa-address-book text-blue-600"></i> Contact Details
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="flex items-center gap-3 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <div className="bg-blue-50 w-10 h-10 rounded-full flex items-center justify-center text-blue-600">
                          <i className="fas fa-phone-alt"></i>
                        </div>
                        <div>
                          <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Mobile</span>
                          <div className="font-medium text-gray-800">{selectedCustomer.customer_mobile || 'N/A'}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <div className="bg-blue-50 w-10 h-10 rounded-full flex items-center justify-center text-blue-600">
                          <i className="fas fa-envelope"></i>
                        </div>
                        <div>
                          <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Email</span>
                          <div className="font-medium text-gray-800">{selectedCustomer.customer_email || 'N/A'}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Financial Info */}
                  <div className="mb-8">
                    <h4 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2 flex items-center gap-2">
                      <i className="fas fa-rupee-sign text-green-600"></i> Financial Details
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Bank Name</span>
                        <div className="font-medium text-gray-800">{selectedCustomer.customer_bank_name || 'N/A'}</div>
                      </div>
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Account Number</span>
                        <div className="font-mono text-gray-800">{selectedCustomer.customer_account_number || 'N/A'}</div>
                      </div>
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">IFSC Code</span>
                        <div className="font-mono text-gray-800">{selectedCustomer.customer_ifsc_code || 'N/A'}</div>
                      </div>
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Assessment Year</span>
                        <div className="font-bold text-purple-600">{selectedCustomer.itr_asst_year || 'N/A'}</div>
                      </div>
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">TDS Amount</span>
                        <div className="font-bold text-gray-800">{selectedCustomer.customer_tds_amount || 'N/A'}</div>
                      </div>
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Last AY Income</span>
                        <div className="font-bold text-gray-800">{selectedCustomer.customer_last_ay_income || 'N/A'}</div>
                      </div>
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Income Type</span>
                        <div className="font-bold text-gray-800 uppercase text-[10px]">{selectedCustomer.customer_income_type || 'N/A'}</div>
                      </div>
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Filling Type</span>
                        <div className="font-bold text-blue-600 uppercase text-[10px]">{selectedCustomer.customer_filling_type || 'N/A'}</div>
                      </div>
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Income Slab</span>
                        <div className="font-medium text-gray-800 text-xs">{selectedCustomer.customer_income_slab || 'N/A'}</div>
                      </div>
                      {/* <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Asst Year (3yr)</span>
                        <div className="font-medium text-gray-800 text-xs">{selectedCustomer.customer_asst_year_3yr || 'N/A'}</div>
                      </div> */}
                      {/* <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">File Charge</span>
                        <div className="font-bold text-gray-800">{selectedCustomer.customer_file_charge || 'N/A'}</div>
                      </div> */}
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Customer Type</span>
                        <div className="font-bold text-gray-800 uppercase text-[10px]">{selectedCustomer.customer_type || 'N/A'}</div>
                      </div>
                    </div>
                  </div>

                  {/* Login Credentials Section */}
                  <div className="mb-8">
                    <h4 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2 flex items-center gap-2">
                      <i className="fas fa-key text-red-600"></i> Login Credentials
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {selectedCustomer.customer_user_id !== undefined && (
                        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                          <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">User ID</span>
                          <div className="font-mono text-gray-800 truncate" title={selectedCustomer.customer_user_id}>{selectedCustomer.customer_user_id || 'N/A'}</div>
                        </div>
                      )}
                      {selectedCustomer.customer_password !== undefined && (
                        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                          <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Password</span>
                          <div className="font-mono text-gray-800 truncate" title={selectedCustomer.customer_password}>{selectedCustomer.customer_password || 'N/A'}</div>
                        </div>
                      )}
                      {selectedCustomer.customer_itr_password !== undefined && (
                        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                          <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">ITR Password</span>
                          <div className="font-mono text-gray-800 truncate" title={selectedCustomer.customer_itr_password}>{selectedCustomer.customer_itr_password || 'N/A'}</div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Notes & Comments Section */}
                  <div className="mb-8">
                    <h4 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2 flex items-center gap-2">
                      <i className="fas fa-comments text-amber-500"></i> Notes & Comments
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-100">
                        <span className="block text-xs font-semibold text-amber-600 uppercase tracking-wider mb-2 flex items-center gap-1">
                          <i className="fas fa-user text-[10px]"></i> Customer Instruction
                        </span>
                        <div className="text-gray-700 italic min-h-[40px]">
                          {selectedCustomer.customer_comment_box ? `"${selectedCustomer.customer_comment_box}"` : 'No instruction left by customer.'}
                        </div>
                      </div>
                      <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100">
                        <span className="block text-xs font-semibold text-blue-600 uppercase tracking-wider mb-2 flex items-center gap-1">
                          <i className="fas fa-user-shield text-[10px]"></i> Admin/Subadmin Note
                        </span>
                        <div className="text-gray-700 italic min-h-[40px]">
                          {selectedCustomer.Comment ? `"${selectedCustomer.Comment}"` : 'No internal comments available.'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Documents */}
                  <div>
                    <h4 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2 flex items-center gap-2">
                      <i className="fas fa-file-alt text-orange-500"></i> Documents
                    </h4>

                    <div className="space-y-6">
                      {/* Customer Attachments */}
                      <div>
                        <h5 className="text-sm font-semibold text-gray-600 mb-3 uppercase tracking-wide">Customer Uploads</h5>
                        <div className="flex flex-wrap gap-4">
                          {[
                            { label: 'Attachment 1', file: selectedCustomer.customer_attachment_1 },
                            { label: 'Attachment 2', file: selectedCustomer.customer_attachment_2 },
                            { label: 'Attachment 3', file: selectedCustomer.customer_attachment_3 },
                            { label: 'Attachment 4', file: selectedCustomer.customer_attachment_4 },
                            { label: 'Attachment 5', file: selectedCustomer.customer_attachment_5 },
                            { label: 'Tax-26-AS', file: selectedCustomer.Subadmin_doc1 },
                            { label: 'Form-16', file: selectedCustomer.Subadmin_doc2 },
                          ].map((doc, idx) => (
                            doc.file && (
                              <button
                                key={idx}
                                onClick={() => handlePreview(doc.file)}
                                className="group flex items-center gap-3 bg-white px-4 py-3 rounded-xl shadow-sm border border-gray-200 hover:border-blue-400 hover:shadow-md transition-all duration-200 w-full sm:w-auto"
                              >
                                <div className="bg-orange-100 p-2 rounded-lg text-orange-600 group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
                                  <i className="fas fa-paperclip"></i>
                                </div>
                                <div className="text-left">
                                  <span className="block text-xs text-gray-500 font-medium">{doc.label}</span>
                                  <span className="text-sm font-bold text-blue-600 group-hover:underline">View File</span>
                                </div>
                              </button>
                            )
                          ))}
                          {!selectedCustomer.customer_attachment_1 && !selectedCustomer.customer_attachment_2 && !selectedCustomer.customer_attachment_3 && !selectedCustomer.customer_attachment_4 && !selectedCustomer.customer_attachment_5 && !selectedCustomer.Subadmin_doc1 && !selectedCustomer.Subadmin_doc2 && (
                            <span className="text-gray-400 italic text-sm">No initial documents available</span>
                          )}
                        </div>
                      </div>

                      {/* CA Documents */}
                      {(selectedCustomer.itr_ca_doc1 || selectedCustomer.itr_ca_doc2 || selectedCustomer.itr_ca_doc3) && (
                        <div>
                          <h5 className="text-sm font-semibold text-gray-600 mb-3 uppercase tracking-wide mt-4">CA Assessment Documents</h5>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {[
                              { file: selectedCustomer.itr_ca_doc1, label: 'Acknowledgement' },
                              { file: selectedCustomer.itr_ca_doc2, label: 'Balance Sheet' },
                              { file: selectedCustomer.itr_ca_doc3, label: 'Computation' }
                            ].map((doc, idx) => (
                              doc.file && (
                                <div key={idx} className="group relative bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-300">
                                  <div className="absolute top-2 right-2 z-10">
                                    <span className="bg-blue-600 text-white text-[10px] uppercase font-bold px-2 py-1 rounded shadow-sm">{doc.label}</span>
                                  </div>
                                  <div className="h-48 overflow-hidden bg-gray-100 border-b">
                                    <iframe
                                      src={doc.file}
                                      className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                                      title={`${doc.label} Preview`}
                                    ></iframe>
                                  </div>
                                  <div className="p-3 text-center">
                                    {/* <button className="text-blue-600 hover:text-blue-800 text-sm font-bold flex items-center justify-center gap-2 mx-auto w-full">
                                        <i className="fas fa-expand"></i> View Fullscreen
                                      </button> */}
                                  </div>
                                </div>
                              )
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                </div>

                {/* Footer / Actions */}
                <div className="bg-white border-t p-4 flex justify-between items-center shrink-0">
                  <div className="flex gap-2">
                    {/* Filled / View Docs Button */}
                    {selectedCustomer.itr_status !== 'Rejected' && (
                      (selectedCustomer.itr_ca_doc1 || selectedCustomer.itr_ca_doc2 || selectedCustomer.itr_ca_doc3) ? (
                        <button
                          className="bg-blue-100 text-blue-700 px-4 py-2 rounded-lg hover:bg-blue-200 font-medium flex items-center gap-2"
                          onClick={() => {
                            setSelectedCaDocs(selectedCustomer);
                            setIsCaDocsViewOpen(true);
                          }}
                        >
                          <i className="fas fa-eye"></i> View CA Docs
                        </button>
                      ) : (
                        <button
                          className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2"
                          onClick={() => {
                            setSelectedForUpload(selectedCustomer);
                            setIsUploadOpen(true);
                          }}
                        >
                          <i className="fas fa-check-circle"></i> Mark as Filled
                        </button>
                      )
                    )}

                    {/* Reject Button */}
                    {(user.reject) && !(selectedCustomer.itr_status === "Completed" || selectedCustomer.itr_status === "E-verification") && (
                      (selectedCustomer.itr_status !== "Rejected") ? (
                        <button
                          className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2"
                          onClick={() => {
                            setSelectedForReject(selectedCustomer);
                            setIsRejectOpen(true);
                          }}
                        >
                          <i className="fas fa-times-circle"></i> Reject
                        </button>
                      ) : (
                        <button
                          className="bg-red-100 text-red-700 px-4 py-2 rounded-lg hover:bg-red-200 font-medium flex items-center gap-2"
                          onClick={() => {
                            setSelectedForReject(selectedCustomer);
                            setIsRejectedOpen(true);
                          }}
                        >
                          <i className="fas fa-exclamation-circle"></i> View Rejection
                        </button>
                      )
                    )}
                  </div>

                  <button
                    className="bg-gray-800 text-white px-8 py-2.5 rounded-lg shadow-lg hover:bg-gray-900 transition-transform active:scale-95 font-medium"
                    onClick={() => setSelectedCustomer(null)}
                  >
                    Close Profile
                  </button>
                </div>

              </div>
            </div>
          )}
        </div>
      </div>
      <DocumentPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        previewFile={previewFile}
        previewType={previewType}
      />
      {/* Upload Modal */}
      {
        isUploadOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg p-6 min-w-[400px] relative">
              <button
                className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 transition-colors"
                onClick={() => {
                  setIsUploadOpen(false);
                  setUploadFiles([null, null, null]);
                  setSelectedForUpload(null);
                }}
              >
                <IoMdClose size={24} />
              </button>
              <h3 className="text-lg font-bold mb-4">Upload Assessment PDFs</h3>
              <p className='text-lg mb-4 text-red-500'>(Atleast one is compulsory)</p>
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Acknowledgement</label>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => {
                      const file = e.target.files[0] || null;
                      if (file && file.size > 5 * 1024 * 1024) {
                        alert('File size exceeds requirement. Please upload a smaller file (Max 5MB).');
                        e.target.value = null;
                        return;
                      }
                      setUploadFiles(prev => [file, prev[1], prev[2]]);
                      setUploadFileNames(prev => [file ? file.name : '', prev[1], prev[2]]);
                      setUploadFileUrls(prev => [file ? URL.createObjectURL(file) : '', prev[1], prev[2]]);
                    }}
                    className="mb-2"
                  />
                  {uploadFileNames[0] && (
                    <div className="text-sm text-gray-600 bg-gray-100 p-2 rounded">
                      {uploadFileNames[0]}
                    </div>
                  )}
                  {uploadFiles[0] && (
                    <div className="mt-1 flex items-center space-x-2">
                      <iframe
                        src={uploadFileUrls[0]}
                        className="w-[240px] h-[235px] shadow-md border border-gray-300 rounded"
                        title="PDF Preview"
                      ></iframe>
                      <div className="flex flex-col space-y-2">
                        <button
                          type="button"
                          onClick={() => handleView(uploadFiles[0])}
                          className="bg-blue-500 text-white px-3 py-1 rounded-md text-xs hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          View PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancel(0)}
                          className="bg-red-500 text-white px-3 py-1 rounded-md text-xs hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500"
                        >
                          <ImBin className='w-[20px] h-[20px]' />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Balance Sheet</label>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => {
                      const file = e.target.files[0] || null;
                      if (file && file.size > 5 * 1024 * 1024) {
                        alert('File size exceeds requirement. Please upload a smaller file (Max 5MB).');
                        e.target.value = null;
                        return;
                      }
                      setUploadFiles(prev => [prev[0], file, prev[2]]);
                      setUploadFileNames(prev => [prev[0], file ? file.name : '', prev[2]]);
                      setUploadFileUrls(prev => [prev[0], file ? URL.createObjectURL(file) : '', prev[2]]);
                    }}
                    className="mb-2"
                  />
                  {uploadFileNames[1] && (
                    <div className="text-sm text-gray-600 bg-gray-100 p-2 rounded">
                      {uploadFileNames[1]}
                    </div>
                  )}
                  {uploadFiles[1] && (
                    <div className="mt-1 flex items-center space-x-2">
                      <iframe
                        src={uploadFileUrls[1]}
                        className="w-[240px] h-[235px] shadow-md border border-gray-300 rounded"
                        title="PDF Preview"
                      ></iframe>
                      <div className="flex flex-col space-y-2">
                        <button
                          type="button"
                          onClick={() => handleView(uploadFiles[1])}
                          className="bg-blue-500 text-white px-3 py-1 rounded-md text-xs hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          View PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancel(1)}
                          className="bg-red-500 text-white px-3 py-1 rounded-md text-xs hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500"
                        >
                          <ImBin className='w-[20px] h-[20px]' />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Computation</label>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => {
                      const file = e.target.files[0] || null;
                      if (file && file.size > 5 * 1024 * 1024) {
                        alert('File size exceeds requirement. Please upload a smaller file (Max 5MB).');
                        e.target.value = null;
                        return;
                      }
                      setUploadFiles(prev => [prev[0], prev[1], file]);
                      setUploadFileNames(prev => [prev[0], prev[1], file ? file.name : '']);
                      setUploadFileUrls(prev => [prev[0], prev[1], file ? URL.createObjectURL(file) : '']);
                    }}
                    className="mb-2"
                  />
                  {uploadFileNames[2] && (
                    <div className="text-sm text-gray-600 bg-gray-100 p-2 rounded">
                      {uploadFileNames[2]}
                    </div>
                  )}
                  {uploadFiles[2] && (
                    <div className="mt-1 flex items-center space-x-2">
                      <iframe
                        src={uploadFileUrls[2]}
                        className="w-[240px] h-[235px] shadow-md border border-gray-300 rounded"
                        title="PDF Preview"
                      ></iframe>
                      <div className="flex flex-col space-y-2">
                        <button
                          type="button"
                          onClick={() => handleView(uploadFiles[2])}
                          className="bg-blue-500 text-white px-3 py-1 rounded-md text-xs hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          View PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancel(2)}
                          className="bg-red-500 text-white px-3 py-1 rounded-md text-xs hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500"
                        >
                          <ImBin className='w-[20px] h-[20px]' />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
                  onClick={() => {
                    setIsUploadOpen(false);
                    setUploadFile(null);
                    setUploadFiles([null, null, null]);
                    setUploadFileNames(['', '', '']);
                    setUploadFileUrls(['', '', '']);
                    setSelectedForUpload(null);
                  }}
                >Cancel</button>
                <button
                  className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
                  onClick={handleUpload}
                  disabled={!uploadFiles.some(file => file !== null)}
                >Upload</button>
              </div>
            </div>
          </div>
        )
      }
      {/* View ITR Modal */}
      <DocumentPreviewModal
        isOpen={isViewOpen}
        onClose={() => setIsViewOpen(false)}
        previewFile={viewFile}
        previewType="pdf"
      />

      <PaymentHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        historyData={selectedItrHistory}
        loading={loadingHistory}
      />
      {/* CA Documents View Modal */}
      {
        isCaDocsViewOpen && selectedCaDocs && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg top-10 md:top-20 bottom-20 shadow-lg p-6 w-[95%] md:w-auto md:min-w-[600px] max-w-[95vw] md:max-w-[90vw] relative">
              <button
                className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 transition-colors"
                onClick={() => {
                  setIsCaDocsViewOpen(false);
                  setSelectedCaDocs(null);
                }}
              >
                <IoMdClose size={24} />
              </button>
              <h3 className="text-lg font-bold mb-4">CA Assessment Documents</h3>
              <div className="mb-4">
                <p className="text-sm text-gray-600"><b>Customer PAN:</b> {selectedCaDocs.customer_pan_number}</p>
                <p className="text-sm text-gray-600"><b>Assessment Year:</b> {selectedCaDocs.itr_asst_year}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {selectedCaDocs.itr_ca_doc1 && (
                  <div className="flex flex-col items-center">
                    <iframe
                      src={selectedCaDocs.itr_ca_doc1}
                      className="w-full h-[300px] shadow-md border border-gray-300 rounded mb-2"
                      title="Acknowledgement PDF"
                    ></iframe>
                    <p className="text-sm font-medium text-gray-700">Acknowledgement</p>
                  </div>
                )}
                {selectedCaDocs.itr_ca_doc2 && (
                  <div className="flex flex-col items-center">
                    <iframe
                      src={selectedCaDocs.itr_ca_doc2}
                      className="w-full h-[300px] shadow-md border border-gray-300 rounded mb-2"
                      title="Balance Sheet PDF"
                    ></iframe>
                    <p className="text-sm font-medium text-gray-700">Balance Sheet</p>
                  </div>
                )}
                {selectedCaDocs.itr_ca_doc3 && (
                  <div className="flex flex-col items-center">
                    <iframe
                      src={selectedCaDocs.itr_ca_doc3}
                      className="w-full h-[300px] shadow-md border border-gray-300 rounded mb-2"
                      title="Computation PDF"
                    ></iframe>
                    <p className="text-sm font-medium text-gray-700">Computation</p>
                  </div>
                )}
              </div>
              <div className="mt-6 text-right">
                <button
                  className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700"
                  onClick={() => {
                    setIsCaDocsViewOpen(false);
                    setSelectedCaDocs(null);
                  }}
                >Close</button>
              </div>
            </div>
          </div>
        )
      }
      {/* Reject Modal */}
      {isRejectOpen && selectedForReject && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 min-w-[450px] relative">
            <button
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
              onClick={() => {
                setIsRejectOpen(false);
                setRejectReason('');
                setRejectChecked(false);
                setSelectedForReject(null);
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
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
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
                  setIsRejectOpen(false);
                  setRejectReason('');
                  setRejectChecked(false);
                  setSelectedForReject(null);
                  setRejectType('reason');
                  setExtraCharge('');
                }}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
              <button
                disabled={!rejectChecked || !rejectReason.trim() || (rejectType === 'payment' && !extraCharge)}
                onClick={async () => {
                  try {
                    await API.post('/ca/reject-itr', {
                      itr_id: selectedForReject.itr_id,
                      reason: rejectReason.trim(),
                      extra_charge: rejectType === 'payment' ? extraCharge : null
                    });

                    // Update local state
                    setAssignedItrs(prev => prev.map(itr =>
                      itr.itr_id === selectedForReject.itr_id ? {
                        ...itr,
                        itr_status: 'Rejected',
                        Comment: rejectReason.trim(),
                        extra_charge: rejectType === 'payment' ? extraCharge : null
                      } : itr
                    ));

                    setIsRejectOpen(false);
                    setRejectReason('');
                    setRejectChecked(false);
                    setSelectedForReject(null);
                    setRejectType('reason');
                    setExtraCharge('');
                    setSelectedCustomer(null);
                    alert('ITR has been rejected.');
                  } catch (err) {
                    console.error('Error rejecting ITR:', err);
                    alert('Failed to reject ITR');
                  }
                }}
                className={`px-4 py-2 rounded-md text-white font-bold transition-all ${rejectChecked && rejectReason.trim() && (rejectType === 'reason' || extraCharge)
                  ? 'bg-red-600 hover:bg-red-700 shadow-md'
                  : 'bg-gray-300 cursor-not-allowed'
                  }`}
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
      {isRejectedOpen && selectedForReject && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 min-w-[400px] relative">
            <button
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
              onClick={() => {
                setIsRejectedOpen(false);
                setSelectedForReject(null);
              }}
            >
              <IoMdClose size={24} />
            </button>
            <h3 className="text-xl font-bold mb-4 text-red-600 flex items-center gap-2">
              <i className="fas fa-exclamation-circle"></i>
              Rejected Application
            </h3>
            <div className="mb-4 bg-gray-50 p-3 rounded-lg border border-gray-100">
              <p className="text-sm text-gray-600"><b>Customer PAN:</b> {selectedForReject.customer_pan_number}</p>
              <p className="text-sm text-gray-600"><b>Assessment Year:</b> {selectedForReject.itr_asst_year}</p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2 underline decoration-red-200">Reason for Rejection</label>
              <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 font-medium whitespace-pre-wrap">
                {selectedForReject.Comment || 'No reason provided.'}
              </div>
            </div>

            {selectedForReject.extra_charge && (
              <div className="mb-6 p-4 bg-orange-50 rounded-xl border border-orange-100 shadow-sm animate-pulse-subtle">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-orange-800 uppercase tracking-wider">Extra Charge Applied:</span>
                  <span className="text-2xl font-black text-orange-600">₹{selectedForReject.extra_charge}</span>
                </div>
                <div className="mt-2 text-xs text-orange-500 font-medium flex items-center gap-2">
                  <div className="w-2 h-2 bg-orange-400 rounded-full"></div>
                  Payment pending from agent
                </div>
              </div>
            )}

            <div className="flex justify-end pt-4 border-t">
              <button
                className="px-6 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-900 transition-all font-bold shadow-md active:scale-95"
                onClick={() => {
                  setIsRejectedOpen(false);
                  setSelectedForReject(null);
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {
        isHistoryOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-8 min-w-[800px] max-w-[95vw] max-h-[90vh] overflow-hidden flex flex-col relative">
              <button
                className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 transition-colors"
                onClick={() => setIsHistoryOpen(false)}
              >
                <IoMdClose size={24} />
              </button>

              <div className="flex justify-between items-center mb-6 pr-8">
                <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
                  <i className="fas fa-history text-purple-600"></i> Work History
                </h3>
                <button
                  onClick={handleDownloadHistory}
                  className="bg-green-600 text-white px-5 py-2.5 rounded-lg hover:bg-green-700 flex items-center gap-2 shadow-md transition-all active:scale-95 font-medium"
                >
                  <FaDownload /> Download History List
                </button>
              </div>

              <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="sticky top-0 bg-gray-50 z-10">
                      <th className="p-4 text-left font-bold text-gray-700 border-b-2 border-gray-200">PAN Number</th>
                      <th className="p-4 text-left font-bold text-gray-700 border-b-2 border-gray-200">Assessment Year</th>
                      <th className="p-4 text-left font-bold text-gray-700 border-b-2 border-gray-200">Status</th>
                      <th className="p-4 text-left font-bold text-gray-700 border-b-2 border-gray-200">Assigned Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {assignedItrs.length > 0 ? (
                      assignedItrs.map((item, idx) => (
                        <tr key={idx} className="hover:bg-purple-50/30 transition-colors group">
                          <td className="p-4 text-gray-700 font-medium">{item.customer_pan_number}</td>
                          <td className="p-4 text-gray-600 font-semibold italic">{item.itr_asst_year}</td>
                          <td className="p-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${item.itr_status === 'Completed' ? 'bg-green-100 text-green-700' :
                              item.itr_status === 'Rejected' ? 'bg-red-100 text-red-700' :
                                item.itr_status === 'E-verification' ? 'bg-blue-100 text-blue-700' :
                                  'bg-yellow-100 text-yellow-700'
                              }`}>
                              {(item.itr_status === "E-verification") ? "Filled" : "Not Filled"}
                            </span>
                          </td>
                          <td className="p-4 text-gray-500 text-sm">{new Date(item.itr_created_at).toLocaleDateString('en-GB')}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="p-12 text-center text-gray-400 italic bg-gray-50 rounded-lg">
                          <i className="fas fa-folder-open text-4xl mb-3 block opacity-20"></i>
                          No work history items found yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="mt-8 pt-6 border-t border-gray-100 flex justify-end">
                <button
                  className="bg-gray-200 text-gray-700 px-6 py-2.5 rounded-lg hover:bg-gray-300 font-bold transition-colors"
                  onClick={() => setIsHistoryOpen(false)}
                >Close History</button>
              </div>
            </div>
          </div>
        )
      }
    </div >
  );
}
