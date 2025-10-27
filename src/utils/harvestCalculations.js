export const calculateHarvestStats = (batch, batchSales = {}) => {
  // Ensure we have valid numbers to work with
  const totalWeight = parseFloat(batch.total_weight) || 0;
  const soldWeight = parseFloat(batchSales[batch.name] || 0);
  
  // Calculate remaining weight - this should never be negative
  const remainingWeight = Math.max(0, totalWeight - soldWeight);
  
  // Calculate sold percentage
  const soldPercentage = totalWeight > 0 ? (soldWeight / totalWeight) * 100 : 0;
  
  return {
    total_weight: totalWeight,
    sold_weight: soldWeight,
    remaining_weight: remainingWeight,
    sold_percentage: soldPercentage
  };
};

export const aggregateBarangayStats = (batches, batchSales = {}, users = {}) => {
  const stats = {};
  
  batches.forEach(batch => {
    if (batch.is_harvested !== 1) return; // Skip unharvested batches
    
    const user = users[batch.user_id];
    const barangay = user?.barangay || 'Unknown';
    
    if (!stats[barangay]) {
      stats[barangay] = {
        barangay,
        total_harvest: 0,
        sold_weight: 0,
        remaining_weight: 0,
        batch_count: 0
      };
    }
    
    const batchStats = calculateHarvestStats(batch, batchSales);
    
    stats[barangay].total_harvest += batchStats.total_weight;
    stats[barangay].sold_weight += batchStats.sold_weight;
    stats[barangay].remaining_weight += batchStats.remaining_weight;
    stats[barangay].batch_count += 1;
  });
  
  return Object.values(stats).map(stat => ({
    ...stat,
    sold_percentage: stat.total_harvest > 0 ? 
      (stat.sold_weight / stat.total_harvest) * 100 : 0
  }));
};