    import {React,useState,useEffect} from 'react';
    import { FaSearch } from "react-icons/fa";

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
    useEffect(() => {
        setItrsData(itrs.length > 0 ? itrs[0] : {});
    }, [itrs]);
    console.log(itrsData);
    console.log('itrs',itrs);
    console.log('customers',customers);

    const filteredCustomers = customers.filter(customer =>
        customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (customer.pan_number && customer.pan_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (customer.mobile && customer.mobile.includes(searchQuery))
    ).sort((a, b) => b.id - a.id);

        const handlesubadminsend = (id) => {
            return itrs.some(itr => itr.customer_id === id);
        };

        const handleAgentEditPermission = (customerId) => {
            const itr = itrs.find(itr => itr.customer_id === customerId);
            return itr ? itr.agentedit : false;
        }

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg mb-8">
            <div className="text-xl text-gray-900 mb-5 flex items-center gap-3">
                <i className="fas fa-users"></i>
                Customer Management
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
                        <tr key={customer.id}>
                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                {(handlesubadminsend(customer.id)) ? (
                                    <span className="text-green-600">✓ Send</span>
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
                                    onChange={(e) => handleAsstYearChange(customer.id, e.target.value)}
                                    className="px-2 py-1 border border-gray-300 rounded text-sm"
                                >
                                    <option value="2025-26">2025-26</option>
                                    <option value="2024-25">2024-25</option>
                                    <option value="2023-24">2023-24</option>
                                </select>
                            </td>
                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                <button
                                    onClick={() => openCustomerViewModal(customer)}
                                    className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded-md text-sm mr-2"
                                >
                                    View Details
                                </button>
                                {(handleAgentEditPermission(customer.id)) ? <button
                                    onClick={() => openEditModal(customer)}
                                    className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md text-sm mr-2"
                                >
                                    Edit
                                </button>:<button className='bg-gray-300 text-white border rounded-md text-sm mr-2 px-2 py-1'>Edit</button>}
                                <select className="px-2 py-1 border border-gray-300 rounded text-sm">
                                    <option value="">ITR History</option>
                                    {itrs.filter(itr => itr.customer_id === customer.id).map(itr => (
                                        <option key={itr.id} value={itr.id}>
                                            ID: {itr.id} - Status: {itr.status} - {itr.asst_year}
                                        </option>
                                    ))}
                                </select>
                            </td>
                            <td className="px-4 py-3 text-left text-[green] border-b border-gray-300">
                                {customerPaymentStatuses[customer.id] ? 'Paid' : ''}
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
