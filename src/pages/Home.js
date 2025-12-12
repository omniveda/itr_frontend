import React, { useContext, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import { useHomeData } from '../hooks/useHomeData';
import { useModalState } from '../hooks/useModalState';
import { CiWallet } from "react-icons/ci";
import { usePayment } from '../hooks/usePayment';
import { checkUnpaidCustomers } from '../services/paymentService';
import { updateCustomer, getCustomers, sendCustomersToSubadmin } from '../api/customer';
import { updateITR, getITRs } from '../api/itr';
import { checkPaymentStatus } from '../api/payment';
import DashboardView from '../components/views/DashboardView';
import ItrManagementView from '../components/views/ItrManagementView';
import EditCustomerModal from '../components/modals/EditCustomerModal';
import EditItrModal from '../components/modals/EditItrModal';
import ViewCustomerModal from '../components/modals/ViewCustomerModal';
import ViewItrModal from '../components/modals/ViewItrModal';
import PaymentModal from '../components/modals/PaymentModal';
import VerificationModal from '../components/modals/VerificationModal';
import DocumentPreviewModal from '../components/modals/DocumentPreviewModal';

export default function Home(){
    const { logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();
    const activeView = location.pathname === '/' ? 'dashboard' : location.pathname === '/itr-application' ? 'itr' : location.pathname === '/customer' ? 'customer' : 'dashboard';
    const [view, setView] = useState('customers');
    const [selectedCustomers, setSelectedCustomers] = useState([]);
    const [selectedAsstYear, setSelectedAsstYear] = useState('2025-26');
    const [customerAsstYears, setCustomerAsstYears] = useState({});
    const [itrAttachments, setItrAttachments] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [previewFile, setPreviewFile] = useState('');
    const [previewType, setPreviewType] = useState('');
    const user = JSON.parse(localStorage.getItem('user')) || {};

    // Custom hooks
    const {
        customers,
        itrs,
        setCustomers,
        setItrs,
        walletBalance,
        setWalletBalance,
        customerPaymentStatuses,
        setCustomerPaymentStatuses,
        loading,
        updateCustomerData,
        updateITRData,
        sendCustomers,
        refreshPaymentStatuses,
        fetchData
    } = useHomeData();

    const {
        editModalOpen,
        setEditModalOpen,
        editFormData,
        setEditFormData,
        itrEditModalOpen,
        setItrEditModalOpen,
        itrEditFormData,
        setItrEditFormData,
        itrViewModalOpen,
        setItrViewModalOpen,
        itrViewData,
        setItrViewData,
        customerViewModalOpen,
        setCustomerViewModalOpen,
        customerViewData,
        setCustomerViewData,
        paymentModalOpen,
        setPaymentModalOpen,
        verificationModalOpen,
        setVerificationModalOpen,
        detailsChecked,
        setDetailsChecked
    } = useModalState();

    const {
        paymentAmount,
        paymentMethod,
        setPaymentMethod,
        currentPaymentCustomer,
        setCurrentPaymentCustomer,
        unpaidCustomers,
        setUnpaidCustomers,
        setYearswithcustomers,
        currentPaymentIds,
        handlePaymentSubmit
    } = usePayment(walletBalance, setWalletBalance, refreshPaymentStatuses, sendCustomers, user, navigate);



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
            await updateCustomerData(editFormData.id, editFormData);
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
            await updateITRData(itrEditFormData.id, itrEditFormData);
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
        const yearswithcustomers=[];
        for (const customerId of selectedCustomers) {
        try {
            // 1. Get the selected assessment year for this customer
            const asstYear = customerAsstYears[customerId] || selectedAsstYear;

            // 2. Fetch ALL payment rows for this customer
            const result = await checkPaymentStatus(customerId);
            const paymentRows = result?.paymentRows || [];

            // 3. Check if any payment matches this exact selected year
            const paidForThisYear =
                paymentRows.some(row => row.asst_year === asstYear && row.paid === 1);

            if (!paidForThisYear) {
                unpaidCustomers.push(customerId);
                yearswithcustomers.push(asstYear);
            }

        } catch (error) {
            console.error("Error checking payment status:", error);
            unpaidCustomers.push(customerId); // treat error as unpaid
        }
    }
        if (unpaidCustomers.length > 0) {
            setUnpaidCustomers(unpaidCustomers);
            setYearswithcustomers(yearswithcustomers)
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
            alert('Send customers to subadmin.');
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

    const handlePaymentSubmitWrapper = (e) => {
        return handlePaymentSubmit(e, closePaymentModal, closeVerificationModal, customers, selectedCustomers, customerAsstYears, selectedAsstYear);
    };



    return(
        <div className=" bg-purple-100
        min-h-screen p-5">
            <div className=" flex">
                {/* Navbar component */}
                <div>
                    <Navbar />
                </div>
                <div className="flex-1 ml-64">
                    <div className="bg-white flex p-5 gap-2 rounded-xl shadow-lg mb-2">
                        <h4 className="text-3xl font-semibold text-gray-900 mb-2">Agent Dashboard</h4>
                        <div className="bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                    <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                    <div className="text-white text-sm">Total ITR</div>
                    <div className="text-3xl font-bold text-white mb-1">{itrs.length}</div>
                </div>
                <div className=" px-2 bg-[#AF83A7] flex items-center gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-users"></i></div>
                    <div className="text-white text-sm">Total Customers</div>
                    <div className="text-3xl font-bold text-white mb-1">{customers.length}</div>
                </div>
                <div className="bg-[#AF83A7] flex items-center px-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-exclamation-triangle"></i></div>
                    <div className="text-white text-sm">Due Customers (FY 2024-25)</div>
                    <div className="text-3xl font-bold text-white mb-1">{customers.length - itrs.length}</div>
                </div>
                    </div>

                    {/* {activeView === 'dashboard' && (
                        <DashboardView
                            itrs={itrs}
                            customers={customers}
                            walletBalance={walletBalance}
                            user={user}
                            openPaymentModal={openPaymentModal}
                        />
                    )} */}

                    {activeView === 'itr' && (
                        <ItrManagementView
                            customers={customers}
                            itrs={itrs}
                            user={user}
                            openPaymentModal={openPaymentModal}
                            walletBalance={walletBalance}
                            selectedCustomers={selectedCustomers}
                            handleCustomerSelection={handleCustomerSelection}
                            customerAsstYears={customerAsstYears}
                            handleAsstYearChange={handleAsstYearChange}
                            selectedAsstYear={selectedAsstYear}
                            openCustomerViewModal={openCustomerViewModal}
                            openEditModal={openEditModal}
                            customerPaymentStatuses={customerPaymentStatuses}
                            handleSendToSubadmin={handleSendToSubadmin}
                        />
                    )}

                    

                    <EditCustomerModal
                        isOpen={editModalOpen}
                        onClose={closeEditModal}
                        editFormData={editFormData}
                        handleEditChange={handleEditChange}
                        handleEditSubmit={handleEditSubmit}
                        setPreviewFile={setPreviewFile}
                        setPreviewType={setPreviewType}
                        setShowModal={setShowModal}
                    />

                    <EditItrModal
                        isOpen={itrEditModalOpen}
                        onClose={closeItrEditModal}
                        itrEditFormData={itrEditFormData}
                        handleItrEditChange={handleItrEditChange}
                        handleItrEditSubmit={handleItrEditSubmit}
                    />

                    <ViewCustomerModal
                        isOpen={customerViewModalOpen}
                        onClose={closeCustomerViewModal}
                        customerViewData={customerViewData}
                        openEditModal={openEditModal}
                        closeCustomerViewModal={closeCustomerViewModal}
                        setPreviewFile={setPreviewFile}
                        setPreviewType={setPreviewType}
                        setShowModal={setShowModal}
                    />

                    <ViewItrModal
                        isOpen={itrViewModalOpen}
                        onClose={closeItrViewModal}
                        itrViewData={itrViewData}
                        itrAttachments={itrAttachments}
                        setPreviewFile={setPreviewFile}
                        setPreviewType={setPreviewType}
                        setShowModal={setShowModal}
                    />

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

                    <PaymentModal
                        isOpen={paymentModalOpen}
                        onClose={closePaymentModal}
                        user={user}
                        paymentAmount={paymentAmount}
                        unpaidCustomers={unpaidCustomers}
                        currentPaymentCustomer={currentPaymentCustomer}
                        paymentMethod={paymentMethod}
                        setPaymentMethod={setPaymentMethod}
                        walletBalance={walletBalance}
                        handlePaymentSubmit={handlePaymentSubmitWrapper}
                    />

                    <DocumentPreviewModal
                        isOpen={showModal}
                        onClose={() => setShowModal(false)}
                        previewFile={previewFile}
                        previewType={previewType}
                    />
                </div>

                    
                </div>
            </div>
        
    );
}
