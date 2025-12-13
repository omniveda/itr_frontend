import React, { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import API from '../api/axios';
import DocumentPreviewModal from '../components/modals/DocumentPreviewModal';
import { ImBin } from 'react-icons/im';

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
  const [uploadFiles, setUploadFiles] = useState([null, null, null]);
  const [uploadFileNames, setUploadFileNames] = useState(['', '', '']);
  const [uploadFileUrls, setUploadFileUrls] = useState(['', '', '']);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [viewFile, setViewFile] = useState('');
  const [isCaDocsViewOpen, setIsCaDocsViewOpen] = useState(false);
  const [selectedCaDocs, setSelectedCaDocs] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all', 'in-progress', 'filled', 'pending'
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [isRejectedOpen, setIsRejectedOpen] = useState(false);
  const [selectedForReject, setSelectedForReject] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isConfirmed, setIsConfirmed] = useState(false);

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
    const filesToUpload = uploadFiles.filter(file => file !== null);
    if (filesToUpload.length === 0) return;

    // Show confirmation dialog
    const confirmed = window.confirm('Are you sure you want to upload these documents? This action cannot be undone.');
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
    } catch (error) {
      console.error('Upload failed:', error);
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

  return (
    <div className="block font-sans bg-purple-100 min-h-screen ml-64 mt-16">
      <div className="max-w-7xl mx-auto p-5">
        <div className="bg-white p-5 rounded-xl shadow-lg mb-7 flex justify-between items-center">
          <div className="text-2xl font-bold text-gray-800">CA Dashboard</div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <div className="text-xl text-gray-800 mb-5 flex items-center gap-2.5">
            <i className="fas fa-file-alt"></i>
            ITRs Assigned to You
          <div className={`px-2 ${activeFilter === 'all' ? 'bg-[#AF83A7]' : 'bg-[#7A306D] hover:bg-[#AF83A7]'} flex items-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl`} onClick={() => setActiveFilter('all')}>
                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-users"></i></div>
                    <div className="text-white text-sm">Total Customers</div>
                    <div className="text-3xl font-bold text-white mb-1">{assignedItrs.length}</div>
                </div>
                <div className={`px-2 ${activeFilter === 'in-progress' ? 'bg-[#AF83A7]' : 'bg-[#7A306D] hover:bg-[#AF83A7]'} flex items-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl`} onClick={() => setActiveFilter('in-progress')}>
                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-users"></i></div>
                    <div className="text-white text-sm">In Progress</div>
                    <div className="text-3xl font-bold text-white mb-1">{assignedItrs.filter(itr => itr.itr_status === 'In Progress').length}</div>
                </div>
                <div className={`px-2 ${activeFilter === 'filled' ? 'bg-[#AF83A7]' : 'bg-[#7A306D] hover:bg-[#AF83A7]'} flex items-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl`} onClick={() => setActiveFilter('filled')}>
                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-users"></i></div>
                    <div className="text-white text-sm">Filled</div>
                    <div className="text-3xl font-bold text-white mb-1">{assignedItrs.filter(itr => itr.itr_status === 'E-verification').length + assignedItrs.filter(itr=>itr.itr_status === "Completed").length}</div>
                </div>
                <div className={`px-2 ${activeFilter === 'pending' ? 'bg-[#AF83A7]' : 'bg-[#7A306D] hover:bg-[#AF83A7]'} flex items-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl`} onClick={() => setActiveFilter('pending')}>
                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-users"></i></div>
                    <div className="text-white text-sm">Pending</div>
                    <div className="text-3xl font-bold text-white mb-1">{assignedItrs.filter(itr => itr.itr_status === 'Pending').length}</div>
                </div>
          </div>
          <table className="w-full border-collapse mt-4">
            <thead>
              <tr>
                <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">PAN Number</th>
                <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Assessment Year</th>
                <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Status</th>
                <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Details</th>
                <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Filled</th>
                {/* <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Status</th> */}
              </tr>
            </thead>
            <tbody>
              {assignedItrs.filter(item => {
                if (activeFilter === 'all') return true;
                if (activeFilter === 'in-progress') return item.itr_status === 'In Progress';
                if (activeFilter === 'filled') return (item.itr_status === ('E-verification')|| item.itr_status === ("Completed"));
                return true;
              }).map(item => (
                <tr key={item.customer_id}>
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
                   {item.itr_status !== 'Rejected' && (
(item.itr_ca_doc1 || item.itr_ca_doc2 || item.itr_ca_doc3) ? (
<button
className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 text-xs"
onClick={() => {
setSelectedCaDocs(item);
setIsCaDocsViewOpen(true);
}}
>
View Documents
</button>
) : (
<button
className="bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600 text-xs"
onClick={() => {
setSelectedForUpload(item);
setIsUploadOpen(true);
}}
>
Filled
</button>
)
)}
                  </td>{!(item.itr_status==="Completed" || item.itr_status==="E-verfication")&&
                  ((item.itr_status!=="Rejected")?<td className="p-3 text-left border-b border-gray-200">
                    <button
                      className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 text-xs"
                      onClick={() => {
                        setSelectedForReject(item);
                        setIsRejectOpen(true);
                      }}
                    >Reject</button>
                  </td>:<td className="p-3 text-left border-b border-gray-200">
                    <button
                      className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 text-xs"
                      onClick={() => {
                        setSelectedForReject(item);
                        setIsRejectedOpen(true);
                      }}
                    >Rejected</button>
                  </td>)}
                  <td className="p-3 text-left border-b border-gray-200">
                    {/* <button
                      className={`px-3 py-1 rounded text-xs ${(item.itr_ca_doc1 || item.itr_ca_doc2 || item.itr_ca_doc3) && (item.itr_ca_doc1?.startsWith('http') || item.itr_ca_doc2?.startsWith('http') || item.itr_ca_doc3?.startsWith('http')) ? 'bg-blue-500 text-white hover:bg-blue-600' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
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
              <div className="bg-white rounded-lg grid grid-cols-2 shadow-lg p-6 min-w-[320px] max-w-[90vw] relative">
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
                {selectedCustomer.customer_attachment_2 && <div className="mb-2"><b>Attachment 2:</b> <button onClick={() => handlePreview(selectedCustomer.customer_attachment_2)} className="text-blue-600 underline">View</button></div>}
                {selectedCustomer.customer_attachment_3 && <div className="mb-2"><b>Attachment 3:</b> 
                <button onClick={() => handlePreview(selectedCustomer.customer_attachment_3)} className="text-blue-600 underline">View</button></div>}
                {selectedCustomer.Subadmin_doc1 && <div className="mb-2"><b>Document:</b> <button onClick={() => handlePreview(selectedCustomer.Subadmin_doc1)} className="text-blue-600 underline">View</button></div>}
                <div className="mb-2"><b>CA Documents:</b></div>
                {selectedCustomer.itr_ca_doc1 && (
                  <div className="mt-1 flex items-center space-x-2">
                    <iframe
                      src={selectedCustomer.itr_ca_doc1}
                      className="w-[240px] h-[235px] shadow-md border border-gray-300 rounded"
                      title="PDF Preview"
                    ></iframe>
                    <p className='text-white rounded-md text-xs hover:bg-blue-800 px-3 py-1 bg-blue-500'>Acknowledgement</p>
                  </div>
                )}
                {selectedCustomer.itr_ca_doc2 && (
                  <div className="mt-1 flex items-center space-x-2">
                    <iframe
                      src={selectedCustomer.itr_ca_doc2}
                      className="w-[240px] h-[235px] shadow-md border border-gray-300 rounded"
                      title="PDF Preview"
                    ></iframe>
                    <p className='text-white rounded-md text-xs hover:bg-blue-800 px-3 py-1 bg-blue-500'>Balance Sheet</p>
                  </div>
                )}
                {selectedCustomer.itr_ca_doc3 && (
                  <div className="mt-1 flex items-center space-x-2">
                    <iframe
                      src={selectedCustomer.itr_ca_doc3}
                      className="w-[240px] h-[235px] shadow-md border border-gray-300 rounded"
                      title="PDF Preview"
                    ></iframe>
                    <p className='text-white rounded-md text-xs hover:bg-blue-800 px-3 py-1 bg-blue-500'>Computation</p>
                  </div>
                )}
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
                setUploadFiles([null, null, null]);
                setSelectedForUpload(null);
              }}
            >&times;</button>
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
      )}
      {/* View ITR Modal */}
      <DocumentPreviewModal
        isOpen={isViewOpen}
        onClose={() => setIsViewOpen(false)}
        previewFile={viewFile}
        previewType="pdf"
      />
      {/* CA Documents View Modal */}
      {isCaDocsViewOpen && selectedCaDocs && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 min-w-[600px] max-w-[90vw] relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 text-xl"
              onClick={() => {
                setIsCaDocsViewOpen(false);
                setSelectedCaDocs(null);
              }}
            >&times;</button>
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
      )}
      {/* Reject Modal */}
      {isRejectOpen && selectedForReject && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 min-w-[400px] relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 text-xl"
              onClick={() => {
                setIsRejectOpen(false);
                setSelectedForReject(null);
                setRejectReason('');
                setIsConfirmed(false);
              }}
            >&times;</button>
            <h3 className="text-lg font-bold mb-4">Reject Application</h3>
            <div className="mb-4">
              <p className="text-sm text-gray-600"><b>Customer PAN:</b> {selectedForReject.customer_pan_number}</p>
              <p className="text-sm text-gray-600"><b>Assessment Year:</b> {selectedForReject.itr_asst_year}</p>
            </div>
            <div className="mb-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={isConfirmed}
                  onChange={(e) => setIsConfirmed(e.target.checked)}
                  className="mr-2"
                />
                Are you sure you want to reject this application?
              </label>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Reason for Rejection</label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded"
                rows="4"
                placeholder="Enter the reason for rejection..."
              ></textarea>
            </div>
            <div className="flex justify-end gap-2">
              <button
                className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
                onClick={() => {
                  setIsRejectOpen(false);
                  setSelectedForReject(null);
                  setRejectReason('');
                  setIsConfirmed(false);
                }}
              >Cancel</button>
              <button
                className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
                onClick={async () => {
                  if (!isConfirmed) {
                    alert('Please confirm that you want to reject this application.');
                    return;
                  }
                  if (!rejectReason.trim()) {
                    alert('Please provide a reason for rejection.');
                    return;
                  }
                  try {
                    await API.post('/ca/reject-itr', {
                      itr_id: selectedForReject.itr_id,
                      reason: rejectReason.trim()
                    });
                    // Update local state
                    setAssignedItrs(prev => prev.map(itr =>
                      itr.itr_id === selectedForReject.itr_id ? { ...itr, itr_status: 'Rejected' } : itr
                    ));
                    setIsRejectOpen(false);
                    setSelectedForReject(null);
                    setRejectReason('');
                    setIsConfirmed(false);
                    alert('Application rejected successfully.');
                  } catch (error) {
                    console.error('Rejection failed:', error);
                    alert('Failed to reject the application. Please try again.');
                  }
                }}
                disabled={!isConfirmed || !rejectReason.trim()}
              >Reject</button>
            </div>
          </div>
        </div>
      )}
      {isRejectedOpen && selectedForReject && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 min-w-[400px] relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 text-xl"
              onClick={() => {
                setIsRejectedOpen(false);
                setSelectedForReject(null);
                // setRejectReason('');
                // setIsConfirmed(false);
              }}
            >&times;</button>
            <h3 className="text-lg font-bold mb-4">Rejected Application</h3>
            <div className="mb-4">
              <p className="text-sm text-gray-600"><b>Customer PAN:</b> {selectedForReject.customer_pan_number}</p>
              <p className="text-sm text-gray-600"><b>Assessment Year:</b> {selectedForReject.itr_asst_year}</p>
            </div>
            {/* <div className="mb-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={isConfirmed}
                  onChange={(e) => setIsConfirmed(e.target.checked)}
                  className="mr-2"
                />
                Are you sure you want to reject this application?
              </label>
            </div> */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Reason for Rejection</label>
              {/* <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded"
                rows="4"
                placeholder="Enter the reason for rejection..."
              ></textarea> */}
              <p>{selectedForReject.Comment}</p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
                onClick={() => {
                  setIsRejectedOpen(false);
                  setSelectedForReject(null);
                  // setRejectReason('');
                  // setIsConfirmed(false);
                }}
              >Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
