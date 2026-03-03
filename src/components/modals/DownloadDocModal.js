import React from 'react';
import { IoMdClose } from 'react-icons/io';
import { FaDownload, FaFilePdf, FaImage } from 'react-icons/fa';

const DownloadDocModal = ({ isOpen, onClose, customer }) => {
    if (!isOpen || !customer) return null;

    const docs = [
        { key: 'Ca_doc1', label: 'CA Document 1' },
        { key: 'Ca_doc2', label: 'CA Document 2' },
        { key: 'Ca_doc3', label: 'CA Document 3' },
        { key: 'Superadmin_doc1', label: 'Superadmin Document 1' }
    ].filter(doc => customer[doc.key]);

    const handleDownload = (url, filename) => {
        if (!url) return;

        // Handle both relative and absolute URLs
        const downloadUrl = url.startsWith('http') ? url : `/api/uploads/${url}`;

        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = filename || downloadUrl.split('/').pop();
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleDownloadAll = () => {
        if (window.confirm(`Are you sure you want to download all ${docs.length} documents?`)) {
            docs.forEach((doc, index) => {
                // Add a small delay between downloads to prevent browser blocking
                setTimeout(() => {
                    handleDownload(customer[doc.key], `${doc.label.replace(/\s+/g, '_')}_${customer.id}`);
                }, index * 300);
            });
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-[100] p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden border border-gray-100 flex flex-col animate-in fade-in zoom-in duration-200">
                {/* Header */}
                <div className="bg-[#7A306D] px-6 py-5 text-white flex justify-between items-center shrink-0 shadow-md">
                    <div className="flex items-center gap-4">
                        <div className="bg-white/20 p-2.5 rounded-xl backdrop-blur-md shadow-inner">
                            <FaDownload className="text-xl" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold tracking-tight">Download Documents</h3>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className="bg-green-400 w-1.5 h-1.5 rounded-full animate-pulse"></span>
                                <p className="text-purple-100 text-[10px] font-bold uppercase tracking-widest opacity-90">
                                    ITR #{customer.itr_id || customer.id} — {customer.customer_name || 'Customer'}
                                </p>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="bg-white/10 hover:bg-white/20 p-2 rounded-xl transition-all duration-300"
                        title="Close Modal"
                    >
                        <IoMdClose size={24} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-8 overflow-y-auto max-h-[70vh] bg-gray-50/50">
                    {docs.length === 0 ? (
                        <div className="text-center py-16 flex flex-col items-center">
                            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                                <i className="fas fa-folder-open text-3xl text-gray-300"></i>
                            </div>
                            <h4 className="text-gray-900 font-bold mb-1">No Documents Available</h4>
                            <p className="text-gray-500 text-sm max-w-xs mx-auto">There are no documents uploaded by CA or Superadmin for this customer yet.</p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                                <div>
                                    <span className="text-sm font-black text-gray-900 uppercase tracking-widest">Available Files</span>
                                    <p className="text-xs text-gray-400 font-bold">{docs.length} document(s) detected</p>
                                </div>
                                <button
                                    onClick={handleDownloadAll}
                                    className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg hover:shadow-emerald-200 active:scale-95 flex items-center justify-center gap-2 group"
                                >
                                    <FaDownload className="group-hover:translate-y-0.5 transition-transform" /> Download All JSON
                                </button>
                            </div>

                            <div className="grid grid-cols-1 gap-3">
                                {docs.map((doc) => {
                                    const fileUrl = customer[doc.key];
                                    const isPdf = fileUrl.toLowerCase().endsWith('.pdf');
                                    return (
                                        <div key={doc.key} className="flex items-center justify-between p-4 bg-white hover:bg-white hover:shadow-md rounded-2xl border border-gray-100 group transition-all duration-300">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 duration-300 ${isPdf ? 'bg-red-50 text-red-600 shadow-inner' : 'bg-blue-50 text-blue-600 shadow-inner'}`}>
                                                    {isPdf ? <FaFilePdf size={22} /> : <FaImage size={22} />}
                                                </div>
                                                <div className="flex flex-col">
                                                    <p className="font-black text-gray-900 text-sm tracking-tight">{doc.label}</p>
                                                    <div className="flex items-center gap-2">
                                                        <span className={`text-[10px] font-black uppercase tracking-widest ${isPdf ? 'text-red-400' : 'text-blue-400'}`}>
                                                            {isPdf ? 'PDF' : 'Image'}
                                                        </span>
                                                        <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                                                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Ready to download</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    if (window.confirm(`Download ${doc.label}?`)) {
                                                        handleDownload(fileUrl, `${doc.label.replace(/\s+/g, '_')}_${customer.id}`);
                                                    }
                                                }}
                                                className="p-3.5 bg-gray-50 hover:bg-emerald-600 text-gray-400 hover:text-white border border-gray-100 hover:border-emerald-600 rounded-xl transition-all duration-300 shadow-sm active:scale-90"
                                                title={`Download ${doc.label}`}
                                            >
                                                <FaDownload size={18} />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-8 py-5 bg-gray-50 border-t border-gray-100 flex justify-end shrink-0">
                    <button
                        onClick={onClose}
                        className="px-8 py-2.5 bg-white text-gray-700 border border-gray-200 rounded-xl hover:bg-gray-100 font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 shadow-sm"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DownloadDocModal;
