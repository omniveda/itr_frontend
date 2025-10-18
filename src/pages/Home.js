import React, { useContext, useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { getCustomers, updateCustomer, sendCustomersToSubadmin } from '../api/customer';
import { getITRs, updateITR } from '../api/itr';
import Navbar from '../components/Navbar';

export default function Home(){
    const { logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();
    const activeView = location.pathname === '/' ? 'dashboard' : location.pathname === '/itr-application' ? 'itr' : location.pathname === '/customer' ? 'customer' : 'dashboard';
    const [view, setView] = useState('customers');
    const [customers, setCustomers] = useState([]);
    const [itrs, setItrs] = useState([]);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [editFormData, setEditFormData] = useState({});
    const [itrEditModalOpen, setItrEditModalOpen] = useState(false);
    const [itrEditFormData, setItrEditFormData] = useState({});
    const [itrViewModalOpen, setItrViewModalOpen] = useState(false);
    const [itrViewData, setItrViewData] = useState({});
    const [selectedCustomers, setSelectedCustomers] = useState([]);
    const [sentCustomerIds, setSentCustomerIds] = useState([]);
    const user = JSON.parse(localStorage.getItem('user')) || {};

    useEffect(() => {
        const fetchData = async () => {
            try {
                const customersData = await getCustomers();
                setCustomers(customersData);
                const itrsData = await getITRs();
                setItrs(itrsData);
            } catch (error) {
                console.error("Error fetching data:", error);
            }
        };
        fetchData();
    }, []);

    const openEditModal = (customer) => {
        setEditFormData(customer);
        setEditModalOpen(true);
    };

    const closeEditModal = () => {
        setEditModalOpen(false);
        setEditFormData({});
    };

    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        try {
            await updateCustomer(editFormData.id, editFormData);
            const customersData = await getCustomers();
            setCustomers(customersData);
            closeEditModal();
            alert('Customer updated successfully!');
        } catch (error) {
            console.error("Error updating customer:", error);
        }
    };

    const openItrEditModal = (itr) => {
        setItrEditFormData(itr);
        setItrEditModalOpen(true);
    };

    const closeItrEditModal = () => {
        setItrEditModalOpen(false);
        setItrEditFormData({});
    };

    const openItrViewModal = (itr) => {
        setItrViewData(itr);
        setItrViewModalOpen(true);
    };

    const closeItrViewModal = () => {
        setItrViewModalOpen(false);
        setItrViewData({});
    };

    const handleItrEditChange = (e) => {
        const { name, value } = e.target;
        setItrEditFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleItrEditSubmit = async (e) => {
        e.preventDefault();
        try {
            await updateITR(itrEditFormData.id, itrEditFormData);
            const itrsData = await getITRs();
            setItrs(itrsData);
            closeItrEditModal();
            alert('ITR updated successfully!');
        } catch (error) {
            console.error("Error updating ITR:", error);
        }
    };

    const handleCustomerSelection = (customerId) => {
        setSelectedCustomers(prev =>
            prev.includes(customerId)
                ? prev.filter(id => id !== customerId)
                : [...prev, customerId]
        );
    };

    const handleSendToSubadmin = async () => {
        if (selectedCustomers.length === 0) {
            alert('Please select at least one customer to send.');
            return;
        }
        try {
            const result = await sendCustomersToSubadmin(selectedCustomers);
            alert(result.message);
            setSelectedCustomers([]);
            // Refresh customers to update sent status if needed
            const customersData = await getCustomers();
            setCustomers(customersData);
        } catch (error) {
            console.error("Error sending customers to subadmin:", error);
            alert('Failed to send customers to subadmin.');
        }
    };

    return(
        <div className=" bg-purple-100
        min-h-screen p-5">
            <div className="max-w-7xl mx-auto flex">
                {/* Navbar component */}
                <div>
                    <Navbar />
                </div>
                <div className="flex-1 ml-64">
                    <div className="bg-white p-5 rounded-xl shadow-lg mb-8">
                        <h4 className="text-3xl font-semibold text-gray-900 mb-2">Agent Dashboard</h4>
                    </div>

                    {activeView === 'dashboard' && (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                                <div className="bg-white p-6 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                                    <div className="text-3xl font-bold text-gray-900 mb-1">{itrs.length}</div>
                                    <div className="text-gray-600 text-sm">Total ITR (Last 30 days)</div>
                                </div>
                                <div className="bg-white p-6 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-wallet"></i></div>
                                    <div className="text-3xl font-bold text-gray-900 mb-1">₹ {user.wbalance}</div>
                                    <div className="text-gray-600 text-sm">Wallet Balance</div>
                                </div>
                                <div className="bg-white p-6 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-users"></i></div>
                                    <div className="text-3xl font-bold text-gray-900 mb-1">{customers.length}</div>
                                    <div className="text-gray-600 text-sm">Total Customers</div>
                                </div>
                                <div className="bg-white p-6 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-exclamation-triangle"></i></div>
                                    <div className="text-3xl font-bold text-gray-900 mb-1">12</div>
                                    <div className="text-gray-600 text-sm">Due Customers (FY 2024-25)</div>
                                </div>
                            </div>
                            <div className="grid grid-cols-5 gap-6 mb-8">
                                <div className="bg-white p-6 rounded-xl col-span-5 shadow-lg">
                                    <div className="flex gap-4 mb-5">
                                        <button
                                            className="px-5 py-3 rounded-lg bg-purple-800 text-white cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg"
                                            onClick={() => setView('customers')}
                                        >
                                            Customers
                                        </button>
                                        <button
                                            className="px-5 py-3 rounded-lg bg-gradient-to-br from-green-500 to-teal-600 text-white cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg"
                                            onClick={() => setView('itr')}
                                        >
                                            ITR Applications
                                        </button>
                                    </div>
                                    {view === 'customers' && (
                                        <div>
                                            <div className="text-xl text-gray-900 mb-5 flex items-center gap-3">
                                                <i className="fas fa-users"></i>
                                                Customer Management
                                            </div>
                                            <div className="flex gap-3 mb-5">
                                                <input type="text" className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-sm" placeholder="Search by PAN, Mobile, Name..." />
                                                <button className="bg-gradient-to-br from-blue-500 to-purple-600 text-white px-5 py-3 rounded-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg"><i className="fas fa-search"></i></button>
                                            </div>
                                            <table className="w-full border-collapse mt-4">
                                                <thead>
                                                    <tr>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">
                                                            <input
                                                                type="checkbox"
                                                                onChange={(e) => {
                                                                    const selectableCustomers = customers.filter(c => !c.subadmin_send);
                                                                    if (e.target.checked) {
                                                                        setSelectedCustomers(selectableCustomers.map(c => c.id));
                                                                    } else {
                                                                        setSelectedCustomers([]);
                                                                    }
                                                                }}
                                                                checked={selectedCustomers.length === customers.filter(c => !c.subadmin_send).length && customers.filter(c => !c.subadmin_send).length > 0}
                                                            />
                                                        </th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Customer</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">PAN</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Mobile</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Email</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Status</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Sent to Subadmin</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {customers.map((customer) => (
                                                        <tr key={customer.id}>
                                                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                                                {customer.subadmin_send ? (
                                                                    <span className="text-green-600">✓</span>
                                                                ) : (
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={selectedCustomers.includes(customer.id)}
                                                                        onChange={() => handleCustomerSelection(customer.id)}
                                                                    />
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3 text-left border-b border-gray-300">{customer.name}</td>
                                                            <td className="px-4 py-3 text-left border-b border-gray-300">{customer.pan_number}</td>
                                                            <td className="px-4 py-3 text-left border-b border-gray-300">{customer.mobile_no}</td>
                                                            <td className="px-4 py-3 text-left border-b border-gray-300">{customer.mail_id}</td>
                                                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                                                    customer.status === 'Active' ? 'bg-green-100 text-green-800' :
                                                                    customer.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                                                                    'bg-gray-100 text-gray-800'
                                                                }`}>
                                                                    {customer.status || 'Unknown'}
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                                                {customer.subadmin_send ? 'Yes' : 'No'}
                                                            </td>
                                                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                                                <button
                                                                    onClick={() => openEditModal(customer)}
                                                                    className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md text-sm"
                                                                >
                                                                    Edit
                                                                </button>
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
                                                        Send to Subadmin ({selectedCustomers.length})
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                    {view === 'itr' && (
                                        <div>
                                            <div className="text-xl text-gray-900 mb-5 flex items-center gap-3">
                                                <i className="fas fa-history"></i>
                                                Recent ITR Applications
                                            </div>
                                            <div className="flex gap-3 mb-5">
                                                <input type="text" className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-sm" placeholder="Search by PAN, Mobile, Name..." />
                                                <button className="bg-gradient-to-br from-blue-500 to-purple-600 text-white px-5 py-3 rounded-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg"><i className="fas fa-search"></i></button>
                                            </div>
                                            <table className="w-full border-collapse mt-4">
                                                <thead>
                                                    <tr>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Customer</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">PAN</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">FY</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Status</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Date</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {itrs.map((itr) => (
                                                        <tr key={itr.id}>
                                                            <td className="px-4 py-3 text-left border-b border-gray-300">{itr.name}</td>
                                                            <td className="px-4 py-3 text-left border-b border-gray-300">{itr.pan_number}</td>
                                                            <td className="px-4 py-3 text-left border-b border-gray-300">{itr.asst_year}</td>
                                                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                                                    itr.status === 'Completed' ? 'bg-green-100 text-green-800' :
                                                                    itr.status === 'In Progress' ? 'bg-blue-100 text-blue-800' :
                                                                    'bg-yellow-100 text-yellow-800'
                                                                }`}>
                                                                    {itr.status}
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-3 text-left border-b border-gray-300">{new Date(itr.updated_at).toLocaleDateString()}</td>
                                                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                                                {itr.agentedit ? (
                                                                    <button
                                                                        onClick={() => openItrEditModal(itr)}
                                                                        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md text-sm"
                                                                    >
                                                                        Edit
                                                                    </button>
                                                                ) : (
                                                                    <button
                                                                        onClick={() => openItrViewModal(itr)}
                                                                        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md text-sm"
                                                                    >
                                                                        View
                                                                    </button>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </>
                    )}

                    {activeView === 'itr' && (
                        <div className="bg-white p-6 rounded-xl shadow-lg mb-8">
                            <div className="text-xl text-gray-900 mb-5 flex items-center gap-3">
                                <i className="fas fa-history"></i>
                                Recent ITR Applications
                            </div>
                            <div className="flex gap-3 mb-5">
                                <input type="text" className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-sm" placeholder="Search by PAN, Mobile, Name..." />
                                <button className="bg-gradient-to-br from-blue-500 to-purple-600 text-white px-5 py-3 rounded-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg"><i className="fas fa-search"></i></button>
                            </div>
                            <table className="w-full border-collapse mt-4">
                                <thead>
                                    <tr>
                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Customer</th>
                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">PAN</th>
                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">FY</th>
                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Status</th>
                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Date</th>
                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {itrs.map((itr) => (
                                        <tr key={itr.id}>
                                            <td className="px-4 py-3 text-left border-b border-gray-300">{itr.name}</td>
                                            <td className="px-4 py-3 text-left border-b border-gray-300">{itr.pan_number}</td>
                                            <td className="px-4 py-3 text-left border-b border-gray-300">{itr.asst_year}</td>
                                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                                    itr.status === 'Completed' ? 'bg-green-100 text-green-800' :
                                                    itr.status === 'In Progress' ? 'bg-blue-100 text-blue-800' :
                                                    'bg-yellow-100 text-yellow-800'
                                                }`}>
                                                    {itr.status}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-left border-b border-gray-300">{new Date(itr.updated_at).toLocaleDateString()}</td>
                                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                                {itr.agentedit ? (
                                                    <button
                                                        onClick={() => openItrEditModal(itr)}
                                                        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md text-sm"
                                                    >
                                                        Edit
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => openItrViewModal(itr)}
                                                        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md text-sm"
                                                    >
                                                        View
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {activeView === 'customer' && (
                        <div className="bg-white p-6 rounded-xl shadow-lg mb-8">
                            <div className="text-xl text-gray-900 mb-5 flex items-center gap-3">
                                <i className="fas fa-users"></i>
                                Customer Management
                            </div>
                            <div className="flex gap-3 mb-5">
                                <input type="text" className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-sm" placeholder="Search by PAN, Mobile, Name..." />
                                <button className="bg-gradient-to-br from-blue-500 to-purple-600 text-white px-5 py-3 rounded-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg"><i className="fas fa-search"></i></button>
                            </div>
                            <table className="w-full border-collapse mt-4">
                                <thead>
                                    <tr>
                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Customer</th>
                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">PAN</th>
                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Mobile</th>
                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Email</th>
                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Status</th>
                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {customers.map((customer) => (
                                        <tr key={customer.id}>
                                            <td className="px-4 py-3 text-left border-b border-gray-300">{customer.name}</td>
                                            <td className="px-4 py-3 text-left border-b border-gray-300">{customer.pan_number}</td>
                                            <td className="px-4 py-3 text-left border-b border-gray-300">{customer.mobile_no}</td>
                                            <td className="px-4 py-3 text-left border-b border-gray-300">{customer.mail_id}</td>
                                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                                    customer.status === 'Active' ? 'bg-green-100 text-green-800' :
                                                    customer.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                                                    'bg-gray-100 text-gray-800'
                                                }`}>
                                                    {customer.status || 'Unknown'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                                <button
                                                    onClick={() => openEditModal(customer)}
                                                    className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md text-sm"
                                                >
                                                    Edit
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {editModalOpen && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                            <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-full overflow-auto">
                                <h2 className="text-2xl font-semibold mb-4">Edit Customer</h2>
                                <form onSubmit={handleEditSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {Object.keys(editFormData).map((key) => {
                                        if (key === 'id' || key === 'agent_id') return null;
                                        return (
                                            <div key={key}>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">{key.replace(/_/g, ' ')}</label>
                                                <input
                                                    type={key.includes('password') ? 'password' : 'text'}
                                                    name={key}
                                                    value={editFormData[key] || ''}
                                                    onChange={handleEditChange}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                />
                                            </div>
                                        );
                                    })}
                                    <div className="md:col-span-2 flex justify-end gap-4 mt-4">
                                        <button
                                            type="button"
                                            onClick={closeEditModal}
                                            className="px-4 py-2 bg-gray-300 rounded-md hover:bg-gray-400"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                                        >
                                            Save Changes
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                    {itrEditModalOpen && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                            <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-full overflow-auto">
                                <h2 className="text-2xl font-semibold mb-4">Edit ITR</h2>
                                <form onSubmit={handleItrEditSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {Object.keys(itrEditFormData).map((key) => {
                                        if (key === 'id' || key === 'agent_id' || key === 'customer_id' || key === 'created_at' || key === 'updated_at') return null;
                                        return (
                                            <div key={key}>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">{key.replace(/_/g, ' ')}</label>
                                                <input
                                                    type={key.includes('password') ? 'password' : 'text'}
                                                    name={key}
                                                    value={itrEditFormData[key] || ''}
                                                    onChange={handleItrEditChange}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                />
                                            </div>
                                        );
                                    })}
                                    <div className="md:col-span-2 flex justify-end gap-4 mt-4">
                                        <button
                                            type="button"
                                            onClick={closeItrEditModal}
                                            className="px-4 py-2 bg-gray-300 rounded-md hover:bg-gray-400"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                                        >
                                            Save Changes
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                    {itrViewModalOpen && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                            <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-full overflow-auto">
                                <h2 className="text-2xl font-semibold mb-4">View ITR Details</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {Object.keys(itrViewData).map((key) => {
                                        if (key === 'id' || key === 'agent_id' || key === 'customer_id' || key === 'created_at' || key === 'updated_at') return null;
                                        return (
                                            <div key={key}>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">{key.replace(/_/g, ' ')}</label>
                                                <input
                                                    type="text"
                                                    value={itrViewData[key] || ''}
                                                    disabled
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                                                />
                                            </div>
                                        );
                                    })}
                                </div>
                                <div className="flex justify-end mt-4">
                                    <button
                                        type="button"
                                        onClick={closeItrViewModal}
                                        className="px-4 py-2 bg-gray-300 rounded-md hover:bg-gray-400"
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                    
                </div>
            </div>
        
    );
}
