import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API from '../../api/axios';

const EditCustomerModal = ({ isOpen, onClose, editFormData, handleEditChange, handleEditSubmit, setPreviewFile, setPreviewType, setShowModal, permissions = {} }) => {
    const [isSubadmin, setIsSubadmin] = useState(false);
    const [requiredFields, setRequiredFields] = useState([]);

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        setIsSubadmin(user.issubadmin === true || user.issubadmin === 'subadmin' || user.issubadmin === 'true' || user.issubadmin === 1);

        const fetchFormFields = async () => {
            try {
                const response = await API.get('/superadmin/customer-form-fields/public');
                const required = response.data
                    .filter(field => field.is_required === 1 || field.is_required === true)
                    .map(field => field.field_name);
                setRequiredFields(required);
            } catch (error) {
                console.error('Error fetching form fields:', error);
            }
        };

        if (isOpen) {
            fetchFormFields();
        }
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-5xl max-h-full overflow-auto">
                <h2 className="text-2xl font-semibold mb-4">Edit Customer</h2>
                <form onSubmit={handleEditSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {Object.keys(editFormData).map((key) => {
                        // Exclude only internal system metadata that is NOT relevant for editing
                        const internalExclusions = ['id', 'agent_id', 'created_at', 'updated_at', 'customer_id', 'otp_check', 'ca_id', 'ca_upload', 'subadmin_send', 'superadmin_send', 'ca_send', 'agentedit', 'status', 'updated_date', 'itr_id', 'customer_agent_id'];

                        if (internalExclusions.includes(key)) return null;

                        // Filtering logic:
                        // For subadmins, use the passed permissions object.
                        // For others (agents), use the requiredFields from the public config.
                        const isAllowed = isSubadmin
                            ? permissions[key] === 1
                            : requiredFields.includes(key);

                        if (!isAllowed) return null;

                        if (key.startsWith('attachments_') && editFormData[key]) {
                            const isPdf = editFormData[key].toLowerCase().endsWith('.pdf');
                            const fileUrl = `/api/uploads/${editFormData[key]}`;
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
