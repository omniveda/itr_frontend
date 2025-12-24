import React, { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import API from '../api/axios';
import DocumentPreviewModal from '../components/modals/DocumentPreviewModal';
import { ImBin } from 'react-icons/im';
import { saveAs } from 'file-saver';
import { FaDownload } from 'react-icons/fa';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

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
  const [activeFilter, setActiveFilter] = useState('Filled'); // 'all', 'in-progress', 'filled', 'pending'
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [isRejectedOpen, setIsRejectedOpen] = useState(false);
  const [selectedForReject, setSelectedForReject] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  // const [userCa,setUserCa]=useState("");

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

  const handleDownloadHistory = () => {
    if (assignedItrs.length === 0) return;

    const doc = new jsPDF();

    // Add Header
    doc.setFontSize(18);
    doc.text(`Work History - ${user?.name || 'CA'}`, 14, 22);
    doc.setFontSize(11);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

    const tableColumn = ["PAN Number", "Assessment Year", "Status", "Date"];
    const tableRows = [];

    assignedItrs.forEach(item => {
      const rowData = [
        item.customer_pan_number,
        item.itr_asst_year,
        (item.itr_status === "E-verification") ? "Filled" : "Not Filled",
        new Date(item.itr_created_at).toLocaleDateString()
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

  return (
    <div className="block font-sans bg-purple-100 min-h-screen ml-64 mt-16">
      <div className="max-w-7xl mx-auto p-5">
        <div className="bg-white p-5 rounded-xl shadow-lg mb-7 flex justify-between items-center">
          <div className="text-2xl font-bold text-gray-800">CA Dashboard</div>
          <button
            onClick={() => setIsHistoryOpen(true)}
            className="bg-[#7A306D] text-white px-5 py-2 rounded-xl shadow-lg hover:bg-[#AF83A7] transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl font-semibold"
          >
            <i className="fas fa-history mr-2"></i> Work History
          </button>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <div className="text-xl text-gray-800 mb-5 flex items-center gap-2.5">
            <i className="fas fa-file-alt"></i>
            ITRs Assigned to You
            <div className={`px-2 ${activeFilter === 'Filled' ? 'bg-[#AF83A7]' : 'bg-[#7A306D] hover:bg-[#AF83A7]'} flex items-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl`} onClick={() => setActiveFilter('Filled')}>
              <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-users"></i></div>
              <div className="text-white text-sm">Pending</div>
              <div className="text-3xl font-bold text-white mb-1">{assignedItrs.filter(itr => itr.itr_status === 'Filled').length}</div>
            </div>
            <div className={`px-2 ${activeFilter === 'E-verification' ? 'bg-[#AF83A7]' : 'bg-[#7A306D] hover:bg-[#AF83A7]'} flex items-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl`} onClick={() => setActiveFilter('E-verification')}>
              <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-users"></i></div>
              <div className="text-white text-sm">Filled</div>
              <div className="text-3xl font-bold text-white mb-1">{assignedItrs.filter(itr => itr.itr_status === 'E-verification').length}</div>
            </div>
            <div className={`px-2 ${activeFilter === 'filled' ? 'bg-[#AF83A7]' : 'bg-[#7A306D] hover:bg-[#AF83A7]'} flex items-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl`} onClick={() => setActiveFilter('filled')}>
              <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-users"></i></div>
              <div className="text-white text-sm">Rejected</div>
              <div className="text-3xl font-bold text-white mb-1">{assignedItrs.filter(itr => itr.itr_status === 'Rejected').length}</div>
            </div>
          </div>
          <table className="w-full border-collapse mt-4">
            <thead>
              <tr>
                <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">PAN Number</th>
                <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Assessment Year</th>
                {/* <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Status</th> */}
                <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Details</th>
                {/* <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Status</th> */}
              </tr>
            </thead>
            <tbody>
              {assignedItrs.filter(item => {
                // if (activeFilter === 'all') return true;
                if (activeFilter === 'Filled') return item.itr_status === 'Filled';
                if (activeFilter === 'E-verification') return (item.itr_status === ('E-verification') || item.itr_status === ("Completed"));
                return true;
              }).map(item => (
                <tr key={item.customer_id}>
                  <td className="p-3 text-left border-b border-gray-200">{item.customer_pan_number}</td>
                  <td className="p-3 text-left border-b border-gray-200">{item.itr_asst_year}</td>
                  {/* <td className="p-3 text-left border-b border-gray-200">{item.itr_status}</td> */}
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
                      ) : ""

                    )}
                  </td>{(user.reject) && !(item.itr_status === "Completed" || item.itr_status === "E-verification") &&
                    ((item.itr_status !== "Rejected") ? "" : <td className="p-3 text-left border-b border-gray-200">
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
            <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-opacity duration-300">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col relative transform transition-all scale-100">

                {/* Header */}
                <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-6 flex justify-between items-center shrink-0">
                  <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                    <i className="fas fa-user-circle"></i> Customer Profile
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

                  {/* Personal Info Section */}
                  <div className="mb-8">
                    <h4 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2 flex items-center gap-2">
                      <i className="fas fa-id-card text-purple-600"></i> Personal Information
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
                        <div className="text-gray-800">{selectedCustomer.customer_dob || 'N/A'}</div>
                      </div>
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Father's Name</span>
                        <div className="text-gray-800">{selectedCustomer.customer_father_name || 'N/A'}</div>
                      </div>
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Aadhar Number</span>
                        <div className="font-mono text-gray-800 tracking-wide">{selectedCustomer.customer_adhar_number || 'N/A'}</div>
                      </div>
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
                            { label: 'Subadmin Document', file: selectedCustomer.Subadmin_doc1 },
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
                          {!selectedCustomer.customer_attachment_1 && !selectedCustomer.customer_attachment_2 && !selectedCustomer.customer_attachment_3 && !selectedCustomer.Subadmin_doc1 && (
                            <span className="text-gray-400 italic text-sm">No customer documents available</span>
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
        )
      }
      {/* View ITR Modal */}
      <DocumentPreviewModal
        isOpen={isViewOpen}
        onClose={() => setIsViewOpen(false)}
        previewFile={viewFile}
        previewType="pdf"
      />
      {/* CA Documents View Modal */}
      {
        isCaDocsViewOpen && selectedCaDocs && (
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
        )
      }
      {/* Reject Modal */}
      {
        isRejectOpen && selectedForReject && (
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
        )
      }
      {
        isRejectedOpen && selectedForReject && (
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
        )
      }

      {/* History Modal */}
      {
        isHistoryOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-8 min-w-[800px] max-w-[95vw] max-h-[90vh] overflow-hidden flex flex-col relative">
              <button
                className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 text-2xl transition-colors"
                onClick={() => setIsHistoryOpen(false)}
              >&times;</button>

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
                          <td className="p-4 text-gray-500 text-sm">{new Date(item.itr_created_at).toLocaleDateString()}</td>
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
