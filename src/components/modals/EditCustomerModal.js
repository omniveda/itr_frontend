import React from 'react';

const EditCustomerModal = ({ isOpen, onClose, editFormData, handleEditChange, handleEditSubmit, setPreviewFile, setPreviewType, setShowModal }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-full overflow-auto">
                <h2 className="text-2xl font-semibold mb-4">Edit Customer</h2>
                <form onSubmit={handleEditSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {Object.keys(editFormData).map((key) => {
                        if (key === 'id' || key === 'agent_id' || key === 'created_at' || key === 'updated_at') return null;
                        if (key.startsWith('attachments_') && editFormData[key]) {
                            return (
                                <div key={key}>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">{key.replace(/_/g, ' ')}</label>
                                    <button
                                        onClick={() => {
                                            const fileType = editFormData[key].toLowerCase().includes('.pdf') ? 'pdf' : 'image';
                                            setPreviewFile(editFormData[key]);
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
                                    type={key.includes('password') ? 'password' : key.includes('email') ? 'email' : key.includes('mobile') ? 'tel' : 'text'}
                                    name={key}
                                    value={editFormData[key] || ''}
                                    onChange={handleEditChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        );
                    })}
                    <div className="md:col-span-2 flex justify-end gap-4 mt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 bg-gray-300 rounded-md hover:bg-gray-400"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                        >
                            Save Changes
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditCustomerModal;
