import React, { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import API from '../api/axios';

export default function Ca() {
  const { logout, user } = useContext(AuthContext);
  const [assignedItrs, setAssignedItrs] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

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

  return (
    <div className="block font-sans bg-purple-100 min-h-screen ml-64 mt-16">
      <div className="max-w-5xl mx-auto p-5">
        <div className="bg-white p-5 rounded-xl shadow-lg mb-7 flex justify-between items-center">
          <div className="text-2xl font-bold text-gray-800">CA Dashboard</div>
          <button
            onClick={() => { logout(); window.location.reload(); }}
            className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition"
          >Logout</button>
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
                <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Agent Name</th>
                <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody>
              {assignedItrs.map(item => (
                <tr key={item.customer_id}>
                  <td className="p-3 text-left border-b border-gray-200">{item.customer_name}</td>
                  <td className="p-3 text-left border-b border-gray-200">{item.pan_number}</td>
                  <td className="p-3 text-left border-b border-gray-200">{item.agent_name}</td>
                  <td className="p-3 text-left border-b border-gray-200">
                    <button
                      className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 text-xs"
                      onClick={() => setSelectedCustomer(item)}
                    >Details</button>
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
                <div className="mb-2"><b>Name:</b> {selectedCustomer.customer_name}</div>
                <div className="mb-2"><b>PAN:</b> {selectedCustomer.pan_number}</div>
                <div className="mb-2"><b>Mobile:</b> {selectedCustomer.customer_mobile}</div>
                <div className="mb-2"><b>Email:</b> {selectedCustomer.customer_email}</div>
                <div className="mb-2"><b>Date of Birth:</b> {selectedCustomer.dob}</div>
                <div className="mb-2"><b>Agent Name:</b> {selectedCustomer.agent_name}</div>
                <div className="mb-2"><b>Agent Mobile:</b> {selectedCustomer.agent_mobile}</div>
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
    </div>
  );
}
