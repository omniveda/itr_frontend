import React, { useState, useEffect } from 'react';

import ViewCustomerModal from '../components/modals/ViewCustomerModal';
import EditCustomerModal from '../components/modals/EditCustomerModal';
import { getCustomersITR, toggleAgentEdit, getAllCAs, assignCAtoITR, updateCustomerBySubadmin } from '../api/subadmin';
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
  const [caList, setCaList] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [previewFile, setPreviewFile] = useState('');
  const [previewType, setPreviewType] = useState('');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [selectedFilter, setSelectedFilter] = useState('All');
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
  const filteredData = selectedFilter === 'All' ? data : data.filter(itr => itr.status === selectedFilter);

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
  const itrFields = [ 'asst_year', 'agent_id', 'name', 'status','agentedit'];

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
                    <div className="text-3xl font-bold text-white mb-1">{data.length}</div>
                </div>
                     <div onClick={() => setSelectedFilter('Pending')} className="bg-[#7A306D] hover:bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                    <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                    <div className="text-white text-sm">Pending</div>
                    <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'Pending').length}</div>
                </div>
                    <div onClick={() => setSelectedFilter('In Progress')} className="bg-[#7A306D] hover:bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                    <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                    <div className="text-white text-sm">In Progress</div>
                    <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'In Progress').length}</div>
                </div>
                     <div onClick={() => setSelectedFilter('Completed')} className="bg-[#7A306D] hover:bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                    <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                    <div className="text-white text-sm">Completed</div>
                    <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'Completed').length}</div>
                </div>
                <div onClick={() => setSelectedFilter('E-verification')} className="bg-[#7A306D] hover:bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                    <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                    <div className="text-white text-sm">E-verification</div>
                    <div className="text-3xl font-bold text-white mb-1">{data.filter(itr => itr.status === 'E-verification').length}</div>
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
                  <th className="py-2 px-4 border-b text-left">Assign CA</th>
                  <th className="py-2 px-4 border-b text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((row, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    {itrFields.map(field => (
                      <td key={field} className="py-2 px-4 border-b">{row[field]}</td>
                    ))}
                    {/* {allowedCustomerFields.map(field => (
                      <td key={field} className="py-2 px-4 border-b">{row[field]}</td>
                    ))} */}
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
                      {row.Superadmin_doc1&&<button onClick={() => {
                        if (window.confirm('Are you sure you want to download the document?')) {
                          const link = document.createElement('a');
                          link.href = row.Superadmin_doc1;
                          link.download = row.Superadmin_doc1.split('/').pop();
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                        }
                      }}><FaDownload className='text-green-600 h-8 w-6'/></button>}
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
      <DocumentPreviewModal
                        isOpen={showModal}
                        onClose={() => setShowModal(false)}
                        previewFile={previewFile}
                        previewType={previewType}
                    />
    </div>
  );
}
