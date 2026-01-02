import React, { useState, useEffect } from 'react';
import { FaSearch } from "react-icons/fa";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { FaFileDownload } from "react-icons/fa";

const ItrManagementView = ({
    customers,
    itrs,
    selectedCustomers,
    setSelectedCustomers,
    handleCustomerSelection,
    customerAsstYears,
    handleAsstYearChange,
    selectedAsstYear,
    openCustomerViewModal,
    openEditModal,
    customerPaymentStatuses,
    handleSendToSubadmin
}) => {
    const [itrsData, setItrsData] = useState({});
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState('all');
    useEffect(() => {
        setItrsData(itrs.length > 0 ? itrs[0] : {});
    }, [itrs]);
    console.log(itrsData);
    // console.log('itrs',itrs);
    // console.log('customers',customers);

    const filteredCustomers = customers.filter(customer => {
        // First apply search filter
        const matchesSearch = customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (customer.pan_number && customer.pan_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (customer.mobile && customer.mobile.includes(searchQuery));

        if (!matchesSearch) return false;

        // console.log("customers",customers);
        // console.log("itrs data",itrs);

        // Then apply type filter
        if (filterType === 'due') {
            return !itrs.some(itr => itr.customer_id === customer.id);
        } else if (filterType === 'filled') {
            return itrs.some(itr => itr.customer_id === customer.id);
        }
        // 'all' or default: include all
        return true;
    }).sort((a, b) => b.id - a.id);

    const handlesubadminsend = (id) => {
        const currentYear = customerAsstYears[id] || selectedAsstYear;
        return itrs.some(itr => itr.customer_id === id && itr.asst_year === currentYear);
    };

    const handleAgentEditPermission = (customerId) => {
        const itr = itrs.find(itr => itr.customer_id === customerId);
        return itr ? itr.agentedit : false;
    }


    const handleDownloadDueCustomers = (e) => {
        e.stopPropagation(); // Prevent filter change when clicking download

        // Filter due customers for the current year
        const dueCustomers = customers.filter(customer => {

            return !itrs.some(itr => itr.customer_id === customer.id);
        });

        const doc = new jsPDF();

        // Title
        doc.setFontSize(18);
        doc.text(`Due Customers List - ${selectedAsstYear}`, 14, 22);
        doc.setFontSize(11);
        doc.setTextColor(100);

        // Table
        const tableColumn = ["ID", "Name", "Mobile", "PAN Number"];
        const tableRows = [];

        dueCustomers.forEach(customer => {
            const customerData = [
                customer.id,
                customer.name,
                customer.mobile_no || "N/A",
                customer.pan_number || "N/A",
            ];
            tableRows.push(customerData);
        });

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 30,
            theme: 'grid',
            headStyles: { fillColor: [122, 48, 109] }, // Matching theme color #7A306D
        });

        doc.save(`Due_Customers_${selectedAsstYear}.pdf`);
    };

    console.log("customerPaymentStatuses", customerPaymentStatuses);
    console.log("customerAsstYears", customerAsstYears);

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg mb-8">
            <div className="text-xl text-gray-900 mb-5 flex items-center gap-3">
                <i className="fas fa-users"></i>
                Customer Management
                <div
                    onClick={() => setFilterType('all')}
                    className={`p-2 flex items-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:translate-y-1 ${filterType === 'all' ? 'bg-[#AF83A7] ring-2 ring-white' : 'bg-[#7A306D] hover:bg-[#95598A]'
                        }`}
                >
                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-users"></i></div>
                    <div className="text-white text-sm">All Customers ({customers.length})</div>
                </div>
                <div
                    onClick={() => setFilterType('due')}
                    className={`p-2 flex items-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out ring-2 ring-yellow-500 hover:translate-y-1 ${filterType === 'due' ? 'bg-yellow-500 ring-2 ring-white' : 'bg-yellow-600 hover:bg-yellow-700'
                        }`}
                >
                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-users"></i></div>
                    <div className="text-white text-sm">Pending for renewals ({customers.length - itrs.length})</div>
                    <div onClick={handleDownloadDueCustomers} className="bg-green-500 hover:bg-green-600 px-2 py-1 rounded text-xs text-white transition-colors"><FaFileDownload /></div>
                </div>
                <div
                    onClick={() => setFilterType('filled')}
                    className={`p-2 flex items-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ring-2 ring-blue-500 ease-in-out hover:translate-y-1 ${filterType === 'filled' ? 'bg-blue-600 ring-2 ring-white' : 'bg-blue-600 hover:bg-blue-700'
                        }`}
                >
                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-users"></i></div>
                    <div className="text-white text-sm">Filled ITRs ({itrs.length})</div>
                </div>
            </div>
            <div className="flex gap-3 mb-5">
                <input
                    type="text"
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-sm"
                    placeholder="Search by PAN, Mobile, Name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button className="bg-[#7A306D] text-white px-5 py-3 rounded-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg"><FaSearch />
                </button>
            </div>
            <table className="w-full border-collapse mt-4">
                <thead>
                    <tr>
                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">
                            <input
                                type="checkbox"
                                onChange={(e) => {
                                    const selectableFilteredCustomers = filteredCustomers.filter(c => !c.subadmin_send);
                                    if (e.target.checked) {
                                        setSelectedCustomers(prev => [...new Set([...prev, ...selectableFilteredCustomers.map(c => c.id)])]);
                                    } else {
                                        setSelectedCustomers(prev => prev.filter(id => !selectableFilteredCustomers.some(c => c.id === id)));
                                    }
                                }}
                                checked={filteredCustomers.filter(c => !c.subadmin_send).every(c => selectedCustomers.includes(c.id)) && filteredCustomers.filter(c => !c.subadmin_send).length > 0}
                            />
                        </th>
                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Customer Name</th>
                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Assessment Year</th>
                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Actions</th>
                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Paid</th>
                    </tr>
                </thead>
                <tbody>
                    {filteredCustomers.map((customer) => (
                        <tr key={customer.id} className='hover:bg-gray-100 transition-all hover:scale-105 cursor-pointer ease-in-out duration-300'>
                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                {(handlesubadminsend(customer.id)) ? (
                                    <span className="text-green-600 font-bold">✓</span>
                                ) : (
                                    <input
                                        type="checkbox"
                                        checked={selectedCustomers.includes(customer.id)}
                                        onChange={() => handleCustomerSelection(customer.id)}
                                    />
                                )}
                            </td>
                            <td className="px-4 py-3 text-left border-b border-gray-300">{customer.name}</td>
                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                <select
                                    value={customerAsstYears[customer.id] || selectedAsstYear}
                                    onChange={(e) => {
                                        handleAsstYearChange(customer.id, e.target.value)
                                    }}
                                    className="px-2 py-1 border border-gray-300 rounded text-sm"
                                >
                                    <option value="2023-24">2023-24</option>
                                    <option value="2024-25">2024-25</option>
                                    <option value="2025-26">2025-26</option>
                                </select>
                            </td>
                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                {!handlesubadminsend(customer.id) ? (
                                    <button
                                        onClick={() => openCustomerViewModal(customer)}
                                        className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded-md text-sm mr-2"
                                    >
                                        View Details
                                    </button>
                                ) : (
                                    <div className="relative group inline-block">
                                        <button
                                            className="bg-gray-500 text-white px-3 py-1 rounded-md text-sm mr-2 cursor-help"
                                        >
                                            ITR Applied
                                        </button>
                                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 pb-3 w-72 hidden group-hover:block z-50">
                                            <div className="bg-white border border-gray-200 rounded-xl shadow-2xl p-4 transform transition-all duration-300 ease-out">
                                                <div className="relative">
                                                    <p className="text-gray-700 text-xs leading-relaxed mb-3">
                                                        <span className="font-semibold text-[#7A306D]">Notice:</span> ITR is filled for this year. To see the details regarding the ITR, you need to go to the ITR history.
                                                    </p>
                                                    <button
                                                        onClick={() => window.location.href = '/itr-history'}
                                                        className="w-full bg-[#7A306D] hover:bg-[#95598A] text-white text-[10px] uppercase tracking-wider font-bold py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
                                                    >
                                                        <i className="fas fa-history"></i> View ITR History
                                                    </button>
                                                    <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 border-8 border-transparent border-t-white drop-shadow-md"></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                                <select className="px-2 w-[40%] py-1 border border-gray-300 rounded text-sm">
                                    <option value="">ITR History</option>
                                    {itrs.filter(itr => itr.customer_id === customer.id).map(itr => (
                                        <option key={itr.id} value={itr.id}>
                                            ID: {itr.id} - Status: {itr.status} - {itr.asst_year}
                                        </option>
                                    ))}
                                </select>
                            </td>
                            <td className="px-4 py-3 text-left text-[green] border-b border-gray-300">
                                {customerPaymentStatuses[customer.id]?.some(row => row.paid === 1 && row.asst_year === (customerAsstYears[customer.id] || selectedAsstYear)) ? 'Paid' : ''}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {selectedCustomers.length > 0 && (
                <div className="mt-4 flex justify-end">
                    <button
                        onClick={handleSendToSubadmin}
                        className="bg-green-500 hover:bg-green-600 text-white px-5 py-2 rounded-md"
                    >
                        Send ({selectedCustomers.length})
                    </button>
                </div>
            )}
        </div>
    );
};

export default ItrManagementView;
