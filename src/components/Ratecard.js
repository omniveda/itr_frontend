import React, { useState, useEffect } from 'react';
import API from '../api/axios';
import { HiPencilSquare, HiTrash } from 'react-icons/hi2';

const Ratecard = () => {
    const [ratecards, setRatecards] = useState([]);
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
    ];

    useEffect(() => {
        fetchRatecards();
    }, []);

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

        setCurrentRatecard({
            ...ratecard,
            calendar_from: formatDate(ratecard.calendar_from),
            calendar_to: formatDate(ratecard.calendar_to),
        });
        setIsEditing(true);
        setIsModalOpen(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (isEditing) {
                await API.put(`/ratecard/${currentRatecard.id}`, currentRatecard);
            } else {
                await API.post('/ratecard', currentRatecard);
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

    return (
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-4">
            <div className="bg-white shadow rounded-lg p-6">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-semibold text-gray-800">Penalty Ratecard</h2>
                    <button
                        onClick={openCreateModal}
                        className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                    >
                        Create Penalty
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created At</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Income Slab</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">A. Y Year</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Calendar From</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Calendar To</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Penalty</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {ratecards.length === 0 ? (
                                <tr>
                                    <tr>
                                        <td colSpan="8" className="px-6 py-4 text-center text-sm text-gray-500">
                                            No penalties found.
                                        </td>
                                    </tr>
                                </tr>
                            ) : (
                                ratecards.map((ratecard) => (
                                    <tr key={ratecard.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {new Date(ratecard.created_at).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                            {ratecard.income_slab}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {ratecard.assessment_year}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {new Date(ratecard.calendar_from).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {new Date(ratecard.calendar_to).toLocaleDateString()}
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
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
                    <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setIsModalOpen(false)}></div>
                        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
                            <form onSubmit={handleSubmit}>
                                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                                    <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4" id="modal-title">
                                        {isEditing ? 'Edit Penalty' : 'Create New Penalty'}
                                    </h3>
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
        </div>
    );
};

export default Ratecard;
