import React from 'react';
import { IoMdClose } from 'react-icons/io';

const ViewItrModal = ({ isOpen, onClose, itrViewData, itrAttachments, setPreviewFile, setPreviewType, setShowModal }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-full overflow-auto relative">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
                >
                    <IoMdClose size={24} />
                </button>
                <h2 className="text-2xl font-semibold mb-4">View ITR Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {Object.keys(itrViewData).map((key) => {
                        if (key === 'id' || key === 'agent_id' || key === 'customer_id' || key === 'created_at' || key === 'updated_at') return null;
                        return (
                            <div key={key}>
                                <label className="block text-sm font-medium text-gray-700 mb-2">{key.replace(/_/g, ' ')}</label>
                                <input
                                    type="text"
                                    value={itrViewData[key] || ''}
                                    disabled
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                                />
                            </div>
                        );
                    })}
                </div>
                {itrAttachments.length > 0 && (
                    <div className="mt-6">
                        <h3 className="text-lg font-semibold mb-4">Customer Attachments</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {itrAttachments.map((attachment, index) => (
                                <div key={index} className="flex items-center gap-3 p-3 border border-gray-300 rounded-md bg-gray-50">
                                    <i className="fas fa-file text-gray-600"></i>
                                    <span className="flex-1 text-sm text-gray-700">Attachment {index + 1}</span>
                                    <button
                                        onClick={() => {
                                            const fileType = attachment.toLowerCase().includes('.pdf') ? 'pdf' : 'image';
                                            setPreviewFile(attachment);
                                            setPreviewType(fileType);
                                            setShowModal(true);
                                        }}
                                        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md text-sm"
                                    >
                                        View
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                <div className="flex justify-end mt-4">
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

export default ViewItrModal;
