import React from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const TopFarmers = ({ farmers }) => {
  // Filter and prepare data for top 5 farmers with harvest > 0
  const topFarmers = farmers
    .filter(farmer => farmer.totalHarvest > 0)
    .slice(0, 5);

  const chartData = {
    labels: topFarmers.map(farmer => farmer.name),
    datasets: [
      {
        label: 'Total Harvest (kg)',
        data: topFarmers.map(farmer => farmer.totalHarvest),
        backgroundColor: '#4CAF50',
        borderColor: '#347928',
        borderWidth: 1,
      }
    ]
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
        text: 'Top 5 Farmers by Harvest',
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
          text: 'Total Harvest (kg)',
          color: '#666'
        }
      },
      x: {
        title: {
          display: true,
          text: 'Farmer Name',
          color: '#666'
        }
      }
    }
  };

  return (
    <div className="top-farmers-section" style={{
      background: '#fff',
      borderRadius: '12px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      padding: '24px',
      marginTop: '32px'
    }}>
      <div style={{ height: '400px', marginBottom: '24px' }}>
        <Bar data={chartData} options={chartOptions} />
      </div>
    </div>
  );
};

export default TopFarmers;