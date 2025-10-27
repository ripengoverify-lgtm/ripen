import React from 'react';

const monthNames = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export default function PeriodFilterControls({
  period, setPeriod,
  selectedYear, setSelectedYear,
  selectedMonth, setSelectedMonth
}) {
  const today = new Date();
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      {/* Year selector */}
      <select 
        value={selectedYear} 
        onChange={e => setSelectedYear(Number(e.target.value))}
        style={{
          padding: '8px 12px',
          borderRadius: '6px',
          border: '1px solid #ddd',
          backgroundColor: 'white',
          minWidth: '120px'
        }}
      >
        {Array.from({ length: 5 }, (_, i) => today.getFullYear() - i).map(y => (
          <option key={y} value={y}>{y}</option>
        ))}
      </select>
      {/* Month selector for monthly */}
      {period === 'monthly' && (
        <select 
          value={selectedMonth} 
          onChange={e => setSelectedMonth(Number(e.target.value))}
          style={{
            padding: '8px 12px',
            borderRadius: '6px',
            border: '1px solid #ddd',
            backgroundColor: 'white',
            minWidth: '120px'
          }}
        >
          {monthNames.map((m, idx) => (
            <option key={m} value={idx}>{m}</option>
          ))}
        </select>
      )}
      {/* Period selector */}
      <select
        value={period}
        onChange={e => setPeriod(e.target.value)}
        style={{
          padding: '8px 12px',
          borderRadius: '6px',
          border: '1px solid #ddd',
          backgroundColor: 'white',
          minWidth: '120px'
        }}
      >
        <option value="monthly">Monthly</option>
        <option value="yearly">Yearly</option>
      </select>
    </div>
  );
}