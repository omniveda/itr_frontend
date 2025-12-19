import React, { useState, useEffect } from 'react';

import ViewCustomerModal from '../components/modals/ViewCustomerModal';
import EditCustomerModal from '../components/modals/EditCustomerModal';
import { getCustomersITR, toggleAgentEdit, getAllCAs, assignCAtoITR, updateCustomerBySubadmin, takeITR } from '../api/subadmin';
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
  const [wbalance, setWbalance] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [itrResult, caResult] = await Promise.all([
          getCustomersITR(),
          getAllCAs()
        ]);
        setData(itrResult.data);
        setPermissions(itrResult.permissions);
        setCaList(caResult);
        const account = JSON.parse(localStorage.getItem('user'));
        setWbalance(account?.wbalance || '');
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
  const filteredData = selectedFilter === 'All' ? data.filter(itr => itr.status !== 'In Progress' && itr.status !== "Filled") : data.filter(itr => itr.status === selectedFilter);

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
  const itrFields = ['asst_year', 'agent_id', 'name', 'status', 'agentedit'];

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
              <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status !== 'In Progress' && itr.status !== "Filled").length}</div>
            </div>
            {/* <div onClick={() => setSelectedFilter('Pending')} className="bg-[#7A306D] hover:bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl"> */}
            {/* <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                    <div className="text-white text-sm">Pending</div>
                    <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'Pending').length}</div> */}
            {/* </div> */}
            <div onClick={() => setSelectedFilter('In Progress')} className="bg-[#7A306D] hover:bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
              <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
              <div className="text-white text-sm">In Progress</div>
              <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'In Progress').length}</div>
            </div>
            <div onClick={() => setSelectedFilter('Filled')} className="bg-[#7A306D] hover:bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
              <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
              <div className="text-white text-sm">Filled</div>
              <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'Filled').length}</div>
            </div>
            <div onClick={() => setSelectedFilter('Completed')} className="bg-[#7A306D] hover:bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
              <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
              <div className="text-white text-sm">Completed</div>
              <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'Completed').length}</div>
            </div>
            <div onClick={() => setSelectedFilter('Reject')} className="bg-[#7A306D] hover:bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
              <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
              <div className="text-white text-sm">Rejected</div>
              <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'Reject').length}</div>
            </div>
            <div onClick={() => setSelectedFilter('All')} className="bg-[#7A306D] hover:bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
              <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
              <div className="text-white text-sm">Total CA</div>
              <div className="text-3xl font-bold text-white mb-1">{caList.length}</div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white border border-gray-300">
              <thead>
                <tr className="bg-gray-100">
                  {itrFields.map(field => (
                    <th key={field} className="py-2 px-4 border-b text-left">ITR {field}</th>
                  ))}
                  {/* {allowedCustomerFields.map(field => (
                    <th key={field} className="py-2 px-4 border-b text-left">{field.replace('_', ' ')}</th>
                  ))} */}
                  <th className="py-2 px-4 border-b text-left">Assigned CA</th>
                  <th className="py-2 px-4 border-b text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((row, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    {itrFields.map(field => (
                      <td key={field} className="py-2 px-4 border-b">{row[field]}</td>
                    ))}
                    <td className="py-2 px-4 border-b">
                      <select
                        value={row.ca_id || ''}
                        onChange={async (e) => {
                          const caId = e.target.value;
                          if (caId && window.confirm('Are you sure you want to assign this CA to the ITR?')) {
                            try {
                              await assignCAtoITR(row.id, caId);
                              // Refresh data
                              const result = await getCustomersITR();
                              setData(result.data);
                            } catch (err) {
                              console.error('Error assigning CA:', err);
                            }
                          }
                        }}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      >
                        <option value="">Select CA</option>
                        {caList.map(ca => (
                          <option key={ca.id} value={ca.id}>{ca.name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 px-4 border-b flex gap-2">
                      <button
                        onClick={() => {
                          setSelectedCustomer(row);
                          setIsViewModalOpen(true);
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
                      {row.status !== 'In Progress' && row.status !== 'Completed' && (
                        <button
                          onClick={() => handleTakeITR(row.itr_id)}
                          className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-1 rounded text-sm whitespace-nowrap"
                        >
                          Take ITR
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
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
                    alert('ITR reapplied successfully. Status changed to In Progress.');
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

      <DocumentPreviewModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        previewFile={previewFile}
        previewType={previewType}
      />
    </div>
  );
}
