import React, { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { X, ChevronDown, ChevronUp } from 'lucide-react';

const AddPartyModal = ({ show, onClose, onSave, party, defaultType = 'customer' }) => {
  const { isBootstrap } = useTheme();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    alternateNumber: '', // NEW FIELD
    email: '', // NEW FIELD
    address: '', // NEW FIELD - general address
    openingBalance: '',
    balanceType: 'receivable', // 'receivable' (You Got) or 'payable' (You Gave)
    type: defaultType, // 'customer' or 'supplier'
    gstNumber: '',
    shippingAddress: {
      flatBuilding: '',
      areaLocality: '',
      pinCode: '',
      city: '',
      state: ''
    },
    billingAddress: {
      flatBuilding: '',
      areaLocality: '',
      pinCode: '',
      city: '',
      state: ''
    },
    sameAsBilling: true
  });
  const [showAddressSection, setShowAddressSection] = useState(false);
  const [errors, setErrors] = useState({});

  // Load party data if editing
  useEffect(() => {
    if (party) {
      setFormData({
        name: party.name || '',
        phone: party.phone || '',
        alternateNumber: party.alternateNumber || '',
        email: party.email || '',
        address: party.address || '',
        openingBalance: party.openingBalance || '',
        balanceType: party.balanceType || 'receivable',
        type: party.type || defaultType,
        gstNumber: party.gstNumber || '',
        shippingAddress: party.shippingAddress || {
          flatBuilding: '',
          areaLocality: '',
          pinCode: '',
          city: '',
          state: ''
        },
        billingAddress: party.billingAddress || {
          flatBuilding: '',
          areaLocality: '',
          pinCode: '',
          city: '',
          state: ''
        },
        sameAsBilling: party.sameAsBilling !== undefined ? party.sameAsBilling : true
      });
      if (party.gstNumber || party.shippingAddress?.flatBuilding) {
        setShowAddressSection(true);
      }
    } else {
      // Reset form for new party
      setFormData({
        name: '',
        phone: '',
        alternateNumber: '',
        email: '',
        address: '',
        openingBalance: '',
        balanceType: 'receivable',
        type: defaultType,
        gstNumber: '',
        shippingAddress: {
          flatBuilding: '',
          areaLocality: '',
          pinCode: '',
          city: '',
          state: ''
        },
        billingAddress: {
          flatBuilding: '',
          areaLocality: '',
          pinCode: '',
          city: '',
          state: ''
        },
        sameAsBilling: true
      });
      setShowAddressSection(false);
    }
    setErrors({});
  }, [party, defaultType, show]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name.startsWith('shipping.')) {
      const field = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        shippingAddress: {
          ...prev.shippingAddress,
          [field]: value
        }
      }));
    } else if (name.startsWith('billing.')) {
      const field = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        billingAddress: {
          ...prev.billingAddress,
          [field]: value
        }
      }));
    } else if (type === 'checkbox') {
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const validate = () => {
    const newErrors = {};

    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Party name is required';
    }

    // Email validation (if provided)
    if (formData.email && formData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        newErrors.email = 'Please enter a valid email address';
      }
    }

    // Phone number validation (if provided)
    if (formData.phone && formData.phone.trim()) {
      const phoneRegex = /^[0-9]{10}$/;
      if (!phoneRegex.test(formData.phone.replace(/\s/g, ''))) {
        newErrors.phone = 'Please enter a valid 10-digit phone number';
      }
    }

    // Alternate number validation (if provided)
    if (formData.alternateNumber && formData.alternateNumber.trim()) {
      const phoneRegex = /^[0-9]{10}$/;
      if (!phoneRegex.test(formData.alternateNumber.replace(/\s/g, ''))) {
        newErrors.alternateNumber = 'Please enter a valid 10-digit phone number';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    // For customers, set balance to 0 (calculated from invoices/payments)
    // For suppliers, use the entered opening balance
    const isCustomer = formData.type === 'customer';

    const partyData = {
      ...formData,
      currentBalance: isCustomer ? 0 : (parseFloat(formData.openingBalance) || 0),
      openingBalance: isCustomer ? 0 : (parseFloat(formData.openingBalance) || 0),
      balanceType: isCustomer ? 'receivable' : formData.balanceType,
      transactions: []
    };

    onSave(partyData);
    onClose();
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      ></div>

      {/* Modal */}
      <div className="flex items-center justify-center min-h-screen p-4">
        <div
          className="relative bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 sticky top-0 bg-white z-10">
            <h2 className="text-lg font-semibold text-gray-900">
              {party ? 'Edit Party' : 'Add New Party'}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-4">
            {/* Party Name */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Party Name
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter Party Name"
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                  errors.name ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.name && (
                <p className="text-red-500 text-xs mt-1">{errors.name}</p>
              )}
            </div>

            {/* Phone Number */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Contact Number <span className="text-gray-400 text-xs">(optional)</span>
              </label>
              <div className="flex">
                <span className="inline-flex items-center px-3 border border-r-0 border-gray-300 bg-gray-50 text-gray-500 rounded-l-lg">
                  +91
                </span>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="Enter Contact Number"
                  className={`flex-1 px-3 py-2 border rounded-r-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                    errors.phone ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
              </div>
              {errors.phone && (
                <p className="text-red-500 text-xs mt-1">{errors.phone}</p>
              )}
            </div>

            {/* Alternate Number - NEW FIELD */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Alternate Number <span className="text-gray-400 text-xs">(optional)</span>
              </label>
              <div className="flex">
                <span className="inline-flex items-center px-3 border border-r-0 border-gray-300 bg-gray-50 text-gray-500 rounded-l-lg">
                  +91
                </span>
                <input
                  type="tel"
                  name="alternateNumber"
                  value={formData.alternateNumber}
                  onChange={handleChange}
                  placeholder="Enter Alternate Number"
                  className={`flex-1 px-3 py-2 border rounded-r-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                    errors.alternateNumber ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
              </div>
              {errors.alternateNumber && (
                <p className="text-red-500 text-xs mt-1">{errors.alternateNumber}</p>
              )}
            </div>

            {/* Email ID - NEW FIELD */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email ID <span className="text-gray-400 text-xs">(optional)</span>
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter Email ID"
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                  errors.email ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.email && (
                <p className="text-red-500 text-xs mt-1">{errors.email}</p>
              )}
            </div>

            {/* Address - NEW FIELD */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Address <span className="text-gray-400 text-xs">(optional)</span>
              </label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Enter Address"
                rows="3"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
              />
            </div>

            {/* Opening Balance - ONLY FOR SUPPLIERS */}
            {formData.type === 'supplier' && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Opening Balance <span className="text-gray-400 text-xs">(optional)</span>
                </label>
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                      ₹
                    </span>
                    <input
                      type="number"
                      name="openingBalance"
                      value={formData.openingBalance}
                      onChange={handleChange}
                      placeholder="Enter amount"
                      className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                  <select
                    name="balanceType"
                    value={formData.balanceType}
                    onChange={handleChange}
                    className={`px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                      formData.balanceType === 'receivable' ? 'border-green-500 text-green-600' : 'border-red-500 text-red-600'
                    }`}
                  >
                    <option value="receivable" className="text-green-600">You Got</option>
                    <option value="payable" className="text-red-600">You Gave</option>
                  </select>
                </div>
              </div>
            )}

            {/* Who are they? */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Who are they?
              </label>
              <div className="flex gap-4">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="type"
                    value="customer"
                    checked={formData.type === 'customer'}
                    onChange={handleChange}
                    className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Customer</span>
                </label>
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="type"
                    value="supplier"
                    checked={formData.type === 'supplier'}
                    onChange={handleChange}
                    className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Supplier</span>
                </label>
              </div>
            </div>

            {/* Add GSTIN & Address (Optional) - Collapsible */}
            <div className="mb-4">
              <button
                type="button"
                onClick={() => setShowAddressSection(!showAddressSection)}
                className="flex items-center justify-between w-full text-left text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
              >
                <span>Add GSTIN & Address (Optional)</span>
                {showAddressSection ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {showAddressSection && (
                <div className="mt-4 space-y-4 border-t border-gray-200 pt-4">
                  {/* GSTIN */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      GSTIN
                    </label>
                    <input
                      type="text"
                      name="gstNumber"
                      value={formData.gstNumber}
                      onChange={handleChange}
                      placeholder="Add GSTIN"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>

                  {/* Shipping Address */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Shipping Address
                    </label>
                    <input
                      type="text"
                      name="shipping.flatBuilding"
                      value={formData.shippingAddress.flatBuilding}
                      onChange={handleChange}
                      placeholder="Flat / Building Number"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent mb-2"
                    />
                    <input
                      type="text"
                      name="shipping.areaLocality"
                      value={formData.shippingAddress.areaLocality}
                      onChange={handleChange}
                      placeholder="Area / Locality"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent mb-2"
                    />
                    <input
                      type="text"
                      name="shipping.pinCode"
                      value={formData.shippingAddress.pinCode}
                      onChange={handleChange}
                      placeholder="PIN Code"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent mb-2"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        name="shipping.city"
                        value={formData.shippingAddress.city}
                        onChange={handleChange}
                        placeholder="City"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                      <input
                        type="text"
                        name="shipping.state"
                        value={formData.shippingAddress.state}
                        onChange={handleChange}
                        placeholder="State"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  {/* Same as Billing Address */}
                  <div>
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        name="sameAsBilling"
                        checked={formData.sameAsBilling}
                        onChange={handleChange}
                        className="w-4 h-4 text-primary-600 focus:ring-primary-500 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700">
                        Shipping address same as billing address
                      </span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Submit Button */}
            <div className="mt-6">
              <button
                type="submit"
                className="w-full px-4 py-3 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors font-medium"
              >
                {party ? 'Update' : 'Add'} {formData.type === 'customer' ? 'Customer' : 'Supplier'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddPartyModal;


