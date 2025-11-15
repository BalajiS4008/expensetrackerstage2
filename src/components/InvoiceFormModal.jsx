import React, { useState, useEffect } from 'react';
import { useData } from '../context/DataContext';
import { X, Plus, Trash2, AlertCircle, Eye, Building2, User } from 'lucide-react';
import { generateId } from '../utils/dataManager';
import InvoicePreviewModal from './InvoicePreviewModal';

const InvoiceFormModal = ({ invoice, onClose, onSave }) => {
  const { data } = useData();
  const companyProfile = data.settings?.companyProfile || {};
  const invoiceSettings = data.settings?.invoiceSettings || { prefix: 'INV', nextNumber: 1 };
  const measurementUnits = data.settings?.measurementUnits || ['sq.ft', 'kg', 'piece', 'meter', 'ft'];

  const [formData, setFormData] = useState({
    invoiceNumber: invoice?.invoiceNumber || `${invoiceSettings.prefix}-${String(invoiceSettings.nextNumber).padStart(4, '0')}`,
    date: invoice?.date || new Date().toISOString().split('T')[0],
    
    // Client details
    clientName: invoice?.clientName || '',
    clientAddress: invoice?.clientAddress || '',
    clientPhone: invoice?.clientPhone || '',
    clientEmail: invoice?.clientEmail || '',
    
    // Company details (editable per invoice)
    companyName: invoice?.companyName || companyProfile.companyName || '',
    companyAddress: invoice?.companyAddress || companyProfile.address || '',
    companyPhone: invoice?.companyPhone || companyProfile.phone || '',
    companyEmail: invoice?.companyEmail || companyProfile.email || '',
    companyGST: invoice?.companyGST || companyProfile.gstNumber || '',
    companyLogo: invoice?.companyLogo || companyProfile.logo || '',
    
    // Line items
    items: invoice?.items || [{ id: generateId(), description: '', measurementValue: 0, unit: '', quantity: 1, rate: 0, amount: 0 }],
    
    // Payment details
    paymentMethod: invoice?.paymentMethod || 'CASH',
    gstEnabled: invoice?.gstEnabled !== undefined ? invoice.gstEnabled : true,
    gstPercentage: invoice?.gstPercentage || 18,
    
    // Calculated fields
    subtotal: invoice?.subtotal || 0,
    gstAmount: invoice?.gstAmount || 0,
    grandTotal: invoice?.grandTotal || 0,
    
    status: invoice?.status || 'pending',
    notes: invoice?.notes || ''
  });

  const [errors, setErrors] = useState({});
  const [showPreview, setShowPreview] = useState(false);

  // Calculate totals whenever items or GST changes
  useEffect(() => {
    calculateTotals();
  }, [formData.items, formData.gstEnabled, formData.gstPercentage]);

  const calculateTotals = () => {
    const subtotal = formData.items.reduce((sum, item) => sum + (item.amount || 0), 0);
    const gstAmount = formData.gstEnabled ? (subtotal * formData.gstPercentage) / 100 : 0;
    const grandTotal = subtotal + gstAmount;

    setFormData(prev => ({
      ...prev,
      subtotal,
      gstAmount,
      grandTotal
    }));
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...formData.items];
    newItems[index][field] = value;

    // Auto-calculate amount: MeasurementValue × Qty × Rate
    // If measurementValue is empty or 0, treat it as 1 (so calculation becomes Qty × Rate)
    if (field === 'measurementValue' || field === 'quantity' || field === 'rate') {
      const measurementValue = parseFloat(newItems[index].measurementValue) || 1;
      const quantity = parseFloat(newItems[index].quantity) || 0;
      const rate = parseFloat(newItems[index].rate) || 0;
      newItems[index].amount = measurementValue * quantity * rate;
    }

    setFormData({ ...formData, items: newItems });
  };

  const handleIncrement = (index, field) => {
    const newItems = [...formData.items];
    const currentValue = parseFloat(newItems[index][field]) || 0;
    // Round to whole number when using increment buttons
    newItems[index][field] = Math.round(currentValue) + 1;

    // Auto-calculate amount: MeasurementValue × Qty × Rate
    // If measurementValue is empty or 0, treat it as 1 (so calculation becomes Qty × Rate)
    const measurementValue = parseFloat(newItems[index].measurementValue) || 1;
    const quantity = parseFloat(newItems[index].quantity) || 0;
    const rate = parseFloat(newItems[index].rate) || 0;
    newItems[index].amount = measurementValue * quantity * rate;

    setFormData({ ...formData, items: newItems });
  };

  const handleDecrement = (index, field) => {
    const newItems = [...formData.items];
    const currentValue = parseFloat(newItems[index][field]) || 0;
    // Round to whole number when using decrement buttons, minimum 0
    newItems[index][field] = Math.max(0, Math.round(currentValue) - 1);

    // Auto-calculate amount: MeasurementValue × Qty × Rate
    // If measurementValue is empty or 0, treat it as 1 (so calculation becomes Qty × Rate)
    const measurementValue = parseFloat(newItems[index].measurementValue) || 1;
    const quantity = parseFloat(newItems[index].quantity) || 0;
    const rate = parseFloat(newItems[index].rate) || 0;
    newItems[index].amount = measurementValue * quantity * rate;

    setFormData({ ...formData, items: newItems });
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { id: generateId(), description: '', measurementValue: 0, unit: '', quantity: 1, rate: 0, amount: 0 }]
    });
  };

  const removeItem = (index) => {
    if (formData.items.length > 1) {
      const newItems = formData.items.filter((_, i) => i !== index);
      setFormData({ ...formData, items: newItems });
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.clientName.trim()) {
      newErrors.clientName = 'Client name is required';
    }

    if (!formData.companyName.trim()) {
      newErrors.companyName = 'Company name is required';
    }

    if (formData.items.length === 0 || !formData.items.some(item => item.description.trim())) {
      newErrors.items = 'At least one item with description is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePreview = () => {
    if (!validateForm()) {
      return;
    }
    setShowPreview(true);
  };

  const handleSave = (finalData) => {
    onSave(finalData);
  };

  if (showPreview) {
    return (
      <InvoicePreviewModal
        formData={formData}
        onBack={() => setShowPreview(false)}
        onSave={handleSave}
        isEditing={!!invoice}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-7xl w-full my-8 max-h-[95vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-8 py-6 border-b border-gray-200 bg-gradient-to-r from-primary-50 to-blue-50">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {invoice ? 'Edit Invoice' : 'Create New Invoice'}
              </h2>
              <p className="text-sm text-gray-600 mt-1">Fill in the details below to generate a professional invoice</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/50 rounded-lg transition-colors"
              aria-label="Close"
            >
              <X className="w-6 h-6 text-gray-600" />
            </button>
          </div>
        </div>

        <form className="p-8 space-y-8">
          {/* Invoice Header Section */}
          <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <div className="w-1 h-6 bg-primary-600 rounded"></div>
              Invoice Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="label">Invoice Number</label>
                <input
                  type="text"
                  value={formData.invoiceNumber}
                  className="input bg-gray-100 font-semibold text-primary-600"
                  readOnly
                />
                <p className="text-xs text-gray-500 mt-1">Auto-generated</p>
              </div>
              <div>
                <label className="label">
                  Invoice Date <span className="text-danger-600">*</span>
                </label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="label">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="input"
                >
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
          </div>

          {/* Company and Client Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Company Details */}
            <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary-600" />
                Your Company Details
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="label">
                    Company Name <span className="text-danger-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.companyName}
                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                    className={`input ${errors.companyName ? 'border-danger-500' : ''}`}
                    placeholder="Your Company Name"
                  />
                  {errors.companyName && (
                    <p className="text-sm text-danger-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      {errors.companyName}
                    </p>
                  )}
                </div>
                <div>
                  <label className="label">Address</label>
                  <textarea
                    value={formData.companyAddress}
                    onChange={(e) => setFormData({ ...formData, companyAddress: e.target.value })}
                    className="input"
                    rows="2"
                    placeholder="Company address"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Phone</label>
                    <input
                      type="text"
                      value={formData.companyPhone}
                      onChange={(e) => setFormData({ ...formData, companyPhone: e.target.value })}
                      className="input"
                      placeholder="Phone"
                    />
                  </div>
                  <div>
                    <label className="label">Email</label>
                    <input
                      type="email"
                      value={formData.companyEmail}
                      onChange={(e) => setFormData({ ...formData, companyEmail: e.target.value })}
                      className="input"
                      placeholder="Email"
                    />
                  </div>
                </div>
                <div>
                  <label className="label">GST Number</label>
                  <input
                    type="text"
                    value={formData.companyGST}
                    onChange={(e) => setFormData({ ...formData, companyGST: e.target.value })}
                    className="input"
                    placeholder="GST Number"
                  />
                </div>
              </div>
            </div>

            {/* Client Details */}
            <div className="bg-green-50 rounded-xl p-6 border border-green-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-success-600" />
                Client Details
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="label">
                    Client Name <span className="text-danger-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.clientName}
                    onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                    className={`input ${errors.clientName ? 'border-danger-500' : ''}`}
                    placeholder="Client name"
                  />
                  {errors.clientName && (
                    <p className="text-sm text-danger-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      {errors.clientName}
                    </p>
                  )}
                </div>
                <div>
                  <label className="label">Address</label>
                  <textarea
                    value={formData.clientAddress}
                    onChange={(e) => setFormData({ ...formData, clientAddress: e.target.value })}
                    className="input"
                    rows="2"
                    placeholder="Client address"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Phone</label>
                    <input
                      type="text"
                      value={formData.clientPhone}
                      onChange={(e) => setFormData({ ...formData, clientPhone: e.target.value })}
                      className="input"
                      placeholder="Phone"
                    />
                  </div>
                  <div>
                    <label className="label">Email</label>
                    <input
                      type="email"
                      value={formData.clientEmail}
                      onChange={(e) => setFormData({ ...formData, clientEmail: e.target.value })}
                      className="input"
                      placeholder="Email"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="bg-white rounded-xl p-6 border-2 border-gray-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <div className="w-1 h-6 bg-primary-600 rounded"></div>
                Line Items
              </h3>
              <button
                type="button"
                onClick={addItem}
                className="btn btn-secondary text-sm flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Item
              </button>
            </div>

            {errors.items && (
              <div className="mb-4 p-3 bg-danger-50 border border-danger-200 rounded-lg">
                <p className="text-sm text-danger-600 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  {errors.items}
                </p>
              </div>
            )}

            <div className="overflow-x-auto rounded-lg border border-gray-200 shadow-sm">
              <table className="w-full border-collapse table-fixed">
                <thead>
                  <tr className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-300">
                    <th className="text-left py-4 px-3 text-sm font-bold text-gray-800" style={{width: '20%'}}>Description</th>
                    <th className="text-center py-4 px-2 text-sm font-bold text-gray-800" style={{width: '16%'}}>Measurement Value</th>
                    <th className="text-left py-4 px-2 text-sm font-bold text-gray-800" style={{width: '10%'}}>Unit</th>
                    <th className="text-center py-4 px-2 text-sm font-bold text-gray-800" style={{width: '14%'}}>Qty</th>
                    <th className="text-center py-4 px-2 text-sm font-bold text-gray-800" style={{width: '14%'}}>Rate (₹)</th>
                    <th className="text-right py-4 px-3 text-sm font-bold text-gray-800" style={{width: '14%'}}>Amount (₹)</th>
                    <th className="text-center py-4 px-2 text-sm font-bold text-gray-800" style={{width: '4%'}}></th>
                  </tr>
                </thead>
                <tbody>
                  {formData.items.map((item, index) => (
                    <tr key={item.id} className="border-b border-gray-200 hover:bg-blue-50/30 transition-colors">
                      <td className="py-3 px-3">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                          className="w-full px-2 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                          placeholder="Item description"
                        />
                      </td>
                      <td className="py-3 px-2">
                        <div className="flex items-center gap-1 justify-center">
                          <button
                            type="button"
                            onClick={() => handleDecrement(index, 'measurementValue')}
                            className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200 active:bg-gray-300 rounded text-gray-700 font-bold transition-all text-sm"
                            title="Decrease measurement value"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            value={item.measurementValue}
                            onChange={(e) => handleItemChange(index, 'measurementValue', e.target.value)}
                            className="w-full px-2 py-2 text-sm text-center border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                            min="0"
                            placeholder="0"
                          />
                          <button
                            type="button"
                            onClick={() => handleIncrement(index, 'measurementValue')}
                            className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200 active:bg-gray-300 rounded text-gray-700 font-bold transition-all text-sm"
                            title="Increase measurement value"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <select
                          value={item.unit}
                          onChange={(e) => handleItemChange(index, 'unit', e.target.value)}
                          className="w-full px-2 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                        >
                          <option value="">Unit</option>
                          {measurementUnits.map((unit, idx) => (
                            <option key={idx} value={unit}>
                              {unit}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-2">
                        <div className="flex items-center gap-1 justify-center">
                          <button
                            type="button"
                            onClick={() => handleDecrement(index, 'quantity')}
                            className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200 active:bg-gray-300 rounded text-gray-700 font-bold transition-all text-sm"
                            title="Decrease quantity"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                            className="w-full px-2 py-2 text-sm text-center border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                            min="0"
                          />
                          <button
                            type="button"
                            onClick={() => handleIncrement(index, 'quantity')}
                            className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200 active:bg-gray-300 rounded text-gray-700 font-bold transition-all text-sm"
                            title="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <div className="flex items-center gap-1 justify-center">
                          <button
                            type="button"
                            onClick={() => handleDecrement(index, 'rate')}
                            className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200 active:bg-gray-300 rounded text-gray-700 font-bold transition-all text-sm"
                            title="Decrease rate"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            value={item.rate}
                            onChange={(e) => handleItemChange(index, 'rate', e.target.value)}
                            className="w-full px-2 py-2 text-sm text-center border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                            min="0"
                          />
                          <button
                            type="button"
                            onClick={() => handleIncrement(index, 'rate')}
                            className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200 active:bg-gray-300 rounded text-gray-700 font-bold transition-all text-sm"
                            title="Increase rate"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-right font-bold text-base text-gray-900 bg-gray-50 px-2 py-2 rounded-md">
                          ₹{item.amount.toFixed(2)}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          disabled={formData.items.length === 1}
                          className={`p-2 rounded-md transition-all ${
                            formData.items.length === 1
                              ? 'text-gray-300 cursor-not-allowed'
                              : 'text-danger-600 hover:bg-danger-100'
                          }`}
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Summary */}
            <div className="mt-6 flex justify-end">
              <div className="w-full md:w-1/2 lg:w-1/3 space-y-3 bg-gray-50 p-6 rounded-xl border border-gray-200">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 font-medium">Subtotal:</span>
                  <span className="font-semibold text-gray-900">₹{formData.subtotal.toFixed(2)}</span>
                </div>
                {formData.gstEnabled && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 font-medium">GST ({formData.gstPercentage}%):</span>
                    <span className="font-semibold text-gray-900">₹{formData.gstAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg border-t-2 border-gray-300 pt-3">
                  <span className="font-bold text-gray-900">Grand Total:</span>
                  <span className="font-bold text-primary-600">₹{formData.grandTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* GST Configuration */}
          <div className="bg-yellow-50 rounded-xl p-6 border border-yellow-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <div className="w-1 h-6 bg-yellow-600 rounded"></div>
              GST Configuration
            </h3>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.gstEnabled}
                    onChange={(e) => setFormData({ ...formData, gstEnabled: e.target.checked })}
                    className="w-5 h-5 text-primary-600 rounded"
                  />
                  <div>
                    <span className="text-sm font-medium text-gray-700">Enable GST</span>
                    <p className="text-xs text-gray-500">Include GST in this invoice</p>
                  </div>
                </label>
              </div>

              {formData.gstEnabled && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="label">GST Percentage (%)</label>
                    <input
                      type="number"
                      value={formData.gstPercentage}
                      onChange={(e) => setFormData({ ...formData, gstPercentage: parseFloat(e.target.value) || 0 })}
                      className="input"
                      min="0"
                      max="100"
                      step="0.01"
                      placeholder="e.g., 18"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Common rates: 5%, 12%, 18%, 28%
                    </p>
                  </div>
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center">
                    <div>
                      <p className="text-sm font-medium text-green-900">GST Amount</p>
                      <p className="text-lg font-bold text-green-700">₹{formData.gstAmount.toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Payment Details */}
          <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <div className="w-1 h-6 bg-primary-600 rounded"></div>
              Payment Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="label">Payment Method</label>
                <select
                  value={formData.paymentMethod}
                  onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                  className="input"
                >
                  <option value="CASH">CASH</option>
                  <option value="ONLINE">ONLINE</option>
                  <option value="CHEQUE">CHEQUE</option>
                  <option value="UPI">UPI</option>
                </select>
              </div>
              <div>
                <label className="label">Notes (Optional)</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="input"
                  rows="1"
                  placeholder="Additional notes"
                />
              </div>
            </div>
          </div>
        </form>

        {/* Footer Actions */}
        <div className="px-8 py-6 border-t border-gray-200 bg-gray-50 flex items-center justify-between rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary px-6"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handlePreview}
            className="btn btn-primary px-8 flex items-center gap-2 shadow-lg hover:shadow-xl transition-shadow"
          >
            <Eye className="w-5 h-5" />
            Preview Invoice
          </button>
        </div>
      </div>
    </div>
  );
};

export default InvoiceFormModal;

