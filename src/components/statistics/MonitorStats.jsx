

import React, { useState, useEffect } from 'react';
import { FaSearch, FaCrown, FaUser, FaBox, FaChartBar, FaChevronDown, FaChevronUp, FaTimes } from 'react-icons/fa';
import { BarangayBarChart, PersonBarChart, SupportTypePieChart } from './MonitorStatsChart';
import './Monitor.css';

const MonitorStats = ({ period: externalPeriod, selectedYear: externalYear, selectedMonth: externalMonth }) => {

  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [period, setPeriod] = useState('yearly');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedBarangay, setSelectedBarangay] = useState('all');
  const [barangayList, setBarangayList] = useState([]);

  // Sync from parent (Monitor) if external props are provided
  useEffect(() => {
    if (externalPeriod) setPeriod(externalPeriod);
  }, [externalPeriod]);
  useEffect(() => {
    if (typeof externalYear === 'number') setSelectedYear(externalYear);
  }, [externalYear]);
  useEffect(() => {
    if (typeof externalMonth === 'number') setSelectedMonth(externalMonth);
  }, [externalMonth]);
  const [expanded, setExpanded] = useState({
    barangay: false,
    person: false,
    support: false
  });
  const [modal, setModal] = useState({ open: false, type: null });
  const [stats, setStats] = useState({
    barangayRanking: [],
    personRanking: [],
    supportTypeRanking: [],  
    supportTypeTotals: [],
    totalAmount: 0,
    topSupportType: null
  });
  const [allData, setAllData] = useState([]);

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

  // Fetch all data once
  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      try {
        const res = await fetch('https://harvesttogo.is-great.org/back/get/get_distributions.php');
        const data = await res.json();
        if (!data.success) throw new Error('Failed to fetch distributions');
        const distributions = data.distributions || [];
        setAllData(distributions);
        
        // Extract unique barangays
        const uniqueBarangays = [...new Set(distributions.map(d => d.barangay))].sort();
        setBarangayList(uniqueBarangays);
      } catch (err) {
        setAllData([]);
        setBarangayList([]);
      }
      setLoading(false);
    };
    fetchStats();
  }, []);

  // Compute stats based on allData, search, and period
  useEffect(() => {
    if (!allData.length) {
      setStats({
        barangayRanking: [],
        personRanking: [],
        supportTypeRanking: [],
        supportTypeTotals: [],
        totalAmount: 0,
        topSupportType: null
      });
      return;
    }

    // First, apply barangay filter if selected
    let filteredByBarangay = selectedBarangay === 'all' 
      ? allData 
      : allData.filter(d => d.barangay === selectedBarangay);

    // Then apply period filter
    let filtered = filteredByBarangay.filter(d => {
      const date = new Date(d.date_given);
      let fromDate = new Date();
      if (period === 'yearly') {
        fromDate = new Date(selectedYear, 0, 1);
      } else if (period === 'monthly') {
        fromDate = new Date(selectedYear, selectedMonth, 1);
      }
      const matchesDate = date >= fromDate;
      const s = search.toLowerCase();
      return matchesDate && (
        d.barangay.toLowerCase().includes(s) ||
        d.given_by.toLowerCase().includes(s) ||
        d.support_type.toLowerCase().includes(s)
      );
    });

    // Filter by period (yearly/monthly) similar to ReportsStats
    let fromDate = new Date();
    if (period === 'yearly') {
      fromDate = new Date(selectedYear, 0, 1);
    } else if (period === 'monthly') {
      fromDate = new Date(selectedYear, selectedMonth, 1);
    }
    const periodData = filtered.filter(d => {
      const date = new Date(d.date_given);
      return date >= fromDate;
    });

    // --- Barangay Ranking: by unique farmers per barangay ---
    const barangayFarmerMap = {};
    periodData.forEach(d => {
      if (!barangayFarmerMap[d.barangay]) barangayFarmerMap[d.barangay] = new Set();
      barangayFarmerMap[d.barangay].add(d.user_id);
    });
    const barangayRanking = Object.entries(barangayFarmerMap)
      .map(([barangay, farmersSet]) => ({ barangay, farmers: farmersSet.size }))
      .sort((a, b) => b.farmers - a.farmers);

    // --- Person Ranking: by most "given by" ---
    const personMap = {};
    periodData.forEach(d => {
      const name = d.given_by || 'Unknown';
      if (!personMap[name]) personMap[name] = 0;
      personMap[name] += 1;
    });
    const personRanking = Object.entries(personMap)
      .map(([name, given]) => ({ name, given }))
      .sort((a, b) => b.given - a.given);

    // --- Support Type Ranking: sum quantity, count users ---
    const supportTypeMap = {};
    const supportTypeUserMap = {};
    periodData.forEach(d => {
      const type = d.support_type || 'Unknown';
      if (!supportTypeMap[type]) supportTypeMap[type] = 0;
      supportTypeMap[type] += d.quantity;
      if (!supportTypeUserMap[type]) supportTypeUserMap[type] = new Set();
      supportTypeUserMap[type].add(d.user_id);
    });
    const supportTypeRanking = Object.entries(supportTypeMap)
      .map(([type, total]) => ({
        type,
        total: Math.round(total),
        users: supportTypeUserMap[type] ? supportTypeUserMap[type].size : 0
      }))
      .sort((a, b) => b.total - a.total);

    // --- Support Type Totals for the period (for the total amount card) ---
    let totalAmount = 0;
    let topSupportType = null;
    if (supportTypeRanking.length) {
      topSupportType = supportTypeRanking[0];
      totalAmount = topSupportType.total;
    }

    setStats({
      barangayRanking,
      personRanking,
      supportTypeRanking,
      supportTypeTotals: supportTypeRanking,
      totalAmount,
      topSupportType
    });
  }, [allData, search, period, selectedYear, selectedMonth, selectedBarangay]);

  // Build period control selectors (mirroring ReportsStats)

  return (
    <div>
      {/* Monitor Statistics Section */}
      <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1rem' }}>Monitor Statistics</h2>

      {/* Barangay Filter - Positioned at the top */}
      <div style={{ marginBottom: '1rem' }}>
        <select
          value={selectedBarangay}
          onChange={(e) => setSelectedBarangay(e.target.value)}
          style={{
            padding: '8px 16px',
            borderRadius: 8,
            fontSize: 16,
            width: '100%',
            border: '1px solid #ddd',
            marginBottom: '1rem'
          }}
        >
          <option value="all">All Barangays</option>
          {barangayList.map(barangay => (
            <option key={barangay} value={barangay}>{barangay}</option>
          ))}
        </select>
      </div>

      {/* Period Filters */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          style={{
            padding: '8px 16px',
            borderRadius: 8,
            fontSize: 16,
            flex: 1,
            border: '1px solid #ddd'
          }}
        >
          <option value="yearly">Yearly</option>
          <option value="monthly">Monthly</option>
        </select>

        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(Number(e.target.value))}
          style={{
            padding: '8px 16px',
            borderRadius: 8,
            fontSize: 16,
            flex: 1,
            border: '1px solid #ddd'
          }}
        >
          {[2023, 2024, 2025].map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>
      
      {/* Search Bar */}
      <div className="filter-bar" style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div className="search-container" style={{ flex: 1 }}>
          <span className="search-icon">
            <FaSearch />
          </span>
          <input
            type="text"
            className="search-input"
            placeholder="Search Monitor Statistics..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: '2.5rem' }}
          />
        </div>
        <button
          className="filter-btn primary"
          style={{ padding: '0.7rem 1.5rem', borderRadius: 8, fontWeight: 500, fontSize: '1rem', background: 'var(--accent-green, #347928)', color: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}
          onClick={() => setModal({ open: true, type: 'filter' })}
        >
          <FaSearch style={{ marginRight: 6 }} /> Filter
        </button>
      </div>
      {loading ? (
        <div className="loading">Loading monitor statistics...</div>
      ) : (
        <div className="monitor-stats-grid">
          {/* Top Support Type Card */}
          <div className="monitor-stats-section highlight-card" style={{ minHeight: 260, display: 'flex', flexDirection: 'column' }}>
            <div style={{ marginBottom: '1rem' }}>
            </div>
            <h3 style={{ width: '100%', textAlign: 'center' }}><FaChartBar style={{ color: '#38bdf8', marginRight: 8 }} /> Top Support Type for {period.charAt(0).toUpperCase() + period.slice(1)}</h3>
            {stats.topSupportType ? (
              <div className="monitor-totals" style={{ alignItems: 'center' }}>
                <div style={{ fontWeight: 600, fontSize: '1.3em', color: '#2563eb', marginBottom: 4 }}>{stats.topSupportType.type}</div>
                <div style={{ fontSize: '1.1em', marginTop: 4 }}>Total Given: <span className="rank-value">{stats.topSupportType.total}</span></div>
                <div style={{ fontSize: '0.95em', color: '#64748b' }}>Recipients: {stats.topSupportType.users}</div>
              </div>
            ) : <div className="rank-value">No data for this period.</div>}
          </div>

          {/* Support Type Distribution (Card-style list, matches Top cards) */}
          <div className="monitor-stats-section" style={{ minHeight: 260, display: 'flex', flexDirection: 'column' }}>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: '#4b5563', fontWeight: '500' }}>Filter by Barangay</label>
              <select
                value={selectedBarangay}
                onChange={(e) => setSelectedBarangay(e.target.value)}
                style={{
                  padding: '0.5rem',
                  borderRadius: '4px',
                  border: '1px solid #ddd',
                  width: '100%'
                }}
              >
                <option value="all">All Barangays</option>
                {barangayList.map((barangay) => (
                  <option key={barangay} value={barangay}>{barangay}</option>
                ))}
              </select>
            </div>
            <div className="section-header" style={{ marginBottom: 8, cursor: 'pointer', justifyContent: 'space-between' }} onClick={() => setModal({ open: true, type: 'support' })}>
              <span><FaBox style={{ color: '#f87171', marginRight: 8 }} /> Support Type Distribution</span>
              <span style={{ color: '#2563eb', fontSize: 14, fontWeight: 500, cursor: 'pointer' }}>Show All</span>
            </div>
            {stats.supportTypeRanking.slice(0, 5).length > 0 ? (
              <ol style={{ width: '100%', padding: 0, margin: 0, listStyle: 'none' }}>
                {stats.supportTypeRanking.slice(0, 5).map((type, idx) => (
                  <li
                    key={type.type}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 0',
                      borderBottom: idx < stats.supportTypeRanking.slice(0, 5).length - 1 ? '1px solid #eee' : 'none'
                    }}
                  >
                    <span style={{ fontWeight: 600, color: '#347928', marginRight: 10 }}>#{idx + 1}</span>
                    <span style={{ flex: 1, fontWeight: 500, color: '#444', marginRight: 10 }}>{type.type}</span>
                    <span style={{ fontWeight: 600, color: '#2563eb', minWidth: 90, textAlign: 'right' }}>{type.total}</span>
                    <span style={{ color: '#94a3b8', marginLeft: 6 }}>distributed</span>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="no-data" style={{ textAlign: 'center', padding: '16px', color: '#64748b' }}>No support type data available for this period.</div>
            )}
          </div>

          {/* Barangay Ranking Card with Chart */}
          <div className="monitor-stats-section" style={{ minHeight: 260, display: 'flex', flexDirection: 'column' }}>
            <div className="section-header" style={{ marginBottom: 8, cursor: 'pointer', justifyContent: 'space-between' }} onClick={() => setModal({ open: true, type: 'barangay' })}>
              <span><FaCrown style={{ color: '#fbbf24', marginRight: 8 }} /> Most Farmers by Barangay</span>
              <span style={{ color: '#2563eb', fontSize: 14, fontWeight: 500, cursor: 'pointer' }}>Show All</span>
            </div>
            <BarangayBarChart data={stats.barangayRanking.slice(0, 5)} onBarClick={b => setSearch(b.barangay)} />
          </div>

          {/* Person Ranking Card with Chart */}
          <div className="monitor-stats-section" style={{ minHeight: 260, display: 'flex', flexDirection: 'column' }}>
            <div className="section-header" style={{ marginBottom: 8, cursor: 'pointer', justifyContent: 'space-between' }} onClick={() => setModal({ open: true, type: 'person' })}>
              <span><FaUser style={{ color: '#34d399', marginRight: 8 }} /> Most Given By (Person)</span>
              <span style={{ color: '#2563eb', fontSize: 14, fontWeight: 500, cursor: 'pointer' }}>Show All</span>
            </div>
            <PersonBarChart data={stats.personRanking.slice(0, 5)} onBarClick={p => setSearch(p.name)} />
          </div>

          {/* Removed duplicate Support Type Distribution card (now consolidated above) */}
        </div>
      )}

      {/* Modal for full lists and filter */}
      {modal.open && (
        <div className="modal-overlay" style={{ zIndex: 1000 }}>
          <div className="modal-content" style={{ maxWidth: 480, background: '#fff', borderRadius: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.18)', padding: 32, position: 'relative', minHeight: 0 }}>
            {modal.type === 'filter' && (
              <>
                <h3 style={{ marginBottom: 16, textAlign: 'center', color: 'var(--accent-green, #347928)' }}><FaSearch style={{ color: 'var(--accent-green, #347928)', marginRight: 8 }} /> Filter Monitor Statistics</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 18, minHeight: 0 }}>
                  <label style={{ fontWeight: 500, marginBottom: 4 }}>Barangay:</label>
                  <select
                    value={selectedBarangay}
                    onChange={e => setSelectedBarangay(e.target.value)}
                    style={{ 
                      marginBottom: 8, 
                      padding: '8px', 
                      borderRadius: '4px', 
                      border: '1px solid #ccc',
                      width: '100%'
                    }}
                  >
                    <option value="all">All Barangays</option>
                    {barangayList.map(barangay => (
                      <option key={barangay} value={barangay}>{barangay}</option>
                    ))}
                  </select>
                  <label style={{ fontWeight: 500, marginBottom: 4 }}>Period:</label>
                  <select
                    className="period-select"
                    value={period}
                    onChange={e => setPeriod(e.target.value)}
                    style={{ marginBottom: 8 }}
                  >
                    <option value="yearly">Yearly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                  {period === 'monthly' && (
                    <>
                      <label style={{ fontWeight: 500, marginBottom: 4 }}>Month:</label>
                      <select value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))} style={{ marginBottom: 8 }}>
                        {Array.from({ length: 12 }).map((_, i) => <option key={i} value={i}>{new Date(0, i).toLocaleString('en-US', { month: 'long' })}</option>)}
                      </select>
                    </>
                  )}
                  <label style={{ fontWeight: 500, marginBottom: 4 }}>Year:</label>
                  <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} style={{ marginBottom: 8 }}>
                    {[2023, 2024, 2025].map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                  <div style={{ display: 'flex', gap: 12, marginTop: 18, justifyContent: 'flex-end' }}>
                    <button
                      className="filter-btn secondary"
                      style={{ borderRadius: 8, fontWeight: 500, fontSize: '1rem', background: '#fff', color: 'var(--accent-green, #347928)', border: '1.5px solid var(--accent-green, #347928)', cursor: 'pointer', padding: '0.7rem 1.5rem' }}
                      onClick={() => setModal({ open: false, type: null })}
                    >Close</button>
                    <button
                      className="filter-btn primary"
                      style={{ borderRadius: 8, fontWeight: 500, fontSize: '1rem', background: 'var(--accent-green, #347928)', color: '#fff', border: 'none', cursor: 'pointer', padding: '0.7rem 1.5rem' }}
                      onClick={() => setModal({ open: false, type: null })}
                    >Apply</button>
                  </div>
                </div>
              </>
            )}
            {modal.type === 'barangay' && (
              <>
                <h3 style={{ marginBottom: 16, textAlign: 'center' }}><FaCrown style={{ color: '#fbbf24', marginRight: 8 }} /> All Barangays</h3>
                <BarangayBarChart data={stats.barangayRanking} onBarClick={b => { setSearch(b.barangay); setModal({ open: false, type: null }); }} />
              </>
            )}
            {modal.type === 'person' && (
              <>
                <h3 style={{ marginBottom: 16, textAlign: 'center' }}><FaUser style={{ color: '#34d399', marginRight: 8 }} /> All Persons</h3>
                <PersonBarChart data={stats.personRanking} onBarClick={p => { setSearch(p.name); setModal({ open: false, type: null }); }} />
              </>
            )}
            {modal.type === 'support' && (
              <>
                <h3 style={{ marginBottom: 16, textAlign: 'center' }}><FaBox style={{ color: '#f87171', marginRight: 8 }} /> All Support Types</h3>
                <SupportTypePieChart data={stats.supportTypeRanking} onSliceClick={s => { setSearch(s.type); setModal({ open: false, type: null }); }} />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MonitorStats;
