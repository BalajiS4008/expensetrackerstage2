import React, { useState, useMemo, useCallback } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { Plus, Edit2, Trash2, Building2, CheckCircle, Clock, Pause, TrendingUp, DollarSign, X, MoveUp, MoveDown, Filter, Calendar, FileSpreadsheet, FileText } from 'lucide-react';
import { formatCurrency, formatDate, getProjectSummary, createMilestone, calculateMilestoneAmount } from '../utils/dataManager';
import { exportToExcel, exportToCSV, formatProjectsForExport, showExportSuccess, showExportError } from '../utils/exportUtils';

const Projects = () => {
  const { data, currentProject, addProject, updateProject, deleteProject, setCurrentProject } = useData();
  const { user } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    totalCommittedAmount: '',
    description: '',
    status: 'active',
    milestones: []
  });

  const [newMilestone, setNewMilestone] = useState({
    name: '',
    amountType: 'fixed',
    value: ''
  });

  // Filter states
  const [statusFilter, setStatusFilter] = useState('all');
  const [timelineFilter, setTimelineFilter] = useState('all');
  const [customDateRange, setCustomDateRange] = useState({
    startDate: '',
    endDate: ''
  });
  const [showFilterPanel, setShowFilterPanel] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      alert('Please enter a project name');
      return;
    }

    if (!formData.totalCommittedAmount || parseFloat(formData.totalCommittedAmount) <= 0) {
      alert('Please enter a valid total committed amount');
      return;
    }

    if (editingProject) {
      updateProject(editingProject.id, formData);
    } else {
      addProject(formData.name, formData.totalCommittedAmount, formData.description, formData.milestones);
    }

    resetForm();
  };

  const resetForm = () => {
    setFormData({
      name: '',
      totalCommittedAmount: '',
      description: '',
      status: 'active',
      milestones: []
    });
    setNewMilestone({
      name: '',
      amountType: 'fixed',
      value: ''
    });
    setEditingProject(null);
    setShowModal(false);
  };

  const handleAddMilestone = () => {
    if (!newMilestone.name.trim()) {
      alert('Please enter milestone name');
      return;
    }
    if (!newMilestone.value || parseFloat(newMilestone.value) <= 0) {
      alert('Please enter a valid amount/percentage');
      return;
    }

    const milestone = createMilestone(
      newMilestone.name,
      newMilestone.amountType,
      newMilestone.value,
      formData.milestones.length + 1
    );

    setFormData({
      ...formData,
      milestones: [...formData.milestones, milestone]
    });

    setNewMilestone({
      name: '',
      amountType: 'fixed',
      value: ''
    });
  };

  const handleRemoveMilestone = (milestoneId) => {
    setFormData({
      ...formData,
      milestones: formData.milestones.filter(m => m.id !== milestoneId)
    });
  };

  const handleMoveMilestone = (index, direction) => {
    const newMilestones = [...formData.milestones];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= newMilestones.length) return;

    [newMilestones[index], newMilestones[targetIndex]] = [newMilestones[targetIndex], newMilestones[index]];

    // Update order numbers
    newMilestones.forEach((m, i) => {
      m.order = i + 1;
    });

    setFormData({
      ...formData,
      milestones: newMilestones
    });
  };

  const handleEdit = (project) => {
    setEditingProject(project);
    setFormData({
      name: project.name,
      totalCommittedAmount: project.totalCommittedAmount,
      description: project.description || '',
      status: project.status || 'active',
      milestones: project.milestones || []
    });
    setShowModal(true);
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this project? All associated data will be lost.')) {
      deleteProject(id);
    }
  };

  const handleSelectProject = (projectId) => {
    setCurrentProject(projectId);
  };

  // Check if user is admin
  const isAdmin = () => {
    return user?.role === 'admin';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-success-600" />;
      case 'on-hold':
        return <Pause className="w-5 h-5 text-warning-600" />;
      default:
        return <Clock className="w-5 h-5 text-primary-600" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-success-100 text-success-700 border-success-200';
      case 'on-hold':
        return 'bg-warning-100 text-warning-700 border-warning-200';
      default:
        return 'bg-primary-100 text-primary-700 border-primary-200';
    }
  };

  // Filter projects based on status and timeline
  const filteredProjects = useMemo(() => {
    let filtered = [...data.projects];

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(project => project.status === statusFilter);
    }

    // Timeline filter
    if (timelineFilter !== 'all') {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      filtered = filtered.filter(project => {
        const createdDate = new Date(project.createdAt);
        const projectDate = new Date(createdDate.getFullYear(), createdDate.getMonth(), createdDate.getDate());

        switch (timelineFilter) {
          case 'today':
            return projectDate.getTime() === today.getTime();

          case 'this-week':
            const weekStart = new Date(today);
            weekStart.setDate(today.getDate() - today.getDay()); // Start of week (Sunday)
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 6); // End of week (Saturday)
            return projectDate >= weekStart && projectDate <= weekEnd;

          case 'this-month':
            return createdDate.getMonth() === now.getMonth() &&
                   createdDate.getFullYear() === now.getFullYear();

          case 'last-month':
            const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            return createdDate.getMonth() === lastMonth.getMonth() &&
                   createdDate.getFullYear() === lastMonth.getFullYear();

          case 'this-quarter':
            const currentQuarter = Math.floor(now.getMonth() / 3);
            const projectQuarter = Math.floor(createdDate.getMonth() / 3);
            return projectQuarter === currentQuarter &&
                   createdDate.getFullYear() === now.getFullYear();

          case 'this-year':
            return createdDate.getFullYear() === now.getFullYear();

          case 'custom':
            if (customDateRange.startDate && customDateRange.endDate) {
              const start = new Date(customDateRange.startDate);
              const end = new Date(customDateRange.endDate);
              end.setHours(23, 59, 59, 999); // Include the entire end date
              return createdDate >= start && createdDate <= end;
            }
            return true;

          default:
            return true;
        }
      });
    }

    return filtered;
  }, [data.projects, statusFilter, timelineFilter, customDateRange]);

  // Export handlers
  const handleExportToExcel = useCallback(() => {
    if (filteredProjects.length === 0) {
      showExportError('No data to export');
      return;
    }

    const formattedData = formatProjectsForExport(filteredProjects);
    const success = exportToExcel(
      formattedData,
      `Projects_${new Date().toISOString().split('T')[0]}`,
      'Projects'
    );

    if (success) {
      showExportSuccess(`Exported ${filteredProjects.length} project(s) to Excel`);
    } else {
      showExportError('Failed to export to Excel');
    }
  }, [filteredProjects]);

  const handleExportToCSV = useCallback(() => {
    if (filteredProjects.length === 0) {
      showExportError('No data to export');
      return;
    }

    const formattedData = formatProjectsForExport(filteredProjects);
    const success = exportToCSV(
      formattedData,
      `Projects_${new Date().toISOString().split('T')[0]}`
    );

    if (success) {
      showExportSuccess(`Exported ${filteredProjects.length} project(s) to CSV`);
    } else {
      showExportError('Failed to export to CSV');
    }
  }, [filteredProjects]);

  // Get filter counts
  const filterCounts = useMemo(() => {
    return {
      all: data.projects.length,
      active: data.projects.filter(p => p.status === 'active').length,
      completed: data.projects.filter(p => p.status === 'completed').length,
      onHold: data.projects.filter(p => p.status === 'on-hold').length
    };
  }, [data.projects]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Construction Sites</h1>
          <p className="text-gray-600 mt-1">Manage multiple construction projects independently</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Export Dropdown */}
          <div className="relative group">
            <button
              className="btn btn-secondary flex items-center gap-2 justify-center w-full sm:w-auto"
              title="Export data"
            >
              <FileSpreadsheet className="w-5 h-5" />
              Export
            </button>
            {/* Dropdown Menu */}
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10">
              <div className="py-2">
                <button
                  onClick={handleExportToExcel}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                >
                  <FileSpreadsheet className="w-4 h-4 text-green-600" />
                  Export to Excel
                </button>
                <button
                  onClick={handleExportToCSV}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                >
                  <FileText className="w-4 h-4 text-blue-600" />
                  Export to CSV
                </button>
              </div>
            </div>
          </div>
          <button
            onClick={() => setShowFilterPanel(!showFilterPanel)}
            className={`btn ${showFilterPanel ? 'btn-primary' : 'btn-secondary'} flex items-center gap-2 justify-center`}
          >
            <Filter className="w-5 h-5" />
            Filters
            {(statusFilter !== 'all' || timelineFilter !== 'all') && (
              <span className="bg-danger-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {(statusFilter !== 'all' ? 1 : 0) + (timelineFilter !== 'all' ? 1 : 0)}
              </span>
            )}
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="btn btn-primary flex items-center gap-2 justify-center"
          >
            <Plus className="w-5 h-5" />
            New Project
          </button>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilterPanel && (
        <div className="card bg-gray-50 border-2 border-primary-200">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Filter className="w-5 h-5 text-primary-600" />
                Filter Projects
              </h3>
              <button
                onClick={() => {
                  setStatusFilter('all');
                  setTimelineFilter('all');
                  setCustomDateRange({ startDate: '', endDate: '' });
                }}
                className="text-sm text-danger-600 hover:text-danger-700 font-medium"
              >
                Clear All Filters
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Status Filter */}
              <div>
                <label className="label flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-gray-600" />
                  Project Status
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setStatusFilter('all')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      statusFilter === 'all'
                        ? 'bg-primary-600 text-white'
                        : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    All ({filterCounts.all})
                  </button>
                  <button
                    onClick={() => setStatusFilter('active')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      statusFilter === 'active'
                        ? 'bg-primary-600 text-white'
                        : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    Active ({filterCounts.active})
                  </button>
                  <button
                    onClick={() => setStatusFilter('completed')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      statusFilter === 'completed'
                        ? 'bg-success-600 text-white'
                        : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    Completed ({filterCounts.completed})
                  </button>
                  <button
                    onClick={() => setStatusFilter('on-hold')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      statusFilter === 'on-hold'
                        ? 'bg-warning-600 text-white'
                        : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    On Hold ({filterCounts.onHold})
                  </button>
                </div>
              </div>

              {/* Timeline Filter */}
              <div>
                <label className="label flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-600" />
                  Timeline
                </label>
                <select
                  value={timelineFilter}
                  onChange={(e) => setTimelineFilter(e.target.value)}
                  className="input"
                >
                  <option value="all">All Time</option>
                  <option value="today">Today</option>
                  <option value="this-week">This Week</option>
                  <option value="this-month">This Month</option>
                  <option value="last-month">Last Month</option>
                  <option value="this-quarter">This Quarter</option>
                  <option value="this-year">This Year</option>
                  <option value="custom">Custom Date Range</option>
                </select>
              </div>
            </div>

            {/* Custom Date Range */}
            {timelineFilter === 'custom' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-300">
                <div>
                  <label className="label">Start Date</label>
                  <input
                    type="date"
                    value={customDateRange.startDate}
                    onChange={(e) => setCustomDateRange({ ...customDateRange, startDate: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">End Date</label>
                  <input
                    type="date"
                    value={customDateRange.endDate}
                    onChange={(e) => setCustomDateRange({ ...customDateRange, endDate: e.target.value })}
                    className="input"
                    min={customDateRange.startDate}
                  />
                </div>
              </div>
            )}

            {/* Active Filters Summary */}
            {(statusFilter !== 'all' || timelineFilter !== 'all') && (
              <div className="pt-4 border-t border-gray-300">
                <p className="text-sm text-gray-600 mb-2">Active Filters:</p>
                <div className="flex flex-wrap gap-2">
                  {statusFilter !== 'all' && (
                    <span className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm font-medium flex items-center gap-2">
                      Status: {statusFilter === 'on-hold' ? 'On Hold' : statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)}
                      <button
                        onClick={() => setStatusFilter('all')}
                        className="hover:bg-primary-200 rounded-full p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                  {timelineFilter !== 'all' && (
                    <span className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm font-medium flex items-center gap-2">
                      Timeline: {timelineFilter === 'custom' ? 'Custom Range' : timelineFilter.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                      <button
                        onClick={() => {
                          setTimelineFilter('all');
                          setCustomDateRange({ startDate: '', endDate: '' });
                        }}
                        className="hover:bg-primary-200 rounded-full p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Current Project Banner */}
      {currentProject && (
        <div className="card bg-gradient-to-r from-primary-500 to-primary-700 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-primary-100 text-sm font-medium mb-1">Currently Active Project</p>
              <h2 className="text-2xl font-bold">{currentProject.name}</h2>
              {currentProject.description && (
                <p className="text-primary-100 mt-2">{currentProject.description}</p>
              )}
            </div>
            <Building2 className="w-16 h-16 text-white/30" />
          </div>
        </div>
      )}

      {/* Results Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          Showing <span className="font-semibold text-gray-900">{filteredProjects.length}</span> of{' '}
          <span className="font-semibold text-gray-900">{data.projects.length}</span> projects
        </p>
      </div>

      {/* Projects Grid */}
      {filteredProjects.length === 0 ? (
        <div className="card text-center py-12">
          <Building2 className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No projects found</h3>
          <p className="text-gray-600 mb-4">
            {statusFilter !== 'all' || timelineFilter !== 'all'
              ? 'Try adjusting your filters to see more results.'
              : 'Get started by creating your first project.'}
          </p>
          {(statusFilter !== 'all' || timelineFilter !== 'all') && (
            <button
              onClick={() => {
                setStatusFilter('all');
                setTimelineFilter('all');
                setCustomDateRange({ startDate: '', endDate: '' });
              }}
              className="btn btn-secondary"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => {
            const summary = getProjectSummary(project);
            const isActive = currentProject?.id === project.id;
          
          return (
            <div
              key={project.id}
              className={`card hover:shadow-lg transition-all cursor-pointer ${
                isActive ? 'ring-2 ring-primary-500 bg-primary-50' : ''
              }`}
              onClick={() => handleSelectProject(project.id)}
            >
              {/* Project Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Building2 className={`w-5 h-5 ${isActive ? 'text-primary-600' : 'text-gray-400'}`} />
                    <h3 className="font-bold text-lg text-gray-900 truncate">{project.name}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(project.status)}
                    <span className={`text-xs px-2 py-1 rounded-full border ${getStatusColor(project.status)}`}>
                      {project.status}
                    </span>
                  </div>
                </div>
                <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => handleEdit(project)}
                    className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(project.id)}
                    className="p-2 text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Project Stats */}
              <div className="space-y-3">
                {/* Admin Only: Financial Information */}
                {isAdmin() ? (
                  <>
                    {/* Total Committed Amount */}
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-gray-600">Total Contract</span>
                        <DollarSign className="w-4 h-4 text-gray-400" />
                      </div>
                      <p className="text-lg font-bold text-gray-900">{formatCurrency(summary.totalCommitted)}</p>
                    </div>

                    {/* Payment Progress */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-gray-600">Payment Progress</span>
                        <span className="text-xs font-semibold text-primary-600">
                          {summary.percentageReceived.toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-gradient-to-r from-primary-500 to-primary-600 h-2 rounded-full transition-all"
                          style={{ width: `${Math.min(summary.percentageReceived, 100)}%` }}
                        ></div>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-xs text-gray-500">
                          Received: {formatCurrency(summary.totalReceived)}
                        </span>
                        <span className="text-xs text-gray-500">
                          Remaining: {formatCurrency(summary.remainingBalance)}
                        </span>
                      </div>
                    </div>

                    {/* Financial Summary */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-200">
                      <div>
                        <p className="text-xs text-gray-600">Expenses</p>
                        <p className="text-sm font-semibold text-danger-600">{formatCurrency(summary.totalExpenses)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">Net Balance</p>
                        <p className={`text-sm font-semibold ${summary.netBalance >= 0 ? 'text-success-600' : 'text-danger-600'}`}>
                          {formatCurrency(summary.netBalance)}
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  /* Regular User: Basic Info Only */
                  <div className="bg-gray-50 p-4 rounded-lg text-center">
                    <Building2 className="w-12 h-12 mx-auto text-gray-400 mb-2" />
                    <p className="text-sm text-gray-600">Project Information</p>
                    <p className="text-xs text-gray-500 mt-1">Financial details are restricted</p>
                  </div>
                )}
              </div>

              {/* Active Indicator */}
              {isActive && (
                <div className="mt-4 pt-3 border-t border-primary-200">
                  <div className="flex items-center gap-2 text-primary-700">
                    <div className="w-2 h-2 bg-primary-600 rounded-full animate-pulse"></div>
                    <span className="text-xs font-medium">Active Project</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                {editingProject ? 'Edit Project' : 'Create New Project'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="label">Project Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input"
                    placeholder="e.g., Residential Building - Phase 1"
                    required
                  />
                </div>

                <div>
                  <label className="label">Total Committed Amount (Contract Value) *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.totalCommittedAmount}
                    onChange={(e) => setFormData({ ...formData, totalCommittedAmount: e.target.value })}
                    className="input"
                    placeholder="Enter total contract amount"
                    required
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    This is the total estimated/agreed construction cost
                  </p>
                </div>

                <div>
                  <label className="label">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="input"
                    rows="3"
                    placeholder="Enter project description"
                  />
                </div>

                {/* Project Milestones Section */}
                <div className="border-t border-gray-200 pt-4">
                  <div className="flex items-center justify-between mb-3">
                    <label className="label mb-0">Project Milestones / Stages</label>
                    <span className="text-xs text-gray-500">Optional</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-3">
                    Define payment stages for this project. You can use fixed amounts or percentages of total project value.
                  </p>

                  {/* Add Milestone Form */}
                  <div className="bg-gray-50 p-3 rounded-lg mb-3 space-y-2">
                    <input
                      type="text"
                      value={newMilestone.name}
                      onChange={(e) => setNewMilestone({ ...newMilestone, name: e.target.value })}
                      className="input text-sm"
                      placeholder="e.g., G Floor Soil Filling"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={newMilestone.amountType}
                        onChange={(e) => setNewMilestone({ ...newMilestone, amountType: e.target.value })}
                        className="input text-sm"
                      >
                        <option value="fixed">Fixed Amount</option>
                        <option value="percentage">Percentage (%)</option>
                      </select>
                      <input
                        type="number"
                        step="0.01"
                        value={newMilestone.value}
                        onChange={(e) => setNewMilestone({ ...newMilestone, value: e.target.value })}
                        className="input text-sm"
                        placeholder={newMilestone.amountType === 'percentage' ? 'e.g., 5' : 'e.g., 20000'}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddMilestone}
                      className="btn btn-secondary btn-sm w-full flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Add Milestone
                    </button>
                  </div>

                  {/* Milestones List */}
                  {formData.milestones.length > 0 && (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {formData.milestones.map((milestone, index) => (
                        <div key={milestone.id} className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg p-2">
                          <div className="flex flex-col gap-1">
                            <button
                              type="button"
                              onClick={() => handleMoveMilestone(index, 'up')}
                              disabled={index === 0}
                              className="p-1 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <MoveUp className="w-3 h-3 text-gray-600" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveMilestone(index, 'down')}
                              disabled={index === formData.milestones.length - 1}
                              className="p-1 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <MoveDown className="w-3 h-3 text-gray-600" />
                            </button>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {index + 1}. {milestone.name}
                            </p>
                            <p className="text-xs text-gray-600">
                              {milestone.amountType === 'percentage'
                                ? `${milestone.value}% ${formData.totalCommittedAmount ? `(${formatCurrency(calculateMilestoneAmount(milestone, formData.totalCommittedAmount))})` : ''}`
                                : formatCurrency(milestone.value)
                              }
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveMilestone(milestone.id)}
                            className="p-1 hover:bg-red-50 rounded text-red-600"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {editingProject && (
                  <div>
                    <label className="label">Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="input"
                    >
                      <option value="active">Active</option>
                      <option value="on-hold">On Hold</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <button type="submit" className="btn btn-primary flex-1">
                    {editingProject ? 'Update Project' : 'Create Project'}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="btn btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;

