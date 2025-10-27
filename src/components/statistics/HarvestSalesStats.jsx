import React, { useState, useEffect, useCallback } from 'react';
import { Line } from 'react-chartjs-2';
import { getHarvestSalesStats } from '../../utils/harvestSalesApi';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const HarvestSalesStats = ({ 
  period: parentPeriod,
  selectedYear: parentSelectedYear,
  selectedMonth: parentSelectedMonth,
  activeFruitTab: parentActiveFruitTab
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [salesData, setSalesData] = useState([]);
  
  // Local state for filters
  const [period, setPeriod] = useState(parentPeriod || 'yearly');
  const [selectedYear, setSelectedYear] = useState(parentSelectedYear || new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(parentSelectedMonth || new Date().getMonth());
  const [activeFruitTab, setActiveFruitTab] = useState(parentActiveFruitTab || 'all');
  const [selectedBarangay, setSelectedBarangay] = useState('all');

  // Reset appropriate fields when period changes
  useEffect(() => {
    if (period === 'yearly') {
      setSelectedMonth(0);
    }
  }, [period]);
  const [selectedMetric, setSelectedMetric] = useState('sold');  // 'sold', 'unpurchased', 'percentage'

  // Helper functions for metric handling
  const getMetricLabel = useCallback(() => {
    switch (selectedMetric) {
      case 'sold':
        return 'Sold (kg)';
      case 'unpurchased':
        return 'Unpurchased (kg)';
      case 'percentage':
        return '% Sold';
      default:
        return '';
    }
  }, [selectedMetric]);

  const getMetricColor = useCallback(() => {
    switch (selectedMetric) {
      case 'sold':
        return { bg: 'rgba(46, 125, 50, 0.8)', border: '#2E7D32' };
      case 'unpurchased':
        return { bg: 'rgba(237, 108, 2, 0.8)', border: '#ED6C02' };
      case 'percentage':
        return { bg: 'rgba(33, 150, 243, 0.8)', border: '#1976D2' };
      default:
        return { bg: 'rgba(52, 121, 40, 0.8)', border: '#347928' };
    }
  }, [selectedMetric]);

  // Fetch data from the API
  const fetchSalesStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Prepare parameters
      const params = {
        year: selectedYear,
        fruit: activeFruitTab !== 'all' ? (activeFruitTab === 'banana' ? '1' : '3') : undefined,
        barangay: selectedBarangay !== 'all' ? selectedBarangay : undefined
      };

      // Add period parameters
      if (period === 'monthly') {
        params.month = selectedMonth + 1;
      }

      console.log('Fetching sales stats with params:', params);

      // Use the API utility
      const result = await getHarvestSalesStats(params);
      console.log('Raw API response:', result);
      
      console.log('Full API Response:', result);
      
      if (result && result.stats) {
        console.log('Processing stats:', result.stats);
        console.log('Setting regular stats:', result.stats);
        setSalesData(result.stats);
        setError(null); // Clear any previous errors
      } else {
        console.log('No valid stats found in response:', result);
        if (result && result.meta && result.meta.message) {
          console.log('No data message:', result.meta.message);
          setError(result.meta.message);
        } else {
          console.error('Invalid data format received:', result);
          setError('No data available for the selected period');
        }
        setSalesData([{
          barangay: "No Data",
          total_harvest: 0,
          sold_weight: 0,
          remaining_weight: 0,
          sold_percentage: 0
        }]);
      }
    } catch (err) {
      console.error('Error fetching harvest sales:', err);
      setError('Failed to fetch harvest sales data');
    } finally {
      setLoading(false);
    }
  }, [period, selectedYear, selectedMonth, activeFruitTab, selectedBarangay]);

  useEffect(() => {
    fetchSalesStats();
  }, [period, selectedYear, selectedMonth, activeFruitTab, selectedBarangay, fetchSalesStats]);

  const formatChartData = useCallback(() => {
    // Return empty data structure if no data or only "No Data" entry
    if (!salesData || 
        (Array.isArray(salesData) && salesData.length === 0) ||
        (salesData.length === 1 && salesData[0].barangay === "No Data")) {
      const colors = getMetricColor();
      return {
        labels: ['No Data Available'],
        datasets: [{
          label: getMetricLabel(),
          data: [0],
          backgroundColor: colors.bg,
          borderColor: colors.border,
          borderWidth: 2,
          tension: 0.4,
          fill: true,
          pointRadius: 4,
          pointBackgroundColor: colors.border
        }]
      };
    }

    // No weekly period handling needed

    // For yearly/monthly view, show barangay data with selected metric
    const getMetricData = (item) => {
      switch (selectedMetric) {
        case 'sold':
          return item.sold_weight;
        case 'unpurchased':
          return item.remaining_weight;
        case 'percentage':
          return item.sold_percentage;
        default:
          return 0;
      }
    };

    // Sort data by selected metric for consistent ranking
    const sortedData = [...salesData].sort((a, b) => {
      const aValue = getMetricData(a);
      const bValue = getMetricData(b);
      return bValue - aValue; // Descending order
    });

    const colors = getMetricColor();
    
    return {
      labels: sortedData?.map(item => item.barangay) || [],
      datasets: [
        {
          label: getMetricLabel(),
          data: sortedData?.map(getMetricData) || [],
          backgroundColor: colors.bg,
          borderColor: colors.border,
          borderWidth: 2,
          tension: 0.4,
          fill: true,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: colors.border,
          pointBorderColor: '#fff',
          pointBorderWidth: 2
        }
      ]
    };
  }, [period, salesData, selectedMetric]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: {
        grid: { display: false },
        title: {
          display: true,
          text: 'Barangay'
        }
      },
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: selectedMetric === 'percentage' ? '% Sold' : 'Total (kg)'
        },
        grid: { color: 'rgba(0,0,0,0.1)' },
        suggestedMax: 100 // Set a default max scale
      }
    },
    plugins: {
      tooltip: {
        mode: 'index',
        intersect: false
      },
    barPercentage: 0.8,
    categoryPercentage: 0.9,
      legend: { position: 'top' },
      title: {
        display: true,
        text: `${getMetricLabel()} by Barangay`
      }
    }
  };

  if (loading) return <div>Loading harvest sales statistics...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (period === 'choose') return (
    <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
      Please select a time period (Yearly or Monthly) to view the statistics
    </div>
  );

  return (
    <div className="harvest-sales-container">
      {/* Fruit Filter */}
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

      {/* Metric and Barangay Filters - Side by Side */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
        <select
          value={selectedMetric}
          onChange={(e) => setSelectedMetric(e.target.value)}
          style={{
            padding: '8px 12px',
            borderRadius: '6px',
            border: '1px solid #ddd',
            backgroundColor: 'white',
            flex: 1
          }}
        >
          <option value="sold">Sold (kg)</option>
          <option value="unpurchased">Unpurchased (kg)</option>
          <option value="percentage">% Sold</option>
        </select>

        <select
          value={selectedBarangay}
          onChange={(e) => setSelectedBarangay(e.target.value)}
          style={{
            padding: '8px 12px',
            borderRadius: '6px',
            border: '1px solid #ddd',
            backgroundColor: 'white',
            flex: 1
          }}
        >
          <option value="all">All Barangays</option>
          {salesData
            .map(item => item.barangay)
            .filter((barangay, index, self) => barangay !== 'No Data' && self.indexOf(barangay) === index)
            .sort()
            .map(barangay => (
              <option key={barangay} value={barangay}>{barangay}</option>
            ))
          }
        </select>
      </div>

      {/* Period Controls */}
      <div style={{ 
        marginBottom: '1rem',
        display: 'flex',
        gap: '1rem',
        alignItems: 'center'
      }}>
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(parseInt(e.target.value))}
          style={{
            padding: '8px 12px',
            borderRadius: '6px',
            border: '1px solid #ddd',
            backgroundColor: 'white',
            minWidth: '120px'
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
              width: '100%'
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
          onChange={(e) => setPeriod(e.target.value)}
          style={{
            padding: '8px 12px',
            borderRadius: '6px',
            border: '1px solid #ddd',
            backgroundColor: 'white',
            minWidth: '120px'
          }}
        >
          <option value="yearly">Yearly</option>
          <option value="monthly">Monthly</option>
        </select>
      </div>

      {/* Chart */}
      <div className="harvest-sales-chart" style={{ height: '400px', marginTop: '1rem' }}>
        <Line data={formatChartData()} options={{
          ...chartOptions,
          scales: {
            ...chartOptions.scales,
            y: {
              ...chartOptions.scales.y,
              min: 0,
              max: (!salesData || salesData.length === 0) ? 100 : undefined
            }
          }
        }} />
      </div>
      
      {/* Table */}
      <div className="harvest-sales-table" style={{ marginTop: '2rem' }}>
        {(!salesData || salesData.length === 0) ? (
          <div style={{
            padding: '20px',
            textAlign: 'center',
            backgroundColor: '#fff',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            color: '#666'
          }}>
            No Data Available
          </div>
        ) : (
          <div className="harvest-rankings-table" style={{ marginTop: '2rem' }}>
            <table style={{ width: '100%', backgroundColor: '#fff', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              <thead>
                <tr style={{ backgroundColor: '#347928', color: 'white' }}>
                  <th style={{ padding: '12px 16px' }}>#</th>
                  <th style={{ padding: '12px 16px' }}>Barangay</th>
                  <th style={{ padding: '12px 16px' }}>Fruit Type</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Total (kg)</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Sold (kg)</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Unpurchased (kg)</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>% Sold</th>
                </tr>
              </thead>
              <tbody>
                {salesData.sort((a, b) => {
                  // Sort by the selected metric
                  let aValue, bValue;
                  if (selectedMetric === 'sold') {
                    aValue = a.sold_weight;
                    bValue = b.sold_weight;
                  } else if (selectedMetric === 'unpurchased') {
                    aValue = a.remaining_weight;
                    bValue = b.remaining_weight;
                  } else if (selectedMetric === 'percentage') {
                    aValue = a.sold_percentage;
                    bValue = b.sold_percentage;
                  } else {
                    aValue = a.total_harvest;
                    bValue = b.total_harvest;
                  }
                  return bValue - aValue; // Descending order
                }).map((item, index) => (
                    <tr key={`${item.barangay}-${item.fruit_types || item.fruit_type || index}`} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '12px 16px' }}>#{index + 1}</td>
                      <td style={{ padding: '12px 16px' }}>{item.barangay}</td>
                      <td style={{ padding: '12px 16px' }}>{item.fruit_types || item.fruit_type || 'All'}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: '600' }}>{item.total_harvest.toFixed(2)}</td>
                      <td className="sold-value" style={{ padding: '12px 16px', textAlign: 'right' }}>{item.sold_weight.toFixed(2)}</td>
                      <td className="unpurchased-value" style={{ padding: '12px 16px', textAlign: 'right' }}>{item.remaining_weight.toFixed(2)}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <span className="percent-badge">{item.sold_percentage.toFixed(1)}%</span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default HarvestSalesStats;