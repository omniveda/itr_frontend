import React, { useState, useEffect } from 'react';
import { FaSearch } from "react-icons/fa";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { FaFileDownload } from "react-icons/fa";
import { CiCircleInfo } from "react-icons/ci";

const ItrManagementView = ({
    customers,
    itrs,
    selectedCustomers,
    setSelectedCustomers,
    handleCustomerSelection,
    customerAsstYears,
    handleAsstYearChange,
    selectedAsstYear,
    setSelectedAsstYear,
    openCustomerViewModal,
    openEditModal,
    customerPaymentStatuses,
    handleSendToSubadmin
}) => {
    const [itrsData, setItrsData] = useState({});
    const [searchQuery, setSearchQuery] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [filterType, setFilterType] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState('');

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
        console.log("itr length", itrs.length);
        console.log("customer length", customers.length);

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
        setItrsData(itrs.length > 0 ? itrs[0] : {});
    }, [itrs]);
    console.log(itrsData);
    // console.log('itrs',itrs);
    // console.log('customers',customers);

    // Separate base filtering (Search + Status) from Type filtering (All/Renewal/Filled)
    const baseFilteredCustomers = customers.filter(customer => {
        const matchesSearch = customer.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (customer.pan_number?.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (customer.mobile_no && customer.mobile_no.includes(searchQuery));

        if (!matchesSearch) return false;

        if (statusFilter === 'paid') {
            const isPaid = customerPaymentStatuses[customer.id]?.some(row =>
                row.paid === 1 && row.asst_year === (customerAsstYears?.[customer.id] || selectedAsstYear)
            );
            if (!isPaid) return false;
        } else if (statusFilter === 'not_paid') {
            const isPaid = customerPaymentStatuses[customer.id]?.some(row =>
                row.paid === 1 && row.asst_year === (customerAsstYears?.[customer.id] || selectedAsstYear)
            );
            if (isPaid) return false;
        }

        return true;
    });

    // 2. Filtered ITRs matching search + status
    const baseFilteredItrs = itrs.filter(itr => {
        if (itr.asst_year !== selectedAsstYear) return false;

        const customer = customers.find(c => c.id === itr.customer_id);

        if (customer) {
            const matchesSearch = customer.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (customer.pan_number?.toLowerCase().includes(searchQuery.toLowerCase())) ||
                (customer.mobile_no && customer.mobile_no.includes(searchQuery));
            if (!matchesSearch) return false;

            if (statusFilter === 'paid') {
                const isPaid = customerPaymentStatuses[customer.id]?.some(row => row.paid === 1 && row.asst_year === (customerAsstYears?.[customer.id] || selectedAsstYear));
                if (!isPaid) return false;
            } else if (statusFilter === 'not_paid') {
                const isPaid = customerPaymentStatuses[customer.id]?.some(row => row.paid === 1 && row.asst_year === (customerAsstYears?.[customer.id] || selectedAsstYear));
                if (isPaid) return false;
            }
        } else {
            const name = (itr.customer_name || "").toLowerCase();
            const pan = (itr.customer_pan || "").toLowerCase();
            const mobile = (itr.customer_mobile_no || "");

            const matchesSearch = name.includes(searchQuery.toLowerCase()) ||
                pan.includes(searchQuery.toLowerCase()) ||
                mobile.includes(searchQuery);

            if (!matchesSearch) return false;
            if (statusFilter === 'paid') return false;
        }

        return true;
    });

    // 3. Renewal Candidates (Due)
    const renewalCustomers = baseFilteredCustomers.filter(c =>
        !itrs.some(itr => itr.customer_id === c.id && itr.asst_year === (customerAsstYears?.[c.id] || selectedAsstYear))
    );

    const allCount = baseFilteredCustomers.length;
    const filledCount = baseFilteredItrs.length;
    const renewalCount = renewalCustomers.length;

    // Use current logic to populate displayItems for sorting/pagination
    let displayItems = [];
    if (filterType === 'filled') {
        displayItems = baseFilteredItrs.map(itr => ({
            ...itr,
            type: 'itr',
            name: itr.customer_name || customers.find(c => c.id === itr.customer_id)?.name,
            pan_number: itr.customer_pan || customers.find(c => c.id === itr.customer_id)?.pan_number,
            mobile_no: itr.customer_mobile_no || customers.find(c => c.id === itr.customer_id)?.mobile_no,
            id: `itr-${itr.id}`
        }));
    } else if (filterType === 'due') {
        displayItems = renewalCustomers.map(c => ({ ...c, type: 'customer' }));
    } else {
        displayItems = baseFilteredCustomers.map(c => ({ ...c, type: 'customer' }));
    }

    const sortedDisplayItems = displayItems.sort((a, b) => {
        const idA = typeof a.id === 'string' ? parseInt(a.id.split('-')[1]) : a.id;
        const idB = typeof b.id === 'string' ? parseInt(b.id.split('-')[1]) : b.id;
        return idB - idA;
    });

    const handlesubadminsend = (id) => {
        const currentYear = (customerAsstYears && customerAsstYears[id]) ? customerAsstYears[id] : selectedAsstYear;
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
            return !itrs.some(itr => itr.customer_id === customer.id && itr.asst_year === selectedAsstYear);
        });

        const doc = new jsPDF();

        // Title
        doc.setFontSize(18);
        doc.text(`Due Customers List - ${selectedAsstYear}`, 14, 22);
        doc.setFontSize(11);
        doc.setTextColor(100);

        // Table
        const tableColumn = ["No", "Name", "Mobile", "PAN Number"];
        const tableRows = [];

        dueCustomers.forEach((customer, index) => {
            const customerData = [
                index + 1,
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
        <div className="bg-white lg:p-6 rounded-xl shadow-lg">
            <div className="sticky top-16 bg-white z-20 py-4 -mx-4 px-4 sm:-mx-6 sm:px-6 shadow-sm mb-6 flex flex-col gap-4">
                <div className="text-xl text-gray-900 flex flex-col md:flex-row md:items-center gap-3">
                    <div className="flex items-center gap-2 mb-2 md:mb-0">
                        <i className="fas fa-users"></i>
                        Customer Management
                    </div>
                    <div className="flex flex-wrap gap-3 md:ml-auto">
                        <div
                            onClick={() => {
                                setFilterType('all');
                                setCurrentPage(1);
                            }}
                            className={`p-2 flex-grow md:flex-grow-0 flex items-center justify-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:translate-y-1 ${filterType === 'all' ? 'bg-[#AF83A7] ring-2 ring-white' : 'bg-[#7A306D] hover:bg-[#95598A]'
                                }`}
                        >
                            <div className="text-white text-sm">All Customers ({allCount})</div>
                        </div>
                        <div
                            onClick={() => {
                                setFilterType('due');
                                setCurrentPage(1);
                            }}
                            className={`p-2 flex-grow md:flex-grow-0 flex items-center justify-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out ring-2 ring-yellow-500 hover:translate-y-1 ${filterType === 'due' ? 'bg-yellow-500 ring-2 ring-white' : 'bg-yellow-600 hover:bg-yellow-700'
                                }`}
                        >
                            <div className="text-white text-sm">Renewal ({renewalCount})</div>
                            <div onClick={handleDownloadDueCustomers} className="bg-red-500 hover:bg-red-600 px-2 border-2 border-white py-1 rounded text-xs text-white transition-colors hover:scale-110 cursor-pointer"><FaFileDownload /></div>
                        </div>
                        <div
                            onClick={() => {
                                setFilterType('filled');
                                setCurrentPage(1);
                            }}
                            className={`p-2 flex-grow md:flex-grow-0 flex items-center justify-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ring-2 ring-blue-500 ease-in-out hover:translate-y-1 ${filterType === 'filled' ? 'bg-blue-600 ring-2 ring-white' : 'bg-blue-600 hover:bg-blue-700'
                                }`}
                        >
                            <div className="text-white text-sm">Filled ({filledCount})</div>
                        </div>
                    </div>
                </div>
                <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
                    <div className="flex items-center gap-4 flex-wrap">
                        <div className="flex items-center gap-2">
                            <label className="text-sm font-semibold text-gray-700 whitespace-nowrap">Assessment Year:</label>
                            <select
                                value={selectedAsstYear}
                                onChange={(e) => setSelectedAsstYear(e.target.value)}
                                className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-[#7A306D]/20 outline-none"
                            >
                                <option value="2023-24">2023-24</option>
                                <option value="2024-25">2024-25</option>
                                <option value="2025-26">2025-26</option>
                                <option value="2026-27">2026-27</option>
                            </select>
                        </div>
                        <div className="flex items-center gap-2">
                            <label className="text-sm font-semibold text-gray-700 whitespace-nowrap">Status:</label>
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-[#7A306D]/20 outline-none"
                            >
                                <option value="">All</option>
                                <option value="paid">Paid</option>
                                <option value="not_paid">Not Paid</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <input
                            type="text"
                            className="flex-1 w-full md:w-64 px-4 py-3 border border-gray-300 rounded-lg text-sm"
                            placeholder="Search by PAN, Mobile, Name..."
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    setSearchQuery(searchInput);
                                    setCurrentPage(1);
                                }
                            }}
                        />
                        <button
                            onClick={() => {
                                setSearchQuery(searchInput);
                                setCurrentPage(1);
                            }}
                            className="bg-[#7A306D] text-white px-5 py-3 rounded-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg"
                        >
                            <FaSearch />
                        </button>
                    </div>
                </div>
            </div>
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto custom-scrollbar border rounded-xl border-gray-100">
                <table className="w-full border-collapse whitespace-nowrap">
                    <thead className="sticky top-0 z-10 shadow-sm bg-gray-100">
                        <tr className="bg-gray-100 font-bold border-b border-gray-200">
                            <th className="px-4 py-3 text-left bg-gray-100 text-gray-900 font-semibold min-w-[40px]">
                                <input
                                    type="checkbox"
                                    onChange={(e) => {
                                        const selectableItems = sortedDisplayItems.filter(item => {
                                            const customerId = item.type === 'itr' ? item.customer_id : item.id;
                                            const customer = item.type === 'itr' ? customers.find(c => c.id === item.customer_id) : item;
                                            return !customer?.subadmin_send;
                                        });
                                        if (e.target.checked) {
                                            setSelectedCustomers(prev => [...new Set([...prev, ...selectableItems.map(item => item.type === 'itr' ? item.customer_id : item.id)])]);
                                        } else {
                                            setSelectedCustomers(prev => prev.filter(id => !selectableItems.some(item => (item.type === 'itr' ? item.customer_id : item.id) === id)));
                                        }
                                    }}
                                    checked={sortedDisplayItems.length > 0 && sortedDisplayItems.every(item => {
                                        const customerId = item.type === 'itr' ? item.customer_id : item.id;
                                        const customer = item.type === 'itr' ? customers.find(c => c.id === item.customer_id) : item;
                                        return customer?.subadmin_send || selectedCustomers.includes(customerId);
                                    })}
                                />
                            </th>
                            {/* <th className="px-4 py-3 text-left bg-gray-100 text-gray-900 font-semibold min-w-[120px]">Created At</th> */}
                            <th className="px-4 py-3 text-left bg-gray-100 text-gray-900 font-semibold min-w-[150px]">Customer Name</th>
                            <th className="px-4 py-3 text-left bg-gray-100 text-gray-900 font-semibold min-w-[120px]">PAN Number</th>
                            <th className="px-4 py-3 text-left bg-gray-100 text-gray-900 font-semibold min-w-[120px]">Assessment Year</th>
                            <th className="px-4 py-3 text-left bg-gray-100 text-gray-900 font-semibold min-w-[120px]">Mobile No.</th>
                            <th className="px-4 py-3 text-left bg-gray-100 text-gray-900 font-semibold min-w-[80px]">Status</th>
                            <th className="px-4 py-3 text-left bg-gray-100 text-gray-900 font-semibold min-w-[80px]">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sortedDisplayItems
                            .slice((currentPage - 1) * 10, currentPage * 10)
                            .map((item) => {
                                const isItr = item.type === 'itr';
                                const customerId = isItr ? item.customer_id : item.id;
                                const customer = isItr ? customers.find(c => c.id === item.customer_id) : item;
                                const currentYear = (customerAsstYears && customerAsstYears[customerId]) ? customerAsstYears[customerId] : selectedAsstYear;
                                const currentItr = isItr ? item : itrs.find(itr => itr.customer_id === customerId && itr.asst_year === currentYear);

                                if (!customer) return null;

                                return (
                                    <tr key={item.id} className='hover:bg-gray-100 transition-all cursor-pointer ease-in-out duration-200'>
                                        <td className="px-4 py-3 text-left border-b border-gray-300">
                                            {(() => {
                                                if (currentItr) {
                                                    return currentItr.status === "Unavailable" ? (
                                                        <span className="text-red-500 font-bold text-xs uppercase">Contact Office</span>
                                                    ) : (
                                                        <span className="text-green-600 font-bold">✓</span>
                                                    );
                                                }
                                                return (
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedCustomers.includes(customerId)}
                                                        onChange={() => handleCustomerSelection(customerId)}
                                                        className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                                                    />
                                                );
                                            })()}
                                        </td>
                                        <td className="px-4 py-3 text-left border-b border-gray-300" title={item.name}>{item.name?.length > 10 ? item.name.substring(0, 10) + "..." : item.name} <span className="text-xs text-gray-500 cursor-pointer" onClick={() => openCustomerViewModal(customer)}><CiCircleInfo className="w-4 h-4 inline" /></span></td>
                                        <td className="px-4 py-3 text-left border-b border-gray-300">{item.pan_number || "N/A"}</td>
                                        <td className="px-4 py-3 text-left border-b border-gray-300">
                                            {isItr ? item.asst_year : currentYear}
                                        </td>
                                        <td className="px-4 py-3 text-left border-b border-gray-300">{item.mobile_no || "N/A"}</td>
                                        <td className="px-4 py-3 text-left text-white border-b border-gray-300">
                                            {customerPaymentStatuses[customer.id]?.some(row => row.paid === 1 && row.asst_year === (customerAsstYears[customer.id] || selectedAsstYear)) ? <p className="bg-green-500 inline-block px-2 rounded-2xl">Paid</p> : <p className="bg-red-400 inline-block px-2 rounded-2xl">Not Paid</p>}
                                        </td>
                                        <td className="px-4 py-3 text-left border-b border-gray-300">
                                            <div className="flex flex-col md:flex-row gap-2">
                                                {!handlesubadminsend(customerId) ? (
                                                    <button
                                                        onClick={() => openCustomerViewModal(customer)}
                                                        className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded-md text-sm whitespace-nowrap"
                                                    >
                                                        View Details
                                                    </button>
                                                ) : (
                                                    <div className="relative group inline-block hover:z-[100]">
                                                        <button
                                                            className="bg-gray-500 text-white px-3 py-1 rounded-md text-sm cursor-help whitespace-nowrap"
                                                        >
                                                            ITR Applied
                                                        </button>
                                                        <div className="absolute top-full left-1/4 -translate-x-1/2 pt-3 w-72 hidden group-hover:block z-50">
                                                            <div className="bg-white border border-gray-200 rounded-xl shadow-2xl p-4 transform transition-all duration-300 ease-out">
                                                                <div className="relative">
                                                                    <p className="text-gray-700 text-xs leading-relaxed mb-3 whitespace-normal">
                                                                        <span className="font-semibold text-[#7A306D]">Notice:</span> ITR is filled for this year. To see the details regarding the ITR, you need to go to the ITR history.
                                                                    </p>
                                                                    <button
                                                                        onClick={() => window.location.href = '/itr-history'}
                                                                        className="w-full bg-[#7A306D] hover:bg-[#95598A] text-white text-[10px] uppercase tracking-wider font-bold py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
                                                                    >
                                                                        <i className="fas fa-history"></i> View ITR History
                                                                    </button>
                                                                    <div className="absolute -top-5 left-1/2 -translate-x-1/2 border-8 border-transparent border-b-white drop-shadow-md"></div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                    </tbody>
                </table>
            </div >

            {/* Eye-catchy Pagination Controls */}
            < div className="px-4 py-8 flex items-center justify-between border-t border-gray-50 bg-gray-50/30 mt-6 rounded-b-lg" >
                <div className="flex-1 flex justify-between sm:hidden">
                    <button
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-4 py-2 border border-gray-200 text-xs font-black uppercase tracking-widest rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
                    >
                        Prev
                    </button>
                    <button
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(sortedDisplayItems.length / 10)))}
                        disabled={currentPage === Math.ceil(sortedDisplayItems.length / 10) || sortedDisplayItems.length === 0}
                        className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-200 text-xs font-black uppercase tracking-widest rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
                    >
                        Next
                    </button>
                </div>
                <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                    <div>
                        <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">
                            Showing <span className="text-indigo-600">{(currentPage - 1) * 10 + 1}</span> - <span className="text-indigo-600">{Math.min(currentPage * 10, sortedDisplayItems.length)}</span> of{' '}
                            <span className="text-gray-900">{sortedDisplayItems.length}</span> results
                        </p>
                    </div>
                    <nav className="relative z-0 inline-flex gap-1" aria-label="Pagination">
                        <button
                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                            disabled={currentPage === 1}
                            className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-500 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                        >
                            <i className="fas fa-chevron-left text-xs"></i>
                        </button>

                        {getPaginationRange(currentPage, Math.ceil(sortedDisplayItems.length / 10)).map((page, index) => (
                            <button
                                key={index}
                                onClick={() => typeof page === 'number' && setCurrentPage(page)}
                                className={`relative inline-flex items-center px-4 py-2 rounded-xl text-xs font-black tracking-widest transition-all duration-300 min-w-[42px] justify-center ${currentPage === page
                                    ? 'z-10 bg-indigo-600 text-white shadow-lg shadow-indigo-200 scale-110'
                                    : page === '...'
                                        ? 'text-gray-400 cursor-default'
                                        : 'bg-white border border-gray-200 text-gray-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 shadow-sm active:scale-90'
                                    }`}
                            >
                                {page}
                            </button>
                        ))}

                        <button
                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(sortedDisplayItems.length / 10)))}
                            disabled={currentPage === Math.ceil(sortedDisplayItems.length / 10) || sortedDisplayItems.length === 0}
                            className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-500 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                        >
                            <i className="fas fa-chevron-right text-xs"></i>
                        </button>
                    </nav>
                </div>
            </div >
            {
                selectedCustomers.length > 0 && (
                    <div className="mt-4 flex justify-end">
                        <button
                            onClick={handleSendToSubadmin}
                            className="bg-green-500 hover:bg-green-600 text-white px-5 py-2 rounded-md"
                        >
                            Send ({selectedCustomers.length})
                        </button>
                    </div>
                )
            }
        </div >
    );
};

export default ItrManagementView;
