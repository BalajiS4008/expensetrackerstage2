import React, { useState, useMemo, useCallback } from 'react';
import { useData } from '../context/DataContext';
import { useTheme } from '../context/ThemeContext';
import { Users, Search, Filter, ArrowUpDown, Plus, Upload, FileSpreadsheet, FileText, Phone, Mail, MessageCircle, Edit2, Calendar, X } from 'lucide-react';
import AddPartyModal from '../components/AddPartyModal';

const Parties = () => {
  const { data, addParty, updateParty, deleteParty } = useData();
  const { isBootstrap } = useTheme();
  const [activeTab, setActiveTab] = useState('customers'); // 'customers' or 'suppliers'
  const [searchQuery, setSearchQuery] = useState('');
  const [filterBy, setFilterBy] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedParty, setSelectedParty] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Date filter state
  const [dateFilter, setDateFilter] = useState('all'); // 'all', 'today', 'week', 'month', 'custom'
  const [showDateFilterDropdown, setShowDateFilterDropdown] = useState(false);
  const [customDateRange, setCustomDateRange] = useState({
    startDate: '',
    endDate: ''
  });

  // Get parties from data
  const allParties = useMemo(() => data.parties || [], [data.parties]);

  // Helper function to check if a date is within the filter range
  const isDateInRange = useCallback((dateString) => {
    if (dateFilter === 'all') return true;

    const date = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (dateFilter === 'today') {
      const itemDate = new Date(date);
      itemDate.setHours(0, 0, 0, 0);
      return itemDate.getTime() === today.getTime();
    }

    if (dateFilter === 'week') {
      const weekAgo = new Date(today);
      weekAgo.setDate(today.getDate() - 7);
      return date >= weekAgo && date <= today;
    }

    if (dateFilter === 'month') {
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      return date >= monthStart && date <= today;
    }

    if (dateFilter === 'custom' && customDateRange.startDate && customDateRange.endDate) {
      const start = new Date(customDateRange.startDate);
      const end = new Date(customDateRange.endDate);
      end.setHours(23, 59, 59, 999);
      return date >= start && date <= end;
    }

    return true;
  }, [dateFilter, customDateRange]);

  // Filter parties by type (customers or suppliers)
  const partiesByType = useMemo(() => {
    return allParties.filter(party => {
      if (activeTab === 'customers') {
        return party.type === 'customer' || party.type === 'both';
      } else {
        return party.type === 'supplier' || party.type === 'both';
      }
    });
  }, [allParties, activeTab]);

  // Apply search and date filters
  const filteredParties = useMemo(() => {
    let filtered = partiesByType;

    // Date filter - Apply only for suppliers tab
    if (activeTab === 'suppliers' && dateFilter !== 'all') {
      filtered = filtered.filter(party => {
        const dateToCheck = party.createdAt || party.updatedAt;
        return dateToCheck && isDateInRange(dateToCheck);
      });
    }

    // Search - Enhanced to include new fields
    if (searchQuery) {
      filtered = filtered.filter(party =>
        party.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        party.phone?.includes(searchQuery) ||
        party.alternateNumber?.includes(searchQuery) ||
        party.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        party.address?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Sort
    if (sortBy === 'name') {
      filtered = [...filtered].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } else if (sortBy === 'balance') {
      filtered = [...filtered].sort((a, b) => (b.currentBalance || 0) - (a.currentBalance || 0));
    }

    return filtered;
  }, [partiesByType, searchQuery, sortBy, activeTab, dateFilter, isDateInRange]);

  // Calculate totals - Use filtered data for suppliers when date filter is active
  const totals = useMemo(() => {
    const customers = allParties.filter(p => p.type === 'customer' || p.type === 'both');

    // For suppliers, use filtered data if date filter is active
    let suppliers = allParties.filter(p => p.type === 'supplier' || p.type === 'both');
    if (activeTab === 'suppliers' && dateFilter !== 'all') {
      suppliers = suppliers.filter(party => {
        const dateToCheck = party.createdAt || party.updatedAt;
        return dateToCheck && isDateInRange(dateToCheck);
      });
    }

    const youWillGet = customers.reduce((sum, party) => {
      return sum + (party.balanceType === 'receivable' ? (party.currentBalance || 0) : 0);
    }, 0);

    const youWillGive = suppliers.reduce((sum, party) => {
      return sum + (party.balanceType === 'payable' ? (party.currentBalance || 0) : 0);
    }, 0);

    return { youWillGet, youWillGive };
  }, [allParties, activeTab, dateFilter, isDateInRange]);

  // Handle add party
  const handleAddParty = () => {
    setSelectedParty(null);
    setShowAddModal(true);
  };

  // Handle edit party
  const handleEditParty = (party) => {
    setSelectedParty(party);
    setShowAddModal(true);
  };

  // Handle view party details
  const handleViewParty = (party) => {
    setSelectedParty(party);
    setShowDetailModal(true);
  };

  // Handle save party
  const handleSaveParty = async (partyData) => {
    try {
      if (selectedParty) {
        // Update existing party
        await updateParty(selectedParty.id, partyData);
      } else {
        // Add new party
        await addParty(partyData);
      }
    } catch (error) {
      console.error('Error saving party:', error);
      alert('Failed to save party. Please try again.');
    }
  };

  // Get date filter label
  const getDateFilterLabel = () => {
    if (dateFilter === 'all') return 'All Time';
    if (dateFilter === 'today') return 'Today';
    if (dateFilter === 'week') return 'This Week';
    if (dateFilter === 'month') return 'This Month';
    if (dateFilter === 'custom' && customDateRange.startDate && customDateRange.endDate) {
      return `${customDateRange.startDate} to ${customDateRange.endDate}`;
    }
    return 'Filter by Date';
  };

  // Handle date filter change
  const handleDateFilterChange = (filter) => {
    setDateFilter(filter);
    setShowDateFilterDropdown(false);
    if (filter !== 'custom') {
      setCustomDateRange({ startDate: '', endDate: '' });
    }
  };

  // Handle clear date filter
  const handleClearDateFilter = () => {
    setDateFilter('all');
    setCustomDateRange({ startDate: '', endDate: '' });
  };

  return (
    <div className={isBootstrap ? 'container-fluid py-4' : 'p-6'}>
      {/* Header */}
      <div className={isBootstrap ? 'row mb-4' : 'mb-6'}>
        <div className={isBootstrap ? 'col-12' : ''}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className={isBootstrap ? 'bg-primary text-white p-3 rounded' : 'bg-primary-600 text-white p-3 rounded-lg'}>
                <Users className="w-6 h-6" />
              </div>
              <div>
                <h1 className={isBootstrap ? 'h3 mb-0' : 'text-2xl font-bold text-gray-900'}>Parties</h1>
                <p className={isBootstrap ? 'text-muted mb-0' : 'text-sm text-gray-500'}>
                  Manage customers and suppliers
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className={isBootstrap ? 'row mb-4' : 'mb-6'}>
        <div className={isBootstrap ? 'col-12' : ''}>
          <div className="flex items-center gap-4 border-b border-gray-200">
            <button
              onClick={() => setActiveTab('customers')}
              className={`px-4 py-3 font-medium transition-colors relative ${
                activeTab === 'customers'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Customers
              <span className={`ml-2 px-2 py-1 text-xs rounded-full ${
                activeTab === 'customers' ? 'bg-primary-100 text-primary-600' : 'bg-gray-100 text-gray-600'
              }`}>
                {allParties.filter(p => p.type === 'customer' || p.type === 'both').length}
              </span>
            </button>
            <button
              onClick={() => setActiveTab('suppliers')}
              className={`px-4 py-3 font-medium transition-colors relative ${
                activeTab === 'suppliers'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Suppliers
              <span className={`ml-2 px-2 py-1 text-xs rounded-full ${
                activeTab === 'suppliers' ? 'bg-primary-100 text-primary-600' : 'bg-gray-100 text-gray-600'
              }`}>
                {allParties.filter(p => p.type === 'supplier' || p.type === 'both').length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Summary Cards - ONLY FOR SUPPLIERS TAB */}
      {activeTab === 'suppliers' && (
        <div className={isBootstrap ? 'row mb-4' : 'grid grid-cols-1 md:grid-cols-2 gap-4 mb-6'}>
          <div className={isBootstrap ? 'col-md-6 mb-3 mb-md-0' : ''}>
            <div className="card bg-gradient-to-br from-green-500 to-green-600 border-0 shadow-lg">
              <div className="card-body">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm text-white font-medium opacity-90">You'll Get:</p>
                      {dateFilter !== 'all' && (
                        <span className="text-xs bg-white bg-opacity-20 text-black px-2 py-0.5 rounded-full">
                          {getDateFilterLabel()}
                        </span>
                      )}
                    </div>
                    <h3 className="text-3xl font-bold text-white">₹{totals.youWillGet.toLocaleString()}</h3>
                  </div>
                  <div className="text-white opacity-80">
                    <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className={isBootstrap ? 'col-md-6' : ''}>
            <div className="card bg-gradient-to-br from-red-500 to-red-600 border-0 shadow-lg">
              <div className="card-body">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm text-white font-medium opacity-90">You'll Give:</p>
                      {dateFilter !== 'all' && (
                        <span className="text-xs bg-white bg-opacity-20 text-black px-2 py-0.5 rounded-full">
                          {getDateFilterLabel()}
                        </span>
                      )}
                    </div>
                    <h3 className="text-3xl font-bold text-white">₹{totals.youWillGive.toLocaleString()}</h3>
                  </div>
                  <div className="text-white opacity-80">
                    <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 13l-5 5m0 0l-5-5m5 5V6" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search, Filter, Sort, and Actions */}
      <div className={isBootstrap ? 'row mb-4' : 'mb-6'}>
        <div className={isBootstrap ? 'col-12' : ''}>
          <div className="flex flex-col md:flex-row gap-3 items-start md:items-center justify-between">
            {/* Search */}
            <div className="flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder={`Search for ${activeTab}`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={isBootstrap ? 'form-control ps-5' : 'w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'}
                />
              </div>
            </div> 

            {/* Date Filter - ONLY FOR SUPPLIERS TAB */}
            {activeTab === 'suppliers' && (
              <div className="flex gap-2 items-center">
                <div className="relative">
                  <button
                    onClick={() => setShowDateFilterDropdown(!showDateFilterDropdown)}
                    className={isBootstrap ? 'btn btn-outline-secondary' : 'px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2'}
                  >
                    <Calendar className="w-4 h-4" />
                    {getDateFilterLabel()}
                  </button>

                  {/* Date Filter Dropdown */}
                  {showDateFilterDropdown && (
                    <div className="absolute top-full left-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                      <div className="p-2">
                        <button
                          onClick={() => handleDateFilterChange('all')}
                          className={`w-full text-left px-3 py-2 rounded hover:bg-gray-100 ${dateFilter === 'all' ? 'bg-primary-50 text-primary-600' : ''}`}
                        >
                          All Time
                        </button>
                        <button
                          onClick={() => handleDateFilterChange('today')}
                          className={`w-full text-left px-3 py-2 rounded hover:bg-gray-100 ${dateFilter === 'today' ? 'bg-primary-50 text-primary-600' : ''}`}
                        >
                          Today
                        </button>
                        <button
                          onClick={() => handleDateFilterChange('week')}
                          className={`w-full text-left px-3 py-2 rounded hover:bg-gray-100 ${dateFilter === 'week' ? 'bg-primary-50 text-primary-600' : ''}`}
                        >
                          This Week
                        </button>
                        <button
                          onClick={() => handleDateFilterChange('month')}
                          className={`w-full text-left px-3 py-2 rounded hover:bg-gray-100 ${dateFilter === 'month' ? 'bg-primary-50 text-primary-600' : ''}`}
                        >
                          This Month
                        </button>
                        <div className="border-t border-gray-200 my-2"></div>
                        <div className="px-3 py-2">
                          <label className="block text-xs font-medium text-gray-700 mb-1">Custom Range</label>
                          <input
                            type="date"
                            value={customDateRange.startDate}
                            onChange={(e) => {
                              setCustomDateRange(prev => ({ ...prev, startDate: e.target.value }));
                              setDateFilter('custom');
                            }}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded mb-2"
                            placeholder="Start Date"
                          />
                          <input
                            type="date"
                            value={customDateRange.endDate}
                            onChange={(e) => {
                              setCustomDateRange(prev => ({ ...prev, endDate: e.target.value }));
                              setDateFilter('custom');
                            }}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                            placeholder="End Date"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Clear Filter Button */}
                {dateFilter !== 'all' && (
                  <button
                    onClick={handleClearDateFilter}
                    className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                    title="Clear Date Filter"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2">
              {/* <button className={isBootstrap ? 'btn btn-outline-primary' : 'px-4 py-2 border border-primary-600 text-primary-600 rounded-lg hover:bg-primary-50 flex items-center gap-2'}>
                <Upload className="w-4 h-4" />
                Bulk Upload {activeTab === 'customers' ? 'Customers' : 'Suppliers'}
              </button> */}
              <button
                onClick={handleAddParty}
                className={isBootstrap ? 'btn btn-success' : 'px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2'}
              >
                <Plus className="w-4 h-4" />
                Add {activeTab === 'customers' ? 'Customer' : 'Supplier'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Parties List */}
      <div className={isBootstrap ? 'row' : ''}>
        <div className={isBootstrap ? 'col-12' : ''}>
          {filteredParties.length === 0 ? (
            // Empty State
            <div className="card">
              <div className="card-body text-center py-5">
                <div className="flex justify-center mb-4">
                  <img
                    src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Cg%3E%3Ccircle cx='200' cy='150' r='80' fill='%23E5E7EB'/%3E%3Cpath d='M200 100c-27.6 0-50 22.4-50 50s22.4 50 50 50 50-22.4 50-50-22.4-50-50-50zm0 80c-16.5 0-30-13.5-30-30s13.5-30 30-30 30 13.5 30 30-13.5 30-30 30z' fill='%239CA3AF'/%3E%3Cpath d='M200 130c-11 0-20 9-20 20s9 20 20 20 20-9 20-20-9-20-20-20z' fill='%236B7280'/%3E%3C/g%3E%3C/svg%3E"
                    alt="No data"
                    className="w-48 h-48 mx-auto opacity-50"
                  />
                </div>
                <h3 className="text-lg font-semibold text-gray-700 mb-2">
                  No party data available for applied filters
                </h3>
                <p className="text-gray-500 mb-4">
                  {activeTab === 'customers'
                    ? 'Add your first customer to get started'
                    : 'Add your first supplier to get started'}
                </p>
                <button
                  onClick={handleAddParty}
                  className={isBootstrap ? 'btn btn-success' : 'px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 inline-flex items-center gap-2'}
                >
                  <Plus className="w-4 h-4" />
                  Add {activeTab === 'customers' ? 'Customer' : 'Supplier'}
                </button>
              </div>
            </div>
          ) : (
            // Parties Table
            <div className="card">
              <div className="card-body p-0">
                <div className="table-responsive">
                  <table className={isBootstrap ? 'table table-hover mb-0' : 'w-full'}>
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Contact
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Email
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Address
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Amount
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {filteredParties.map((party) => (
                        <tr
                          key={party.id}
                          onClick={() => handleViewParty(party)}
                          className="hover:bg-gray-50 cursor-pointer transition-colors"
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center">
                              <div className="flex-shrink-0 h-10 w-10 bg-primary-100 rounded-full flex items-center justify-center">
                                <span className="text-primary-600 font-semibold text-sm">
                                  {party.name?.charAt(0).toUpperCase() || 'P'}
                                </span>
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-gray-900">{party.name}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm text-gray-900">{party.phone || '-'}</div>
                            {party.alternateNumber && (
                              <div className="text-xs text-gray-500">{party.alternateNumber}</div>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm text-gray-900">{party.email || '-'}</div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm text-gray-900 max-w-xs truncate" title={party.address}>
                              {party.address || '-'}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className={`text-sm font-semibold ${
                              party.balanceType === 'receivable' ? 'text-green-600' : 'text-red-600'
                            }`}>
                              ₹{(party.currentBalance || 0).toLocaleString()}
                            </div>
                            <div className="text-xs text-gray-500">
                              {party.balanceType === 'receivable' ? 'YOU\'LL GET' : 'YOU\'LL GIVE'}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {/* Edit Button */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEditParty(party);
                                }}
                                className="p-2 text-gray-400 hover:text-primary-600 transition-colors"
                                title="Edit"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>

                              {party.phone && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    window.open(`tel:${party.phone}`, '_self');
                                  }}
                                  className="p-2 text-gray-400 hover:text-primary-600 transition-colors"
                                  title="Call"
                                >
                                  <Phone className="w-4 h-4" />
                                </button>
                              )}
                              {party.phone && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    window.open(`https://wa.me/${party.phone?.replace(/[^0-9]/g, '')}`, '_blank');
                                  }}
                                  className="p-2 text-gray-400 hover:text-green-600 transition-colors"
                                  title="WhatsApp"
                                >
                                  <MessageCircle className="w-4 h-4" />
                                </button>
                              )}
                              {party.email && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    window.open(`mailto:${party.email}`, '_self');
                                  }}
                                  className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                                  title="Send Email"
                                >
                                  <Mail className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Party Modal */}
      <AddPartyModal
        show={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setSelectedParty(null);
        }}
        onSave={handleSaveParty}
        party={selectedParty}
        defaultType={activeTab === 'customers' ? 'customer' : 'supplier'}
      />

      {/* TODO: Party Detail Modal */}
    </div>
  );
};

export default Parties;
