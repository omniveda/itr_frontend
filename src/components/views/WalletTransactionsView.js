import React, { useState, useEffect } from 'react';
import { getWalletTransactions } from '../../api/wallet';
import { getRazorpayHistory } from '../../api/payment';
import { CiSearch, CiFilter, CiCalendar, CiCircleInfo, CiCreditCard1, CiWallet } from "react-icons/ci";
import { FaFilePdf } from "react-icons/fa";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const TransactionDetailModal = ({ transaction, onClose, source }) => {
    if (!transaction) return null;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 flex justify-center items-center z-[100] animate-fadeIn p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-slideUp">
                <div className={`p-6 text-white flex justify-between items-center ${source === 'wallet' ? 'bg-[#7A306D]' : 'bg-blue-600'}`}>
                    <div>
                        <h3 className="text-xl font-bold">{source === 'wallet' ? 'Wallet Transaction' : 'Razorpay Transaction'}</h3>
                        <p className="text-white/80 text-xs opacity-80">ID: {transaction.id || transaction.order_id}</p>
                    </div>
                    <button onClick={onClose} className="text-2xl hover:text-gray-200 transition-colors">&times;</button>
                </div>

                <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
                    {source === 'wallet' ? (
                        <>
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
                        </>
                    ) : (
                        <>
                            <div className="flex justify-between items-center border-b pb-4">
                                <span className="text-gray-500 font-medium">Status</span>
                                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest ${transaction.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                                    }`}>
                                    {transaction.status}
                                </span>
                            </div>

                            <div className="flex justify-between items-center border-b pb-4">
                                <span className="text-gray-500 font-medium">Amount</span>
                                <span className="text-2xl font-black text-gray-900">
                                    ₹{parseFloat(transaction.amount).toFixed(2)} {transaction.currency}
                                </span>
                            </div>

                            <div className="space-y-4">
                                <h4 className="text-sm font-bold text-blue-600 uppercase tracking-wider">Payment Detals</h4>
                                <div className="bg-gray-50 p-4 rounded-xl space-y-2">
                                    <p className="text-xs break-all"><strong>Order ID:</strong> {transaction.order_id}</p>
                                    <p className="text-xs break-all"><strong>Payment ID:</strong> {transaction.razorpay_payment_id || 'N/A'}</p>
                                    <p className="text-sm"><strong>Type:</strong> {transaction.reference_type}</p>
                                    <p className="text-sm"><strong>Date:</strong> {new Date(transaction.created_at).toLocaleString()}</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <h4 className="text-sm font-bold text-blue-600 uppercase tracking-wider">Associated Data</h4>
                                <div className="bg-blue-50 p-4 rounded-xl space-y-3 border border-blue-100">
                                    <div className="flex justify-between text-[10px] font-bold text-blue-400 uppercase tracking-tighter border-b border-blue-100 pb-1">
                                        <span>Customer / PAN</span>
                                        <span>AY / ITR ID</span>
                                    </div>
                                    {transaction.customersInfo && transaction.customersInfo.length > 0 ? (
                                        transaction.customersInfo.map((info, idx) => (
                                            <div key={idx} className="flex justify-between items-start gap-4">
                                                <div className="space-y-0.5">
                                                    <p className="text-sm font-bold text-gray-800 leading-none">{info.name}</p>
                                                    <p className="text-[10px] text-gray-500 font-mono">PAN: {info.pan}</p>
                                                </div>
                                                <div className="text-right space-y-0.5">
                                                    <p className="text-xs font-bold text-blue-700">{info.year}</p>
                                                    <p className="text-[10px] text-gray-400">ITR: {transaction.itr_id ? transaction.itr_id.split(',')[idx] || 'N/A' : 'N/A'}</p>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm">ITR IDs: {transaction.itr_id || 'N/A'}</span>
                                            <span className="text-xs text-gray-400 italic">No customer details available</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className="p-4 bg-gray-50 border-t flex justify-end">
                    <button
                        onClick={onClose}
                        className={`text-white px-6 py-2 rounded-lg font-bold transition-colors shadow-lg ${source === 'wallet' ? 'bg-[#7A306D] hover:bg-purple-800' : 'bg-blue-600 hover:bg-blue-700'}`}
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

const WalletTransactionsView = ({ walletBalance }) => {
    const [source, setSource] = useState('all'); // 'all', 'wallet' or 'razorpay'
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [searchTerm, setSearchTerm] = useState('');
    const [localSearchTerm, setLocalSearchTerm] = useState('');
    const [transactionType, setTransactionType] = useState(''); // wallet specific
    const [razorpayStatus, setRazorpayStatus] = useState(''); // razorpay specific
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [selectedTransaction, setSelectedTransaction] = useState(null);
    const limit = 10;

    const fetchTransactions = async () => {
        setLoading(true);
        try {
            if (source === 'all') {
                const [walletData, razorpayData] = await Promise.all([
                    getWalletTransactions(page, limit, { searchTerm, transactionType, startDate, endDate }),
                    getRazorpayHistory(page, limit, { searchTerm, status: razorpayStatus, startDate, endDate })
                ]);

                const merged = [
                    ...walletData.transactions.map(tx => ({ ...tx, source_type: 'wallet' })),
                    ...razorpayData.transactions.map(tx => ({ ...tx, source_type: 'razorpay' }))
                ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

                setTransactions(merged);
                setTotal(walletData.total + razorpayData.total);
            } else if (source === 'wallet') {
                const data = await getWalletTransactions(page, limit, {
                    searchTerm,
                    transactionType,
                    startDate,
                    endDate
                });
                setTransactions(data.transactions.map(tx => ({ ...tx, source_type: 'wallet' })));
                setTotal(data.total);
            } else {
                const data = await getRazorpayHistory(page, limit, {
                    searchTerm,
                    status: razorpayStatus,
                    startDate,
                    endDate
                });
                setTransactions(data.transactions.map(tx => ({ ...tx, source_type: 'razorpay' })));
                setTotal(data.total);
            }
        } catch (error) {
            console.error('Error fetching transactions:', error);
            setTransactions([]);
            setTotal(0);
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadPDF = async () => {
        try {
            let allTransactions = [];
            if (source === 'all') {
                const [walletRes, razorpayRes] = await Promise.all([
                    getWalletTransactions(1, 10000, { searchTerm, transactionType, startDate, endDate }),
                    getRazorpayHistory(1, 10000, { searchTerm, status: razorpayStatus, startDate, endDate })
                ]);
                allTransactions = [
                    ...walletRes.transactions.map(tx => ({ ...tx, source_type: 'wallet' })),
                    ...razorpayRes.transactions.map(tx => ({ ...tx, source_type: 'razorpay' }))
                ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            } else if (source === 'wallet') {
                const response = await getWalletTransactions(1, 10000, {
                    searchTerm,
                    transactionType,
                    startDate,
                    endDate
                });
                allTransactions = response.transactions.map(tx => ({ ...tx, source_type: 'wallet' })) || [];
            } else {
                const response = await getRazorpayHistory(1, 10000, {
                    searchTerm,
                    status: razorpayStatus,
                    startDate,
                    endDate
                });
                allTransactions = response.transactions.map(tx => ({ ...tx, source_type: 'razorpay' })) || [];
            }

            if (allTransactions.length === 0) {
                alert("No transactions to export");
                return;
            }

            const doc = new jsPDF();

            // Add Header
            doc.setFontSize(18);
            const headerColor = source === 'all' ? [124, 58, 237] : (source === 'wallet' ? [122, 48, 109] : [37, 99, 235]);
            doc.setTextColor(headerColor[0], headerColor[1], headerColor[2]);
            doc.text(source === 'all' ? 'Full Transaction History' : (source === 'wallet' ? 'Wallet Statement' : 'Razorpay Transactions History'), 14, 22);

            doc.setFontSize(10);
            doc.setTextColor(100);
            doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);

            if (startDate || endDate) {
                doc.text(`Period: ${startDate || 'Start'} to ${endDate || 'Present'}`, 14, 36);
            }

            // Create table using autoTable
            autoTable(doc, {
                startY: 45,
                head: [['Date', 'Source', 'Description / IDs', 'Amount', 'Status / Type']],
                body: allTransactions.map(tx => {
                    const isWallet = tx.source_type === 'wallet';
                    return [
                        new Date(tx.created_at).toLocaleDateString(),
                        isWallet ? 'Wallet' : 'Razorpay',
                        isWallet
                            ? (tx.display_description || tx.description || '-')
                            : `Order: ${tx.order_id}\nPay: ${tx.razorpay_payment_id || 'Pending'}`,
                        `${isWallet ? (tx.transaction_type === 'credit' ? '+' : '-') : ''} ${parseFloat(tx.amount).toFixed(2)}`,
                        isWallet ? tx.transaction_type.toUpperCase() : tx.status.toUpperCase()
                    ];
                }),
                styles: { fontSize: 8 },
                headStyles: { fillColor: headerColor },
            });

            doc.save(`${source}_Statement_${new Date().toISOString().slice(0, 10)}.pdf`);

        } catch (error) {
            console.error('Error generating PDF:', error);
            alert('Failed to generate PDF');
        }
    };

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            fetchTransactions();
        }, page === 1 ? 500 : 0);

        return () => clearTimeout(delayDebounceFn);
    }, [page, source, searchTerm, transactionType, razorpayStatus, startDate, endDate]);

    // Reset page to 1 when filters or source change
    useEffect(() => {
        setPage(1);
    }, [source, searchTerm, transactionType, razorpayStatus, startDate, endDate]);

    return (
        <div className="bg-white p-6 rounded-2xl shadow-xl mb-8 border border-purple-50">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
                <div>
                    <h2 className={`text-3xl font-black text-gray-900 tracking-tight border-l-8 ${source === 'wallet' ? 'border-[#7A306D]' : 'border-blue-600'} pl-4`}>Transaction History</h2>
                    <p className="text-gray-500 text-sm mt-1">Track your {source} activity precisely</p>
                </div>

                <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
                    {/* Source Toggle */}
                    <div className="bg-gray-100 p-1 rounded-xl flex gap-1 shadow-inner w-full md:w-auto mb-2 md:mb-0">
                        <button
                            onClick={() => setSource('all')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${source === 'all'
                                ? 'bg-white text-gray-900 shadow-md'
                                : 'text-gray-500 hover:bg-gray-200'
                                }`}
                        >
                            <CiCircleInfo className="w-5 h-5" /> All
                        </button>
                        <button
                            onClick={() => setSource('wallet')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${source === 'wallet'
                                ? 'bg-white text-[#7A306D] shadow-md'
                                : 'text-gray-500 hover:bg-gray-200'
                                }`}
                        >
                            <CiWallet className="w-5 h-5" /> Wallet
                        </button>
                        <button
                            onClick={() => setSource('razorpay')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${source === 'razorpay'
                                ? 'bg-white text-blue-600 shadow-md'
                                : 'text-gray-500 hover:bg-gray-200'
                                }`}
                        >
                            <CiCreditCard1 className="w-5 h-5" /> Razorpay
                        </button>
                    </div>

                    <div className='flex flex-wrap items-center gap-4 ml-auto'>
                        {source === 'wallet' && (
                            <div className="bg-gradient-to-r from-[#7A306D] to-purple-800 px-6 py-3 rounded-2xl text-white shadow-lg flex flex-col items-end min-w-[180px]">
                                <span className="text-[10px] uppercase font-bold tracking-widest opacity-80">Wallet Balance</span>
                                <span className="text-2xl font-black">₹ {parseFloat(walletBalance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                            </div>
                        )}
                        <button
                            onClick={handleDownloadPDF}
                            className="flex items-center gap-2 bg-red-600 text-white px-5 py-3 rounded-xl text-sm font-bold hover:bg-red-700 transition-all shadow-md active:scale-95 h-fit"
                        >
                            <FaFilePdf className="w-4 h-4" /> Download Statement
                        </button>
                    </div>
                </div>
            </div>


            {/* Filters Section */}
            <div className="bg-gray-50 p-5 rounded-2xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 border border-gray-100">
                <div className="relative">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1 block">Search</label>
                    <div className="relative flex gap-2">
                        <div className="relative flex-1 group">
                            <CiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-[#7A306D] transition-colors" />
                            <input
                                type="text"
                                placeholder={source === 'wallet' ? "Name, PAN, Description..." : "Order ID, Payment ID..."}
                                value={localSearchTerm}
                                onChange={(e) => setLocalSearchTerm(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        setSearchTerm(localSearchTerm);
                                    }
                                }}
                                className="w-full pl-10 pr-10 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#7A306D] focus:border-transparent outline-none transition-all"
                            />
                            {localSearchTerm && (
                                <button
                                    onClick={() => {
                                        setLocalSearchTerm('');
                                        setSearchTerm('');
                                    }}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    <i className="fas fa-times-circle"></i>
                                </button>
                            )}
                        </div>
                        <button
                            onClick={() => setSearchTerm(localSearchTerm)}
                            className={`px-4 py-2 text-white rounded-xl text-xs font-bold shadow-md transition-all active:scale-95 ${source === 'wallet' ? 'bg-[#7A306D] hover:bg-purple-800' : 'bg-blue-600 hover:bg-blue-700'}`}
                        >
                            SEARCH
                        </button>
                    </div>
                </div>

                <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1 block">{source === 'wallet' ? 'Transaction Type' : 'Payment Status'}</label>
                    <div className="relative">
                        <CiFilter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                        {source === 'wallet' ? (
                            <select
                                value={transactionType}
                                onChange={(e) => setTransactionType(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm appearance-none outline-none focus:ring-2 focus:ring-[#7A306D] transition-all"
                            >
                                <option value="">All Wallet Transactions</option>
                                <option value="credit">Credits only</option>
                                <option value="debit">Debits only</option>
                            </select>
                        ) : (
                            <select
                                value={razorpayStatus}
                                onChange={(e) => setRazorpayStatus(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm appearance-none outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                            >
                                <option value="">All Razorpay Status</option>
                                <option value="pending">Pending</option>
                                <option value="completed">Completed</option>
                            </select>
                        )}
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
                            className={`w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 transition-all ${source === 'wallet' ? 'focus:ring-[#7A306D]' : 'focus:ring-blue-600'}`}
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
                            className={`w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 transition-all ${source === 'wallet' ? 'focus:ring-[#7A306D]' : 'focus:ring-blue-600'}`}
                        />
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="flex flex-col justify-center items-center py-20 bg-gray-50 rounded-2xl">
                    <div className={`animate-spin rounded-full h-12 w-12 border-4 border-gray-100 mb-4 ${source === 'wallet' ? 'border-b-[#7A306D]' : 'border-b-blue-600'}`}></div>
                    <p className="text-gray-400 font-medium text-sm">Organizing your data...</p>
                </div>
            ) : (
                <div className="overflow-x-auto rounded-2xl border border-gray-100">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className={`bg-gray-50 ${source === 'wallet' ? 'text-[#7A306D]' : 'text-blue-700'}`}>
                                <th className="px-6 py-4 text-xs font-black uppercase tracking-widest">{source === 'wallet' ? 'Date' : 'Created At'}</th>
                                <th className="px-6 py-4 text-xs font-black uppercase tracking-widest">Info</th>
                                <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-right">Amount</th>
                                <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-center">{source === 'wallet' ? 'Type' : 'Status'}</th>
                                {source === 'wallet' && <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-right">Balance</th>}
                                {source === 'all' && <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-center">Source</th>}
                                {source === 'razorpay' && <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-center">Reference</th>}
                                <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-center">Detail</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {transactions.length > 0 ? (
                                transactions.map((tx) => (
                                    <tr key={tx.id || tx.order_id} className={`group hover:bg-opacity-50 transition-all cursor-pointer ${tx.source_type === 'wallet' ? 'hover:bg-purple-50' : 'hover:bg-blue-50'}`} onClick={() => setSelectedTransaction(tx)}>
                                        <td className="px-6 py-5">
                                            <div className="text-sm font-bold text-gray-900">{new Date(tx.created_at).toLocaleDateString()}</div>
                                            <div className="text-[10px] text-gray-400 font-medium">{new Date(tx.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                        </td>
                                        <td className="px-6 py-5">
                                            {tx.source_type === 'wallet' ? (
                                                <>
                                                    <div className={`text-sm font-bold text-gray-800 group-hover:text-[#7A306D] transition-colors`}>{tx.display_description || tx.description}</div>
                                                    {tx.customer_name && (
                                                        <div className="flex gap-2 items-center mt-1">
                                                            <span className="text-[10px] bg-white px-2 py-0.5 rounded border border-gray-200 text-gray-600 font-bold">{tx.customer_name}</span>
                                                            <span className="text-[10px] text-gray-400">PAN: {tx.customer_pan}</span>
                                                        </div>
                                                    )}
                                                </>
                                            ) : (
                                                <>
                                                    <div className="text-sm font-bold text-gray-800 group-hover:text-blue-600 transition-colors truncate max-w-[200px]">
                                                        {tx.razorpay_payment_id || <span className="text-yellow-600 animate-pulse italic">Pending...</span>}
                                                    </div>
                                                    <div className="text-[10px] text-gray-400 font-mono mt-0.5">Order: {tx.order_id}</div>
                                                </>
                                            )}
                                        </td>
                                        <td className={`px-6 py-5 text-sm font-black text-right ${tx.source_type === 'wallet' ? (tx.transaction_type === 'credit' ? 'text-green-600' : 'text-red-600') : (tx.status === 'completed' ? 'text-green-600' : 'text-gray-900')}`}>
                                            {tx.source_type === 'wallet' ? (tx.transaction_type === 'credit' ? '+' : '-') : ''} ₹{parseFloat(tx.amount).toFixed(2)}
                                        </td>
                                        <td className="px-6 py-5 text-center px-6">
                                            {tx.source_type === 'wallet' ? (
                                                <span className={`inline-block px-3 py-1 rounded-lg text-[9px] uppercase font-black tracking-widest ${tx.transaction_type === 'credit'
                                                    ? 'bg-green-100 text-green-700'
                                                    : 'bg-red-100 text-red-700'
                                                    }`}>
                                                    {tx.transaction_type}
                                                </span>
                                            ) : (
                                                <span className={`inline-block px-3 py-1 rounded-lg text-[9px] uppercase font-black tracking-widest ${tx.status === 'completed'
                                                    ? 'bg-green-100 text-green-700'
                                                    : 'bg-yellow-100 text-yellow-700'
                                                    }`}>
                                                    {tx.status}
                                                </span>
                                            )}
                                        </td>
                                        {source === 'wallet' && (
                                            <td className="px-6 py-5 text-sm text-gray-900 text-right font-bold">
                                                ₹{parseFloat(tx.balance_after).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                            </td>
                                        )}
                                        {source === 'all' && (
                                            <td className="px-6 py-5 text-sm text-gray-900 text-center font-bold">
                                                <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${tx.source_type === 'wallet' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                                                    {tx.source_type}
                                                </span>
                                            </td>
                                        )}
                                        {source === 'razorpay' && (
                                            <td className="px-6 py-5 text-sm text-gray-900 text-center font-bold">
                                                <span className="text-[10px] bg-gray-100 px-2 py-0.5 rounded text-gray-600 uppercase tracking-wider">{tx.reference_type}</span>
                                            </td>
                                        )}
                                        <td className="px-6 py-5 text-center px-6">
                                            <button className={`text-gray-300 transition-colors ${tx.source_type === 'wallet' ? 'group-hover:text-[#7A306D]' : 'group-hover:text-blue-600'}`}>
                                                <CiCircleInfo className="w-6 h-6" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={source === 'wallet' ? 6 : 7} className="text-center py-20 bg-gray-50 rounded-b-2xl">
                                        <div className="flex flex-col items-center">
                                            <CiSearch className="w-12 h-12 text-gray-200 mb-2" />
                                            <p className="text-gray-400 font-bold">No results found for your filters</p>
                                            <button
                                                onClick={() => { setLocalSearchTerm(''); setSearchTerm(''); setTransactionType(''); setRazorpayStatus(''); setStartDate(''); setEndDate(''); }}
                                                className={`mt-4 text-sm font-bold hover:underline ${source === 'wallet' ? 'text-[#7A306D]' : 'text-blue-600'}`}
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
                            className={`px-6 py-2 bg-white border border-gray-200 rounded-xl text-xs font-black uppercase tracking-widest text-gray-600 hover:text-white disabled:opacity-30 transition-all shadow-sm ${source === 'wallet' ? 'hover:bg-[#7A306D]' : 'hover:bg-blue-600'}`}
                        >
                            Previous
                        </button>
                        <button
                            disabled={page * limit >= total}
                            onClick={(e) => { e.stopPropagation(); setPage(p => p + 1); }}
                            className={`px-6 py-2 bg-white border border-gray-200 rounded-xl text-xs font-black uppercase tracking-widest text-gray-600 hover:text-white disabled:opacity-30 transition-all shadow-sm ${source === 'wallet' ? 'hover:bg-[#7A306D]' : 'hover:bg-blue-600'}`}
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
                    source={selectedTransaction.source_type}
                />
            )}
        </div>
    );
};

export default WalletTransactionsView;
