import * as XLSX from 'xlsx';
import { formatCurrency, formatDate } from './dataManager.jsx';

/**
 * Export data to Excel file
 * @param {Array} data - Array of objects to export
 * @param {String} filename - Name of the file (without extension)
 * @param {String} sheetName - Name of the worksheet
 */
export const exportToExcel = (data, filename = 'export', sheetName = 'Sheet1') => {
  try {
    // Create a new workbook
    const workbook = XLSX.utils.book_new();

    // Convert data to worksheet
    const worksheet = XLSX.utils.json_to_sheet(data);

    // Auto-size columns
    const columnWidths = [];
    if (data.length > 0) {
      Object.keys(data[0]).forEach((key) => {
        const maxLength = Math.max(
          key.length,
          ...data.map((row) => {
            const value = row[key];
            return value ? String(value).length : 0;
          })
        );
        columnWidths.push({ wch: Math.min(maxLength + 2, 50) });
      });
      worksheet['!cols'] = columnWidths;
    }

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

    // Generate Excel file and trigger download
    XLSX.writeFile(workbook, `${filename}.xlsx`);

    return true;
  } catch (error) {
    console.error('Error exporting to Excel:', error);
    return false;
  }
};

/**
 * Export data to CSV file
 * @param {Array} data - Array of objects to export
 * @param {String} filename - Name of the file (without extension)
 */
export const exportToCSV = (data, filename = 'export') => {
  try {
    if (!data || data.length === 0) {
      console.warn('No data to export');
      return false;
    }

    // Get headers from first object
    const headers = Object.keys(data[0]);

    // Create CSV content
    const csvContent = [
      // Header row
      headers.join(','),
      // Data rows
      ...data.map((row) =>
        headers
          .map((header) => {
            const value = row[header];
            // Handle values with commas, quotes, or newlines
            if (value === null || value === undefined) return '';
            const stringValue = String(value);
            if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
              return `"${stringValue.replace(/"/g, '""')}"`;
            }
            return stringValue;
          })
          .join(',')
      )
    ].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    return true;
  } catch (error) {
    console.error('Error exporting to CSV:', error);
    return false;
  }
};

/**
 * Format Payments In data for export
 * @param {Array} payments - Array of payment objects
 * @param {String} projectName - Name of the project
 */
export const formatPaymentsInForExport = (payments, projectName = '') => {
  return payments.map((payment, index) => ({
    'Sr. No.': index + 1,
    'Project': projectName,
    'Date': formatDate(payment.date),
    'Client Name': payment.clientName || '',
    'Type': payment.type === 'advance' ? 'Advance' : 'Installment',
    'Amount': payment.amount || 0,
    'Description': payment.description || '',
    'Invoice Generated': payment.invoiceGenerated ? 'Yes' : 'No',
    'Invoice Number': payment.invoiceNumber || '',
    'Created At': formatDate(payment.createdAt)
  }));
};

/**
 * Format Payments Out data for export
 * @param {Array} payments - Array of payment objects
 * @param {Object} departments - Departments object for lookup
 */
export const formatPaymentsOutForExport = (payments, departments = {}) => {
  return payments.map((payment, index) => ({
    'Sr. No.': index + 1,
    'Date': formatDate(payment.date),
    'Description': payment.description || '',
    'Department': departments[payment.departmentId]?.name || 'N/A',
    'Amount': payment.amount || 0,
    'Payment Method': payment.paymentMethod || '',
    'Status': payment.approvalStatus || 'pending',
    'Approved By': payment.approvedBy || '',
    'Approved At': payment.approvedAt ? formatDate(payment.approvedAt) : '',
    'Rejection Reason': payment.rejectionReason || '',
    'Created At': formatDate(payment.createdAt)
  }));
};

/**
 * Format Invoices data for export
 * @param {Array} invoices - Array of invoice objects
 */
export const formatInvoicesForExport = (invoices) => {
  return invoices.map((invoice, index) => ({
    'Sr. No.': index + 1,
    'Invoice Number': invoice.invoiceNumber || '',
    'Date': formatDate(invoice.date),
    'Due Date': formatDate(invoice.dueDate),
    'Client Name': invoice.clientName || '',
    'Client Address': invoice.clientAddress || '',
    'Subtotal': invoice.subtotal || 0,
    'Tax': invoice.tax || 0,
    'Discount': invoice.discount || 0,
    'Grand Total': invoice.grandTotal || 0,
    'Status': invoice.status || 'pending',
    'Created At': formatDate(invoice.createdAt)
  }));
};

/**
 * Format Quotations data for export
 * @param {Array} quotations - Array of quotation objects
 */
export const formatQuotationsForExport = (quotations) => {
  return quotations.map((quotation, index) => ({
    'Sr. No.': index + 1,
    'Quotation Number': quotation.quotationNumber || '',
    'Date': formatDate(quotation.date),
    'Valid Until': formatDate(quotation.validUntil),
    'Client Name': quotation.clientName || '',
    'Client Address': quotation.clientAddress || '',
    'Subtotal': quotation.subtotal || 0,
    'Tax': quotation.tax || 0,
    'Discount': quotation.discount || 0,
    'Grand Total': quotation.grandTotal || 0,
    'Status': quotation.status || 'draft',
    'Converted to Invoice': quotation.convertedToInvoice ? 'Yes' : 'No',
    'Created At': formatDate(quotation.createdAt)
  }));
};

/**
 * Format Projects data for export
 * @param {Array} projects - Array of project objects
 */
export const formatProjectsForExport = (projects) => {
  return projects.map((project, index) => ({
    'Sr. No.': index + 1,
    'Project Name': project.name || '',
    'Client Name': project.clientName || '',
    'Start Date': formatDate(project.startDate),
    'End Date': formatDate(project.endDate),
    'Status': project.status || 'active',
    'Total Payments In': project.paymentsIn?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0,
    'Total Payments Out': project.paymentsOut?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0,
    'Net Balance': (project.paymentsIn?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0) -
                   (project.paymentsOut?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0),
    'Total Invoices': project.invoices?.length || 0,
    'Total Quotations': project.quotations?.length || 0,
    'Created At': formatDate(project.createdAt)
  }));
};

/**
 * Format Departments data for export
 * @param {Array} departments - Array of department objects
 */
export const formatDepartmentsForExport = (departments) => {
  return departments.map((department, index) => ({
    'Sr. No.': index + 1,
    'Department Name': department.name || '',
    'Description': department.description || '',
    'Created At': formatDate(department.createdAt),
    'Updated At': formatDate(department.updatedAt)
  }));
};

/**
 * Show success toast notification
 * @param {String} message - Success message
 */
export const showExportSuccess = (message = 'Data exported successfully!') => {
  // You can integrate with your toast notification system here
  console.log('✅ Export Success:', message);
  alert(message);
};

/**
 * Show error toast notification
 * @param {String} message - Error message
 */
export const showExportError = (message = 'Failed to export data. Please try again.') => {
  // You can integrate with your toast notification system here
  console.error('❌ Export Error:', message);
  alert(message);
};

