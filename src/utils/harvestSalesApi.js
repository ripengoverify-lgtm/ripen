/**
 * Fetch harvest sales statistics using get_userharvest_enhanced.php
 * @param {object} params - Query parameters
 * @param {number} params.year - Year to fetch data for
 * @param {number} [params.month] - Month to fetch data for (1-12)
 * @param {number} [params.fruit] - Fruit ID to filter by
 * @returns {Promise<object>} Object with success, stats array, and meta data
 */
export const getHarvestSalesStats = async (params = {}) => {
  try {
    console.log('Fetching harvest sales stats with params:', params);
    
    const queryParams = new URLSearchParams();
    // Add year/month filters
    if (params.year) queryParams.append('year', params.year);
    if (params.month) queryParams.append('month', params.month);
    
    // Add fruit filter
    if (params.fruit) queryParams.append('fruit_id', params.fruit);
    
    // Add barangay filter
    if (params.barangay && params.barangay !== 'all') {
      queryParams.append('barangay', params.barangay);
    }
    
    console.log('Querying with params:', { queryParams: queryParams.toString() });
    
    // Use get_harvest_sales.php which returns REAL sold/unpurchased data (same as Flutter)
    const salesUrl = `https://harvesttogo.is-great.org/back/get/get_harvest_sales.php${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    
    console.log('Fetching from URL:', salesUrl);
    
    const requestOptions = {
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      credentials: 'include'
    };

    const salesResponse = await fetch(salesUrl, requestOptions).then(res => res.json());
    
    console.log('📊 Sales API Response:', salesResponse);
    
    if (!salesResponse.success || !Array.isArray(salesResponse.data)) {
      console.error('❌ Sales API Error:', salesResponse.message || 'No data returned');
      return {
        success: false,
        stats: [],
        meta: { 
          total_barangays: 0, 
          total_harvest: 0, 
          total_sold: 0,
          message: salesResponse.message || 'No data available'
        }
      };
    }
    
    const salesData = salesResponse.data;
    console.log(`✅ Fetched ${salesData.length} sales records`);
    console.log('📋 Sample sales record:', salesData[0]);

    // The API already returns properly formatted data with:
    // - barangay
    // - total_harvest
    // - sold_weight
    // - unpurchased_weight (or remaining_weight)
    // - sold_percentage
    // - batch_count
    // - fruit_types
    const stats = salesData.map(item => ({
      barangay: item.barangay || 'Unknown',
      total_harvest: parseFloat(item.total_harvest || 0),
      sold_weight: parseFloat(item.sold_weight || 0),
      remaining_weight: parseFloat(item.unpurchased_weight || item.remaining_weight || 0),
      sold_percentage: parseFloat(item.sold_percentage || 0),
      batch_count: parseInt(item.batch_count || 0),
      fruit_types: item.fruit_types || item.fruit_type || 'All'
    })).filter(stat => stat.total_harvest > 0);
    
    console.log('📊 Final barangay stats:', stats);
    
    return {
      success: true,
      stats,
      meta: {
        total_barangays: stats.length,
        total_harvest: stats.reduce((sum, s) => sum + s.total_harvest, 0),
        total_sold: stats.reduce((sum, s) => sum + s.sold_weight, 0)
      }
    };
  } catch (error) {
    console.error('Error fetching harvest sales stats:', error);
    return {
      success: false,
      stats: [],
      meta: { error: error.message }
    };
  }
};
