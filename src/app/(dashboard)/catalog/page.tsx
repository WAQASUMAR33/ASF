'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box,
  Typography,
  Button,
  Chip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  CircularProgress,
  FormControlLabel,
  Checkbox,
  Grid,
  IconButton,
  Tooltip,
  Alert,
} from '@mui/material';
import CategoryIcon from '@mui/icons-material/Category';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import WarehouseIcon from '@mui/icons-material/Warehouse';
import RefreshIcon from '@mui/icons-material/Refresh';

interface SizeItem {
  id?: string;
  sizeLabel: string;
  sortOrder?: number;
}

interface CentralStockItem {
  id?: string;
  sizeId?: string | null;
  availableQty: number;
  reservedQty?: number;
}

interface KitItem {
  id: string;
  itemCode: string;
  name: string;
  categoryId: string;
  category?: {
    id: string;
    name: string;
    description?: string;
  } | null;
  unitOfIssue: string;
  scaleOfIssue: number | string;
  lifeCycleYears: number | string;
  targetGender: string;
  isSeasonal?: boolean;
  requiresMeasurement?: boolean;
  specSheetUrl?: string | null;
  sizes?: SizeItem[];
  centralStock?: CentralStockItem[];
}

interface Category {
  id: string;
  name: string;
  description?: string | null;
}

