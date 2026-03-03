import React, { useState, useEffect, useMemo, useContext } from 'react';
import { getCustomersITR } from '../api/subadmin';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AuthContext } from '../context/AuthContext';

export default function SubadminReports() {
  const [itrs, setItrs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [localSearchTerm, setLocalSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const { isCollapsed } = useContext(AuthContext);

  const getPaginationRange = (current, total) => {
    const delta = 2;
    const range = [];
    const rangeWithDots = [];
    let l;

    range.push(1);
    for (let i = current - delta; i <= current + delta; i++) {
      if (i < total && i > 1) {
        range.push(i);
      }
    }
    if (total > 1) range.push(total);

    for (let i of range) {
      if (l) {
        if (i - l === 2) {
          rangeWithDots.push(l + 1);
        } else if (i - l !== 1) {
          rangeWithDots.push('...');
        }
      }
      rangeWithDots.push(i);
      l = i;
    }
    return rangeWithDots;
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await getCustomersITR();
      setItrs(response.data || []);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredItrs = useMemo(() => {
    return itrs.filter(itr =>
      itr.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      itr.pan_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      itr.mobile_no?.includes(searchTerm)
    );
  }, [itrs, searchTerm]);

  const stats = useMemo(() => {
    return {
      total: itrs.length,
      completed: itrs.filter(i => i.status === 'completed').length,
      pending: itrs.filter(i => i.status !== 'completed' && i.status !== 'rejected').length,
      rejected: itrs.filter(i => i.status === 'rejected').length
    };
  }, [itrs]);

  const handleDownloadPDF = () => {
    const doc = new jsPDF();

    // Add title
    doc.setFontSize(20);
    doc.setTextColor(40);
    doc.text('Work Performance Report', 14, 22);

    // Add subtitle and date
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleDateString('en-GB')}`, 14, 30);
    doc.text(`Total Records: ${filteredItrs.length}`, 14, 37);

    // Prepare table data
    const tableColumn = ["#", "Name", "PAN Number", "Mobile", "Status", "AY", "Date"];
    const tableRows = filteredItrs.map((itr, index) => [
      index + 1,
      itr.name,
      itr.pan_number || 'N/A',
      itr.mobile_no,
      itr.status || 'Pending',
      itr.asst_year,
      new Date(itr.created_at).toLocaleDateString('en-GB')
    ]);

    // Generate table
    autoTable(doc, {
      startY: 45,
      head: [tableColumn],
      body: tableRows,
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [249, 250, 251] },
      styles: { fontSize: 9, cellPadding: 3 },
      margin: { top: 45 }
    });

    doc.save(`subadmin_report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const StatusBadge = ({ status }) => {
    const getStatusColor = () => {
      switch (status?.toLowerCase()) {
        case 'completed': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
        case 'rejected': return 'bg-rose-100 text-rose-700 border-rose-200';
        case 'pending': return 'bg-amber-100 text-amber-700 border-amber-200';
        case 'in progress': return 'bg-blue-100 text-blue-700 border-blue-200';
        default: return 'bg-gray-100 text-gray-700 border-gray-200';
      }
    };

    return (
      <span className={`px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-full border ${getStatusColor()}`}>
        {status || 'Unknown'}
      </span>
    );
  };

  return (
    <div className={`block font-sans bg-gray-50/50 min-h-screen ${isCollapsed ? 'md:ml-20' : 'md:ml-64'} pt-20 pb-10 px-8 transition-all-300`}>
      <div className="max-w-7xl mx-auto space-y-10">

        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-end gap-6">
          <div>
            <h1 className="text-4xl font-black text-gray-900 tracking-tight mb-2">Work Performance Report</h1>
            <p className="text-gray-500 font-medium text-lg">Tracks all ITRs assigned and processed by this subadmin account.</p>
          </div>
          <button
            onClick={handleDownloadPDF}
            disabled={filteredItrs.length === 0}
            className="flex items-center gap-2 px-8 py-4 bg-indigo-600 text-white rounded-2xl text-sm font-black shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <i className="fas fa-file-pdf"></i>
            Download PDF Report
          </button>
        </div>

        {/* Analytics Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <SummaryCard title="Total Assigned" value={stats.total} icon="fa-tasks" color="bg-indigo-500" />
          <SummaryCard title="Completed" value={stats.completed} icon="fa-check-double" color="bg-emerald-500" />
          <SummaryCard title="In Progress" value={stats.pending} icon="fa-clock" color="bg-amber-500" />
          <SummaryCard title="Rejected" value={stats.rejected} icon="fa-times-circle" color="bg-rose-500" />
        </div>

        {/* Main Content Area */}
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-10 py-8 border-b border-gray-50 flex flex-col md:flex-row justify-between items-center gap-6 bg-gray-50/30">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm border border-gray-100">
                <i className="fas fa-list-ul"></i>
              </div>
              <h3 className="text-2xl font-black text-gray-800 tracking-tight">ITR Tracking Ledger</h3>
            </div>

            <div className="relative w-full md:w-96 flex gap-2">
              <div className="relative flex-1 group">
                <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-600 transition-colors"></i>
                <input
                  type="text"
                  placeholder="Search by name, PAN or mobile..."
                  className="w-full pl-12 pr-10 py-4 bg-white border border-gray-200 rounded-2xl text-sm font-bold text-gray-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all shadow-sm"
                  value={localSearchTerm}
                  onChange={(e) => setLocalSearchTerm(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setSearchTerm(localSearchTerm);
                      setCurrentPage(1);
                    }
                  }}
                />
                {localSearchTerm && (
                  <button
                    onClick={() => {
                      setLocalSearchTerm('');
                      setSearchTerm('');
                      setCurrentPage(1);
                    }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <i className="fas fa-times-circle"></i>
                  </button>
                )}
              </div>
              <button
                onClick={() => {
                  setSearchTerm(localSearchTerm);
                  setCurrentPage(1);
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-4 rounded-2xl text-xs font-black shadow-lg shadow-indigo-100 transition-all active:scale-95"
              >
                SEARCH
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-24 gap-4">
                <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
                <p className="text-gray-400 font-black uppercase tracking-widest text-xs">Loading analytics data...</p>
              </div>
            ) : filteredItrs.length === 0 ? (
              <div className="text-center py-24">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl text-gray-300">
                  <i className="fas fa-folder-open"></i>
                </div>
                <h3 className="text-xl font-black text-gray-400">No report data found</h3>
                <p className="text-gray-400 text-sm font-medium mt-1">Try adjusting your search filters or check back later.</p>
              </div>
            ) : (
              <>
                <table className="w-full">
                  <thead>
                    <tr className="bg-white">
                      <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">#</th>
                      <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Customer Details</th>
                      <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Identity</th>
                      <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Status</th>
                      <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Period</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50/50">
                    {filteredItrs
                      .slice((currentPage - 1) * 10, currentPage * 10)
                      .map((itr, index) => (
                        <tr key={itr.itr_id} className="hover:bg-indigo-50/20 transition-colors group">
                          <td className="px-10 py-6 whitespace-nowrap">
                            <span className="text-xs font-black text-gray-400">{((currentPage - 1) * 10 + index + 1).toString().padStart(2, '0')}</span>
                          </td>
                          <td className="px-10 py-6 whitespace-nowrap">
                            <div className="text-sm font-black text-gray-800">{itr.name}</div>
                            <div className="text-xs font-bold text-gray-400 flex items-center gap-1.5 mt-0.5">
                              <i className="fas fa-phone-alt scale-75"></i>
                              {itr.mobile_no}
                            </div>
                          </td>
                          <td className="px-10 py-6 whitespace-nowrap">
                            <div className="flex flex-col">
                              <span className="text-[10px] font-black text-gray-300 uppercase tracking-tighter mb-0.5">PAN Number</span>
                              <span className="text-sm font-black text-gray-700 font-mono tracking-wider">{itr.pan_number || 'N/A'}</span>
                            </div>
                          </td>
                          <td className="px-10 py-6 whitespace-nowrap">
                            <StatusBadge status={itr.status} />
                          </td>
                          <td className="px-10 py-6 whitespace-nowrap">
                            <div className="text-sm font-black text-gray-800">{itr.asst_year}</div>
                            <div className="text-[10px] font-bold text-gray-400 uppercase">{new Date(itr.created_at).toLocaleDateString('en-GB')}</div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>

                {/* Pagination Controls */}
                <div className="px-10 py-10 flex items-center justify-between border-t border-gray-50 bg-gray-50/20">
                  <div className="flex-1 flex justify-between sm:hidden">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-6 py-3 border border-gray-200 text-xs font-black uppercase tracking-widest rounded-2xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
                    >
                      Prev
                    </button>
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredItrs.length / 10)))}
                      disabled={currentPage === Math.ceil(filteredItrs.length / 10) || filteredItrs.length === 0}
                      className="ml-3 relative inline-flex items-center px-6 py-3 border border-gray-200 text-xs font-black uppercase tracking-widest rounded-2xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
                    >
                      Next
                    </button>
                  </div>
                  <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs text-gray-400 font-black uppercase tracking-widest">
                        Showing <span className="text-indigo-600">{(currentPage - 1) * 10 + 1}</span> - <span className="text-indigo-600">{Math.min(currentPage * 10, filteredItrs.length)}</span> of{' '}
                        <span className="text-gray-900">{filteredItrs.length}</span> results
                      </p>
                    </div>
                    <nav className="relative z-0 inline-flex gap-2" aria-label="Pagination">
                      <button
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-4 py-3 rounded-2xl border border-gray-100 bg-white text-gray-500 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-gray-100 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                      >
                        <i className="fas fa-chevron-left text-xs"></i>
                      </button>

                      {getPaginationRange(currentPage, Math.ceil(filteredItrs.length / 10)).map((page, index) => (
                        <button
                          key={index}
                          onClick={() => typeof page === 'number' && setCurrentPage(page)}
                          className={`relative inline-flex items-center px-5 py-3 rounded-2xl text-xs font-black tracking-widest transition-all duration-300 min-w-[48px] justify-center ${currentPage === page
                            ? 'z-10 bg-indigo-600 text-white shadow-xl shadow-indigo-100 scale-110'
                            : page === '...'
                              ? 'text-gray-400 cursor-default'
                              : 'bg-white border border-gray-100 text-gray-500 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 shadow-sm active:scale-90'
                            }`}
                        >
                          {page}
                        </button>
                      ))}

                      <button
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredItrs.length / 10)))}
                        disabled={currentPage === Math.ceil(filteredItrs.length / 10) || filteredItrs.length === 0}
                        className="relative inline-flex items-center px-4 py-3 rounded-2xl border border-gray-100 bg-white text-gray-500 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-gray-100 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                      >
                        <i className="fas fa-chevron-right text-xs"></i>
                      </button>
                    </nav>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ title, value, icon, color }) {
  return (
    <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-6 group hover:shadow-md transition-all cursor-default">
      <div className={`${color} w-16 h-16 rounded-[1.25rem] flex items-center justify-center text-white text-2xl shadow-lg ring-4 ring-gray-50 group-hover:scale-110 transition-transform`}>
        <i className={`fas ${icon}`}></i>
      </div>
      <div>
        <h4 className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] mb-1">{title}</h4>
        <div className="text-3xl font-black text-gray-800 tracking-tight">{value}</div>
      </div>
    </div>
  );
}
