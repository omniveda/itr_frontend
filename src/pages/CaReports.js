import React, { useState, useEffect, useMemo, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import API from '../api/axios';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function CaReports() {
    const { user } = useContext(AuthContext);
    const [itrs, setItrs] = useState([]);
    const [rejectedItrs, setRejectedItrs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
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
        if (user?.id) {
            fetchData();
        }
    }, [user]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const caId = user.id;
            const [assignedResponse, rejectedResponse] = await Promise.all([
                API.get(`/ca/assigned-itrs/${caId}`),
                API.get('/ca/rejected-itrs', { params: { caId } })
            ]);

            setItrs(assignedResponse.data || []);
            setRejectedItrs(rejectedResponse.data?.data || []);
        } catch (error) {
            console.error('Error fetching CA reports:', error);
        } finally {
            setLoading(false);
        }
    };

    // Combine both assigned and rejected for a master list
    const allWork = useMemo(() => {
        if (!Array.isArray(itrs) && !Array.isArray(rejectedItrs)) return [];

        const assigned = (itrs || []).map(i => ({
            id: i.itr_id || i.id || Math.random(),
            name: i.customer_name || i.name || 'Anonymous',
            pan: i.customer_pan_number || i.pan_number || 'N/A',
            mobile: i.customer_mobile || i.mobile_no || 'N/A',
            status: i.itr_status || i.status || 'Pending',
            ay: i.itr_asst_year || i.asst_year || 'N/A',
            date: i.itr_created_at || i.date || i.created_at || new Date()
        }));

        const rejected = (rejectedItrs || []).map(i => ({
            id: i.itr_id || i.id || Math.random(),
            name: i.name || i.customer_name || 'Anonymous',
            pan: i.pan_number || i.customer_pan_number || 'N/A',
            mobile: (i.mobile_no && i.mobile_no !== 'N/A') ? i.mobile_no : (i.customer_mobile || 'N/A'),
            status: 'Rejected',
            ay: i.asst_year || 'N/A',
            date: i.created_at || i.date || new Date()
        }));

        // Combine and deduplicate
        const combinedMap = new Map();
        assigned.forEach(item => combinedMap.set(item.id, item));
        rejected.forEach(item => {
            // If already in combined (as assigned), keep the assigned version but maybe update status if it's more relevant
            if (!combinedMap.has(item.id)) {
                combinedMap.set(item.id, item);
            }
        });

        return Array.from(combinedMap.values()).sort((a, b) => {
            const dateA = new Date(a.date);
            const dateB = new Date(b.date);
            return (isNaN(dateB) ? 0 : dateB) - (isNaN(dateA) ? 0 : dateA);
        });
    }, [itrs, rejectedItrs]);

    const filteredWork = useMemo(() => {
        const list = allWork || [];
        if (!searchTerm) return list;

        const search = searchTerm.toLowerCase().trim();
        if (!search) return list;

        return list.filter(item => {
            const name = String(item.name || 'anonymous').toLowerCase();
            const pan = String(item.pan || 'n/a').toLowerCase();
            const mobile = String(item.mobile || 'n/a').toLowerCase();
            return name.includes(search) || pan.includes(search) || mobile.includes(search);
        });
    }, [allWork, searchTerm]);

    const stats = useMemo(() => {
        return {
            total: allWork.length,
            filled: itrs.filter(i => i.itr_status === 'E-verification' || i.itr_status === 'Completed').length,
            pending: itrs.filter(i => i.itr_status === 'Filled').length,
            rejected: rejectedItrs.length
        };
    }, [allWork, itrs, rejectedItrs]);

    const handleDownloadPDF = () => {
        const doc = new jsPDF();

        doc.setFontSize(20);
        doc.setTextColor(122, 48, 109); // #7A306D
        doc.text('CA Work Performance Report', 14, 22);

        doc.setFontSize(11);
        doc.setTextColor(100);
        doc.text(`CA: ${user?.name || 'User'}`, 14, 30);
        doc.text(`Generated on: ${new Date().toLocaleDateString('en-GB')}`, 14, 37);
        doc.text(`Total Records: ${filteredWork.length}`, 14, 44);

        const tableColumn = ["#", "Customer Name", "PAN", "Status", "AY", "Date"];
        const tableRows = filteredWork.map((item, index) => [
            index + 1,
            item.name || 'N/A',
            item.pan || 'N/A',
            item.status || 'Pending',
            item.ay || 'N/A',
            new Date(item.date).toLocaleDateString('en-GB')
        ]);

        autoTable(doc, {
            startY: 50,
            head: [tableColumn],
            body: tableRows,
            theme: 'grid',
            headStyles: { fillColor: [122, 48, 109], textColor: [255, 255, 255], fontStyle: 'bold' },
            alternateRowStyles: { fillColor: [250, 245, 252] },
            styles: { fontSize: 9, cellPadding: 3 },
        });

        doc.save(`CA_Report_${user?.name}_${new Date().toISOString().split('T')[0]}.pdf`);
    };

    const StatusBadge = ({ status }) => {
        const getStatusColor = () => {
            switch (status?.toLowerCase()) {
                case 'completed': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
                case 'e-verification': return 'bg-blue-100 text-blue-700 border-blue-200';
                case 'rejected': return 'bg-rose-100 text-rose-700 border-rose-200';
                case 'filled': return 'bg-amber-100 text-amber-700 border-amber-200';
                default: return 'bg-gray-100 text-gray-700 border-gray-200';
            }
        };

        return (
            <span className={`px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-full border ${getStatusColor()}`}>
                {status || 'Pending'}
            </span>
        );
    };

    return (
        <div className={`block font-sans bg-purple-50/30 min-h-screen ${isCollapsed ? 'md:ml-20' : 'md:ml-64'} pt-20 pb-10 px-8 transition-all-300`}>
            <div className="max-w-7xl mx-auto space-y-10">

                {/* Header Section */}
                <div className="flex flex-col md:flex-row justify-between items-end gap-6">
                    <div>
                        <h1 className="text-4xl font-black text-gray-900 tracking-tight mb-2">My Work Reports</h1>
                        <p className="text-gray-500 font-medium text-lg">Comprehensive track of all ITRs assessment and performance metrics.</p>
                    </div>
                    <button
                        onClick={handleDownloadPDF}
                        disabled={filteredWork.length === 0}
                        className="flex items-center gap-2 px-8 py-4 bg-[#7A306D] text-white rounded-2xl text-sm font-black shadow-lg shadow-purple-100 hover:bg-purple-800 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <i className="fas fa-file-pdf"></i>
                        Download Work Report (PDF)
                    </button>
                </div>

                {/* Analytics Summary */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <SummaryCard title="Total Assigned" value={stats.total} icon="fa-briefcase" color="bg-indigo-500" />
                    <SummaryCard title="Verified/Filled" value={stats.filled} icon="fa-check-circle" color="bg-emerald-500" />
                    <SummaryCard title="Pending Review" value={stats.pending} icon="fa-hourglass-half" color="bg-amber-500" />
                    <SummaryCard title="Rejected" value={stats.rejected} icon="fa-exclamation-triangle" color="bg-rose-500" />
                </div>

                {/* Main Tracking Ledger */}
                <div className="bg-white rounded-[2.5rem] shadow-sm border border-purple-100 overflow-hidden">
                    <div className="px-10 py-8 border-b border-purple-50 flex flex-col md:flex-row justify-between items-center gap-6 bg-purple-50/20">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-[#7A306D] shadow-sm border border-purple-100">
                                <i className="fas fa-clipboard-list"></i>
                            </div>
                            <h3 className="text-2xl font-black text-gray-800 tracking-tight">Work Tracking Ledger</h3>
                        </div>

                        <div className="relative w-full md:w-96">
                            <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-gray-400"></i>
                            <input
                                type="text"
                                placeholder="Search by name or PAN..."
                                className="w-full pl-12 pr-6 py-4 bg-white border border-purple-100 rounded-2xl text-sm font-bold text-gray-700 focus:outline-none focus:ring-4 focus:ring-purple-500/10 focus:border-[#7A306D] transition-all shadow-sm"
                                value={searchTerm}
                                onChange={(e) => {
                                    setSearchTerm(e.target.value);
                                    setCurrentPage(1);
                                }}
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-24 gap-4">
                                <div className="w-12 h-12 border-4 border-purple-100 border-t-purple-600 rounded-full animate-spin"></div>
                                <p className="text-gray-400 font-black uppercase tracking-widest text-xs">Fetching assessment data...</p>
                            </div>
                        ) : filteredWork.length === 0 ? (
                            <div className="text-center py-24">
                                <div className="w-20 h-20 bg-purple-50 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl text-purple-300">
                                    <i className="fas fa-search"></i>
                                </div>
                                <h3 className="text-xl font-black text-gray-400">No matching work records</h3>
                                <p className="text-gray-400 text-sm font-medium mt-1">Refine your search or check assigned tasks.</p>
                            </div>
                        ) : (
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-white">
                                        <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-purple-50">#</th>
                                        <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-purple-50">Customer</th>
                                        <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-purple-50">PAN Number</th>
                                        <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-purple-50">Status</th>
                                        <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-purple-50">Assessment</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-purple-50/50">
                                    {filteredWork
                                        .slice((currentPage - 1) * 10, currentPage * 10)
                                        .map((item, index) => (
                                            <tr key={item.id} className="hover:bg-purple-50/10 transition-colors group">
                                                <td className="px-10 py-6 whitespace-nowrap">
                                                    <span className="text-xs font-black text-gray-400">{((currentPage - 1) * 10 + index + 1).toString().padStart(2, '0')}</span>
                                                </td>
                                                <td className="px-10 py-6 whitespace-nowrap">
                                                    <div className="text-sm font-black text-gray-800">{item.name || 'Unknown'}</div>
                                                    {item.mobile !== 'N/A' && (
                                                        <div className="text-xs font-bold text-gray-400 flex items-center gap-1.5 mt-0.5">
                                                            <i className="fas fa-phone-alt scale-75"></i>
                                                            {item.mobile}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-10 py-6 whitespace-nowrap">
                                                    <span className="text-sm font-black text-gray-700 font-mono tracking-wider">{item.pan || 'N/A'}</span>
                                                </td>
                                                <td className="px-10 py-6 whitespace-nowrap">
                                                    <StatusBadge status={item.status} />
                                                </td>
                                                <td className="px-10 py-6 whitespace-nowrap">
                                                    <div className="text-sm font-black text-gray-800">{item.ay}</div>
                                                    <div className="text-[10px] font-bold text-gray-400 uppercase">
                                                        {new Date(item.date).toLocaleDateString('en-GB')}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                </tbody>
                            </table>
                        )}
                    </div>

                    {/* Pagination Controls */}
                    {filteredWork.length > 0 && (
                        <div className="px-10 py-10 flex flex-col md:flex-row items-center justify-between border-t border-purple-50 bg-purple-50/20 gap-6">
                            <div className="flex-1 flex justify-between w-full md:hidden">
                                <button
                                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                    disabled={currentPage === 1}
                                    className="relative inline-flex items-center px-6 py-3 border border-purple-100 text-xs font-black uppercase tracking-widest rounded-2xl text-[#7A306D] bg-white hover:bg-purple-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
                                >
                                    Prev
                                </button>
                                <button
                                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredWork.length / 10)))}
                                    disabled={currentPage === Math.ceil(filteredWork.length / 10) || filteredWork.length === 0}
                                    className="relative inline-flex items-center px-6 py-3 border border-purple-100 text-xs font-black uppercase tracking-widest rounded-2xl text-[#7A306D] bg-white hover:bg-purple-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
                                >
                                    Next
                                </button>
                            </div>
                            <div className="hidden md:flex-1 md:flex md:items-center md:justify-between w-full">
                                <div>
                                    <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">
                                        Showing <span className="text-purple-600">{(currentPage - 1) * 10 + 1}</span> - <span className="text-purple-600">{Math.min(currentPage * 10, filteredWork.length)}</span> of{' '}
                                        <span className="text-gray-900">{filteredWork.length}</span> results
                                    </p>
                                </div>
                                <nav className="relative z-0 inline-flex gap-2" aria-label="Pagination">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                        disabled={currentPage === 1}
                                        className="relative inline-flex items-center px-4 py-3 rounded-2xl border border-purple-100 bg-white text-gray-500 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-purple-100 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                                    >
                                        <i className="fas fa-chevron-left text-xs"></i>
                                    </button>

                                    {getPaginationRange(currentPage, Math.ceil(filteredWork.length / 10)).map((page, index) => (
                                        <button
                                            key={index}
                                            onClick={() => typeof page === 'number' && setCurrentPage(page)}
                                            className={`relative inline-flex items-center px-5 py-3 rounded-2xl text-xs font-black tracking-widest transition-all duration-300 min-w-[48px] justify-center ${currentPage === page
                                                ? 'z-10 bg-[#7A306D] text-white shadow-xl shadow-purple-100 scale-110'
                                                : page === '...'
                                                    ? 'text-gray-400 cursor-default'
                                                    : 'bg-white border border-purple-100 text-gray-500 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 shadow-sm active:scale-90'
                                                }`}
                                        >
                                            {page}
                                        </button>
                                    ))}

                                    <button
                                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredWork.length / 10)))}
                                        disabled={currentPage === Math.ceil(filteredWork.length / 10) || filteredWork.length === 0}
                                        className="relative inline-flex items-center px-4 py-3 rounded-2xl border border-purple-100 bg-white text-gray-500 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-purple-100 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                                    >
                                        <i className="fas fa-chevron-right text-xs"></i>
                                    </button>
                                </nav>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function SummaryCard({ title, value, icon, color }) {
    return (
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-purple-100 flex items-center gap-6 group hover:shadow-md transition-all cursor-default">
            <div className={`${color} w-16 h-16 rounded-[1.25rem] flex items-center justify-center text-white text-2xl shadow-lg ring-4 ring-purple-50/50 group-hover:scale-110 transition-transform`}>
                <i className={`fas ${icon}`}></i>
            </div>
            <div>
                <h4 className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] mb-1">{title}</h4>
                <div className="text-3xl font-black text-gray-800 tracking-tight">{value}</div>
            </div>
        </div>
    );
}
