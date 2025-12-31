import React from 'react';

const EditCustomerModal = ({ isOpen, onClose, editFormData, handleEditChange, handleEditSubmit, setPreviewFile, setPreviewType, setShowModal }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-5xl max-h-full overflow-auto">
                <h2 className="text-2xl font-semibold mb-4">Edit Customer</h2>
                <form onSubmit={handleEditSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {Object.keys(editFormData).map((key) => {
                        if (key === 'id' || key === 'agent_id' || key === 'created_at' || key === 'updated_at' || key === 'customer_id' || key === 'agentedit' || key === 'ca_upload' || key === 'subadmin_send' ||key === 'ca_send' || key=== 'ca_id' || key === 'superadmin_send' || key === 'otp_check' || key === 'Subadmin_doc1' || key === 'Subadmin_doc2' || key === 'status' || key === 'updated_date' || key === 'profile_photo' || key === 'Ca_doc1' || key === 'Ca_doc2' || key === 'Ca_doc3' || key === 'Superadmin_doc1' || key === "Comment"
                        ) return null;
                        if (key.startsWith('attachments_') && editFormData[key]) {
                            const isPdf = editFormData[key].toLowerCase().endsWith('.pdf');
                            const fileUrl = `http://localhost:3000/uploads/${editFormData[key]}`;
                            return (
                                <div key={key}>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">{key.replace(/_/g, ' ')}</label>
                                    <div className="mt-1">
                                        {isPdf ? (
                                            <div
                                                onClick={() => {
                                                    setPreviewFile(fileUrl);
                                                    setPreviewType('pdf');
                                                    setShowModal(true);
                                                }}
                                                className="cursor-pointer inline-block border-gray-300 rounded shadow-sm hover:shadow-md transition-shadow"
                                            >
                                                <iframe
                                                    src={fileUrl}
                                                    className="w-[200px] h-[150px] rounded"
                                                    title="PDF Preview"
                                                ></iframe>
                                                <p className='text-center text-xs bg-blue-500 text-white py-1 rounded-b'>PDF</p>
                                            </div>
                                        ) : (
                                            <img
                                                src={fileUrl}
                                                alt={key}
                                                className="w-[200px] h-[150px] object-cover cursor-pointer border border-gray-300 rounded shadow-sm hover:shadow-md transition-shadow"
                                                onClick={() => {
                                                    setPreviewFile(fileUrl);
                                                    setPreviewType('image');
                                                    setShowModal(true);
                                                }}
                                            />
                                        )}
                                    </div>
                                </div>
                            );
                        }
                        const isReadOnly = key === 'name' || key === 'pan_number' || key === 'dob' || key === 'asst_year' || key === 'mobile_no' || key === 'apply_date';
                        return (
                            <div key={key}>
                                <label className="block text-sm font-medium text-gray-700 mb-2">{key.replace(/_/g, ' ')}</label>
                                <input
                                    type={key.includes('password') ? 'password' : key.includes('email') ? 'email' : key.includes('mobile') ? 'tel' : 'text'}
                                    name={key}
                                    value={editFormData[key] || ''}
                                    onChange={handleEditChange}
                                    disabled={isReadOnly}
                                    className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${isReadOnly ? 'bg-gray-100 cursor-not-allowed' : ''}`}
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
