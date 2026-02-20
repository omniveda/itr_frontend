import React from 'react';
import { IoMdClose } from 'react-icons/io';

const VerificationModal = ({ isOpen, onClose, detailsChecked, setDetailsChecked, handleVerificationSubmit }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md relative">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
                >
                    <IoMdClose size={24} />
                </button>
                <h2 className="text-2xl font-semibold mb-4">Verify Details</h2>
                <p className="mb-4 text-gray-600">Please verify the customer details before proceeding to payment.</p>
                <div className="mb-4">
                    <label className="flex items-center">
                        <input
                            type="checkbox"
                            checked={detailsChecked}
                            onChange={(e) => setDetailsChecked(e.target.checked)}
                            className="mr-2"
                        />
                        I have verified all the details
                    </label>
                </div>
                <div className="flex justify-end gap-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 bg-gray-300 rounded-md hover:bg-gray-400"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleVerificationSubmit}
                        disabled={!detailsChecked}
                        className={`px-4 py-2 rounded-md ${detailsChecked ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
                    >
                        Proceed to Payment
                    </button>
                </div>
            </div>
        </div>
    );
};

export default VerificationModal;
