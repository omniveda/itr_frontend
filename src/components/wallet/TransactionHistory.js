import React, { useState, useEffect } from 'react';
import { getWalletTransactions } from '../../api/wallet';
import { IoMdClose } from "react-icons/io";

export default function TransactionHistory({ selectedAgent , SetTrasactionHistory, setSelectedAgent }) {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setLoading(true);
        const data = await getWalletTransactions(page, limit);
        setTransactions(data.transactions);
        setTotal(data.total);
      } catch (error) {
        console.error('Error fetching transactions:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, [page]);

  if (loading) {
    return <div className="text-center py-4">Loading transactions...</div>;
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className='flex justify-between'>
      <h3 className="text-xl font-bold mb-4">Transaction History</h3>
      <IoMdClose className='cursor-pointer h-6 w-6' onClick={()=>{SetTrasactionHistory(false)
        setSelectedAgent("");
      }}/>
      </div>
      {transactions.length === 0 ? (
        <p className="text-gray-500 text-center py-4">No transactions yet</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2 text-left text-sm font-semibold">Date</th>
                <th className="px-4 py-2 text-left text-sm font-semibold">Type</th>
                <th className="px-4 py-2 text-left text-sm font-semibold">Description</th>
                <th className="px-4 py-2 text-right text-sm font-semibold">Amount</th>
                <th className="px-4 py-2 text-right text-sm font-semibold">Balance After</th>
                <th className="px-4 py-2 text-left text-sm font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((txn) => ((txn.agent_id===selectedAgent)&&
                <tr key={txn.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-2 text-sm">
                    {new Date(txn.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-2 text-sm">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${
                      txn.transaction_type === 'credit' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {txn.transaction_type.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-sm">{txn.description}</td>
                  <td className={`px-4 py-2 text-sm text-right font-semibold ${
                    txn.transaction_type === 'credit' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {txn.transaction_type === 'credit' ? '+' : '-'} ₹ {parseFloat(txn.amount).toFixed(2)}
                  </td>
                  <td className="px-4 py-2 text-sm text-right">₹ {parseFloat(txn.balance_after).toFixed(2)}</td>
                  <td className="px-4 py-2 text-sm">
                    <span className="px-2 py-1 rounded text-xs bg-blue-100 text-blue-800">
                      {txn.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {total > limit && (
        <div className="flex justify-center gap-2 mt-4">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
            className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50"
          >
            Prev
          </button>
          <span className="px-3 py-1">Page {page} of {Math.ceil(total / limit)}</span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={page * limit >= total}
            className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
