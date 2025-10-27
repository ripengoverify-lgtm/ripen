// API utilities for statistics data fetching
import axios from 'axios';

// Base configuration
const API_BASE_URL = '/back';

// Helper function to format date ranges for API requests
const formatDateRange = (startDate, endDate) => {
  return {
    start_date: startDate.toISOString().split('T')[0],
    end_date: endDate.toISOString().split('T')[0],
  };
};

// Function to transform barangay data to match the expected format
const transformBarangayData = (data) => {
  return {
    rankings: data.map(item => ({
      name: item.barangay,
      value: parseFloat(item.total_harvest),
      farmers: parseInt(item.active_farmers),
      topFruit: item.top_fruit
    })),
    total: data.reduce((acc, item) => acc + parseFloat(item.total_harvest), 0),
    growth: 0 // Calculated in the backend
  };
};

// Function to transform farmer data to match the expected format
const transformFarmerData = (data) => {
  return data.map(item => ({
    name: item.farmer_name,
    value: parseFloat(item.harvest_kg),
    barangay: item.barangay,
    farm: item.farm_name
  }));
};

export const statisticsApi = {
  // Harvest Rankings Data
  async getHarvestRankings(dateRange) {
    try {
      const { start_date, end_date } = formatDateRange(dateRange.startDate, dateRange.endDate);
      const response = await axios.get(`${API_BASE_URL}/fetch_barangays.php`, {
        params: {
          sort: 'high',
          top: 10,
          start_date,
          end_date
        }
      });
      return transformBarangayData(response.data);
    } catch (error) {
      console.error('Error fetching harvest rankings:', error);
      throw error;
    }
  },

  // Reports Statistics Data
  async getReportsStatistics(dateRange) {
    try {
      const { start_date, end_date } = formatDateRange(dateRange.startDate, dateRange.endDate);
      const response = await axios.get(`${API_BASE_URL}/report/statistics.php`, {
        params: {
          from: start_date,
          to: end_date,
          interval: 'day'
        }
      });
      return {
        total: response.data.total,
        resolved: response.data.resolved,
        pending: response.data.pending,
        timeline: response.data.trend.map(item => ({
          date: item.label,
          value: item.total
        })),
        types: response.data.types.map(item => ({
          name: item.type,
          value: item.count
        }))
      };
    } catch (error) {
      console.error('Error fetching reports statistics:', error);
      throw error;
    }
  },

  // System Monitoring Data
  async getSystemMonitoring() {
    try {
      const response = await axios.get(`${API_BASE_URL}/dashboard_ranking.php`);
      return {
        activity: response.data.activity || [],
        performance: response.data.performance || [],
        uptime: response.data.uptime || 99.9,
        errorRate: response.data.errorRate || 0.1,
        activeSessions: response.data.activeSessions || 0
      };
    } catch (error) {
      console.error('Error fetching system monitoring data:', error);
      throw error;
    }
  },

  // Analytics Data
  async getAnalytics(params) {
    try {
      const { start_date, end_date } = formatDateRange(params.dateRange.startDate, params.dateRange.endDate);
      const [monthlyResponse, yearlyResponse, farmResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/fetch_monthly.php`),
        axios.get(`${API_BASE_URL}/fetch_yearly.php`),
        axios.get(`${API_BASE_URL}/fetch_farm.php`)
      ]);

      const monthlyData = monthlyResponse.data;
      const yearlyData = yearlyResponse.data;
      const farmData = farmResponse.data;

      return {
        byType: monthlyData.map(item => ({
          name: item.fruit_name,
          value: parseFloat(item.total_harvest)
        })),
        timeline: yearlyData.map(item => ({
          date: item.year,
          value: parseFloat(item.total_harvest)
        })),
        stats: {
          total_farms: parseInt(farmData.farm_count),
          total_harvest: monthlyData.reduce((acc, item) => acc + parseFloat(item.total_harvest), 0),
          active_barangays: monthlyData.length,
          growth_rate: calculateGrowthRate(yearlyData)
        }
      };
    } catch (error) {
      console.error('Error fetching analytics data:', error);
      throw error;
    }
  },

  // Helper function to calculate growth rate
  calculateGrowthRate(yearlyData) {
    if (yearlyData.length < 2) return 0;
    const sorted = [...yearlyData].sort((a, b) => a.year - b.year);
    const current = parseFloat(sorted[sorted.length - 1].total_harvest);
    const previous = parseFloat(sorted[sorted.length - 2].total_harvest);
    return previous ? ((current - previous) / previous) * 100 : 0;
  },

  // Get all statistics data in parallel
  async getAllStatistics(dateRange) {
    try {
      const [harvestData, reportsData, monitorData, analyticsData] = await Promise.all([
        this.getHarvestRankings(dateRange),
        this.getReportsStatistics(dateRange),
        this.getSystemMonitoring(),
        this.getAnalytics({ dateRange })
      ]);

      return {
        harvestData,
        reportsData,
        monitorData,
        analyticsData
      };
    } catch (error) {
      console.error('Error fetching all statistics:', error);
      throw error;
    }
  }
};