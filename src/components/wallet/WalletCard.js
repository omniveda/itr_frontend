import {useState} from 'react';
import { CiWallet } from 'react-icons/ci';
import { FaEye } from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import { MdCallReceived } from "react-icons/md";
import { FaEyeSlash } from "react-icons/fa";
import { AiOutlineArrowDown, AiOutlineArrowUp } from 'react-icons/ai';

export default function WalletCard({ balance, status = 'active', setShowWallet,walletTransaction,SetFetchTransactionData }) {
  console.log(walletTransaction);
   const [visible, setVisible] = useState(true);
  return (
    <div 
      onClick={()=>{setShowWallet(false)
        SetFetchTransactionData(false)
      }}
      className="bg-gradient-to-r from-purple-500 to-purple-700 text-black rounded-lg shadow-lg p-6 cursor-pointer hover:shadow-xl transition-shadow"
    >
     <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg  w-[30rem] max-w-3xl max-h-full overflow-auto">
        <div onClick={(e)=>e.stopPropagation()}>
          <p className="text-2xl text-black font-bold px-6 pt-6 pb-3 mb-2">Wallet</p>
          <div className='bg-[#7A306D] flex-col flex mx-6 mb-6 justify-between rounded-md px-5 h-[8rem]  py-4'>
            <div className='text-purple-200 flex justify-between'>
            <h3>Total Balance</h3>
            <div onClick={() => setVisible(!visible)} className="cursor-pointer">
        {visible ? (
          <FaEye className="h-4 w-4 text-white" />
        ) : (
          <FaEyeSlash className="h-4 w-4 text-white" />
        )}
      </div>
            </div>
          <h3 className="text-3xl text-white font-bold">
        ₹ {visible ? parseFloat(balance || 0).toFixed(2) : "•••••"}
      </h3>
          </div>
          <p className='border border-gray-200 w-full'></p>
          <div className='m-6'>
            <h4 className='text-lg font-semibold mb-3'>Recent Transactions</h4>
            <div className='max-h-64 overflow-auto space-y-3'>
              {(() => {
                const transactions = walletTransaction && (walletTransaction.transactions || walletTransaction) ? (walletTransaction.transactions || walletTransaction) : [];
                if (transactions.length === 0) return <p className='text-sm text-gray-500'>No recent transactions.</p>;

                const formatDate = (iso) => {
                  const d = new Date(iso);
                  const today = new Date();
                  const yesterday = new Date();
                  yesterday.setDate(today.getDate() - 1);
                  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  if (d.toDateString() === today.toDateString()) return `Today, ${time}`;
                  if (d.toDateString() === yesterday.toDateString()) return `Yesterday, ${time}`;
                  return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                };

                return transactions.map(tx => (
                  <div key={tx.id} className='flex items-start justify-between py-2 border-b border-gray-100'>
                    <div className='flex items-center gap-3'>
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.transaction_type === 'debit' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                        {tx.transaction_type === 'debit' ? <AiOutlineArrowUp className='w-5 h-5' /> : <AiOutlineArrowDown className='w-5 h-5' />}
                      </div>
                      <div>
                        <div className='font-semibold text-gray-800'>{tx.description || `${tx.reference_type} (${tx.reference_id})`}</div>
                        <div className='text-xs text-gray-500'>{formatDate(tx.created_at)}</div>
                      </div>
                    </div>
                    <div className={`font-semibold ${tx.transaction_type === 'debit' ? 'text-red-600' : 'text-green-600'}`}>{tx.transaction_type === 'debit' ? '-' : '+'}₹ {parseFloat(tx.amount).toFixed(2)}</div>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}
