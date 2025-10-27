import React from 'react';
import TopFarmers from './TopFarmers';
import HarvestTrendCharts from './HarvestTrendCharts';

const HarvestStatistics = ({ farmers }) => {
  return (
    <div style={{ 
      background: '#fff',
      padding: '24px',
      borderRadius: '12px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      marginBottom: '24px'
    }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ margin: 0, color: '#347928' }}>Harvest Statistics</h2>
      </div>
      
      {/* Harvest Trends Chart */}
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginBottom: '1rem' }}>
          <HarvestTrendsWithFilter />
        </div>
      </div>

      {/* Top Farmers Chart */}
      <TopFarmers farmers={farmers} />
    </div>
  );
};

// Add period state and pass to HarvestTrendCharts
function HarvestTrendsWithFilter() {
  const [period, setPeriod] = React.useState('yearly');
  const [selectedYear, setSelectedYear] = React.useState(2025);
  const [selectedMonth, setSelectedMonth] = React.useState(new Date().getMonth());
  const [activeFruitTab, setActiveFruitTab] = React.useState('all');
  return (
    <div style={{ minWidth: 180 }}>
      <HarvestTrendCharts 
        period={period} 
        setPeriod={setPeriod}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        setSelectedYear={setSelectedYear}
        setSelectedMonth={setSelectedMonth}
        activeFruitTab={activeFruitTab}
        setActiveFruitTab={setActiveFruitTab}
        showFilterButtons={false}
      />
    </div>
  );
}

export default HarvestStatistics;