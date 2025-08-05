import React from "react";

const UpdateInfoPopup = ({ show, updates = [], onClose }) => {
    // Ensure updates is always an array
    const safeUpdates = Array.isArray(updates) ? updates : [];

    return (
        <div className={`fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center ${show ? 'block' : 'hidden'}`}>
            <div className="bg-white p-8 rounded-lg shadow-lg relative w-2/4 max-h-[50vh] overflow-y-auto">
                <button onClick={onClose} className="absolute top-0 right-0 mt-2 mr-2 text-gray-700 hover:text-gray-900">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-6 h-6">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
                <h2 className="text-xl font-bold mb-4">Update Information</h2>
                {safeUpdates.length === 0 ? (
                    <p className="text-center text-gray-500">No updates reported until now.</p>
                ) : (
                    <table className="min-w-full bg-white table-auto">
                        <thead>
                            <tr>
                                <th className="px-4 py-2 text-left">Description</th>
                                <th className="px-4 py-2 text-left">Technical Description</th>
                                <th className="px-4 py-2 text-left">Escalate</th>
                                <th className="px-4 py-2 text-left">Escalate To</th>
                                <th className="px-4 py-2 text-left">Updated At</th>
                            </tr>
                        </thead>
                        <tbody>
                            {safeUpdates.map((update) => (
                                <tr key={update.update_id} className="border-b">
                                    <td className="px-4 py-2 text-left">
                                        {update.user_description}
                                    </td>
                                    <td className="px-4 py-2 text-left">
                                        {update.technical_description}
                                    </td>
                                    <td className="px-4 py-2 text-left">{update.escalate ? 'Yes' : 'No'}</td>
                                    <td className="px-4 py-2 text-left">{update.escalate ? update.escalate_to : '-'}</td>
                                    <td className="px-4 py-2 text-left">
                                        {update.created_time ? new Date(update.created_time).toLocaleString('en-GB', {
                                            year: 'numeric',
                                            month: '2-digit',
                                            day: '2-digit',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                            second: '2-digit',
                                            hour12: false
                                        }).replace(',', ' -') : ''}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default UpdateInfoPopup;

const UpdateInfoUserPopup = ({ show, updates = [], onClose }) => {
    if (!show) return null;

    const safeUpdates = Array.isArray(updates) ? updates : [];

    return (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center">
            <div className="bg-white p-8 rounded-lg shadow-lg relative w-2/4 max-h-[50vh] overflow-y-auto">
                <button onClick={onClose} className="absolute top-0 right-0 mt-2 mr-2 text-gray-700 hover:text-gray-900">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-6 h-6">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
                <h2 className="text-xl font-bold mb-4 text-gray-900">UPDATE INFORMATION</h2>
                <hr className='px-3 mb-4 my-4'></hr>
                {safeUpdates.length === 0 ? (
                    <p className="text-center text-gray-500">No updates reported until now.</p>
                ) : (
                    <table className="w-full bg-white table-auto">
                        <thead>
                            <tr>
                                <th className="px-4 py-2 text-left">Description</th>
                                <th className="px-4 py-2 text-left">Escalate</th>
                                <th className="px-4 py-2 text-left">Escalate To</th>
                                <th className="px-4 py-2 text-left">Updated At</th>
                            </tr>
                        </thead>
                        <tbody>
                            {safeUpdates.map((update) => (
                                <tr key={update.update_id} className="border-b">
                                    <td className="px-4 py-2 text-left">
                                        {update.user_description}
                                    </td>
                                    <td className="px-4 py-2 text-left">{update.escalate ? 'Yes' : 'No'}</td>
                                    <td className="px-4 py-2 text-left">{update.escalate ? update.escalate_to : '-'}</td>
                                    <td className="px-4 py-2 text-left">
                                        {update.created_time ? new Date(update.created_time).toLocaleString('en-GB', {
                                            year: 'numeric',
                                            month: '2-digit',
                                            day: '2-digit',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                            second: '2-digit',
                                            hour12: false
                                        }).replace(',', ' -') : ''}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export { UpdateInfoUserPopup };