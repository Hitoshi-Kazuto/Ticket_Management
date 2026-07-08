import React, { useState, useEffect, useMemo } from 'react';
import Home from '../components/Home/home';
import axios from 'axios';
import LoadingSpinner from '../components/Hooks/spinnerComponent';
import DataTable from 'react-data-table-component';
import { API_URL } from '../config';

const NotificationSettings = () => {
    const [recipients, setRecipients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterText, setFilterText] = useState('');
    const [statusFilter, setStatusFilter] = useState('active');
    const [resetPaginationToggle, setResetPaginationToggle] = useState(false);
    const [isPopupOpen, setIsPopupOpen] = useState(false);
    const [error, setError] = useState('');
    const [users, setUsers] = useState([]);
    const [selectedUser, setSelectedUser] = useState('');

    useEffect(() => {
        fetchRecipients();
        fetchUsers();
    }, []);

    const fetchRecipients = async () => {
        try {
            const response = await axios.get(`${API_URL}api/notification`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            setRecipients(response.data);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching recipients:', error);
            setLoading(false);
        }
    };

    const fetchUsers = async () => {
        try {
            const response = await axios.get(`${API_URL}api/notification/users`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            setUsers(response.data);
        } catch (error) {
            console.error('Error fetching users:', error);
        }
    };

    const handleAddClick = () => {
        setSelectedUser('');
        setError('');
        setIsPopupOpen(true);
    };

    const handleClosePopup = () => {
        setIsPopupOpen(false);
        setError('');
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        if (!selectedUser) {
            setError('Please select a user');
            return;
        }
        const user = users.find(u => u.username === selectedUser);
        if (!user) {
            setError('Invalid user selected');
            return;
        }
        try {
            const response = await axios.post(
                `${API_URL}api/notification`,
                { name: user.name, email: user.email_address },
                { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }
            );
            if (response.data.success) {
                fetchRecipients();
                handleClosePopup();
            }
        } catch (error) {
            if (error.response && error.response.status === 409) {
                setError('Recipient already exists');
            } else {
                setError('Error adding recipient');
            }
        }
    };

    const handleDeactivate = async (id) => {
        try {
            await axios.delete(`${API_URL}api/notification/${id}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            fetchRecipients();
        } catch (error) {
            console.error('Error deactivating recipient:', error);
        }
    };

    const handleActivate = async (id) => {
        try {
            await axios.post(`${API_URL}api/notification/activate/${id}`, {}, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            fetchRecipients();
        } catch (error) {
            console.error('Error activating recipient:', error);
        }
    };

    const columns = [
        {
            name: 'Name',
            selector: row => row.name,
            sortable: true,
        },
        {
            name: 'Email',
            selector: row => row.email,
            sortable: true,
        },
        {
            name: 'Status',
            selector: row => row.active ? 'Active' : 'Inactive',
            sortable: true,
        },
        {
            name: 'Actions',
            cell: row => (
                row.active ?
                    <button
                        title='Deactivate'
                        onClick={() => handleDeactivate(row.id)}
                        className="text-gray-700 hover:text-red-700 transition-colors duration-200"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-10 h-10">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                        </svg>
                    </button> :
                    <button
                        title='Activate'
                        onClick={() => handleActivate(row.id)}
                        className="text-gray-700 hover:text-blue-700 transition-colors duration-200"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-10 h-10">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                        </svg>
                    </button>
            ),
            width: '100px',
        },
    ];

    const filteredItems = useMemo(() => {
        return recipients.filter(item => {
            const matchesFilter = item.name.toLowerCase().includes(filterText.toLowerCase()) ||
                item.email.toLowerCase().includes(filterText.toLowerCase());
            const matchesStatus = statusFilter === 'all' ||
                (statusFilter === 'active' && item.active) ||
                (statusFilter === 'inactive' && !item.active);
            return matchesFilter && matchesStatus;
        });
    }, [recipients, filterText, statusFilter]);

    const handleClear = () => {
        if (filterText) {
            setResetPaginationToggle(!resetPaginationToggle);
            setFilterText('');
        }
    };

    return (
        <div>
            <Home />
            <div className="overflow-x-auto shadow-md absolute top-16 right-0 w-5/6 h-[calc(100vh-64px)] px-6 pt-4 pb-0 flex flex-col">
                <div className="flex-none">
                    <div className="flex justify-between items-center mb-4">
                        <div>
                            <p className='text-2xl font-bold text-gray-700'>Email Notification Settings</p>
                            <p className='text-sm text-gray-500 mt-1'>Manage who receives email notifications when a new ticket is created</p>
                        </div>
                        <div className="flex items-center gap-8">
                            <div className="flex items-center gap-3">
                                <input
                                    type="text"
                                    value={filterText}
                                    onChange={e => setFilterText(e.target.value)}
                                    placeholder="Search Recipient..."
                                    className="px-5 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 w-72 text-base"
                                />
                                {filterText && (
                                    <button
                                        onClick={handleClear}
                                        className="px-5 py-2 text-white bg-red-600 hover:bg-red-700 rounded-lg text-base"
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>
                            <div className="flex items-center gap-6">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="radio"
                                        name="status"
                                        value="all"
                                        checked={statusFilter === 'all'}
                                        onChange={() => setStatusFilter('all')}
                                        className="w-5 h-5 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500"
                                    />
                                    <span className="text-gray-700 text-base">All</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="radio"
                                        name="status"
                                        value="active"
                                        checked={statusFilter === 'active'}
                                        onChange={() => setStatusFilter('active')}
                                        className="w-5 h-5 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500"
                                    />
                                    <span className="text-gray-700 text-base">Active</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="radio"
                                        name="status"
                                        value="inactive"
                                        checked={statusFilter === 'inactive'}
                                        onChange={() => setStatusFilter('inactive')}
                                        className="w-5 h-5 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500"
                                    />
                                    <span className="text-gray-700 text-base">Inactive</span>
                                </label>
                            </div>
                            <button
                                onClick={handleAddClick}
                                type="button"
                                className="px-6 py-2 mx-2 text-white bg-green-700 hover:bg-green-800 focus:ring-4 focus:outline-none focus:ring-green-300 font-medium rounded-lg text-base"
                            >
                                Add Recipient
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-auto">
                    <DataTable
                        columns={columns}
                        data={filteredItems}
                        pagination
                        paginationPerPage={10}
                        paginationRowsPerPageOptions={[10, 20, 30, 40, 50]}
                        paginationResetDefaultPage={resetPaginationToggle}
                        subHeader={false}
                        persistTableHead
                        highlightOnHover
                        pointerOnHover
                        responsive
                        striped
                        progressPending={loading}
                        progressComponent={
                            <div className="flex justify-center items-center h-64">
                                <LoadingSpinner />
                            </div>
                        }
                        noDataComponent={
                            <div className="flex justify-center items-center h-64 text-gray-500">
                                No recipients configured
                            </div>
                        }
                        customStyles={{
                            headRow: {
                                style: {
                                    backgroundColor: '#f3f4f6',
                                    color: '#374151',
                                },
                            },
                            rows: {
                                style: {
                                    minHeight: '72px',
                                },
                            },
                        }}
                    />
                </div>

                {/* Add Recipient Popup */}
                {isPopupOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
                            <h3 className="text-xl font-bold text-gray-800 mb-6">Add Notification Recipient</h3>
                            <form onSubmit={handleFormSubmit}>
                                <div className="mb-4">
                                    <label className="block text-gray-700 text-sm font-bold mb-2">Select User</label>
                                    <select
                                        value={selectedUser}
                                        onChange={(e) => setSelectedUser(e.target.value)}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 bg-white"
                                    >
                                        <option value="">-- Select a user --</option>
                                        {users.map(user => (
                                            <option key={user.username} value={user.username}>
                                                {user.name} ({user.email_address})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                {selectedUser && (() => {
                                    const user = users.find(u => u.username === selectedUser);
                                    return user ? (
                                        <div className="mb-4 p-3 bg-blue-50 rounded-lg text-sm text-gray-700">
                                            <p><strong>Name:</strong> {user.name}</p>
                                            <p><strong>Email:</strong> {user.email_address}</p>
                                            <p><strong>Role:</strong> {user.role}</p>
                                        </div>
                                    ) : null;
                                })()}
                                {error && (
                                    <p className="text-red-500 text-sm mb-4">{error}</p>
                                )}
                                <div className="flex justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={handleClosePopup}
                                        className="px-5 py-2 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-5 py-2 text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                                    >
                                        Add
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default NotificationSettings;
