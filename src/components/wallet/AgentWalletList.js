import React, { useState, useEffect } from 'react';
import { getAllAgentWallets, rechargeAgentWallet } from '../../api/wallet';
import TransactionHistory from '../wallet/TransactionHistory';

export default function AgentWalletList({ onRechargeClick }) {
  const [wallets, setWallets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [transactionHistory,SetTrasactionHistory] = useState(false);
  const [selectedAgent,setSelectedAgent] =useState('');
  const limit = 10;

  useEffect(() => {
    const fetchWallets = async () => {
      try {
        setLoading(true);
        const data = await getAllAgentWallets(page, limit);
        setWallets(data.wallets);
        setTotal(data.total);
      } catch (error) {
        console.error('Error fetching wallets:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchWallets();
  }, [page]);

  const filteredWallets = wallets.filter(wallet =>
    wallet.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    wallet.mail_id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="text-center py-4">Loading wallets...</div>;
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold">Agent Wallets</h3>
        <input
          type="text"
          placeholder="Search by name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg"
        />
      </div>

      {filteredWallets.length === 0 ? (
        <p className="text-gray-500 text-center py-4">No wallets found</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2 text-left text-sm font-semibold">Agent Name</th>
                <th className="px-4 py-2 text-left text-sm font-semibold">Email</th>
                <th className="px-4 py-2 text-right text-sm font-semibold">Balance</th>
                <th className="px-4 py-2 text-left text-sm font-semibold">Status</th>
                <th className="px-4 py-2 text-left text-sm font-semibold">Action</th>
                <th className='px-4 py-2 text-left text-sm font-semibold'>History</th>
              </tr>
            </thead>
            <tbody>
              {filteredWallets.map((wallet) => (
                <tr key={wallet.id} className="border-b hover:bg-gray-50 hover:bg-gray-100 hover:scale-105 transition-all duration-300 ease-in-out cursor-pointer">
                  <td className="px-4 py-2 text-sm font-semibold">{wallet.name}</td>
                  <td className="px-4 py-2 text-sm">{wallet.mail_id}</td>
                  <td className="px-4 py-2 text-sm text-right font-semibold">
                    ₹ {parseFloat(wallet.balance).toFixed(2)}
                  </td>
                  <td className="px-4 py-2 text-sm">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${
                      wallet.status === 'active' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {wallet.status}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-sm">
                    <button
                      onClick={() => onRechargeClick(wallet)}
                      className="px-3 py-1 bg-purple-600 text-white rounded text-sm hover:bg-purple-700"
                    >
                      Recharge
                    </button>
                  </td>
                  <td className="px-4 py-2 text-sm">
                    <button
                      onClick={() => {SetTrasactionHistory(true)
                        setSelectedAgent(wallet.id)
                      }
                        
                      }
                      className="px-3 py-1 bg-purple-600 text-white rounded text-sm hover:bg-purple-700"
                    >
                      TransactionHistory
                    </button>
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

      {transactionHistory && <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg  w-full max-w-3xl max-h-full overflow-auto">
              <TransactionHistory 
              SetTrasactionHistory={SetTrasactionHistory}
              selectedAgent={selectedAgent}
              setSelectedAgent={setSelectedAgent}
               /></div></div>}
    </div>
  );
}
