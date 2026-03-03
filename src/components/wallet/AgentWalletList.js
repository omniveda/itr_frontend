import React, { useState, useEffect } from 'react';
import { getAllAgentWallets, rechargeAgentWallet } from '../../api/wallet';
import TransactionHistory from '../wallet/TransactionHistory';

export default function
  AgentWalletList({ onRechargeClick, initialAgentHistoryId }) {
  const [wallets, setWallets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [localSearchTerm, setLocalSearchTerm] = useState('');
  const [transactionHistory, SetTrasactionHistory] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: '', direction: '' });
  const itemsPerPage = 10;

  useEffect(() => {
    if (initialAgentHistoryId) {
      SetTrasactionHistory(true);
      setSelectedAgent(initialAgentHistoryId);
    }
  }, [initialAgentHistoryId]);

  useEffect(() => {
    const fetchWallets = async () => {
      try {
        setLoading(true);
        // Fetch a large number to handle client-side sorting/pagination for now
        const data = await getAllAgentWallets(1, 1000);
        setWallets(data.wallets);
      } catch (error) {
        console.error('Error fetching wallets:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchWallets();
  }, []);

  const filteredWallets = wallets.filter(wallet =>
    wallet.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    wallet.mail_id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const sortedWallets = React.useMemo(() => {
    let sortableWallets = [...filteredWallets];
    if (sortConfig.key) {
      sortableWallets.sort((a, b) => {
        let aValue = a[sortConfig.key];
        let bValue = b[sortConfig.key];

        // Handle numeric values
        if (sortConfig.key === 'balance') {
          aValue = parseFloat(aValue);
          bValue = parseFloat(bValue);
        } else {
          // Handle string values
          if (typeof aValue === 'string') aValue = aValue.toLowerCase();
          if (typeof bValue === 'string') bValue = bValue.toLowerCase();
        }

        if (aValue < bValue) {
          return sortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableWallets;
  }, [filteredWallets, sortConfig]);

  const currentWallets = sortedWallets.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const requestSort = (key) => {
    let direction = 'ascending';
    if (sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (name) => {
    if (sortConfig.key === name) {
      return sortConfig.direction === 'ascending' ? <span className="ml-1">▲</span> : <span className="ml-1">▼</span>;
    }
    return <span className="ml-1 text-gray-300">⇅</span>;
  };

  const getPaginationRange = (current, total) => {
    const delta = 2;
    const range = [];
    const rangeWithDots = [];
    let l;

    range.push(1);
    for (let i = current - delta; i <= current + delta; i++) {
      if (i < total && i > 1) {
        range.push(i);
      }
    }
    if (total > 1) range.push(total);

    for (let i of range) {
      if (l) {
        if (i - l === 2) {
          rangeWithDots.push(l + 1);
        } else if (i - l !== 1) {
          rangeWithDots.push('...');
        }
      }
      rangeWithDots.push(i);
      l = i;
    }
    return rangeWithDots;
  };

  if (loading) {
    return <div className="text-center py-4">Loading wallets...</div>;
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="sticky top-16 bg-white z-20 py-4 -mx-6 px-6 shadow-sm flex justify-between items-center mb-4 gap-4">
        <h3 className="text-xl font-bold">Agent Wallets</h3>
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Search by name or email..."
            value={localSearchTerm}
            onChange={(e) => setLocalSearchTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setSearchTerm(localSearchTerm);
                setCurrentPage(1);
              }
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm transition-all focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
          />
          <button
            onClick={() => {
              setSearchTerm(localSearchTerm);
              setCurrentPage(1);
            }}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-md transition-all active:scale-95"
          >
            SEARCH
          </button>
        </div>
      </div>

      {sortedWallets.length === 0 ? (
        <p className="text-gray-500 text-center py-4">No wallets found</p>
      ) : (
        <div className="overflow-x-auto max-h-[500px] overflow-y-auto relative border border-gray-100 rounded-lg">
          <table className="w-full">
            <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm border-b border-gray-200">
              <tr>
                <th
                  className="px-4 py-2 text-left text-sm font-semibold cursor-pointer hover:bg-gray-200 select-none"
                  onClick={() => requestSort('name')}
                >
                  Agent Name {getSortIcon('name')}
                </th>
                <th
                  className="px-4 py-2 text-left text-sm font-semibold cursor-pointer hover:bg-gray-200 select-none"
                  onClick={() => requestSort('mail_id')}
                >
                  Email {getSortIcon('mail_id')}
                </th>
                <th
                  className="px-4 py-2 text-right text-sm font-semibold cursor-pointer hover:bg-gray-200 select-none"
                  onClick={() => requestSort('balance')}
                >
                  Balance {getSortIcon('balance')}
                </th>
                <th
                  className="px-4 py-2 text-left text-sm font-semibold cursor-pointer hover:bg-gray-200 select-none"
                  onClick={() => requestSort('status')}
                >
                  Status {getSortIcon('status')}
                </th>
                <th className="px-4 py-2 text-left text-sm font-semibold">Action</th>
                <th className='px-4 py-2 text-left text-sm font-semibold'>History</th>
              </tr>
            </thead>
            <tbody>
              {currentWallets.map((wallet) => (
                <tr key={wallet.id} className="border-b hover:bg-gray-50 hover:bg-gray-100 cursor-pointer">
                  <td className="px-4 py-2 text-sm font-semibold">{wallet.name}</td>
                  <td className="px-4 py-2 text-sm">{wallet.mail_id}</td>
                  <td className="px-4 py-2 text-sm text-right font-semibold">
                    ₹ {parseFloat(wallet.balance).toFixed(2)}
                  </td>
                  <td className="px-4 py-2 text-sm">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${wallet.status === 'active'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                      }`}>
                      {wallet.status}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-sm">
                    <button
                      onClick={() => onRechargeClick(wallet)}
                      className="px-3 py-1 bg-purple-50 text-purple-600 border border-purple-600 rounded-xl cursor-pointer text-sm hover:bg-purple-600 hover:text-white"
                    >
                      Recharge
                    </button>
                  </td>
                  <td className="px-4 py-2 text-sm">
                    <button
                      onClick={() => {
                        SetTrasactionHistory(true)
                        setSelectedAgent(wallet.id)
                      }}
                      className="px-3 py-1 bg-purple-50 text-purple-600 border border-purple-600 rounded-xl cursor-pointer text-sm hover:bg-purple-600 hover:text-white"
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
      {sortedWallets.length > itemsPerPage && (
        <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-gray-200 sm:px-6 mt-4">
          <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
                <span className="font-medium">
                  {Math.min(currentPage * itemsPerPage, sortedWallets.length)}
                </span>{' '}
                of <span className="font-medium">{sortedWallets.length}</span> results
              </p>
            </div>
            <div>
              <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                >
                  <span className="sr-only">Previous</span>
                  <i className="fas fa-chevron-left h-5 w-5 flex items-center justify-center"></i>
                </button>

                {getPaginationRange(currentPage, Math.ceil(sortedWallets.length / itemsPerPage)).map((page, index) => (
                  <button
                    key={index}
                    onClick={() => typeof page === 'number' && setCurrentPage(page)}
                    className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${currentPage === page
                      ? 'z-10 bg-purple-50 border-purple-500 text-purple-600'
                      : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                      } ${typeof page !== 'number' ? 'cursor-default' : 'cursor-pointer'}`}
                  >
                    {page}
                  </button>
                ))}

                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(sortedWallets.length / itemsPerPage)))}
                  disabled={currentPage === Math.ceil(sortedWallets.length / itemsPerPage)}
                  className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                >
                  <span className="sr-only">Next</span>
                  <i className="fas fa-chevron-right h-5 w-5 flex items-center justify-center"></i>
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}

      {transactionHistory && <div className="fixed inset-0 px-2 bg-black/60 backdrop-blur-sm transition-opacity duration-300 flex justify-center items-center z-50">
        <div className="bg-white border rounded-lg  w-full max-w-4xl max-h-full overflow-auto">
          <TransactionHistory
            SetTrasactionHistory={SetTrasactionHistory}
            selectedAgent={selectedAgent}
            setSelectedAgent={setSelectedAgent}
          /></div></div>}
    </div>
  );
}
