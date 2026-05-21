import { useState, useEffect, useCallback } from 'react';
import { processPayment, completeRazorpayPayment } from '../api/payment';
import axios from '../api/axios';

export const usePayment = ({
    walletBalance,
    getWalletBalance,
    setWalletBalance,
    setSelectedCustomers,
    user,
    refreshPaymentStatuses,
    sendCustomers,
    navigate,
    customers,
    customerAsstYears,
    setSuccessModalOpen,
    setSuccessMessage,
    setIsProcessing,
    selectedAsstYear
}) => {
    const [paymentMethod, setPaymentMethod] = useState('wallet');
    const [currentPaymentCustomer, setCurrentPaymentCustomer] = useState(null);
    const [unpaidCustomers, setUnpaidCustomers] = useState([]);
    const [yearswithcustomers, setYearswithcustomers] = useState([]);
    const [currentPaymentIds, setCurrentPaymentIds] = useState([]);
    const [totalFees, setTotalFees] = useState(0);
    const [totalBaseCharges, setTotalBaseCharges] = useState(0);
    const [totalPenalties, setTotalPenalties] = useState(0);
    const [isCalculatingFees, setIsCalculatingFees] = useState(false);

    const calculateTotalFees = useCallback(async () => {
        const customerIds = unpaidCustomers.length > 0 ? unpaidCustomers : (currentPaymentCustomer ? [currentPaymentCustomer.id] : []);
        if (customerIds.length === 0) {
            setTotalFees(0);
            setTotalBaseCharges(0);
            setTotalPenalties(0);
            return;
        }

        setIsCalculatingFees(true);
        let total = 0;
        let baseTotal = 0;
        let penaltyTotal = 0;
        const baseCharge = user.file_charge || 0;

        try {
            for (const id of customerIds) {
                const customer = customers.find(c => c.id === id);
                const asstYear = customerAsstYears[id] || selectedAsstYear;

                baseTotal += baseCharge;

                if (customer && customer.income_slab) {
                    try {
                        const response = await axios.post('/ratecard/check-penalty', {
                            income_slab: customer.income_slab,
                            assessment_year: asstYear
                        });
                        const penalty = parseFloat(response.data.penalty_amount) || 0;
                        penaltyTotal += penalty;
                        total += baseCharge + penalty;
                    } catch (err) {
                        console.error(`Error fetching penalty for customer ${id}:`, err);
                        total += baseCharge; // Fallback to base charge
                    }
                } else {
                    total += baseCharge;
                }
            }
            setTotalFees(total);
            setTotalBaseCharges(baseTotal);
            setTotalPenalties(penaltyTotal);
        } catch (error) {
            console.error("Error calculating total fees:", error);
        } finally {
            setIsCalculatingFees(false);
        }
    }, [unpaidCustomers, currentPaymentCustomer, customers, customerAsstYears, user.file_charge, selectedAsstYear]);

    useEffect(() => {
        calculateTotalFees();
    }, [calculateTotalFees]);

    const handlePaymentSubmit = async (e, closePaymentModal, closeVerificationModal, selectedAsstYear, handleSendToSubadmin) => {
        e.preventDefault();

        if (isCalculatingFees) {
            alert('Still calculating fees, please wait...');
            return;
        }

        const customerIds = unpaidCustomers.length > 0 ? unpaidCustomers : (currentPaymentCustomer ? [currentPaymentCustomer.id] : []);

        if (paymentMethod === 'wallet') {
            if (walletBalance < totalFees) {
                alert(`Insufficient wallet balance. Required: ₹${totalFees}, Available: ₹${walletBalance}`);
                return;
            }
            try {
                setIsProcessing(true);
                setSuccessMessage('Processing wallet payment...');
                setSuccessModalOpen(true);

                const result = await processPayment({
                    customerIds,
                    amount: totalFees,
                    paymentMethod: 'wallet',
                    customerAsstYears,
                    yearswithcustomers
                });

                setSuccessMessage('Payment successful! Refreshing data...');
                if (getWalletBalance) {
                    const walletData = await getWalletBalance();
                    if (setWalletBalance) setWalletBalance(walletData.balance);
                }
                await refreshPaymentStatuses();

                setSuccessMessage('Sending customers to subadmin...');
                const customersWithYears = customerIds.map(id => ({
                    customerId: id,
                    asstYear: customerAsstYears[id] || selectedAsstYear
                }));
                try {
                    await sendCustomers(customersWithYears);
                    setSuccessMessage('Customers sent successfully!');
                    if (setSelectedCustomers) setSelectedCustomers([]);
                } catch (sendError) {
                    console.error("Error sending after wallet payment:", sendError);
                    setSuccessMessage('Payment successful, but failed to send.');
                }

                setSuccessMessage('All processes completed successfully!');
                setIsProcessing(false);

                closePaymentModal();
                setCurrentPaymentCustomer(null);
                setUnpaidCustomers([]);
                setCurrentPaymentIds([]);
                return true;
            } catch (error) {
                console.error("Error processing wallet payment:", error);
                setSuccessModalOpen(false);
                setIsProcessing(false);
                alert(error.response?.data?.message || 'Payment failed by wallet.');
                return false;
            }
        } else if (paymentMethod === 'razorpay') {
            try {
                const result = await processPayment({
                    customerIds,
                    amount: totalFees,
                    paymentMethod: 'razorpay',
                    customerAsstYears,
                    yearswithcustomers,
                    selectedAsstYear
                });
                setCurrentPaymentIds(result.paymentIds);
                const options = {
                    key: result.key,
                    amount: result.amount,
                    currency: result.currency,
                    name: 'ITR Filing Payment',
                    description: 'Payment for ITR Filing',
                    order_id: result.order_id,
                    handler: async function (response) {
                        try {
                            setIsProcessing(true);
                            setSuccessMessage('Verifying Razorpay payment...');
                            setSuccessModalOpen(true);
                            closePaymentModal(); // Close payment modal early for better UX

                            const asstYears = unpaidCustomers.map(id => customerAsstYears[id] || selectedAsstYear);
                            await completeRazorpayPayment(
                                result.paymentIds,
                                response.razorpay_payment_id,
                                asstYears,
                                response.razorpay_order_id,
                                response.razorpay_signature
                            );

                            setSuccessMessage('Payment verified! Refreshing wallet...');
                            if (getWalletBalance) {
                                const walletData = await getWalletBalance();
                                setWalletBalance(walletData.balance);
                            }
                            await refreshPaymentStatuses();

                            if (unpaidCustomers.length > 0) {
                                setSuccessMessage('Sending customers to subadmin...');
                                const customersWithYears = unpaidCustomers.map(id => ({
                                    customerId: id,
                                    asstYear: customerAsstYears[id] || selectedAsstYear
                                }));
                                try {
                                    const sendResult = await sendCustomers(customersWithYears, response.razorpay_order_id);
                                    setSuccessMessage('Customers sent successfully!');
                                    if (setSelectedCustomers) setSelectedCustomers([]);
                                } catch (sendError) {
                                    console.error("Error sending after payment:", sendError);
                                    setSuccessMessage('Payment successful, but failed to send.');
                                }
                            }

                            setSuccessMessage('Process finished successfully.');
                            setIsProcessing(false);
                            setCurrentPaymentCustomer(null);
                            setUnpaidCustomers([]);
                            setCurrentPaymentIds([]);
                            // navigate('/itr-application'); // Keep it on the same page as requested
                        } catch (error) {
                            console.error("Error completing Razorpay payment:", error);
                            setIsProcessing(false);
                            setSuccessMessage('Payment verification failed.');
                            // alert('Payment verification failed.');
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
                return false; // Return false to prevent Home.js from calling handleSendToSubadmin prematurely
            } catch (error) {
                console.error("Error initiating Razorpay payment:", error);
                alert('Failed to initiate payment.');
                return false;
            }
        }
    };

    return {
        paymentAmount: totalFees,
        totalFees,
        totalBaseCharges,
        totalPenalties,
        isCalculatingFees,
        paymentMethod,
        setPaymentMethod,
        currentPaymentCustomer,
        setCurrentPaymentCustomer,
        unpaidCustomers,
        setUnpaidCustomers,
        yearswithcustomers,
        setYearswithcustomers,
        currentPaymentIds,
        handlePaymentSubmit
    };
};
