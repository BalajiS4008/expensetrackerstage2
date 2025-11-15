import React, { useState } from 'react';
import { X, ArrowLeft, Download, Settings as SettingsIcon, Check } from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/dataManager';
import { generateInvoicePDF } from '../utils/invoiceTemplates';
import { useData } from '../context/DataContext';

const InvoicePreviewModal = ({ formData: initialFormData, onBack, onSave, isEditing }) => {
  const { data, updateInvoiceSettings } = useData();
  const signatureSettings = data.settings?.signatureSettings || { type: 'none' };
  const invoiceSettings = data.settings?.invoiceSettings || {};
  const defaultTemplate = invoiceSettings.defaultTemplate || 'classic';

  const [formData, setFormData] = useState(initialFormData);
  const [selectedTemplate, setSelectedTemplate] = useState(defaultTemplate);
  const [customMessage, setCustomMessage] = useState(formData.notes || '');
  const [showSettings, setShowSettings] = useState(true);

  const templates = [
    {
      id: 'classic',
      name: 'Classic',
      description: 'Traditional layout with clean design',
      preview: '/templates/classic-preview.png'
    },
    {
      id: 'modern',
      name: 'Modern',
      description: 'Contemporary design with colored accents',
      preview: '/templates/modern-preview.png'
    },
    {
      id: 'minimal',
      name: 'Minimal',
      description: 'Simple black & white layout',
      preview: '/templates/minimal-preview.png'
    },
    {
      id: 'professional',
      name: 'Professional',
      description: 'Formal design with structured sections',
      preview: '/templates/professional-preview.png'
    },
    {
      id: 'corporate',
      name: 'Corporate Blue',
      description: 'Modern corporate design with navy blue and gold accents',
      preview: '/templates/corporate-preview.png'
    }
  ];

  const handleTemplateChange = (templateId) => {
    setSelectedTemplate(templateId);

    // Save as default template
    updateInvoiceSettings({
      ...invoiceSettings,
      defaultTemplate: templateId
    });
  };

  const handleGSTToggle = (enabled) => {
    const subtotal = formData.subtotal;
    const gstAmount = enabled ? (subtotal * formData.gstPercentage) / 100 : 0;
    const grandTotal = subtotal + gstAmount;

    setFormData({
      ...formData,
      gstEnabled: enabled,
      gstAmount,
      grandTotal
    });
  };

  const handleGSTPercentageChange = (percentage) => {
    const subtotal = formData.subtotal;
    const gstAmount = formData.gstEnabled ? (subtotal * percentage) / 100 : 0;
    const grandTotal = subtotal + gstAmount;

    setFormData({
      ...formData,
      gstPercentage: percentage,
      gstAmount,
      grandTotal
    });
  };

  const handleGeneratePDF = () => {
    const finalData = {
      ...formData,
      notes: customMessage,
      template: selectedTemplate,
      signatureSettings
    };

    generateInvoicePDF(finalData);
  };

  const handleSaveInvoice = () => {
    const finalData = {
      ...formData,
      notes: customMessage,
      template: selectedTemplate,
      signatureSettings
    };

    onSave(finalData);
  };

  // Get template-specific styles
  const getTemplateStyles = () => {
    switch (selectedTemplate) {
      case 'modern':
        return {
          container: 'bg-white shadow-2xl rounded-lg overflow-hidden',
          header: 'bg-gradient-to-r from-primary-600 to-blue-600 text-white p-8',
          invoiceTitle: 'text-4xl font-bold text-white',
          table: 'border-b-2 border-primary-500 bg-primary-50',
          totalsBox: 'bg-gradient-to-br from-primary-50 to-blue-50 border-2 border-primary-200'
        };
      case 'minimal':
        return {
          container: 'bg-white shadow-sm border border-gray-300',
          header: 'border-b border-gray-900 pb-4',
          invoiceTitle: 'text-3xl font-light text-gray-900',
          table: 'border-b border-gray-900',
          totalsBox: 'border-t-2 border-gray-900 pt-4'
        };
      case 'professional':
        return {
          container: 'bg-white shadow-xl border-4 border-primary-600 rounded-none',
          header: 'bg-gray-50 border-b-2 border-primary-600 pb-6',
          invoiceTitle: 'text-3xl font-bold text-primary-600 uppercase tracking-wide',
          table: 'border-b-2 border-gray-400 bg-gray-100',
          totalsBox: 'bg-primary-600 text-white p-4 rounded'
        };
      case 'corporate':
        return {
          container: 'bg-white shadow-2xl overflow-hidden',
          header: 'bg-gradient-to-r from-blue-900 to-blue-800 text-white p-8 relative',
          invoiceTitle: 'text-4xl font-bold text-yellow-400',
          table: 'border-b-2 border-blue-900 bg-gray-50',
          totalsBox: 'bg-blue-900 text-white p-4'
        };
      case 'classic':
      default:
        return {
          container: 'bg-white shadow-xl rounded-lg',
          header: 'border-b border-gray-200 pb-6',
          invoiceTitle: 'text-3xl font-bold text-primary-600',
          table: 'border-b-2 border-gray-300 bg-gray-50',
          totalsBox: 'bg-primary-50 border border-primary-200 rounded-lg'
        };
    }
  };

  const templateStyles = getTemplateStyles();

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto"
      onClick={onBack}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-7xl w-full my-8 flex flex-col max-h-[95vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-8 py-6 border-b border-gray-200 bg-gradient-to-r from-primary-50 to-blue-50 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={onBack}
                className="p-2 hover:bg-white/50 rounded-lg transition-colors"
                aria-label="Go back"
              >
                <ArrowLeft className="w-6 h-6 text-gray-600" />
              </button>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Invoice Preview & Settings</h2>
                <p className="text-sm text-gray-600 mt-1">Customize your invoice before generating PDF</p>
              </div>
            </div>
            <button
              onClick={onBack}
              className="p-2 hover:bg-white/50 rounded-lg transition-colors"
              aria-label="Close"
            >
              <X className="w-6 h-6 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex">
          {/* Settings Panel */}
          {showSettings && (
            <div className="w-96 border-r border-gray-200 overflow-y-auto bg-gray-50 p-6 space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <SettingsIcon className="w-5 h-5 text-primary-600" />
                  Invoice Settings
                </h3>
              </div>

              {/* GST Settings */}
              <div className="bg-white rounded-xl p-4 border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-3">GST Options</h4>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.gstEnabled}
                      onChange={(e) => handleGSTToggle(e.target.checked)}
                      className="w-5 h-5 text-primary-600 rounded"
                    />
                    <span className="text-sm font-medium text-gray-700">Include GST</span>
                  </label>
                  
                  {formData.gstEnabled && (
                    <div>
                      <label className="label text-xs">GST Percentage (%)</label>
                      <input
                        type="number"
                        value={formData.gstPercentage}
                        onChange={(e) => handleGSTPercentageChange(parseFloat(e.target.value) || 0)}
                        className="input text-sm"
                        min="0"
                        max="100"
                        step="0.01"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        GST Amount: ₹{formData.gstAmount.toFixed(2)}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Custom Message */}
              <div className="bg-white rounded-xl p-4 border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-3">Custom Message</h4>
                <textarea
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value.slice(0, 500))}
                  className="input text-sm"
                  rows="4"
                  maxLength="500"
                  placeholder="Enter payment terms, delivery notes, or thank you message..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  {customMessage.length}/500 characters
                </p>
              </div>

              {/* Template Selection */}
              <div className="bg-white rounded-xl p-4 border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-3">Select Template</h4>
                <p className="text-xs text-gray-500 mb-3">Your selection will be saved as the default template</p>
                <div className="space-y-3">
                  {templates.map((template) => (
                    <div
                      key={template.id}
                      onClick={() => handleTemplateChange(template.id)}
                      className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${
                        selectedTemplate === template.id
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-primary-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${
                          selectedTemplate === template.id
                            ? 'border-primary-500 bg-primary-500'
                            : 'border-gray-300'
                        }`}>
                          {selectedTemplate === template.id && (
                            <Check className="w-3 h-3 text-white" />
                          )}
                        </div>
                        <div className="flex-1">
                          <h5 className="font-semibold text-gray-900 text-sm">{template.name}</h5>
                          <p className="text-xs text-gray-600 mt-1">{template.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Summary */}
              <div className="bg-primary-50 rounded-xl p-4 border border-primary-200">
                <h4 className="font-semibold text-gray-900 mb-3">Invoice Summary</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-semibold">₹{formData.subtotal.toFixed(2)}</span>
                  </div>
                  {formData.gstEnabled && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">GST ({formData.gstPercentage}%):</span>
                      <span className="font-semibold">₹{formData.gstAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base border-t border-primary-300 pt-2">
                    <span className="font-bold">Grand Total:</span>
                    <span className="font-bold text-primary-600">₹{formData.grandTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Preview Area */}
          <div className="flex-1 overflow-y-auto p-8 bg-gray-100">
            <div className={`max-w-4xl mx-auto p-12 ${templateStyles.container}`} id="invoice-preview">
              {/* Invoice Header */}
              <div className={`flex justify-between items-start mb-8 ${templateStyles.header}`}>
                <div className="flex items-start gap-4">
                  {formData.companyLogo && (
                    <img src={formData.companyLogo} alt="Company Logo" className="w-20 h-20 object-contain" />
                  )}
                  <div>
                    <h1 className="text-2xl font-bold text-gray-900">{formData.companyName}</h1>
                    <p className="text-sm text-gray-600 whitespace-pre-line mt-1">{formData.companyAddress}</p>
                    {formData.companyPhone && <p className="text-sm text-gray-600">Phone: {formData.companyPhone}</p>}
                    {formData.companyEmail && <p className="text-sm text-gray-600">Email: {formData.companyEmail}</p>}
                    {formData.companyGST && <p className="text-sm text-gray-600">GST: {formData.companyGST}</p>}
                  </div>
                </div>
                <div className="text-right">
                  <h2 className={templateStyles.invoiceTitle}>INVOICE</h2>
                  <p className="text-sm text-gray-600 mt-2">
                    Invoice No: <span className="font-semibold">{formData.invoiceNumber}</span>
                  </p>
                  <p className="text-sm text-gray-600">
                    Date: <span className="font-semibold">{formatDate(formData.date)}</span>
                  </p>
                  <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-medium ${
                    formData.status === 'paid' ? 'bg-success-100 text-success-700' :
                    formData.status === 'cancelled' ? 'bg-danger-100 text-danger-700' :
                    'bg-warning-100 text-warning-700'
                  }`}>
                    {formData.status?.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Client Details */}
              <div className="border-t border-b border-gray-200 py-4 mb-8">
                <h3 className="text-sm font-semibold text-gray-700 mb-2">BILL TO:</h3>
                <p className="font-semibold text-gray-900">{formData.clientName}</p>
                {formData.clientAddress && <p className="text-sm text-gray-600 whitespace-pre-line">{formData.clientAddress}</p>}
                {formData.clientPhone && <p className="text-sm text-gray-600">Phone: {formData.clientPhone}</p>}
                {formData.clientEmail && <p className="text-sm text-gray-600">Email: {formData.clientEmail}</p>}
              </div>

              {/* Line Items Table */}
              <div className="mb-8">
                <table className="w-full">
                  <thead>
                    <tr className={templateStyles.table}>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Description</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Measurement Value</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Unit</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Qty</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Rate</th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {formData.items.map((item, index) => (
                      <tr key={index} className="border-b border-gray-200">
                        <td className="py-3 px-4 text-sm text-gray-900">{item.description}</td>
                        <td className="py-3 px-4 text-sm text-gray-900 text-center">{item.measurementValue || '-'}</td>
                        <td className="py-3 px-4 text-sm text-gray-600">{item.unit || '-'}</td>
                        <td className="py-3 px-4 text-sm text-gray-900 text-center">{item.quantity}</td>
                        <td className="py-3 px-4 text-sm text-gray-900 text-center">{formatCurrency(item.rate)}</td>
                        <td className="py-3 px-4 text-sm font-semibold text-gray-900 text-right">{formatCurrency(item.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="flex justify-end mb-8">
                <div className={`w-full md:w-1/2 space-y-2 p-4 ${templateStyles.totalsBox}`}>
                  <div className="flex justify-between py-2">
                    <span className="text-gray-700">Subtotal:</span>
                    <span className="font-semibold text-gray-900">{formatCurrency(formData.subtotal)}</span>
                  </div>
                  {formData.gstEnabled && (
                    <div className="flex justify-between py-2 border-b border-gray-200">
                      <span className="text-gray-700">GST ({formData.gstPercentage}%):</span>
                      <span className="font-semibold text-gray-900">{formatCurrency(formData.gstAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between py-3 bg-primary-50 px-4 rounded-lg">
                    <span className="text-lg font-bold text-gray-900">Grand Total:</span>
                    <span className="text-lg font-bold text-primary-600">{formatCurrency(formData.grandTotal)}</span>
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="border-t border-gray-200 pt-4 mb-6">
                <p className="text-sm text-gray-700">
                  <span className="font-semibold">Payment Method:</span> {formData.paymentMethod}
                </p>
              </div>

              {/* Custom Message */}
              {customMessage && (
                <div className="border-t border-gray-200 pt-4 mb-6">
                  <h3 className="text-sm font-semibold text-gray-700 mb-2">Notes:</h3>
                  <p className="text-sm text-gray-600 whitespace-pre-line">{customMessage}</p>
                </div>
              )}

              {/* Signature */}
              {signatureSettings.type !== 'none' && (
                <div className="border-t border-gray-200 pt-6 mb-6">
                  <div className="flex justify-end">
                    <div className="text-center">
                      <p className="text-xs text-gray-500 mb-2">Authorized Signature</p>
                      {signatureSettings.type === 'image' && signatureSettings.image && (
                        <img
                          src={signatureSettings.image}
                          alt="Signature"
                          className="h-16 mx-auto mb-2"
                        />
                      )}
                      {signatureSettings.type === 'text' && signatureSettings.text && (
                        <div className="mb-2">
                          <span style={{
                            fontFamily: signatureSettings.font === 'cursive' ? "'Dancing Script', cursive" :
                                       signatureSettings.font === 'handwritten' ? "'Caveat', cursive" :
                                       signatureSettings.font === 'formal' ? "'Playfair Display', serif" :
                                       "'Montserrat', sans-serif",
                            fontSize: '28px',
                            fontStyle: signatureSettings.font === 'formal' ? 'italic' : 'normal',
                            fontWeight: signatureSettings.font === 'modern' ? '600' : 'normal'
                          }}>
                            {signatureSettings.text}
                          </span>
                        </div>
                      )}
                      <div className="border-t border-gray-400 w-48 mx-auto"></div>
                    </div>
                  </div>
                </div>
              )}

              {/* Footer */}
              <div className="border-t border-gray-200 pt-6 text-center">
                <p className="text-sm text-gray-500">Thank you for your business!</p>
              </div>

              {/* Add Google Fonts for signature preview */}
              <link href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400;700&family=Caveat:wght@400;700&family=Playfair+Display:ital,wght@0,400;1,700&family=Montserrat:wght@400;600&display=swap" rel="stylesheet" />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-8 py-6 border-t border-gray-200 bg-gray-50 flex items-center justify-between flex-shrink-0">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="btn btn-secondary px-6"
          >
            {showSettings ? 'Hide' : 'Show'} Settings
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={handleGeneratePDF}
              className="btn btn-secondary px-6 flex items-center gap-2"
            >
              <Download className="w-5 h-5" />
              Download PDF
            </button>
            <button
              onClick={handleSaveInvoice}
              className="btn btn-primary px-8 flex items-center gap-2 shadow-lg hover:shadow-xl transition-shadow"
            >
              {isEditing ? 'Update Invoice' : 'Save Invoice'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoicePreviewModal;

