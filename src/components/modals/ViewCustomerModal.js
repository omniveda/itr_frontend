import React from 'react';

const ViewCustomerModal = ({ isOpen, onClose, customerViewData, openEditModal, closeCustomerViewModal, setPreviewFile, setPreviewType, setShowModal }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-full overflow-auto">
                <h2 className="text-2xl font-semibold mb-4">View Customer Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {Object.keys(customerViewData).map((key) => {
                        if (key === 'id' || key === 'agent_id' || key === 'created_at' || key === 'updated_at' || key === 'customer_id' || key === 'otp_check' || key === 'ca_id' || key === 'ca_upload' || key === 'subadmin_send' || key === 'superadmin_send' || key === 'ca_send' || key === 'agentedit' ) return null;
                        if (key.startsWith('attachments_') && customerViewData[key]) {
                            const isPdf = customerViewData[key].toLowerCase().endsWith('.pdf');
                            return (
                                <div key={key} className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">{key.replace(/_/g, ' ')}</label>
                                    <div className="mt-1 flex items-center space-x-2">
                                        {isPdf ? (
                                            <div
                                                onClick={() => {
                                                    setPreviewFile(customerViewData[key]);
                                                    setPreviewType('pdf');
                                                    setShowModal(true);
                                                }}
                                                className="cursor-pointer flex items-center space-x-2"
                                            >
                                                <iframe
                                                    src={customerViewData[key]}
                                                    className="w-[240px] h-[235px] shadow-md border border-gray-300 rounded"
                                                    title="PDF Preview"
                                                ></iframe>
                                                <p className='text-white rounded-md text-xs hover:bg-blue-800 px-3 py-1 bg-blue-500'>PDF</p>
                                            </div>
                                        ) : (
                                            <img
                                                src={customerViewData[key]}
                                                alt={key}
                                                className="w-[235px] h-[235px] object-cover cursor-pointer shadow-md border border-gray-300 rounded"
                                                onClick={() => {
                                                    setPreviewFile(customerViewData[key]);
                                                    setPreviewType('image');
                                                    setShowModal(true);
                                                }}
                                            />
                                        )}
                                    </div>
                                </div>
                            );
                        }
                        return (
                            <div key={key}>
                                <label className="block text-sm font-medium text-gray-700 mb-2">{key.replace(/_/g, ' ')}</label>
                                <input
                                    type="text"
                                    value={customerViewData[key] || ''}
                                    disabled
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                                />
                            </div>
                        );
                    })}
                </div>
                <div className="flex justify-end gap-4 mt-4">
                    <button
                        type="button"
                        onClick={() => {
                            openEditModal(customerViewData);
                            closeCustomerViewModal();
                        }}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                        Edit Customer
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 bg-gray-300 rounded-md hover:bg-gray-400"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ViewCustomerModal;
