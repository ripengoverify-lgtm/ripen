import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../layout/DashboardLayout';
import AddDistributionModal from './modals/AddDistributionModal';
import FilterModal from './modals/FilterModal';
import DistributionDetailsModal from './modals/DistributionDetailsModal';
import { FaSearch, FaPlus, FaEdit, FaTrash, FaFilter, FaBoxes, FaMapMarkerAlt, FaTruck, FaUser, FaBox } from 'react-icons/fa';
import './Monitor.css';
import { Bar, Pie } from 'react-chartjs-2';
import Chart from 'chart.js/auto';
import ChartDataLabels from 'chartjs-plugin-datalabels';
Chart.register(ChartDataLabels);

const MonitorPage = () => {
  const navigate = useNavigate();
  const [distributions, setDistributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [items, setItems] = useState([]);
  const [givenByOptions, setGivenByOptions] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentFilters, setCurrentFilters] = useState({
    user: null,
    year: null,
    month: null,
    item: null,
    givenBy: null,
    barangay: null
  });
  const [modals, setModals] = useState({
    add: false,
    filter: false
  });
  const [summary, setSummary] = useState({
    total: 0,
    uniqueFarmers: 0,
    items: 0,
    activeBarangays: 0,
    itemsDistributed: 0,
  });
  const [toast, setToast] = useState({ show: false, message: '', type: '' });
  const [selectedPeriod, setSelectedPeriod] = useState('yearly');
  const [selectedDistribution, setSelectedDistribution] = useState(null);

  // --- Fetch summary data and refresh when distributions change ---
  const loadDistributionSummary = async () => {
    try {
      const response = await fetch('https://harvesttogo.is-great.org/back/get/get_distributions.php?summary=1');
      const data = await response.json();
      if (data.success && data.summary) {
        setSummary({
          total: data.summary.total ?? 0,
          uniqueFarmers: data.summary.unique_farmers ?? 0,
          items: data.summary.items ?? 0,
          activeBarangays: data.summary.active_barangays ?? 0,
          itemsDistributed: data.summary.items_distributed ?? 0,
        });
      } else {
        setSummary({ 
          total: 0, 
          uniqueFarmers: 0, 
          items: 0,
          activeBarangays: 0,
          itemsDistributed: 0
        });
      }
    } catch (error) {
      setSummary({ 
        total: 0, 
        uniqueFarmers: 0, 
        items: 0,
        activeBarangays: 0,
        itemsDistributed: 0
      });
      console.error('Error loading summary:', error);
    }
  };

  useEffect(() => {
    const initializePage = async () => {
      try {
        const userData = getCurrentUser();
        if (!userData) throw new Error('User not logged in properly');
        await Promise.all([
          loadUsers(),
          loadItems(),
          loadGivenByOptions(),
          loadDistributionData(),
        ]);
        await loadDistributionSummary();
      } catch (error) {
        console.error('Initialization error:', error);
        alert('Error: ' + error.message + '\n\nPlease log in again.');
        navigate('/login');
      }
    };

    initializePage();
  }, [navigate]);

  const getCurrentUser = () => {
    try {
      const userData = JSON.parse(localStorage.getItem('user_data'));
      if (!userData) {
        throw new Error('No user data found in localStorage');
      }
      
      const role = parseInt(userData.role);
      if (role !== 1) {
        throw new Error('Access Denied: Admin privileges required');
      }
      
      return userData;
    } catch (error) {
      console.error('Error getting current user:', error);
      throw error;
    }
  };

  const loadUsers = async () => {
    try {
      const response = await fetch('https://harvesttogo.is-great.org/back/fetch_all.php');
      const data = await response.json();
      
      if (data.status === 'success') {
        setUsers(data.users.filter(user => user.role !== 1).map(user => ({
          ...user,
          id: user.user_id // ensure id is present and is user_id
        })));
      }
    } catch (error) {
      console.error('Error loading users:', error);
    }
  };

  const loadItems = async () => {
    try {
      const response = await fetch('https://harvesttogo.is-great.org/back/get/get_items.php');
      const data = await response.json();
      
      if (data.success) {
        setItems(data.items.map(item => ({
          ...item,
          id: item.item_id // ensure id is present
        })));
      }
    } catch (error) {
      console.error('Error loading items:', error);
    }
  };

  const loadGivenByOptions = async () => {
    try {
      const response = await fetch('https://harvesttogo.is-great.org/back/get/get_givenby.php');
      const data = await response.json();
      
      if (data.success) {
        setGivenByOptions(data.given_by_list);
      }
    } catch (error) {
      console.error('Error loading given by options:', error);
    }
  };

  const loadDistributionData = async (filters = currentFilters) => {
    try {
      setLoading(true);
      let url = 'https://harvesttogo.is-great.org/back/get/get_distributions.php';
      const params = new URLSearchParams();

      // Always send farmer_id as string
      if (filters.user) params.append('farmer_id', filters.user);
      
      // Convert year/month to date range
      if (filters.year && filters.month) {
        // Specific month and year
        const year = parseInt(filters.year);
        const month = parseInt(filters.month);
        const dateFrom = `${year}-${String(month).padStart(2, '0')}-01`;
        const lastDay = new Date(year, month, 0).getDate();
        const dateTo = `${year}-${String(month).padStart(2, '0')}-${lastDay}`;
        params.append('date_from', dateFrom);
        params.append('date_to', dateTo);
      } else if (filters.year) {
        // Entire year
        const year = parseInt(filters.year);
        params.append('date_from', `${year}-01-01`);
        params.append('date_to', `${year}-12-31`);
      } else if (filters.month) {
        // Current year, specific month
        const currentYear = new Date().getFullYear();
        const month = parseInt(filters.month);
        const dateFrom = `${currentYear}-${String(month).padStart(2, '0')}-01`;
        const lastDay = new Date(currentYear, month, 0).getDate();
        const dateTo = `${currentYear}-${String(month).padStart(2, '0')}-${lastDay}`;
        params.append('date_from', dateFrom);
        params.append('date_to', dateTo);
      }
      
      if (filters.item) params.append('item', filters.item);
      if (filters.givenBy) params.append('given_by_id', filters.givenBy);
      if (filters.barangay) params.append('barangay', filters.barangay);

      if (params.toString()) {
        url += '?' + params.toString();
      }

      const response = await fetch(url);
      const data = await response.json();

      if (data.success) {
        setDistributions(
          data.distributions
            .map(dist => ({
              id: dist.distribution_id,
              farmerName: dist.farmer_name,
              barangay: dist.barangay,
              supportType: dist.support_type,
              quantity: dist.quantity,
              dateGiven: dist.date_given,
              givenBy: dist.given_by,
              remarks: dist.remarks,
            }))
            .sort((a, b) => b.id - a.id)
        );
      }
    } catch (error) {
      console.error('Error loading distributions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
  };

  const filteredDistributions = distributions.filter(dist => {
    const searchLower = searchTerm.trim().toLowerCase();
    if (!searchLower) return true;

    // Split farmer name into parts for better matching
    const farmerName = dist.farmerName?.toLowerCase() || '';
    const farmerNameParts = farmerName.split(/\s+/); // split by space
    const barangay = dist.barangay?.toLowerCase() || '';
    const supportType = dist.supportType?.toLowerCase() || '';
    const givenBy = dist.givenBy?.toLowerCase() || '';
    const remarks = dist.remarks?.toLowerCase() || '';

    // Match if search is in any part of the farmer name, or in barangay/supportType/givenBy/remarks
    return (
      farmerName.includes(searchLower) ||
      farmerNameParts.some(part => part.includes(searchLower)) ||
      barangay.includes(searchLower) ||
      supportType.includes(searchLower) ||
      givenBy.includes(searchLower) ||
      remarks.includes(searchLower)
    );
  }).filter(dist => {
    const now = new Date();
    const itemDate = new Date(dist.dateGiven);
    
    switch (selectedPeriod) {
      case 'weekly':
        // For weekly, we'll show last 7 days (simplified for now)
        const weekAgo = new Date(now);
        weekAgo.setDate(now.getDate() - 7);
        return itemDate >= weekAgo;
      case 'monthly':
        return itemDate.getMonth() === now.getMonth() && 
               itemDate.getFullYear() === now.getFullYear();
      case 'yearly':
        return itemDate.getFullYear() === now.getFullYear();
      default:
        return true;
    }
  });

  // Always use latest filters when reloading
  const reloadDistributionsAndSummary = async (filters = currentFilters) => {
    await loadDistributionData(filters);
    await loadDistributionSummary();
  };

  return (
    <DashboardLayout>
      {toast.show && (
        <div 
          className={`toast-notification ${toast.type}`}
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '10px 20px',
            borderRadius: '4px',
            backgroundColor: toast.type === 'success' ? '#347928' : '#dc3545',
            color: 'white',
            zIndex: 1000,
            boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
            animation: 'fadeIn 0.3s, fadeOut 0.3s 2.7s',
          }}
        >
          {toast.message}
        </div>
      )}
      {/* Search and Filter Section */}
      <div className="search-section">
        <div className="search-container">
          <input
            type="text"
            className="search-input"
            placeholder="Search distributions..."
            value={searchTerm}
            onChange={handleSearch}
          />
        </div>
        <button
          className="filter-button"
          onClick={() => setModals(prev => ({ ...prev, filter: true }))}
        >
          <FaFilter /> Filter
        </button>
      </div>

      {/* Updated stat boxes to match ReportsPage summary UI */}
      <div className="stats-row monitor-stats-row" style={{
        width: '100%',
        maxWidth: '1200px',
        margin: '0 auto 24px auto',
        display: 'grid',
        gridTemplateColumns: 'repeat(5, 1fr)',
        gap: '1.5rem',
        boxSizing: 'border-box',
        padding: '0 2rem',
      }}>
        {/* Items Distributed */}
        <div className="stat-item" data-type="itemsDistributed" style={{
          background: '#fff',
          borderRadius: '12px',
          padding: '20px',
          textAlign: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          borderTop: '5px solid #4CAF50',
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#4CAF50' }}>{summary.itemsDistributed}</div>
          <div style={{ fontSize: '1rem', color: '#6c757d', marginTop: '5px' }}>Items Distributed</div>
        </div>
        {/* Active Barangays */}
        <div className="stat-item" data-type="activeBarangays" style={{
          background: '#fff',
          borderRadius: '12px',
          padding: '20px',
          textAlign: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          borderTop: '5px solid #2196F3',
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#2196F3' }}>{summary.activeBarangays}</div>
          <div style={{ fontSize: '1rem', color: '#6c757d', marginTop: '5px' }}>Active Barangays</div>
        </div>
        {/* Total Distributions */}
        <div className="stat-item" data-type="total" style={{
          background: '#fff',
          borderRadius: '12px',
          padding: '20px',
          textAlign: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          borderTop: '5px solid #FF9800',
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#FF9800' }}>{summary.total}</div>
          <div style={{ fontSize: '1rem', color: '#6c757d', marginTop: '5px' }}>Total Distributions</div>
        </div>
        {/* Listed Farmers */}
        <div className="stat-item" data-type="uniqueFarmers" style={{
          background: '#fff',
          borderRadius: '12px',
          padding: '20px',
          textAlign: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          borderTop: '5px solid #9C27B0',
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#9C27B0' }}>{summary.uniqueFarmers}</div>
          <div style={{ fontSize: '1rem', color: '#6c757d', marginTop: '5px' }}>Listed Farmers</div>
        </div>
        {/* Support Types */}
        <div className="stat-item" data-type="items" style={{
          background: '#fff',
          borderRadius: '12px',
          padding: '20px',
          textAlign: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          borderTop: '5px solid #F44336',
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#F44336' }}>{summary.items}</div>
          <div style={{ fontSize: '1rem', color: '#6c757d', marginTop: '5px' }}>Support Types</div>
        </div>
      </div>

      <div className="time-filter-container">
        <select
          className="time-period-select"
          value={selectedPeriod}
          onChange={(e) => setSelectedPeriod(e.target.value)}
        >
          <option value="monthly">For This Month</option>
          <option value="yearly">For This Year</option>
        </select>
      </div>


      <div className="tab-content">
        {loading ? (
          <div className="loading-message">Loading distributions...</div>
        ) : (
          <table className="glassmorphism-data-table">
            <thead>
              <tr>
                <th>Farmer Name</th>
                <th>Barangay</th>
                <th>Support Type</th>
                <th>Quantity</th>
                <th>Date Given</th>
                <th>Given By</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {filteredDistributions.map(dist => (
                <tr 
                  key={dist.id} 
                  className="glassmorphism-table-row"
                  onClick={() => setSelectedDistribution(dist)}
                  style={{ cursor: 'pointer' }}
                >
                  <td>{dist.farmerName}</td>
                  <td>{dist.barangay}</td>
                  <td>{dist.supportType}</td>
                  <td>{dist.quantity}</td>
                  <td>{new Date(dist.dateGiven).toLocaleDateString()}</td>
                  <td>{dist.givenBy}</td>
                  <td>{dist.remarks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <button 
        className="fab-button" 
        title="Add Distribution"
        onClick={() => setModals(prev => ({ ...prev, add: true }))}
      >
        +
      </button>

      <AddDistributionModal
        show={modals.add}
        onClose={() => setModals(prev => ({ ...prev, add: false }))}
        users={users}
        items={items}
        onSuccess={(message, type) => {
          setToast({
            show: true,
            message,
            type
          });
          setTimeout(() => setToast({ show: false, message: '', type: '' }), 3000);
          reloadDistributionsAndSummary();
        }}
      />

      <FilterModal
        show={modals.filter}
        users={users}
        items={items}
        currentFilters={currentFilters}
        givenByOptions={givenByOptions}
        onApply={async (filters) => {
          setCurrentFilters(filters);
          setModals(prev => ({ ...prev, filter: false }));
          // Move searchTerm update after state updates and before reload
          let name = '';
          if (filters.user) {
            const selectedUser = users.find(u => String(u.id) === String(filters.user));
            if (selectedUser) {
              name = `${selectedUser.firstname} ${selectedUser.lastname}`;
            }
          }
          setSearchTerm(name);
          await reloadDistributionsAndSummary(filters);
        }}
        onClear={async () => {
          const cleared = {
            user: null,
            year: null,
            month: null,
            item: null,
            givenBy: null,
            barangay: null
          };
          setCurrentFilters(cleared);
          setModals(prev => ({ ...prev, filter: false }));
          await reloadDistributionsAndSummary(cleared);
          setSearchTerm('');
        }}
        onClose={() => setModals(prev => ({ ...prev, filter: false }))}
      />

      {/* Distribution Details Modal */}
      {selectedDistribution && (
        <DistributionDetailsModal
          distribution={selectedDistribution}
          onClose={() => setSelectedDistribution(null)}
        />
      )}
    </DashboardLayout>
  );
};

// --- MonitorStats component for statistics page ---
export const MonitorStats = () => {
  const [stats, setStats] = useState({
    barangayMostFarmers: [],
    totalWeek: 0,
    totalMonth: 0,
    totalYear: 0,
    givenByRanking: [],
    loading: true,
  });
  const [supportTypeStats, setSupportTypeStats] = useState({
    supportTypeRanking: [],
    loading: true,
  });
  // Filter controls for main stats (Top Barangays, Most Active Distributors)
  const [period, setPeriod] = useState('yearly');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedBarangay, setSelectedBarangay] = useState('all');
  const [barangays, setBarangays] = useState([]);
  
  // Separate filter controls for Support Type Distribution
  const [supportPeriod, setSupportPeriod] = useState('yearly');
  const [supportYear, setSupportYear] = useState(new Date().getFullYear());
  const [supportMonth, setSupportMonth] = useState(new Date().getMonth());
  const [supportBarangay, setSupportBarangay] = useState('all');

  // Fetch barangays on component mount
  useEffect(() => {
    const fetchBarangays = async () => {
      try {
        const response = await fetch('https://harvesttogo.is-great.org/back/get/get_barangays.php');
        const data = await response.json();
        if (data.success && Array.isArray(data.data)) {
          setBarangays(data.data);
        }
      } catch (error) {
        console.error('Error fetching barangays:', error);
      }
    };
    fetchBarangays();
  }, []);

  useEffect(() => {
    const fetchStats = async () => {
      setStats(prev => ({ ...prev, loading: true }));
      try {
        // Fetch all distributions
        const res = await fetch('https://harvesttogo.is-great.org/back/get/get_distributions.php');
        const data = await res.json();
        if (!data.success || !data.distributions) throw new Error('No data');

        const dists = data.distributions;

        // Filter by selected period
        let filteredForPeriod = dists;
        
        if (period === 'yearly') {
          // Filter to only show data from the selected year
          filteredForPeriod = dists.filter(d => {
            const distDate = new Date(d.date_given);
            return distDate.getFullYear() === selectedYear;
          });
        } else if (period === 'monthly') {
          // Filter to only show data from the selected year and month
          filteredForPeriod = dists.filter(d => {
            const distDate = new Date(d.date_given);
            return distDate.getFullYear() === selectedYear && 
                   distDate.getMonth() === selectedMonth;
          });
        }
        
        // Apply barangay filter
        if (selectedBarangay !== 'all') {
          filteredForPeriod = filteredForPeriod.filter(d => d.barangay === selectedBarangay);
        }
        
        console.log(`Monitor Stats: Filtered ${filteredForPeriod.length} distributions for ${period} ${selectedYear}${period === 'monthly' ? '/' + (selectedMonth + 1) : ''}, barangay: ${selectedBarangay}`);

        // Barangay with most farmers (filtered by selected period)
        const barangayFarmerMap = {};
        filteredForPeriod.forEach(d => {
          if (!barangayFarmerMap[d.barangay]) barangayFarmerMap[d.barangay] = new Set();
          barangayFarmerMap[d.barangay].add(d.farmer_id);
        });
        const barangayMostFarmersArr = Object.entries(barangayFarmerMap)
          .map(([barangay, farmers]) => ({ barangay, count: farmers.size }))
          .sort((a, b) => b.count - a.count);

        // Total quantity per week, month, year (always based on current time window)
        const now = new Date();
        let totalWeek = 0, totalMonth = 0, totalYear = 0;
        dists.forEach(d => {
          const date = new Date(d.date_given);
          if (date.getFullYear() === now.getFullYear()) {
            totalYear += Number(d.quantity);
            if (date.getMonth() === now.getMonth()) {
              totalMonth += Number(d.quantity);
              // Week calculation (ISO week)
              const getWeek = date => {
                const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
                const dayNum = d.getUTCDay() || 7;
                d.setUTCDate(d.getUTCDate() + 4 - dayNum);
                const yearStart = new Date(Date.UTC(d.getUTCFullYear(),0,1));
                return Math.ceil((((d - yearStart) / 86400000) + 1)/7);
              };
              if (getWeek(date) === getWeek(now)) {
                totalWeek += Number(d.quantity);
              }
            }
          }
        });

        // Ranking by person with most "given by" (filtered by selected period)
        const givenByMap = {};
        filteredForPeriod.forEach(d => {
          if (!givenByMap[d.given_by]) givenByMap[d.given_by] = 0;
          givenByMap[d.given_by] += 1;
        });
        const givenByRankingArr = Object.entries(givenByMap)
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count);

        setStats({
          barangayMostFarmers: barangayMostFarmersArr,
          totalWeek,
          totalMonth,
          totalYear,
          givenByRanking: givenByRankingArr,
          loading: false,
        });
      } catch (err) {
        setStats(prev => ({ ...prev, loading: false }));
      }
    };
    fetchStats();
  }, [period, selectedYear, selectedMonth, selectedBarangay]);

  // Separate useEffect for Support Type Distribution with its own filters
  useEffect(() => {
    const fetchSupportTypeStats = async () => {
      setSupportTypeStats(prev => ({ ...prev, loading: true }));
      try {
        const res = await fetch('https://harvesttogo.is-great.org/back/get/get_distributions.php');
        const data = await res.json();
        if (!data.success || !data.distributions) throw new Error('No data');

        const dists = data.distributions;

        // Filter by support type period
        let filteredForSupport = dists;
        
        if (supportPeriod === 'yearly') {
          filteredForSupport = dists.filter(d => {
            const distDate = new Date(d.date_given);
            return distDate.getFullYear() === supportYear;
          });
        } else if (supportPeriod === 'monthly') {
          filteredForSupport = dists.filter(d => {
            const distDate = new Date(d.date_given);
            return distDate.getFullYear() === supportYear && 
                   distDate.getMonth() === supportMonth;
          });
        }

        // Apply barangay filter for support type
        if (supportBarangay !== 'all') {
          filteredForSupport = filteredForSupport.filter(d => d.barangay === supportBarangay);
        }

        // Most support type (filtered by support period and barangay)
        const supportTypeMap = {};
        filteredForSupport.forEach(d => {
          if (!supportTypeMap[d.support_type]) supportTypeMap[d.support_type] = 0;
          supportTypeMap[d.support_type] += 1;
        });
        const supportTypeRankingArr = Object.entries(supportTypeMap)
          .map(([type, count]) => ({ type, count }))
          .sort((a, b) => b.count - a.count);

        setSupportTypeStats({
          supportTypeRanking: supportTypeRankingArr,
          loading: false,
        });
      } catch (err) {
        setSupportTypeStats(prev => ({ ...prev, loading: false }));
      }
    };
    fetchSupportTypeStats();
  }, [supportPeriod, supportYear, supportMonth, supportBarangay]);

  // Bar chart for Barangay with Most Farmers
  const barData = {
    labels: stats.barangayMostFarmers.map(b => b.barangay),
    datasets: [
      {
        label: 'Number of Farmers',
        data: stats.barangayMostFarmers.map(b => b.count),
        backgroundColor: '#347928'
      }
    ]
  };
  const barOptions = {
    plugins: {
      legend: { display: false },
      datalabels: { display: false },
    },
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: { title: { display: true, text: 'Barangay' } },
      y: { beginAtZero: true, title: { display: true, text: 'Farmers' } },
    },
  };

  // Pie chart for Most Support Type
  const supportTypePieData = {
    labels: supportTypeStats.supportTypeRanking.slice(0, 5).map(st => st.type),
    datasets: [
      {
        data: supportTypeStats.supportTypeRanking.slice(0, 5).map(st => st.count),
        backgroundColor: ['#ffc107', '#17a2b8', '#28a745', '#dc3545', '#007bff'],
        borderWidth: 2,
      }
    ]
  };
  const supportTypePieOptions = {
    plugins: {
      legend: {
        display: true,
        position: 'bottom',
        labels: {
          generateLabels: (chart) => {
            const data = chart.data;
            if (!data || !data.labels || !data.datasets || !data.datasets.length) return [];
            const dataset = data.datasets[0];
            const values = dataset.data || [];
            return data.labels.map((label, i) => {
              const value = values[i] ?? 0;
              const backgroundColor = Array.isArray(dataset.backgroundColor)
                ? dataset.backgroundColor[i]
                : dataset.backgroundColor;
              return {
                text: `${label}  ${value}`,
                fillStyle: backgroundColor,
                strokeStyle: backgroundColor,
                lineWidth: 1,
                hidden: false,
                index: i,
              };
            });
          },
        },
      },
      datalabels: { display: false },
    },
    responsive: true,
    maintainAspectRatio: false,
  };

  // Color palette for stat cards
  const colors = ['#ffc107', '#17a2b8', '#28a745', '#dc3545', '#007bff'];

  if (stats.loading) return <div className="loading">Loading monitor statistics...</div>;

  return (
    <div className="reports-stats">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2>Monitor Statistics</h2>
      </div>
      {/* Barangay Filter - Top Row */}
      <div style={{ marginBottom: 12 }}>
        <select value={selectedBarangay} onChange={e => setSelectedBarangay(e.target.value)} style={{ padding: '8px 16px', borderRadius: 8, fontSize: 16, width: '100%' }}>
          <option value="all">All Barangays</option>
          {barangays.map((barangay, index) => {
            const barangayName = typeof barangay === 'string' ? barangay : (barangay.name || barangay.barangay_name);
            const barangayId = typeof barangay === 'string' ? index : (barangay.id || index);
            return (
              <option key={barangayId} value={barangayName}>
                {barangayName}
              </option>
            );
          })}
        </select>
      </div>

      {/* Period Filters - Second Row (Horizontal) */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 20, alignItems: 'center' }}>
        <select value={period} onChange={e => setPeriod(e.target.value)} style={{ padding: '8px 16px', borderRadius: 8, fontSize: 16 }}>
          <option value="yearly">Yearly</option>
          <option value="monthly">Monthly</option>
        </select>
        <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} style={{ padding: '8px 16px', borderRadius: 8, fontSize: 16 }}>
          {[2023, 2024, 2025].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        {period === 'monthly' && (
          <select value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))} style={{ padding: '8px 16px', borderRadius: 8, fontSize: 16 }}>
            {Array.from({ length: 12 }).map((_, i) => <option key={i} value={i}>{new Date(0, i).toLocaleString('en-US', { month: 'long' })}</option>)}
          </select>
        )}
      </div>

      <div className="stats-overview">
        <div className="stats-grid">
          <div className="stat-box">
            <span className="stat-title">Total This Week</span>
            <span className="stat-value" style={{ color: '#ffc107' }}>
              {stats.totalWeek}
            </span>
          </div>
          <div className="stat-box">
            <span className="stat-title">Total This Month</span>
            <span className="stat-value" style={{ color: '#17a2b8' }}>
              {stats.totalMonth}
            </span>
          </div>
          <div className="stat-box">
            <span className="stat-title">Total This Year</span>
            <span className="stat-value" style={{ color: '#28a745' }}>
              {stats.totalYear}
            </span>
          </div>
        </div>

        <div className="stats-grid" style={{ marginTop: '2rem' }}>
          <div className="stat-card" style={{ gridColumn: 'span 2' }}>
            <div className="stat-icon">
              <FaMapMarkerAlt />
            </div>
            <div className="stat-value">Top Barangays</div>
            <div className="stat-details">
              {stats.barangayMostFarmers.slice(0, 5).map((b, index) => (
                <div key={b.barangay} className="stat-line" style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '4px 0'
                }}>
                  <span>
                    <strong>#{index + 1}</strong> {b.barangay}
                  </span>
                  <span>{b.count} farmers</span>
                </div>
              ))}
            </div>
          </div>

          <div className="stat-card" style={{ gridColumn: 'span 2' }}>
            <div className="stat-icon">
              <FaUser />
            </div>
            <div className="stat-value">Most Active Distributors</div>
            <div className="stat-details">
              {stats.givenByRanking.slice(0, 5).map((gb, index) => (
                <div key={gb.name} className="stat-line" style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '4px 0'
                }}>
                  <span>
                    <strong>#{index + 1}</strong> {gb.name}
                  </span>
                  <span>{gb.count} distributions</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="responsive-chart support-type-chart" style={{ marginTop: '2rem' }}>
          {/* Separate filter controls for Support Type Distribution */}
          {/* Barangay Filter - Top Row */}
          <div style={{ marginBottom: 12 }}>
            <select value={supportBarangay} onChange={e => setSupportBarangay(e.target.value)} style={{ padding: '8px 16px', borderRadius: 8, fontSize: 16, width: '100%' }}>
              <option value="all">All Barangays</option>
              {barangays.map((barangay, index) => {
                const barangayName = typeof barangay === 'string' ? barangay : (barangay.name || barangay.barangay_name);
                const barangayId = typeof barangay === 'string' ? index : (barangay.id || index);
                return (
                  <option key={barangayId} value={barangayName}>
                    {barangayName}
                  </option>
                );
              })}
            </select>
          </div>
          
          {/* Period Filters - Second Row */}
          <div style={{ display: 'flex', gap: 16, marginBottom: 16, alignItems: 'center' }}>
            <select value={supportPeriod} onChange={e => setSupportPeriod(e.target.value)} style={{ padding: '8px 16px', borderRadius: 8, fontSize: 16 }}>
              <option value="yearly">Yearly</option>
              <option value="monthly">Monthly</option>
            </select>
            <select value={supportYear} onChange={e => setSupportYear(Number(e.target.value))} style={{ padding: '8px 16px', borderRadius: 8, fontSize: 16 }}>
              {[2023, 2024, 2025].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            {supportPeriod === 'monthly' && (
              <select value={supportMonth} onChange={e => setSupportMonth(Number(e.target.value))} style={{ padding: '8px 16px', borderRadius: 8, fontSize: 16 }}>
                {Array.from({ length: 12 }).map((_, i) => <option key={i} value={i}>{new Date(0, i).toLocaleString('en-US', { month: 'long' })}</option>)}
              </select>
            )}
          </div>
          <h3 style={{ marginBottom: 8 }}>Support Type Distribution</h3>
          <div style={{ height: 260 }}>
            <Pie data={supportTypePieData} options={supportTypePieOptions} />
          </div>
        </div>

        {/* Card below the chart with the same style as other cards */}
        <div className="stats-grid" style={{ marginTop: '1rem', display: 'flex', justifyContent: 'center' }}>
          <div className="stat-card" style={{ gridColumn: 'span 2', width: '100%', maxWidth: 720 }}>
            <div className="stat-icon">
              <FaBox />
            </div>
            <div className="stat-value">Support Type Distribution</div>
            <div className="stat-details" style={{ marginTop: 8 }}>
              {(() => {
                const rows = supportTypeStats.supportTypeRanking.slice(0, 5);
                const total = rows.reduce((sum, r) => sum + (Number(r.count) || 0), 0);
                return (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff' }}>
                      <thead>
                        <tr style={{ background: '#347928', color: '#fff' }}>
                          <th style={{ padding: '10px', textAlign: 'left' }}>#</th>
                          <th style={{ padding: '10px', textAlign: 'left' }}>Support Type</th>
                          <th style={{ padding: '10px', textAlign: 'right' }}>Quantity</th>
                          <th style={{ padding: '10px', textAlign: 'right' }}>Percentage</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.length > 0 ? (
                          rows.map((st, index) => {
                            const qty = Number(st.count) || 0;
                            const pct = total > 0 ? ((qty / total) * 100).toFixed(1) : '0.0';
                            return (
                              <tr key={st.type} style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '10px' }}>#{index + 1}</td>
                                <td style={{ padding: '10px' }}>{st.type}</td>
                                <td style={{ padding: '10px', textAlign: 'right', fontWeight: 600 }}>{qty}</td>
                                <td style={{ padding: '10px', textAlign: 'right' }}>{pct}%</td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td colSpan={4} style={{ textAlign: 'center', padding: '12px', color: '#64748b' }}>No data available</td>
                          </tr>
                        )}
                        {rows.length > 0 && (
                          <tr>
                            <td style={{ padding: '10px', fontWeight: 600 }} colSpan={2}>Total</td>
                            <td style={{ padding: '10px', textAlign: 'right', fontWeight: 700 }}>{total}</td>
                            <td style={{ padding: '10px', textAlign: 'right', fontWeight: 600 }}>100%</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MonitorPage;
