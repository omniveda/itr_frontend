import React, { useState, useEffect } from 'react';
import { getAgentWalletTransactions } from '../../api/wallet';
import { IoMdClose } from "react-icons/io";
import { FaDownload } from "react-icons/fa";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function TransactionHistory({ selectedAgent, SetTrasactionHistory, setSelectedAgent }) {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  // Filter state
  const [transactionType, setTransactionType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setLoading(true);
        const filters = {
          transactionType,
          startDate,
          endDate
        };
        // Use the specialized superadmin API that targets the selectedAgent
        const data = await getAgentWalletTransactions(selectedAgent, page, limit, filters);
        setTransactions(data.transactions);
        setTotal(data.total);
      } catch (error) {
        console.error('Error fetching transactions:', error);
      } finally {
        setLoading(false);
      }
    };

    if (selectedAgent) {
      fetchTransactions();
    }
  }, [page, selectedAgent, transactionType, startDate, endDate]);

  const handleDownloadPDF = async () => {
    try {
      const filters = { transactionType, startDate, endDate };
      // Fetch ALL transactions for this agent with current filters
      const data = await getAgentWalletTransactions(selectedAgent, 1, 'all', filters);
      const allTransactions = data.transactions;

      const doc = new jsPDF();

      // Professional Header
      doc.setFillColor(122, 48, 109); // #7A306D
      doc.rect(0, 0, doc.internal.pageSize.width, 20, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.text('Transaction History Record', 14, 13);

      doc.setFontSize(10);
      doc.text(`Agent ID: ${selectedAgent}`, 14, 18);
      doc.text(`Generated: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, doc.internal.pageSize.width - 70, 13);

      const tableColumn = ["Date", "Type", "Description", "Amount", "Balance After", "Status"];
      const tableRows = [];

      allTransactions.forEach(txn => {
        const rowData = [
          new Date(txn.created_at).toLocaleDateString(),
          txn.transaction_type.toUpperCase(),
          txn.description,
          `${txn.transaction_type === 'credit' ? '+' : '-'} ${parseFloat(txn.amount).toFixed(2)}`,
          parseFloat(txn.balance_after).toFixed(2),
          txn.status || 'completed'
        ];
        tableRows.push(rowData);
      });

      autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: 25,
        theme: 'grid',
        headStyles: { fillColor: [122, 48, 109] },
        styles: { fontSize: 8 },
        columnStyles: {
          3: { halign: 'right' },
          4: { halign: 'right' }
        }
      });

      doc.save(`Agent_${selectedAgent}_Wallet_History_${new Date().toISOString().split('T')[0]}.pdf`);

    } catch (error) {
      console.error("Error downloading PDF:", error);
      alert("Failed to download transaction history.");
    }
  };

  if (loading && page === 1) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6 min-h-[400px] flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-700 mb-4"></div>
          <p className="text-gray-600 font-medium">Loading history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 flex flex-col max-h-[90vh]">
      <div className='flex justify-between items-center mb-6'>
        <div>
          <h3 className="text-2xl font-extrabold text-[#7A306D]">Transaction History</h3>
          <p className="text-sm text-gray-500 font-medium">Viewing history for Agent ID: {selectedAgent}</p>
        </div>
        <button
          onClick={() => { SetTrasactionHistory(false); setSelectedAgent(""); }}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <IoMdClose className='h-6 w-6 text-gray-500' />
        </button>
      </div>

      {/* Filters Section */}
      <div className="bg-gray-50 p-4 rounded-xl mb-6 grid grid-cols-1 md:grid-cols-4 gap-4 items-end shadow-sm border border-gray-100">
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Transaction Type</label>
          <select
            value={transactionType}
            onChange={(e) => { setTransactionType(e.target.value); setPage(1); }}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white outline-none transition-all"
          >
            <option value="">All Types</option>
            <option value="credit">Credit Only</option>
            <option value="debit">Debit Only</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">From Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none transition-all"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">To Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none transition-all"
          />
        </div>
        <div>
          <button
            onClick={() => { setTransactionType(''); setStartDate(''); setEndDate(''); setPage(1); }}
            className="text-xs text-purple-600 hover:text-purple-800 font-bold underline pb-2 px-2"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {transactions.length === 0 ? (
        <div className="flex-grow flex flex-col items-center justify-center py-20 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
          <div className="text-gray-300 text-6xl mb-4">📂</div>
          <p className="text-gray-500 font-semibold text-lg">No transactions found</p>
          <p className="text-gray-400 text-sm">Try adjusting your filters</p>
        </div>
      ) : (
        <div className="overflow-x-auto flex-grow scrollbar-thin scrollbar-thumb-gray-200">
          <table className="w-full">
            <thead className="bg-[#fcf8ff] sticky top-0 z-10 border-b-2 border-purple-100">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Description</th>
                <th className="px-4 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="px-4 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Balance After</th>
                <th className="px-4 py-3 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {transactions.map((txn) => (
                <tr key={txn.id} className="hover:bg-[#fcf8ff] hover:bg-gray-100 hover:scale-105 transition-all duration-300 ease-in-out cursor-pointer transition-colors group">
                  <td className="px-4 py-4 text-sm text-gray-600 whitespace-nowrap">
                    {new Date(txn.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-4 text-sm">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-tight ${txn.transaction_type === 'credit'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                      }`}>
                      {txn.transaction_type}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-800 font-medium">
                   {txn.transaction_type === 'credit' ? txn.description : txn.reference_type}
                  </td>
                  <td className={`px-4 py-4 text-sm text-right font-bold whitespace-nowrap ${txn.transaction_type === 'credit' ? 'text-green-600' : 'text-red-600'
                    }`}>
                    {txn.transaction_type === 'credit' ? '+' : '-'} ₹{parseFloat(txn.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-4 text-sm text-right text-gray-500 font-mono tracking-tighter whitespace-nowrap">
                    ₹{parseFloat(txn.balance_after).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-4 text-center">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-100 text-blue-700 ring-1 ring-blue-200">
                      {txn.status || 'completed'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer Area */}
      <div className="flex flex-col md:flex-row justify-between items-center mt-6 pt-6 border-t gap-4">
        <div className="flex items-center gap-2">
          {total > limit && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="p-1 px-3 bg-white border border-gray-200 hover:border-purple-300 hover:text-purple-600 rounded text-sm font-bold text-gray-500 disabled:opacity-30 disabled:hover:text-gray-500 transition-all shadow-sm"
              >
                Previous
              </button>
              <span className="px-3 py-1 text-sm font-bold text-gray-700 bg-gray-50 rounded">
                {page} / {Math.ceil(total / limit)}
              </span>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page * limit >= total}
                className="p-1 px-3 bg-white border border-gray-200 hover:border-purple-300 hover:text-purple-600 rounded text-sm font-bold text-gray-500 disabled:opacity-30 disabled:hover:text-gray-500 transition-all shadow-sm"
              >
                Next
              </button>
            </div>
          )}
          <span className="text-xs text-gray-400 font-medium">Total: {total} transactions</span>
        </div>

        <button
          onClick={handleDownloadPDF}
          className="group flex items-center gap-2 bg-[#7A306D] text-white px-6 py-2.5 rounded-xl hover:bg-[#5e2554] transition-all shadow-lg active:scale-95 text-sm font-black tracking-wide"
        >
          <FaDownload className="text-xs group-hover:bounce" /> Export History (PDF)
        </button>
      </div>
    </div>
  );
}
