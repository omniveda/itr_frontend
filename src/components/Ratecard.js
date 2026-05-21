import React, { useState, useEffect } from 'react';
import API from '../api/axios';
import { HiPencilSquare, HiTrash, HiXMark } from 'react-icons/hi2';

const Ratecard = () => {
    const [ratecards, setRatecards] = useState([]);
    const [asstYears, setAsstYears] = useState([]);
    const [isManageYearsModalOpen, setIsManageYearsModalOpen] = useState(false);
    const [newAsstYear, setNewAsstYear] = useState({
        year: '',
        start_date: '',
        end_date: ''
    });
    const [sortConfig, setSortConfig] = useState({ key: '', direction: '' });
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [currentRatecard, setCurrentRatecard] = useState({
        id: null,
        income_slab: '',
        assessment_year: '',
        calendar_from: '',
        calendar_to: '',
        penalty_amount: '',
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [isCustomAY, setIsCustomAY] = useState(false);
    const [customAYValue, setCustomAYValue] = useState('');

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

    const incomeSlabOptions = [
        { value: '0 TO 3 LAC', label: '0 TO 3 LAC' },
        { value: '3 TO 5 LAC', label: '3 TO 5 LAC' },
        { value: '5 TO 7 LAC', label: '5 TO 7 LAC' },
        { value: '7 TO 12 LAC', label: '7 TO 12 LAC' },
        { value: '12 LAC ABOVE', label: '12 LAC ABOVE' },
    ];

    const assessmentYearOptions = [
        { value: '2023-24', label: '2023-24' },
        { value: '2024-25', label: '2024-25' },
        { value: '2025-26', label: '2025-26' },
        ...asstYears
            .filter(ay => !['2023-24', '2024-25', '2025-26'].includes(ay.year))
            .map(ay => ({ value: ay.year, label: ay.year })),
        { value: 'Other', label: 'Other (Type manually)' },
    ];

    useEffect(() => {
        fetchRatecards();
        fetchAsstYears();
    }, []);

    const fetchAsstYears = async () => {
        try {
            const response = await API.get('/ratecard/asst-years/all');
            setAsstYears(response.data);
        } catch (error) {
            console.error('Error fetching assessment years:', error);
        }
    };

    const fetchRatecards = async () => {
        try {
            const response = await API.get('/ratecard');
            setRatecards(response.data);
        } catch (error) {
            console.error('Error fetching ratecards:', error);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        if (name === 'assessment_year') {
            if (value === 'Other') {
                setIsCustomAY(true);
            } else {
                setIsCustomAY(false);
            }
        }
        setCurrentRatecard({ ...currentRatecard, [name]: value });
    };

    const openCreateModal = () => {
        setCurrentRatecard({
            id: null,
            income_slab: '',
            assessment_year: '',
            calendar_from: '',
            calendar_to: '',
            penalty_amount: '',
        });
        setIsCustomAY(false);
        setCustomAYValue('');
        setIsEditing(false);
        setIsModalOpen(true);
    };

    const openEditModal = (ratecard) => {
        // Format dates for input fields (YYYY-MM-DD)
        const formatDate = (dateString) => {
            if (!dateString) return '';
            const date = new Date(dateString);
            return date.toISOString().split('T')[0];
        };

        const isStandardAY = assessmentYearOptions.some(opt => opt.value === ratecard.assessment_year);

        if (!isStandardAY && ratecard.assessment_year) {
            setIsCustomAY(true);
            setCustomAYValue(ratecard.assessment_year);
            setCurrentRatecard({
                ...ratecard,
                assessment_year: 'Other',
                calendar_from: formatDate(ratecard.calendar_from),
                calendar_to: formatDate(ratecard.calendar_to),
            });
        } else {
            setIsCustomAY(false);
            setCustomAYValue('');
            setCurrentRatecard({
                ...ratecard,
                calendar_from: formatDate(ratecard.calendar_from),
                calendar_to: formatDate(ratecard.calendar_to),
            });
        }

        setIsEditing(true);
        setIsModalOpen(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const finalAY = isCustomAY ? customAYValue : currentRatecard.assessment_year;

        if (!finalAY) {
            alert('Please specify an assessment year');
            return;
        }

        const dataToSave = {
            ...currentRatecard,
            assessment_year: finalAY
        };

        try {
            if (isEditing) {
                await API.put(`/ratecard/${currentRatecard.id}`, dataToSave);
            } else {
                await API.post('/ratecard', dataToSave);
            }
            setIsModalOpen(false);
            fetchRatecards();
        } catch (error) {
            console.error('Error saving ratecard:', error);
            alert('Failed to save ratecard');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this penalty?')) {
            try {
                await API.delete(`/ratecard/${id}`);
                fetchRatecards();
            } catch (error) {
                console.error('Error deleting ratecard:', error);
                alert('Failed to delete ratecard');
            }
        }
    };

    const handleToggleStatus = async (ratecard) => {
        const newStatus = !ratecard.is_enabled;
        try {
            await API.patch(`/ratecard/${ratecard.id}/toggle`,
                { is_enabled: newStatus }
            );
            // Optimistic update
            const updatedRatecards = ratecards.map(r =>
                r.id === ratecard.id ? { ...r, is_enabled: newStatus } : r
            );
            setRatecards(updatedRatecards);
        } catch (error) {
            console.error('Error toggling ratecard status:', error);
            alert('Failed to update status');
        }
    };

    const sortedRatecards = React.useMemo(() => {
        let sortableRatecards = [...ratecards];
        if (sortConfig.key) {
            sortableRatecards.sort((a, b) => {
                let aValue = a[sortConfig.key];
                let bValue = b[sortConfig.key];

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
        }
        return sortableRatecards;
    }, [ratecards, sortConfig]);

    const requestSort = (key) => {
        let direction = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const getSortIcon = (name) => {
        if (sortConfig.key === name) {
            return sortConfig.direction === 'ascending' ? <span className="ml-1">▲</span> : <span className="ml-1">▼</span>;
        }
        return <span className="ml-1 text-gray-300">⇅</span>;
    };


    return (
        <div className=" mx-auto pt-6 px-2 md:px-4">
            <div className="bg-white shadow rounded-lg p-6">
                <div className="sticky top-16 bg-white z-20 py-4 -mx-6 px-6 shadow-sm flex justify-between items-center mb-6">
                    <h2 className="text-xl font-semibold text-gray-800">Penalty Ratecard</h2>
                    <div className="flex gap-4">
                        <button
                            onClick={() => setIsManageYearsModalOpen(true)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                        >
                            Manage Years
                        </button>
                        <button
                            onClick={openCreateModal}
                            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                        >
                            Create Penalty
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto max-h-[500px] overflow-y-auto custom-scrollbar border rounded-xl border-gray-100">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="sticky top-0 z-10 shadow-sm bg-gray-50">
                            <tr className="bg-gray-50">
                                <th
                                    className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider bg-gray-50 cursor-pointer hover:bg-gray-100 select-none"
                                    onClick={() => requestSort('created_at')}
                                >
                                    Created At {getSortIcon('created_at')}
                                </th>
                                <th
                                    className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider bg-gray-50 cursor-pointer hover:bg-gray-100 select-none"
                                    onClick={() => requestSort('income_slab')}
                                >
                                    Income Slab {getSortIcon('income_slab')}
                                </th>
                                <th
                                    className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider bg-gray-50 cursor-pointer hover:bg-gray-100 select-none"
                                    onClick={() => requestSort('assessment_year')}
                                >
                                    A. Y Year {getSortIcon('assessment_year')}
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider bg-gray-50">Calendar From</th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider bg-gray-50">Calendar To</th>
                                <th
                                    className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider bg-gray-50 cursor-pointer hover:bg-gray-100 select-none"
                                    onClick={() => requestSort('penalty_amount')}
                                >
                                    Penalty {getSortIcon('penalty_amount')}
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider bg-gray-50">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider bg-gray-50">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {ratecards.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="px-6 py-4 text-center text-sm text-gray-500">
                                        No penalties found.
                                    </td>
                                </tr>
                            ) : (
                                sortedRatecards
                                    .slice((currentPage - 1) * 10, currentPage * 10)
                                    .map((ratecard) => (
                                        <tr key={ratecard.id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {new Date(ratecard.created_at).toLocaleDateString('en-GB')}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                {ratecard.income_slab}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {ratecard.assessment_year}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {new Date(ratecard.calendar_from).toLocaleDateString('en-GB')}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {new Date(ratecard.calendar_to).toLocaleDateString('en-GB')}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-red-600">
                                                ₹{ratecard.penalty_amount}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                <button
                                                    onClick={() => handleToggleStatus(ratecard)}
                                                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${ratecard.is_enabled ? 'bg-green-600' : 'bg-gray-200'}`}
                                                >
                                                    <span
                                                        aria-hidden="true"
                                                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${ratecard.is_enabled ? 'translate-x-5' : 'translate-x-0'}`}
                                                    />
                                                </button>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                <div className="flex space-x-3">
                                                    <button
                                                        onClick={() => openEditModal(ratecard)}
                                                        className="text-indigo-600 hover:text-indigo-900"
                                                    >
                                                        <HiPencilSquare className="h-5 w-5" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(ratecard.id)}
                                                        className="text-red-600 hover:text-red-900"
                                                    >
                                                        <HiTrash className="h-5 w-5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Controls */}
                {ratecards.length > 10 && (
                    <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-gray-200 sm:px-6 mt-4 rounded-lg shadow-sm">
                        <div className="flex justify-between flex-1 sm:hidden">
                            <button
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                className="relative inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
                            >
                                Previous
                            </button>
                            <button
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(ratecards.length / 10)))}
                                disabled={currentPage === Math.ceil(ratecards.length / 10)}
                                className="relative ml-3 inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
                            >
                                Next
                            </button>
                        </div>
                        <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                            <div>
                                <p className="text-sm text-gray-700">
                                    Showing <span className="font-medium">{(currentPage - 1) * 10 + 1}</span> to{' '}
                                    <span className="font-medium">
                                        {Math.min(currentPage * 10, ratecards.length)}
                                    </span>{' '}
                                    of <span className="font-medium">{ratecards.length}</span> results
                                </p>
                            </div>
                            <div>
                                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                        disabled={currentPage === 1}
                                        className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                                    >
                                        <span className="sr-only">Previous</span>
                                        <i className="fas fa-chevron-left h-5 w-5 flex items-center justify-center"></i>
                                    </button>

                                    {getPaginationRange(currentPage, Math.ceil(ratecards.length / 10)).map((page, index) => (
                                        <button
                                            key={index}
                                            onClick={() => typeof page === 'number' && setCurrentPage(page)}
                                            className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${currentPage === page
                                                ? 'z-10 bg-purple-50 border-purple-500 text-purple-600'
                                                : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                                                } ${typeof page !== 'number' ? 'cursor-default' : 'cursor-pointer'}`}
                                        >
                                            {page}
                                        </button>
                                    ))}

                                    <button
                                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(ratecards.length / 10)))}
                                        disabled={currentPage === Math.ceil(ratecards.length / 10)}
                                        className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                                    >
                                        <span className="sr-only">Next</span>
                                        <i className="fas fa-chevron-right h-5 w-5 flex items-center justify-center"></i>
                                    </button>
                                </nav>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
                    <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm duration-300 bg-opacity-75 transition-opacity" onClick={() => setIsModalOpen(false)}></div>
                        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
                            <form onSubmit={handleSubmit}>
                                <div className="relative">
                                    <h3 className="text-2xl leading-6 font-medium text-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4 bg-[#7A306D] mb-4" id="modal-title">
                                        {isEditing ? 'Edit Penalty' : 'Create New Penalty'}
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"
                                    >
                                        <HiXMark className="h-6 w-6" />
                                    </button>
                                </div>
                                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Income Slab</label>
                                            <select
                                                name="income_slab"
                                                value={currentRatecard.income_slab}
                                                onChange={handleInputChange}
                                                required
                                                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md border"
                                            >
                                                <option value="">Select</option>
                                                {incomeSlabOptions.map((opt) => (
                                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                                ))}
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Assessment Year</label>
                                            <select
                                                name="assessment_year"
                                                value={currentRatecard.assessment_year}
                                                onChange={handleInputChange}
                                                required
                                                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md border"
                                            >
                                                <option value="">Select Assessment Year</option>
                                                {assessmentYearOptions.map((opt) => (
                                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                                ))}
                                            </select>

                                            {isCustomAY && (
                                                <div className="mt-2 animate-in fade-in slide-in-from-top-1 duration-200">
                                                    <input
                                                        type="text"
                                                        placeholder="Enter custom year (e.g. 2028-29)"
                                                        value={customAYValue}
                                                        onChange={(e) => setCustomAYValue(e.target.value)}
                                                        required
                                                        className="block w-full px-3 py-2 text-sm border-gray-300 focus:ring-indigo-500 focus:border-indigo-500 rounded-md border"
                                                    />
                                                </div>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Calendar From</label>
                                                <input
                                                    type="date"
                                                    name="calendar_from"
                                                    value={currentRatecard.calendar_from}
                                                    onChange={handleInputChange}
                                                    required
                                                    className="mt-1 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md border p-2"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Calendar To</label>
                                                <input
                                                    type="date"
                                                    name="calendar_to"
                                                    value={currentRatecard.calendar_to}
                                                    onChange={handleInputChange}
                                                    required
                                                    className="mt-1 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md border p-2"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Penalty Amount (₹)</label>
                                            <input
                                                type="number"
                                                name="penalty_amount"
                                                value={currentRatecard.penalty_amount}
                                                onChange={handleInputChange}
                                                required
                                                min="0"
                                                className="mt-1 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md border p-2"
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                                    <button
                                        type="submit"
                                        className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:ml-3 sm:w-auto sm:text-sm"
                                    >
                                        {isEditing ? 'Update' : 'Create'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Manage Assessment Years Modal */}
            {isManageYearsModalOpen && (
                <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
                    <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm duration-300 bg-opacity-75 transition-opacity" onClick={() => setIsManageYearsModalOpen(false)}></div>
                        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-xl sm:w-full">
                            <div className="relative">
                                <h3 className="text-2xl leading-6 font-medium text-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4 bg-indigo-600 mb-4">
                                    Manage Assessment Years
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => setIsManageYearsModalOpen(false)}
                                    className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"
                                >
                                    <HiXMark className="h-6 w-6" />
                                </button>
                            </div>
                            <div className="bg-white px-4 pt-4 pb-4 sm:p-6 sm:pb-4">
                                <form onSubmit={async (e) => {
                                    e.preventDefault();
                                    try {
                                        await API.post('/ratecard/asst-years/create', newAsstYear);
                                        setNewAsstYear({ year: '', start_date: '', end_date: '' });
                                        fetchAsstYears();
                                    } catch (error) {
                                        alert(error.response?.data?.error || 'Failed to create assessment year');
                                    }
                                }} className="mb-6 bg-gray-50 p-4 rounded-lg border border-gray-200">
                                    <h4 className="text-sm font-bold text-gray-700 mb-3 uppercase tracking-wider">Add New Year</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                        <input
                                            type="text"
                                            placeholder="Year (e.g. 2026-27)"
                                            value={newAsstYear.year}
                                            onChange={(e) => setNewAsstYear({ ...newAsstYear, year: e.target.value })}
                                            required
                                            className="block w-full px-3 py-2 text-sm border-gray-300 rounded-md border"
                                        />
                                        <input
                                            type="date"
                                            value={newAsstYear.start_date}
                                            onChange={(e) => setNewAsstYear({ ...newAsstYear, start_date: e.target.value })}
                                            required
                                            className="block w-full px-3 py-2 text-sm border-gray-300 rounded-md border"
                                        />
                                        <input
                                            type="date"
                                            value={newAsstYear.end_date}
                                            onChange={(e) => setNewAsstYear({ ...newAsstYear, end_date: e.target.value })}
                                            required
                                            className="block w-full px-3 py-2 text-sm border-gray-300 rounded-md border"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        className="mt-3 w-full bg-indigo-600 text-white py-2 rounded-md text-sm font-bold hover:bg-indigo-700 transition-colors"
                                    >
                                        Add Assessment Year
                                    </button>
                                </form>

                                <div className="max-h-60 overflow-y-auto border rounded-lg">
                                    <table className="min-w-full divide-y divide-gray-200">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="px-4 py-2 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Year</th>
                                                <th className="px-4 py-2 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Start</th>
                                                <th className="px-4 py-2 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">End</th>
                                                <th className="px-4 py-2 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                                            {asstYears.length === 0 ? (
                                                <tr>
                                                    <td colSpan="4" className="px-4 py-2 text-center text-xs text-gray-500">No years added yet.</td>
                                                </tr>
                                            ) : (
                                                asstYears.map((ay) => (
                                                    <tr key={ay.id}>
                                                        <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">{ay.year}</td>
                                                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{new Date(ay.start_date).toLocaleDateString('en-GB')}</td>
                                                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{new Date(ay.end_date).toLocaleDateString('en-GB')}</td>
                                                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">
                                                            <button
                                                                onClick={async () => {
                                                                    if (window.confirm('Are you sure? This will not affect existing penalties.')) {
                                                                        try {
                                                                            await API.delete(`/ratecard/asst-years/${ay.id}`);
                                                                            fetchAsstYears();
                                                                        } catch (error) {
                                                                            alert('Failed to delete');
                                                                        }
                                                                    }
                                                                }}
                                                                className="text-red-600 hover:text-red-900"
                                                            >
                                                                <HiTrash className="h-4 w-4" />
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                                <button
                                    type="button"
                                    onClick={() => setIsManageYearsModalOpen(false)}
                                    className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none sm:w-auto sm:text-sm"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Ratecard;
