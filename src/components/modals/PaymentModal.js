import React from 'react';
import { IoMdClose } from 'react-icons/io';

const PaymentModal = ({
    isOpen,
    onClose,
    user,
    paymentAmount,
    totalFees,
    totalBaseCharges,
    totalPenalties,
    isCalculatingFees,
    unpaidCustomers,
    currentPaymentCustomer,
    customerAsstYears,
    paymentMethod,
    setPaymentMethod,
    walletBalance,
    handlePaymentSubmit
}) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-2xl animate-fadeIn">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-800">Make Payment</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700 transition-colors">
                        <IoMdClose size={24} />
                    </button>
                </div>

                {currentPaymentCustomer && (
                    <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-100">
                        <p className="text-sm text-blue-800">
                            <strong>Paying for:</strong> {currentPaymentCustomer.name}
                        </p>
                    </div>
                )}

                <form onSubmit={handlePaymentSubmit}>
                    <div className="mb-6">
                        <label className="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">
                            Payment Amount
                        </label>
                        <div className="relative">
                            <input
                                type="text"
                                value={isCalculatingFees ? 'Calculating...' : `₹ ${totalFees || 0}`}
                                disabled
                                className={`w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 text-xl font-black ${isCalculatingFees ? 'text-gray-400 animate-pulse' : 'text-purple-700'}`}
                            />
                            {isCalculatingFees && (
                                <div className="absolute right-4 top-1/2 -translate-y-1/2">
                                    <div className="animate-spin h-5 w-5 border-2 border-purple-500 border-t-transparent rounded-full"></div>
                                </div>
                            )}
                        </div>

                        {!isCalculatingFees && (
                            <div className="mt-3 space-y-2 p-3 bg-gray-50 rounded-lg border border-gray-100">
                                <div className="flex justify-between text-xs font-medium">
                                    <span className="text-gray-500">File Charge:</span>
                                    <span className="text-gray-800">₹ {totalBaseCharges || 0}</span>
                                </div>
                                <div className="flex justify-between text-xs font-medium">
                                    <span className="text-gray-500">Penalty:</span>
                                    <span className="text-red-500">₹ {totalPenalties || 0}</span>
                                </div>
                                <div className="border-t border-gray-200 pt-1 flex justify-between text-xs font-bold">
                                    <span className="text-gray-700">Total:</span>
                                    <span className="text-purple-700">₹ {totalFees || 0}</span>
                                </div>
                            </div>
                        )}

                        <p className="mt-2 text-[10px] text-gray-500 italic">
                            * Breakdown based on income slab and assessment year from ratecard.
                        </p>
                    </div>

                    <div className="mb-8">
                        <label className="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">
                            Payment Method
                        </label>
                        <select
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value)}
                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none transition-all font-medium"
                        >
                            <option value="wallet">Wallet (Available: ₹ {walletBalance})</option>
                            <option value="razorpay">Razorpay</option>
                        </select>
                    </div>

                    <div className="flex justify-end gap-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-all border border-gray-200"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isCalculatingFees}
                            className="px-8 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-bold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isCalculatingFees ? 'Please Wait...' : 'Pay Now'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default PaymentModal;
