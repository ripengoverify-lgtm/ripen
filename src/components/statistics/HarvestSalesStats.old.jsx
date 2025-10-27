import React, { useState, useEffect } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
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
  const [userData, setUserData] = useState(null);
  
  // Local state for filters
  const [period, setPeriod] = useState('yearly');
  const [selectedYear, setSelectedYear] = useState(2025);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [activeFruitTab, setActiveFruitTab] = useState('all');

  useEffect(() => {
    if (period === 'yearly' || 
        (period === 'monthly' && selectedMonth !== null) || 
        (period === 'weekly' && selectedWeek !== null)) {
      fetchSalesStats();
    }
  }, [period, selectedYear, selectedMonth, selectedWeek, activeFruitTab]);

  const fetchSalesStats = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch batches
      const batchParams = new URLSearchParams({
        user_id: '5',
        year: selectedYear.toString()
      });

      if (period !== 'yearly') {
        batchParams.append('month', (selectedMonth + 1).toString());
      }

      if (activeFruitTab !== 'all') {
        batchParams.append('fruit', activeFruitTab === 'banana' ? '1' : '3');
      }

      const batchResponse = await fetch(`https://harvesttogo.is-great.org/back/get/get_batch.php?${batchParams}`);
      const batchData = await batchResponse.json();

      // Fetch incomes
      const incomeParams = new URLSearchParams({
        user_id: '5',
        year: selectedYear.toString()
      });

      if (period !== 'yearly') {
        incomeParams.append('month', (selectedMonth + 1).toString());
      }

      const incomeResponse = await fetch(`https://harvesttogo.is-great.org/back/get/get_incomes.php?${incomeParams}`);
      const incomeData = await incomeResponse.json();

      // Process batch and income data
      const processedData = processSalesData(batchData.batches || [], incomeData.incomes || []);
      setSalesData(processedData);
      }
    } catch (err) {
      setError('Failed to fetch harvest sales data');
      console.error('Error fetching harvest sales:', err);
    } finally {
      setLoading(false);
    }
  };

  const processSalesData = (batches, incomes) => {
    // Create a map of batch sales
    const batchSales = {};
    incomes.forEach(income => {
      if (!income.income_from?.includes('Harvest Sale:')) return;
      
      const match = income.income_from.match(/Harvest Sale: ([\d.]+) kg/);
      if (!match || !income.batch_name) return;
      
      const soldKilos = parseFloat(match[1]);
      batchSales[income.batch_name] = (batchSales[income.batch_name] || 0) + soldKilos;
    });

    // Process batches
    const barangayData = batches.reduce((acc, batch) => {
      if (batch.is_harvested !== 1) return acc;

      const barangay = batch.barangay || 'Unknown';
      if (!acc[barangay]) {
        acc[barangay] = {
          barangay,
          total_harvest: 0,
          sold_weight: 0,
          remaining_weight: 0,
          batch_count: 0
        };
      }

      const totalWeight = parseFloat(batch.total_weight) || 0;
      const soldWeight = batchSales[batch.name] || 0;
      const remainingWeight = Math.max(0, totalWeight - soldWeight);

      acc[barangay].total_harvest += totalWeight;
      acc[barangay].sold_weight += soldWeight;
      acc[barangay].remaining_weight += remainingWeight;
      acc[barangay].batch_count += 1;

      return acc;
    }, {});

    return Object.values(barangayData).map(data => ({
      ...data,
      sold_percentage: data.total_harvest > 0 ? 
        (data.sold_weight / data.total_harvest) * 100 : 0
    }));
  };

  const formatChartData = () => {
    const chartData = {
      labels: salesData.map(item => item.barangay),
      datasets: [
        {
          label: 'Total Harvest (kg)',
          data: salesData.map(item => item.total_harvest),
          borderColor: '#347928',
          backgroundColor: 'rgba(52, 121, 40, 0.1)',
          tension: 0.4
        },
        {
          label: 'Sold (kg)',
          data: salesData.map(item => item.sold_weight),
          borderColor: '#2E7D32',
          backgroundColor: 'rgba(46, 125, 50, 0.1)',
          tension: 0.4
        },
        {
          label: 'Remaining (kg)',
          data: salesData.map(item => item.remaining_weight),
          borderColor: '#ED6C02',
          backgroundColor: 'rgba(237, 108, 2, 0.1)',
          tension: 0.4
        }
      ]
    };
    }

    // Ensure data matches the period structure
    const formattedData = labels.map(() => ({
      sold: 0,
      remaining: 0
    }));

    // Map the API data to the correct periods
    salesData.forEach(item => {
      let index = 0;
      if (period === 'yearly' && item.month) {
        index = parseInt(item.month) - 1;
      } else if (period === 'monthly' && item.week) {
        index = parseInt(item.week) - 1;
      } else if (period === 'weekly' && item.day) {
        index = parseInt(item.day) - 1;
      }
      if (index >= 0 && index < formattedData.length) {
        formattedData[index].sold += parseFloat(item.sold_weight || 0);
        formattedData[index].remaining += parseFloat(item.remaining_weight || 0);
      }
    });

    return {
      labels,
      datasets: [
        {
          label: 'Sold (kg)',
          data: formattedData.map(d => d.sold),
          borderColor: '#2E7D32',
          backgroundColor: 'rgba(46, 125, 50, 0.1)',
          tension: 0.4
        },
        {
          label: 'Remaining (kg)',
          data: formattedData.map(d => d.remaining),
          borderColor: '#ED6C02',
          backgroundColor: 'rgba(237, 108, 2, 0.1)',
          tension: 0.4
        }
      ]
    };
  };

  const chartData = formatChartData();

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: {
        grid: {
          display: true,
          color: 'rgba(0,0,0,0.1)'
        }
      },
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Weight (kg)'
        },
        grid: {
          color: 'rgba(0,0,0,0.1)'
        }
      }
    },
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: salesData.length > 0 ? `Harvest Sales by Barangay - ${salesData[0]?.barangay || 'Loading...'}` : 'Harvest Sales by Barangay'
      }
    }
  };

  if (loading) return <div>Loading harvest sales statistics...</div>;
  if (error) return <div className="error-message">{error}</div>;

  return (
    <div className="harvest-sales-container">
      {/* Filter Controls */}
      <div className="filter-controls" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setActiveFruitTab('all')}
            style={{
              padding: '8px 16px',
              border: activeFruitTab === 'all' ? '2px solid #347928' : '1px solid #ddd',
              backgroundColor: activeFruitTab === 'all' ? '#347928' : 'white',
              color: activeFruitTab === 'all' ? 'white' : '#347928',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600',
              transition: 'all 0.2s'
            }}
          >
            All
          </button>
          <button
            onClick={() => setActiveFruitTab('banana')}
            style={{
              padding: '8px 16px',
              border: activeFruitTab === 'banana' ? '2px solid #347928' : '1px solid #ddd',
              backgroundColor: activeFruitTab === 'banana' ? '#347928' : 'white',
              color: activeFruitTab === 'banana' ? 'white' : '#347928',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600',
              transition: 'all 0.2s'
            }}
          >
            Banana
          </button>
          <button
            onClick={() => setActiveFruitTab('papaya')}
            style={{
              padding: '8px 16px',
              border: activeFruitTab === 'papaya' ? '2px solid #347928' : '1px solid #ddd',
              backgroundColor: activeFruitTab === 'papaya' ? '#347928' : 'white',
              color: activeFruitTab === 'papaya' ? 'white' : '#347928',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600',
              transition: 'all 0.2s'
            }}
          >
            Papaya
          </button>
        </div>
      </div>

      {/* Date Filter Controls */}
      <div style={{ marginBottom: '1rem', display: 'flex', gap: '8px', alignItems: 'center' }}>
        {/* Year Dropdown */}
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
          {Array.from({ length: 10 }, (_, i) => 2025 - i).map(year => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>

        {/* Month Dropdown - Only show if period is monthly or weekly */}
        {(period === 'monthly' || period === 'weekly') && (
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

        {/* Week Dropdown - Only show if period is weekly */}
        {period === 'weekly' && (
          <select
            value={selectedWeek}
            onChange={(e) => setSelectedWeek(parseInt(e.target.value))}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #ddd',
              fontSize: '14px',
              backgroundColor: 'white',
              minWidth: '100px'
            }}
          >
            {Array.from({ length: 5 }, (_, i) => (
              <option key={i + 1} value={i + 1}>Week {i + 1}</option>
            ))}
          </select>
        )}

        {/* Period Dropdown */}
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          style={{
            padding: '8px 12px',
            borderRadius: '6px',
            border: '1px solid #ddd',
            fontSize: '14px',
            backgroundColor: 'white',
            minWidth: '100px'
          }}
        >
          <option value="yearly">Yearly</option>
          <option value="monthly">Monthly</option>
          <option value="weekly">Weekly</option>
        </select>
      </div>

      <div className="harvest-sales-chart" style={{ height: '400px' }}>
        <Line data={chartData} options={chartOptions} />
      </div>
      
      <div className="harvest-sales-table">
        <table>
          <thead>
            <tr>
              <th style={{width: '50px', textAlign: 'center'}}>#</th>
              <th>Barangay</th>
              <th style={{textAlign: 'right'}}>Total (kg)</th>
              <th style={{textAlign: 'right'}}>Sold (kg)</th>
              <th style={{textAlign: 'right'}}>Unpurchased (kg)</th>
              <th style={{textAlign: 'right'}}>% Sold</th>
            </tr>
          </thead>
          <tbody>
            {[...salesData]
              .sort((a, b) => (b.total_harvest || 0) - (a.total_harvest || 0))
              .map((item, index) => (
                <tr key={item.barangay || `farm-${index}`}>
                  <td style={{textAlign: 'center'}}>{index + 1}</td>
                  <td>{item.display_name || item.barangay || 'Unknown'}</td>
                  <td style={{textAlign: 'right', fontWeight: '600'}}>{(item.total_harvest || 0).toFixed(2)}</td>
                  <td style={{textAlign: 'right', color: '#2E7D32'}}>{(item.sold_weight || 0).toFixed(2)}</td>
                  <td style={{textAlign: 'right', color: '#ED6C02'}}>{(item.remaining_weight || 0).toFixed(2)}</td>
                  <td style={{textAlign: 'right'}}>
                    <span style={{
                      backgroundColor: item.total_harvest > 0 ? 
                        ((item.sold_weight / item.total_harvest) * 100 >= 75 ? '#E8F5E9' :
                         (item.sold_weight / item.total_harvest) * 100 >= 50 ? '#FFF3E0' : '#FFEBEE') 
                        : '#FFEBEE',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontWeight: '600'
                    }}>
                      {item.total_harvest > 0 ? ((item.sold_weight / item.total_harvest) * 100).toFixed(1) : '0.0'}%
                    </span>
                  </td>
                </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default HarvestSalesStats;
