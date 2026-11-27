'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Image from 'next/image';
import {
  Box,
  Typography,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  CircularProgress,
  Chip,
  Grid,
  Tooltip,
} from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';
import FilterAltIcon from '@mui/icons-material/FilterAlt';
import PrintIcon from '@mui/icons-material/Print';
import TableViewIcon from '@mui/icons-material/TableView';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import RefreshIcon from '@mui/icons-material/Refresh';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';

import { exportToExcel, exportToPdf, ReportData } from '@/lib/reports/exportUtils';

export default function ReportsPage() {
  // Filter States
  const [selectedStation, setSelectedStation] = useState<string>('ALL');
  const [selectedItem, setSelectedItem] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('2026-01-01');
  const [endDate, setEndDate] = useState<string>('2026-12-31');

  // Loaded Options
  const [stations, setStations] = useState<Array<{ id: string; code: string; name: string }>>([]);
  const [kitItems, setKitItems] = useState<Array<{ id: string; itemCode: string; name: string }>>([]);

  // Report Data
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [extracting, setExtracting] = useState<boolean>(false);

  // Load initial dropdown filter options and default report
  const fetchReport = useCallback(
    async (stId = selectedStation, itId = selectedItem, sDate = startDate, eDate = endDate) => {
      setExtracting(true);
      try {
        const query = new URLSearchParams({
          stationId: stId,
          itemId: itId,
          startDate: sDate,
          endDate: eDate,
        });

        const res = await fetch(`/api/reports/summary?${query.toString()}`);
        const data = await res.json();

        if (data.success) {
          setReportData(data);
          if (data.stations) setStations(data.stations);
          if (data.kitItems) setKitItems(data.kitItems);
        }
      } catch (err) {
        console.error('Failed to extract inventory summary report:', err);
      } finally {
        setExtracting(false);
        setLoading(false);
      }
    },
    [selectedStation, selectedItem, startDate, endDate]
  );

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  // Quick Period Presets
  const applyPreset = (preset: 'FY2026' | 'LAST90' | 'LAST30' | 'YTD' | 'ALL') => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    let start = '2026-01-01';
    let end = '2026-12-31';

    if (preset === 'FY2026') {
      start = '2026-01-01';
      end = '2026-12-31';
    } else if (preset === 'LAST90') {
      const d = new Date(today);
      d.setDate(d.getDate() - 90);
      start = d.toISOString().split('T')[0];
      end = todayStr;
    } else if (preset === 'LAST30') {
      const d = new Date(today);
      d.setDate(d.getDate() - 30);
      start = d.toISOString().split('T')[0];
      end = todayStr;
    } else if (preset === 'YTD') {
      start = `${today.getFullYear()}-01-01`;
      end = todayStr;
    } else if (preset === 'ALL') {
      start = '2020-01-01';
      end = '2030-12-31';
    }

    setStartDate(start);
    setEndDate(end);
    fetchReport(selectedStation, selectedItem, start, end);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportExcel = () => {
    if (!reportData) return;
    exportToExcel(reportData);
  };

  const handleExportPdf = () => {
    if (!reportData) return;
    exportToPdf(reportData);
  };

  const metadata = reportData?.metadata;
  const rows = reportData?.rows || [];
  const kpis = metadata?.kpis;

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'FULLY_FULFILLED':
        return (
          <Chip
            icon={<CheckCircleIcon sx={{ fontSize: '0.9rem !important' }} />}
            label="Fully Fulfilled"
            size="small"
            sx={{
              borderRadius: 0,
              bgcolor: 'rgba(30, 86, 49, 0.12)',
              color: '#1e5631',
              fontWeight: 800,
              fontSize: '0.68rem',
            }}
          />
        );
      case 'PARTIALLY_FULFILLED':
        return (
          <Chip
            icon={<WarningAmberIcon sx={{ fontSize: '0.9rem !important' }} />}
            label="Partially Fulfilled"
            size="small"
            sx={{
              borderRadius: 0,
              bgcolor: 'rgba(217, 119, 6, 0.12)',
              color: '#d97706',
              fontWeight: 800,
              fontSize: '0.68rem',
            }}
          />
        );
      case 'DEFICIENT_PENDING':
        return (
          <Chip
            icon={<ErrorOutlineIcon sx={{ fontSize: '0.9rem !important' }} />}
            label="Deficient (Pending HQ)"
            size="small"
            sx={{
              borderRadius: 0,
              bgcolor: 'rgba(192, 57, 43, 0.12)',
              color: '#c0392b',
              fontWeight: 800,
              fontSize: '0.68rem',
            }}
          />
        );
      case 'DIRECT_SUPPLY':
        return (
          <Chip
            label="HQ Direct Supply"
            size="small"
            sx={{
              borderRadius: 0,
              bgcolor: '#e0e7ff',
              color: '#3730a3',
              fontWeight: 800,
              fontSize: '0.68rem',
            }}
          />
        );
      default:
        return (
          <Chip
            label="No Demand"
            size="small"
            sx={{
              borderRadius: 0,
              bgcolor: '#f1f5f9',
              color: '#64748b',
              fontSize: '0.68rem',
            }}
          />
        );
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', height: 450, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
        <CircularProgress sx={{ color: '#1e5631' }} />
        <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
          Loading Reporting Services Summary Engine...
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* ─────────────────────────────────────────────────────────────
          1. PARAMETERS & FILTER TOOLBAR (Hidden in Print)
      ────────────────────────────────────────────────────────────── */}
      <Paper
        elevation={1}
        className="no-print"
        sx={{
          p: 2.5,
          borderRadius: 0,
          border: '1px solid #e0e2db',
          bgcolor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <AssessmentIcon sx={{ color: '#1e5631', fontSize: '1.8rem' }} />
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 900, color: '#1e5631', lineHeight: 1.2 }}>
                Station, Item & Date-Wise Summary Extraction
              </Typography>
              <Typography variant="caption" sx={{ color: '#666666' }}>
                SQL Reporting Services (SSRS) Engine for Demands, Central Dispatches, and Deficiency Audits
              </Typography>
            </Box>
          </Box>

          {/* Quick Period Presets */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, flexWrap: 'wrap' }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#56615b', mr: 0.5 }}>
              Period Presets:
            </Typography>
            <Button size="small" variant="outlined" onClick={() => applyPreset('FY2026')} sx={{ borderRadius: 0, py: 0.3, px: 1, fontSize: '0.72rem', borderColor: '#e0e2db', color: '#1e5631' }}>
              FY 2026
            </Button>
            <Button size="small" variant="outlined" onClick={() => applyPreset('LAST90')} sx={{ borderRadius: 0, py: 0.3, px: 1, fontSize: '0.72rem', borderColor: '#e0e2db', color: '#1e5631' }}>
              Last 90 Days
            </Button>
            <Button size="small" variant="outlined" onClick={() => applyPreset('LAST30')} sx={{ borderRadius: 0, py: 0.3, px: 1, fontSize: '0.72rem', borderColor: '#e0e2db', color: '#1e5631' }}>
              Last 30 Days
            </Button>
            <Button size="small" variant="outlined" onClick={() => applyPreset('YTD')} sx={{ borderRadius: 0, py: 0.3, px: 1, fontSize: '0.72rem', borderColor: '#e0e2db', color: '#1e5631' }}>
              Year-to-Date
            </Button>
          </Box>
        </Box>

        {/* Filter Dropdown Inputs */}
        <Grid container spacing={2} alignItems="center">
          {/* Station Filter */}
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel id="station-filter-label">Station Scope</InputLabel>
              <Select
                labelId="station-filter-label"
                value={selectedStation}
                label="Station Scope"
                onChange={(e) => setSelectedStation(e.target.value)}
                sx={{ borderRadius: 0, bgcolor: '#fbfbfb' }}
              >
                <MenuItem value="ALL">
                  <strong>All Stations (30 ASF Stations)</strong>
                </MenuItem>
                {stations.map((st) => (
                  <MenuItem key={st.id} value={st.id}>
                    {st.code} — {st.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Kit Item Filter */}
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel id="item-filter-label">Kit Item</InputLabel>
              <Select
                labelId="item-filter-label"
                value={selectedItem}
                label="Kit Item"
                onChange={(e) => setSelectedItem(e.target.value)}
                sx={{ borderRadius: 0, bgcolor: '#fbfbfb' }}
              >
                <MenuItem value="ALL">
                  <strong>All Kit Items ({kitItems.length} Items)</strong>
                </MenuItem>
                {kitItems.map((it) => (
                  <MenuItem key={it.id} value={it.id}>
                    {it.itemCode} — {it.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Start Date */}
          <Grid item xs={6} sm={3} md={2}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="From Date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 0, bgcolor: '#fbfbfb' } }}
            />
          </Grid>

          {/* End Date */}
          <Grid item xs={6} sm={3} md={2}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="To Date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 0, bgcolor: '#fbfbfb' } }}
            />
          </Grid>

          {/* Filter Action Button */}
          <Grid item xs={12} md={2}>
            <Button
              fullWidth
              variant="contained"
              startIcon={<FilterAltIcon />}
              onClick={() => fetchReport(selectedStation, selectedItem, startDate, endDate)}
              disabled={extracting}
              sx={{
                bgcolor: '#1e5631',
                borderRadius: 0,
                py: 0.9,
                fontWeight: 800,
                '&:hover': { bgcolor: '#1b4d2e' },
              }}
            >
              {extracting ? 'Extracting...' : 'Extract Summary'}
            </Button>
          </Grid>
        </Grid>

        {/* Export & Print Action Bar */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            pt: 1.5,
            borderTop: '1px solid #f0f2ee',
            gap: 1.5,
          }}
        >
          <Typography variant="caption" sx={{ color: '#666666', fontStyle: 'italic' }}>
            Extracted {rows.length} summary audit records for period {startDate} to {endDate}
          </Typography>

          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            {/* Export to Excel */}
            <Button
              variant="contained"
              size="small"
              startIcon={<TableViewIcon />}
              onClick={handleExportExcel}
              disabled={!reportData || rows.length === 0}
              sx={{
                bgcolor: '#2d6a4f',
                borderRadius: 0,
                fontWeight: 800,
                '&:hover': { bgcolor: '#22523d' },
              }}
            >
              Export to Excel (.xlsx)
            </Button>

            {/* Export to PDF */}
            <Button
              variant="contained"
              size="small"
              startIcon={<PictureAsPdfIcon />}
              onClick={handleExportPdf}
              disabled={!reportData || rows.length === 0}
              sx={{
                bgcolor: '#c0392b',
                borderRadius: 0,
                fontWeight: 800,
                '&:hover': { bgcolor: '#a93226' },
              }}
            >
              Export to PDF (.pdf)
            </Button>

            {/* Print Format */}
            <Button
              variant="outlined"
              size="small"
              startIcon={<PrintIcon />}
              onClick={handlePrint}
              sx={{
                borderColor: '#1e5631',
                color: '#1e5631',
                borderRadius: 0,
                fontWeight: 800,
                '&:hover': { bgcolor: 'rgba(30,86,49,0.06)' },
              }}
            >
              Print Format
            </Button>
          </Box>
        </Box>
      </Paper>

      {/* ─────────────────────────────────────────────────────────────
          2. REPORTING SERVICES DOCUMENT SHEET (SSRS Layout)
      ────────────────────────────────────────────────────────────── */}
      <Paper
        id="ssrs-report-sheet"
        elevation={2}
        sx={{
          p: { xs: 2.5, md: 4 },
          borderRadius: 0,
          border: '1px solid #dcdfd8',
          bgcolor: '#ffffff',
          color: '#191c1a',
          maxWidth: '100%',
        }}
      >
        {/* Official Islamic & Government Crest Header */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '2px solid #1e5631',
            pb: 2,
            mb: 2.5,
          }}
        >
          {/* ASF Emblem */}
          <Box sx={{ width: 80, height: 80, position: 'relative', flexShrink: 0 }}>
            <Image
              src="/asf_logo.png"
              alt="Airports Security Force Crest"
              width={80}
              height={80}
              style={{ objectFit: 'contain' }}
              priority
            />
          </Box>

          {/* Center Titles */}
          <Box sx={{ textAlign: 'center', flexGrow: 1, px: 2 }}>
            <Typography variant="body2" sx={{ fontWeight: 800, letterSpacing: '0.08em', color: '#56615b', textTransform: 'uppercase' }}>
              Government of Pakistan — Ministry of Aviation
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 900, color: '#1e5631', letterSpacing: '0.05em' }}>
              AIRPORTS SECURITY FORCE
            </Typography>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#2d6a4f' }}>
              Procurement Branch Headquarters ASF, Karachi
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 900, mt: 0.5, color: '#191c1a', textDecoration: 'underline' }}>
              STATION-WISE & ITEM-WISE INVENTORY SUMMARY REPORT
            </Typography>
          </Box>

          {/* Right Security & Audit Box */}
          <Box sx={{ textAlign: 'right', flexShrink: 0, border: '1px solid #e0e2db', p: 1.2, bgcolor: '#fafbf9' }}>
            <Typography variant="caption" sx={{ display: 'block', fontWeight: 900, color: '#c0392b' }}>
              RESTRICTED
            </Typography>
            <Typography variant="caption" sx={{ display: 'block', color: '#56615b' }}>
              Doc Ref: <strong>{metadata?.reportRefCode || 'ASF-SRSS-2026'}</strong>
            </Typography>
            <Typography variant="caption" sx={{ display: 'block', color: '#56615b' }}>
              Date: <strong>{metadata ? new Date(metadata.generatedAt).toLocaleDateString('en-GB') : '—'}</strong>
            </Typography>
            <Typography variant="caption" sx={{ display: 'block', color: '#56615b' }}>
              Time: <strong>{metadata ? new Date(metadata.generatedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—'} PKT</strong>
            </Typography>
          </Box>
        </Box>

        {/* SSRS Parameter Table */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(4, 1fr)' },
            gap: 1.5,
            p: 1.5,
            mb: 2.5,
            bgcolor: '#f8f9fa',
            border: '1px solid #e0e2db',
          }}
        >
          <Box>
            <Typography variant="caption" sx={{ fontWeight: 800, color: '#1e5631', display: 'block' }}>
              REPORTING PERIOD:
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {startDate} to {endDate}
            </Typography>
          </Box>

          <Box>
            <Typography variant="caption" sx={{ fontWeight: 800, color: '#1e5631', display: 'block' }}>
              STATION SCOPE:
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {metadata?.filters.stationName || 'All Stations'}
            </Typography>
          </Box>

          <Box>
            <Typography variant="caption" sx={{ fontWeight: 800, color: '#1e5631', display: 'block' }}>
              KIT ITEM FILTER:
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {metadata?.filters.itemName || 'All Kit Items'}
            </Typography>
          </Box>

          <Box>
            <Typography variant="caption" sx={{ fontWeight: 800, color: '#1e5631', display: 'block' }}>
              GENERATED BY:
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {metadata?.generatedBy.fullName} ({metadata?.generatedBy.role})
            </Typography>
          </Box>
        </Box>

        {/* Executive KPI Strip */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(5, 1fr)' },
            gap: 1.5,
            mb: 3,
          }}
        >
          <Box sx={{ border: '1px solid #e0e2db', p: 1.5, textAlign: 'center', bgcolor: '#ffffff' }}>
            <Typography variant="caption" sx={{ color: '#56615b', fontWeight: 700, textTransform: 'uppercase' }}>
              Total Demanded
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 900, color: '#191c1a', mt: 0.5 }}>
              {kpis?.totalDemanded.toLocaleString() || 0}
            </Typography>
            <Typography variant="caption" sx={{ color: '#888888' }}>
              Period Demands
            </Typography>
          </Box>

          <Box sx={{ border: '1px solid #e0e2db', p: 1.5, textAlign: 'center', bgcolor: '#ffffff' }}>
            <Typography variant="caption" sx={{ color: '#56615b', fontWeight: 700, textTransform: 'uppercase' }}>
              HQ Approved
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 900, color: '#2d6a4f', mt: 0.5 }}>
              {kpis?.totalApproved.toLocaleString() || 0}
            </Typography>
            <Typography variant="caption" sx={{ color: '#888888' }}>
              Approved Entitlement
            </Typography>
          </Box>

          <Box sx={{ border: '1px solid #e0e2db', p: 1.5, textAlign: 'center', bgcolor: '#ffffff' }}>
            <Typography variant="caption" sx={{ color: '#56615b', fontWeight: 700, textTransform: 'uppercase' }}>
              Dispatched / Issued
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 900, color: '#1e5631', mt: 0.5 }}>
              {kpis?.totalDispatched.toLocaleString() || 0}
            </Typography>
            <Typography variant="caption" sx={{ color: '#888888' }}>
              Central Dispatches
            </Typography>
          </Box>

          <Box sx={{ border: '1px solid #e0e2db', p: 1.5, textAlign: 'center', bgcolor: '#ffffff' }}>
            <Typography variant="caption" sx={{ color: '#56615b', fontWeight: 700, textTransform: 'uppercase' }}>
              Net Deficiency
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 900, color: '#c0392b', mt: 0.5 }}>
              {kpis?.totalDeficiency.toLocaleString() || 0}
            </Typography>
            <Typography variant="caption" sx={{ color: '#c0392b' }}>
              Pending Fulfillment
            </Typography>
          </Box>

          <Box sx={{ border: '1px solid #e0e2db', p: 1.5, textAlign: 'center', bgcolor: '#ffffff' }}>
            <Typography variant="caption" sx={{ color: '#56615b', fontWeight: 700, textTransform: 'uppercase' }}>
              Fulfillment Rate
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 900, color: '#1e5631', mt: 0.5 }}>
              {kpis?.overallFulfillmentRate || 0}%
            </Typography>
            <Typography variant="caption" sx={{ color: '#1e5631' }}>
              Overall Completion
            </Typography>
          </Box>
        </Box>

        {/* SSRS Data Table Matrix */}
        <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 0, border: '1px solid #1e5631', mb: 3 }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#1e5631' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1, width: 40, textAlign: 'center' }}>#</TableCell>
                <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1 }}>Station Code & Name</TableCell>
                <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1 }}>Region</TableCell>
                <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1 }}>Kit Item Description</TableCell>
                <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1 }}>Category</TableCell>
                <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1, textAlign: 'center' }}>Unit</TableCell>
                <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1, textAlign: 'right' }}>Demanded</TableCell>
                <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1, textAlign: 'right' }}>HQ Approved</TableCell>
                <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1, textAlign: 'right' }}>Dispatched</TableCell>
                <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1, textAlign: 'right' }}>Deficiency</TableCell>
                <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1, textAlign: 'center' }}>Fulfill %</TableCell>
                <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1, textAlign: 'center' }}>Audit Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={12} align="center" sx={{ py: 6, color: '#666666' }}>
                    No inventory records match the selected station, item, and date period filters.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row, idx) => (
                  <TableRow
                    key={`${row.stationId}_${row.itemId}`}
                    hover
                    sx={{
                      '&:nth-of-type(even)': { bgcolor: '#fbfcfb' },
                      borderBottom: '1px solid #e0e2db',
                    }}
                  >
                    <TableCell sx={{ textAlign: 'center', color: '#666666', fontSize: '0.75rem' }}>{idx + 1}</TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 800, color: '#1e5631' }}>
                        {row.stationCode}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#56615b', display: 'block' }}>
                        {row.stationName}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={row.administration}
                        size="small"
                        sx={{
                          borderRadius: 0,
                          fontSize: '0.65rem',
                          height: 20,
                          bgcolor: '#f0f2ee',
                          color: '#2d6a4f',
                          fontWeight: 700,
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#191c1a' }}>
                        {row.itemName}
                      </Typography>
                      <Typography variant="caption" sx={{ fontFamily: 'monospace', color: '#1e5631', fontWeight: 600 }}>
                        {row.itemCode}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ fontSize: '0.78rem', color: '#56615b' }}>{row.categoryName}</TableCell>
                    <TableCell sx={{ textAlign: 'center', fontFamily: 'monospace', fontSize: '0.78rem' }}>{row.unitOfIssue}</TableCell>
                    <TableCell sx={{ textAlign: 'right', fontWeight: 700, color: '#191c1a' }}>
                      {row.demandedQty.toLocaleString()}
                    </TableCell>
                    <TableCell sx={{ textAlign: 'right', fontWeight: 600, color: '#2d6a4f' }}>
                      {row.approvedQty.toLocaleString()}
                    </TableCell>
                    <TableCell sx={{ textAlign: 'right', fontWeight: 800, color: '#1e5631' }}>
                      {row.dispatchedQty.toLocaleString()}
                    </TableCell>
                    <TableCell sx={{ textAlign: 'right', fontWeight: 800, color: row.deficiencyQty > 0 ? '#c0392b' : '#27ae60' }}>
                      {row.deficiencyQty.toLocaleString()}
                    </TableCell>
                    <TableCell sx={{ textAlign: 'center', fontWeight: 800, color: '#1e5631' }}>
                      {row.fulfillmentRate}%
                    </TableCell>
                    <TableCell sx={{ textAlign: 'center' }}>
                      {renderStatusBadge(row.status)}
                    </TableCell>
                  </TableRow>
                ))
              )}

              {/* Grand Total Row */}
              {rows.length > 0 && (
                <TableRow sx={{ bgcolor: '#eef2ed', borderTop: '2px solid #1e5631' }}>
                  <TableCell colSpan={6} sx={{ fontWeight: 900, color: '#1e5631', fontSize: '0.85rem' }}>
                    GRAND CONSOLIDATED TOTALS ({rows.length} Items Audited)
                  </TableCell>
                  <TableCell sx={{ textAlign: 'right', fontWeight: 900, color: '#191c1a', fontSize: '0.88rem' }}>
                    {kpis?.totalDemanded.toLocaleString()}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'right', fontWeight: 900, color: '#2d6a4f', fontSize: '0.88rem' }}>
                    {kpis?.totalApproved.toLocaleString()}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'right', fontWeight: 900, color: '#1e5631', fontSize: '0.88rem' }}>
                    {kpis?.totalDispatched.toLocaleString()}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'right', fontWeight: 900, color: '#c0392b', fontSize: '0.88rem' }}>
                    {kpis?.totalDeficiency.toLocaleString()}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'center', fontWeight: 900, color: '#1e5631', fontSize: '0.88rem' }}>
                    {kpis?.overallFulfillmentRate}%
                  </TableCell>
                  <TableCell sx={{ textAlign: 'center', fontWeight: 800, color: '#1e5631', fontSize: '0.75rem' }}>
                    AUDITED
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* SSRS Official Signatures Block */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 4,
            pt: 4,
            mt: 4,
            borderTop: '1px dashed #c0c4bc',
          }}
        >
          {/* Box 1 */}
          <Box sx={{ textAlign: 'center' }}>
            <Box sx={{ borderBottom: '1px solid #191c1a', width: '80%', mx: 'auto', mb: 1, minHeight: 35 }} />
            <Typography variant="body2" sx={{ fontWeight: 800, color: '#1e5631' }}>
              PREPARED BY
            </Typography>
            <Typography variant="caption" sx={{ color: '#56615b', display: 'block' }}>
              Store Superintendent / Inventory Incharge
            </Typography>
            <Typography variant="caption" sx={{ color: '#888888', display: 'block' }}>
              Procurement Branch Headquarters ASF
            </Typography>
          </Box>

          {/* Box 2 */}
          <Box sx={{ textAlign: 'center' }}>
            <Box sx={{ borderBottom: '1px solid #191c1a', width: '80%', mx: 'auto', mb: 1, minHeight: 35 }} />
            <Typography variant="body2" sx={{ fontWeight: 800, color: '#1e5631' }}>
              CHECKED & VERIFIED BY
            </Typography>
            <Typography variant="caption" sx={{ color: '#56615b', display: 'block' }}>
              Assistant Director (Procurement) / CSO
            </Typography>
            <Typography variant="caption" sx={{ color: '#888888', display: 'block' }}>
              Headquarters Airports Security Force
            </Typography>
          </Box>

          {/* Box 3 */}
          <Box sx={{ textAlign: 'center' }}>
            <Box sx={{ borderBottom: '1px solid #191c1a', width: '80%', mx: 'auto', mb: 1, minHeight: 35 }} />
            <Typography variant="body2" sx={{ fontWeight: 800, color: '#1e5631' }}>
              COUNTERSIGNED & APPROVED BY
            </Typography>
            <Typography variant="caption" sx={{ color: '#56615b', display: 'block' }}>
              Deputy Director (Procurement)
            </Typography>
            <Typography variant="caption" sx={{ color: '#888888', display: 'block' }}>
              Airports Security Force Headquarters, Karachi
            </Typography>
          </Box>
        </Box>

        {/* SSRS Document Footer Stamp */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            pt: 3,
            mt: 3,
            borderTop: '1px solid #e0e2db',
          }}
        >
          <Typography variant="caption" sx={{ color: '#888888' }}>
            Official Electronic Document | System-Generated Audit Summary | Form ASF-PROC-SRSS-04
          </Typography>
          <Typography variant="caption" sx={{ fontWeight: 700, color: '#1e5631' }}>
            Airports Security Force (ASF) — Procurement Headquarters IMS
          </Typography>
        </Box>
      </Paper>

      {/* ─────────────────────────────────────────────────────────────
          3. PRINT STYLESHEET (SSRS Standard)
      ────────────────────────────────────────────────────────────── */}
      <style jsx global>{`
        @media print {
          body {
            background-color: #ffffff !important;
            color: #000000 !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          nav, aside, header, .no-print {
            display: none !important;
          }
          main {
            padding: 0 !important;
            margin: 0 !important;
            max-width: 100% !important;
          }
          #ssrs-report-sheet {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            width: 100% !important;
          }
          table {
            page-break-inside: auto;
          }
          tr {
            page-break-inside: avoid;
            page-break-after: auto;
          }
          thead {
            display: table-header-group;
          }
          tfoot {
            display: table-footer-group;
          }
          @page {
            size: landscape;
            margin: 12mm;
          }
        }
      `}</style>
    </Box>
  );
}
