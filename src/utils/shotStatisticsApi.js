// Fetch shot statistics from the backend
export const fetchShotStatistics = async (filters = {}) => {
  try {
    const {
      period = 'yearly',
      selectedYear = new Date().getFullYear(),
      selectedMonth = new Date().getMonth(),
      fruitFilter = 'all',
      barangay
    } = filters;


    // Use standard endpoint and send parameters as GET
    const params = new URLSearchParams({
      period,
      year: selectedYear,
      month: selectedMonth + 1, // JS months are 0-based, PHP expects 1-based
      fruit_filter: fruitFilter
    });
    
    // Add barangay filter if specified
    if (barangay && barangay !== 'all') {
      params.append('barangay', barangay);
    }
    
    const response = await fetch(`https://harvesttogo.is-great.org/back/get/get_shot_statistics.php?${params.toString()}`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.message || 'Failed to fetch shot statistics');
    }

    return data.data;
  } catch (error) {
    console.error('Error fetching shot statistics:', error);
    throw error;
  }
};