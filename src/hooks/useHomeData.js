import { useState, useEffect } from 'react';
import { getCustomers, updateCustomer, sendCustomersToSubadmin } from '../api/customer';
import { getITRs, updateITR } from '../api/itr';
import { getWalletBalance, checkPaymentStatus } from '../api/payment';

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
            // Fetch payment statuses for all customers
            const statuses = {};

            for (const customer of customersData) {
                try {
                    const result = await checkPaymentStatus(customer.id);
                    const paymentRow = result?.paymentRows || [];
                    console.log("paymentRow", paymentRow);
                    statuses[customer.id] = paymentRow.map(row => ({
                        paid: row.paid,
                        asst_year: row.asst_year
                    }));


                    // console.log("paymentRow:", paymentRow);
                    // console.log("Statuses:", statuses);

                } catch (error) {
                    console.error("Error checking payment status:", error);

                    statuses[customer.id] = [];
                }
            }
            console.log("statuses", statuses);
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

    const sendCustomers = async (customersWithYears) => {
        const result = await sendCustomersToSubadmin(customersWithYears);
        // Refresh data after sending
        const customersData = await getCustomers();
        setCustomers(customersData);
        const itrsData = await getITRs();
        setItrs(itrsData);
        return result;
    };

    const refreshPaymentStatuses = async () => {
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
