import React, { useEffect, useState } from 'react';

const SupportTypeTable = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('yearly');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [barangayList, setBarangayList] = useState([]);
  const [selectedBarangay, setSelectedBarangay] = useState('all');

  // Fetch barangay list
  useEffect(() => {
    fetch('https://harvesttogo.is-great.org/back/get/fetch_barangays.php')
      .then(res => res.json())
      .then(res => {
        if (res.success) {
          setBarangayList(res.barangays || []);
        }
      })
      .catch(err => console.error('Error fetching barangays:', err));
  }, []);

  useEffect(() => {
    // Fetch distributions and aggregate by support type with period filters
    fetch('https://harvesttogo.is-great.org/back/get/get_distributions.php')
      .then(res => res.json())
      .then(res => {
        if (res.success && res.distributions) {
          // Apply period filter similar to ReportsStats
          let fromDate = new Date();
          if (period === 'yearly') {
            fromDate = new Date(selectedYear, 0, 1);
          } else if (period === 'monthly') {
            fromDate = new Date(selectedYear, selectedMonth, 1);
          }

          const filtered = res.distributions.filter(d => {
            const date = new Date(d.date_given);
            const matchesDate = date >= fromDate;
            const matchesBarangay = selectedBarangay === 'all' || d.barangay === selectedBarangay;
            return matchesDate && matchesBarangay;
          });

          // Aggregate quantities by support type
          const agg = {};
          filtered.forEach(d => {
            if (!agg[d.support_type]) agg[d.support_type] = 0;
            agg[d.support_type] += d.quantity;
          });
          // Convert to array
          const result = Object.entries(agg).map(([type, qty]) => ({
            type,
            quantity: Math.round(qty * 100) / 100 // round to 2 decimals
          }));
          setData(result);
        } else {
          setData([]);
        }
        setLoading(false);
      });
  }, [period, selectedYear, selectedMonth, selectedBarangay]);

  return (
    <div style={{
      maxWidth: 600,
      margin: '0 auto',
      background: '#fff',
      borderRadius: 18,
      boxShadow: '0 2px 8px rgba(0,0,0,0.10)',
      padding: '1.5rem 1.2rem 1.2rem 1.2rem',
      minHeight: 180,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
    }}>
      <h3 style={{ 
        width: '100%', 
        textAlign: 'center', 
        color: '#347928', 
        fontWeight: 600, 
        marginBottom: 12,
        paddingBottom: '10px',
        borderBottom: '1.5px solid #e5e7eb'
      }}>Support Type Distribution</h3>
      {/* Filter container */}
      <div style={{ width: '100%', marginBottom: 20 }}>
        {/* Barangay Filter */}
        <div style={{ marginBottom: 16 }}>
          <select
            value={selectedBarangay}
            onChange={(e) => setSelectedBarangay(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px',
              borderRadius: 4,
              border: '1px solid #ddd',
              backgroundColor: '#f8fafc',
              color: '#475569',
              fontSize: '14px',
              height: '40px'
            }}
          >
            <option value="all">All Barangays</option>
            {barangayList.map(barangay => (
              <option key={barangay.id || barangay.name} value={barangay.name}>
                {barangay.name}
              </option>
            ))}
          </select>
        </div>

        {/* Period Filter */}
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: 4,
              border: '1px solid #ddd',
              backgroundColor: 'white',
              color: '#475569',
              fontSize: '14px',
              flex: 1
            }}
          >
            <option value="yearly">Yearly</option>
            <option value="monthly">Monthly</option>
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            style={{
              padding: '8px 12px',
              borderRadius: 4,
              border: '1px solid #ddd',
              backgroundColor: 'white',
              color: '#475569',
              fontSize: '14px',
              flex: 1
            }}
          >
            {[2023, 2024, 2025].map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>

          {period === 'monthly' && (
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              style={{
                padding: '8px 12px',
                borderRadius: 4,
                border: '1px solid #ddd',
                backgroundColor: 'white',
                color: '#475569',
                fontSize: '14px',
                flex: 1
              }}
            >
              {Array.from({ length: 12 }).map((_, i) => (
                <option key={i} value={i}>
                  {new Date(0, i).toLocaleString('en-US', { month: 'long' })}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      {loading ? (
        <div className="loading" style={{ textAlign: 'center', padding: '16px', color: '#64748b' }}>Loading...</div>
      ) : data.length === 0 ? (
        <div className="no-data" style={{ textAlign: 'center', padding: '16px', color: '#64748b' }}>No data</div>
      ) : (
        <ol style={{ width: '100%', padding: 0, margin: 0, listStyle: 'none' }}>
          {data.slice(0, 5).map((row, idx) => (
            <li key={row.type} style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 0',
              borderBottom: idx < data.slice(0, 5).length - 1 ? '1px solid #eee' : 'none',
            }}>
              <span style={{ fontWeight: 600, color: '#347928', marginRight: 10 }}>#{idx + 1}</span>
              <span style={{ flex: 1, fontWeight: 500, color: '#444', marginRight: 10 }}>{row.type}</span>
              <span style={{ fontWeight: 400, color: '#000', minWidth: 70, textAlign: 'right' }}>{row.quantity} distributed</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};

export default SupportTypeTable;