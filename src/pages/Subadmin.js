import React, { useContext, useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { getSentCustomers, getAllCAs, assignCA, getAssignedCA, getAssignedITRs } from '../api/subadmin';

export default function Subadmin() {
  const { logout } = useContext(AuthContext);
  const location = useLocation();
  // Simulate subadmin_itr join with customer and agent info (dummy data)
  const [sentCustomers, setSentCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null); // for details modal
  const [caList, setCaList] = useState([]);
  const [assignedITRs, setAssignedITRs] = useState([]);

  // Determine current section based on pathname
  const currentSection = location.pathname.split('/').pop() || 'dashboard';

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [customers, cas] = await Promise.all([
          getSentCustomers(),
          getAllCAs()
        ]);
        setCaList(cas);
        // For each customer, check if CA is assigned
        const mapped = await Promise.all(customers.map(async row => {
          let assignedCA = null;
          try {
            assignedCA = await getAssignedCA(row.customer_id);
          } catch {}
          return {
            id: row.id,
            customer: {
              id: row.customer_id,
              name: row.customer_name,
              pan_number: row.pan_number,
              mobile: row.customer_mobile,
              email: row.customer_email,
              dob: row.dob,
            },
            agent: {
              id: row.agent_id,
              name: row.agent_name,
              mobile: row.agent_mobile,
            },
            sent_at: row.sent_at,
            ca: assignedCA, // null or CA object
          };
        }));
        setSentCustomers(mapped);
      } catch (error) {
        console.error('Error fetching sent customers or CAs:', error);
      }
    };
    const fetchAssignedITRs = async () => {
      try {
        const data = await getAssignedITRs();
        setAssignedITRs(data);
      } catch (error) {
        console.error('Error fetching assigned ITRs:', error);
      }
    };
    fetchData();
    fetchAssignedITRs();
  }, []);

  const renderContent = () => {
    switch (currentSection) {
      case 'dashboard':
        return (
          <>
            <div className="bg-white p-5 rounded-xl shadow-lg mb-7 flex justify-between items-center md:flex-col md:gap-4">
              <div className="text-2xl font-bold text-gray-800">Sub Admin Dashboard</div>
              <div className="text-gray-600 text-base">Manage assigned applications and queries | Role: Application Processor</div>
              <button
                onClick={() => {
                  logout();
                  window.location.reload();
                }}
                className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition"
              >
                Logout
              </button>
            </div>

            <div className="grid grid-cols-[2fr_1fr] gap-7 md:grid-cols-1">
              <div className="bg-white p-6 rounded-xl shadow-lg">
                <div className="text-xl text-gray-800 mb-5 flex items-center gap-2.5">
                  <i className="fas fa-users"></i>
                  Customers Sent by Agents
                </div>
                <table className="w-full border-collapse mt-4">
                  <thead>
                    <tr>
                      <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Customer Name</th>
                      <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">PAN Number</th>
                      <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Agent Name</th>
                      <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Sent Date</th>
                      <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Details</th>
                      <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Assign CA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sentCustomers.map((item) => (
                      <tr key={item.id}>
                        <td className="p-3 text-left border-b border-gray-200">{item.customer.name}</td>
                        <td className="p-3 text-left border-b border-gray-200">{item.customer.pan_number}</td>
                        <td className="p-3 text-left border-b border-gray-200">{item.agent.name}</td>
                        <td className="p-3 text-left border-b border-gray-200">{new Date(item.sent_at).toLocaleDateString()}</td>
                        <td className="p-3 text-left border-b border-gray-200">
                          <button
                            className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 text-xs"
                            onClick={() => setSelectedCustomer(item)}
                          >
                            Details
                          </button>
                        </td>
                        <td className="p-3 text-left border-b border-gray-200">
                          {item.ca ? (
                            <span className="font-semibold text-purple-700">{item.ca.name} ({item.ca.mobile_no})</span>
                          ) : (
                            <select
                              className="border border-gray-300 rounded px-2 py-1 text-sm"
                              defaultValue=""
                              onChange={async e => {
                                const ca_id = e.target.value;
                                if (!ca_id) return;
                                // Assign CA via API
                                try {
                                  await assignCA({
                                    customer_id: item.customer.id,
                                    subadmin_id: 1, // Replace with real subadmin id if available
                                    agent_id: item.agent.id,
                                    ca_id
                                  });
                                  // Refetch assigned CA
                                  const assignedCA = await getAssignedCA(item.customer.id);
                                  setSentCustomers(prev => prev.map(row => row.id === item.id ? { ...row, ca: assignedCA } : row));
                                } catch (err) {
                                  alert('Failed to assign CA: ' + err);
                                }
                              }}
                            >
                              <option value="">Select CA</option>
                              {caList.map(ca => (
                                <option key={ca.id} value={ca.id}>{ca.name} ({ca.mobile_no})</option>
                              ))}
                            </select>
                          )}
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
                      >
                        &times;
                      </button>
                      <h3 className="text-lg font-bold mb-3">Customer Details</h3>
                      <div className="mb-2"><b>Name:</b> {selectedCustomer.customer.name}</div>
                      <div className="mb-2"><b>PAN:</b> {selectedCustomer.customer.pan_number}</div>
                      <div className="mb-2"><b>Mobile:</b> {selectedCustomer.customer.mobile}</div>
                      <div className="mb-2"><b>Email:</b> {selectedCustomer.customer.email}</div>
                      <div className="mb-2"><b>Date of Birth:</b> {selectedCustomer.customer.dob}</div>
                      {/* Show all available customer fields */}
                      {Object.entries(selectedCustomer.customer).map(([key, value]) => (
                        ['name','pan_number','mobile','email','dob'].includes(key) ? null : (
                          <div className="mb-2" key={key}><b>{key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}:</b> {value}</div>
                        )
                      ))}
                      <div className="mb-2"><b>Agent Name:</b> {selectedCustomer.agent.name}</div>
                      <div className="mb-2"><b>Agent Mobile:</b> {selectedCustomer.agent.mobile}</div>
                      {/* Show all available agent fields */}
                      {Object.entries(selectedCustomer.agent).map(([key, value]) => (
                        ['name','mobile'].includes(key) ? null : (
                          <div className="mb-2" key={key}><b>{key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}:</b> {value}</div>
                        )
                      ))}
                      <div className="mt-4 text-right">
                        <button
                          className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700"
                          onClick={() => setSelectedCustomer(null)}
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-white p-6 rounded-xl shadow-lg">
                <div className="text-xl text-gray-800 mb-5 flex items-center gap-2.5">
                  <i className="fas fa-tasks"></i>
                  My Assigned Applications to CAs
                </div>
                <div className="flex gap-2.5 mb-5">
                  <input type="text" className="flex-1 p-3 border border-gray-300 rounded-lg text-sm" placeholder="Search by PAN, Mobile..." />
                  <select className="flex-1 p-3 border border-gray-300 rounded-lg text-sm max-w-[150px]">
                    <option>All Status</option>
                    <option>Collecting Data</option>
                    <option>Assigned to CA</option>
                    <option>CA Filing</option>
                  </select>
                  <button className="bg-gradient-to-br from-[#667eea] to-[#764ba2] text-white border-0 px-5 rounded-lg cursor-pointer"><i className="fas fa-search"></i></button>
                </div>
                <table className="w-full border-collapse mt-4">
                  <thead>
                    <tr>
                      <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Application ID</th>
                      <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Customer</th>
                      <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Agent</th>
                      <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">CA</th>
                      <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Status</th>
                      <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Due Date</th>
                      <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignedITRs.map((itr) => (
                      <tr key={itr.id}>
                        <td className="p-3 text-left border-b border-gray-200">{itr.itr_id}</td>
                        <td className="p-3 text-left border-b border-gray-200">{itr.customer_name}<br /><small>{itr.customer_pan}</small></td>
                        <td className="p-3 text-left border-b border-gray-200">{itr.agent_name}</td>
                        <td className="p-3 text-left border-b border-gray-200">{itr.ca_name || '-'}</td>
                        <td className="p-3 text-left border-b border-gray-200">
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {itr.status || 'Pending'}
                          </span>
                        </td>
                        <td className="p-3 text-left border-b border-gray-200">{itr.due_date ? new Date(itr.due_date).toLocaleDateString() : '-'}</td>
                        <td className="p-3 text-left border-b border-gray-200">
                          <button className="bg-gradient-to-br from-[#667eea] to-[#764ba2] text-white px-2.5 py-1.5 border-0 rounded-lg cursor-pointer text-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg flex items-center gap-2.5">
                            {itr.status === 'CA Filing' ? 'Review' : itr.status === 'Assigned to CA' ? 'Assign' : 'Process'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        );
      case 'customers':
        return (
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="text-xl text-gray-800 mb-5 flex items-center gap-2.5">
              <i className="fas fa-users"></i>
              Customer Management
            </div>
            <p>Customer management content goes here.</p>
          </div>
        );
      case 'agents':
        return (
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="text-xl text-gray-800 mb-5 flex items-center gap-2.5">
              <i className="fas fa-user-tie"></i>
              Agent Management
            </div>
            <p>Agent management content goes here.</p>
          </div>
        );
      case 'settings':
        return (
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="text-xl text-gray-800 mb-5 flex items-center gap-2.5">
              <i className="fas fa-cog"></i>
              Settings
            </div>
            <p>Settings content goes here.</p>
          </div>
        );
      case 'reports':
        return (
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="text-xl text-gray-800 mb-5 flex items-center gap-2.5">
              <i className="fas fa-chart-bar"></i>
              Reports
            </div>
            <p>Reports content goes here.</p>
          </div>
        );
      default:
        return (
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="text-xl text-gray-800 mb-5">Unknown Section</div>
            <p>The requested section is not available.</p>
          </div>
        );
    }
  };

  return (
    <div id="subadmin-dashboard" className="block font-sans bg-purple-100 min-h-screen ml-64 mt-16">
      <div className="max-w-7xl mx-auto p-5">
        {renderContent()}
      </div>
    </div>
  );
}
