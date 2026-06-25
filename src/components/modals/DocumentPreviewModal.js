import React from 'react';
import { IoMdClose } from 'react-icons/io';

const DocumentPreviewModal = ({ isOpen, onClose, previewFile, previewType }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-full overflow-auto">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-semibold">Document Preview</h2>
                    <button
                        onClick={onClose}
                        className="text-gray-500 hover:text-gray-700 transition-colors"
                    >
                        <IoMdClose size={24} />
                    </button>
                </div>
                <div className="flex justify-center">
                    {previewType === 'pdf' ? (
                        <iframe
                            src={previewFile && (previewFile.startsWith('http') || previewFile.startsWith('/') || previewFile.startsWith('blob:')) ? previewFile : `/api/uploads/${previewFile}`}
                            width="100%"
                            height="600px"
                            title="PDF Preview"
                            className="border border-gray-300 rounded"
                        ></iframe>
                    ) : (
                        <img
                            src={previewFile && (previewFile.startsWith('http') || previewFile.startsWith('/') || previewFile.startsWith('blob:')) ? previewFile : `/api/uploads/${previewFile}`}
                            alt="Document Preview"
                            className="max-w-full max-h-96 object-contain"
                        />
                    )}
                </div>
                <div className="flex justify-end mt-4">
                    <button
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

export default DocumentPreviewModal;
