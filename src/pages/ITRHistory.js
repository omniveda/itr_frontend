import React, { useState, useEffect, useMemo, useContext } from 'react';
import { getITRs, reapplyWithWallet, reapply } from '../api/itr';
import { getITRHistory } from '../api/subadmin';
import { FaFileDownload, FaDownload, FaCheckSquare, FaSquare, FaRegCopy, FaSortAmountDown, FaSortAmountUp, FaEye, FaEyeSlash } from "react-icons/fa";
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { CiFilter } from "react-icons/ci";
import { getWalletBalance } from '../api/wallet';
import LowBalanceAlert from '../components/wallet/LowBalanceAlert';
import Swal from 'sweetalert2';
import API from '../api/axios';
import DocumentPreviewModal from '../components/modals/DocumentPreviewModal';
import { AuthContext } from '../context/AuthContext';
import { IoMdClose } from 'react-icons/io';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function ITRHistory() {
  const [itrs, setItrs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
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
  const { isCollapsed } = useContext(AuthContext);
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

  const maxDobDate = useMemo(() => {
    const date = new Date();
    date.setFullYear(date.getFullYear() - 18);
    return date.toISOString().split('T')[0];
  }, []);
  const [showReapplyModal, setShowReapplyModal] = useState(false);
  const [itrForReapply, setItrForReapply] = useState(null);
  const [reapplying, setReapplying] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('wallet');
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedItrHistory, setSelectedItrHistory] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc' or 'desc'
  const [searchTerm, setSearchTerm] = useState('');
  const [searchInputValue, setSearchInputValue] = useState('');
  const [requiredFields, setRequiredFields] = useState([]);
  const [isSubadmin, setIsSubadmin] = useState(false);
  const [showPassword, setShowPassword] = useState({});
  const [errors, setErrors] = useState({});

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
  // const [showITRFlowModal, setShowITRFlowModal] = useState(false);
  // const [selectedITRFlow, setSelectedITRFlow] = useState(null);
  // const [itrFlowHistory, setItrFlowHistory] = useState(null);

  const isEighteenOrOlder = (dob) => {
    const today = new Date();
    const birthDate = new Date(dob);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 18;
  };

  const triggerValidationPopup = (message) => {
    const Toast = Swal.mixin({
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
    });
    Toast.fire({
      icon: 'error',
      title: message
    });
  };

  const checkDuplicatePan = async (pan) => {
    try {
      const response = await API.get(`/customer/check-pan/${pan}`);
      return response.data;
    } catch (err) {
      console.error('Error checking PAN:', err);
      return { exists: false };
    }
  };

  const validateField = (name, value) => {
    let error = '';
    switch (name) {
      case 'name':
        if (!value.trim()) error = 'Name is required';
        else if (value.trim().length < 3 || value.trim().length > 40) error = 'Name must be between 3 and 50 characters';
        else if (!/^[A-Za-z\s]+$/.test(value)) error = 'Name can only contain alphabets and spaces';
        break;
      case 'father_name':
        if (!value.trim()) error = "Father's name is required";
        else if (value.trim().length < 3 || value.trim().length > 50) error = "Father's name must be between 3 and 50 characters";
        else if (!/^[A-Za-z\s]+$/.test(value)) error = "Father's name can only contain alphabets and spaces";
        break;
      case 'mobile_no':
        if (!value.trim()) error = 'Mobile number is required';
        else if (!/^\d{10}$/.test(value)) error = 'Mobile number must be exactly 10 digits';
        break;
      case 'mail_id':
        if (!value.trim()) error = 'Email ID is required';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) error = 'Invalid email format';
        break;
      case 'address':
        if (!value.trim()) error = 'Address is required';
        else if (value.trim().length < 6) error = 'Address must be at least 6 characters';
        break;
      case 'alternate_mobile_no':
        if (value && !/^\d{10}$/.test(value)) error = 'Alternate mobile number must be 10 digits';
        else if (value && value === editFormData.mobile_no) error = 'Alternate mobile must be different';
        break;
      case 'password':
        if (!value) error = 'Password is required';
        else if (value.length < 6) error = 'Password must be at least 6 characters';
        break;
      case 'pan_number':
        if (!value) error = 'PAN Number is required';
        else if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(value)) error = 'Invalid PAN format (e.g., ABCDE1234F)';
        break;
      case 'adhar_number':
        if (!value) error = 'Aadhaar Number is required';
        else if (!/^\d{12}$/.test(value)) error = 'Aadhaar Number must be exactly 12 digits';
        break;
      case 'account_number':
        if (!value) error = 'Account Number is required';
        else if (!/^\d{8,25}$/.test(value)) error = 'Account Number must be between 8 and 25 digits';
        break;
      case 'ifsc_code':
        if (!value) error = 'IFSC Code is required';
        else if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(value)) error = 'Invalid IFSC Code format';
        break;
      case 'bank_name':
        if (!value) error = 'Bank name is required';
        else if (!/^[A-Z\s]{3,30}$/.test(value)) error = 'Bank name must be 3-30 uppercase letters';
        break;
      case 'dob':
        if (!value) error = 'Date of birth is required';
        else if (!isEighteenOrOlder(value)) error = 'Age must be 18 years or older';
        else if (new Date(value).getFullYear() < 1920) error = 'Year of birth must be 1920 or later';
        break;
      case 'asst_year_3yr':
        if (!value) error = 'Assessment Year is required';
        break;
      case 'filling_type':
        if (!value) error = 'Filling type is required';
        break;
      case 'income_type':
        if (!value) error = 'Income type is required';
        break;
      case 'income_slab':
        if (!value) error = 'Income slab is required';
        break;
      case 'tds_amount':
        if (value && (parseFloat(value) < 0 || parseFloat(value) > 1000)) error = 'TDS amount must be between 0 and 1000';
        break;
      case 'last_ay_income':
        if (value && parseFloat(value) < 0) error = 'Last A.Y income cannot be negative';
        else if (value && value.length > 10) error = 'Last A.Y income cannot exceed 10 digits';
        break;
      default:
        break;
    }
    return error;
  };

  const handleChange = (e) => {
    let { name, value } = e.target;

    // Input Validation / Sanitization
    if (name === 'name' || name === 'father_name') {
      value = value.replace(/[^a-zA-Z\s]/g, '').slice(0, 50);
    } else if (name === 'pan_number') {
      value = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    } else if (name === 'ifsc_code') {
      value = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11);
    } else if (name === 'adhar_number') {
      value = value.replace(/[^0-9]/g, '').slice(0, 12);
    } else if (name === 'mobile_no') {
      value = value.replace(/[^0-9]/g, '').slice(0, 10);
    } else if (name === 'account_number') {
      value = value.replace(/[^0-9]/g, '').slice(0, 25);
    } else if (name === 'bank_name') {
      value = value.toUpperCase().replace(/[^A-Z\s]/g, '').slice(0, 30);
    } else if (name === 'tds_amount') {
      value = value.replace(/\D/g, '');
      if (value !== '' && parseInt(value, 10) > 1000) value = '1000';
    } else if (name === 'last_ay_income') {
      value = value.replace(/\D/g, '').slice(0, 10);
    }

    setEditFormData(prev => ({ ...prev, [name]: value }));

    // Real-time validation for specific fields
    if (name === 'dob') {
      const fieldError = validateField('dob', value);
      if (fieldError) {
        setErrors(prev => ({ ...prev, [name]: fieldError }));
        triggerValidationPopup(fieldError);
      } else {
        setErrors(prev => ({ ...prev, [name]: '' }));
      }
    } else {
      // Clear the error for other fields as the user types
      setErrors(prev => ({ ...prev, [name]: '' }));
    }

    // Real-time PAN Validation at 10 characters
    if (name === 'pan_number' && value.length === 10) {
      const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
      if (!panRegex.test(value)) {
        triggerValidationPopup('Invalid PAN format! Must be alphanumeric (e.g., ABCDE1234F).');
      } else {
        // Check for duplicate on server
        checkDuplicatePan(value).then(result => {
          if (result.exists) {
            const dupError = 'This PAN number is already registered.';
            setErrors(prev => ({ ...prev, pan_number: dupError }));
            triggerValidationPopup(dupError);
          }
        }).catch(err => console.error('Error checking PAN:', err));
      }
    }
  };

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

    // Final Validation Check
    const newErrors = {};
    Object.keys(editFormData).forEach(key => {
      if (['id', 'itr_id', 'agent_id', 'snapshot_date', 'created_at', 'updated_at', 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5', 'attachments_6', 'profile_photo', 'password'].includes(key)) return;
      const isAllowed = isSubadmin ? true : (requiredFields.includes(key));
      if (!isAllowed) return;

      const error = validateField(key, editFormData[key] || '');
      if (error) newErrors[key] = error;
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      triggerValidationPopup('Please fix the errors before saving.');
      return;
    }

    setSavingEdit(true);
    try {
      const dataToSubmit = { ...editFormData };
      if (dataToSubmit.dob) {
        // Ensure DOB is in YYYY-MM-DD format for MySQL
        dataToSubmit.dob = new Date(dataToSubmit.dob).toISOString().split('T')[0];
      }
      await API.put(`/customer/snapshot/${selectedITR.id}`, dataToSubmit);
      Swal.fire('Success', 'Snapshot updated successfully!', 'success');
      setShowEditModal(false);
      setErrors({});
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

    const fetchFormFields = async () => {
      try {
        const response = await API.get('/superadmin/customer-form-fields/public');
        const required = response.data
          .filter(field => field.is_required === 1 || field.is_required === true)
          .map(field => field.field_name);
        setRequiredFields(required);

        const user = JSON.parse(localStorage.getItem('user') || '{}');
        setIsSubadmin(user.issubadmin === true || user.issubadmin === 'subadmin' || user.issubadmin === 'true' || user.issubadmin === 1);
      } catch (error) {
        console.error('Error fetching form fields:', error);
      }
    };
    fetchFormFields();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const statusCounts = useMemo(() => {
    return itrs.reduce((acc, itr) => {
      acc[itr.status] = (acc[itr.status] || 0) + 1;
      return acc;
    }, { Completed: 0, Rejected: 0, Pending: 0, 'E-verification': 0, Filled: 0, 'In Progress': 0 });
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

  const handleReapply = async (itrId) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: "You want to reapply for this ITR?",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, reapply'
    });

    if (result.isConfirmed) {
      setLoading(true);
      try {
        const response = await reapply(itrId);
        Swal.fire('Reapplied!', response.message, 'success');
        if (showModal) {
          setShowModal(false);
          setSelectedITR(null);
        }
        const data = await getITRs();
        setItrs(data);
      } catch (err) {
        Swal.fire('Error', err || 'Failed to reapply', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  // const handleViewITRFlow = async (itr) => {
  //   setSelectedITRFlow(itr);
  //   try {
  //     const token = localStorage.getItem('token');
  //     const response = await axios.get(`https://itrjainbandhutrust.com/customer/itr-flow/${itr.id}`, {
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

  const handleExportPDF = () => {
    const doc = new jsPDF();
    const tableColumn = ["Date", "Customer", "PAN", "Asst Year", "Mobile", "Status"];
    const tableRows = filteredItrs.map(itr => [
      new Date(itr.created_at).toLocaleDateString('en-GB'),
      itr.customer_name,
      itr.customer_pan,
      itr.asst_year,
      itr.customer_mobile_no,
      itr.status || 'Pending'
    ]);

    doc.text("ITR History Report", 14, 15);
    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 20,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [122, 48, 109] } // Dark Purple matching the theme
    });
    doc.save(`ITR_History_${new Date().toISOString().split('T')[0]}.pdf`);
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
              <IoMdClose size={24} />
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
        <div className=" mx-auto">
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
        <div className=" mx-auto">
          <div className="text-center py-10">
            <p className="text-red-600">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  // Filter ITRs based on search term (PAN, Name, Mobile) and filters
  const filteredItrs = itrs.filter(itr => {
    const matchesCustomerName = !filters.customerName || (itr.customer_name && itr.customer_name.toLowerCase().includes(filters.customerName.toLowerCase()));
    const matchesPanNumber = !filters.panNumber || (itr.customer_pan && itr.customer_pan.toLowerCase().includes(filters.panNumber.toLowerCase()));
    const matchesAssessmentYear = !filters.assessmentYear || (itr.asst_year && itr.asst_year.toString().includes(filters.assessmentYear));
    const matchesMobileNo = !filters.mobileNo || (itr.customer_mobile_no && itr.customer_mobile_no.includes(filters.mobileNo));
    const matchesStatus = !filters.status || itr.status === filters.status;
    const matchesCreatedFrom = !filters.createdFrom || new Date(itr.created_at) >= new Date(filters.createdFrom);
    const matchesCreatedTo = !filters.createdTo || new Date(itr.created_at) <= new Date(filters.createdTo);
    const matchesUpdatedFrom = !filters.updatedFrom || (itr.updated_at && new Date(itr.updated_at) >= new Date(filters.updatedFrom));
    const matchesUpdatedTo = !filters.updatedTo || (itr.updated_at && new Date(itr.updated_at) <= new Date(filters.updatedTo));

    const ls = searchTerm.toLowerCase();
    const matchesLocalSearch = !searchTerm ||
      (itr.customer_pan && itr.customer_pan.toLowerCase().includes(ls)) ||
      (itr.customer_name && itr.customer_name.toLowerCase().includes(ls)) ||
      (itr.customer_mobile_no && itr.customer_mobile_no.includes(ls)) ||
      (itr.id && itr.id.toString().includes(ls));

    return matchesLocalSearch && matchesCustomerName && matchesPanNumber && matchesAssessmentYear && matchesMobileNo && matchesStatus && matchesCreatedFrom && matchesCreatedTo && matchesUpdatedFrom && matchesUpdatedTo;
  }).sort((a, b) => {
    const dateA = new Date(a.created_at);
    const dateB = new Date(b.created_at);
    return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
  });

  return (
    <div className={`flex-1 ml-0 ${isCollapsed ? 'md:ml-20' : 'md:ml-64'} bg-purple-100 min-h-screen p-5 pt-24 transition-all-300`}>
      <div className="mx-auto">
        {/* Low Balance Alert */}
        <LowBalanceAlert
          balance={wbalance}
          threshold={1000}
          onTopUpClick={() => alert('Please contact superadmin for wallet recharge')}
        />

        <div className="bg-white rounded-xl shadow-lg p-3 md:p-6">
          <h1 className="text-2xl md:text-3xl font-bold text-center text-gray-900 mb-4 md:mb-6">ITR History</h1>

          {/* Search Summary */}
          <div className="sticky top-16 bg-white z-20 py-4 -mx-3 md:-mx-6 px-3 md:px-6 shadow-sm mb-6">
            <div className="flex flex-col gap-6 bg-purple-50 p-4 rounded-xl border border-purple-100">
              {/* Row 1: Filter Status */}
              <div className='flex flex-col gap-2 w-full'>
                <label className='block text-sm font-medium text-gray-700 mb-1'>Filter Status</label>
                <div className='flex gap-2 items-center overflow-x-auto pb-2 scrollbar-hide'>
                  <div
                    onClick={() => {
                      setFilters(prev => ({ ...prev, status: '' }));
                      setCurrentPage(1);
                    }}
                    className={`shrink-0 px-4 py-1.5 flex items-center gap-2 rounded-xl shadow-md cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 ${!filters.status ? 'bg-purple-600 ring-2 ring-purple-300' : 'bg-[#7A306D]'}`}
                  >
                    <div className="text-white text-sm font-medium whitespace-nowrap">All ({itrs.length})</div>
                  </div>
                  <div
                    onClick={() => {
                      setFilters(prev => ({ ...prev, status: 'Pending' }));
                      setCurrentPage(1);
                    }}
                    className={`shrink-0 px-4 py-1.5 flex items-center gap-2 rounded-xl shadow-md cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 ${filters.status === 'Pending' ? 'bg-yellow-600 ring-2 ring-yellow-300' : 'bg-yellow-600 ring-2 ring-yellow-300'} hover:bg-yellow-800 hover:ring-yellow-300`}
                  >
                    <div className="text-white text-sm font-medium whitespace-nowrap">Pending ({statusCounts.Pending})</div>
                  </div>
                  <div
                    onClick={() => {
                      setFilters(prev => ({ ...prev, status: 'In Progress' }));
                      setCurrentPage(1);
                    }}
                    className={`shrink-0 px-4 py-1.5 flex items-center gap-2 rounded-xl shadow-md cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 ${filters.status === 'In Progress' ? 'bg-blue-600 ring-2 ring-blue-300' : 'bg-blue-600 ring-2 ring-blue-300'} hover:bg-blue-800 hover:ring-blue-300`}
                  >
                    <div className="text-white text-sm font-medium whitespace-nowrap">In Progress ({statusCounts['In Progress'] || 0})</div>
                  </div>
                  <div
                    onClick={() => {
                      setFilters(prev => ({ ...prev, status: 'Filled' }));
                      setCurrentPage(1);
                    }}
                    className={`shrink-0 px-4 py-1.5 flex items-center gap-2 rounded-xl shadow-md cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 ${filters.status === 'Filled' ? 'bg-[#9C27B0] ring-2 ring-[#9C27B0]' : 'bg-[#9C27B0] ring-2 ring-[#9C27B0]'} hover:bg-[#9C27B1] hover:ring-[#9C27B1]`}
                  >
                    <div className="text-white text-sm font-medium whitespace-nowrap">Filled ({statusCounts.Filled})</div>
                  </div>
                  <div
                    onClick={() => {
                      setFilters(prev => ({ ...prev, status: 'E-verification' }));
                      setCurrentPage(1);
                    }}
                    className={`shrink-0 px-4 py-1.5 flex items-center gap-2 rounded-xl shadow-md cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 ${filters.status === 'E-verification' ? 'bg-[#00BCD4] ring-2 ring-[#00BCD5]' : 'bg-[#00BCD4] ring-2 ring-[#00BCD4]'} hover:bg-[#00BCD5] hover:ring-[#00BCD5]`}
                  >
                    <div className="text-white text-sm font-medium whitespace-nowrap">E-verification ({statusCounts['E-verification']})</div>
                  </div>
                  <div
                    onClick={() => {
                      setFilters(prev => ({ ...prev, status: 'Completed' }));
                      setCurrentPage(1);
                    }}
                    className={`shrink-0 px-4 py-1.5 flex items-center gap-2 rounded-xl shadow-md cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 ${filters.status === 'Completed' ? 'bg-green-600 ring-2 ring-green-300' : 'bg-green-600 ring-2 ring-green-300'} hover:bg-green-800 hover:ring-green-300`}
                  >
                    <div className="text-white text-sm font-medium whitespace-nowrap">Completed ({statusCounts.Completed})</div>
                  </div>
                  <div
                    onClick={() => {
                      setFilters(prev => ({ ...prev, status: 'Rejected' }));
                      setCurrentPage(1);
                    }}
                    className={`shrink-0 px-4 py-1.5 flex items-center gap-2 rounded-xl shadow-md cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 ${filters.status === 'Rejected' ? 'bg-red-600 ring-2 ring-red-300' : 'bg-red-600 ring-2 ring-red-300'} hover:bg-red-800 hover:ring-red-300`}
                  >
                    <div className="text-white text-sm font-medium whitespace-nowrap">Rejected ({statusCounts.Rejected})</div>
                  </div>
                </div>
              </div>

              {/* Row 2: Search and Other Actions */}
              <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <div className='flex items-center gap-3 bg-white p-2 rounded-xl shadow-sm border border-purple-100 flex-1 w-full'>
                  <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
                    <i className="fas fa-search text-xs"></i>
                  </div>
                  <div className="flex-1">
                    <input
                      type="text"
                      placeholder="Search locally (Name, PAN, Mobile, ID)..."
                      value={searchInputValue}
                      onChange={(e) => setSearchInputValue(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          setSearchTerm(searchInputValue);
                          setCurrentPage(1);
                        }
                      }}
                      className="w-full bg-transparent border-none focus:ring-0 text-sm font-medium text-gray-800 placeholder-gray-400"
                    />
                  </div>
                  {searchInputValue && (
                    <button
                      onClick={() => {
                        setSearchInputValue('');
                        setSearchTerm('');
                        setCurrentPage(1);
                      }}
                      className="text-gray-400 hover:text-gray-600 p-1"
                    >
                      <IoMdClose size={18} />
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setSearchTerm(searchInputValue);
                      setCurrentPage(1);
                    }}
                    className="bg-purple-600 text-white px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-purple-700 transition-all active:scale-95 shadow-md"
                  >
                    Search
                  </button>
                </div>

                <div className='w-full md:w-auto flex items-center gap-3'>
                  <div className='flex flex-col'>
                    <button
                      onClick={() => setShowFilterModal(true)}
                      className='flex items-center justify-center gap-2 px-4 py-2 bg-gray-200 text-gray-700 font-bold text-xs rounded-xl cursor-pointer hover:bg-gray-300 hover:text-gray-900 transition-all active:scale-95 shadow-sm'
                    >
                      <CiFilter className='w-4 h-4' />
                      <span>ADVANCED FILTERS</span>
                    </button>
                  </div>

                  <div className='flex flex-col'>
                    <button
                      onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
                      className='flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-xl cursor-pointer hover:bg-purple-700 transition-all active:scale-95 shadow-md'
                      title={sortOrder === 'desc' ? 'Sorted Newest First' : 'Sorted Oldest First'}
                    >
                      {sortOrder === 'desc' ? <FaSortAmountDown className='w-4 h-4' /> : <FaSortAmountUp className='w-4 h-4' />}
                      <span className='text-xs font-bold uppercase tracking-wider'>{sortOrder === 'desc' ? 'DESC' : 'ASC'}</span>
                    </button>
                  </div>

                  <div className='flex flex-col'>
                    <button
                      onClick={handleExportPDF}
                      className='flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-xl cursor-pointer hover:bg-purple-700 transition-all active:scale-95 shadow-md'
                    >
                      <FaDownload className='w-4 h-4' />
                      <span className='text-xs font-bold uppercase tracking-wider'>EXPORT PDF</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* <div className="text-center py-10">
            <p className="text-gray-600">
              {globalSearchQuery ? 'No ITRs found matching the search criteria.' : 'No completed ITRs found.'}
            </p>
          </div> */}

          <>
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto custom-scrollbar -mx-3 md:mx-0">
              <div className="inline-block min-w-full align-middle">
                <table className="min-w-full bg-white border border-gray-300">
                  <thead className="sticky top-0 z-10 shadow-sm bg-gray-50">
                    <tr className="bg-gray-50 uppercase tracking-wider text-xs font-bold text-gray-600">
                      {/* <th className="px-4 py-3 text-left bg-gray-50">ID</th> */}
                      <th className="px-4 py-3 text-left bg-gray-50">Created At</th>
                      <th className="px-4 py-3 text-left bg-gray-50">Updated At</th>
                      <th className="px-4 py-3 text-left bg-gray-50">Customer Name</th>
                      <th className="px-4 py-3 text-left bg-gray-50">PAN Number</th>
                      <th className="px-4 py-3 text-left bg-gray-50">Assessment Year</th>
                      <th className="px-4 py-3 text-left bg-gray-50">Mobile No.</th>
                      <th className="px-4 py-3 text-left bg-gray-50">Status</th>
                      <th className="px-4 py-3 text-left bg-gray-50">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredItrs
                      .slice((currentPage - 1) * 10, currentPage * 10)
                      .map((itr, index) => (
                        <tr key={itr.id} className='hover:bg-gray-50 transition-all cursor-pointer ease-in-out duration-200'>
                          {/* <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-500">
                            {index + 1}
                          </td> */}
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(itr.created_at).toLocaleDateString('en-GB')}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                            {itr.updated_at ? new Date(itr.updated_at).toLocaleDateString('en-GB') : 'N/A'}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-500">
                            {itr.customer_name}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                            <div className="flex items-center space-x-2">
                              <span>{itr.customer_pan}</span>
                              <button
                                onClick={(e) => { e.stopPropagation(); copyToClipboard(itr.customer_pan); }}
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
                                onClick={(e) => { e.stopPropagation(); copyToClipboard(itr.customer_mobile_no); }}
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
                            <div className="flex flex-col space-y-2 w-max">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedITR(itr);
                                  setShowModal(true);
                                  fetchSnapshot(itr.id);
                                }}
                                className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-1 rounded-md text-sm font-medium transition duration-150 ease-in-out"
                              >
                                View
                              </button>
                              {itr.status === 'Rejected' && itr.extra_charge > 0 && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setItrForReapply(itr);
                                    setShowReapplyModal(true);
                                  }}
                                  className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded-md text-sm font-bold transition duration-150 ease-in-out shadow-sm"
                                >
                                  Pay & Reapply
                                </button>
                              )}
                              {itr.status === 'Rejected' && (!itr.extra_charge || itr.extra_charge <= 0) && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleReapply(itr.id);
                                  }}
                                  className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded-md text-sm font-bold transition duration-150 ease-in-out shadow-sm"
                                >
                                  Reapply
                                </button>
                              )}
                              { (downloadStatus === "verified") && (itr.Superadmin_doc1 || itr.Ca_doc1 || itr.Ca_doc2 || itr.Ca_doc3 || itr.Subadmin_doc1 || itr.Subadmin_doc2) && (
                                <button onClick={(e) => {
                                  e.stopPropagation();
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
            </div>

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
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredItrs.length / 10)))}
                  disabled={currentPage === Math.ceil(filteredItrs.length / 10) || filteredItrs.length === 0}
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-200 text-xs font-black uppercase tracking-widest rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
                >
                  Next
                </button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">
                    Showing <span className="text-purple-600">{(currentPage - 1) * 10 + 1}</span> - <span className="text-purple-600">{Math.min(currentPage * 10, filteredItrs.length)}</span> of{' '}
                    <span className="text-gray-900">{filteredItrs.length}</span> results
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

                  {getPaginationRange(currentPage, Math.ceil(filteredItrs.length / 10)).map((page, index) => (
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
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredItrs.length / 10)))}
                    disabled={currentPage === Math.ceil(filteredItrs.length / 10) || filteredItrs.length === 0}
                    className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-500 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                  >
                    <i className="fas fa-chevron-right text-xs"></i>
                  </button>
                </nav>
              </div>
            </div>
          </>
        </div>
      </div>

      {/* Modal for viewing ITR details */}
      {showModal && selectedITR && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 overflow-y-auto h-full w-full z-50 flex justify-center items-start p-4">
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl my-10 animate-slideIn overflow-hidden p-8">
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
                  {selectedITR.status === 'Rejected' && selectedITR.extra_charge > 0 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setItrForReapply(selectedITR);
                        setShowReapplyModal(true);
                      }}
                      className="bg-red-600 hover:bg-red-700 text-white px-4 py-1 rounded-full text-sm font-bold flex items-center gap-2 transition-all shadow-md active:scale-95"
                    >
                      <i className="fas fa-credit-card"></i> Pay & Reapply
                    </button>
                  )}
                  {selectedITR.status === 'Rejected' && (!selectedITR.extra_charge || selectedITR.extra_charge <= 0) && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleReapply(selectedITR.id);
                      }}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1 rounded-full text-sm font-bold flex items-center gap-2 transition-all shadow-md active:scale-95"
                    >
                      <i className="fas fa-undo"></i> Reapply
                    </button>
                  )}
                  <button onClick={() => { setShowModal(false); setSelectedITR(null); }} className="text-gray-400 hover:text-gray-600 transition-colors">
                    <IoMdClose size={24} />
                  </button>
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
                  <p className="text-sm font-medium">{new Date(selectedITR.created_at).toLocaleDateString('en-GB')}</p>
                </div>
              </div>

              <div className="border-t pt-6">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-lg font-semibold text-gray-800">Customer Data</h4>
                  {selectedITR.status === 'Rejected' && (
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
                      if (['id', 'itr_id', 'agent_id', 'snapshot_date', 'created_at', 'updated_at', 'password'].includes(key)) return null;
                      if (!value) return null;

                      // Filtering logic matches ViewCustomerModal.js
                      // Always allow asst_year for display
                      const isAllowed = isSubadmin ? true : (requiredFields.includes(key) || key === 'asst_year');
                      if (!isAllowed) return null;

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
                          <div className="relative">
                            <input
                              type={key === 'itr_password' && !showPassword[key] ? "password" : "text"}
                              value={key === 'dob' && value && !isNaN(new Date(value).getTime())
                                ? new Date(value).toLocaleDateString('en-GB')
                                : (value || '')}
                              readOnly
                              className="w-full text-sm text-gray-700 font-medium bg-transparent outline-none pr-10"
                            />
                            {/* {key === 'itr_password' && (
                              <button
                                onClick={() => setShowPassword(prev => ({ ...prev, [key]: !prev[key] }))}
                                className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-400 hover:text-purple-600 focus:outline-none"
                              >
                                {showPassword[key] ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
                              </button>
                            )} */}
                          </div>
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
              <button onClick={() => setShowEditModal(false)} className="text-white hover:text-purple-200 transition-colors">
                <IoMdClose size={30} />
              </button>
            </div>

            <form onSubmit={handleEditSnapshotSubmit} className="flex-1 overflow-y-auto p-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Object.entries(snapshotData).map(([key, value]) => {
                  if (['id', 'itr_id', 'agent_id', 'snapshot_date', 'created_at', 'updated_at', 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5', 'attachments_6', 'profile_photo', 'password','comment_box'].includes(key)) return null;

                  // Filtering logic matches EditCustomerModal.js
                  const isAllowed = isSubadmin ? true : (requiredFields.includes(key));
                  if (!isAllowed) return null;

                  let inputElement;
                  if (key === 'income_type' || key === 'filling_type' || key === 'income_slab' || key === 'customer_type') {
                    let options = [];
                    if (key === 'income_type') {
                      options = [
                        { value: '', label: 'Select' },
                        { value: 'Salary', label: 'Salary' },
                        { value: 'Business', label: 'Business' }
                      ];
                    } else if (key === 'filling_type') {
                      options = [
                        { value: '', label: 'Select' },
                        { value: 'NEW', label: 'NEW' },
                        { value: 'RENEW', label: 'RENEW' }
                      ];
                    } else if (key === 'income_slab') {
                      options = [
                        { value: '', label: 'Select' },
                        { value: '0 TO 3 LAC', label: '0 TO 3 LAC' },
                        { value: '3 TO 5 LAC', label: '3 TO 5 LAC' },
                        { value: '5 TO 7 LAC', label: '5 TO 7 LAC' },
                        { value: '7 TO 12 LAC', label: '7 TO 12 LAC' },
                        { value: '12 LAC ABOVE', label: '12 LAC ABOVE' }
                      ];
                    } else if (key === 'customer_type') {
                      options = [
                        { value: '', label: 'Select' },
                        { value: 'PRIME', label: 'PRIME' },
                        { value: 'NON PRIME', label: 'NON PRIME' }
                      ];
                    }
                    inputElement = (
                      <select
                        name={key}
                        value={editFormData[key] || ''}
                        onChange={handleChange}
                        className={`w-full px-4 py-3 border rounded-xl bg-gray-50 outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm font-medium ${errors[key] ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-200'}`}
                      >
                        {options.map(option => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    );
                  } else if (key === 'address') {
                    inputElement = (
                      <textarea
                        name={key}
                        value={editFormData[key] || ''}
                        onChange={handleChange}
                        rows="4"
                        className={`w-full px-4 py-3 border rounded-xl bg-gray-50 outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm font-medium ${errors[key] ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-200'}`}
                      />
                    );
                  } else {
                    inputElement = (
                      <div className="relative">
                        <input
                          name={key}
                          type={key.includes('password') ? (showPassword[key] ? 'text' : 'password') : (key === 'dob' ? 'date' : 'text')}
                          value={key === 'dob' && editFormData[key] && !isNaN(new Date(editFormData[key]).getTime())
                            ? new Date(editFormData[key]).toISOString().split('T')[0]
                            : (editFormData[key] || '')}
                          readOnly={['name', 'pan_number', 'mobile_no', 'dob', 'asst_year'].includes(key)}
                          onChange={(e) => {
                            if (['name', 'pan_number', 'mobile_no', 'dob', 'asst_year'].includes(key)) return;
                            handleChange(e);
                          }}
                          max={key === 'dob' ? maxDobDate : undefined}
                          className={`w-full px-4 py-3 border rounded-xl outline-none transition-all text-sm font-medium ${['name', 'pan_number', 'mobile_no', 'dob', 'asst_year'].includes(key)
                            ? 'bg-gray-200 text-gray-500 cursor-not-allowed border-gray-200'
                            : `bg-gray-50 ${errors[key] ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-200'} focus:ring-2 focus:ring-purple-500 focus:border-purple-500`
                            } ${key.includes('password') ? 'pr-10' : ''}`}
                          placeholder={['name', 'pan_number', 'mobile_no', 'dob', 'asst_year'].includes(key) ? '' : `Enter ${key.replace(/_/g, ' ')}`}
                        />
                        {key.includes('password') && (
                          <button
                            type="button"
                            onClick={() => setShowPassword(prev => ({ ...prev, [key]: !prev[key] }))}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-purple-600 focus:outline-none"
                          >
                            {showPassword[key] ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
                          </button>
                        )}
                      </div>
                    );
                  }

                  const isFieldEmpty = !editFormData[key] || (typeof editFormData[key] === 'string' && editFormData[key].trim() === '');
                  const isFieldInvalid = !!errors[key];

                  return (
                    <div key={key} className="space-y-2">
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">
                        {key.replace(/_/g, ' ')} <span className="text-red-500">*</span>
                      </label>
                      {inputElement}
                      {errors[key] && <p className="text-red-500 text-[10px] mt-1 ml-1 font-bold">{errors[key]}</p>}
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
                  disabled={savingEdit || Object.entries(snapshotData).some(([key, value]) => {
                    if (['id', 'itr_id', 'agent_id', 'snapshot_date', 'created_at', 'updated_at', 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5', 'attachments_6', 'profile_photo', 'password','comment_box'].includes(key)) return false;
                    const isAllowed = isSubadmin ? true : (requiredFields.includes(key));
                    if (!isAllowed) return false;
                    const val = editFormData[key];
                    return !val || (typeof val === 'string' && val.trim() === '') || !!errors[key];
                  })}
                  className="px-10 py-3 bg-gradient-to-r from-[#7A306D] to-[#924b85] text-white rounded-xl font-bold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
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
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 overflow-y-auto h-full w-full z-[60] flex items-center justify-center p-4">
          <div className="relative bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden animate-slideUp">
            <div className="bg-[#7A306D] p-4 text-white flex justify-between items-center">
              <h3 className="text-xl font-bold">Download Documents</h3>
              <button
                onClick={() => {
                  setShowDownloadModal(false);
                  setSelectedItrForDocs(null);
                }}
                className="text-white hover:text-gray-200 transition-colors"
              >
                <IoMdClose size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-500">
                Select documents to download for <strong>{selectedItrForDocs.customer_name}</strong>
              </p>

              <div className="space-y-2 max-h-80 overflow-y-auto">
                {[
                  { key: 'Ca_doc1', label: 'Acknowledgement' },
                  { key: 'Ca_doc2', label: 'Balance Sheet' },
                  { key: 'Ca_doc3', label: 'Computation' },
                  // { key: 'Subadmin_doc1', label: 'Subadmin Document 1' },
                  // { key: 'Subadmin_doc2', label: 'Subadmin Document 2' },
                  { key: 'Superadmin_doc1', label: 'Superadmin Document' },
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
                <button
                  onClick={() => setShowFilterModal(false)}
                  className="text-gray-500 hover:text-gray-700 transition-colors"
                >
                  <IoMdClose size={24} />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Assessment Year</label>
                  <select
                    value={filters.assessmentYear}
                    onChange={(e) => { setFilters({ ...filters, assessmentYear: e.target.value }); setCurrentPage(1); }}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="">All Years</option>
                    <option value="2023-24">2023-24</option>
                    <option value="2024-25">2024-25</option>
                    <option value="2025-26">2025-26</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <select
                    value={filters.status}
                    onChange={(e) => { setFilters({ ...filters, status: e.target.value }); setCurrentPage(1); }}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="">All Statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                    <option value="Filled">Filled</option>
                    <option value="In Progress">In Progress</option>
                    <option value="E-verification">E-verification</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Created From</label>
                  <input
                    type="date"
                    value={filters.createdFrom}
                    onChange={(e) => { setFilters({ ...filters, createdFrom: e.target.value }); setCurrentPage(1); }}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Created To</label>
                  <input
                    type="date"
                    value={filters.createdTo}
                    onChange={(e) => { setFilters({ ...filters, createdTo: e.target.value }); setCurrentPage(1); }}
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
                    setCurrentPage(1);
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
                  <IoMdClose size={24} />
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
                className="text-white hover:text-red-100 transition-colors"
              >
                <IoMdClose size={30} />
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
                      try {
                        setReapplying(true);
                        const response = await API.post('/itr/reapply-razorpay-initiate', { itrId: itrForReapply.id });
                        const { order_id, amount, currency, key } = response.data;

                        const options = {
                          key,
                          amount,
                          currency,
                          name: 'ITR Re-application',
                          description: `Extra charge for ITR ID: ${itrForReapply.id}`,
                          order_id,
                          handler: async function (paymentResponse) {
                            try {
                              await API.post('/itr/reapply-razorpay-complete', {
                                itrId: itrForReapply.id,
                                razorpayPaymentId: paymentResponse.razorpay_payment_id,
                                razorpayOrderId: paymentResponse.razorpay_order_id,
                                razorpaySignature: paymentResponse.razorpay_signature
                              });
                              Swal.fire({
                                icon: 'success',
                                title: 'Payment Successful',
                                text: 'ITR has been reapplied.',
                                timer: 2000,
                                showConfirmButton: false
                              });
                              const data = await getITRs();
                              setItrs(data);
                              if (showModal) {
                                setShowModal(false);
                                setSelectedITR(null);
                              }
                              setShowReapplyModal(false);
                              setItrForReapply(null);
                            } catch (err) {
                              console.error('Error completing Razorpay:', err);
                              Swal.fire('Error', 'Payment verification failed', 'error');
                            }
                          },
                          prefill: {
                            name: JSON.parse(localStorage.getItem('user'))?.name || '',
                            email: JSON.parse(localStorage.getItem('user'))?.mail_id || '',
                            contact: JSON.parse(localStorage.getItem('user'))?.mobile || '',
                          },
                          theme: {
                            color: '#7A306D',
                          },
                        };

                        const rzp = new window.Razorpay(options);
                        rzp.open();
                      } catch (err) {
                        console.error('Error initiating Razorpay:', err);
                        Swal.fire('Error', 'Failed to initiate payment', 'error');
                      } finally {
                        setReapplying(false);
                      }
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
                      if (showModal) {
                        setShowModal(false);
                        setSelectedITR(null);
                      }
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
