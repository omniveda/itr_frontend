import React, { useState, useEffect } from 'react';
import { getITRs } from '../api/itr';
import { FaFileDownload } from "react-icons/fa";
import { CiFilter } from "react-icons/ci"

export default function ITRHistory() {
  const [itrs, setItrs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedITR, setSelectedITR] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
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

  // Filter ITRs based on search term (PAN number) and filters
  const filteredItrs = itrs.filter(itr => {
    const matchesSearch = !searchTerm || (itr.customer_pan && itr.customer_pan.toLowerCase().includes(searchTerm.toLowerCase()));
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
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">ITR History</h1>

          {/* Search Box */}
          <div className="mb-6 flex justify-between">
            <div>
            <label htmlFor="pan-search" className="block text-sm font-medium text-gray-700 mb-2">
              Search by PAN Number
            </label>
            <input
              type="text"
              id="pan-search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Enter PAN number..."
              className="w-full max-w-md px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
            /></div>
            <div className=''>
          <label className='block text-sm font-medium text-gray-700 mb-2'>Filter</label>
          <CiFilter onClick={() => setShowFilterModal(true)} className='w-[40px] h-[40px] p-2 bg-gray-200 rounded-xl cursor-pointer hover:bg-gray-400 hover:text-white'/>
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
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer Name</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PAN Number</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assessment Year</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mobile No.</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created At</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Updated At</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredItrs.map((itr) => (
                    <tr key={itr.id} className="hover:bg-gray-50">
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {itr.id}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {itr.customer_name}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                        {itr.customer_pan}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                        {itr.asst_year}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                        {itr.customer_mobile_no}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                          {itr.status}
                        </span>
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
                          <button
                            className={`text-lg font-medium ${itr.ca_upload === null ? 'text-red-400 bg-yellow-200 rounded-xl p-2' : itr.ca_upload ? 'text-green-600 bg-green-200 rounded-xl p-2' : 'text-gray-600'}`}
                          >
                            <FaFileDownload />
                          </button>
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

      {/* Filter Modal */}
      {showFilterModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className='flex justify-between'>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Filter ITRs</h3>
              <h3 className='text-lg font-bold text-gray-900 cursor-pointer' onClick={()=>{setShowFilterModal(false)}}>✕</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Customer Name</label>
                  <input
                    type="text"
                    value={filters.customerName}
                    onChange={(e) => setFilters({ ...filters, customerName: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                    placeholder="Enter customer name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">PAN Number</label>
                  <input
                    type="text"
                    value={filters.panNumber}
                    onChange={(e) => setFilters({ ...filters, panNumber: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                    placeholder="Enter PAN number"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Assessment Year</label>
                  <input
                    type="text"
                    value={filters.assessmentYear}
                    onChange={(e) => setFilters({ ...filters, assessmentYear: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                    placeholder="Enter assessment year"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Mobile No.</label>
                  <input
                    type="text"
                    value={filters.mobileNo}
                    onChange={(e) => setFilters({ ...filters, mobileNo: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                    placeholder="Enter mobile number"
                  />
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
