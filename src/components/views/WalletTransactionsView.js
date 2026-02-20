import React, { useState, useEffect } from 'react';
import { getWalletTransactions } from '../../api/wallet';
import { CiSearch, CiFilter, CiCalendar, CiCircleInfo } from "react-icons/ci";
import { FaFilePdf } from "react-icons/fa";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const TransactionDetailModal = ({ transaction, onClose }) => {
    if (!transaction) return null;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 flex justify-center items-center z-[100] animate-fadeIn p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-slideUp">
                <div className="bg-[#7A306D] p-6 text-white flex justify-between items-center">
                    <div>
                        <h3 className="text-xl font-bold">Transaction Details</h3>
                        <p className="text-purple-100 text-xs opacity-80">ID: {transaction.id}</p>
                    </div>
                    <button onClick={onClose} className="text-2xl hover:text-gray-200 transition-colors">&times;</button>
                </div>

                <div className="p-6 space-y-6">
                    <div className="flex justify-between items-center border-b pb-4">
                        <span className="text-gray-500 font-medium">Type</span>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest ${transaction.transaction_type === 'credit' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                            }`}>
                            {transaction.transaction_type}
                        </span>
                    </div>

                    <div className="flex justify-between items-center border-b pb-4">
                        <span className="text-gray-500 font-medium">Amount</span>
                        <span className={`text-2xl font-black ${transaction.transaction_type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>
                            {transaction.transaction_type === 'credit' ? '+' : '-'} ₹{parseFloat(transaction.amount).toFixed(2)}
                        </span>
                    </div>

                    <div className="space-y-4">
                        <h4 className="text-sm font-bold text-[#7A306D] uppercase tracking-wider">Context</h4>
                        <div className="bg-gray-50 p-4 rounded-xl space-y-2">
                            <p className="text-sm"><strong>Description:</strong> {transaction.display_description || transaction.description}</p>
                            <p className="text-sm"><strong>Reference:</strong> {transaction.reference_type} #{transaction.reference_id || 'N/A'}</p>
                            <p className="text-sm"><strong>Date:</strong> {new Date(transaction.created_at).toLocaleString()}</p>
                        </div>
                    </div>

                    {transaction.customer_name && (
                        <div className="space-y-4">
                            <h4 className="text-sm font-bold text-[#7A306D] uppercase tracking-wider">Customer Info</h4>
                            <div className="bg-purple-50 p-4 rounded-xl space-y-2 border border-purple-100">
                                <p className="text-sm"><strong>Name:</strong> {transaction.customer_name}</p>
                                <p className="text-sm"><strong>PAN:</strong> {transaction.customer_pan}</p>
                                <p className="text-sm"><strong>Mobile:</strong> {transaction.customer_mobile}</p>
                            </div>
                        </div>
                    )}

                    <div className="bg-gray-100 p-4 rounded-xl flex justify-between items-center">
                        <span className="text-gray-600 text-sm font-medium">Balance After</span>
                        <span className="text-gray-800 font-bold">₹{parseFloat(transaction.balance_after).toFixed(2)}</span>
                    </div>
                </div>

                <div className="p-4 bg-gray-50 border-t flex justify-end">
                    <button
                        onClick={onClose}
                        className="bg-[#7A306D] text-white px-6 py-2 rounded-lg font-bold hover:bg-purple-800 transition-colors shadow-lg"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

const WalletTransactionsView = ({ walletBalance }) => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [searchTerm, setSearchTerm] = useState('');
    const [transactionType, setTransactionType] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [selectedTransaction, setSelectedTransaction] = useState(null);
    const limit = 10;

    const fetchTransactions = async () => {
        setLoading(true);
        try {
            const data = await getWalletTransactions(page, limit, {
                searchTerm,
                transactionType,
                startDate,
                endDate
            });
            setTransactions(data.transactions);
            setTotal(data.total);
        } catch (error) {
            console.error('Error fetching transactions:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadPDF = async () => {
        try {
            // Fetch all transactions with current filters but high limit
            const response = await getWalletTransactions(1, 10000, {
                searchTerm,
                transactionType,
                startDate,
                endDate
            });
            const allTransactions = response.transactions || [];

            if (allTransactions.length === 0) {
                alert("No transactions to export");
                return;
            }

            const doc = new jsPDF();

            // Add Header
            doc.setFontSize(18);
            doc.setTextColor(122, 48, 109); // #7A306D
            doc.text('Wallet Statement', 14, 22);

            doc.setFontSize(10);
            doc.setTextColor(100);
            doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);

            if (startDate || endDate) {
                doc.text(`Period: ${startDate || 'Start'} to ${endDate || 'Present'}`, 14, 36);
            }

            // Create table using autoTable
            autoTable(doc, {
                startY: 45,
                head: [['Date', 'Type', 'Amount', 'Balance', 'Description', 'Customer']],
                body: allTransactions.map(tx => [
                    new Date(tx.created_at).toLocaleDateString(),
                    tx.transaction_type.toUpperCase(),
                    `${tx.transaction_type === 'credit' ? '+' : '-'} ${parseFloat(tx.amount).toFixed(2)}`,
                    parseFloat(tx.balance_after).toFixed(2),
                    tx.display_description || tx.description || '-',
                    tx.customer_name ? `${tx.customer_name} (${tx.customer_pan})` : '-'
                ]),
                styles: { fontSize: 8 },
                headStyles: { fillColor: [122, 48, 109] }, // #7A306D
            });

            doc.save(`Wallet_Stayement_${new Date().toISOString().slice(0, 10)}.pdf`);

        } catch (error) {
            console.error('Error generating PDF:', error);
            alert('Failed to generate PDF');
        }
    };

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            fetchTransactions();
        }, page === 1 ? 500 : 0); // Debounce search only if we are on first page or filters change

        return () => clearTimeout(delayDebounceFn);
    }, [page, searchTerm, transactionType, startDate, endDate]);

    // Reset page to 1 when filters change
    useEffect(() => {
        setPage(1);
    }, [searchTerm, transactionType, startDate, endDate]);

    return (
        <div className="bg-white p-6 rounded-2xl shadow-xl mb-8 border border-purple-50">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-8">
                <div>
                    <h2 className="text-3xl font-black text-gray-900 tracking-tight border-l-8 border-[#7A306D] pl-4">Wallet History</h2>
                    <p className="text-gray-500 text-sm mt-1">Track your earnings and deductions precisely</p>
                </div>
                <div className="bg-gradient-to-r from-[#7A306D] to-purple-800 px-6 py-3 rounded-2xl text-white shadow-lg flex flex-col items-end">
                    <span className="text-[10px] uppercase font-bold tracking-widest opacity-80">Available Balance</span>
                    <span className="text-2xl font-black">₹ {parseFloat(walletBalance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
            </div>

            <div className='flex justify-end mb-4'>
                <button
                    onClick={handleDownloadPDF}
                    className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-red-700 transition-colors shadow-md"
                >
                    <FaFilePdf /> Download Statement
                </button>
            </div>

            {/* Filters Section */}
            <div className="bg-gray-50 p-5 rounded-2xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 border border-gray-100">
                <div className="relative">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1 block">Search</label>
                    <div className="relative">
                        <CiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Name, PAN, Description..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#7A306D] focus:border-transparent outline-none transition-all"
                        />
                    </div>
                </div>

                <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1 block">Type</label>
                    <div className="relative">
                        <CiFilter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <select
                            value={transactionType}
                            onChange={(e) => setTransactionType(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm appearance-none outline-none focus:ring-2 focus:ring-[#7A306D] transition-all"
                        >
                            <option value="">All Transactions</option>
                            <option value="credit">Credits only</option>
                            <option value="debit">Debits only</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1 block">From Date</label>
                    <div className="relative">
                        <CiCalendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                            type="date"
                            value={startDate}
                            max={endDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#7A306D] transition-all"
                        />
                    </div>
                </div>

                <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1 block">To Date</label>
                    <div className="relative">
                        <CiCalendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                            type="date"
                            value={endDate}
                            min={startDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#7A306D] transition-all"
                        />
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="flex flex-col justify-center items-center py-20 bg-gray-50 rounded-2xl">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-100 border-b-[#7A306D] mb-4"></div>
                    <p className="text-gray-400 font-medium text-sm">Organizing your data...</p>
                </div>
            ) : (
                <div className="overflow-x-auto rounded-2xl border border-gray-100">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 text-[#7A306D]">
                                <th className="px-6 py-4 text-xs font-black uppercase tracking-widest">Date</th>
                                <th className="px-6 py-4 text-xs font-black uppercase tracking-widest">Info</th>
                                <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-right">Amount</th>
                                <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-center">Type</th>
                                <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-right">Balance</th>
                                <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-center">Detail</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {transactions.length > 0 ? (
                                transactions.map((tx) => (
                                    <tr key={tx.id} className="group hover:bg-purple-50 transition-all cursor-pointer" onClick={() => setSelectedTransaction(tx)}>
                                        <td className="px-6 py-5">
                                            <div className="text-sm font-bold text-gray-900">{new Date(tx.created_at).toLocaleDateString()}</div>
                                            <div className="text-[10px] text-gray-400 font-medium">{new Date(tx.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="text-sm font-bold text-gray-800 group-hover:text-[#7A306D] transition-colors">{tx.display_description || tx.description}</div>
                                            {tx.customer_name && (
                                                <div className="flex gap-2 items-center mt-1">
                                                    <span className="text-[10px] bg-white px-2 py-0.5 rounded border border-gray-200 text-gray-600 font-bold">{tx.customer_name}</span>
                                                    <span className="text-[10px] text-gray-400">PAN: {tx.customer_pan}</span>
                                                </div>
                                            )}
                                        </td>
                                        <td className={`px-6 py-5 text-sm font-black text-right ${tx.transaction_type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>
                                            {tx.transaction_type === 'credit' ? '+' : '-'} ₹{parseFloat(tx.amount).toFixed(2)}
                                        </td>
                                        <td className="px-6 py-5 text-center px-6">
                                            <span className={`inline-block px-3 py-1 rounded-lg text-[9px] uppercase font-black tracking-widest ${tx.transaction_type === 'credit'
                                                ? 'bg-green-100 text-green-700'
                                                : 'bg-red-100 text-red-700'
                                                }`}>
                                                {tx.transaction_type}
                                            </span>
                                        </td>
                                        <td className="px-6 py-5 text-sm text-gray-900 text-right font-bold">
                                            ₹{parseFloat(tx.balance_after).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                        </td>
                                        <td className="px-6 py-5 text-center px-6">
                                            <button className="text-gray-300 group-hover:text-[#7A306D] transition-colors">
                                                <CiCircleInfo className="w-6 h-6" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6" className="text-center py-20 bg-gray-50 rounded-b-2xl">
                                        <div className="flex flex-col items-center">
                                            <CiSearch className="w-12 h-12 text-gray-200 mb-2" />
                                            <p className="text-gray-400 font-bold">No results found for your filters</p>
                                            <button
                                                onClick={() => { setSearchTerm(''); setTransactionType(''); setStartDate(''); setEndDate(''); }}
                                                className="mt-4 text-[#7A306D] text-sm font-bold hover:underline"
                                            >
                                                Clear all filters
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Pagination */}
            {!loading && total > limit && (
                <div className="mt-8 flex flex-col sm:row sm:justify-between items-center bg-gray-50 p-4 rounded-2xl border border-gray-100 gap-4">
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Page {page} of {Math.ceil(total / limit)} ({total} total)</span>
                    <div className="flex gap-4">
                        <button
                            disabled={page === 1}
                            onClick={(e) => { e.stopPropagation(); setPage(p => p - 1); }}
                            className="px-6 py-2 bg-white border border-gray-200 rounded-xl text-xs font-black uppercase tracking-widest text-gray-600 hover:bg-[#7A306D] hover:text-white disabled:opacity-30 transition-all shadow-sm"
                        >
                            Previous
                        </button>
                        <button
                            disabled={page * limit >= total}
                            onClick={(e) => { e.stopPropagation(); setPage(p => p + 1); }}
                            className="px-6 py-2 bg-white border border-gray-200 rounded-xl text-xs font-black uppercase tracking-widest text-gray-600 hover:bg-[#7A306D] hover:text-white disabled:opacity-30 transition-all shadow-sm"
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}

            {/* Detailed Modal */}
            {selectedTransaction && (
                <TransactionDetailModal
                    transaction={selectedTransaction}
                    onClose={() => setSelectedTransaction(null)}
                />
            )}
        </div>
    );
};

export default WalletTransactionsView;
