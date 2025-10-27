import React, { useState, useEffect } from 'react';
import { Pie, Bar } from 'react-chartjs-2';
import Chart from 'chart.js/auto';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import StatisticsFilterModal from './modals/StatisticsFilterModal';

Chart.register(ChartDataLabels);

const BACKEND_URL = "https://harvesttogo.is-great.org/back"; // Use your backend base URL

// Category matching logic from ReportsPage
const quarantineTypes = [
  'Tree/Farm Quarantine',
  'tree quarantine',
  'farm quarantine',
  'Tree Quarantine',
  'Farm Quarantine'
];

const systemTypes = [
  'System Bug',
  'Camera Issue',
  'system bug',
  'camera issue',
  'System bug',
  'Camera issue'
];

const matchesCategory = (type, tab) => {
  const t = (type || '').toLowerCase().trim();
  
  // For 'all' tab, return true to show all reports
  if (tab === 'all') {
    return true;
  }
  
  if (tab === 'quarantine') {
    // Accept any quarantine-related type
    return quarantineTypes.some(qt => qt.toLowerCase().trim() === t) ||
           t.includes('tree') || t.includes('farm') || t.includes('quarantine');
  }
  
  if (tab === 'system') {
    // Accept any system-related type
    return systemTypes.some(st => st.toLowerCase().trim() === t) ||
           t.includes('camera') || t.includes('system') || 
           t.includes('bug') || t.includes('issue');
  }
  
  return false;
};

