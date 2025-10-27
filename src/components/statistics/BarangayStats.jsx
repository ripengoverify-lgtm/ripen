import React from 'react';
import { Line } from 'react-chartjs-2';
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
import HarvestTrendCharts from './HarvestTrendCharts';
import HarvestSalesStats from './HarvestSalesStats';
import './css/BarangayStats.css';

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

// Helper to get barangay name from trend data
function getBarangayName(item) {
  return item.barangay || item.barangay_name || item.barangayName || item.barangay_id || item.location || 'Unknown';
}

const BarangayStats = () => {
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);
  const [barangays, setBarangays] = React.useState([]);
  
  // Shared state variables for filters
  const [period, setPeriod] = React.useState('yearly');
  const [selectedYear, setSelectedYear] = React.useState(2025);
  const [selectedMonth, setSelectedMonth] = React.useState(new Date().getMonth());
  const [activeFruitTab, setActiveFruitTab] = React.useState('all');
  const [selectedBarangay, setSelectedBarangay] = React.useState('all');

  // Add HarvestTrendCharts component
  const harvestTrendsSection = (
    <div style={{ marginBottom: '2rem' }}>
      <HarvestTrendCharts
        period={period}
        setPeriod={setPeriod}
        selectedYear={selectedYear}
        setSelectedYear={setSelectedYear}
        selectedMonth={selectedMonth}
        setSelectedMonth={setSelectedMonth}
        activeFruitTab={activeFruitTab}
        setActiveFruitTab={setActiveFruitTab}
        selectedBarangay={selectedBarangay}
        setSelectedBarangay={setSelectedBarangay}
      />
    </div>
  );

  // Extract a reliable Date from various possible fields
  const getRecordDate = React.useCallback((item) => {
    const possible = [
      item.harvest_date,
      item.date_harvest,
      item.date_given,
      item.date_created,
      item.created_at,
      item.date,
      item.timestamp ? (Number(item.timestamp) * (String(item.timestamp).length === 10 ? 1000 : 1)) : null
    ].filter(Boolean);
    for (const value of possible) {
      const d = new Date(value);
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  }, []);

  const fetchBarangayStats = React.useCallback(async () => {
    try {
      // Only show loading on initial load, not on filter changes
      if (barangays.length === 0) {
        setLoading(true);
      }
      setError(null);

      // Use enhanced endpoint with year/month filter support
      let url = `https://harvesttogo.is-great.org/back/get/get_userharvest_enhanced.php?year=${selectedYear}`;
      if (period === 'monthly') {
        url += `&month=${selectedMonth+1}`; // PHP expects 1-based month
      }
      // Optionally add fruit filter if needed in the future
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        }
      });
      if (!response.ok) {
        throw new Error(`Server error (${response.status}). Please check if the backend server is running.`);
      }
      const data = await response.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        let filteredData = data.data;

      // Process and aggregate data by barangay
      const barangayStats = {};
      filteredData.forEach((harvest) => {
        const { barangay, total_weight, fruit_name, user_id } = harvest;
        if (!barangay) return;
        if (!barangayStats[barangay]) {
          barangayStats[barangay] = {
            barangay,
            totalHarvest: 0,
            bananaHarvest: 0,
            papayaHarvest: 0,
            fruitCounts: {},
            farmers: new Set()
          };
        }
        if (total_weight && parseFloat(total_weight) > 0) {
          const weight = parseFloat(total_weight);
          barangayStats[barangay].totalHarvest += weight;
          if (fruit_name === 'Banana') {
            barangayStats[barangay].bananaHarvest += weight;
          } else if (fruit_name === 'Papaya') {
            barangayStats[barangay].papayaHarvest += weight;
          }
          barangayStats[barangay].fruitCounts[fruit_name] = (barangayStats[barangay].fruitCounts[fruit_name] || 0) + 1;
          barangayStats[barangay].farmers.add(user_id);
        }
      });
      const formattedStats = Object.values(barangayStats)
        .map((stat) => {
          let displayHarvest = stat.totalHarvest;
          if (activeFruitTab === 'banana') {
            displayHarvest = stat.bananaHarvest;
          } else if (activeFruitTab === 'papaya') {
            displayHarvest = stat.papayaHarvest;
          }
          
          let topFruitDisplay;
          if (activeFruitTab === 'all') {
            const fruits = [];
            if (stat.bananaHarvest > 0) fruits.push('Banana');
            if (stat.papayaHarvest > 0) fruits.push('Papaya');
            topFruitDisplay = fruits.join(', ') || 'None';
          } else {
            topFruitDisplay = activeFruitTab.charAt(0).toUpperCase() + activeFruitTab.slice(1);
          }
          
          return {
            barangay: stat.barangay,
            totalHarvest: Math.round(displayHarvest * 100) / 100,
            topFruit: topFruitDisplay,
            activeFarmers: stat.farmers.size
          };
        })
        .filter(stat => stat.totalHarvest > 0)
        .sort((a, b) => b.totalHarvest - a.totalHarvest)
        .map((stat, index) => ({ ...stat, rank: index + 1 }));
        setBarangays(formattedStats);
      } else {
        setBarangays([]);
      }
    } catch (error) {
      setError(error.message);
      console.error('Error fetching barangay stats:', error);
    } finally {
      setLoading(false);
    }
  }, [period, selectedYear, selectedMonth, activeFruitTab]);

  React.useEffect(() => {
    fetchBarangayStats();
  }, [fetchBarangayStats]);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading">Loading barangay statistics...</div>
      </div>
    );
  }

  if (error) {
    const isDbError = error.includes('DATABASE CONNECTION FAILED');
    
    return (
      <div className="error-container" style={{
        padding: '20px',
        margin: '20px',
        backgroundColor: '#fff3f3',
        border: '1px solid #ffcdd2',
        borderRadius: '8px',
        color: '#d32f2f',
        fontFamily: 'monospace'
      }}>
        <h3 style={{ color: '#d32f2f', marginBottom: '15px' }}>Error Loading Barangay Data</h3>
        <pre style={{ 
          whiteSpace: 'pre-wrap', 
          margin: 0, 
          fontSize: '14px',
          lineHeight: '1.4',
          marginBottom: isDbError ? '20px' : '0'
        }}>{error}</pre>
        
        {isDbError && (
          <div style={{ marginTop: '20px' }}>
            <button
              onClick={() => {
                window.location.reload();
              }}
              style={{
                backgroundColor: '#347928',
                color: 'white',
                border: 'none',
                padding: '10px 20px',
                borderRadius: '5px',
                cursor: 'pointer',
                fontSize: '14px',
                marginRight: '10px'
              }}
            >
              🔄 Refresh Page
            </button>
            
            <button
              onClick={fetchBarangayStats}
              style={{
                backgroundColor: '#2196F3',
                color: 'white',
                border: 'none',
                padding: '10px 20px',
                borderRadius: '5px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              🔄 Retry
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="barangay-stats" style={{ maxWidth: '800px', margin: '0 auto' }}>
      {harvestTrendsSection}

      {/* Rankings Table */}
        <div className="harvest-rankings-table" style={{ marginTop: '2rem' }}>
          {(() => {
            const filteredBarangays = barangays.filter(stat => selectedBarangay === 'all' || stat.barangay === selectedBarangay);
            
            if (filteredBarangays.length === 0) {
              return (
                <div style={{ 
                  padding: '40px 20px', 
                  textAlign: 'center', 
                  backgroundColor: '#fff',
                  borderRadius: '8px',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                  color: '#666'
                }}>
                  <p style={{ margin: 0, fontSize: '16px' }}>
                    {barangays.length === 0 
                      ? 'No harvest data available' 
                      : `No harvest data available for ${selectedBarangay}`}
                  </p>
                </div>
              );
            }
            
            return (
              <table style={{ width: '100%', backgroundColor: '#fff', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                <thead>
                  <tr style={{ backgroundColor: '#347928', color: 'white' }}>
                    <th style={{ padding: '12px 16px', textAlign: 'center' }}>Rank</th>
                    <th style={{ padding: '12px 16px' }}>Barangay</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Total Harvest (kg)</th>
                    <th style={{ padding: '12px 16px' }}>Top Fruit</th>
                    <th style={{ padding: '12px 16px', textAlign: 'center' }}>Active Farmers</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBarangays
                    .sort((a, b) => b.totalHarvest - a.totalHarvest)
                    .map((stat, index) => (
                    <tr key={stat.barangay} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '12px 16px', textAlign: 'center' }}>#{index + 1}</td>
                      <td style={{ padding: '12px 16px' }}>{stat.barangay}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: '600' }}>{stat.totalHarvest.toFixed(2)}</td>
                      <td style={{ padding: '12px 16px' }}>{stat.topFruit}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'center' }}>{stat.activeFarmers}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            );
          })()}
        </div>
      
      {/* Harvest Sales Stats */}
      <div className="harvest-sales-section" style={{ marginTop: '3rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Barangay Sold vs Unpurchased</h3>
        <HarvestSalesStats
          period={period}
          selectedYear={selectedYear}
          selectedMonth={selectedMonth}
          activeFruitTab={activeFruitTab}
        />
      </div>
    </div>
  );
};

export default BarangayStats;
