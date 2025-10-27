// API utility functions for better error handling

// Define the base URL for your API server
const BACKEND_URL = '/back';

/**
 * Enhanced fetch function with better error handling
 * @param {string} url - The API endpoint URL
 * @param {object} options - Fetch options
 * @returns {Promise} - Promise that resolves to parsed JSON or rejects with error
 */
export const apiRequest = async (url, options = {}) => {
  try {
    // Only prepend BACKEND_URL if the URL doesn't already start with it
    // This prevents double /back/back/ when using getBackendUrl
    let fullUrl = url;
    if (url.startsWith('/') && !url.startsWith(BACKEND_URL)) {
      fullUrl = `${BACKEND_URL}${url}`;
    }
    
    const response = await fetch(fullUrl, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      credentials: 'include', // This is important for handling sessions
    });

    // Check if the response is ok
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    // Check if the response is JSON
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text();
      console.error('Non-JSON response:', text);
      throw new Error('Server returned non-JSON response. This usually indicates a PHP error.');
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('API Request failed:', error);
    throw error;
  }
};

/**
 * Safe API call that returns default data on error
 * @param {string} url - The API endpoint URL
 * @param {any} defaultValue - Default value to return on error
 * @param {object} options - Fetch options
 * @returns {Promise} - Promise that always resolves
 */
export const safeApiRequest = async (url, defaultValue = null, options = {}) => {
  try {
    return await apiRequest(url, options);
  } catch (error) {
    console.warn(`API call to ${url} failed, using default value:`, error.message);
    return defaultValue;
  }
};

/**
 * Get backend URL
 * @param {string} endpoint - The endpoint path
 * @returns {string} - Complete URL
 */
export const getBackendUrl = (endpoint) => {
  return `${BACKEND_URL}/${endpoint}`;
};

/**
 * Fetch users with error handling
 * @returns {Promise} - Promise that resolves to users array or empty array
 */
export const fetchUsers = async () => {
  const data = await safeApiRequest(
    getBackendUrl('fetch_all.php'),
    { status: 'error', users: [] }
  );
  
  if (data.status === 'success' && Array.isArray(data.users)) {
    return data.users;
  }
  return [];
};

/**
 * Fetch tips stats with error handling
 * @returns {Promise} - Promise that resolves to tips stats or default values
 */
export const fetchTipsStats = async () => {
  const data = await safeApiRequest(
    getBackendUrl('fetch_tips_stats.php'),
    { status: 'error', published: 0, drafts: 0 }
  );
  
  if (data.status === 'success') {
    return {
      published: data.published ?? 0,
      drafts: data.drafts ?? 0
    };
  }
  return { published: 0, drafts: 0 };
};

/**
 * Fetch reports with error handling
 * @param {string} tab - The report tab (optional)
 * @returns {Promise} - Promise that resolves to reports array or empty array
 */
export const fetchReports = async (tab = '') => {
  const url = tab 
    ? getBackendUrl(`report/fetch_reports.php?tab=${tab}`)
    : getBackendUrl('report/fetch_reports.php');
    
  const data = await safeApiRequest(url, { success: false, reports: [] });
  
  if (data.success && Array.isArray(data.reports)) {
    return data.reports;
  }
  return [];
};

/**
 * Fetch total farm count from backend
 * @returns {Promise<number>} - Promise that resolves to farm count (number)
 */
export const fetchFarmCount = async () => {
  const data = await safeApiRequest(
    getBackendUrl('get/fetch_farm.php'),
    { farm_count: 0 }
  );

  if (data && (typeof data.farm_count !== 'undefined' || typeof data.farm_count === 'number')) {
    return Number(data.farm_count ?? 0);
  }
  return 0;
};

/**
 * Fetch statistics with error handling
 * @param {string} queryParam - Query parameter (e.g., 'barangay_top=3')
 * @returns {Promise} - Promise that resolves to stats data or empty object
 */
export const fetchStatistics = async (queryParam = '') => {
  const url = queryParam 
    ? getBackendUrl(`fetch_statistics.php?${queryParam}`)
    : getBackendUrl('fetch_statistics.php');
    
  return await safeApiRequest(url, {});
};

/**
 * Fetch tips data with error handling
 * @param {string} queryParam - Query parameter (optional)
 * @returns {Promise} - Promise that resolves to tips data or empty object
 */
export const fetchTipsData = async (queryParam = '') => {
  const url = queryParam 
    ? getBackendUrl(`get/get_tips.php?${queryParam}`)
    : getBackendUrl('get/get_tips.php');
    
  return await safeApiRequest(url, { success: false, tips: [] });
};

/**
 * Fetch distributions data with error handling
 * @returns {Promise} - Promise that resolves to distributions data or empty object
 */
export const fetchDistributions = async () => {
  return await safeApiRequest(
    getBackendUrl('get/get_distributions.php'),
    { success: false, distributions: [] }
  );
};

/**
 * Fetch given by options with error handling
 * @returns {Promise} - Promise that resolves to given by data or empty object
 */
export const fetchGivenByOptions = async () => {
  return await safeApiRequest(
    getBackendUrl('get/get_givenby.php'),
    { success: false, givenby: [] }
  );
};

/**
 * Fetch items with error handling
 * @returns {Promise} - Promise that resolves to items data or empty object
 */
export const fetchItems = async () => {
  return await safeApiRequest(
    getBackendUrl('get/get_items.php'),
    { success: false, items: [] }
  );
};
