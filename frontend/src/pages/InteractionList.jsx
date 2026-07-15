import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import {
  Box, Button, Card, Typography, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TablePagination, Chip,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  CircularProgress, Grid, Divider,
} from '@mui/material'
import {
  Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon,
  Visibility as ViewIcon, SmartToy as BotIcon, Assignment as FormIcon,
} from '@mui/icons-material'
import { fetchInteractions, deleteInteraction } from '../redux/slices/interactionSlice'
import { format } from 'date-fns'
import { toast } from 'react-toastify'

const sentimentColor = (s) => {
  if (s?.toLowerCase() === 'positive') return 'success'
  if (s?.toLowerCase() === 'negative') return 'error'
  return 'default'
}

function DetailRow({ label, value }) {
  if (!value && value !== 0) return null
  return (
    <>
      <Grid item xs={4}>
        <Typography variant="caption" color="text.secondary" fontWeight={600}>{label}</Typography>
      </Grid>
      <Grid item xs={8}>
        <Typography variant="body2">{value}</Typography>
      </Grid>
    </>
  )
}

export default function InteractionList() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { interactions, total, page, pageSize, loading } = useSelector((s) => s.interaction)

  const [deleteDialog, setDeleteDialog] = useState({ open: false, item: null })
  const [viewDialog, setViewDialog] = useState({ open: false, item: null })

  useEffect(() => { loadInteractions() }, [])

  const loadInteractions = (p = 1) => dispatch(fetchInteractions({ page: p, pageSize: 10 }))

  const handleDelete = async () => {
    try {
      await dispatch(deleteInteraction(deleteDialog.item.id)).unwrap()
      toast.success('Deleted successfully')
      setDeleteDialog({ open: false, item: null })
      loadInteractions(page)
    } catch {
      toast.error('Failed to delete')
    }
  }

  return (
    <Box>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4" fontWeight={700}>Interactions</Typography>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button variant="outlined" startIcon={<FormIcon />} onClick={() => navigate('/interactions/new')}>
            Log via Form
          </Button>
          <Button variant="contained" startIcon={<BotIcon />} onClick={() => navigate('/interactions/new?tab=ai')}>
            Log via AI Chat
          </Button>
        </Box>
      </Box>

      <Card>
        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: 'background.default' }}>
              <TableRow>
                <TableCell><strong>Date</strong></TableCell>
                <TableCell><strong>Doctor</strong></TableCell>
                <TableCell><strong>Specialty</strong></TableCell>
                <TableCell><strong>Type</strong></TableCell>
                <TableCell><strong>Duration</strong></TableCell>
                <TableCell><strong>Outcome</strong></TableCell>
                <TableCell><strong>Sentiment</strong></TableCell>
                <TableCell><strong>Quality</strong></TableCell>
                <TableCell align="center"><strong>Actions</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : interactions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                    <Typography color="text.secondary">No interactions yet</Typography>
                    <Button sx={{ mt: 1 }} variant="contained" size="small" onClick={() => navigate('/interactions/new?tab=ai')}>
                      Log your first visit
                    </Button>
                  </TableCell>
                </TableRow>
              ) : (
                interactions.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {format(new Date(row.date), 'MMM dd, yyyy')}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {row.hcp?.name || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {row.hcp?.specialty
                        ? <Chip label={row.hcp.specialty} size="small" color="primary" variant="outlined" />
                        : '—'}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={row.interaction_type}
                        size="small"
                        icon={row.interaction_type === 'AI Chat' ? <BotIcon sx={{ fontSize: '14px !important' }} /> : undefined}
                        color={row.interaction_type === 'AI Chat' ? 'secondary' : 'default'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>{row.meeting_duration} min</TableCell>
                    <TableCell>
                      <Typography variant="body2" noWrap sx={{ maxWidth: 180 }} title={row.outcome}>
                        {row.outcome}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {row.sentiment
                        ? <Chip label={row.sentiment} size="small" color={sentimentColor(row.sentiment)} />
                        : '—'}
                    </TableCell>
                    <TableCell>
                      {row.quality_score != null
                        ? <Chip label={`${row.quality_score}%`} size="small" variant="outlined" />
                        : '—'}
                    </TableCell>
                    <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}>
                      <IconButton size="small" color="info" onClick={() => setViewDialog({ open: true, item: row })}>
                        <ViewIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" color="primary" onClick={() => navigate(`/interactions/edit/${row.id}`)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" color="error" onClick={() => setDeleteDialog({ open: true, item: row })}>
                        <DeleteIcon fontSize="small" />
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
          onPageChange={(_, p) => loadInteractions(p + 1)}
          rowsPerPage={pageSize}
          rowsPerPageOptions={[10]}
        />
      </Card>

      <Dialog open={viewDialog.open} onClose={() => setViewDialog({ open: false, item: null })} maxWidth="sm" fullWidth>
        {viewDialog.item && (
          <>
            <DialogTitle sx={{ pb: 1 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6" fontWeight={700}>Interaction Detail</Typography>
                <Chip
                  label={viewDialog.item.interaction_type}
                  size="small"
                  color={viewDialog.item.interaction_type === 'AI Chat' ? 'secondary' : 'default'}
                />
              </Box>
            </DialogTitle>
            <DialogContent dividers>
              <Grid container spacing={1.5} sx={{ py: 0.5 }}>
                <DetailRow label="Doctor" value={viewDialog.item.hcp?.name} />
                <DetailRow label="Specialty" value={viewDialog.item.hcp?.specialty} />
                <DetailRow label="Date" value={format(new Date(viewDialog.item.date), 'MMMM dd, yyyy')} />
                <DetailRow label="Duration" value={`${viewDialog.item.meeting_duration} minutes`} />
                <DetailRow label="Outcome" value={viewDialog.item.outcome} />
                {viewDialog.item.notes && <DetailRow label="Notes" value={viewDialog.item.notes} />}
                {viewDialog.item.follow_up_date && (
                  <DetailRow label="Follow-up" value={format(new Date(viewDialog.item.follow_up_date), 'MMMM dd, yyyy')} />
                )}
                {viewDialog.item.products?.length > 0 && (
                  <DetailRow label="Products" value={viewDialog.item.products.map((p) => p.name).join(', ')} />
                )}
              </Grid>

              {(viewDialog.item.summary || viewDialog.item.sentiment || viewDialog.item.next_action) && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="subtitle2" fontWeight={700} gutterBottom>AI Analysis</Typography>
                  <Grid container spacing={1.5}>
                    <DetailRow label="Summary" value={viewDialog.item.summary} />
                    <DetailRow label="Sentiment" value={viewDialog.item.sentiment} />
                    <DetailRow label="Quality" value={viewDialog.item.quality_score != null ? `${viewDialog.item.quality_score}%` : null} />
                    <DetailRow label="Next Action" value={viewDialog.item.next_action} />
                  </Grid>
                </>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setViewDialog({ open: false, item: null })}>Close</Button>
              <Button
                variant="contained"
                onClick={() => { setViewDialog({ open: false, item: null }); navigate(`/interactions/edit/${viewDialog.item.id}`) }}
              >
                Edit
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, item: null })}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete this interaction? This cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false, item: null })}>Cancel</Button>
          <Button onClick={handleDelete} color="error" variant="contained">Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
