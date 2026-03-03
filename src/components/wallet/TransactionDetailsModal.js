import React from 'react';
import { IoMdClose } from "react-icons/io";
import { FaInfoCircle, FaCalendarAlt, FaExchangeAlt, FaWallet, FaCheckCircle, FaHashtag } from "react-icons/fa";

export default function TransactionDetailsModal({ txn, onClose }) {
    if (!txn) return null;

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    };

    const DetailItem = ({ icon: Icon, label, value, colorClass = "text-gray-800" }) => (
        <div className="flex items-start gap-4 p-4 hover:bg-gray-50 transition-colors rounded-xl border border-transparent hover:border-gray-100">
            <div className={`p-2.5 rounded-lg bg-gray-100 ${colorClass.replace('text-', 'bg-').replace('-600', '-100')} shrink-0`}>
                <Icon className={`w-5 h-5 ${colorClass}`} />
            </div>
            <div className="flex flex-col">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{label}</span>
                <span className={`text-sm font-semibold ${colorClass}`}>{value}</span>
            </div>
        </div>
    );

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-300">
                {/* Header */}
                <div className="bg-gradient-to-r from-[#7A306D] to-[#5e2554] p-6 text-white flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/20 rounded-xl backdrop-blur-md">
                            <FaInfoCircle className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold">Transaction Details</h2>
                            <p className="text-xs text-white/70 font-medium">Ref ID: {txn.id}</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-white/20 rounded-full transition-all active:scale-95"
                    >
                        <IoMdClose className="w-6 h-6" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-1">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <DetailItem
                            icon={FaCalendarAlt}
                            label="Transaction Date"
                            value={formatDate(txn.created_at)}
                            colorClass="text-purple-600"
                        />
                        <DetailItem
                            icon={FaExchangeAlt}
                            label="Type"
                            value={txn.transaction_type.toUpperCase()}
                            colorClass={txn.transaction_type === 'credit' ? 'text-green-600' : 'text-red-600'}
                        />
                        <DetailItem
                            icon={FaWallet}
                            label="Amount"
                            value={`₹${parseFloat(txn.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
                            colorClass={txn.transaction_type === 'credit' ? 'text-green-600' : 'text-red-600'}
                        />
                        <DetailItem
                            icon={FaWallet}
                            label="Balance After"
                            value={txn.balance_after !== null && txn.balance_after !== undefined ?
                                `₹${parseFloat(txn.balance_after).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` :
                                'N/A'
                            }
                            colorClass="text-blue-600"
                        />
                        <DetailItem
                            icon={FaCheckCircle}
                            label="Status"
                            value={txn.status?.toUpperCase() || 'COMPLETED'}
                            colorClass="text-indigo-600"
                        />
                        <DetailItem
                            icon={FaHashtag}
                            label="Reference Type"
                            value={txn.reference_type || 'N/A'}
                            colorClass="text-gray-600"
                        />
                    </div>

                    <div className="mt-4 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-2">Description</span>
                        <p className="text-gray-700 text-sm leading-relaxed font-medium">
                            {txn.description || 'No description provided for this transaction.'}
                        </p>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 bg-gray-50 border-t border-gray-100 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-6 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-xl font-bold text-sm transition-all active:scale-95"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
