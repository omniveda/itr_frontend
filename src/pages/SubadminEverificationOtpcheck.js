import React, { useState, useEffect, useContext } from 'react';
import { getEverificationITRs, updateSubadminOtpCheck, getSubadminPermissions, getAllCAs, assignCAtoITR, getITRHistory } from '../api/subadmin';
import { FaCheckCircle, FaUpload, FaSearch, FaHistory, FaUserCircle, FaEye } from 'react-icons/fa';
import { MdOutlineVerified } from "react-icons/md";
import axios from '../api/axios'; // Import axios for document management if not in subadmin api
import { AuthContext } from '../context/AuthContext';

const DocumentDisplay = ({ label, fieldName, url, itrId, onUpdate }) => {
    const getFullUrl = (u) => {
        if (!u) return '';
        if (u.startsWith('http') || u.startsWith('blob:')) return u;
        const baseUrl = '/api/uploads';
        return `${baseUrl}${u.startsWith('/') ? '' : '/'}${u}`;
    };

    const fullUrl = getFullUrl(url);
    const lowerUrl = (url || '').toLowerCase();
    const isPDF = lowerUrl.endsWith('.pdf');
    const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(lowerUrl);

    const handleDelete = async () => {
        if (window.confirm(`Are you sure you want to delete ${label}?`)) {
            try {
                // Pointing to a new subadmin-specific endpoint we'll create
                await axios.delete(`/subadmin-everification/itr/${itrId}/document/${fieldName}`);
                onUpdate();
                alert(`${label} deleted successfully`);
            } catch (error) {
                console.error('Error deleting document:', error);
                alert(`Failed to delete ${label}`);
            }
        }
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            try {
                const formData = new FormData();
                formData.append('document', file);
                await axios.put(`/subadmin-everification/itr/${itrId}/document/${fieldName}`, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
                onUpdate();
                alert(`${label} uploaded successfully`);
            } catch (error) {
                console.error('Error uploading document:', error);
                alert(`Failed to upload ${label}`);
            }
        }
    };

    return (
        <div className="border border-gray-300 rounded-lg p-3 bg-purple-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-semibold text-gray-800">{label}</label>
                <div className="flex space-x-2">
                    {url && (
                        <>
                            <a href={fullUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-800 text-xs font-medium underline">
                                View
                            </a>
                            {/* <button onClick={handleDelete} className="text-red-500 hover:text-red-700 text-xs font-medium">Delete</button> */}
                        </>
                    )}
                </div>
            </div>

            {url ? (
                <div className="relative w-full h-40 border border-gray-200 rounded overflow-hidden bg-gray-50 flex items-center justify-center">
                    {isPDF ? (
                        <iframe src={fullUrl} className="w-full h-full border-none" title={`${label} Preview`} />
                    ) : isImage ? (
                        <img src={fullUrl} alt={label} className="max-w-full max-h-full object-contain" />
                    ) : (
                        <div className="flex flex-col items-center text-gray-400 text-xs text-center p-2">
                            <span className="mb-1 text-2xl">📄</span>
                            <span>No Preview Available</span>
                        </div>
                    )}
                </div>
            ) : (
                <div className="w-full h-40 border-2 border-dashed border-gray-200 rounded flex flex-col items-center justify-center bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer relative">
                    <input type="file" onChange={handleFileChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                    <span className="text-gray-400 text-xs text-center px-4">Click to upload {label}</span>
                </div>
            )}
        </div>
    );
};

export default function SubadminEverificationOtpcheck() {
    const [itrs, setItrs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [showITRModal, setShowITRModal] = useState(false);
    const [selectedITR, setSelectedITR] = useState(null);
    const [isActionModalOpen, setIsActionModalOpen] = useState(false);
    const [uploadFile, setUploadFile] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [caList, setCaList] = useState([]);
    const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
    const [selectedItrHistory, setSelectedItrHistory] = useState(null);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState('all');
    const [sortConfig, setSortConfig] = useState({ key: 'updated_at', direction: 'descending' });
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [searchInputValue, setSearchInputValue] = useState('');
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

    const fetchData = async () => {
        try {
            setLoading(true);
            const [itrsData, casData] = await Promise.all([
                getEverificationITRs(),
                getAllCAs()
            ]);
            setItrs(itrsData);
            setCaList(casData);

            // If modal is open, update the selected ITR data
            if (selectedITR) {
                const updated = itrsData.find(i => i.id === selectedITR.id);
                if (updated) setSelectedITR(updated);
            }
        } catch (err) {
            console.error('Error fetching data:', err);
        } finally {
            setLoading(false);
        }
    };

    const refreshSelectedITR = () => {
        fetchData();
    };

    useEffect(() => {
        fetchData();
    }, []);

    const filteredItrs = itrs.filter(itr => {
        const matchesSearch = (itr.customer_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            (itr.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            (itr.pan_number || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            (itr.agent_name || '').toLowerCase().includes(searchQuery.toLowerCase());

        const matchesStatus = statusFilter === 'all' || itr.status === statusFilter;

        const itrDate = new Date(itr.created_at);
        const matchesStartDate = !startDate || itrDate >= new Date(startDate);
        const matchesEndDate = !endDate || itrDate <= new Date(endDate);

        return matchesSearch && matchesStatus && matchesStartDate && matchesEndDate;
    });

    const requestSort = (key) => {
        let direction = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const getSortIcon = (key) => {
        if (sortConfig.key !== key) return <i className="fas fa-sort text-gray-300 ml-1"></i>;
        return sortConfig.direction === 'ascending'
            ? <i className="fas fa-sort-up text-purple-600 ml-1"></i>
            : <i className="fas fa-sort-down text-purple-600 ml-1"></i>;
    };

    const sortedItrs = [...filteredItrs].sort((a, b) => {
        if (!sortConfig.key) return 0;
        let aValue = a[sortConfig.key] || '';
        let bValue = b[sortConfig.key] || '';

        if (typeof aValue === 'string') aValue = aValue.toLowerCase();
        if (typeof bValue === 'string') bValue = bValue.toLowerCase();

        if (aValue < bValue) {
            return sortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (aValue > bValue) {
            return sortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
    });

    const stats = {
        total: itrs.length,
        everify: itrs.filter(i => i.status === 'E-verification').length,
        filled: itrs.filter(i => i.status === 'Filled').length,
        completed: itrs.filter(i => i.status === 'Completed').length
    };

    const handleOtpSuccess = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const formData = new FormData();
            if (uploadFile) {
                formData.append('document', uploadFile);
            }
            await updateSubadminOtpCheck(selectedITR.id, formData);
            alert('OTP Check marked as successful and status updated to Completed!');
            setIsActionModalOpen(false);
            setShowITRModal(false);
            setUploadFile(null);
            fetchData();
        } catch (err) {
            alert(err || 'Failed to update status');
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdateAssignCA = async (itrId, caId) => {
        try {
            await assignCAtoITR(itrId, caId);
            alert('CA assigned successfully!');
            fetchData();
        } catch (err) {
            alert(err || 'Failed to assign CA');
        }
    };

    const handleViewHistory = async (itrId) => {
        try {
            setLoadingHistory(true);
            setIsHistoryModalOpen(true);
            const data = await getITRHistory(itrId);
            setSelectedItrHistory(data);
        } catch (error) {
            console.error('Error fetching ITR history:', error);
            alert('Failed to fetch history');
        } finally {
            setLoadingHistory(false);
        }
    };

    if (loading && itrs.length === 0) return <div className="block font-sans bg-purple-100 min-h-screen ml-64 mt-16 p-10 text-center">Loading...</div>;


    return (
        <div className={`block font-sans bg-purple-100 pt-10 min-h-[calc(100vh-4rem)] ${isCollapsed ? 'md:ml-20' : 'md:ml-64'} mt-16 p-4`}>
            <div className="max-w-7xl mx-auto">
                {/* Header & Stats */}
                <div className="flex flex-wrap items-center gap-3 mb-8">
                    {[
                        { label: 'All Records', value: 'all', count: stats.total, color: 'purple' },
                        { label: 'E-verification', value: 'E-verification', count: stats.everify, color: 'cyan' },
                        { label: 'Filled', value: 'Filled', count: stats.filled, color: 'blue' },
                        { label: 'Completed', value: 'Completed', count: stats.completed, color: 'green' }
                    ].map((tag) => (
                        <button
                            key={tag.value}
                            onClick={() => {
                                setStatusFilter(tag.value);
                                setCurrentPage(1);
                            }}
                            className={`flex items-center gap-2 px-6 py-2.5 rounded-2xl border transition-all active:scale-95 shadow-sm font-bold text-sm ${statusFilter === tag.value
                                ? `bg-${tag.color}-600 text-white border-${tag.color}-600`
                                : `bg-white text-gray-600 border-gray-100 hover:border-${tag.color}-300 hover:text-${tag.color}-600`
                                }`}
                        >
                            <span>{tag.label}</span>
                            <span className={`px-2 py-0.5 rounded-lg text-[10px] ${statusFilter === tag.value ? 'bg-white/20' : 'bg-gray-100 text-gray-400'
                                }`}>
                                {tag.count}
                            </span>
                        </button>
                    ))}
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-8">
                    <div className="p-6 border-b border-gray-100">
                        <div className="flex flex-col lg:flex-row gap-6 items-end justify-between">
                            {/* Search and Date Block */}
                            <div className="flex flex-wrap items-end gap-4 flex-1">
                                <div className="flex-1 min-w-[300px]">
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Search Records</label>
                                    <div className="relative group">
                                        <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-purple-500 transition-colors" />
                                        <input
                                            type="text"
                                            placeholder="Search name, PAN, or agents..."
                                            className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-all transition-all"
                                            value={searchInputValue}
                                            onChange={(e) => setSearchInputValue(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    setSearchQuery(searchInputValue);
                                                    setCurrentPage(1);
                                                }
                                            }}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Created From</label>
                                    <input
                                        type="date"
                                        className="px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-all"
                                        value={startDate}
                                        onChange={(e) => {
                                            setStartDate(e.target.value);
                                            setCurrentPage(1);
                                        }}
                                    />
                                </div>

                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Created To</label>
                                    <input
                                        type="date"
                                        className="px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-all"
                                        value={endDate}
                                        onChange={(e) => {
                                            setEndDate(e.target.value);
                                            setCurrentPage(1);
                                        }}
                                    />
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => {
                                            setSearchQuery(searchInputValue);
                                            setCurrentPage(1);
                                        }}
                                        className="px-6 py-3 bg-purple-600 text-white font-bold rounded-2xl hover:bg-purple-700 transition-all active:scale-95 shadow-md hover:shadow-purple-200 flex items-center gap-2 text-sm"
                                    >
                                        <FaSearch size={14} />
                                        Search
                                    </button>
                                    {(searchInputValue || searchQuery || startDate || endDate) && (
                                        <button
                                            onClick={() => {
                                                setSearchInputValue('');
                                                setSearchQuery('');
                                                setStartDate('');
                                                setEndDate('');
                                                setCurrentPage(1);
                                            }}
                                            className="px-6 py-3 bg-gray-100 text-gray-600 font-bold rounded-2xl hover:bg-gray-200 transition-all active:scale-95 text-sm"
                                        >
                                            Clear All
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-gray-50 text-gray-500 text-xs font-bold uppercase tracking-wider">
                                    <th className="px-6 py-4 border-b cursor-pointer hover:text-purple-600 transition-colors" onClick={() => requestSort('updated_at')}>
                                        Assign Date {getSortIcon('updated_at')}
                                    </th>
                                    <th className="px-6 py-4 border-b cursor-pointer hover:text-purple-600 transition-colors" onClick={() => requestSort('customer_name')}>
                                        Customer & Contact {getSortIcon('customer_name')}
                                    </th>
                                    <th className="px-6 py-4 border-b cursor-pointer hover:text-purple-600 transition-colors" onClick={() => requestSort('pan_number')}>
                                        PAN Number {getSortIcon('pan_number')}
                                    </th>
                                    <th className="px-6 py-4 border-b cursor-pointer hover:text-purple-600 transition-colors" onClick={() => requestSort('agent_name')}>
                                        Agent {getSortIcon('agent_name')}
                                    </th>
                                    <th className="px-6 py-4 border-b">AY</th>
                                    <th className="px-6 py-4 border-b">Assigned CA</th>
                                    <th className="px-6 py-4 border-b cursor-pointer hover:text-purple-600 transition-colors" onClick={() => requestSort('status')}>
                                        Status {getSortIcon('status')}
                                    </th>
                                    <th className="px-6 py-4 border-b text-center">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {sortedItrs
                                    .slice((currentPage - 1) * 10, currentPage * 10)
                                    .map((itr) => (
                                        <tr key={itr.id} className="cursor-pointer hover:bg-purple-50/30 transition-colors group">
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-medium text-gray-600">
                                                    {new Date(itr.updated_at).toLocaleDateString('en-GB')}
                                                </div>
                                                <div className="text-[10px] text-gray-400 lowercase italic">
                                                    {new Date(itr.updated_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-600 flex items-center justify-center text-white font-bold">
                                                        {(itr.customer_name || itr.name || 'C')[0].toUpperCase()}
                                                    </div>
                                                    <button
                                                        onClick={() => {
                                                            setSelectedITR(itr);
                                                            setShowITRModal(true);
                                                        }}
                                                        className="font-bold text-gray-800 hover:text-purple-600 transition-colors text-sm flex items-center gap-1.5"
                                                    >
                                                        {itr.customer_name || itr.name}
                                                        <FaEye className="text-gray-400 group-hover:opacity-100 transition-opacity" size={12} />
                                                    </button>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="font-mono text-sm font-bold text-gray-700 bg-gray-100 px-2 py-1 rounded">
                                                    {itr.pan_number}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-xs font-semibold text-gray-600">
                                                {itr.agent_name}
                                            </td>
                                            <td className="px-6 py-4 text-sm font-medium text-gray-600">
                                                {itr.asst_year}
                                            </td>
                                            <td className="px-6 py-4 text-sm font-medium text-gray-500">
                                                {/* {itr.status === 'Filled' ? (
                                                    <select
                                                        className="bg-white border border-gray-300 rounded-md px-2 py-1 focus:ring-indigo-500 focus:border-indigo-500 hover:scale-105 cursor-pointer transition-all duration-300"
                                                        value={itr.ca_id || ''}
                                                        onChange={(e) => handleUpdateAssignCA(itr.id, e.target.value)}
                                                    >
                                                        <option value="">Select CA</option>
                                                        {caList.map(ca => (
                                                            <option key={ca.id} value={ca.id}>{ca.name}</option>
                                                        ))}
                                                    </select>
                                                ) : ( */}
                                                <span className='bg-pink-400 text-white text-md py-1 ring-2 ring-pink-600 font-bold rounded-md px-4 inline-block text-center'>{caList.find(ca => ca.id === itr.ca_id)?.name || 'N/A'}</span>
                                                {/* )} */}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${itr.status === 'E-verification' ? 'bg-cyan-100 text-cyan-700 border border-cyan-200' :
                                                    // itr.status === 'Filled' ? 'bg-blue-100 text-blue-700 border border-blue-200' :
                                                    'bg-green-100 text-green-700 border border-green-200'
                                                    }`}>
                                                    {itr.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <div className="flex flex-col gap-2">
                                                    {(itr.status === 'E-verification') ? <button
                                                        onClick={() => {
                                                            setSelectedITR(itr);
                                                            setIsActionModalOpen(true);
                                                        }}
                                                        className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 mx-auto active:scale-95 shadow-sm w-full justify-center"
                                                    >
                                                        <MdOutlineVerified size={16} />
                                                        Action / Success
                                                    </button> : <button onClick={() => {
                                                        setSelectedITR(itr);
                                                        setShowITRModal(true);
                                                    }} className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 mx-auto active:scale-95 shadow-sm w-full justify-center"> <FaEye size={16} /> View Document</button>}
                                                    <button
                                                        onClick={() => handleViewHistory(itr.id)}
                                                        className="bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 mx-auto active:scale-95 shadow-sm w-full justify-center"
                                                    >
                                                        <FaHistory size={14} />
                                                        History
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination Controls */}
                    <div className="px-4 py-8 flex items-center justify-between border-t border-gray-100 bg-gray-50/30 mt-6 rounded-b-xl">
                        <div className="flex-1 flex justify-between sm:hidden">
                            <button
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                className="relative inline-flex items-center px-4 py-2 border border-gray-200 text-xs font-black uppercase tracking-widest rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
                            >
                                Prev
                            </button>
                            <button
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(sortedItrs.length / 10)))}
                                disabled={currentPage === Math.ceil(sortedItrs.length / 10) || sortedItrs.length === 0}
                                className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-200 text-xs font-black uppercase tracking-widest rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
                            >
                                Next
                            </button>
                        </div>
                        <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                            <div>
                                <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">
                                    Showing <span className="text-purple-600">{(currentPage - 1) * 10 + 1}</span> - <span className="text-purple-600">{Math.min(currentPage * 10, sortedItrs.length)}</span> of{' '}
                                    <span className="text-gray-900">{sortedItrs.length}</span> results
                                </p>
                            </div>
                            <nav className="relative z-0 inline-flex gap-1" aria-label="Pagination">
                                <button
                                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                    disabled={currentPage === 1}
                                    className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-500 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                                >
                                    <i className="fas fa-chevron-left text-xs"></i>
                                </button>

                                {getPaginationRange(currentPage, Math.ceil(sortedItrs.length / 10)).map((page, index) => (
                                    <button
                                        key={index}
                                        onClick={() => typeof page === 'number' && setCurrentPage(page)}
                                        className={`relative inline-flex items-center px-4 py-2 rounded-xl text-xs font-black tracking-widest transition-all duration-300 min-w-[42px] justify-center ${currentPage === page
                                            ? 'z-10 bg-purple-600 text-white shadow-lg shadow-purple-200 scale-110'
                                            : page === '...'
                                                ? 'text-gray-400 cursor-default'
                                                : 'bg-white border border-gray-200 text-gray-600 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 shadow-sm active:scale-90'
                                            }`}
                                    >
                                        {page}
                                    </button>
                                ))}

                                <button
                                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(sortedItrs.length / 10)))}
                                    disabled={currentPage === Math.ceil(sortedItrs.length / 10) || sortedItrs.length === 0}
                                    className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-500 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                                >
                                    <i className="fas fa-chevron-right text-xs"></i>
                                </button>
                            </nav>
                        </div>
                    </div>
                </div>
            </div>

            {/* ITR Details Modal */}
            {showITRModal && selectedITR && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                    <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white max-h-[85vh] overflow-y-auto">
                        <div className="mt-3">
                            <h3 className="text-xl font-bold text-gray-900 mb-6 border-b pb-4 flex items-center gap-2">
                                <span className="bg-purple-600 text-white p-2 rounded-lg"><FaUserCircle /></span>
                                ITR Details: {selectedITR.customer_name || selectedITR.name}
                            </h3>
                            <button onClick={() => setShowITRModal(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 z-50 transition-colors"><i className="fas fa-times text-xl"></i></button>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">ID</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{selectedITR.id}</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Customer Name</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{selectedITR.customer_name || 'N/A'}</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Status</label>
                                    <div className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50">
                                        <span className={`px-3 py-1 inline-flex text-xs leading-5 font-black uppercase tracking-widest rounded-full ${selectedITR.status === 'Completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                                            }`}>
                                            {selectedITR.status || 'Pending'}
                                        </span>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Agent Name</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{selectedITR.agent_name || 'N/A'}</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Created At</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{new Date(selectedITR.created_at).toLocaleDateString('en-GB')}</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Updated At</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{selectedITR.updated_at ? new Date(selectedITR.updated_at).toLocaleDateString('en-GB') : 'N/A'}</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Name</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{selectedITR.name || 'N/A'}</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Father's Name</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{selectedITR.father_name || 'N/A'}</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Date of Birth</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{selectedITR.dob && !isNaN(new Date(selectedITR.dob).getTime()) ? new Date(selectedITR.dob).toLocaleDateString('en-GB') : (selectedITR.dob || 'N/A')}</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">PAN Number</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-mono font-bold text-purple-700">{selectedITR.pan_number || 'N/A'}</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Aadhaar Number</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{selectedITR.adhar_number || 'N/A'}</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Account Number</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{selectedITR.account_number || 'N/A'}</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Bank Name</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{selectedITR.bank_name || 'N/A'}</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">IFSC Code</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{selectedITR.ifsc_code || 'N/A'}</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">ITR Password</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{selectedITR.itr_password || 'N/A'}</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Assessment Year</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{selectedITR.asst_year || 'N/A'}</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Contact Number</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{selectedITR.mobile_no || 'N/A'}</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Email</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{selectedITR.mail_id || 'N/A'}</p>
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Income Slab</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700">{selectedITR.income_slab || 'N/A'}</p>
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Comment Box</label>
                                    <p className="mt-1 block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700 min-h-[60px]">{selectedITR.comment_box || 'N/A'}</p>
                                </div>
                            </div>

                            {/* Uploads Section */}
                            <div className="mt-10">
                                <h4 className="text-xl font-black text-gray-900 border-b-4 border-purple-600 pb-2 mb-6">DOCUMENT MANAGEMENT</h4>

                                {/* Customer Uploads */}
                                <div className="mb-8">
                                    <h5 className="text-sm font-black text-indigo-700 mb-4 flex items-center p-2 bg-indigo-50 rounded-lg">
                                        <span className="w-3 h-3 bg-indigo-700 rounded-full mr-2"></span>
                                        CUSTOMER DOCUMENTS
                                    </h5>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {['attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5'].filter(field => selectedITR[field]).map((field, idx) => {
                                            const labels = {
                                                1: 'PAN card',
                                                2: 'Aadhar card',
                                                3: 'Passbook',
                                            };
                                            return (
                                                <DocumentDisplay
                                                    key={field}
                                                    label={labels[idx + 1] || `Customer Doc ${idx + 1}`}
                                                    fieldName={field}
                                                    url={selectedITR[field]}
                                                    itrId={selectedITR.id}
                                                    onUpdate={refreshSelectedITR}
                                                />
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Subadmin Uploads */}
                                <div className="mb-8">
                                    <h5 className="text-sm font-black text-green-700 mb-4 flex items-center p-2 bg-green-50 rounded-lg">
                                        <span className="w-3 h-3 bg-green-700 rounded-full mr-2"></span>
                                        SUBADMIN DOCUMENTS
                                    </h5>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {['Subadmin_doc1', 'Subadmin_doc2'].filter(field => selectedITR[field]).map((field) => (
                                            <DocumentDisplay
                                                key={field}
                                                label={field === 'Subadmin_doc1' ? 'Tax-26-AS' : 'Form-16'}
                                                fieldName={field}
                                                url={selectedITR[field]}
                                                itrId={selectedITR.id}
                                                onUpdate={refreshSelectedITR}
                                            />
                                        ))}
                                    </div>
                                </div>

                                {/* CA Uploads */}
                                <div className="mb-8">
                                    <h5 className="text-sm font-black text-blue-700 mb-4 flex items-center p-2 bg-blue-50 rounded-lg">
                                        <span className="w-3 h-3 bg-blue-700 rounded-full mr-2"></span>
                                        CA DOCUMENTS
                                    </h5>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {['Ca_doc1', 'Ca_doc2', 'Ca_doc3'].filter(field => selectedITR[field]).map((field, idx) => {
                                            const labels = {
                                                1: 'Acknowledgement',
                                                2: 'Balance Sheet',
                                                3: 'Computation',
                                            };
                                            return (
                                                <DocumentDisplay
                                                    key={field}
                                                    label={labels[idx + 1] || `CA Doc ${idx + 1}`}
                                                    fieldName={field}
                                                    url={selectedITR[field]}
                                                    itrId={selectedITR.id}
                                                    onUpdate={refreshSelectedITR}
                                                />
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Superadmin Uploads */}
                                <div className="mb-6">
                                    <h5 className="text-sm font-black text-purple-700 mb-4 flex items-center p-2 bg-purple-50 rounded-lg">
                                        <span className="w-3 h-3 bg-purple-700 rounded-full mr-2"></span>
                                        SUPERADMIN DOCUMENTS
                                    </h5>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {['Superadmin_doc1'].filter(field => selectedITR[field]).map((field, idx) => (
                                            <DocumentDisplay
                                                key={field}
                                                label="Verified Acknowledgement"
                                                fieldName={field}
                                                url={selectedITR[field]}
                                                itrId={selectedITR.id}
                                                onUpdate={refreshSelectedITR}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end space-x-3 mt-10 p-4 border-t border-gray-100">
                                <button
                                    onClick={() => {
                                        setShowITRModal(false);
                                        setSelectedITR(null);
                                    }}
                                    className="px-8 py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors"
                                >
                                    Close
                                </button>
                                {selectedITR.status === 'E-verification' && (
                                    <button
                                        onClick={() => setIsActionModalOpen(true)}
                                        className="px-8 py-2.5 bg-purple-600 text-white font-bold rounded-xl hover:bg-purple-700 transition-all shadow-md active:scale-95"
                                    >
                                        Verify & Complete
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Action Modal */}
            {isActionModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity" onClick={() => setIsActionModalOpen(false)}></div>
                    <div className="bg-white rounded-3xl shadow-2xl overflow-hidden max-w-md w-full relative transform transition-all">
                        <button onClick={() => setIsActionModalOpen(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 z-[110] transition-colors">
                            <i className="fas fa-times text-xl"></i>
                        </button>
                        <div className="p-8">
                            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center text-green-600 mx-auto mb-6">
                                <FaCheckCircle size={32} />
                            </div>
                            <h3 className="text-xl font-bold text-center text-gray-900 mb-2">Finalize Verification</h3>
                            <p className="text-gray-500 text-center text-sm mb-8 px-4">
                                Is the OTP check or E-verification for <span className="text-purple-600 font-bold">{selectedITR?.customer_name || selectedITR?.name}</span> successful?
                            </p>

                            <div className="space-y-4">
                                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                    <label className="block text-sm font-bold text-gray-700 mb-3">
                                        Upload Acknowledgement (Optional)
                                    </label>
                                    <div className="relative group cursor-pointer">
                                        <input
                                            type="file"
                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                            onChange={(e) => setUploadFile(e.target.files[0])}
                                        />
                                        <div className="p-4 border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center gap-2 group-hover:border-purple-400 transition-colors bg-white">
                                            <FaUpload className="text-gray-400 group-hover:text-purple-500" />
                                            <span className="text-xs text-gray-500 font-medium text-center">
                                                {uploadFile ? uploadFile.name : 'Click to select or drag and drop'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 mt-8">
                                <button
                                    onClick={() => setIsActionModalOpen(false)}
                                    className="px-6 py-3 bg-gray-100 text-gray-700 font-bold rounded-2xl hover:bg-gray-200 transition-colors text-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    disabled={submitting}
                                    onClick={handleOtpSuccess}
                                    className="px-6 py-3 bg-purple-600 text-white font-bold rounded-2xl hover:bg-purple-700 transition-all text-sm shadow-md hover:shadow-xl active:scale-95 disabled:opacity-50"
                                >
                                    {submitting ? 'Processing...' : 'Mark Success'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <PaymentHistoryModal
                isOpen={isHistoryModalOpen}
                onClose={() => setIsHistoryModalOpen(false)}
                historyData={selectedItrHistory}
                loading={loadingHistory}
            />
        </div>
    );
}

const PaymentHistoryModal = ({ isOpen, onClose, historyData, loading }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden relative">
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                    <div>
                        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                            <i className="fas fa-history text-purple-600"></i>
                            ITR Payment & Rejection History
                        </h3>
                        <button onClick={onClose} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 transition-colors">
                            <i className="fas fa-times text-xl"></i>
                        </button>
                        {historyData && (
                            <p className="text-xs text-gray-500 mt-1">
                                ITR ID: #{historyData.itrDetails.itrId} | Asst. Year: {historyData.itrDetails.asst_year}
                            </p>
                        )}
                    </div>
                    <button onClick={onClose} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 transition-colors">
                        <i className="fas fa-times text-xl"></i>
                    </button>
                </div>

                <div className="p-6 overflow-y-auto flex-1 bg-white">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-10">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600 mb-4"></div>
                            <p className="text-gray-500">Loading history...</p>
                        </div>
                    ) : historyData && historyData.history.length > 0 ? (
                        <div className="relative">
                            {/* Timeline vertical line */}
                            <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-gray-200"></div>

                            <div className="space-y-8">
                                {historyData.history.map((item, idx) => (
                                    <div key={idx} className="relative pl-10">
                                        {/* Timeline dot */}
                                        <div className={`absolute left-0 w-8 h-8 rounded-full flex items-center justify-center z-10 -ml-0
                        ${item.type === 'payment' ? 'bg-green-100' : 'bg-red-100'}`}>
                                            <i className={`fas ${item.type === 'payment' ? 'fa-wallet text-green-600' : 'fa-exclamation-circle text-red-600'} text-xs`}></i>
                                        </div>

                                        <div className={`p-4 rounded-lg border shadow-sm
                        ${item.type === 'payment' ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
                                            <div className="flex justify-between items-start mb-2">
                                                <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded-full
                            ${item.type === 'payment' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
                                                    {item.type === 'payment' ? (item.amount > 0 ? 'Payment Received' : 'Payment Status') : 'Rejection Recorded'}
                                                </span>
                                                <span className="text-xs text-gray-500">
                                                    {new Date(item.created_at).toLocaleDateString('en-GB')}
                                                </span>
                                            </div>

                                            {item.type === 'payment' ? (
                                                <div className="space-y-1">
                                                    <div className="flex justify-between">
                                                        <span className="text-sm font-semibold text-gray-700">Amount:</span>
                                                        <span className="text-sm font-bold text-green-700">₹{item.amount}</span>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span className="text-sm text-gray-600">Method:</span>
                                                        <span className="text-sm font-medium text-gray-700 capitalize">{item.payment_method}</span>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span className="text-sm text-gray-600">Status:</span>
                                                        <span className={`text-sm font-bold ${item.paid ? 'text-green-600' : 'text-red-600'}`}>
                                                            {item.paid ? 'Success' : 'Pending'}
                                                        </span>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="space-y-2">
                                                    <div className="flex justify-between items-center mb-1">
                                                        <span className="text-sm font-semibold text-gray-700">Rejected by:</span>
                                                        <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-gray-200 text-gray-700">
                                                            {item.rejected_by_type === 'subadmin' ? 'Subadmin' : 'CA'}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <span className="text-sm font-semibold text-gray-700 block mb-1">Reason:</span>
                                                        <p className="text-sm text-gray-600 bg-white p-2 rounded border border-red-50 italic">
                                                            "{item.reason}"
                                                        </p>
                                                    </div>
                                                    {item.extra_charge && (
                                                        <div className="flex justify-between items-center bg-red-100 px-3 py-1 rounded">
                                                            <span className="text-xs font-bold text-red-700 uppercase tracking-wider">Extra Charge Set:</span>
                                                            <span className="text-sm font-bold text-red-700">₹{item.extra_charge}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-10">
                            <i className="fas fa-info-circle text-4xl text-gray-300 mb-4"></i>
                            <p className="text-gray-500">No payment or rejection history found for this ITR.</p>
                        </div>
                    )}
                </div>

                <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end">
                    <button onClick={onClose} className="px-6 py-2 bg-purple-600 text-white font-bold rounded-lg hover:bg-purple-700 transition-colors shadow-md">
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};
