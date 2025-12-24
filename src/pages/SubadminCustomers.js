import React, { useState, useEffect } from 'react';

import ViewCustomerModal from '../components/modals/ViewCustomerModal';
import EditCustomerModal from '../components/modals/EditCustomerModal';
import { getCustomersITR, toggleAgentEdit, getAllCAs, assignCAtoITR, updateCustomerBySubadmin, takeITR, rejectITR, getTakenITRs } from '../api/subadmin';
import { updateCustomer } from '../api/customer';
import DocumentPreviewModal from '../components/modals/DocumentPreviewModal';
import { FaDownload } from "react-icons/fa";

export default function SubadminCustomers() {
  const [data, setData] = useState([]);
  const [permissions, setPermissions] = useState({});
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
  const [takenItrs, setTakenItrs] = useState([]);
  const [wbalance, setWbalance] = useState('');
  const [user, setUser] = useState('');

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
        setCaList(caResult);
        setTakenItrs(takenResult.data || []);
        const account = JSON.parse(localStorage.getItem('user'));
        setWbalance(account?.wbalance || '');
        setUser(account);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData(); // Initial call

    const interval = setInterval(fetchData, 30000000); // Every 5 minutes

    return () => clearInterval(interval); // Cleanup on unmount
  }, []);

  console.log('Fetched customers ITR data:', data);

  const getIsTakenByMe = (row) => takenItrs.some(ti => ti.itr_id === (row.itr_id || row.id));

  const filteredData = data.filter(row => {
    const isTakenByMe = getIsTakenByMe(row);
    if (selectedFilter === 'All') {
      // Show ITRs that are NOT taken/processed by anyone yet
      return row.status !== 'In Progress' && row.status !== "Filled" && row.status !== "Completed" && row.status !== "E-verification";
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
      // Call the update customer API for subadmin
      await updateCustomerBySubadmin(editFormData.customer_id, editFormData);
      console.log("under the update customer");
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

  return (
    <div className="block font-sans bg-purple-100 min-h-screen ml-64">
      <div className="max-w-7xl mx-auto p-5">
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <div className="text-xl text-gray-800 mb-5 flex items-center gap-2.5">
            <i className="fas fa-users"></i>
            ITR Management

            <div onClick={() => setSelectedFilter('All')} className="bg-[#7A306D] hover:bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
              <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
              <div className="text-white text-sm">Total ITR</div>
              <div className="text-3xl font-bold text-white mb-1">
                {data.filter(itr => itr.status !== 'In Progress' && itr.status !== "Filled" && itr.status !== "Completed" && itr.status !== "Rejected").length}
              </div>
            </div>
            {/* <div onClick={() => setSelectedFilter('Pending')} className="bg-[#7A306D] hover:bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl"> */}
            {/* <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                    <div className="text-white text-sm">Pending</div>
                    <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'Pending').length}</div> */}
            {/* </div> */}
            <div onClick={() => setSelectedFilter('In Progress')} className="bg-orange-600 ring-2 ring-orange-400 hover:bg-orange-700 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
              <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
              <div className="text-white text-sm">In Progress</div>
              <div className="text-3xl font-bold text-white mb-1">
                {data.filter(itr => itr.status === 'In Progress' && getIsTakenByMe(itr)).length}
              </div>
            </div>
            <div onClick={() => setSelectedFilter('Filled')} className="bg-purple-600 ring-2 ring-purple-400 hover:bg-purple-700 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
              <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
              <div className="text-white text-sm">Filled</div>
              <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'Filled').length}</div>
            </div>
            <div onClick={() => setSelectedFilter('Completed')} className="bg-green-600 ring-2 ring-green-400 hover:bg-green-700 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
              <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
              <div className="text-white text-sm">Completed</div>
              <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'Completed').length}</div>
            </div>
            <div onClick={() => setSelectedFilter('Rejected')} className="bg-red-600 ring-2 ring-red-400 hover:bg-red-700 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
              <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
              <div className="text-white text-sm">Rejected</div>
              <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'Rejected').length}</div>
            </div>
            <div className="bg-[#7A306D] hover:bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
              <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
              <div className="text-white text-sm">CA</div>
              <div className="text-3xl font-bold text-white mb-1">{caList.length}</div>
            </div>
            <div onClick={() => setSelectedFilter('E-verification')} className="bg-[#00BCD4] ring-2 ring-cyan-400 hover:bg-cyan-600 flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
              <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
              <div className="text-white text-sm">E-verification</div>
              <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'E-verification').length}</div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white border border-gray-300">
              <thead>
                <tr className="bg-gray-100">
                  {itrFields.map(field => (
                    <th key={field} className="py-2 px-4 border-b text-left">{field.charAt(0).toUpperCase() + field.slice(1).toLowerCase()}</th>
                  ))}
                  {/* {allowedCustomerFields.map(field => (
                    <th key={field} className="py-2 px-4 border-b text-left">{field.replace('_', ' ')}</th>
                  ))} */}
                  <th className="py-2 px-4 border-b text-left">Assigned CA</th>
                  <th className="py-2 px-4 border-b text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((row, index) => {
                  return (
                    <tr key={index} className={`hover:bg-gray-50`}>
                      {itrFields.map(field => (
                        <td key={field} className="py-2 px-4 border-b">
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
                                  className="px-2 w-24 text-center inline-block text-xs leading-5 font-semibold rounded-full p-2 text-white"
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
                      <td className="py-2 px-4 border-b">
                        {row.ca_id ? (caList.find(ca => ca.id === row.ca_id)?.name || 'Assigned') : ''}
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
                          className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm"
                        >
                          View
                        </button>
                        <button
                          onClick={async () => {
                            if (!window.confirm('Are you sure you want to toggle agent edit?')) return;
                            try {
                              await toggleAgentEdit(row.id);
                              // Refresh data
                              const result = await getCustomersITR();
                              setData(result.data);
                            } catch (err) {
                              console.error('Error toggling agent edit:', err);
                            }
                          }}

                          className={`px-3 py-1 rounded text-sm text-white ${row.agentedit ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'}`}
                        >
                          {row.agentedit ? 'Disable Edit' : 'Enable Edit'}
                        </button>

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
                        {(row.status == "Rejected") && <button className='bg-blue-500 text-white hover:bg-blue-600 px-3 rounded-md' onClick={() => {
                          setSelectedCustomer(row);
                          setIsReappliedModalOpen(true);
                        }}>Reapplied</button>}

                      </td>
                    </tr>
                  );
                })}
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
          onAssignCA={async (customerId, caId) => {
            try {
              await assignCAtoITR(customerId, caId);
              const result = await getCustomersITR();
              setData(result.data);
              // Update selected customer to reflect changes in modal
              const updatedCustomer = result.data.find(c => c.customer_id === customerId);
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
              <p className='text-red-500'>{selectedCustomer.Comment}</p>
            </div>
            <div className="flex justify-end gap-2">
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
                    await reapplyITR(selectedCustomer.id || selectedCustomer.customer_id || selectedCustomer.customer_id);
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
                }}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
              <button
                disabled={!rejectChecked || !rejectComment.trim()}
                onClick={async () => {
                  try {
                    await rejectITR(rejectingItrId, rejectComment);
                    const result = await getCustomersITR();
                    setData(result.data);
                    setIsRejectModalOpen(false);
                    setRejectComment('');
                    setRejectChecked(false);
                    setRejectingItrId(null);
                    alert('ITR has been rejected.');
                  } catch (err) {
                    console.error('Error rejecting ITR:', err);
                    alert(err || 'Failed to reject ITR');
                  }
                }}
                className={`px-4 py-2 rounded-md text-white font-bold transition-all ${rejectChecked && rejectComment.trim()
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
    </div>
  );
}
