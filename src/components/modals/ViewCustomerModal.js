import React from 'react';

const ViewCustomerModal = ({ isOpen, onClose, customerViewData, openEditModal, closeCustomerViewModal, setPreviewFile, setPreviewType, setShowModal }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-full overflow-auto">
                <h2 className="text-2xl font-semibold mb-4">View Customer Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {Object.keys(customerViewData).map((key) => {
                        if (key === 'id' || key === 'agent_id' || key === 'created_at' || key === 'updated_at') return null;
                        if (key.startsWith('attachments_') && customerViewData[key]) {
                            return (
                                <div key={key}>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">{key.replace(/_/g, ' ')}</label>
                                    <button
                                        onClick={() => {
                                            const fileType = customerViewData[key].toLowerCase().includes('.pdf') ? 'pdf' : 'image';
                                            setPreviewFile(customerViewData[key]);
                                            setPreviewType(fileType);
                                            setShowModal(true);
                                        }}
                                        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md text-sm"
                                    >
                                        View File
                                    </button>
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
