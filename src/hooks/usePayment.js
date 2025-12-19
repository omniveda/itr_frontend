import { useState } from 'react';
import { processPayment, completeRazorpayPayment } from '../api/payment';

export const usePayment = (walletBalance, getWalletBalance, setWalletBalance, setSelectedCustomers, user, refreshPaymentStatuses, sendCustomers, navigate) => {
    const [paymentAmount] = useState(user.file_charge);
    const [paymentMethod, setPaymentMethod] = useState('wallet');
    const [currentPaymentCustomer, setCurrentPaymentCustomer] = useState(null);
    const [unpaidCustomers, setUnpaidCustomers] = useState([]);
    const [yearswithcustomers, setYearswithcustomers] = useState([]);
    const [currentPaymentIds, setCurrentPaymentIds] = useState([]);

    const handlePaymentSubmit = async (e, closePaymentModal, closeVerificationModal, customers, selectedCustomers, customerAsstYears, selectedAsstYear) => {
        e.preventDefault();
        console.log("unpaid customers", unpaidCustomers);
        console.log("yearswithcustomers", yearswithcustomers);
        const customerIds = unpaidCustomers.length > 0 ? unpaidCustomers : (currentPaymentCustomer ? [currentPaymentCustomer.id] : []);
        console.log("unpaidCustomers", unpaidCustomers);
        console.log("customerIds", customerIds);
        let totalAmount = 0;
        // let totalFees = 0;
        Object.keys(customerAsstYears).forEach(key => {
            if (customerAsstYears[key] === "2023-24") {
                totalAmount += paymentAmount + 200;
            } else if (customerAsstYears[key] === "2024-25") {
                totalAmount += paymentAmount + 100;
            } else if (customerAsstYears[key] === "2025-26") {
                totalAmount += paymentAmount;
            }
        });
        if (paymentMethod === 'wallet') {
            if (walletBalance < totalAmount) {
                alert('Insufficient wallet balance.');
                return;
            }
            try {
                const result = await processPayment({ customerIds, amount: totalAmount, paymentMethod: 'wallet', customerAsstYears, yearswithcustomers });
                // Removed unnecessary call to payForITR
                console.log("asstYear", customerAsstYears);
                alert(result.message);
                const walletData = await getWalletBalance();
                console.log("wallet data", walletData);
                // setWalletBalance(walletData.balance);
                // Refresh payment statuses
                console.log("setwalletbalance)");
                await refreshPaymentStatuses();
                console.log("after refresh payment status");
                closePaymentModal();
                console.log("close payment modal");
                setCurrentPaymentCustomer(null);
                console.log("set current payemnt customer");
                setUnpaidCustomers([]);
                console.log("set unpaidcustomers");
                setCurrentPaymentIds([]);
                console.log("setcurrentpaymentids");
                return true;
            } catch (error) {
                console.error("Error processing wallet payment:", error);
                alert('Payment failed by wallet.');
                return false;
            }
        } else if (paymentMethod === 'razorpay') {
            try {
                const result = await processPayment({ customerIds, amount: totalAmount, paymentMethod: 'razorpay', customerAsstYears });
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
                return true;
            } catch (error) {
                console.error("Error initiating Razorpay payment:", error);
                alert('Failed to initiate payment.');
                return false;
            }
        }
    };

    return {
        paymentAmount,
        paymentMethod,
        setPaymentMethod,
        currentPaymentCustomer,
        getWalletBalance,
        setCurrentPaymentCustomer,
        unpaidCustomers,
        setUnpaidCustomers,
        yearswithcustomers,
        setYearswithcustomers,
        currentPaymentIds,
        handlePaymentSubmit
    };
};
