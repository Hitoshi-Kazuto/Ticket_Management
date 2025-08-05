import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';

const token = localStorage.getItem('token');
let username, role, partner_code;
if (token) {
    const decoded = jwtDecode(token); // Decode the token
    username = decoded.username;
    role = decoded.role; // Extract the role from the decoded token
    partner_code = decoded.partner_code;
}

const setPartnerName = (organization) => {
    let partnerName = '';
    switch (organization) {
        case 'Admin':
            partnerName = 'ADMIN';
            break;
        case 'Orbis':
            partnerName = 'ORBIS';
            break;
        case 'Partner':
            partnerName = partner_code;
            break;
        default:
            partnerName = '';
    }
    return partnerName;
};

const AdminTicketForm = ({ isOpen, onClose, onSubmit, error, dropdownValues }) => {
    const username = localStorage.getItem('username');
    const role = localStorage.getItem('role');
    const partnerCode = localStorage.getItem('partner_code');
    const [isLoading, setIsLoading] = useState(false);

    const [formData, setFormData] = useState({
        Requested_by: role === 'Partner' ? username : '',
        Organization: role === 'Partner' ? 'Partner' : '',
        Partner_code: role === 'Partner' ? partnerCode : '',
        Software_Name: '',
        Title: '',
        Description: '',
        Priority: '',
        Category: '',
        Status: 'Submitted',
        Assigned_Staff: '',
        created_by: username || ''
    });

    const [selectedFile, setSelectedFile] = useState([]);
    const [filteredPartners, setFilteredPartners] = useState(dropdownValues.partners);
    const [filteredUsers, setFilteredUsers] = useState(dropdownValues.requested_by);

    useEffect(() => {
        const filterUsersByOrganization = () => {
            let filtered = dropdownValues.requested_by;

            if (formData.Organization === 'Admin') {
                filtered = dropdownValues.requested_by.filter(user => user.role === 'Admin');
            } else if (formData.Organization === 'Orbis') {
                filtered = dropdownValues.requested_by.filter(user => user.role === 'Orbis');
            } else if (formData.Organization === 'Partner') {
                filtered = dropdownValues.requested_by.filter(user => user.partner_code === formData.Partner_code);
            }

            setFilteredUsers(filtered);
        };

        filterUsersByOrganization();
    }, [formData.Organization, formData.Partner_code, dropdownValues.requested_by]);

    const handleChange = (e) => {
        const { name, value, type, files } = e.target;

        if (type === 'file') {
            setSelectedFile(Array.from(files)); // Convert FileList to Array
        } else {
            let newFormData = {
                ...formData,
                [name]: value
            };

            // If Organization field changes directly
            if (name === 'Organization') {
                newFormData.Partner_code = setPartnerName(value);

                // Filter partners only when organization is 'Partner'
                if (value === 'Partner') {
                    setFilteredPartners(dropdownValues.partners.filter(partner =>
                        partner.partner_code !== 'ADMIN' && partner.partner_code !== 'ORBIS' && partner.partner_code !== 'HELPDESK'
                    ));
                } else {
                    setFilteredPartners(dropdownValues.partners);
                }
            }

            setFormData(newFormData);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        const formDataToSubmit = new FormData();
        Object.keys(formData).forEach(key => {
            formDataToSubmit.append(key, formData[key]);
        });
        if (selectedFile.length > 0) {
            selectedFile.forEach((file, index) => {
                formDataToSubmit.append(`File_Path`, file);
            });
        }

        // Wait for the response from parent component
        const success = await onSubmit(formDataToSubmit);
        
        // Only clear the form if submission was successful
        if (success) {
            setFormData({
                Requested_by: role === 'Partner' ? username : '',
                Organization: role === 'Partner' ? 'Partner' : '',
                Partner_code: role === 'Partner' ? partnerCode : '',
                Software_Name: '',
                Title: '',
                Description: '',
                Priority: '',
                Category: '',
                Status: 'Submitted',
                Assigned_Staff: '',
                created_by: username || ''
            });
            setSelectedFile([]); // Clear selected files after successful submission
        }
        setIsLoading(false);
    };

    const isPartnerEditable = formData.Organization === 'Partner';

    if (!isOpen) {
        return null;
    }


    return (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center">
            <div className="bg-white p-8 rounded-lg shadow-lg relative w-2/4">
                <span className="self-right text-xl mb-8 font-bold whitespace-nowrap text-gray-900">ADD TICKET</span>
                <hr className='px-3 mb-4 my-4'></hr>
                <button
                    onClick={onClose}
                    className="absolute top-0 right-0 mt-2 mr-2 uppercase tracking-wide text-gray-700 text-sm font-bold mb-2 hover:text-gray-900"
                >
                    &times;
                </button>
                <form onSubmit={handleSubmit}>
                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full md:w-1/2 px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Organization</label>
                            <select
                                name="Organization"
                                value={formData.Organization}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                                disabled={role === 'Partner'}
                            >
                                <option value="">---- Select Organization ----</option>
                                <option value="Admin">Admin</option>
                                <option value="Orbis">Orbis</option>
                                <option value="Partner">Partner</option>
                                <option value="Helpdesk-Vendor">Helpdesk Vendor</option>
                            </select>
                        </div>
                        <div className="w-full md:w-1/2 px-3 mb-4 md:mb-0">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Partner</label>
                            <select
                                name="Partner_code"
                                value={formData.Partner_code}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required={isPartnerEditable}
                                disabled={role === 'Partner' || !isPartnerEditable}
                            >
                                <option value="">---- Select Partner ----</option>
                                {filteredPartners.map((partner) => (
                                    <option key={partner.partner_id} value={partner.partner_code}>{partner.partner_name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full md:w-1/2 px-3 mb-4 md:mb-0">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Requested By</label>
                            <select
                                name="Requested_by"
                                value={formData.Requested_by}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                                disabled={role === 'Partner'}
                            >
                                <option value="">---- Select User ----</option>
                                {filteredUsers.map((user) => (
                                    <option key={user.user_id} value={user.username}>{user.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="w-full md:w-1/2 px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Software</label>
                            <select
                                name="Software_Name"
                                value={formData.Software_Name}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            >
                                <option value="">---- Select Software ----</option>
                                {dropdownValues.softwares.map((software) => (
                                    <option key={software.sw_id} value={software.software_name}>{software.software_name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full md:w-1/2 px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Priority</label>
                            <select
                                name="Priority"
                                value={formData.Priority}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            >
                                <option value="">---- Select Priority ----</option>
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                                <option value="Critical">Critical</option>
                            </select>
                        </div>
                        <div className="w-full md:w-1/2 px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Title</label>
                            <input
                                type="text"
                                name="Title"
                                value={formData.Title}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            />
                        </div>
                    </div>
                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Description</label>
                            <textarea
                                type="text-field"
                                name="Description"
                                value={formData.Description}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            />

                        </div>
                    </div>
                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Attachment</label>
                            <label htmlFor="file-upload-admin" className="flex items-center space-x-2 appearance-none block w-full bg-gray-200 text-gray-700 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500 cursor-pointer">
                                <svg class="w-6 h-6 text-gray-900" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
                                    <path stroke="currentColor" strokeLinejoin="round" strokeWidth="2" d="M10 3v4a1 1 0 0 1-1 1H5m14-4v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7.914a1 1 0 0 1 .293-.707l3.914-3.914A1 1 0 0 1 9.914 3H18a1 1 0 0 1 1 1Z"/>
                                </svg>
                                <span className="truncate">{selectedFile.length > 0 ? `${selectedFile.length} file(s) selected` : 'Choose File(s)'}</span>
                            </label>
                            <input
                                id="file-upload-admin"
                                type="file"
                                name="File_Path"
                                onChange={handleChange}
                                className="hidden"
                                multiple
                            />
                        </div>
                    </div>

                    <hr className='px-3 mb-4 my-4'></hr>

                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full md:w-1/2 px-3 mb-4 md:mb-0">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Category</label>
                            <select
                                name="Category"
                                value={formData.Category}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            >
                                <option value="">---- Select Category ----</option>
                                {dropdownValues.categories.map((category) => (
                                    <option key={category.cat_id} value={category.category}>{category.category}</option>
                                ))}
                            </select>
                        </div>
                        <div className="w-full md:w-1/2 px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Assign To</label>
                            <select
                                name="Assigned_Staff"
                                value={formData.Assigned_Staff}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            >
                                <option value="">---- Select Staff ----</option>
                                {dropdownValues.usernames.map((username) => (
                                    <option key={username.user_id} value={username.username}>{username.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                        >
                            {isLoading ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Submitting...
                                </>
                            ) : (
                                'Submit'
                            )}
                        </button>
                    </div>
                </form>
                {error && <div className="text-red-700 mt-4">{error}</div>}
            </div>
        </div>
    );
};

export default AdminTicketForm;


const UserTicketForm = ({ isOpen, onClose, onSubmit, error, dropdownValues }) => {
    const token = localStorage.getItem('token');
    let username, role, partner_code;
    if (token) {
        const decoded = jwtDecode(token); // Decode the token
        username = decoded.username;
        role = decoded.role; // Extract the role from the decoded token
        partner_code = decoded.partner_code;
    }
    const [isLoading, setIsLoading] = useState(false);

    const [formData, setFormData] = useState({
        Requested_by: username || '',
        Organization: role || '',
        Partner_code: setPartnerName(role) || '',
        Software_Name: '',
        Title: '',
        Description: '',
        Priority: '',
        Category: '',
        Status: 'Submitted',
        created_by: username || ''
    });

    const [selectedFile, setSelectedFile] = useState([]);
    const [filteredPartners, setFilteredPartners] = useState(dropdownValues.partners);
    const [filteredUsers, setFilteredUsers] = useState(dropdownValues.requested_by);

    useEffect(() => {
        const filterUsersByOrganization = () => {
            let filtered = dropdownValues.requested_by;

            if (formData.Organization === 'Admin') {
                filtered = dropdownValues.requested_by.filter(user => user.role === 'Admin');
            } else if (formData.Organization === 'Orbis') {
                filtered = dropdownValues.requested_by.filter(user => user.role === 'Orbis');
            } else if (formData.Organization === 'Partner') {
                filtered = dropdownValues.requested_by.filter(user => user.partner_code === formData.Partner_code);
            }

            setFilteredUsers(filtered);
        };

        filterUsersByOrganization();
    }, [formData.Organization, formData.Partner_code, dropdownValues.requested_by]);

    const handleChange = (e) => {
        const { name, value, type, files } = e.target;

        if (type === 'file') {
            setSelectedFile(Array.from(files)); // Convert FileList to Array
        } else {
            let newFormData = {
                ...formData,
                [name]: value
            };

            // If Organization field changes directly
            if (name === 'Organization') {
                newFormData.Partner_code = setPartnerName(value);

                // Filter partners only when organization is 'Partner'
                if (value === 'Partner') {
                    setFilteredPartners(dropdownValues.partners.filter(partner =>
                        partner.partner_code !== 'ADMIN' && partner.partner_code !== 'ORBIS' && partner.partner_code !== 'HELPDESK'
                    ));
                } else {
                    setFilteredPartners(dropdownValues.partners);
                }
            }

            setFormData(newFormData);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        const formDataToSubmit = new FormData();
        Object.keys(formData).forEach(key => {
            formDataToSubmit.append(key, formData[key]);
        });
        if (selectedFile.length > 0) {
            selectedFile.forEach((file, index) => {
                formDataToSubmit.append(`File_Path`, file);
            });
        }

        // Wait for the response from parent component
        const success = await onSubmit(formDataToSubmit);
        
        // Only clear the form if submission was successful
        if (success) {
            setFormData({
                Requested_by: username || '',
                Organization: role || '',
                Partner_code: setPartnerName(role) || '',
                Software_Name: '',
                Title: '',
                Description: '',
                Priority: '',
                Category: '',
                Status: 'Submitted',
                created_by: username || ''
            });
            setSelectedFile([]); // Clear selected files after successful submission
        }
        setIsLoading(false);
    };

    const isPartnerEditable = formData.Organization === 'Partner';

    if (!isOpen) {
        return null;
    }

    return (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center">
            <div className="bg-white p-8 rounded-lg shadow-lg relative w-2/4">
                <span className="self-right text-xl mb-8 font-bold whitespace-nowrap text-gray-900">ADD TICKET</span>
                <hr className='px-3 mb-4 my-4'></hr>
                <button
                    onClick={onClose}
                    className="absolute top-0 right-0 mt-2 mr-2 uppercase tracking-wide text-gray-700 text-sm font-bold mb-2 hover:text-gray-900"
                >
                    &times;
                </button>
                <form onSubmit={handleSubmit}>
                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full md:w-1/2 px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Organization</label>
                            <select
                                name="Organization"
                                value={formData.Organization}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                                disabled={role === 'Helpdesk' || role === 'Partner' || role === 'Orbis'}
                            >
                                <option value="">---- Select Organization ----</option>
                                {role !== 'Helpdesk' && role !== 'Partner' && role !== 'Orbis' && <option value="Admin">Admin</option>}
                                {role !== 'Helpdesk' && role !== 'Partner' && <option value="Orbis">Orbis</option>}
                                <option value="Partner">Partner</option>
                                <option value="Helpdesk-Vendor">Helpdesk Vendor</option>
                            </select>
                        </div>
                        <div className="w-full md:w-1/2 px-3 mb-4 md:mb-0">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Partner</label>
                            <select
                                name="Partner_code"
                                value={formData.Partner_code}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required={isPartnerEditable}
                                disabled={!isPartnerEditable}
                            >
                                <option value="">---- Select Partner ----</option>
                                {filteredPartners.map((partner) => (
                                    <option key={partner.partner_id} value={partner.partner_code}>{partner.partner_name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full md:w-1/2 px-3 mb-4 md:mb-0">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Requested By</label>
                            <select
                                name="Requested_by"
                                value={formData.Requested_by}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                                disabled
                            >
                                <option value="">---- Select User ----</option>
                                {filteredUsers.map((user) => (
                                    <option key={user.user_id} value={user.username}>{user.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="w-full md:w-1/2 px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Software</label>
                            <select
                                name="Software_Name"
                                value={formData.Software_Name}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            >
                                <option value="">---- Select Software ----</option>
                                {dropdownValues.softwares.map((software) => (
                                    <option key={software.sw_id} value={software.software_name}>{software.software_name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full md:w-1/2 px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Priority</label>
                            <select
                                name="Priority"
                                value={formData.Priority}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            >
                                <option value="">---- Select Priority ----</option>
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                                <option value="Critical">Critical</option>
                            </select>
                        </div>
                        <div className="w-full md:w-1/2 px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Title</label>
                            <input
                                type="text"
                                name="Title"
                                value={formData.Title}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            />
                        </div>
                    </div>
                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Description</label>
                            <textarea
                                type="text-field"
                                name="Description"
                                value={formData.Description}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            />

                        </div>
                    </div>
                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Attachment</label>
                            <label htmlFor="file-upload-user" className="flex items-center space-x-2 appearance-none block w-full bg-gray-200 text-gray-700 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500 cursor-pointer">
                                <svg class="w-6 h-6 text-gray-900" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
                                    <path stroke="currentColor" strokeLinejoin="round" strokeWidth="2" d="M10 3v4a1 1 0 0 1-1 1H5m14-4v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7.914a1 1 0 0 1 .293-.707l3.914-3.914A1 1 0 0 1 9.914 3H18a1 1 0 0 1 1 1Z"/>
                                </svg>
                                <span className="truncate">{selectedFile.length > 0 ? `${selectedFile.length} file(s) selected` : 'Choose File(s)'}</span>
                            </label>
                            <input
                                id="file-upload-user"
                                type="file"
                                name="File_Path"
                                onChange={handleChange}
                                className="hidden"
                                multiple
                            />
                        </div>
                    </div>

                    <hr className='px-3 mb-4 my-4'></hr>

                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full md:w-1/2 px-3 mb-4 md:mb-0">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Category</label>
                            <select
                                name="Category"
                                value={formData.Category}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            >
                                <option value="">---- Select Category ----</option>
                                {dropdownValues.categories.map((category) => (
                                    <option key={category.cat_id} value={category.category}>{category.category}</option>
                                ))}
                            </select>
                        </div>
                        <div className="w-full md:w-1/2 px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Status</label>
                            <select
                                name="Status"
                                value={formData.Status}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                                disabled
                            >
                                <option value="Submitted">Submitted</option>
                                <option value="Open">Open</option>
                                <option value="Closed">Closed</option>
                                <option value="Withdrawn">Withdrawn</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                        >
                            {isLoading ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Submitting...
                                </>
                            ) : (
                                'Submit'
                            )}
                        </button>
                    </div>
                </form>
                {error && <div className="text-red-700 mt-4">{error}</div>}
            </div>
        </div>
    );
};

export { UserTicketForm };



const HelpdeskTicketForm = ({ isOpen, onClose, onSubmit, error, dropdownValues }) => {
    const username = localStorage.getItem('username');
    const role = localStorage.getItem('role');
    const partnerCode = localStorage.getItem('partner_code');
    const [isLoading, setIsLoading] = useState(false);

    const [formData, setFormData] = useState({
        Requested_by: username || '',
        Organization: role === 'Helpdesk-Vendor' ? 'Helpdesk-Vendor' : '',
        Partner_code: role === 'Helpdesk-Vendor' ? partnerCode : '',
        Software_Name: '',
        Title: '',
        Description: '',
        Priority: '',
        Category: '',
        Status: 'Submitted',
        Assigned_Staff: '',
        created_by: username || ''
    });

    const [selectedFile, setSelectedFile] = useState([]);
    const [filteredPartners, setFilteredPartners] = useState(dropdownValues.partners);
    const [filteredUsers, setFilteredUsers] = useState(dropdownValues.requested_by);

    useEffect(() => {
        const filterUsersByOrganization = () => {
            let filtered = dropdownValues.requested_by;

            if (formData.Organization === 'Admin') {
                filtered = dropdownValues.requested_by.filter(user => user.role === 'Admin');
            } else if (formData.Organization === 'Internal') {
                filtered = dropdownValues.requested_by.filter(user => user.role === 'Orbis User');
            } else if (formData.Organization === 'Partner') {
                filtered = dropdownValues.requested_by.filter(user => user.partner_code === formData.Partner_code);
            }

            setFilteredUsers(filtered);
        };

        filterUsersByOrganization();
    }, [formData.Organization, formData.Partner_code, dropdownValues.requested_by]);

    const handleChange = (e) => {
        const { name, value, type, files } = e.target;

        if (type === 'file') {
            setSelectedFile(Array.from(files)); // Convert FileList to Array
        } else {
            let newFormData = {
                ...formData,
                [name]: value
            };

            // If Organization field changes directly
            if (name === 'Organization') {
                newFormData.Partner_code = setPartnerName(value);

                // Filter partners only when organization is 'Partner'
                if (value === 'Partner') {
                    setFilteredPartners(dropdownValues.partners.filter(partner =>
                        partner.partner_code !== 'ADMIN' && partner.partner_code !== 'ORBIS' && partner.partner_code !== 'HELPDESK'
                    ));
                } else {
                    setFilteredPartners(dropdownValues.partners);
                }
            }

            setFormData(newFormData);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        const formDataToSubmit = new FormData();
        Object.keys(formData).forEach(key => {
            formDataToSubmit.append(key, formData[key]);
        });
        if (selectedFile.length > 0) {
            selectedFile.forEach((file, index) => {
                formDataToSubmit.append(`File_Path`, file);
            });
        }

        // Wait for the response from parent component
        const success = await onSubmit(formDataToSubmit);
        
        // Only clear the form if submission was successful
        if (success) {
            setFormData({
                Requested_by: username || '',
                Organization: role === 'Helpdesk-Vendor' ? 'Helpdesk-Vendor' : '',
                Partner_code: role === 'Helpdesk-Vendor' ? partnerCode : '',
                Software_Name: '',
                Title: '',
                Description: '',
                Priority: '',
                Category: '',
                Status: 'Submitted',
                Assigned_Staff: '',
                created_by: username || ''
            });
            setSelectedFile([]); // Clear selected files after successful submission
        }
        setIsLoading(false);
    };

    const isPartnerEditable = formData.Organization === 'Partner';

    if (!isOpen) {
        return null;
    }

    return (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center">
            <div className="bg-white p-8 rounded-lg shadow-lg relative w-2/4">
                <span className="self-right text-xl mb-8 font-bold whitespace-nowrap text-gray-900">ADD TICKET</span>
                <hr className='px-3 mb-4 my-4'></hr>
                <button
                    onClick={onClose}
                    className="absolute top-0 right-0 mt-2 mr-2 uppercase tracking-wide text-gray-700 text-sm font-bold mb-2 hover:text-gray-900"
                >
                    &times;
                </button>
                <form onSubmit={handleSubmit}>
                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full md:w-1/2 px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Organization</label>
                            <select
                                name="Organization"
                                value={formData.Organization}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                                disabled={role === 'Helpdesk' || role === 'Partner' || role === 'Orbis'}
                            >
                                <option value="">---- Select Organization ----</option>
                                {role !== 'Helpdesk' && role !== 'Partner' && role !== 'Orbis' && <option value="Admin">Admin</option>}
                                {role !== 'Helpdesk' && role !== 'Partner' && <option value="Orbis">Orbis</option>}
                                <option value="Partner">Partner</option>
                                <option value="Helpdesk-Vendor">Helpdesk Vendor</option>
                            </select>
                        </div>
                        <div className="w-full md:w-1/2 px-3 mb-4 md:mb-0">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Partner</label>
                            <select
                                name="Partner_code"
                                value={formData.Partner_code}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required={isPartnerEditable}
                                disabled={!isPartnerEditable}
                            >
                                <option value="">---- Select Partner ----</option>
                                {filteredPartners.map((partner) => (
                                    <option key={partner.partner_code} value={partner.partner_code}>
                                        {partner.partner_name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full md:w-1/2 px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Requested By</label>
                            <select
                                name="Requested_by"
                                value={formData.Requested_by}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                                disabled
                            >
                                <option value="">---- Select User ----</option>
                                {filteredUsers.map((user) => (
                                    <option key={user.user_id} value={user.username}>{user.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="w-full md:w-1/2 px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Software</label>
                            <select
                                name="Software_Name"
                                value={formData.Software_Name}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            >
                                <option value="">---- Select Software ----</option>
                                {dropdownValues.softwares.map((software) => (
                                    <option key={software.sw_id} value={software.software_name}>{software.software_name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full md:w-1/2 px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Priority</label>
                            <select
                                name="Priority"
                                value={formData.Priority}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            >
                                <option value="">---- Select Priority ----</option>
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                                <option value="Critical">Critical</option>
                            </select>
                        </div>
                        <div className="w-full md:w-1/2 px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Title</label>
                            <input
                                type="text"
                                name="Title"
                                value={formData.Title}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            />
                        </div>
                    </div>
                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Description</label>
                            <textarea
                                type="text-field"
                                name="Description"
                                value={formData.Description}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            />

                        </div>
                    </div>
                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Attachment</label>
                            <label htmlFor="file-upload-helpdesk" className="flex items-center space-x-2 appearance-none block w-full bg-gray-200 text-gray-700 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500 cursor-pointer">
                                <svg class="w-6 h-6 text-gray-900" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
                                    <path stroke="currentColor" strokeLinejoin="round" strokeWidth="2" d="M10 3v4a1 1 0 0 1-1 1H5m14-4v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7.914a1 1 0 0 1 .293-.707l3.914-3.914A1 1 0 0 1 9.914 3H18a1 1 0 0 1 1 1Z"/>
                                </svg>
                                <span className="truncate">{selectedFile.length > 0 ? `${selectedFile.length} file(s) selected` : 'Choose File(s)'}</span>
                            </label>
                            <input
                                id="file-upload-helpdesk"
                                type="file"
                                name="File_Path"
                                onChange={handleChange}
                                className="hidden"
                                multiple
                            />
                        </div>
                    </div>

                    <hr className='px-3 mb-4 my-4'></hr>

                    <div className="flex flex-wrap -mx-3 mb-4">
                        <div className="w-full md:w-1/2 px-3 mb-4 md:mb-0">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Category</label>
                            <select
                                name="Category"
                                value={formData.Category}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            >
                                <option value="">---- Select Category ----</option>
                                {dropdownValues.categories.map((category) => (
                                    <option key={category.cat_id} value={category.category}>
                                        {category.category}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="w-full md:w-1/2 px-3">
                            <label className="block uppercase tracking-wide text-gray-700 text-sm font-bold mb-2">Status</label>
                            <select
                                name="Status"
                                value={formData.Status}
                                onChange={handleChange}
                                className="appearance-none block w-full bg-gray-200 text-gray-700 border border-gray-200 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-white focus:border-gray-500"
                                required
                            >
                                <option value="Submitted">Submitted</option>
                                <option value="Open">Open</option>
                                <option value="Closed">Closed</option>
                                <option value="Withdrawn">Withdrawn</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                        >
                            {isLoading ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Submitting...
                                </>
                            ) : (
                                'Submit'
                            )}
                        </button>
                    </div>
                </form>
                {error && <div className="text-red-700 mt-4">{error}</div>}
            </div>
        </div>
    );
};

export { HelpdeskTicketForm };