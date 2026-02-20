import React from 'react';
import { IoMdClose } from 'react-icons/io';

const EditItrModal = ({ isOpen, onClose, itrEditFormData, handleItrEditChange, handleItrEditSubmit }) => {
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
                <h2 className="text-2xl font-semibold mb-4">Edit ITR</h2>
                <form onSubmit={handleItrEditSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {Object.keys(itrEditFormData).map((key) => {
                        if (key === 'id' || key === 'agent_id' || key === 'customer_id' || key === 'created_at' || key === 'updated_at') return null;
                        return (
                            <div key={key}>
                                <label className="block text-sm font-medium text-gray-700 mb-2">{key.replace(/_/g, ' ')}</label>
                                <input
                                    type={key.includes('password') ? 'password' : 'text'}
                                    name={key}
                                    value={itrEditFormData[key] || ''}
                                    onChange={handleItrEditChange}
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

export default EditItrModal;