export default function CatalogPage() {
  const [items, setItems] = useState<KitItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<KitItem | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Form state for Kit Item modal
  const [itemCode, setItemCode] = useState('');
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [unitOfIssue, setUnitOfIssue] = useState('NO');
  const [scaleOfIssue, setScaleOfIssue] = useState('1.0');
  const [lifeCycleYears, setLifeCycleYears] = useState('2');
  const [targetGender, setTargetGender] = useState('UNISEX');
  const [requiresMeasurement, setRequiresMeasurement] = useState(false);
  const [specSheetUrl, setSpecSheetUrl] = useState('');
  const [sizeInput, setSizeInput] = useState('Small (S), Medium (M), Large (L), X-Large (XL)');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Central Stock Modal State
  const [showStockModal, setShowStockModal] = useState(false);
  const [selectedStockItemId, setSelectedStockItemId] = useState('');
  const [stockAvailableQty, setStockAvailableQty] = useState<number>(0);
  const [updatingStock, setUpdatingStock] = useState(false);

  // Category Management Modal State
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, userRes] = await Promise.all([
        fetch('/api/kit-items'),
        fetch('/api/auth/me'),
      ]);
      const cData = await catRes.json();
      const uData = await userRes.json();

      const fetchedItems: KitItem[] = Array.isArray(cData.items) ? cData.items : [];
      const fetchedCats: Category[] = Array.isArray(cData.categories) ? cData.categories : [];

      setItems(fetchedItems);
      setCategories(fetchedCats);
      if (fetchedCats.length > 0) {
        setCategoryId((prev) => prev || fetchedCats[0].id);
      }
      setCurrentUser(uData.user || null);
    } catch (err) {
      console.error('Failed to load catalog:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  const isHQ = useMemo(() => {
    const role = currentUser?.role || '';
    return ['DD_PROCUREMENT', 'CENTRAL_STORE', 'SYSTEM_ADMIN'].includes(role);
  }, [currentUser]);

  const handleOpenCreate = () => {
    setEditingItem(null);
    setItemCode('');
    setName('');
    setCategoryId(categories.length > 0 ? categories[0].id : '');
    setUnitOfIssue('NO');
    setScaleOfIssue('1.0');
    setLifeCycleYears('2');
    setTargetGender('UNISEX');
    setRequiresMeasurement(false);
    setSpecSheetUrl('');
    setSizeInput('Small (S), Medium (M), Large (L), X-Large (XL)');
    setError('');
    setShowModal(true);
  };

  const handleOpenEdit = (item: KitItem) => {
    setEditingItem(item);
    setItemCode(item.itemCode || '');
    setName(item.name || '');
    setCategoryId(item.categoryId || (categories.length > 0 ? categories[0].id : ''));
    setUnitOfIssue(item.unitOfIssue || 'NO');
    setScaleOfIssue(item.scaleOfIssue != null ? String(item.scaleOfIssue) : '1.0');
    setLifeCycleYears(item.lifeCycleYears != null ? String(item.lifeCycleYears) : '2');
    setTargetGender(item.targetGender || 'UNISEX');
    setRequiresMeasurement(Boolean(item.requiresMeasurement));
    setSpecSheetUrl(item.specSheetUrl || '');
    setSizeInput(
      Array.isArray(item.sizes)
        ? item.sizes.map((s) => s.sizeLabel).filter(Boolean).join(', ')
        : ''
    );
    setError('');
    setShowModal(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const sizesArray = sizeInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch('/api/kit-items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingItem?.id,
          itemCode: (itemCode || '').trim().toUpperCase(),
          name: (name || '').trim(),
          categoryId,
          unitOfIssue,
          scaleOfIssue: parseFloat(scaleOfIssue) || 1.0,
          lifeCycleYears: parseInt(lifeCycleYears, 10) || 1,
          targetGender,
          requiresMeasurement,
          specSheetUrl: (specSheetUrl || '').trim() || null,
          sizes: sizesArray,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save kit item');

      setShowModal(false);
      fetchCatalog();
    } catch (err: any) {
      setError(err.message || 'Error occurred while saving item');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm('Are you sure you want to delete this kit item from the master catalog?')) return;
    try {
      const res = await fetch(`/api/kit-items?id=${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete item');
      }
      fetchCatalog();
    } catch (err: any) {
      alert(err.message || 'Failed to delete item');
    }
  };

  const handleWipeDummyData = async () => {
    if (
      !confirm(
        'WARNING: This will remove ALL catalog items, size charts, and test demands to allow fresh data entry. Proceed?'
      )
    )
      return;
    try {
      const res = await fetch('/api/kit-items?wipeAll=true', { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to wipe catalog');
      }
      fetchCatalog();
    } catch (err: any) {
      alert(err.message || 'Failed to wipe dummy data');
    }
  };

  const handleUpdateCentralStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStockItemId) {
      alert('Please select a kit item');
      return;
    }
    setUpdatingStock(true);
    try {
      const res = await fetch('/api/central-stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: selectedStockItemId,
          sizeId: null,
          availableQty: stockAvailableQty,
        }),
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Failed to update central stock');
      }

      setShowStockModal(false);
      fetchCatalog();
    } catch (err: any) {
      alert(err.message || 'Failed to update stock');
    } finally {
      setUpdatingStock(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setSavingCat(true);
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCatName.trim(), description: newCatDesc.trim() || null }),
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Failed to create category');
      }

      setNewCatName('');
      setNewCatDesc('');
      fetchCatalog();
    } catch (err: any) {
      alert(err.message || 'Failed to create category');
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    if (!confirm('Are you sure you want to delete this category?')) return;
    try {
      const res = await fetch(`/api/categories?id=${catId}`, { method: 'DELETE' });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Failed to delete category');
      }
      fetchCatalog();
    } catch (err: any) {
      alert(err.message || 'Failed to delete category');
    }
  };

  // Safe search filter preventing undefined/null dereferences
  const filteredItems = useMemo(() => {
    const q = (search || '').trim().toLowerCase();
    if (!q) return items;

    return items.filter((item) => {
      if (!item) return false;
      const nameMatch = (item.name || '').toLowerCase().includes(q);
      const codeMatch = (item.itemCode || '').toLowerCase().includes(q);
      const catMatch = (item.category?.name || '').toLowerCase().includes(q);
      const unitMatch = (item.unitOfIssue || '').toLowerCase().includes(q);
      return nameMatch || codeMatch || catMatch || unitMatch;
    });
  }, [items, search]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', height: 400, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
        <CircularProgress sx={{ color: '#1e5631' }} />
        <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
          Loading Kit Item Catalog (MDM)...
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Header Bar */}
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          borderBottom: '1px solid #e0e2db',
          pb: 2,
        }}
      >
        <Box>
          <Typography
            variant="h5"
            sx={{ fontWeight: 900, color: '#1e5631', display: 'flex', alignItems: 'center', gap: 1 }}
          >
            <CategoryIcon sx={{ color: '#1e5631' }} /> Kit Item Catalog (MDM) & Central Warehouse Stock
          </Typography>
          <Typography variant="caption" sx={{ color: '#666666' }}>
            Master Kit Item Definitions, Central Available Stock Management, Dynamic Size Charts & Specifications
          </Typography>
        </Box>

        {isHQ && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
            <Button
              variant="outlined"
              size="small"
              onClick={() => setShowCategoryModal(true)}
              sx={{
                color: '#1e5631',
                borderColor: '#1e5631',
                borderRadius: 0,
                fontWeight: 700,
                '&:hover': { borderColor: '#1b4d2e', bgcolor: 'rgba(30,86,49,0.04)' },
              }}
            >
              Category Management
            </Button>
            <Button
              variant="contained"
              size="small"
              startIcon={<WarehouseIcon />}
              onClick={() => {
                if (items.length > 0) {
                  setSelectedStockItemId(items[0].id);
                  setStockAvailableQty(items[0].centralStock?.[0]?.availableQty || 0);
                } else {
                  setSelectedStockItemId('');
                  setStockAvailableQty(0);
                }
                setShowStockModal(true);
              }}
              sx={{
                bgcolor: '#2d6a4f',
                borderRadius: 0,
                fontWeight: 700,
                '&:hover': { bgcolor: '#22523d' },
              }}
            >
              Update Central Stock
            </Button>
            <Button
              variant="outlined"
              color="error"
              size="small"
              startIcon={<DeleteSweepIcon />}
              onClick={handleWipeDummyData}
              sx={{ borderRadius: 0, fontWeight: 700 }}
            >
              Clear Dummy Catalog
            </Button>
            <Button
              variant="contained"
              sx={{
                bgcolor: '#1e5631',
                borderRadius: 0,
                fontWeight: 800,
                '&:hover': { bgcolor: '#1b4d2e' },
              }}
              startIcon={<AddIcon />}
              onClick={handleOpenCreate}
            >
              Create New Kit Item
            </Button>
          </Box>
        )}
      </Box>

      {/* Search and Refresh Bar */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
        <Box sx={{ maxWidth: 400, flex: 1 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search by item code, kit name, or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{
              bgcolor: '#ffffff',
              '& .MuiOutlinedInput-root': {
                borderRadius: 0,
              },
            }}
          />
        </Box>
        <Button
          variant="outlined"
          size="small"
          startIcon={<RefreshIcon />}
          onClick={fetchCatalog}
          sx={{
            borderColor: '#e0e2db',
            color: '#1e5631',
            borderRadius: 0,
            '&:hover': { borderColor: '#1e5631', bgcolor: 'rgba(30,86,49,0.04)' },
          }}
        >
          Refresh Data
        </Button>
      </Box>

      {/* Main Catalog Data Table */}
      <TableContainer component={Paper} elevation={1} sx={{ borderRadius: 0, border: '1px solid #e0e2db' }}>
        <Table size="small">
          <TableHead sx={{ bgcolor: '#1e5631' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1.2 }}>Item Code</TableCell>
              <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1.2 }}>Kit Name</TableCell>
              <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1.2 }}>Category</TableCell>
              <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1.2 }}>Unit</TableCell>
              <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1.2 }}>Scale of Issue</TableCell>
              <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1.2 }}>Life Cycle</TableCell>
              <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1.2 }}>Target Gender</TableCell>
              <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1.2 }}>Available Size Chart</TableCell>
              <TableCell sx={{ fontWeight: 800, color: '#ffffff', py: 1.2 }}>Central Stock</TableCell>
              {isHQ && (
                <TableCell align="right" sx={{ fontWeight: 800, color: '#ffffff', py: 1.2 }}>
                  Actions
                </TableCell>
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={isHQ ? 10 : 9} align="center" sx={{ py: 6 }}>
                  <Typography variant="body2" sx={{ color: '#666666', mb: 1.5 }}>
                    {search ? 'No matching kit items found for your search criteria.' : 'No kit items found in master catalog.'}
                  </Typography>
                  {isHQ && (
                    <Button
                      variant="contained"
                      size="small"
                      startIcon={<AddIcon />}
                      sx={{
                        bgcolor: '#1e5631',
                        borderRadius: 0,
                        '&:hover': { bgcolor: '#1b4d2e' },
                      }}
                      onClick={handleOpenCreate}
                    >
                      Add Your First Kit Item
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              filteredItems.map((item) => {
                const totalStock = Array.isArray(item.centralStock)
                  ? item.centralStock.reduce((acc, curr) => acc + (curr.availableQty || 0), 0)
                  : 0;

                return (
                  <TableRow key={item.id} hover sx={{ '&:nth-of-type(even)': { bgcolor: '#fafafa' } }}>
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 800, color: '#1e5631' }}>
                      {item.itemCode || '—'}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#191c1a' }}>
                      {item.name || 'Unnamed Kit Item'}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={item.category?.name || 'General'}
                        size="small"
                        sx={{
                          borderRadius: 0,
                          fontSize: '0.72rem',
                          bgcolor: '#f0f2ee',
                          color: '#2d6a4f',
                          fontWeight: 700,
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                      {item.unitOfIssue || 'NO'}
                    </TableCell>
                    <TableCell sx={{ color: '#1e5631', fontWeight: 700 }}>
                      {item.scaleOfIssue != null ? `${item.scaleOfIssue} per head` : '—'}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: '#56615b' }}>
                      {item.lifeCycleYears != null ? `${item.lifeCycleYears} Year(s)` : '—'}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={item.targetGender || 'UNISEX'}
                        size="small"
                        variant="outlined"
                        sx={{ fontWeight: 700, borderRadius: 0, fontSize: '0.7rem' }}
                      />
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, maxWidth: 280 }}>
                        {Array.isArray(item.sizes) && item.sizes.length > 0 ? (
                          item.sizes.map((sz, idx) => (
                            <Chip
                              key={sz.id || `sz-${idx}`}
                              label={sz.sizeLabel}
                              size="small"
                              variant="filled"
                              sx={{
                                fontSize: '0.65rem',
                                borderRadius: 0,
                                bgcolor: '#f0f2ee',
                                color: '#191c1a',
                                height: 20,
                              }}
                            />
                          ))
                        ) : (
                          <Typography variant="caption" sx={{ color: '#888888' }}>
                            Standard (One-Size)
                          </Typography>
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={`${totalStock.toLocaleString()} Units`}
                        size="small"
                        sx={{
                          borderRadius: 0,
                          fontWeight: 800,
                          bgcolor: totalStock > 0 ? 'rgba(46, 125, 50, 0.12)' : 'rgba(211, 47, 47, 0.12)',
                          color: totalStock > 0 ? '#1e5631' : '#c0392b',
                        }}
                      />
                    </TableCell>
                    {isHQ && (
                      <TableCell align="right">
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                          <Tooltip title="Edit Kit Item">
                            <IconButton
                              size="small"
                              onClick={() => handleOpenEdit(item)}
                              sx={{ color: '#1e5631', '&:hover': { bgcolor: 'rgba(30,86,49,0.08)' } }}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete Kit Item">
                            <IconButton
                              size="small"
                              onClick={() => handleDeleteItem(item.id)}
                              sx={{ color: '#c0392b', '&:hover': { bgcolor: 'rgba(192,57,43,0.08)' } }}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Create / Edit Kit Item Dialog */}
      {showModal && (
        <Dialog
          open
          maxWidth="sm"
          fullWidth
          onClose={() => setShowModal(false)}
          PaperProps={{ sx: { borderRadius: 0 } }}
        >
          <DialogTitle
            sx={{
              fontWeight: 800,
              color: '#1e5631',
              bgcolor: '#f8f9fa',
              borderBottom: '1px solid #e0e2db',
            }}
          >
            {editingItem ? 'Edit Kit Item Entry' : 'Create Kit Item Entry'}
          </DialogTitle>
          <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, p: 3 }}>
            {error && (
              <Alert severity="error" sx={{ borderRadius: 0 }}>
                {error}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSaveItem} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Item Code"
                    required
                    value={itemCode}
                    onChange={(e) => setItemCode(e.target.value.toUpperCase())}
                    helperText="e.g. UNI-CAM-01"
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Kit Name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    helperText="e.g. ASF Camouflage Uniform"
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
                  />
                </Grid>
              </Grid>

              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="category-select-label">Category</InputLabel>
                    <Select
                      labelId="category-select-label"
                      value={categoryId || ''}
                      label="Category"
                      onChange={(e) => setCategoryId(e.target.value)}
                      sx={{ borderRadius: 0 }}
                      displayEmpty
                    >
                      {categories.length === 0 ? (
                        <MenuItem value="" disabled>
                          No categories found. Create one first!
                        </MenuItem>
                      ) : (
                        categories.map((c) => (
                          <MenuItem key={c.id} value={c.id}>
                            {c.name}
                          </MenuItem>
                        ))
                      )}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={6}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="unit-select-label">Unit of Issue</InputLabel>
                    <Select
                      labelId="unit-select-label"
                      value={unitOfIssue}
                      label="Unit of Issue"
                      onChange={(e) => setUnitOfIssue(e.target.value)}
                      sx={{ borderRadius: 0 }}
                    >
                      <MenuItem value="NO">NO (Number)</MenuItem>
                      <MenuItem value="PAIR">PAIR</MenuItem>
                      <MenuItem value="SET">SET</MenuItem>
                      <MenuItem value="METERS">METERS</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>

              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Scale of Issue (per head)"
                    type="number"
                    inputProps={{ step: '0.1', min: '0.1' }}
                    required
                    value={scaleOfIssue}
                    onChange={(e) => setScaleOfIssue(e.target.value)}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Life Cycle (Years)"
                    type="number"
                    inputProps={{ min: '1' }}
                    required
                    value={lifeCycleYears}
                    onChange={(e) => setLifeCycleYears(e.target.value)}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
                  />
                </Grid>
              </Grid>

              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="gender-select-label">Target Gender</InputLabel>
                    <Select
                      labelId="gender-select-label"
                      value={targetGender}
                      label="Target Gender"
                      onChange={(e) => setTargetGender(e.target.value)}
                      sx={{ borderRadius: 0 }}
                    >
                      <MenuItem value="UNISEX">UNISEX</MenuItem>
                      <MenuItem value="MALE">MALE ONLY</MenuItem>
                      <MenuItem value="FEMALE">FEMALE ONLY</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={6} sx={{ display: 'flex', alignItems: 'center' }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={requiresMeasurement}
                        onChange={(e) => setRequiresMeasurement(e.target.checked)}
                        sx={{ color: '#1e5631', '&.Mui-checked': { color: '#1e5631' } }}
                      />
                    }
                    label={<Typography variant="caption" sx={{ fontWeight: 600 }}>Requires Tailor Measurement</Typography>}
                  />
                </Grid>
              </Grid>

              <TextField
                fullWidth
                size="small"
                label="Size Labels (Comma Separated)"
                value={sizeInput}
                onChange={(e) => setSizeInput(e.target.value)}
                helperText="e.g. Small (S), Medium (M), Large (L), X-Large (XL)"
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
              />

              <DialogActions sx={{ px: 0, pt: 2 }}>
                <Button onClick={() => setShowModal(false)} sx={{ borderRadius: 0, color: '#666666' }}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={saving}
                  sx={{
                    bgcolor: '#1e5631',
                    borderRadius: 0,
                    fontWeight: 700,
                    '&:hover': { bgcolor: '#1b4d2e' },
                  }}
                >
                  {saving ? 'Saving...' : editingItem ? 'Update Kit Item' : 'Save Kit Item'}
                </Button>
              </DialogActions>
            </Box>
          </DialogContent>
        </Dialog>
      )}

      {/* Central Stock Update Dialog */}
      {showStockModal && (
        <Dialog
          open
          maxWidth="xs"
          fullWidth
          onClose={() => setShowStockModal(false)}
          PaperProps={{ sx: { borderRadius: 0 } }}
        >
          <DialogTitle
            sx={{
              fontWeight: 800,
              color: '#1e5631',
              bgcolor: '#f8f9fa',
              borderBottom: '1px solid #e0e2db',
            }}
          >
            Update Central Stock Quantity
          </DialogTitle>
          <DialogContent dividers sx={{ p: 3 }}>
            {items.length === 0 ? (
              <Box sx={{ py: 2, textAlign: 'center' }}>
                <Typography variant="body2" sx={{ color: '#666666', mb: 2 }}>
                  No kit items in catalog. Please create a kit item first before updating central warehouse stock.
                </Typography>
                <Button
                  variant="contained"
                  size="small"
                  sx={{ bgcolor: '#1e5631', borderRadius: 0, '&:hover': { bgcolor: '#1b4d2e' } }}
                  onClick={() => {
                    setShowStockModal(false);
                    handleOpenCreate();
                  }}
                >
                  Create Kit Item
                </Button>
              </Box>
            ) : (
              <Box
                component="form"
                onSubmit={handleUpdateCentralStock}
                sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}
              >
                <FormControl fullWidth size="small">
                  <InputLabel id="stock-item-select-label">Kit Item</InputLabel>
                  <Select
                    labelId="stock-item-select-label"
                    value={selectedStockItemId || (items[0]?.id ?? '')}
                    label="Kit Item"
                    onChange={(e) => {
                      const itemId = e.target.value;
                      setSelectedStockItemId(itemId);
                      const it = items.find((i) => i.id === itemId);
                      const stockVal = it?.centralStock?.[0]?.availableQty || 0;
                      setStockAvailableQty(stockVal);
                    }}
                    required
                    sx={{ borderRadius: 0 }}
                  >
                    {items.map((it) => (
                      <MenuItem key={it.id} value={it.id}>
                        {it.itemCode} - {it.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <TextField
                  fullWidth
                  size="small"
                  label="Available Central Stock Quantity"
                  type="number"
                  inputProps={{ min: '0' }}
                  required
                  value={stockAvailableQty}
                  onChange={(e) => setStockAvailableQty(parseInt(e.target.value, 10) || 0)}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
                />

                <DialogActions sx={{ px: 0, pt: 1 }}>
                  <Button onClick={() => setShowStockModal(false)} sx={{ borderRadius: 0, color: '#666666' }}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={updatingStock}
                    sx={{
                      bgcolor: '#1e5631',
                      borderRadius: 0,
                      fontWeight: 700,
                      '&:hover': { bgcolor: '#1b4d2e' },
                    }}
                  >
                    {updatingStock ? 'Saving...' : 'Update Stock'}
                  </Button>
                </DialogActions>
              </Box>
            )}
          </DialogContent>
        </Dialog>
      )}

      {/* Category Management Dialog */}
      {showCategoryModal && (
        <Dialog
          open
          maxWidth="sm"
          fullWidth
          onClose={() => setShowCategoryModal(false)}
          PaperProps={{ sx: { borderRadius: 0 } }}
        >
          <DialogTitle
            sx={{
              fontWeight: 800,
              color: '#1e5631',
              bgcolor: '#f8f9fa',
              borderBottom: '1px solid #e0e2db',
            }}
          >
            Item Category Management
          </DialogTitle>
          <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 3, p: 3 }}>
            {/* Create Form */}
            <Box
              component="form"
              onSubmit={handleCreateCategory}
              sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}
            >
              <TextField
                size="small"
                label="Category Name"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                sx={{ flex: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
              />
              <TextField
                size="small"
                label="Description (Optional)"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                sx={{ flex: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
              />
              <Button
                type="submit"
                variant="contained"
                disabled={savingCat}
                sx={{
                  bgcolor: '#1e5631',
                  borderRadius: 0,
                  py: 1,
                  px: 2,
                  fontWeight: 700,
                  '&:hover': { bgcolor: '#1b4d2e' },
                }}
              >
                {savingCat ? 'Adding...' : 'Add'}
              </Button>
            </Box>

            {/* Categories List Table */}
            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 0 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#1e5631' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 800, color: '#ffffff' }}>Category Name</TableCell>
                    <TableCell sx={{ fontWeight: 800, color: '#ffffff' }}>Description</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800, color: '#ffffff' }}>
                      Action
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {categories.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} align="center" sx={{ py: 3, color: '#666666' }}>
                        No categories found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    categories.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell sx={{ fontWeight: 700, color: '#1e5631' }}>{c.name}</TableCell>
                        <TableCell sx={{ color: '#56615b' }}>{c.description || '—'}</TableCell>
                        <TableCell align="right">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleDeleteCategory(c.id)}
                            sx={{ '&:hover': { bgcolor: 'rgba(192,57,43,0.08)' } }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button
              variant="contained"
              onClick={() => setShowCategoryModal(false)}
              sx={{ bgcolor: '#1e5631', borderRadius: 0, '&:hover': { bgcolor: '#1b4d2e' } }}
            >
              Done
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </Box>
  );
}
