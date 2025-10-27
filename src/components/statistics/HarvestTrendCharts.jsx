import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
import './css/HarvestTrendCharts.css';
import PeriodFilterControls from './PeriodFilterControls';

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

// Helper function to get week number
Date.prototype.getWeek = function() {
  const d = new Date(Date.UTC(this.getFullYear(), this.getMonth(), this.getDate()));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return weekNo;
};


const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const HarvestTrendCharts = ({
  period,
  setPeriod,
  selectedYear,
  setSelectedYear,
  selectedMonth,
  setSelectedMonth,

  activeFruitTab,
  setActiveFruitTab,
  selectedBarangay: propSelectedBarangay,
  setSelectedBarangay: propSetSelectedBarangay,
  showFilterButtons = false
}) => {
  const [bananaData, setBananaData] = useState(null);
  const [papayaData, setPapayaData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [barangays, setBarangays] = useState([]);
  
  // Use internal state if props are not provided
  const [internalBarangay, setInternalBarangay] = useState('all');
  const selectedBarangay = propSelectedBarangay !== undefined ? propSelectedBarangay : internalBarangay;
  const setSelectedBarangay = propSetSelectedBarangay || setInternalBarangay;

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

  // Robust helpers to match table parsing
  const getRecordDate = useCallback((item) => {
    const possible = [
      item.date,
      item.harvest_date,
      item.date_harvest,
      item.date_given,
      item.date_created,
      item.created_at,
      item.timestamp ? (Number(item.timestamp) * (String(item.timestamp).length === 10 ? 1000 : 1)) : null
    ].filter(Boolean);
    for (const value of possible) {
      const d = new Date(value);
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  }, []);

  const getWeight = useCallback((item) => {
    const candidates = [
      item.total_weight,
      item.weight,
      item.kilos,
      item.kg,
      item.amount
    ];
    for (const v of candidates) {
      const n = parseFloat(v);
      if (!isNaN(n) && n > 0) return n;
    }
    return 0;
  }, []);

  const fetchHarvestTrends = useCallback(async () => {
    try {
      setLoading(true);
      // Use the same endpoint as the table for data consistency
      let url = `https://harvesttogo.is-great.org/back/get/get_userharvest_enhanced.php?year=${selectedYear}`;
      if (period === 'monthly') {
        url += `&month=${selectedMonth + 1}`;
      }
      console.log('Fetching from:', url);
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('API Response:', { success: data.success, dataLength: data.data?.length });
      
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        console.log('Sample record:', data.data[0]);
        
        // Filter by barangay first (client-side validation)
        let filteredData = data.data;
        if (selectedBarangay !== 'all') {
          const selectedLower = selectedBarangay.toLowerCase().trim();
          filteredData = data.data.filter(h => {
            const barangayValue = h.barangay || h.barangay_name || h.barangayName || '';
            const barangayLower = String(barangayValue).toLowerCase().trim();
            const barangayMatch = barangayLower === selectedLower;
            if (!barangayMatch) {
              console.log(`Barangay mismatch: "${barangayValue}" !== "${selectedBarangay}"`); // Debug log
            }
            return barangayMatch;
          });
          console.log('Filtered by barangay:', filteredData); // Debug log
          console.log('Total records after filter:', filteredData.length); // Debug log
        }
        
        // Aggregate by barangay (like FarmerStats does for farmers)
        const barangayStats = {};
        filteredData.forEach(harvest => {
          const { barangay, total_weight, fruit_name } = harvest;
          if (!barangay) return;
          if (!barangayStats[barangay]) {
            barangayStats[barangay] = {
              barangay,
              totalHarvest: 0,
              bananaHarvest: 0,
              papayaHarvest: 0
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
          }
        });

        // Format for chart (top 10 barangays)
        const rankedBarangays = Object.values(barangayStats)
          .map(stat => {
            let displayHarvest = stat.totalHarvest;
            if (activeFruitTab === 'banana') {
              displayHarvest = stat.bananaHarvest;
            } else if (activeFruitTab === 'papaya') {
              displayHarvest = stat.papayaHarvest;
            }
            return {
              barangay: stat.barangay,
              harvest: displayHarvest
            };
          })
          .filter(b => b.harvest > 0)
          .sort((a, b) => b.harvest - a.harvest)
          .slice(0, 10);

        if (rankedBarangays.length === 0) {
          setBananaData(null);
          setPapayaData(null);
          setLoading(false);
          return;
        }

        // Format data for Line chart
        const chartData = {
          labels: rankedBarangays.map(b => b.barangay),
          datasets: [{
            label: `Top Barangays' Harvest (${activeFruitTab === 'all' ? 'All Fruits' : activeFruitTab === 'banana' ? 'Banana' : 'Papaya'}) (kg)`,
            data: rankedBarangays.map(b => b.harvest),
            borderColor: '#FFD700',
            backgroundColor: 'rgba(255, 215, 0, 0.1)',
            fill: true,
            tension: 0.4,
            pointRadius: 6,
            pointHoverRadius: 8,
            pointBackgroundColor: '#FFD700',
            pointHoverBackgroundColor: '#FFA500'
          }]
        };
        
        setBananaData(chartData);
        setPapayaData(null);
      } else {
        setBananaData(null);
        setPapayaData(null);
      }
    } catch (error) {
      setBananaData(null);
      setPapayaData(null);
      console.error('Error fetching harvest trends:', error);
    } finally {
      setLoading(false);
    }
  }, [period, selectedMonth, selectedYear, activeFruitTab, selectedBarangay, getRecordDate, getWeight]);

  useEffect(() => {
    fetchHarvestTrends();
  }, [fetchHarvestTrends]);

  // Grouping helpers
  function groupByDayOfWeek(harvests, month, week, year) {
    console.log('Grouping by day of week:', { harvests, month, week, year }); // Debug log
    let weekStart = 1 + (week - 1) * 7;
    let weekEnd = weekStart + 6;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    if (weekEnd > daysInMonth) weekEnd = daysInMonth;
    
    // Initialize grouped data with proper structure
    const grouped = {};
    for (let d = weekStart; d <= weekEnd; d++) {
      grouped[d] = {
        total_weight: 0,
        date: new Date(year, month, d)
      };
    }

    // Process harvests
    harvests.forEach(h => {
      const date = getRecordDate(h);
      if (!date) return;
      
      // Make sure we're looking at the right month and year
      if (date.getMonth() !== month || date.getFullYear() !== year) return;
      
      const day = date.getDate();
      const weight = getWeight(h);
      
      if (day >= weekStart && day <= weekEnd) {
        grouped[day].total_weight += weight;
      }
    });

    console.log('Grouped weekly data:', grouped);
    return grouped;
  }

  function groupByWeekOfMonth(harvests, month, year) {
    // Initialize weeks with proper objects
    const grouped = {};
    const weeksInMonth = Math.ceil(new Date(year, month + 1, 0).getDate() / 7);
    
    for (let week = 1; week <= weeksInMonth; week++) {
      grouped[week] = {
        total_weight: 0,
        date: new Date(year, month, (week - 1) * 7 + 1)
      };
    }

    harvests.forEach(h => {
      const date = getRecordDate(h);
      if (!date) return;
      
      // Only process if it's the right month and year
      if (date.getMonth() !== month || date.getFullYear() !== year) return;
      
      const day = date.getDate();
      const week = Math.ceil(day / 7);
      const weight = getWeight(h);
      
      if (grouped[week]) {
        grouped[week].total_weight += weight;
      }
    });
    
    return grouped;
  }

  function groupByMonth(harvests, year) {
    const grouped = {};
    // Initialize all months with proper structure
    for (let m = 0; m < 12; m++) {
      grouped[m] = { 
        total_weight: 0,
        date: new Date(year, m, 1)
      };
    }
    
    let processedCount = 0;
    let noDateCount = 0;
    let wrongYearCount = 0;
    
    harvests.forEach((h, idx) => {
      const date = getRecordDate(h);
      if (!date) {
        noDateCount++;
        if (idx < 3) console.log(`Record ${idx}: No valid date found in:`, h);
        return;
      }
      
      // Only process if it's the right year
      if (date.getFullYear() !== year) {
        wrongYearCount++;
        return;
      }
      
      const weight = getWeight(h);
      if (weight <= 0) return;
      
      const month = date.getMonth();
      if (month >= 0 && month < 12) {
        grouped[month].total_weight += weight;
        processedCount++;
      }
    });
    
    console.log(`Grouped ${processedCount} records. Skipped: ${noDateCount} (no date), ${wrongYearCount} (wrong year)`);

    console.log('Grouped monthly data:', grouped);
    return grouped;
  }

  const groupHarvestsByPeriod = (harvests, periodType) => {
    const grouped = {};
    harvests.forEach(harvest => {
      if (!grouped[harvest.period]) {
        grouped[harvest.period] = {
          date: new Date(harvest.date),
          total_weight: 0
        };
      }
      grouped[harvest.period].total_weight += parseFloat(harvest.total_weight) || 0;
    });
    return grouped;
  };

  const formatChartData = (bananaGroupedData, papayaGroupedData) => {
    let labels = [];
    
    // Set up labels based on period
    if (period === 'weekly') {
      // For weekly view, calculate the start date of the week

      const weekStartDate = new Date(selectedYear, selectedMonth, weekStart);
      
      // Create an array of 7 days
      labels = Array.from({length: 7}, (_, i) => {
        const date = new Date(weekStartDate);
        date.setDate(weekStartDate.getDate() + i);
        return `Day ${date.getDate()}`;
      });
    } else if (period === 'monthly') {
      // For monthly view, show actual weeks
      const firstDay = new Date(selectedYear, selectedMonth, 1);
      const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
      const weeks = [];
      
      // Create labels for each week in the month
      for (let weekNum = 1; weekNum <= Math.ceil(daysInMonth / 7); weekNum++) {
        const startDay = 1 + (weekNum - 1) * 7;
        const endDay = Math.min(startDay + 6, daysInMonth);
        weeks.push(`Week ${weekNum} (${startDay}-${endDay})`);
      }
      
      labels = weeks;
    } else {
      // For yearly view, show month names
      labels = monthNames;
    }

    // Set up empty data arrays with proper length
    const dataLength = labels.length;
    const bananaData = new Array(dataLength).fill(0);
    const papayaData = new Array(dataLength).fill(0);

    // Process banana data
    if (bananaGroupedData) {
      Object.entries(bananaGroupedData).forEach(([key, value]) => {
        // Adjust index based on period type
        let index;
        if (period === 'yearly') {
          index = parseInt(key);  // For yearly, key is already 0-11 for months
        } else if (period === 'monthly') {
          index = parseInt(key) - 1;  // For monthly, key is 1-based week number
        } else {
          index = parseInt(key) - 1;  // For weekly, key is 1-based day number
        }
        
        if (index >= 0 && index < dataLength) {
          bananaData[index] = parseFloat(value.total_weight || 0);
        }
      });
    }

    // Process papaya data
    if (papayaGroupedData) {
      Object.entries(papayaGroupedData).forEach(([key, value]) => {
        // Adjust index based on period type
        let index;
        if (period === 'yearly') {
          index = parseInt(key);  // For yearly, key is already 0-11 for months
        } else if (period === 'monthly') {
          index = parseInt(key) - 1;  // For monthly, key is 1-based week number
        } else {
          index = parseInt(key) - 1;  // For weekly, key is 1-based day number
        }
        
        if (index >= 0 && index < dataLength) {
          papayaData[index] = parseFloat(value.total_weight || 0);
        }
      });
    }

    console.log('Chart data before return:', { labels, bananaData, papayaData });

    // Generate final data structure with filtered datasets
    const datasets = [];
    
    // Always include both datasets but filter their data based on activeFruitTab
    if (activeFruitTab === 'all' || activeFruitTab === 'banana') {
      datasets.push({
        label: 'Banana Harvest (kg)',
        data: bananaData,
        borderColor: '#FFD700',
        backgroundColor: '#FFD70020',
        fill: true,
        tension: 0.4,
      });
    }
    
    if (activeFruitTab === 'all' || activeFruitTab === 'papaya') {
      datasets.push({
        label: 'Papaya Harvest (kg)',
        data: papayaData,
        borderColor: '#FFA500',
        backgroundColor: '#FFA50020',
        fill: true,
        tension: 0.4,
      });
    }

    return {
      labels,
      datasets
    };
  };

  const chartOptions = useMemo(() => ({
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
        title: {
          display: true,
          text: 'Barangay',
          font: {
            size: 14
          }
        },
        ticks: {
          maxRotation: 45,
          minRotation: 45
        }
      }
    }
  }), []);

  return (
    <div className="harvest-trend-charts">
      {loading && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
        </div>
      )}

      {/* Title */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ margin: 0, color: '#347928' }}>Barangay Harvest Rankings</h2>
      </div>

      {/* Fruit Filter */}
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

      {/* Barangay Filter */}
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

      {/* Period Controls */}
      <div style={{ marginBottom: '2rem' }}>
        <PeriodFilterControls
          period={period}
          setPeriod={setPeriod}
          selectedYear={selectedYear}
          setSelectedYear={setSelectedYear}
          selectedMonth={selectedMonth}
          setSelectedMonth={setSelectedMonth}
        />
      </div>

      {/* Chart - only show if there's data */}
      {!loading && bananaData && (
        <div style={{ height: '300px', marginTop: '20px' }}>
          <Line 
            key={`chart-${selectedBarangay}-${period}-${selectedYear}-${selectedMonth}-${activeFruitTab}`}
            data={bananaData} 
            options={chartOptions} 
          />
        </div>
      )}
    </div>
  );
};

export default HarvestTrendCharts;