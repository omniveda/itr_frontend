import { useState, useEffect } from 'react';
import { getCustomers, updateCustomer, sendCustomersToSubadmin } from '../api/customer';
import { getITRs, updateITR } from '../api/itr';
import { getWalletBalance } from '../api/payment';

export const useHomeData = () => {
    const [customers, setCustomers] = useState([]);
    const [itrs, setItrs] = useState([]);
    const [walletBalance, setWalletBalance] = useState(0);
    const [customerPaymentStatuses, setCustomerPaymentStatuses] = useState({});
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        try {
            setLoading(true);
            const customersData = await getCustomers();
            setCustomers(customersData);
            const itrsData = await getITRs();
            setItrs(itrsData);
            const walletData = await getWalletBalance();
            setWalletBalance(walletData.balance);
            const statuses = {};
            customersData.forEach(customer => {
                const history = customer.payment_history || '';
                statuses[customer.id] = history.split(',').filter(Boolean).map(item => {
                    const [asst_year, paid] = item.split(':');
                    return { asst_year, paid: parseInt(paid) };
                });
            });
            setCustomerPaymentStatuses(statuses);
        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            setLoading(false);
        }
    };

    const updateCustomerData = async (id, data) => {
        await updateCustomer(id, data);
        const customersData = await getCustomers();
        setCustomers(customersData);
    };

    const updateITRData = async (id, data) => {
        await updateITR(id, data);
        const itrsData = await getITRs();
        setItrs(itrsData);
    };

    const sendCustomers = async (customersWithYears, razorpayOrderId) => {
        const result = await sendCustomersToSubadmin(customersWithYears, razorpayOrderId);
        // Refresh data after sending
        const customersData = await getCustomers();
        setCustomers(customersData);
        const itrsData = await getITRs();
        setItrs(itrsData);
        return result;
    };

    const refreshPaymentStatuses = async () => {
        try {
            const customersData = await getCustomers();
            const statuses = {};
            customersData.forEach(customer => {
                const history = customer.payment_history || '';
                statuses[customer.id] = history.split(',').filter(Boolean).map(item => {
                    const [asst_year, paid] = item.split(':');
                    return { asst_year, paid: parseInt(paid) };
                });
            });
            setCustomerPaymentStatuses(statuses);
        } catch (error) {
            console.error("Error refreshing payment statuses:", error);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    return {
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
    };
};