const ReportsStats = () => {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('quarantine');
  const [selectedBarangay, setSelectedBarangay] = useState('all');
  const [barangays, setBarangays] = useState([]);
  const [rawReports, setRawReports] = useState([]);
  const [filteredReports, setFilteredReports] = useState([]);
  const [period, setPeriod] = useState('yearly');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    ongoing: 0,
    resolved: 0,
    cancelled: 0,
    types: [],
    trend: []
  });
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    interval: 'day',
    reportType: 'all',
  });
  // Track whether the user explicitly selected an interval in the filter modal
  const [intervalSelected, setIntervalSelected] = useState(false);

  // Load all reports from the backend
  const loadReports = async () => {
    setLoading(true);
    try {
      console.log('Fetching reports from:', `${BACKEND_URL}/report/fetch_reports.php`);
      
      // Fetch users to get barangay mapping
      const usersResponse = await fetch('https://harvesttogo.is-great.org/back/get/get_users.php');
      const usersData = await usersResponse.json();
      
      // Create user_id to barangay mapping
      const userBarangays = {};
      if (usersData.success && Array.isArray(usersData.users)) {
        usersData.users.forEach(user => {
          if (user.id && user.barangay) {
            userBarangays[user.id] = user.barangay;
          }
        });
      }
      
      // Fetch reports
      const response = await fetch(`${BACKEND_URL}/report/fetch_reports.php`);
      if (!response.ok) {
        throw new Error('Failed to fetch reports');
      }
      const data = await response.json();
      console.log('Received reports data:', data);
      
      if (data.success && Array.isArray(data.reports)) {
        // Transform reports data to match ReportsPage format
        const transformedReports = data.reports.map(report => ({
          id: report.report_id,
          userId: report.user_id,
          reportedBy: report.reported_by,
          type: report.type,
          description: report.description,
          barangay: userBarangays[report.user_id] || report.barangay || 'Unknown',
          status: report.status.toLowerCase(),
          createdAt: report.created_at,
          linkUrl: report.link_url || '',
          cancellationReason: report.cancellation_reason || '',
          media: Array.isArray(report.media) ? report.media.map(item => ({
            media_type: item.media_type,
            media_url: item.media_url
          })) : [],
          timestamp: report.timestamp
        }));
        
        console.log('Transformed reports:', transformedReports);
        setRawReports(transformedReports);
      } else {
        setRawReports([]);
      }
    } catch (error) {
      console.error('Error loading reports:', error);
      setRawReports([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch barangays on component mount
  useEffect(() => {
    const fetchBarangays = async () => {
      try {
        const response = await fetch('https://harvesttogo.is-great.org/back/get/get_barangays.php');
        const data = await response.json();
        console.log('Barangays response:', data);
        
        // Handle different possible data structures
        let barangayList = [];
        if (data.success && Array.isArray(data.data)) {
          barangayList = data.data;
        } else if (Array.isArray(data.barangays)) {
          barangayList = data.barangays;
        } else if (Array.isArray(data)) {
          barangayList = data;
        }
        
        console.log('Barangay list:', barangayList);
        setBarangays(barangayList);
      } catch (error) {
        console.error('Error fetching barangays:', error);
      }
    };
    fetchBarangays();
  }, []);

  // Load reports on component mount
  useEffect(() => {
    loadReports();
  }, []);

  // Filter reports and update stats when dependencies change
  useEffect(() => {
    if (!rawReports.length || !activeTab) return;

    console.log('=== Starting report filtering ===');
    console.log('Active tab:', activeTab);
    console.log('Period:', period, 'Year:', selectedYear, 'Month:', selectedMonth);
    console.log('Total reports:', rawReports.length);

    try {
      // Start with all reports
      let filtered = [...rawReports];

      // Apply date filtering
      if (period === 'yearly') {
        // Filter to only show reports from the selected year
        filtered = filtered.filter(r => {
          const reportDate = new Date(r.createdAt || r.timestamp * 1000);
          return reportDate.getFullYear() === selectedYear;
        });
        console.log(`Reports after yearly filter (${selectedYear}):`, filtered.length);
      } else if (period === 'monthly') {
        // Filter to only show reports from the selected year and month
        filtered = filtered.filter(r => {
          const reportDate = new Date(r.createdAt || r.timestamp * 1000);
          return reportDate.getFullYear() === selectedYear && 
                 reportDate.getMonth() === selectedMonth;
        });
        const monthName = new Date(selectedYear, selectedMonth).toLocaleString('default', { month: 'long' });
        console.log(`Reports after monthly filter (${monthName} ${selectedYear}):`, filtered.length);
      } else if (period === 'weekly') {
        const startOfMonth = new Date(selectedYear, selectedMonth, 1);
        const weekStart = new Date(startOfMonth.getTime() + (selectedWeek - 1) * 7 * 24 * 60 * 60 * 1000);
        const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);
        
        filtered = filtered.filter(r => {
          const reportDate = new Date(r.createdAt || r.timestamp * 1000);
          return reportDate >= weekStart && reportDate < weekEnd;
        });
        console.log(`Reports after weekly filter:`, filtered.length);
      }

      // Apply type filtering based on active tab
      if (activeTab !== 'all') {
        filtered = filtered.filter(report => matchesCategory(report.type, activeTab));
        console.log(`Reports after ${activeTab} type filter:`, filtered.length);
      }

      // Apply barangay filter
      if (selectedBarangay !== 'all') {
        filtered = filtered.filter(report => report.barangay === selectedBarangay);
        console.log(`Reports after barangay filter (${selectedBarangay}):`, filtered.length);
      }

      console.log('Final filtered count:', filtered.length);

      // Calculate types breakdown
      const typeCounts = {};
      filtered.forEach(report => {
        const type = report.type || 'Unknown';
        typeCounts[type] = (typeCounts[type] || 0) + 1;
      });

      // Calculate trend data
      const trendData = {};
      filtered.forEach(report => {
        const reportDate = new Date(report.createdAt || report.timestamp * 1000);
        let periodKey;
        
        if (period === 'yearly') {
          periodKey = reportDate.getMonth() + 1; // Month number
        } else if (period === 'monthly') {
          periodKey = reportDate.getDate(); // Day of month

        }
        
        if (!trendData[periodKey]) {
          trendData[periodKey] = {
            label: period === 'yearly' ? `Month ${periodKey}` :
                   period === 'monthly' ? `Day ${periodKey}` :
                   `Day ${periodKey}`,
            total: 0,
            pending: 0,
            ongoing: 0,
            resolved: 0,
            cancelled: 0
          };
        }
        
        trendData[periodKey].total++;
        trendData[periodKey][report.status]++;
      });

      // Sort trend data
      const sortedTrend = Object.values(trendData).sort((a, b) => {
        const aNum = parseInt(a.label.replace(/\D/g, ''));
        const bNum = parseInt(b.label.replace(/\D/g, ''));
        return aNum - bNum;
      });

      // Create final stats object
      const finalStats = {
        total: filtered.length,
        pending: filtered.filter(r => r.status === 'pending').length,
        ongoing: filtered.filter(r => r.status === 'ongoing').length,
        resolved: filtered.filter(r => r.status === 'resolved').length,
        cancelled: filtered.filter(r => r.status === 'cancelled').length,
        types: Object.entries(typeCounts).map(([type, count]) => ({
          type,
          total: count
        })),
        trend: sortedTrend
      };

      // Log the final stats update
      console.log('Updating stats:', {
        activeTab,
        filteredCount: filtered.length,
        stats: finalStats
      });

      // Update state
      setFilteredReports(filtered);
      setStats(finalStats);
    } catch (error) {
      console.error('Error updating stats:', error);
    }
  }, [rawReports, activeTab, period, selectedYear, selectedMonth, selectedBarangay]);

  // Pie chart data (Cases by Type)
  const pieData = {
    labels: ['Pending', 'Ongoing', 'Resolved', 'Cancelled'],
    datasets: [
      {
        data: [
          stats.pending || 0,
          stats.ongoing || 0,
          stats.resolved || 0,
          stats.cancelled || 0
        ],
        backgroundColor: [
          '#ffc107',
          '#17a2b8',
          '#28a745',
          '#dc3545'
        ]
      }
    ]
  };

  const pieOptions = {
    plugins: {
      legend: { display: true, position: 'bottom' },
      datalabels: {
        color: '#222',
        font: { weight: 'bold', size: 16 },
        formatter: (value, ctx) => {
          const total = ctx.chart.data.datasets[0].data.reduce(
            (a, b) => a + b,
            0
          );
          if (!total) return '';
          const percent = ((value / total) * 100).toFixed(1);
          return percent + '%';
        },
      },
    },
  };

  // Bar chart data (Cases by Status over time)
  const statusList = ['total', 'pending', 'ongoing', 'resolved', 'cancelled'];
  const statusLabels = {
    total: 'Total Cases',
    pending: 'Pending',
    ongoing: 'Ongoing',
    resolved: 'Resolved',
    cancelled: 'Cancelled'
  };
  const statusColors = {
    total: '#007bff',
    pending: '#ffc107',
    ongoing: '#17a2b8',
    resolved: '#28a745',
    cancelled: '#dc3545'
  };

  const barData = {
    labels: stats.trend.map(t => t.label),
    datasets: statusList.map(status => ({
      label: statusLabels[status],
      data: stats.trend.map(t => Number(t[status]) || 0),
      backgroundColor: statusColors[status]
    }))
  };

  const barOptions = {
    plugins: {
      legend: { position: 'bottom' },
      datalabels: { display: false },
    },
    responsive: true,
    scales: {
      x: {
        title: {
          display: true,
          text: filters.interval ? (filters.interval.charAt(0).toUpperCase() + filters.interval.slice(1)) : 'Interval',
        },
      },
      y: { beginAtZero: true, title: { display: true, text: 'Cases' } },
    },
  };

  return (
    <div className="reports-stats">
      {/* Tabs for report type */}
      <div style={{ display: 'flex', gap: 8, margin: '24px 0 16px 0' }}>
        <button onClick={() => setActiveTab('all')} style={{ padding: '10px 24px', borderRadius: 8, border: activeTab === 'all' ? '2px solid #347928' : '1px solid #ddd', background: activeTab === 'all' ? '#347928' : 'white', color: activeTab === 'all' ? 'white' : '#347928', fontWeight: 600, fontSize: 16 }}>All</button>
        <button onClick={() => setActiveTab('quarantine')} style={{ padding: '10px 24px', borderRadius: 8, border: activeTab === 'quarantine' ? '2px solid #347928' : '1px solid #ddd', background: activeTab === 'quarantine' ? '#347928' : 'white', color: activeTab === 'quarantine' ? 'white' : '#347928', fontWeight: 600, fontSize: 16 }}>Quarantine Report</button>
        <button onClick={() => setActiveTab('system')} style={{ padding: '10px 24px', borderRadius: 8, border: activeTab === 'system' ? '2px solid #347928' : '1px solid #ddd', background: activeTab === 'system' ? '#347928' : 'white', color: activeTab === 'system' ? 'white' : '#347928', fontWeight: 600, fontSize: 16 }}>System Report</button>
      </div>

      {/* Barangay Filter */}
      <div style={{ marginBottom: '16px' }}>
        <select 
          value={selectedBarangay} 
          onChange={e => setSelectedBarangay(e.target.value)}
          style={{ 
            padding: '8px 16px', 
            borderRadius: 8, 
            fontSize: 16,
            width: '100%',
            border: '1px solid #ddd'
          }}
        >
          <option value="all">All Barangays</option>
          {barangays.length > 0 ? (
            barangays.map((barangay, index) => {
              // Handle both string and object formats
              const barangayName = typeof barangay === 'string' ? barangay : (barangay.name || barangay.barangay_name);
              const barangayId = typeof barangay === 'string' ? index : (barangay.id || index);
              return (
                <option key={barangayId} value={barangayName}>
                  {barangayName}
                </option>
              );
            })
          ) : (
            // Fallback: get unique barangays from reports
            Array.from(new Set(rawReports.map(r => r.barangay).filter(Boolean)))
              .sort()
              .map(barangay => (
                <option key={barangay} value={barangay}>
                  {barangay}
                </option>
              ))
          )}
        </select>
      </div>

      {/* Period Filters */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 20, alignItems: 'center' }}>
        {/* Period dropdown */}
        <select value={period} onChange={e => setPeriod(e.target.value)} style={{ padding: '8px 16px', borderRadius: 8, fontSize: 16 }}>
          <option value="yearly">Yearly</option>
          <option value="monthly">Monthly</option>
        </select>
        {/* Year dropdown */}
        <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} style={{ padding: '8px 16px', borderRadius: 8, fontSize: 16 }}>
          {[2023, 2024, 2025].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        {/* Month dropdown (show if monthly) */}
        {period === 'monthly' && (
          <select value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))} style={{ padding: '8px 16px', borderRadius: 8, fontSize: 16 }}>
            {Array.from({ length: 12 }).map((_, i) => <option key={i} value={i}>{new Date(0, i).toLocaleString('en-US', { month: 'long' })}</option>)}
          </select>
        )}
        {/* Filter button removed */}
      </div>
      <div className="stats-overview">
        <div className="stats-grid">
          <div className="stat-box">
            <span className="stat-title">Total Cases</span>
            <span className="stat-value" style={{ color: '#007bff' }}>
              {loading ? '...' : stats.total}
            </span>
          </div>
          <div className="stat-box">
            <span className="stat-title">Pending</span>
            <span className="stat-value" style={{ color: '#ffc107' }}>
              {loading ? '...' : stats.pending}
            </span>
          </div>
          <div className="stat-box">
            <span className="stat-title">Ongoing</span>
            <span className="stat-value" style={{ color: '#17a2b8' }}>
              {loading ? '...' : stats.ongoing}
            </span>
          </div>
          <div className="stat-box">
            <span className="stat-title">Resolved</span>
            <span className="stat-value" style={{ color: '#28a745' }}>
              {loading ? '...' : stats.resolved}
            </span>
          </div>
          <div className="stat-box">
            <span className="stat-title">Cancelled</span>
            <span className="stat-value" style={{ color: '#dc3545' }}>
              {loading ? '...' : stats.cancelled}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 32 }}>
          <div
            className="responsive-chart type-chart"
            style={{ flex: 1, minWidth: 280 }}
          >
            <h3 style={{ marginBottom: 8 }}>Cases by Type</h3>
            <Pie
              data={pieData}
              options={pieOptions}
              plugins={[ChartDataLabels]}
            />
          </div>
          <div
            className="responsive-chart status-chart"
            style={{ flex: 2, minWidth: 320 }}
          >
            <h3 style={{ marginBottom: 8 }}>Cases by Status</h3>
            <Bar data={barData} options={barOptions} />
          </div>
        </div>
        {/* Cases by Status Table */}
        <div className="report-table-container" style={{ marginTop: 32, overflowX: 'auto' }}>
          <h3 style={{ color: '#347928', marginBottom: 8 }}>Cases by Status</h3>
          {loading ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>Loading report data...</div>
          ) : stats.total > 0 ? (
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 32 }}>
              <thead>
                <tr style={{ background: '#347928', color: 'white' }}>
                  <th style={{ padding: '10px', border: '1px solid #eee' }}>Status</th>
                  <th style={{ padding: '10px', border: '1px solid #eee' }}>Count</th>
                  <th style={{ padding: '10px', border: '1px solid #eee' }}>Percentage</th>
                </tr>
              </thead>
              <tbody>
                {['Pending', 'Ongoing', 'Resolved', 'Cancelled'].map((status, idx) => {
                  const count = stats[status.toLowerCase()] || 0;
                  const total = stats.total || 0;
                  const percent = total ? ((count / total) * 100).toFixed(1) : '0.0';
                  const color = ['#ffc107', '#17a2b8', '#28a745', '#dc3545'][idx];
                  return (
                    <tr key={status}>
                      <td style={{ padding: '10px', border: '1px solid #eee', color }}>{status}</td>
                      <td style={{ padding: '10px', border: '1px solid #eee' }}>{count}</td>
                      <td style={{ padding: '10px', border: '1px solid #eee' }}>{percent}%</td>
                    </tr>
                  );
                })}
                <tr style={{ background: '#e8f5e9', fontWeight: 'bold' }}>
                  <td style={{ padding: '10px', border: '1px solid #eee' }}>Total</td>
                  <td style={{ padding: '10px', border: '1px solid #eee', color: '#347928' }}>{stats.total || 0}</td>
                  <td style={{ padding: '10px', border: '1px solid #eee', color: '#347928' }}>100%</td>
                </tr>
              </tbody>
            </table>
          ) : (
            <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>No report data available for selected filters.</div>
          )}
          {/* Cases by Type Table */}
          <h3 style={{ color: '#347928', marginBottom: 8 }}>Cases by Type</h3>
          {loading ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>Loading report data...</div>
          ) : stats.types && stats.types.length > 0 ? (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#347928', color: 'white' }}>
                  <th style={{ padding: '10px', border: '1px solid #eee' }}>Report Type</th>
                  <th style={{ padding: '10px', border: '1px solid #eee' }}>Count</th>
                  <th style={{ padding: '10px', border: '1px solid #eee' }}>Percentage</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const total = stats.total || 0;
                  return stats.types.map((row, idx) => {
                    const percent = total ? ((row.total / total) * 100).toFixed(1) : '0.0';
                    return (
                      <tr key={row.type}>
                        <td style={{ padding: '10px', border: '1px solid #eee' }}>{row.type}</td>
                        <td style={{ padding: '10px', border: '1px solid #eee' }}>{row.total}</td>
                        <td style={{ padding: '10px', border: '1px solid #eee' }}>{percent}%</td>
                      </tr>
                    );
                  });
                })()}
                <tr style={{ background: '#e8f5e9', fontWeight: 'bold' }}>
                  <td style={{ padding: '10px', border: '1px solid #eee' }}>Total</td>
                  <td style={{ padding: '10px', border: '1px solid #eee', color: '#347928' }}>{stats.total || 0}</td>
                  <td style={{ padding: '10px', border: '1px solid #eee', color: '#347928' }}>100%</td>
                </tr>
              </tbody>
            </table>
          ) : (
            <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>No report data available for selected filters.</div>
          )}
        </div>
      </div>
      {/* StatisticsFilterModal removed */}
    </div>
  );
};

export default ReportsStats;
