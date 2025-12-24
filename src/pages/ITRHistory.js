import React, { useState, useEffect, useMemo } from 'react';
import { getITRs } from '../api/itr';
import { FaFileDownload, FaDownload, FaCheckSquare, FaSquare, FaRegCopy } from "react-icons/fa";
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { CiFilter } from "react-icons/ci";
import { getWalletBalance } from '../api/wallet';
import LowBalanceAlert from '../components/wallet/LowBalanceAlert';
import Swal from 'sweetalert2';

export default function ITRHistory() {
  const [itrs, setItrs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedITR, setSelectedITR] = useState(null);
  const [showModal, setShowModal] = useState(false);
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
    <div className="flex-1 ml-64 bg-purple-100 min-h-screen p-5">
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
            <div className="overflow-x-auto">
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
                      <td className="px-4  py-4 whitespace-nowrap">
                        {(() => {
                          const status = itr.status || 'Pending';
                          let bgColor = '#FFA500'; // Default Pending

                          if (status === 'Pending') bgColor = '#FFA500';
                          else if (status.includes('Progress')) bgColor = '#2196F3';
                          else if (status === 'Filled') bgColor = '#9C27B0';
                          else if (status === 'E-verification') bgColor = '#00BCD4';
                          else if (status === 'Completed') bgColor = '#4CAF50';
                          else if (status === 'Rejected') bgColor = '#F44336';

                          return (
                            <span
                              className="px-2 inline-block w-24 text-center text-xs leading-5 font-semibold rounded-full p-2 text-white"
                              style={{ backgroundColor: bgColor }}
                            >
                              {status}
                            </span>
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
                            }}
                            className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-1 rounded-md text-sm font-medium transition duration-150 ease-in-out"
                          >
                            View
                          </button>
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
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-2xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">ITR Details</h3>
                <h3 className={`text-lg font-medium ${selectedITR.status === 'Pending' ? 'text-red-400 bg-yellow-200 rounded-xl p-2' : selectedITR.status === 'Completed' ? 'text-green-600 bg-green-200 rounded-xl p-2' : 'text-gray-600'}`}>
                  {selectedITR.status}
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <strong>ID:</strong> {selectedITR.id}
                </div>
                <div>
                  <strong>Customer Name:</strong> {selectedITR.customer_name}
                </div>
                <div>
                  <strong>PAN Number:</strong> {selectedITR.customer_pan}
                </div>
                <div>
                  <strong>Assessment Year:</strong> {selectedITR.asst_year}
                </div>
                <div>
                  <strong>Mobile No.:</strong> {selectedITR.customer_mobile_no}
                </div>
                <div>
                  <strong>Created At:</strong> {new Date(selectedITR.created_at).toLocaleDateString()}
                </div>
                <div>
                  <strong>Updated At:</strong> {selectedITR.updated_at ? new Date(selectedITR.updated_at).toLocaleDateString() : 'N/A'}
                </div>
              </div>
              <div className="flex justify-end mt-4">
                <button
                  onClick={() => {
                    setShowModal(false);
                    setSelectedITR(null);
                  }}
                  className="bg-gray-500 hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium transition duration-150 ease-in-out"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal for viewing ITR details */}
      {showModal && selectedITR && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-2xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">ITR Details</h3>
                <h3 className={`text-lg font-medium ${selectedITR.status === 'Pending' ? 'text-red-400 bg-yellow-200 rounded-xl p-2' : selectedITR.status === 'Completed' ? 'text-green-600 bg-green-200 rounded-xl p-2' : 'text-gray-600'}`}>
                  {selectedITR.status}
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <strong>ID:</strong> {selectedITR.id}
                </div>
                <div>
                  <strong>Customer Name:</strong> {selectedITR.customer_name}
                </div>
                <div>
                  <strong>PAN Number:</strong> {selectedITR.customer_pan}
                </div>
                <div>
                  <strong>Assessment Year:</strong> {selectedITR.asst_year}
                </div>
                <div>
                  <strong>Mobile No.:</strong> {selectedITR.customer_mobile_no}
                </div>
                <div>
                  <strong>Created At:</strong> {new Date(selectedITR.created_at).toLocaleDateString()}
                </div>
                <div>
                  <strong>Updated At:</strong> {selectedITR.updated_at ? new Date(selectedITR.updated_at).toLocaleDateString() : 'N/A'}
                </div>
              </div>
              <div className="flex justify-end mt-4">
                <button
                  onClick={() => {
                    setShowModal(false);
                    setSelectedITR(null);
                  }}
                  className="bg-gray-500 hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium transition duration-150 ease-in-out"
                >
                  Close
                </button>
              </div>
            </div>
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
    </div>
  );
}
