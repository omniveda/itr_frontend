import { useState } from 'react';
import { processPayment, completeRazorpayPayment } from '../api/payment';

export const usePayment = (walletBalance,getWalletBalance, setWalletBalance, setSelectedCustomers, user, refreshPaymentStatuses, sendCustomers, navigate) => {
    const [paymentAmount] = useState(1500);
    const [paymentMethod, setPaymentMethod] = useState('wallet');
    const [currentPaymentCustomer, setCurrentPaymentCustomer] = useState(null);
    const [unpaidCustomers, setUnpaidCustomers] = useState([]);
    const [currentPaymentIds, setCurrentPaymentIds] = useState([]);

    const handlePaymentSubmit = async (e, closePaymentModal, closeVerificationModal, customers, selectedCustomers, customerAsstYears, selectedAsstYear) => {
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
                await refreshPaymentStatuses();
                closePaymentModal();
                setCurrentPaymentCustomer(null);
                setUnpaidCustomers([]);
                setCurrentPaymentIds([]);
                navigate('/itr-application');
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
                            await refreshPaymentStatuses();
                            // After payment, send paid customers to subadmin
                            if (unpaidCustomers.length > 0) {
                                const customersWithYears = unpaidCustomers.map(id => ({ customerId: id, asstYear: customerAsstYears[id] || selectedAsstYear }));
                                try {
                                    const sendResult = await sendCustomers(customersWithYears);
                                    alert(sendResult.message);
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
                            navigate('/itr-application');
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

    return {
        paymentAmount,
        paymentMethod,
        setPaymentMethod,
        currentPaymentCustomer,
        setCurrentPaymentCustomer,
        unpaidCustomers,
        setUnpaidCustomers,
        currentPaymentIds,
        handlePaymentSubmit
    };
};
