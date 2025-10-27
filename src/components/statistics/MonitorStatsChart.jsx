import React from 'react';
import { Bar, Pie } from 'react-chartjs-2';
import { Chart, CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend } from 'chart.js';

Chart.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

export function BarangayBarChart({ data, onBarClick }) {
  const chartData = {
    labels: data.map(d => d.barangay),
    datasets: [
      {
        label: 'Number of Farmers',
        data: data.map(d => d.farmers),
        backgroundColor: '#38bdf8',
        borderRadius: 8,
      },
    ],
  };
  const options = {
    indexAxis: 'y',
    responsive: true,
    plugins: {
      legend: { display: false },
      tooltip: { enabled: true },
    },
    onClick: (evt, elements) => {
      if (elements.length > 0 && onBarClick) {
        const idx = elements[0].index;
        onBarClick(data[idx]);
      }
    },
    scales: {
      x: { beginAtZero: true },
      y: { beginAtZero: true },
    },
  };
  return <Bar data={chartData} options={options} height={220} />;
}

export function PersonBarChart({ data, onBarClick }) {
  const chartData = {
    labels: data.map(d => d.name),
    datasets: [
      {
        label: 'Items Given',
        data: data.map(d => d.given),
        backgroundColor: '#34d399',
        borderRadius: 8,
      },
    ],
  };
  const options = {
    indexAxis: 'y',
    responsive: true,
    plugins: {
      legend: { display: false },
      tooltip: { enabled: true },
    },
    onClick: (evt, elements) => {
      if (elements.length > 0 && onBarClick) {
        const idx = elements[0].index;
        onBarClick(data[idx]);
      }
    },
    scales: {
      x: { beginAtZero: true },
      y: { beginAtZero: true },
    },
  };
  return <Bar data={chartData} options={options} height={220} />;
}

export function SupportTypePieChart({ data, onSliceClick }) {
  const chartData = {
    labels: data.map(d => d.type),
    datasets: [
      {
        label: 'Total Quantity',
        data: data.map(d => d.total),
        backgroundColor: [
          '#fbbf24', '#38bdf8', '#34d399', '#f87171', '#a78bfa', '#f472b6', '#60a5fa', '#facc15', '#4ade80', '#fca5a5',
        ],
        borderWidth: 2,
      },
    ],
  };
  const options = {
    responsive: true,
    plugins: {
      legend: { position: 'bottom' },
      tooltip: { enabled: true },
    },
    onClick: (evt, elements) => {
      if (elements.length > 0 && onSliceClick) {
        const idx = elements[0].index;
        onSliceClick(data[idx]);
      }
    },
  };
  return <Pie data={chartData} options={options} height={220} />;
}
