import React from 'react';
import { IoMdCheckmarkCircleOutline } from 'react-icons/io';

const SuccessModal = ({ isOpen, onClose, message, isProcessing }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-[100] backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-2xl p-8 w-full max-w-sm shadow-2xl transform transition-all animate-scaleIn text-center">
                <div className="flex flex-col items-center">
                    {isProcessing ? (
                        <div className="mb-6 relative">
                            <div className="w-20 h-20 border-4 border-purple-100 border-t-purple-600 rounded-full animate-spin"></div>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-purple-600 font-bold text-xs uppercase tracking-tighter animate-pulse">Wait</span>
                            </div>
                        </div>
                    ) : (
                        <div className="mb-6 text-green-500 transform scale-125 animate-bounce">
                            <IoMdCheckmarkCircleOutline size={80} />
                        </div>
                    )}

                    <h3 className={`text-xl font-bold mb-4 ${isProcessing ? 'text-gray-800' : 'text-green-600'}`}>
                        {isProcessing ? 'Processing...' : 'Payment Successful!'}
                    </h3>

                    <p className="text-gray-600 mb-8 leading-relaxed">
                        {message}
                    </p>

                    {!isProcessing && (
                        <button
                            onClick={onClose}
                            className="w-full bg-[#7A306D] hover:bg-[#95598A] text-white font-bold py-3 px-6 rounded-xl transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-lg shadow-purple-100"
                        >
                            OK
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SuccessModal;
