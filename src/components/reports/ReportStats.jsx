import React, { useState, useEffect } from 'react';
import {
  Box,
  Text,
  Flex,
  Button,
  Input,
  Select,
  Stack,
  useDisclosure,
  Container,
  Card,
  CardBody
} from '@chakra-ui/react';
import { SearchIcon, CalendarIcon } from '@chakra-ui/icons';
import './Reports.css';
import ReportsFilterModal from './modal/ReportsFilterModal.jsx';
import ReportModal from './modal/ReportModal.jsx';

const ReportStats = () => {
  const [reports, setReports] = useState([]);
  const [filteredReports, setFilteredReports] = useState([]);
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [filters, setFilters] = useState({
    barangay: '',
    issueType: '',
    user: '',
    dateFrom: '',
    dateTo: '',
    status: ''
  });
  const [selectedReport, setSelectedReport] = useState(null);

  // Fetch reports from backend
  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const response = await fetch('https://harvesttogo.is-great.org/back/report/fetch_reports.php');
      if (!response.ok) {
        throw new Error('Failed to fetch reports');
      }
      const data = await response.json();
      setReports(data);
      setFilteredReports(data);
    } catch (error) {
      console.error('Error fetching reports:', error);
    }
  };

  const handleSearch = (e) => {
    const query = e.target.value.toLowerCase();
    setSearchQuery(query);
    applyFilters(filter, query);
  };

  const handleFilterClick = (newFilter) => {
    setFilter(newFilter);
    applyFilters(newFilter, searchQuery);
  };

  const applyFilters = (activeFilter, query) => {
    let filtered = reports;

    // Apply search query
    if (query) {
      filtered = filtered.filter(report => 
        (report.reportedBy?.toLowerCase().includes(query)) ||
        (report.type?.toLowerCase().includes(query)) ||
        (report.barangay?.toLowerCase().includes(query)) ||
        (report.description?.toLowerCase().includes(query))
      );
    }

    // Apply status filter
    if (activeFilter !== 'all') {
      filtered = filtered.filter(report => report.status === activeFilter);
    }

    // Apply advanced filters
    if (filters.barangay) {
      filtered = filtered.filter(report => report.barangay === filters.barangay);
    }
    if (filters.issueType) {
      filtered = filtered.filter(report => report.type === filters.issueType);
    }
    if (filters.user) {
      filtered = filtered.filter(report => 
        report.reportedBy?.toLowerCase().includes(filters.user.toLowerCase())
      );
    }
    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom);
      filtered = filtered.filter(report => {
        const reportDate = new Date(report.date || report.createdAt);
        return reportDate >= fromDate;
      });
    }
    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo);
      // Set to end of day
      toDate.setHours(23, 59, 59, 999);
      filtered = filtered.filter(report => {
        const reportDate = new Date(report.date || report.createdAt);
        return reportDate <= toDate;
      });
    }
    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter(report => report.status === filters.status);
    }

    setFilteredReports(filtered);
  };

  // Update report status
  const updateReportStatus = async (reportId, newStatus, reason = '') => {
    try {
      const response = await fetch('https://harvesttogo.is-great.org/back/report/report_statuses.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          report_id: reportId,
          new_status: newStatus,
          cancellation_reason: reason
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update report status');
      }

      // Reload reports after update
      loadReports();
      setSelectedReport(null);
    } catch (error) {
      console.error('Error updating report status:', error);
    }
  };

  const handleAdvancedFilterSubmit = () => {
    applyFilters(filter, searchQuery);
    onClose();
  };

  const clearFilters = () => {
    setFilters({
      barangay: '',
      issueType: '',
      user: '',
      dateFrom: '',
      dateTo: '',
      status: ''
    });
    setFilter('all');
    setSearchQuery('');
    setFilteredReports(reports);
  };

  const getStatusStyle = (status) => {
    const styles = {
      pending: {
        bg: '#fff3cd',
        color: '#856404',
      },
      ongoing: {
        bg: '#cce5ff',
        color: '#0066cc',
      },
      resolved: {
        bg: '#d4edda',
        color: '#155724',
      },
      cancelled: {
        bg: '#f8d7da',
        color: '#721c24',
      }
    };
    return styles[status] || { bg: 'gray.100', color: 'gray.600' };
  };

  return (
    <Container maxW="container.xl" p={4}>
      {/* Search and Filter Section */}
      <Flex mb={6} gap={4}>
        <Box flex={1} position="relative">
          <Input
            placeholder="Search reports..."
            value={searchQuery}
            onChange={handleSearch}
            pl={10}
            bg="white"
            borderRadius="lg"
            boxShadow="sm"
            _focus={{ boxShadow: 'md' }}
            height="45px"
          />
          <SearchIcon position="absolute" left={3} top="50%" transform="translateY(-50%)" color="gray.400" />
        </Box>
        <Button
          leftIcon={<CalendarIcon />}
          onClick={onOpen}
          bg="#347928"
          color="white"
          _hover={{ bg: '#2a6320' }}
          height="45px"
          px={6}
          borderRadius="lg"
        >
          Filter
        </Button>
      </Flex>

      {/* Tab-like Filter Buttons */}
      <Flex mb={6} gap={2}>
        {['all', 'pending', 'ongoing', 'resolved', 'cancelled'].map((status) => (
          <Button
            key={status}
            variant={filter === status ? 'solid' : 'outline'}
            bg={filter === status ? '#347928' : 'white'}
            color={filter === status ? 'white' : 'gray.600'}
            borderColor={filter === status ? '#347928' : 'gray.200'}
            _hover={{
              bg: filter === status ? '#2a6320' : 'gray.50',
            }}
            onClick={() => handleFilterClick(status)}
            borderRadius="md"
            px={6}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </Button>
        ))}
      </Flex>

      {/* Reports Table */}
      <Card variant="outline" borderRadius="lg" boxShadow="sm" overflow="hidden">
        <CardBody p={0}>
          <Box overflowX="auto">
            <table className="reports-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Reported By</th>
                  <th>Type</th>
                  <th>Barangay</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Media</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((report) => (
                  <tr 
                    key={report.id}
                    onClick={() => setSelectedReport(report)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>#{report.id}</td>
                    <td>{report.reportedBy}</td>
                    <td>{report.type}</td>
                    <td>{report.barangay}</td>
                    <td>{new Date(report.date || report.createdAt).toLocaleDateString()}</td>
                    <td>
                      <span
                        className={`status-badge ${report.status}`}
                      >
                        {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
                      </span>
                    </td>
                    <td>{report.media && (Array.isArray(report.media) ? report.media.length > 0 : report.media) ? '📷 Image' : 'No image'}</td>
                    <td>{report.description || report.remarks}</td>
                  </tr>
                ))}
                {filteredReports.length === 0 && (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '2rem' }}>
                      No reports found matching the current filters
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Box>
        </CardBody>
      </Card>

      {/* Report Detail Modal */}
      {selectedReport && (
        <ReportModal
          report={selectedReport}
          onClose={() => setSelectedReport(null)}
          onStatusUpdate={updateReportStatus}
        />
      )}

      {/* Advanced Filter Modal */}
      <ReportsFilterModal
        show={isOpen}
        currentFilters={filters}
        onApply={(newFilters) => {
          setFilters(newFilters);
          handleAdvancedFilterSubmit();
        }}
        onClear={clearFilters}
        onClose={onClose}
      />
    </Container>
  );
};

export default ReportStats;