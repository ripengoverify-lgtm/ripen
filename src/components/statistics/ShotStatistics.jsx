import React, { useState, useEffect, useCallback } from 'react';
import { Bar } from 'react-chartjs-2';
import StatsContainer from '../shared/StatsContainer';
import PeriodFilterControls from './PeriodFilterControls';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import { fetchShotStatistics } from '../../utils/shotStatisticsApi';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const ShotStatistics = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statistics, setStatistics] = useState(null);
  const [activeFruitTab, setActiveFruitTab] = useState('all');
  const [selectedBarangay, setSelectedBarangay] = useState('all');
  const [barangays, setBarangays] = useState([]);
  
  // Period state variables
  const [period, setPeriod] = useState('yearly');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());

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

  const fetchShotStatisticsData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch shot statistics (backend handles barangay filtering)
      const data = await fetchShotStatistics({
        period,
        selectedYear,
        selectedMonth,
        fruitFilter: 'all',
        barangay: selectedBarangay
      });
      
      setStatistics(data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }, [period, selectedYear, selectedMonth, selectedBarangay]);

  useEffect(() => {
    fetchShotStatisticsData();
  }, [fetchShotStatisticsData]);

  // Process chart data based on fruit filter and period
  const getChartData = () => {
    if (!statistics) {
      return {
        labels: ['Pre-Harvest', 'Harvest', 'Post-Harvest', 'Ready to Eat'],
        datasets: [{
          label: 'Number of Shots',
          data: [0, 0, 0, 0],
          backgroundColor: ['#2196F3', '#4CAF50', '#FFA726', '#EF5350'],
          borderColor: ['#1976D2', '#388E3C', '#F57C00', '#D32F2F'],
          borderWidth: 1
        }]
      };
    }

    // Helper to normalize ripeness labels from backend (hyphens/spaces/case)
    const normalizeRipeness = (label) => {
      if (!label) return '';
      const compact = String(label).toLowerCase().replace(/[^a-z]/g, '');
      if (compact === 'preharvest') return 'pre-harvest';
      if (compact === 'harvest') return 'harvest';
      if (compact === 'postharvest') return 'post-harvest';
      if (compact === 'readytoeat' || compact === 'ripe') return 'ready to eat';
      return String(label).toLowerCase();
    };

    // Handle filtered data based on fruit type
    let preHarvestCount = 0;
    let harvestCount = 0;
    let postHarvestCount = 0;
    let readyToEatCount = 0;

    if (activeFruitTab === 'all') {
      // Backend already filtered by barangay
      const stats = statistics.varietyRipenessStats || [];
      
      preHarvestCount = stats.filter(item => normalizeRipeness(item.ripeness_label) === 'pre-harvest')
        .reduce((sum, item) => sum + parseInt(item.scan_count), 0);
      harvestCount = stats.filter(item => normalizeRipeness(item.ripeness_label) === 'harvest')
        .reduce((sum, item) => sum + parseInt(item.scan_count), 0);
      postHarvestCount = stats.filter(item => normalizeRipeness(item.ripeness_label) === 'post-harvest')
        .reduce((sum, item) => sum + parseInt(item.scan_count), 0);
      readyToEatCount = stats.filter(item => normalizeRipeness(item.ripeness_label) === 'ready to eat')
        .reduce((sum, item) => sum + parseInt(item.scan_count), 0);
    } else if (activeFruitTab === 'banana' || activeFruitTab === 'papaya') {
      // Strictly compute from filtered varietyRipenessStats for Banana/Papaya
      const stats = statistics.varietyRipenessStats || [];
      const needle = activeFruitTab; // 'banana' | 'papaya'
      let filtered = stats.filter(item => (item.fruit || '').toLowerCase().includes(needle));
      
      preHarvestCount = filtered.filter(item => normalizeRipeness(item.ripeness_label) === 'pre-harvest')
        .reduce((sum, item) => sum + parseInt(item.scan_count), 0);
      harvestCount = filtered.filter(item => normalizeRipeness(item.ripeness_label) === 'harvest')
        .reduce((sum, item) => sum + parseInt(item.scan_count), 0);
      postHarvestCount = filtered.filter(item => normalizeRipeness(item.ripeness_label) === 'post-harvest')
        .reduce((sum, item) => sum + parseInt(item.scan_count), 0);
      readyToEatCount = filtered.filter(item => normalizeRipeness(item.ripeness_label) === 'ready to eat')
        .reduce((sum, item) => sum + parseInt(item.scan_count), 0);
    } else {
      // Other fruit tabs: try per-fruit keys, else zeros
      const fruitKey = activeFruitTab.toLowerCase();
      preHarvestCount = statistics[`${fruitKey}_pre_harvest_count`] ?? 0;
      harvestCount = statistics[`${fruitKey}_harvest_count`] ?? 0;
      postHarvestCount = statistics[`${fruitKey}_post_harvest_count`] ?? 0;
      readyToEatCount = statistics[`${fruitKey}_ready_to_eat_count`] ?? 0;
    }

    return {
      labels: ['Pre-Harvest', 'Harvest', 'Post-Harvest', 'Ready to Eat'],
      datasets: [{
        label: 'Number of Shots',
        data: [preHarvestCount, harvestCount, postHarvestCount, readyToEatCount],
        backgroundColor: ['#2196F3', '#4CAF50', '#FFA726', '#EF5350'],
        borderColor: ['#1976D2', '#388E3C', '#F57C00', '#D32F2F'],
        borderWidth: 1
      }]
    };
  };

  const chartData = getChartData();

  // Generate dynamic chart title based on active fruit filter
  const getChartTitle = () => {
    const fruitText = activeFruitTab === 'all' ? 'All Fruits' : 
                     activeFruitTab.charAt(0).toUpperCase() + activeFruitTab.slice(1);
    return `${fruitText} Shot Statistics by Category`;
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      title: {
        display: true,
        text: getChartTitle(),
        font: {
          size: 16,
          weight: '600'
        },
        color: '#347928',
        padding: {
          top: 10,
          bottom: 20
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Number of Shots',
          color: '#666'
        }
      },
      x: {
        title: {
          display: true,
          text: 'Category',
          color: '#666'
        }
      }
    }
  };

  return (
    <StatsContainer title="Shot Statistics">
      {/* Filters Section */}
      <div style={{ marginBottom: '1rem' }}>
        {/* Fruit Type Filter */}
        <div style={{ marginBottom: '1rem' }}>
          {['all', 'banana', 'papaya'].map(fruit => (
            <button
              key={fruit}
              onClick={() => setActiveFruitTab(fruit)}
              style={{
                padding: '8px 16px',
                marginRight: '8px',
                border: activeFruitTab === fruit ? '2px solid #347928' : '1px solid #ddd',
                backgroundColor: activeFruitTab === fruit ? '#347928' : 'white',
                color: activeFruitTab === fruit ? 'white' : '#347928',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600',
                textTransform: 'capitalize'
              }}
            >
              {fruit === 'all' ? 'All' : fruit}
            </button>
          ))}
        </div>

        {/* Barangay Filter */}
        <div style={{ marginBottom: '1rem' }}>
          <select
            value={selectedBarangay}
            onChange={(e) => setSelectedBarangay(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #ddd',
              fontSize: '14px',
              backgroundColor: 'white',
              width: '100%'
            }}
          >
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

        {/* Period Filter */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #ddd',
              fontSize: '14px',
              backgroundColor: 'white',
              minWidth: '100px'
            }}
          >
            {Array.from({ length: 5 }, (_, i) => {
              const year = new Date().getFullYear() - i;
              return (
                <option key={year} value={year}>{year}</option>
              );
            })}
          </select>

          {period === 'monthly' && (
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
              style={{
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px solid #ddd',
                fontSize: '14px',
                backgroundColor: 'white',
                minWidth: '120px'
              }}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i}>
                  {new Date(2025, i).toLocaleString('default', { month: 'long' })}
                </option>
              ))}
            </select>
          )}

          <select
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              // Reset month if switching to yearly
              if (e.target.value === 'yearly') {
                setSelectedMonth(0);
              }
            }}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #ddd',
              fontSize: '14px',
              backgroundColor: 'white',
              minWidth: '120px'
            }}
          >
            <option value="yearly">Yearly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
      </div>

      {error ? (
        <div style={{ textAlign: 'center', padding: '20px', color: '#d32f2f' }}>
          Error loading statistics: {error}
        </div>
      ) : (
        <>
          {/* Chart container */}
          <div style={{ height: '300px', marginBottom: '40px' }}>
            <Bar data={chartData} options={chartOptions} />
          </div>

          {/* Table */}
          <div>
            <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white' }}>
              <thead>
                <tr>
                  <th style={{
                    padding: '12px',
                    borderBottom: '2px solid #e0e0e0',
                    textAlign: 'left'
                  }}>Category</th>
                  <th style={{
                    padding: '12px',
                    borderBottom: '2px solid #e0e0e0',
                    textAlign: 'right'
                  }}>Number of Shots</th>
                  <th style={{
                    padding: '12px',
                    borderBottom: '2px solid #e0e0e0',
                    textAlign: 'right'
                  }}>Percentage</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  if (!statistics) return null;
                  
                  // Get filtered data for table using same logic as chart
                  let preHarvestCount = 0;
                  let harvestCount = 0;
                  let postHarvestCount = 0;
                  let readyToEatCount = 0;

                  // Helper to normalize ripeness labels similar to chart
                  const normalizeRipeness = (label) => {
                    if (!label) return '';
                    const compact = String(label).toLowerCase().replace(/[^a-z]/g, '');
                    if (compact === 'preharvest') return 'pre-harvest';
                    if (compact === 'harvest') return 'harvest';
                    if (compact === 'postharvest') return 'post-harvest';
                    if (compact === 'readytoeat' || compact === 'ripe') return 'ready to eat';
                    return String(label).toLowerCase();
                  };

                  if (activeFruitTab === 'all') {
                    // Backend already filtered by barangay
                    const stats = statistics.varietyRipenessStats || [];
                    
                    preHarvestCount = stats.filter(item => normalizeRipeness(item.ripeness_label) === 'pre-harvest')
                      .reduce((sum, item) => sum + parseInt(item.scan_count), 0);
                    harvestCount = stats.filter(item => normalizeRipeness(item.ripeness_label) === 'harvest')
                      .reduce((sum, item) => sum + parseInt(item.scan_count), 0);
                    postHarvestCount = stats.filter(item => normalizeRipeness(item.ripeness_label) === 'post-harvest')
                      .reduce((sum, item) => sum + parseInt(item.scan_count), 0);
                    readyToEatCount = stats.filter(item => normalizeRipeness(item.ripeness_label) === 'ready to eat')
                      .reduce((sum, item) => sum + parseInt(item.scan_count), 0);
                  } else if (activeFruitTab === 'banana' || activeFruitTab === 'papaya') {
                    const stats = statistics.varietyRipenessStats || [];
                    // Backend already filtered by barangay
                    let filtered = stats.filter(item => (item.fruit || '').toLowerCase().includes(activeFruitTab));
                    
                    preHarvestCount = filtered.filter(item => normalizeRipeness(item.ripeness_label) === 'pre-harvest')
                      .reduce((sum, item) => sum + parseInt(item.scan_count), 0);
                    harvestCount = filtered.filter(item => normalizeRipeness(item.ripeness_label) === 'harvest')
                      .reduce((sum, item) => sum + parseInt(item.scan_count), 0);
                    postHarvestCount = filtered.filter(item => normalizeRipeness(item.ripeness_label) === 'post-harvest')
                      .reduce((sum, item) => sum + parseInt(item.scan_count), 0);
                    readyToEatCount = filtered.filter(item => normalizeRipeness(item.ripeness_label) === 'ready to eat')
                      .reduce((sum, item) => sum + parseInt(item.scan_count), 0);
                  } else {
                    const fruitKey = activeFruitTab.toLowerCase();
                    preHarvestCount = statistics[`${fruitKey}_pre_harvest_count`] ?? 0;
                    harvestCount = statistics[`${fruitKey}_harvest_count`] ?? 0;
                    postHarvestCount = statistics[`${fruitKey}_post_harvest_count`] ?? 0;
                    readyToEatCount = statistics[`${fruitKey}_ready_to_eat_count`] ?? 0;
                  }

                  const tableData = [
                    {
                      category: 'Pre-Harvest',
                      count: preHarvestCount,
                      color: '#2196F3'
                    },
                    {
                      category: 'Harvest',
                      count: harvestCount,
                      color: '#4CAF50'
                    },
                    {
                      category: 'Post-Harvest',
                      count: postHarvestCount,
                      color: '#FFA726'
                    },
                    {
                      category: 'Ready to Eat',
                      count: readyToEatCount,
                      color: '#EF5350'
                    }
                  ];

                  const total = preHarvestCount + harvestCount + postHarvestCount + readyToEatCount;

                  return tableData.map(item => {
                    const percentage = total > 0 ? ((item.count / total) * 100).toFixed(1) : '0.0';
                  
                    return (
                      <tr key={item.category}>
                        <td style={{
                          padding: '12px',
                          borderBottom: '1px solid #e0e0e0'
                        }}>
                          <div style={{ 
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                          }}>
                            <div style={{
                              width: '12px',
                              height: '12px',
                              borderRadius: '3px',
                              backgroundColor: item.color
                            }} />
                            {item.category}
                          </div>
                        </td>
                        <td style={{
                          padding: '12px',
                          borderBottom: '1px solid #e0e0e0',
                          textAlign: 'right'
                        }}>{item.count}</td>
                        <td style={{
                          padding: '12px',
                          borderBottom: '1px solid #e0e0e0',
                          textAlign: 'right'
                        }}>{percentage}%</td>
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>

          {/* New Table: Most Scanned Varieties and Ripeness Types */}
          <div style={{ marginTop: '40px' }}>
            <h3 style={{ color: '#347928', marginBottom: '16px' }}>Most Scanned Varieties & Harvest Types</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white' }}>
              <thead>
                <tr>
                  <th style={{ padding: '12px', borderBottom: '2px solid #e0e0e0', textAlign: 'left' }}>Fruit</th>
                  <th style={{ padding: '12px', borderBottom: '2px solid #e0e0e0', textAlign: 'left' }}>Variety</th>
                  <th style={{ padding: '12px', borderBottom: '2px solid #e0e0e0', textAlign: 'left' }}>Harvest</th>
                  <th style={{ padding: '12px', borderBottom: '2px solid #e0e0e0', textAlign: 'right' }}>Scan Count</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="4" style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                      Loading...
                    </td>
                  </tr>
                ) : !statistics?.varietyRipenessStats?.length ? (
                  <tr>
                    <td colSpan="4" style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                      No scan data available for selected filters.
                    </td>
                  </tr>
                ) : (() => {
                    // Backend already filtered by barangay
                    let filtered = statistics.varietyRipenessStats;
                    
                    // Apply fruit filter only
                    if (activeFruitTab === 'banana' || activeFruitTab === 'papaya') {
                      filtered = filtered.filter(item => item.fruit && item.fruit.toLowerCase().includes(activeFruitTab));
                    } else if (activeFruitTab !== 'all') {
                      filtered = filtered.filter(item => item.fruit && item.fruit.toLowerCase() === activeFruitTab);
                    }

                    if (!filtered.length) {
                      return (
                        <tr>
                          <td colSpan="4" style={{ 
                            padding: '20px', 
                            textAlign: 'center', 
                            color: '#666',
                            borderBottom: '1px solid #e0e0e0'
                          }}>
                            No scan data available for selected filters.
                          </td>
                        </tr>
                      );
                    }

                    return filtered.map((item, idx) => (
                      <tr key={idx}>
                        <td style={{ padding: '12px', borderBottom: '1px solid #e0e0e0' }}>{item.fruit}</td>
                        <td style={{ padding: '12px', borderBottom: '1px solid #e0e0e0' }}>
                          {(item.fruit === 'Banana' || item.fruit === 'Papaya') && item.type_label ? item.type_label : item.variety}
                        </td>
                        <td style={{ padding: '12px', borderBottom: '1px solid #e0e0e0' }}>{item.ripeness_label}</td>
                        <td style={{ padding: '12px', borderBottom: '1px solid #e0e0e0', textAlign: 'right' }}>
                          {item.scan_count}
                        </td>
                      </tr>
                    ));
                })()}
              </tbody>
            </table>
          </div>
        </>
      )}
    </StatsContainer>
  );
};

export default ShotStatistics;