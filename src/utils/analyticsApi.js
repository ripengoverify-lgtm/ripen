// Fetch barangay statistics (used in Analytics.jsx)
export const fetchBarangayStats = async (period, year, month) => {
  try {
    let url = 'https://harvesttogo.is-great.org/back/fetch_barangay_stats.php';
    const params = [];
    if (period) params.push(`period=${period}`);
    if (year) params.push(`year=${year}`);
    if (month !== undefined && month !== null) params.push(`month=${month}`);
    
    if (params.length > 0) {
      url += '?' + params.join('&');
    }
    
    console.log('Fetching from URL:', url);
    
    const response = await fetch(url);
    const responseText = await response.text();
    let responseData;
    
    try {
      responseData = JSON.parse(responseText);
    } catch (parseError) {
      console.error('Failed to parse response as JSON:', responseText);
      throw new Error('Invalid JSON response from server');
    }
    
    if (!response.ok) {
      console.error('Server error response:', responseData);
      throw new Error(`Failed to fetch barangay statistics: ${
        responseData.error || response.statusText
      }`);
    }
    
    // Log debug information if available
    if (responseData.debug) {
      console.log('Debug info:', responseData.debug);
    }
    
    const data = responseData.data || responseData;
    if (!Array.isArray(data)) {
      console.error('Invalid data format:', responseData);
      return [];
    }
    
    return data;
  } catch (error) {
    console.error('Error fetching barangay stats:', error);
    throw error;
  }
};
const API_BASE_URL = 'https://harvesttogo.is-great.org/back';

export const fetchTopFarmers = async (period, year, month, week, dateFrom, dateTo) => {
  try {
    let url = `${API_BASE_URL}/fetch_farmers.php?limit=1000`;
    if (period) url += `&period=${period}`;
    if (year) url += `&year=${year}`;
    if (month !== undefined) url += `&month=${month}`;
    if (week) url += `&week=${week}`;
    if (dateFrom) url += `&date_from=${encodeURIComponent(dateFrom)}`;
    if (dateTo) url += `&date_to=${encodeURIComponent(dateTo)}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Failed to fetch top farmers data');
    }
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching top farmers:', error);
    throw error;
  }
};

export const fetchMonthlyHarvest = async (period, year, month, week, dateFrom, dateTo) => {
  try {
    let url = `${API_BASE_URL}/fetch_farmers.php?group=monthly`;
    if (period) url += `&period=${period}`;
    if (year) url += `&year=${year}`;
    if (month !== undefined) url += `&month=${month}`;
    if (week) url += `&week=${week}`;
    if (dateFrom) url += `&date_from=${encodeURIComponent(dateFrom)}`;
    if (dateTo) url += `&date_to=${encodeURIComponent(dateTo)}`;
    const response = await fetch(url);
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to fetch monthly harvest data');
    }
    if (!Array.isArray(data)) {
      console.error('Invalid data format received:', data);
      return [];
    }
    return data;
  } catch (error) {
    console.error('Error fetching monthly harvest:', error);
    throw error;
  }
};

export const fetchDistributionStats = async (period, year, month, week, dateFrom, dateTo) => {
  try {
    let url = `${API_BASE_URL}/fetch_distributions.php`;
    const params = [];
    if (period) params.push(`period=${period}`);
    if (year) params.push(`year=${year}`);
    if (month !== undefined) params.push(`month=${month}`);
    if (week) params.push(`week=${week}`);
    if (dateFrom) params.push(`date_from=${encodeURIComponent(dateFrom)}`);
    if (dateTo) params.push(`date_to=${encodeURIComponent(dateTo)}`);
    if (params.length > 0) url += '?' + params.join('&');
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Failed to fetch distribution statistics');
    }
    const data = await response.json();
    if (!data || !data.support_types || !data.monthly_support) {
      throw new Error('Invalid distribution data format');
    }
    return data;
  } catch (error) {
    console.error('Error fetching distribution stats:', error);
    throw error;
  }
};