import React, { useState, useEffect } from 'react';
import { Line, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import './css/StatisticsDashboard.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const ChartCard = ({ title, children, period, onPeriodChange }) => (
  <div className="chart-card">
    <div className="chart-header">
      <h3>{title}</h3>
      <select 
        value={period} 
        onChange={(e) => onPeriodChange(e.target.value)}
        className="period-select"
      >
        <option value="monthly">Monthly</option>
        <option value="yearly">Yearly</option>
      </select>
    </div>
    <div className="chart-content">
      {children}
    </div>
  </div>
);

const StatisticsDashboard = () => {
  const [periods, setPeriods] = useState({
    farmerPerformance: 'monthly',
    monthlyHarvest: 'monthly',
    barangayStats: 'monthly',
    resourceDist: 'monthly'
  });
  const [data, setData] = useState({
    farmerPerformance: null,
    monthlyHarvest: null,
    barangayStats: null,
    resourceDist: null
  });
  const [loading, setLoading] = useState(true);

  const getTimeLabels = (period) => {
    switch(period) {
      case 'monthly':
        return ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
      case 'yearly':
        return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      default:
        return [];
    }
  };

  const handlePeriodChange = (chartType, newPeriod) => {
    setPeriods(prev => ({
      ...prev,
      [chartType]: newPeriod
    }));
  };

  const fetchData = async (chartType, period) => {
    try {
      const response = await fetch(`https://harvesttogo.is-great.org/back/get/get_statistics.php?type=${chartType}&period=${period}`);
      if (!response.ok) throw new Error('Network response was not ok');
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching data:', error);
      return null;
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const newData = {};
      for (const [key, period] of Object.entries(periods)) {
        newData[key] = await fetchData(key, period);
      }
      setData(newData);
      setLoading(false);
    };

    loadData();
  }, [periods]);

  if (loading) {
    return <div className="loading-spinner">Loading statistics...</div>;
  }

  return (
    <div className="statistics-dashboard">
      <div className="stats-grid">
        <ChartCard 
          title="Farmer Performance" 
          period={periods.farmerPerformance}
          onPeriodChange={(p) => handlePeriodChange('farmerPerformance', p)}
        >
          <Bar
            data={{
              labels: getTimeLabels(periods.farmerPerformance),
              datasets: [
                {
                  label: 'Top Farmers',
                  data: [65, 59, 80, 81, 56, 55, 40],
                  backgroundColor: '#4CAF50'
                }
              ]
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
            }}
          />
        </ChartCard>

        <ChartCard 
          title="Monthly Harvest Trends" 
          period={periods.monthlyHarvest}
          onPeriodChange={(p) => handlePeriodChange('monthlyHarvest', p)}
        >
          <Line
            data={{
              labels: getTimeLabels(periods.monthlyHarvest),
              datasets: [
                {
                  label: 'Harvest Amount',
                  data: [65, 59, 80, 81, 56, 55, 40],
                  borderColor: '#2196F3',
                  tension: 0.4
                }
              ]
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
            }}
          />
        </ChartCard>

        <ChartCard 
          title="Barangay Statistics" 
          period={periods.barangayStats}
          onPeriodChange={(p) => handlePeriodChange('barangayStats', p)}
        >
          <Bar
            data={{
              labels: getTimeLabels(periods.barangayStats),
              datasets: [
                {
                  label: 'Active Farmers',
                  data: [65, 59, 80, 81, 56, 55, 40],
                  backgroundColor: '#FF9800'
                }
              ]
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
            }}
          />
        </ChartCard>

        <ChartCard 
          title="Resource Distribution" 
          period={periods.resourceDist}
          onPeriodChange={(p) => handlePeriodChange('resourceDist', p)}
        >
          <Line
            data={{
              labels: getTimeLabels(periods.resourceDist),
              datasets: [
                {
                  label: 'Resources Allocated',
                  data: [65, 59, 80, 81, 56, 55, 40],
                  borderColor: '#9C27B0',
                  tension: 0.4
                }
              ]
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
            }}
          />
        </ChartCard>
      </div>
    </div>
  );
};

export default StatisticsDashboard;