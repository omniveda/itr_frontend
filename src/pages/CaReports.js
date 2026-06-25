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
    const [localSearchTerm, setLocalSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const { isCollapsed } = useContext(AuthContext);
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [ayFilter, setAyFilter] = useState('');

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

    const resetFilters = () => {
        setFromDate('');
        setToDate('');
        setStatusFilter('');
        setAyFilter('');
        setSearchTerm('');
        setLocalSearchTerm('');
        setCurrentPage(1);
    };

    const uniqueAYs = useMemo(() => {
        const ays = allWork.map(item => item.ay).filter(Boolean);
        return Array.from(new Set(ays)).sort();
    }, [allWork]);

    const filteredWork = useMemo(() => {
        let list = allWork || [];

        // Apply Status Filter
        if (statusFilter) {
            list = list.filter(item => item.status?.toLowerCase() === statusFilter.toLowerCase());
        }

        // Apply Assessment Year Filter
        if (ayFilter) {
            list = list.filter(item => item.ay?.toString() === ayFilter.toString());
        }

        // Apply Date Filter
        if (fromDate) {
            list = list.filter(item => new Date(item.date) >= new Date(fromDate));
        }
        if (toDate) {
            // End of day logic for toDate
            const endOfDay = new Date(toDate);
            endOfDay.setHours(23, 59, 59, 999);
            list = list.filter(item => new Date(item.date) <= endOfDay);
        }

        // Apply Search Filter
        if (searchTerm) {
            const search = searchTerm.toLowerCase().trim();
            list = list.filter(item => {
                const name = String(item.name || 'anonymous').toLowerCase();
                const pan = String(item.pan || 'n/a').toLowerCase();
                const mobile = String(item.mobile || 'n/a').toLowerCase();
                return name.includes(search) || pan.includes(search) || mobile.includes(search);
            });
        }

        return list;
    }, [allWork, searchTerm, fromDate, toDate, statusFilter, ayFilter]);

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
        <div className={`block font-sans bg-purple-100 min-h-screen ${isCollapsed ? 'md:ml-20' : 'md:ml-64'} pt-20 pb-10 px-8 transition-all-300`}>
            <div className="max-w-7xl mx-auto space-y-10">

                {/* Header Section */}
                <div className="flex flex-col md:flex-row justify-between items-end gap-4">
                    <div>
                        <h1 className="text-2xl font-black text-gray-900 tracking-tight mb-1">My Work Reports</h1>
                        <p className="text-gray-500 font-medium text-sm">Comprehensive track of all ITRs assessment and performance metrics.</p>
                    </div>
                    <button
                        onClick={handleDownloadPDF}
                        disabled={filteredWork.length === 0}
                        className="flex items-center gap-2 px-6 py-3 bg-[#7A306D] text-white rounded-xl text-xs font-bold shadow-md shadow-purple-100 hover:bg-purple-800 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <i className="fas fa-file-pdf text-xs"></i>
                        Download Report (PDF)
                    </button>
                </div>

                {/* Analytics Summary */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <SummaryCard title="Total Assigned" value={stats.total} icon="fa-briefcase" color="bg-indigo-500" />
                    <SummaryCard title="Verified/Filled" value={stats.filled} icon="fa-check-circle" color="bg-emerald-500" />
                    <SummaryCard title="Pending Review" value={stats.pending} icon="fa-hourglass-half" color="bg-amber-500" />
                    <SummaryCard title="Rejected" value={stats.rejected} icon="fa-exclamation-triangle" color="bg-rose-500" />
                </div>

                {/* Main Tracking Ledger */}
                <div className="bg-white rounded-[1.5rem] shadow-sm border border-purple-100 overflow-hidden">
                    <div className="px-8 py-5 border-b border-purple-50 flex flex-col xl:flex-row justify-between items-center gap-4 bg-purple-50/20">
                        <div className="flex flex-col md:flex-row items-center gap-4 w-full xl:w-auto">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-[#7A306D] shadow-sm border border-purple-100 shrink-0">
                                    <i className="fas fa-clipboard-list text-sm"></i>
                                </div>
                                <h3 className="text-lg font-bold text-gray-800 tracking-tight whitespace-nowrap">Report Ledger</h3>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                                <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">From</span>
                                    <input
                                        type="date"
                                        className="px-3 py-2 bg-white border border-purple-100 rounded-lg text-[13px] font-bold text-gray-700 focus:outline-none focus:ring-4 focus:ring-purple-500/10 focus:border-[#7A306D] transition-all"
                                        value={fromDate}
                                        onChange={(e) => { setFromDate(e.target.value); setCurrentPage(1); }}
                                    />
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-black text-gray-400 uppercase tracking-widest">To</span>
                                    <input
                                        type="date"
                                        className="px-3 py-2 bg-white border border-purple-100 rounded-lg text-[13px] font-bold text-gray-700 focus:outline-none focus:ring-4 focus:ring-purple-500/10 focus:border-[#7A306D] transition-all"
                                        value={toDate}
                                        min={fromDate}
                                        onChange={(e) => { setToDate(e.target.value); setCurrentPage(1); }}
                                    />
                                </div>

                                <select
                                    className="px-3.5 py-2 bg-white border border-purple-100 rounded-lg text-[13px] font-bold text-gray-700 focus:outline-none focus:ring-4 focus:ring-purple-500/10 focus:border-[#7A306D] transition-all cursor-pointer"
                                    value={statusFilter}
                                    onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                                >
                                    <option value="">All Status</option>
                                    <option value="Filled">Filled</option>
                                    <option value="E-verification">E-verification</option>
                                    <option value="Completed">Completed</option>
                                    <option value="Rejected">Rejected</option>
                                </select>

                                <select
                                    className="px-3.5 py-2 bg-white border border-purple-100 rounded-lg text-[13px] font-bold text-gray-700 focus:outline-none focus:ring-4 focus:ring-purple-500/10 focus:border-[#7A306D] transition-all cursor-pointer"
                                    value={ayFilter}
                                    onChange={(e) => { setAyFilter(e.target.value); setCurrentPage(1); }}
                                >
                                    <option value="">All AY</option>
                                    {uniqueAYs.map(ay => (
                                        <option key={ay} value={ay}>{ay}</option>
                                    ))}
                                </select>

                                {(fromDate || toDate || statusFilter || ayFilter || searchTerm) && (
                                    <button
                                        onClick={resetFilters}
                                        className="px-2 py-1.5 text-rose-500 hover:text-rose-600 font-bold text-[11px] uppercase tracking-widest flex items-center gap-1 transition-colors"
                                    >
                                        <i className="fas fa-undo-alt text-[10px]"></i>
                                        Reset
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="relative w-full md:w-64 flex gap-2">
                            <div className="relative flex-1 group">
                                <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-xs group-focus-within:text-[#7A306D] transition-colors"></i>
                                <input
                                    type="text"
                                    placeholder="Search..."
                                    className="w-full pl-10 pr-10 py-2 bg-white border border-purple-100 rounded-xl text-[13px] font-bold text-gray-700 focus:outline-none focus:ring-4 focus:ring-purple-500/10 focus:border-[#7A306D] transition-all shadow-sm"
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
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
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
                                className="bg-[#7A306D] hover:bg-purple-800 text-white px-5 py-2 rounded-xl text-[12px] font-bold shadow-md transition-all active:scale-95"
                            >
                                SEARCH
                            </button>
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
                                        <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-purple-50">#</th>
                                        <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-purple-50">Customer</th>
                                        <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-purple-50">PAN Number</th>
                                        <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-purple-50">Status</th>
                                        <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-purple-50">Assessment</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-purple-50/50">
                                    {filteredWork
                                        .slice((currentPage - 1) * 10, currentPage * 10)
                                        .map((item, index) => (
                                            <tr key={item.id} className="hover:bg-purple-50/10 transition-colors group">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className="text-[11px] font-black text-gray-400">{((currentPage - 1) * 10 + index + 1).toString().padStart(2, '0')}</span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="text-xs font-bold text-gray-800">{item.name || 'Unknown'}</div>
                                                    {item.mobile !== 'N/A' && (
                                                        <div className="text-[10px] font-bold text-gray-400 flex items-center gap-1.5 mt-0.5 opacity-70">
                                                            <i className="fas fa-phone-alt scale-75"></i>
                                                            {item.mobile}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className="text-xs font-bold text-gray-700 font-mono tracking-wider">{item.pan || 'N/A'}</span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <StatusBadge status={item.status} />
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="text-xs font-bold text-gray-800">{item.ay}</div>
                                                    <div className="text-[9px] font-bold text-gray-400 uppercase">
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
                        <div className="px-8 py-6 flex flex-col md:flex-row items-center justify-between border-t border-purple-50 bg-purple-50/20 gap-4">
                            <div className="flex-1 flex justify-between w-full md:hidden">
                                <button
                                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                    disabled={currentPage === 1}
                                    className="relative inline-flex items-center px-4 py-2 border border-purple-100 text-[10px] font-black uppercase tracking-widest rounded-xl text-[#7A306D] bg-white hover:bg-purple-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
                                >
                                    Prev
                                </button>
                                <button
                                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredWork.length / 10)))}
                                    disabled={currentPage === Math.ceil(filteredWork.length / 10) || filteredWork.length === 0}
                                    className="relative inline-flex items-center px-4 py-2 border border-purple-100 text-[10px] font-black uppercase tracking-widest rounded-xl text-[#7A306D] bg-white hover:bg-purple-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
                                >
                                    Next
                                </button>
                            </div>
                            <div className="hidden md:flex-1 md:flex md:items-center md:justify-between w-full">
                                <div>
                                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                                        Showing <span className="text-purple-600">{(currentPage - 1) * 10 + 1}</span> - <span className="text-purple-600">{Math.min(currentPage * 10, filteredWork.length)}</span> of{' '}
                                        <span className="text-gray-900">{filteredWork.length}</span> results
                                    </p>
                                </div>
                                <nav className="relative z-0 inline-flex gap-1.5" aria-label="Pagination">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                        disabled={currentPage === 1}
                                        className="relative inline-flex items-center px-3 py-2 rounded-xl border border-purple-100 bg-white text-gray-500 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 disabled:opacity-30 transition-all active:scale-90 shadow-sm"
                                    >
                                        <i className="fas fa-chevron-left text-[10px]"></i>
                                    </button>

                                    {getPaginationRange(currentPage, Math.ceil(filteredWork.length / 10)).map((page, index) => (
                                        <button
                                            key={index}
                                            onClick={() => typeof page === 'number' && setCurrentPage(page)}
                                            className={`relative inline-flex items-center px-4 py-2 rounded-xl text-[10px] font-black tracking-widest transition-all duration-300 min-w-[36px] justify-center ${currentPage === page
                                                ? 'z-10 bg-[#7A306D] text-white shadow-lg shadow-purple-100 scale-105'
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
                                        className="relative inline-flex items-center px-3 py-2 rounded-xl border border-purple-100 bg-white text-gray-500 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 disabled:opacity-30 transition-all active:scale-90 shadow-sm"
                                    >
                                        <i className="fas fa-chevron-right text-[10px]"></i>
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
        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-purple-100 flex items-center gap-5 group hover:shadow-md transition-all cursor-default text-center md:text-left">
            <div className={`${color} w-12 h-12 rounded-2xl flex items-center justify-center text-white text-xl shadow-lg ring-4 ring-purple-50/50 group-hover:scale-110 transition-transform mx-auto md:mx-0`}>
                <i className={`fas ${icon}`}></i>
            </div>
            <div>
                <h4 className="text-gray-400 text-[9px] font-black uppercase tracking-[0.2em] mb-0.5">{title}</h4>
                <div className="text-2xl font-black text-gray-800 tracking-tight">{value}</div>
            </div>
        </div>
    );
}
