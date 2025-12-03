import React, { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import API from '../api/axios';
import DocumentPreviewModal from '../components/modals/DocumentPreviewModal';

export default function Ca() {
  const { logout, user } = useContext(AuthContext);
  const [assignedItrs, setAssignedItrs] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState('');
  const [previewType, setPreviewType] = useState('');
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedForUpload, setSelectedForUpload] = useState(null);
  const [uploadFile, setUploadFile] = useState(null);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [viewFile, setViewFile] = useState('');

  useEffect(() => {
    // Fetch ITRs assigned to this CA
    async function fetchAssignedItrs() {
      try {
        const caId = user?.id;
        const response = await API.get(`/ca/assigned-itrs/${caId}`);
        setAssignedItrs(response.data);
      } catch (error) {
        setAssignedItrs([]);
      }
    }
    fetchAssignedItrs();
  }, [user]);

  const handlePreview = (attachmentUrl) => {
    const fileName = attachmentUrl.split('/').pop();
    const fileType = fileName.split('.').pop().toLowerCase();
    setPreviewFile(fileName);
    setPreviewType(fileType === 'pdf' ? 'pdf' : 'image');
    setIsPreviewOpen(true);
  };

  const handleUpload = async () => {
    if (!uploadFile) return;
    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('customer_id', selectedForUpload.customer_id);
    formData.append('ca_id', user?.id);

    try {
      const response = await API.post('/upload/ca-assessment', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      // Update the local state to reflect the upload
      setAssignedItrs(prev => prev.map(itr =>
        itr.customer_id === selectedForUpload.customer_id ? { ...itr, itr_ca_upload: response.data.url, itr_status: 'In Progress' } : itr
      ));
      setIsUploadOpen(false);
      setUploadFile(null);
      setSelectedForUpload(null);
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  return (
    <div className="block font-sans bg-purple-100 min-h-screen ml-64 mt-16">
      <div className="max-w-5xl mx-auto p-5">
        <div className="bg-white p-5 rounded-xl shadow-lg mb-7 flex justify-between items-center">
          <div className="text-2xl font-bold text-gray-800">CA Dashboard</div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <div className="text-xl text-gray-800 mb-5 flex items-center gap-2.5">
            <i className="fas fa-file-alt"></i>
            ITRs Assigned to You
          </div>
          <table className="w-full border-collapse mt-4">
            <thead>
              <tr>
                <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Customer Name</th>
                <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">PAN Number</th>
                <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Assessment Year</th>
                <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Status</th>
                <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Details</th>
                <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Filled</th>
                {/* <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Status</th> */}
              </tr>
            </thead>
            <tbody>
              {assignedItrs.map(item => (
                <tr key={item.customer_id}>
                  <td className="p-3 text-left border-b border-gray-200">{item.customer_name}</td>
                  <td className="p-3 text-left border-b border-gray-200">{item.customer_pan_number}</td>
                  <td className="p-3 text-left border-b border-gray-200">{item.itr_asst_year}</td>
                  <td className="p-3 text-left border-b border-gray-200">{item.itr_status}</td>
                  <td className="p-3 text-left border-b border-gray-200">
                    <button
                      className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 text-xs"
                      onClick={() => setSelectedCustomer(item)}
                    >Details</button>
                  </td>
                  <td className="p-3 text-left border-b border-gray-200">
                    <button
                      className="bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600 text-xs"
                      onClick={() => {
                        setSelectedForUpload(item);
                        setIsUploadOpen(true);
                      }}
                    >Filled</button>
                  </td>
                  <td className="p-3 text-left border-b border-gray-200">
                    {/* <button
                      className={`px-3 py-1 rounded text-xs ${item.itr_ca_upload && item.itr_ca_upload.startsWith('http') ? 'bg-blue-500 text-white hover:bg-blue-600' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
                      disabled={!item.itr_ca_upload || !item.itr_ca_upload.startsWith('http')}
                      onClick={() => {
                        if (item.itr_ca_upload) {
                          const fileName = item.itr_ca_upload.split('/').pop();
                          setViewFile(fileName);
                          setIsViewOpen(true);
                        }
                      }}
                    >Status</button> */}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {/* Details Modal */}
          {selectedCustomer && (
            <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg shadow-lg p-6 min-w-[320px] max-w-[90vw] relative">
                <button
                  className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 text-xl"
                  onClick={() => setSelectedCustomer(null)}
                >&times;</button>
                <h3 className="text-lg font-bold mb-3">Customer Details</h3>
                {selectedCustomer.customer_name && <div className="mb-2"><b>Name:</b> {selectedCustomer.customer_name}</div>}
                {selectedCustomer.customer_pan_number && <div className="mb-2"><b>PAN:</b> {selectedCustomer.customer_pan_number}</div>}
                {selectedCustomer.customer_mobile && <div className="mb-2"><b>Mobile:</b> {selectedCustomer.customer_mobile}</div>}
                {selectedCustomer.customer_email && <div className="mb-2"><b>Email:</b> {selectedCustomer.customer_email}</div>}
                {selectedCustomer.customer_dob && <div className="mb-2"><b>Date of Birth:</b> {selectedCustomer.customer_dob}</div>}
                {selectedCustomer.customer_father_name && <div className="mb-2"><b>Father Name:</b> {selectedCustomer.customer_father_name}</div>}
                {selectedCustomer.customer_adhar_number && <div className="mb-2"><b>Aadhar Number:</b> {selectedCustomer.customer_adhar_number}</div>}
                {selectedCustomer.customer_account_number && <div className="mb-2"><b>Account Number:</b> {selectedCustomer.customer_account_number}</div>}
                {selectedCustomer.customer_bank_name && <div className="mb-2"><b>Bank Name:</b> {selectedCustomer.customer_bank_name}</div>}
                {selectedCustomer.customer_ifsc_code && <div className="mb-2"><b>IFSC Code:</b> {selectedCustomer.customer_ifsc_code}</div>}
                {selectedCustomer.customer_tds_amount && <div className="mb-2"><b>TDS Amount:</b> {selectedCustomer.customer_tds_amount}</div>}
                {selectedCustomer.customer_last_ay_income && <div className="mb-2"><b>Lasy Ay Income:</b> {selectedCustomer.customer_last_ay_incomecustomer_last_ay_income}</div>}
                <div className='mb-2'><b>Assessment Year:</b> {selectedCustomer.itr_asst_year}</div>
                {selectedCustomer.customer_attachment_1 && <div className="mb-2"><b>Attachment 1:</b> <button onClick={() => handlePreview(selectedCustomer.customer_attachment_1)} className="text-blue-600 underline">View</button></div>}
                <div className="mt-4 text-right">
                  <button
                    className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700"
                    onClick={() => setSelectedCustomer(null)}
                  >Close</button>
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
      {isUploadOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 min-w-[400px] relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 text-xl"
              onClick={() => {
                setIsUploadOpen(false);
                setUploadFile(null);
                setSelectedForUpload(null);
              }}
            >&times;</button>
            <h3 className="text-lg font-bold mb-4">Upload Assessment PDF</h3>
            <input
              type="file"
              accept=".pdf"
              onChange={(e) => setUploadFile(e.target.files[0])}
              className="mb-4"
            />
            <div className="flex justify-end gap-2">
              <button
                className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
                onClick={() => {
                  setIsUploadOpen(false);
                  setUploadFile(null);
                  setSelectedForUpload(null);
                }}
              >Cancel</button>
              <button
                className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
                onClick={handleUpload}
                disabled={!uploadFile}
              >Upload</button>
            </div>
          </div>
        </div>
      )}
      {/* View ITR Modal */}
      <DocumentPreviewModal
        isOpen={isViewOpen}
        onClose={() => setIsViewOpen(false)}
        previewFile={viewFile}
        previewType="pdf"
      />
    </div>
  );
}
