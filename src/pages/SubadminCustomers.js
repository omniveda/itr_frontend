import React, { useState, useEffect } from 'react';

import ViewCustomerModal from '../components/modals/ViewCustomerModal';
import EditCustomerModal from '../components/modals/EditCustomerModal';
import { getCustomersITR, toggleAgentEdit, getAllCAs, assignCAtoITR, updateCustomerBySubadmin, takeITR, rejectITR, getTakenITRs, getRejectedITRs, getITRHistory, getITRFlowHistory } from '../api/subadmin';
import { updateCustomer } from '../api/customer';
import DocumentPreviewModal from '../components/modals/DocumentPreviewModal';
import { FaDownload } from "react-icons/fa";

export default function SubadminCustomers() {
  const [data, setData] = useState([]);
  const [permissions, setPermissions] = useState({});
  const [flowPermissions, setFlowPermissions] = useState({});
  const [loading, setLoading] = useState(true);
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
  const [selectedFilter, setSelectedFilter] = useState('In Progress');
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectComment, setRejectComment] = useState('');
  const [rejectChecked, setRejectChecked] = useState(false);
  const [rejectingItrId, setRejectingItrId] = useState(null);
  const [rejectType, setRejectType] = useState('reason'); // 'reason' or 'payment'
  const [extraCharge, setExtraCharge] = useState('');
  const [takenItrs, setTakenItrs] = useState([]);
  const [wbalance, setWbalance] = useState('');
  const [user, setUser] = useState('');
  const [rejectedData, setRejectedData] = useState([]);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedItrHistory, setSelectedItrHistory] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [showITRFlowModal, setShowITRFlowModal] = useState(false);
  const [selectedITRFlow, setSelectedITRFlow] = useState(null);
  const [itrFlowHistory, setItrFlowHistory] = useState(null);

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
        if (selectedFilter === 'Rejected') {
          const rejectedResult = await getRejectedITRs();
          setRejectedData(rejectedResult.data || []);
        }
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

  console.log('Fetched customers ITR data:', data);

  const getIsTakenByMe = (row) => takenItrs.some(ti => ti.itr_id === (row.itr_id || row.id));

  const filteredData = data.filter(row => {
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
    // For specific subadmin workflow tabs, show only those 'Taken' by this subadmin
    if (['In Progress', 'Filled', 'Completed', 'Rejected', 'E-verification'].includes(selectedFilter)) {
      return row.status === selectedFilter && isTakenByMe;
    }
    return row.status === selectedFilter;
  });

  if (loading) return <div className="block font-sans bg-purple-100 min-h-screen ml-64 mt-16 p-5">Loading...</div>;
  if (error) return <div className="block font-sans bg-purple-100 min-h-screen ml-64 mt-16 p-5">Error: {error}</div>;

  // Define all possible customer fields
  const customerFields = [
    'name', 'father_name', 'dob', 'pan_number', 'adhar_number', 'account_number', 'bank_name', 'ifsc_code',
    'tds_amount', 'itr_password', 'asst_year_3yr', 'income_type', 'mobile_no', 'mail_id', 'filling_type',
    'last_ay_income', 'profile_photo', 'user_id', 'password', 'attachments_1', 'attachments_2', 'attachments_3',
    'attachments_4', 'attachments_5', 'file_charge', 'apply_date', 'updated_date', 'income_slab', 'comment_box', 'customer_type'
  ];

  // Filter fields based on permissions
  const allowedCustomerFields = customerFields.filter(field => permissions[field] === 1);

  // ITR fields (assuming all are shown)
  const itrFields = ['asst_year', 'pan_number', 'name', 'agentedit'];

  const handleTakeITR = async (itrId) => {
    if (!window.confirm('Are you sure you want to take this ITR?')) return;
    try {
      await takeITR(itrId);
      // Refresh data
      const result = await getCustomersITR();
      setData(result.data);
      alert('ITR taken successfully! Status updated to In Progress.');
    } catch (err) {
      console.error('Error taking ITR:', err);
      alert(err || 'Failed to take ITR.');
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
    const { name, value } = e.target;
    setEditFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!window.confirm('Are you sure you want to save the changes?')) {
      return;
    }
    try {
      // Call the update customer API for subadmin using itr_id (snapshot update)
      await updateCustomerBySubadmin(editFormData.itr_id, editFormData);
      console.log("Subadmin customer snapshot updated");
      // Refresh data
      const result = await getCustomersITR();
      setData(result.data);
      setIsEditModalOpen(false);
      alert('Customer updated successfully!');
    } catch (error) {
      console.error('Error updating customer:', error);
      alert('Failed to update customer.');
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


  return (
    <div className="block font-sans bg-purple-100 pt-20 min-h-screen ml-64">
      <div className="max-w-7xl mx-auto p-5">
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <div className="text-xl text-gray-800 mb-5 flex items-center gap-2.5">
            <i className="fas fa-users"></i>
            ITR Management

            {flowPermissions.pending !== 0 && (
              <div onClick={() => setSelectedFilter('All')} className="bg-[#7A306D] hover:bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                <div className="text-white text-sm">Total ITR</div>
                <div className="text-3xl font-bold text-white mb-1">
                  {data.filter(itr => itr.status === 'Pending' || itr.status === "Rejected").length}
                </div>
              </div>
            )}
            {flowPermissions.in_progress !== 0 && (
              <div onClick={() => setSelectedFilter('In Progress')} className="bg-orange-600 ring-2 ring-orange-400 hover:bg-orange-700 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                <div className="text-white text-sm">In Progress</div>
                <div className="text-3xl font-bold text-white mb-1">
                  {data.filter(itr => itr.status === 'In Progress' && getIsTakenByMe(itr)).length}
                </div>
              </div>
            )}
            <div onClick={() => setSelectedFilter('Filled')} className="bg-purple-600 ring-2 ring-purple-400 hover:bg-purple-700 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
              <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
              <div className="text-white text-sm">Filled</div>
              <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'Filled' && getIsTakenByMe(itr)).length}</div>
            </div>
            {flowPermissions.e_verification !== 0 && (
              <div onClick={() => setSelectedFilter('E-verification')} className="bg-[#00BCD4] ring-2 ring-cyan-400 hover:bg-cyan-600 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                <div className="text-white text-sm">E-verification</div>
                <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'E-verification' && getIsTakenByMe(itr)).length}</div>
              </div>
            )}
            {flowPermissions.completed !== 0 && (
              <div onClick={() => setSelectedFilter('Completed')} className="bg-green-600 ring-2 ring-green-400 hover:bg-green-700 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                <div className="text-white text-sm">Completed</div>
                <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'Completed' && getIsTakenByMe(itr)).length}</div>
              </div>
            )}
            {flowPermissions.rejected !== 0 && (
              <div
                onClick={() => setSelectedFilter('Rejected')}
                className="relative group bg-red-600 ring-2 ring-red-400 hover:bg-red-700 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl"
              >
                <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                <div className="text-white text-sm">Rejected</div>
                <div className="text-3xl font-bold text-white mb-1">{rejectedData.length}</div>
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 hidden group-hover:block bg-gray-900/90 text-white text-[10px] py-1.5 px-3 rounded-lg whitespace-nowrap backdrop-blur-sm border border-white/10 shadow-xl z-50">
                  <div className="relative">
                    All the past record of the rejection made by you
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 border-8 border-transparent border-b-gray-900/90"></div>
                  </div>
                </div>
              </div>
            )}
            <div className="bg-[#7A306D] hover:bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
              <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
              <div className="text-white text-sm">CA</div>
              <div className="text-3xl font-bold text-white mb-1">{caList.length}</div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white border border-gray-300 shadow-md rounded-lg overflow-hidden">
              <thead className="bg-gray-50">
                <tr className="bg-gray-100">
                  {selectedFilter === 'Rejected' ? (
                    <>
                      <th className="py-2 px-4 border-b text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">ITR ID</th>
                      <th className="py-2 px-4 border-b text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer Name</th>
                      <th className="py-2 px-4 border-b text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">PAN Number</th>
                      <th className="py-2 px-4 border-b text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Asst. Year</th>
                      <th className="py-2 px-4 border-b text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Rejection Reason</th>
                      <th className="py-2 px-4 border-b text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                    </>
                  ) : (
                    <>
                      {itrFields.map(field => (
                        <th key={field} className="py-2 px-4 border-b text-left">{field.charAt(0).toUpperCase() + field.slice(1).toLowerCase()}</th>
                      ))}
                      <th className="py-2 px-4 border-b text-left">Assigned CA</th>
                      <th className="py-2 px-4 border-b text-left">Actions</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {selectedFilter === 'Rejected' ? (
                  rejectedData.map((row, index) => (
                    <tr key={index} className="hover:bg-red-50 transition-colors duration-150 group">
                      <td className="py-2 px-4 border-b text-sm font-medium">#{row.itr_id}</td>
                      <td className="py-2 px-4 border-b text-sm">{row.name}</td>
                      <td className="py-2 px-4 border-b text-sm font-mono">{row.pan_number}</td>
                      <td className="py-2 px-4 border-b text-sm">{row.asst_year}</td>
                      <td className="py-2 px-4 border-b text-sm">
                        <div className="flex flex-col gap-1.5">
                          <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded self-start ${row.rejected_by_type === 'subadmin' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}>
                            {row.rejected_by_type === 'subadmin' ? 'Subadmin' : 'CA'}
                          </span>
                          <div
                            className="bg-red-50 text-red-700 px-3 py-1 rounded border border-red-100 relative cursor-help"
                            title={`Rejected on: ${new Date(row.created_at).toLocaleString()}`}
                          >
                            {row.reason}
                            <div className="hidden group-hover:block absolute top-full left-0 z-10 bg-gray-800 text-white text-[10px] py-1 px-2 rounded mt-1 whitespace-nowrap shadow-lg">
                              Time: {new Date(row.created_at).toTimeString().split(' ')[0]}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2 px-4 border-b text-sm">
                        <button
                          onClick={() => handleViewHistory(row.itr_id || row.id)}
                          className="bg-purple-500 hover:bg-purple-600 text-white px-3 py-1 rounded text-[10px] font-bold"
                          title="Payment History"
                        >
                          History
                        </button>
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
                ) : (
                  filteredData.map((row, index) => (
                    <tr key={index} className={`hover:bg-gray-50`}>
                      {itrFields.map(field => (
                        <td key={field} className="py-2 px-4 border-b text-sm">
                          {field === 'status' ? (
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
                                  {/* {status} */}
                                </span>
                              );
                            })()
                          ) : (
                            row[field]
                          )}
                        </td>
                      ))}
                      <td className="py-2 px-4 border-b text-sm">
                        {row.ca_id ? (caList.find(ca => ca.id === row.ca_id)?.name || 'Assigned') : (
                          <span className="text-gray-400 italic">Not Assigned</span>
                        )}
                      </td>
                      <td className="py-2 px-4 border-b flex gap-2">
                        <button
                          onClick={async () => {
                            // Check if ITR needs to be taken first
                            if (row.status !== 'In Progress' && row.status !== 'Completed' && row.status !== 'Filled' && row.status !== 'E-verification' && row.status !== 'Rejected') {
                              if (window.confirm('Do you want to take this ITR?')) {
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
                                  alert(err || 'Failed to take ITR.');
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
                        {row.status === 'In Progress' && <button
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
                        </button>}

                        {row.Superadmin_doc1 && <button onClick={() => {
                          if (window.confirm('Are you sure you want to download the document?')) {
                            const link = document.createElement('a');
                            link.href = row.Superadmin_doc1;
                            link.download = row.Superadmin_doc1.split('/').pop();
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }
                        }}><FaDownload className='text-green-600 h-8 w-6' /></button>}
                        {(row.status == "Rejected") && <button className='bg-blue-500 text-white hover:bg-blue-600 px-3 rounded-md text-[10px] font-bold' onClick={() => {
                          setSelectedCustomer(row);
                          setIsReappliedModalOpen(true);
                        }}>Reapplied</button>}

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
                )}
              </tbody>
            </table>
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
        />
      )}
      {isEditModalOpen && (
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
        />
      )}

      {isReappliedModalOpen && selectedCustomer && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 min-w-[400px] relative">
            <h3 className="text-lg font-bold mb-4">Reapplied Application</h3>
            <div className="mb-4">
              <p className="text-sm text-gray-600"><b>Customer PAN:</b> {selectedCustomer.customer_pan_number}</p>
              <p className="text-sm text-gray-600"><b>Assessment Year:</b> {selectedCustomer.itr_asst_year}</p>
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
              <p className='text-red-500 font-medium'>{selectedCustomer.Comment}</p>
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
                    // Refresh data
                    const result = await getCustomersITR();
                    setData(result.data);
                    setIsReappliedModalOpen(false);
                    setReappliedSolvedChecked(false);
                    setReappliedChangeStatusChecked(false);
                    alert('ITR reapplied successfully. Status reset to Sent to Subadmin.');
                  } catch (err) {
                    console.error('Error reapplying ITR:', err);
                    alert('Failed to reapply ITR');
                  }
                }}
              >Reapply</button>
            </div>
          </div>
        </div>
      )}

      {isRejectModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 min-w-[450px] relative">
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
                    alert('ITR has been rejected.');
                  } catch (err) {
                    console.error('Error rejecting ITR:', err);
                    alert(err || 'Failed to reject ITR');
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
      )}

      <DocumentPreviewModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        previewFile={previewFile}
        previewType={previewType}
      />

      <PaymentHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        historyData={selectedItrHistory}
        loading={loadingHistory}
      />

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

    </div>
  );
}
