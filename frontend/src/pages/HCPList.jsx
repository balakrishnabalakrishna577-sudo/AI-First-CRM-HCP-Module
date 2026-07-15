import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import {
  Box,
  Button,
  Card,
  CardContent,
  TextField,
  Grid,
  Typography,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
} from '@mui/material'
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
} from '@mui/icons-material'
import { fetchHCPs, deleteHCP } from '../redux/slices/hcpSlice'
import { toast } from 'react-toastify'

const HCPList = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { hcps, total, page, pageSize, loading } = useSelector((state) => state.hcp)

  const [searchTerm, setSearchTerm] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [city, setCity] = useState('')
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [selectedHCP, setSelectedHCP] = useState(null)

  useEffect(() => {
    loadHCPs()
  }, [])

  const loadHCPs = (currentPage = 1) => {
    dispatch(
      fetchHCPs({
        page: currentPage,
        pageSize: 10,
        search: searchTerm,
        specialty,
        city,
      })
    )
  }

  const handleSearch = () => {
    loadHCPs(1)
  }

  const handlePageChange = (event, newPage) => {
    loadHCPs(newPage + 1)
  }

  const handleDeleteClick = (hcp) => {
    setSelectedHCP(hcp)
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    try {
      await dispatch(deleteHCP(selectedHCP.id)).unwrap()
      toast.success('HCP deleted successfully')
      setDeleteDialogOpen(false)
      loadHCPs(page)
    } catch (error) {
      toast.error('Failed to delete HCP')
    }
  }

  return (
    <Box>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4" fontWeight="bold">
          Healthcare Professionals
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate('/hcp/new')}
        >
          Add HCP
        </Button>
      </Box>

      {}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                InputProps={{
                  startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />,
                }}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <TextField
                fullWidth
                placeholder="Filter by specialty..."
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <TextField
                fullWidth
                placeholder="Filter by city..."
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </Grid>
            <Grid item xs={12} md={2}>
              <Button
                fullWidth
                variant="contained"
                onClick={handleSearch}
                disabled={loading}
              >
                Search
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Name</strong></TableCell>
                <TableCell><strong>Specialty</strong></TableCell>
                <TableCell><strong>Hospital</strong></TableCell>
                <TableCell><strong>City</strong></TableCell>
                <TableCell><strong>Email</strong></TableCell>
                <TableCell><strong>Phone</strong></TableCell>
                <TableCell align="center"><strong>Actions</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : hcps.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    <Typography color="text.secondary">No HCPs found</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                hcps.map((hcp) => (
                  <TableRow key={hcp.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight="600">
                        {hcp.name}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={hcp.specialty} size="small" color="primary" />
                    </TableCell>
                    <TableCell>{hcp.hospital?.name || '-'}</TableCell>
                    <TableCell>{hcp.city}</TableCell>
                    <TableCell>{hcp.email}</TableCell>
                    <TableCell>{hcp.phone}</TableCell>
                    <TableCell align="center">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => navigate(`/hcp/edit/${hcp.id}`)}
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDeleteClick(hcp)}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={total}
          page={page - 1}
          onPageChange={handlePageChange}
          rowsPerPage={pageSize}
          rowsPerPageOptions={[10]}
        />
      </Card>

      {}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete <strong>{selectedHCP?.name}</strong>?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default HCPList
