import { checkPaymentStatus } from '../api/payment';

export const checkUnpaidCustomers = async (selectedCustomers) => {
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
    return unpaidCustomers;
};
