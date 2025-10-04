import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

export default function Subadmin() {
  const { logout } = useContext(AuthContext);

  return (
    <div id="subadmin-dashboard" className="block font-sans bg-gradient-to-br from-[#667eea] to-[#764ba2] min-h-screen">
      <div className="max-w-7xl mx-auto p-5">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-7">
          <div className="bg-white p-6 rounded-xl shadow-lg transition-all duration-300 cursor-pointer hover:-translate-y-1 hover:shadow-2xl">
            <div className="text-4xl mb-4 bg-gradient-to-br from-[#667eea] to-[#764ba2] bg-clip-text text-transparent"><i className="fas fa-inbox"></i></div>
            <div className="text-3xl font-bold text-gray-800 mb-1">23</div>
            <div className="text-gray-600 text-sm">Assigned Applications</div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-lg transition-all duration-300 cursor-pointer hover:-translate-y-1 hover:shadow-2xl">
            <div className="text-4xl mb-4 bg-gradient-to-br from-[#667eea] to-[#764ba2] bg-clip-text text-transparent"><i className="fas fa-clock"></i></div>
            <div className="text-3xl font-bold text-gray-800 mb-1">8</div>
            <div className="text-gray-600 text-sm">Pending Review</div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-lg transition-all duration-300 cursor-pointer hover:-translate-y-1 hover:shadow-2xl">
            <div className="text-4xl mb-4 bg-gradient-to-br from-[#667eea] to-[#764ba2] bg-clip-text text-transparent"><i className="fas fa-question-circle"></i></div>
            <div className="text-3xl font-bold text-gray-800 mb-1">12</div>
            <div className="text-gray-600 text-sm">Pending Queries</div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-lg transition-all duration-300 cursor-pointer hover:-translate-y-1 hover:shadow-2xl">
            <div className="text-4xl mb-4 bg-gradient-to-br from-[#667eea] to-[#764ba2] bg-clip-text text-transparent"><i className="fas fa-check-circle"></i></div>
            <div className="text-3xl font-bold text-gray-800 mb-1">45</div>
            <div className="text-gray-600 text-sm">Completed Today</div>
          </div>
        </div>

        <div className="flex gap-5 mb-5 overflow-x-auto">
          <button className="bg-gradient-to-br from-[#667eea] to-[#764ba2] text-white border-0 px-5 py-2.5 rounded-full cursor-pointer whitespace-nowrap transition-all duration-300">Dashboard</button>
          <button className="bg-white border-2 border-gray-200 px-5 py-2.5 rounded-full cursor-pointer whitespace-nowrap transition-all duration-300 text-gray-600 hover:bg-gradient-to-br hover:from-[#667eea] hover:to-[#764ba2] hover:text-white hover:border-transparent">ITR Applications</button>
          <button className="bg-white border-2 border-gray-200 px-5 py-2.5 rounded-full cursor-pointer whitespace-nowrap transition-all duration-300 text-gray-600 hover:bg-gradient-to-br hover:from-[#667eea] hover:to-[#764ba2] hover:text-white hover:border-transparent">Agents</button>
          <button className="bg-white border-2 border-gray-200 px-5 py-2.5 rounded-full cursor-pointer whitespace-nowrap transition-all duration-300 text-gray-600 hover:bg-gradient-to-br hover:from-[#667eea] hover:to-[#764ba2] hover:text-white hover:border-transparent">Customers</button>
          <button className="bg-white border-2 border-gray-200 px-5 py-2.5 rounded-full cursor-pointer whitespace-nowrap transition-all duration-300 text-gray-600 hover:bg-gradient-to-br hover:from-[#667eea] hover:to-[#764ba2] hover:text-white hover:border-transparent">Reports</button>
        </div>

        <div className="grid grid-cols-[2fr_1fr] gap-7 md:grid-cols-1">
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="text-xl text-gray-800 mb-5 flex items-center gap-2.5">
              <i className="fas fa-tasks"></i>
              My Assigned Applications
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
                  <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Status</th>
                  <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Due Date</th>
                  <th className="p-3 text-left bg-gray-50 text-gray-800 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-3 text-left border-b border-gray-200">ITR001234</td>
                  <td className="p-3 text-left border-b border-gray-200">Rajesh Kumar<br /><small>ABCDE1234F</small></td>
                  <td className="p-3 text-left border-b border-gray-200">John Doe</td>
                  <td className="p-3 text-left border-b border-gray-200"><span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">Collecting Data</span></td>
                  <td className="p-3 text-left border-b border-gray-200">22/08/2025</td>
                  <td className="p-3 text-left border-b border-gray-200"><button className="bg-gradient-to-br from-[#667eea] to-[#764ba2] text-white px-2.5 py-1.5 border-0 rounded-lg cursor-pointer text-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg flex items-center gap-2.5">Process</button></td>
                </tr>
                <tr>
                  <td className="p-3 text-left border-b border-gray-200">ITR001235</td>
                  <td className="p-3 text-left border-b border-gray-200">Priya Singh<br /><small>FGHIJ5678K</small></td>
                  <td className="p-3 text-left border-b border-gray-200">Jane Smith</td>
                  <td className="p-3 text-left border-b border-gray-200"><span className="px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">Assigned to CA</span></td>
                  <td className="p-3 text-left border-b border-gray-200">20/08/2025</td>
                  <td className="p-3 text-left border-b border-gray-200"><button className="bg-gradient-to-br from-[#667eea] to-[#764ba2] text-white px-2.5 py-1.5 border-0 rounded-lg cursor-pointer text-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg flex items-center gap-2.5">Assign</button></td>
                </tr>
                <tr>
                  <td className="p-3 text-left border-b border-gray-200">ITR001236</td>
                  <td className="p-3 text-left border-b border-gray-200">Amit Sharma<br /><small>LMNOP9012Q</small></td>
                  <td className="p-3 text-left border-b border-gray-200">Bob Wilson</td>
                  <td className="p-3 text-left border-b border-gray-200"><span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">CA Filing</span></td>
                  <td className="p-3 text-left border-b border-gray-200">25/08/2025</td>
                  <td className="p-3 text-left border-b border-gray-200"><button className="bg-gradient-to-br from-[#667eea] to-[#764ba2] text-white px-2.5 py-1.5 border-0 rounded-lg cursor-pointer text-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg flex items-center gap-2.5">Review</button></td>
                </tr>
              </tbody>
            </table>
          </div>

          <div>
            <div className="bg-white p-5 rounded-xl shadow-lg mb-5">
              <div className="text-lg text-gray-800 mb-4 flex items-center gap-2.5">
                <i className="fas fa-bell"></i>
                Priority Tasks
              </div>
              <div className="py-2.5 border-b border-gray-200">
                <div className="font-medium text-gray-800 mb-1">Review ITR001234 - Data Collection Complete</div>
                <div className="text-gray-600 text-xs">Due in 2 days</div>
              </div>
              <div className="py-2.5 border-b border-gray-200">
                <div className="font-medium text-gray-800 mb-1">Query Response Required - ABCDE1234F</div>
                <div className="text-gray-600 text-xs">Due today</div>
              </div>
              <div className="py-2.5">
                <div className="font-medium text-gray-800 mb-1">CA Assignment Pending - ITR001235</div>
                <div className="text-gray-600 text-xs">Overdue by 1 day</div>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl shadow-lg mb-5">
              <div className="text-lg text-gray-800 mb-4 flex items-center gap-2.5">
                <i className="fas fa-chart-line"></i>
                My Performance
              </div>
              <div className="py-2.5 border-b border-gray-200">
                <div className="font-medium text-gray-800 mb-1">Applications Processed Today</div>
                <div className="text-gray-600 text-xs">45 applications</div>
              </div>
              <div className="py-2.5 border-b border-gray-200">
                <div className="font-medium text-gray-800 mb-1">Average Processing Time</div>
                <div className="text-gray-600 text-xs">2.5 hours</div>
              </div>
              <div className="py-2.5">
                <div className="font-medium text-gray-800 mb-1">Query Response Rate</div>
                <div className="text-gray-600 text-xs">98% within SLA</div>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl shadow-lg">
              <div className="text-lg text-gray-800 mb-4 flex items-center gap-2.5">
                <i className="fas fa-tools"></i>
                Quick Actions
              </div>
              <div className="space-y-4">
                <button className="bg-gradient-to-br from-[#667eea] to-[#764ba2] text-white px-4 py-4 border-0 rounded-lg cursor-pointer text-base transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg flex items-center gap-2.5 w-full">
                  <i className="fas fa-plus"></i>
                  Add Query
                </button>
                <button className="bg-gradient-to-br from-[#667eea] to-[#764ba2] text-white px-4 py-4 border-0 rounded-lg cursor-pointer text-base transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg flex items-center gap-2.5 w-full">
                  <i className="fas fa-edit"></i>
                  Update Status
                </button>
                <button className="bg-gradient-to-br from-[#667eea] to-[#764ba2] text-white px-4 py-4 border-0 rounded-lg cursor-pointer text-base transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg flex items-center gap-2.5 w-full">
                  <i className="fas fa-download"></i>
                  Export Report
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

