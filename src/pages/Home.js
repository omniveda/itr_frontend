import React, { useContext, useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { getCustomers, updateCustomer, sendCustomersToSubadmin } from '../api/customer';
import { getITRs, updateITR } from '../api/itr';
import { getPaymentHistory, processPayment, completeRazorpayPayment, getWalletBalance, checkPaymentStatus } from '../api/payment';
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
    const [selectedAsstYear, setSelectedAsstYear] = useState('2024-25');
    const [customerViewModalOpen, setCustomerViewModalOpen] = useState(false);
    const [customerViewData, setCustomerViewData] = useState({});
    const [customerAsstYears, setCustomerAsstYears] = useState({});
    const [paymentHistory, setPaymentHistory] = useState([]);
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);
    const [paymentAmount] = useState(1500);
    const [paymentMethod, setPaymentMethod] = useState('wallet');
    const [walletBalance, setWalletBalance] = useState(0);
    const [currentPaymentCustomer, setCurrentPaymentCustomer] = useState(null);
    const [unpaidCustomers, setUnpaidCustomers] = useState([]);
    const [currentPaymentIds, setCurrentPaymentIds] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [previewFile, setPreviewFile] = useState('');
    const [previewType, setPreviewType] = useState('');
    const [itrAttachments, setItrAttachments] = useState([]);
    const [customerPaymentStatuses, setCustomerPaymentStatuses] = useState({});
    const [verificationModalOpen, setVerificationModalOpen] = useState(false);
    const [detailsChecked, setDetailsChecked] = useState(false);
    const user = JSON.parse(localStorage.getItem('user')) || {};

    useEffect(() => {
        const fetchData = async () => {
            try {
                const customersData = await getCustomers();
                setCustomers(customersData);
                const itrsData = await getITRs();
                setItrs(itrsData);
                const walletData = await getWalletBalance();
                setWalletBalance(walletData.balance);
                // Fetch payment statuses for all customers
                const statuses = {};
                for (const customer of customersData) {
                    try {
                        const { hasPaid } = await checkPaymentStatus(customer.id);
                        statuses[customer.id] = hasPaid;
                    } catch (error) {
                        console.error("Error checking payment status:", error);
                        statuses[customer.id] = false; // default to false
                    }
                }
                setCustomerPaymentStatuses(statuses);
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
        const { name, value, files } = e.target;
        if (files) {
            setEditFormData(prev => ({ ...prev, [name]: files[0] }));
        } else {
            setEditFormData(prev => ({ ...prev, [name]: value }));
        }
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

    const openItrViewModal = async (itr) => {
        setItrViewData(itr);
        setItrViewModalOpen(true);
        // Fetch customer data to get attachments
        try {
            const customersData = await getCustomers();
            const customer = customersData.find(c => c.id === itr.customer_id);
            if (customer) {
                setItrAttachments([
                    customer.attachments_1,
                    customer.attachments_2,
                    customer.attachments_3,
                    customer.attachments_4,
                    customer.attachments_5
                ].filter(att => att)); // Filter out null/empty attachments
            }
        } catch (error) {
            console.error("Error fetching customer attachments:", error);
        }
    };

    const closeItrViewModal = () => {
        setItrViewModalOpen(false);
        setItrViewData({});
        setItrAttachments([]); // Clear attachments when closing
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
        // Check payment status for selected customers
        const unpaidCustomers = [];
        for (const customerId of selectedCustomers) {
            try {
                const { hasPaid } = await checkPaymentStatus(customerId);
                if (!hasPaid) {
                    unpaidCustomers.push(customerId);
                }
            } catch (error) {
                console.error("Error checking payment status:", error);
            }
        }
        if (unpaidCustomers.length > 0) {
            setUnpaidCustomers(unpaidCustomers);
            setCurrentPaymentCustomer(null); // For multiple, we don't set a single customer
            openVerificationModal();
            return;
        }
        try {
            const customersWithYears = selectedCustomers.map(customerId => ({
                customerId,
                asstYear: customerAsstYears[customerId] || selectedAsstYear
            }));
            const result = await sendCustomersToSubadmin(customersWithYears);
            alert(result.message);
            setSelectedCustomers([]);
            // Refresh customers and itrs to update sent status
            const customersData = await getCustomers();
            setCustomers(customersData);
            const itrsData = await getITRs();
            setItrs(itrsData);
        } catch (error) {
            console.error("Error sending customers to subadmin:", error);
            alert('Failed to send customers to subadmin.');
        }
    };

    const openCustomerViewModal = (customer) => {
        setCustomerViewData(customer);
        setCustomerViewModalOpen(true);
    };

    const closeCustomerViewModal = () => {
        setCustomerViewModalOpen(false);
        setCustomerViewData({});
    };

    const handleAsstYearChange = (customerId, asstYear) => {
        setCustomerAsstYears(prev => ({ ...prev, [customerId]: asstYear }));
    };

    const openPaymentModal = () => {
        setPaymentModalOpen(true);
    };

    const closePaymentModal = () => {
        setPaymentModalOpen(false);
        closeVerificationModal();
    };

    const openVerificationModal = () => {
        setVerificationModalOpen(true);
        setDetailsChecked(false);
    };

    const closeVerificationModal = () => {
        setVerificationModalOpen(false);
    };

    const handleVerificationSubmit = () => {
        if (detailsChecked) {
            openPaymentModal();
        }
    };

    const handlePaymentSubmit = async (e) => {
        e.preventDefault();
        const customerIds = unpaidCustomers.length > 0 ? unpaidCustomers : (currentPaymentCustomer ? [currentPaymentCustomer.id] : []);
        const totalAmount = paymentAmount * customerIds.length;
        if (paymentMethod === 'wallet') {
            if (walletBalance < totalAmount) {
                alert('Insufficient wallet balance.');
                return;
            }
            try {
                const result = await processPayment({ customerIds, amount: totalAmount, paymentMethod: 'wallet' });
                alert(result.message);
                const walletData = await getWalletBalance();
                setWalletBalance(walletData.balance);
                // Refresh payment statuses
                const statuses = {};
                for (const customer of customers) {
                    try {
                        const { hasPaid } = await checkPaymentStatus(customer.id);
                        statuses[customer.id] = hasPaid;
                    } catch (error) {
                        console.error("Error checking payment status:", error);
                        statuses[customer.id] = false;
                    }
                }
                setCustomerPaymentStatuses(statuses);
                closePaymentModal();
                setCurrentPaymentCustomer(null);
                setUnpaidCustomers([]);
                setCurrentPaymentIds([]);
            } catch (error) {
                console.error("Error processing wallet payment:", error);
                alert('Payment failed.');
            }
        } else if (paymentMethod === 'razorpay') {
            try {
                const result = await processPayment({ customerIds, amount: totalAmount, paymentMethod: 'razorpay' });
                setCurrentPaymentIds(result.paymentIds);
                // Assuming result contains order details for Razorpay
                const options = {
                    key: result.key,
                    amount: result.amount,
                    currency: result.currency,
                    name: 'ITR Filing Payment',
                    description: 'Payment for ITR Filing',
                    order_id: result.order_id,
                    handler: async function (response) {
                        try {
                            const asstYears = unpaidCustomers.map(id => customerAsstYears[id] || selectedAsstYear);
                            await completeRazorpayPayment({ paymentIds: currentPaymentIds, razorpayPaymentId: response.razorpay_payment_id, asstYears });
                            alert('Payment successful!');
                            const walletData = await getWalletBalance();
                            setWalletBalance(walletData.balance);
                            // Refresh payment statuses
                            const statuses = {};
                            for (const customer of customers) {
                                try {
                                    const { hasPaid } = await checkPaymentStatus(customer.id);
                                    statuses[customer.id] = hasPaid;
                                } catch (error) {
                                    console.error("Error checking payment status:", error);
                                    statuses[customer.id] = false;
                                }
                            }
                            setCustomerPaymentStatuses(statuses);
                            // After payment, send paid customers to subadmin
                            if (unpaidCustomers.length > 0) {
                                const customersWithYears = unpaidCustomers.map(id => ({ customerId: id, asstYear: customerAsstYears[id] || selectedAsstYear }));
                                try {
                                    const sendResult = await sendCustomersToSubadmin(customersWithYears);
                                    alert(sendResult.message);
                                    const customersData = await getCustomers();
                                    setCustomers(customersData);
                                    const itrsData = await getITRs();
                                    setItrs(itrsData);
                                    setSelectedCustomers([]);
                                } catch (sendError) {
                                    console.error("Error sending after payment:", sendError);
                                    alert('Payment successful, but failed to send.');
                                }
                            }
                            closePaymentModal();
                            setCurrentPaymentCustomer(null);
                            setUnpaidCustomers([]);
                            setCurrentPaymentIds([]);
                        } catch (error) {
                            console.error("Error completing Razorpay payment:", error);
                            alert('Payment verification failed.');
                        }
                    },
                    prefill: {
                        name: user.name,
                        email: user.email,
                        contact: user.mobile,
                    },
                    theme: {
                        color: '#3399cc',
                    },
                };
                const rzp = new window.Razorpay(options);
                rzp.open();
            } catch (error) {
                console.error("Error initiating Razorpay payment:", error);
                alert('Failed to initiate payment.');
            }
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
                                    <div className="text-gray-600 text-sm mb-3">Wallet Balance</div>
                                    <button
                                        onClick={openPaymentModal}
                                        className="bg-gradient-to-br from-blue-500 to-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:shadow-lg transition-shadow duration-300"
                                    >
                                        Pay Now
                                    </button>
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
                                    </div>
                                    {view === 'customers' && (
                                        <div>
                                            <div className="text-xl text-gray-900 mb-5 flex items-center gap-3">
                                                <i className="fas fa-users"></i>
                                                Customer Management
                                            </div>
                                            <div className="flex gap-3 mb-5">
                                                <input type="text" className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-sm" placeholder="Search by PAN, Mobile, Name..." />
                                                <select
                                                    value={selectedAsstYear}
                                                    onChange={(e) => setSelectedAsstYear(e.target.value)}
                                                    className="px-4 py-3 border border-gray-300 rounded-lg text-sm"
                                                >
                                                    <option value="2025-26">2025-26</option>
                                                    <option value="2024-25">2024-25</option>
                                                    <option value="2023-24">2023-24</option>
                                                </select>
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
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Customer Name</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Assessment Year</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Actions</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Paid</th>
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
                                                                {customer.edit ? <button
                                                                    onClick={() => openEditModal(customer)}
                                                                    className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md text-sm mr-2"
                                                                >
                                                                    Edit 1
                                                                </button>:<button className='bg-gray-300 text-white border rounded-md text-sm mr-2 px-2 py-1'>Edit</button>}
                                                                <select
                                                                    className="px-2 py-1 border border-gray-300 rounded text-sm"
                                                                    onChange={(e) => {
                                                                        if (e.target.value) {
                                                                            const selectedItr = itrs.find(itr => itr.id == e.target.value);
                                                                            if (selectedItr) openItrViewModal(selectedItr);
                                                                        }
                                                                    }}
                                                                >
                                                                    <option value="">ITR History</option>
                                                                    {itrs.filter(itr => itr.customer_id === customer.id).map(itr => (
                                                                        <option key={itr.id} value={itr.id}>
                                                                            ID: {itr.id} - Status: {itr.status} - {itr.asst_year}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            </td>
                                                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                                                {customerPaymentStatuses[customer.id] ? 'Yes' : 'No'}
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
                                    )}
                                </div>
                            </div>
                        </>
                    )}

                    {activeView === 'itr' && (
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
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Customer Name</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Assessment Year</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Actions</th>
                                                        <th className="px-4 py-3 text-left border-b border-gray-300 bg-gray-100 text-gray-900 font-semibold">Paid</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {customers.map((customer) => (
                                                        <tr key={customer.id}>
                                                            <td className="px-4 py-3 text-left border-b border-gray-300">
                                                                {customer.subadmin_send ? (
                                                                    <span className="text-green-600">✓ Done</span>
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
                                                                {customer.edit ? <button
                                                                    onClick={() => openEditModal(customer)}
                                                                    className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md text-sm mr-2"
                                                                >
                                                                    Edit 2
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
                                                            <td className="px-4 py-3 text-left border-b text-[green] border-gray-300">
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
                    )}

                    {/* {activeView === 'customer' && (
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
                    )} */}

                    {editModalOpen && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                            <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-full overflow-auto">
                                <h2 className="text-2xl font-semibold mb-4">Edit Customer</h2>
                                <form onSubmit={handleEditSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {Object.keys(editFormData).map((key) => {
                                        if (key === 'id' || key === 'agent_id') return null;
                                        if (key.startsWith('attachments_')) {
                                            return (
                                                <div key={key} className="md:col-span-2">
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">{key.replace(/_/g, ' ')}</label>
                                                    {editFormData[key] ? (
                                                        <div className="flex items-center gap-3 p-3 border border-gray-300 rounded-md bg-gray-50">
                                                            <i className="fas fa-file text-gray-600"></i>
                                                            <span className="flex-1 text-sm text-gray-700">{editFormData[key] instanceof File ? editFormData[key].name : editFormData[key]}</span>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    const fileType = editFormData[key].toLowerCase().includes('.pdf') ? 'pdf' : 'image';
                                                                    setPreviewFile(editFormData[key]);
                                                                    setPreviewType(fileType);
                                                                    setShowModal(true);
                                                                }}
                                                                className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md text-sm"
                                                            >
                                                                View
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setEditFormData(prev => ({ ...prev, [key]: null }))}
                                                                className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded-md text-sm"
                                                            >
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <input
                                                            type="file"
                                                            name={key}
                                                            onChange={handleEditChange}
                                                            accept=".pdf,.jpg,.jpeg,.png"
                                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                        />
                                                    )}
                                                </div>
                                            );
                                        }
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

                    {customerViewModalOpen && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                            <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-full overflow-auto">
                                <h2 className="text-2xl font-semibold mb-4">View Customer Details</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {Object.keys(customerViewData).filter(key => !key.includes('attachment')).map((key) => {
                                        if (key === 'id' || key === 'agent_id') return null;
                                        return (
                                            <div key={key}>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">{key.replace(/_/g, ' ')}</label>
                                                <input
                                                    type="text"
                                                    value={customerViewData[key] || ''}
                                                    disabled
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                                                />
                                            </div>
                                        );
                                    })}
                                </div>
                                {customerViewData.attachments_1 || customerViewData.attachments_2 || customerViewData.attachments_3 || customerViewData.attachments_4 || customerViewData.attachments_5 ? (
                                    <div className="mt-6">
                                        <h3 className="text-lg font-semibold mb-4">Customer Attachments</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {[
                                                customerViewData.attachments_1,
                                                customerViewData.attachments_2,
                                                customerViewData.attachments_3,
                                                customerViewData.attachments_4,
                                                customerViewData.attachments_5
                                            ].map((attachment, index) => attachment && (
                                                <div key={index} className="flex items-center gap-3 p-3 border border-gray-300 rounded-md bg-gray-50">
                                                    <i className="fas fa-file text-gray-600"></i>
                                                    <span className="flex-1 text-sm text-gray-700">Attachment {index + 1}</span>
                                                    <button
                                                        onClick={() => {
                                                            const fileType = attachment.toLowerCase().includes('.pdf') ? 'pdf' : 'image';
                                                            setPreviewFile(attachment);
                                                            setPreviewType(fileType);
                                                            setShowModal(true);
                                                        }}
                                                        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md text-sm"
                                                    >
                                                        View
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ) : null}
                                <div className="flex justify-end mt-4 gap-4">
                                    {customerViewData.edit ? (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                openEditModal(customerViewData);
                                                closeCustomerViewModal();
                                            }}
                                            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                                        >
                                            Edit
                                        </button>
                                    ) : (
                                        <span>0</span>
                                    )}
                                    <button
                                        type="button"
                                        onClick={closeCustomerViewModal}
                                        className="px-4 py-2 bg-gray-300 rounded-md hover:bg-gray-400"
                                    >
                                        Close
                                    </button>
                                </div>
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
                                {itrAttachments.length > 0 && (
                                    <div className="mt-6">
                                        <h3 className="text-lg font-semibold mb-4">Customer Attachments</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {itrAttachments.map((attachment, index) => (
                                                <div key={index} className="flex items-center gap-3 p-3 border border-gray-300 rounded-md bg-gray-50">
                                                    <i className="fas fa-file text-gray-600"></i>
                                                    <span className="flex-1 text-sm text-gray-700">Attachment {index + 1}</span>
                                                    <button
                                                        onClick={() => {
                                                            const fileType = attachment.toLowerCase().includes('.pdf') ? 'pdf' : 'image';
                                                            setPreviewFile(attachment);
                                                            setPreviewType(fileType);
                                                            setShowModal(true);
                                                        }}
                                                        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md text-sm"
                                                    >
                                                        View
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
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

                    {verificationModalOpen && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                            <div className="bg-white rounded-lg p-6 w-full max-w-md">
                                <h2 className="text-2xl font-semibold mb-4">Verify Details</h2>
                                <p className="mb-4 text-gray-600">Please verify the customer details before proceeding to payment.</p>
                                <div className="mb-4">
                                    <label className="flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={detailsChecked}
                                            onChange={(e) => setDetailsChecked(e.target.checked)}
                                            className="mr-2"
                                        />
                                        I have verified all the details
                                    </label>
                                </div>
                                <div className="flex justify-end gap-4">
                                    <button
                                        type="button"
                                        onClick={closeVerificationModal}
                                        className="px-4 py-2 bg-gray-300 rounded-md hover:bg-gray-400"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleVerificationSubmit}
                                        disabled={!detailsChecked}
                                        className={`px-4 py-2 rounded-md ${detailsChecked ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
                                    >
                                        Proceed to Payment
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {paymentModalOpen && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                            <div className="bg-white rounded-lg p-6 w-full max-w-md">
                                <h2 className="text-2xl font-semibold mb-4">Make Payment</h2>
                                {currentPaymentCustomer && <p className="mb-4 text-gray-600">Paying for: {currentPaymentCustomer.name}</p>}
                                <form onSubmit={handlePaymentSubmit}>
                                    <div className="mb-4">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Payment Amount</label>
                                        <input
                                            type="text"
                                            value={`₹ ${paymentAmount * (unpaidCustomers.length || 1)}`}
                                            disabled
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                                        />
                                    </div>
                                    <div className="mb-4">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
                                        <select
                                            value={paymentMethod}
                                            onChange={(e) => setPaymentMethod(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="wallet">Wallet (Balance: ₹ {walletBalance})</option>
                                            <option value="razorpay">Razorpay</option>
                                        </select>
                                    </div>
                                    <div className="flex justify-end gap-4">
                                        <button
                                            type="button"
                                            onClick={closePaymentModal}
                                            className="px-4 py-2 bg-gray-300 rounded-md hover:bg-gray-400"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                                        >
                                            Pay Now
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                    {showModal && (
                        <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50">
                            <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-full overflow-auto">
                                <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-2xl font-semibold">Document Preview</h2>
                                    <button
                                        onClick={() => setShowModal(false)}
                                        className="text-gray-500 hover:text-gray-700 text-2xl"
                                    >
                                        &times;
                                    </button>
                                </div>
                                <div className="flex justify-center">
                                    {previewType === 'pdf' ? (
                                        <iframe
                                            src={`http://localhost:3000/uploads/${previewFile}`}
                                            width="100%"
                                            height="600px"
                                            title="PDF Preview"
                                            className="border border-gray-300 rounded"
                                        ></iframe>
                                    ) : (
                                        <img
                                            src={`http://localhost:3000/uploads/${previewFile}`}
                                            alt="Document Preview"
                                            className="max-w-full max-h-96 object-contain"
                                        />
                                    )}
                                </div>
                                <div className="flex justify-end mt-4">
                                    <button
                                        onClick={() => setShowModal(false)}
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
