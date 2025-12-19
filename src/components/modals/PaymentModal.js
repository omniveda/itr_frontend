import React from 'react';

const PaymentModal = ({
    isOpen,
    onClose,
    user,
    paymentAmount,
    unpaidCustomers,
    currentPaymentCustomer,
    customerAsstYears,
    paymentMethod,
    setPaymentMethod,
    walletBalance,
    handlePaymentSubmit
}) => {
    if (!isOpen) return null;
    console.log("Selected Assistant Year ",customerAsstYears);
    //{5: '2023-24', 21: '2023-24'}

    const totalFeesCalculation = () =>{
        let totalFees = 0;
        Object.keys(customerAsstYears).forEach(key => {
            if(customerAsstYears[key]==="2023-24"){
                totalFees+=user.file_charge+200;
            }else if(customerAsstYears[key]==="2024-25"){
                totalFees+=user.file_charge+100;
            }else if(customerAsstYears[key]==="2025-26"){
                totalFees+=user.file_charge;
            }
        });
        return totalFees;
    }



    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
                <h2 className="text-2xl font-semibold mb-4">Make Payment</h2>
                {currentPaymentCustomer && <p className="mb-4 text-gray-600">Paying for: {currentPaymentCustomer.name}</p>}
                <form onSubmit={handlePaymentSubmit}>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Payment Amount</label>
                        <input
                            type="text"
                            value={`₹ ${totalFeesCalculation()}`}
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
                            onClick={onClose}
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
    );
};

export default PaymentModal;
