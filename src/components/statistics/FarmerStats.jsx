
import React, { useState, useMemo, useCallback } from 'react';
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
import './css/FarmerStats.css';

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

const getFruitName = (fruitId) => {
  switch (parseInt(fruitId)) {
    case 1: return 'Banana';
    case 2: return 'Mango';
    case 3: return 'Papaya';
    default: return 'Unknown';
  }
};

const FarmerStats = () => {
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [period, setPeriod] = useState('yearly'); // Changed to yearly to show more data
  const [selectedYear, setSelectedYear] = useState(2025); // Keep current year
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [activeFruitTab, setActiveFruitTab] = useState('all');
  const [barangays, setBarangays] = useState([]);
  const [selectedBarangay, setSelectedBarangay] = useState('all');

  // Fetch barangays on component mount
  React.useEffect(() => {
    const fetchBarangays = async () => {
      try {
        console.log('🔵 FarmerStats: Fetching barangays...');
        const response = await fetch('https://harvesttogo.is-great.org/back/get/get_barangays.php');
        console.log('🔵 FarmerStats: Response status:', response.status);
        const data = await response.json();
        console.log('🔵 FarmerStats: Barangays raw response:', data);
        
        // Handle different possible data structures
        let barangayList = [];
        if (data.success && Array.isArray(data.data)) {
          barangayList = data.data;
        } else if (Array.isArray(data.barangays)) {
          barangayList = data.barangays;
        } else if (Array.isArray(data)) {
          barangayList = data;
        }
        
        console.log('🔵 FarmerStats: Barangay list to set:', barangayList);
        console.log('🔵 FarmerStats: Number of barangays:', barangayList.length);
        setBarangays(barangayList);
      } catch (error) {
        console.error('🔴 FarmerStats: Error fetching barangays:', error);
      }
    };
    fetchBarangays();
  }, []);

  const getRecordDate = useCallback((item) => {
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

  const fetchFarmerStats = useCallback(async () => {
    try {
      // Only show loading on initial load, not on filter changes
      if (farmers.length === 0) {
        setLoading(true);
      }
      setError(null);

      // Add a small delay to reduce rapid fire requests during development
      await new Promise(resolve => setTimeout(resolve, 100));

      // Use enhanced endpoint with year/month filter support (like BarangayStats)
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
      if (!data.success || !Array.isArray(data.data)) {
        setFarmers([]);
        return;
      }

      console.log(`FarmerStats - API returned ${data.data.length} records for year ${selectedYear}`);
      
      // Filter and aggregate by selected period
      let filteredData = data.data;
      // Match BarangayStats: do NOT re-filter by month if backend already does it
      // Aggregate by farmer (match BarangayStats logic)
      const farmerStats = {};
      filteredData.forEach(harvest => {
        const { user_id, user_name, barangay, total_weight, fruit_name } = harvest;
        if (!user_id) return;
        if (!farmerStats[user_id]) {
          farmerStats[user_id] = {
            id: user_id,
            name: user_name,
            barangay: barangay || 'Unknown',
            totalHarvest: 0,
            bananaHarvest: 0,
            papayaHarvest: 0,
            fruitCounts: {},
            fruits: new Set()
          };
        }
        if (total_weight && parseFloat(total_weight) > 0) {
          const weight = parseFloat(total_weight);
          farmerStats[user_id].totalHarvest += weight;
          if (fruit_name === 'Banana') {
            farmerStats[user_id].bananaHarvest += weight;
          } else if (fruit_name === 'Papaya') {
            farmerStats[user_id].papayaHarvest += weight;
          }
          farmerStats[user_id].fruitCounts[fruit_name] = (farmerStats[user_id].fruitCounts[fruit_name] || 0) + 1;
          farmerStats[user_id].fruits.add(fruit_name);
        }
      });
      const formattedStats = Object.values(farmerStats)
        .map(farmer => {
          let displayHarvest = farmer.totalHarvest;
          let displayFruits = Array.from(farmer.fruits);
          if (activeFruitTab === 'banana') {
            displayHarvest = farmer.bananaHarvest;
            displayFruits = farmer.bananaHarvest > 0 ? ['Banana'] : [];
          } else if (activeFruitTab === 'papaya') {
            displayHarvest = farmer.papayaHarvest;
            displayFruits = farmer.papayaHarvest > 0 ? ['Papaya'] : [];
          }
          return {
            id: farmer.id,
            name: farmer.name,
            barangay: farmer.barangay,
            totalHarvest: Math.round(displayHarvest * 100) / 100,
            fruits: displayFruits
          };
        })
        .filter(farmer => farmer.totalHarvest > 0)
        .filter(farmer => selectedBarangay === 'all' || farmer.barangay === selectedBarangay)
        .sort((a, b) => b.totalHarvest - a.totalHarvest)
        .map((farmer, index) => ({ ...farmer, rank: index + 1 }));

      setFarmers(formattedStats);
    } catch (error) {
      setError(error.message);
      setFarmers([]);
    } finally {
      setLoading(false);
    }
  }, [period, selectedYear, selectedMonth, activeFruitTab, selectedBarangay]);

  React.useEffect(() => {
    fetchFarmerStats();
  }, [fetchFarmerStats, activeFruitTab]);

  if (loading) {
    return (
      <div className="loading-container" style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '200px' 
      }}>
        <div className="loading">Loading harvest data...</div>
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
        <h3 style={{ color: '#d32f2f', marginBottom: '15px' }}>Error Loading Data</h3>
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
                // Try to open XAMPP Control Panel
                try {
                  window.open('file:///F:/xampp/xampp-control.exe');
                } catch (e) {
                  alert('Please manually open XAMPP Control Panel from F:\\xampp\\xampp-control.exe');
                }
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
              🚀 Open XAMPP Control Panel
            </button>
            
            <button
              onClick={() => {
                window.location.reload();
              }}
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
              🔄 Refresh Page
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="farmer-stats" style={{ maxWidth: '800px', margin: '0 auto' }}>
      {/* Title */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ margin: 0, color: '#347928' }}>Farmer Harvest Rankings</h2>
      </div>

      {/* Filters */}
      <div style={{ marginBottom: '2rem' }}>
        {/* 1. Fruit Filter */}
        <div style={{ marginBottom: '1rem' }}>
          <div className="fruit-filter-tabs" style={{ 
            display: 'flex', 
            gap: '4px', 
            backgroundColor: '#f5f5f5',
            padding: '4px',
            borderRadius: '8px',
            width: 'fit-content'
          }}>
            {['all', 'banana', 'papaya'].map(fruit => (
              <button
                key={fruit}
                onClick={() => setActiveFruitTab(fruit)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: activeFruitTab === fruit ? '#347928' : 'transparent',
                  color: activeFruitTab === fruit ? 'white' : '#333',
                  cursor: 'pointer',
                  fontWeight: '500',
                  transition: 'all 0.2s ease'
                }}
              >
                {fruit.charAt(0).toUpperCase() + fruit.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Barangay Filter */}
        <div style={{ marginBottom: '1rem' }}>
          <select 
            value={selectedBarangay}
            onChange={(e) => setSelectedBarangay(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #ddd',
              backgroundColor: 'white',
              width: '100%'
            }}
          >
            <option value="all">All Barangays</option>
            {barangays.map(barangay => (
              <option key={barangay.id || barangay.barangay_id} value={barangay.name || barangay.barangay_name}>
                {barangay.name || barangay.barangay_name}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Period Filters */}
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #ddd',
              backgroundColor: 'white',
              minWidth: '120px'
            }}
          >
            {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>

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

          {period === 'monthly' && (
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              style={{
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px solid #ddd',
                backgroundColor: 'white',
                minWidth: '120px'
              }}
            >
              {['January', 'February', 'March', 'April', 'May', 'June', 
                'July', 'August', 'September', 'October', 'November', 'December']
                .map((month, index) => (
                  <option key={month} value={index}>{month}</option>
                ))}
            </select>
          )}
        </div>
      </div>

      {/* Line Chart */}
      <div style={{ height: '300px', marginBottom: '2rem' }}>
        <Line
          data={{
            labels: farmers.map(farmer => farmer.name).slice(0, 10),
            datasets: [
              {
                label: `Top 10 Farmers' Harvest (${activeFruitTab === 'all' ? 'All Fruits' : activeFruitTab === 'banana' ? 'Banana' : 'Papaya'})`,
                data: farmers.map(farmer => farmer.totalHarvest).slice(0, 10),
                borderColor: '#347928',
                backgroundColor: 'rgba(52, 121, 40, 0.1)',
                fill: true,
                tension: 0.4,
                pointRadius: 6,
                pointHoverRadius: 8,
                pointBackgroundColor: '#347928',
                pointHoverBackgroundColor: '#215c18'
              }
            ]
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'top',
                labels: {
                  font: {
                    size: 14
                  }
                }
              },
              tooltip: {
                callbacks: {
                  label: (context) => {
                    return `Harvest: ${context.raw.toFixed(2)} kg`;
                  }
                }
              }
            },
            scales: {
              y: {
                beginAtZero: true,
                title: {
                  display: true,
                  text: 'Total Harvest (kg)',
                  font: {
                    size: 14
                  }
                }
              },
              x: {
                ticks: {
                  maxRotation: 45,
                  minRotation: 45
                }
              }
            }
          }}
        />
      </div>

      {/* Table Section */}
      {farmers.length === 0 ? (
        <div className="no-data" style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
          {period === 'yearly' && `No harvest data available for year ${selectedYear}.`}
          {period === 'monthly' && `No harvest data available for ${new Date(selectedYear, selectedMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}.`}
        </div>
      ) : (
        <div className="harvest-rankings-table">
          <table style={{ width: '100%', backgroundColor: '#fff', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
            <thead>
              <tr style={{ backgroundColor: '#347928', color: 'white' }}>
                <th style={{ padding: '12px 16px' }}>Rank</th>
                <th style={{ padding: '12px 16px' }}>Name</th>
                <th style={{ padding: '12px 16px' }}>Barangay</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Total Harvest (kg)</th>
                <th style={{ padding: '12px 16px' }}>Fruits</th>
              </tr>
            </thead>
            <tbody>
              {farmers.map((farmer) => (
                <tr key={farmer.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '12px 16px' }}>#{farmer.rank}</td>
                  <td style={{ padding: '12px 16px' }}>{farmer.name}</td>
                  <td style={{ padding: '12px 16px' }}>{farmer.barangay}</td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: '600' }}>{farmer.totalHarvest}</td>
                  <td style={{ padding: '12px 16px' }}>{farmer.fruits.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default React.memo(FarmerStats);
