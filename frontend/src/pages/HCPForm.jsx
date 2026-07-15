import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { useFormik } from 'formik'
import * as Yup from 'yup'
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Grid,
  MenuItem,
  CircularProgress,
} from '@mui/material'
import { createHCP, updateHCP, fetchHCPById, fetchHospitals } from '../redux/slices/hcpSlice'
import { toast } from 'react-toastify'

const validationSchema = Yup.object({
  name: Yup.string().required('Name is required').min(2).max(200),
  specialty: Yup.string().required('Specialty is required'),
  city: Yup.string().required('City is required'),
  state: Yup.string().required('State is required'),
  email: Yup.string().email('Invalid email').required('Email is required'),
  phone: Yup.string().required('Phone is required'),
})

const HCPForm = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { currentHCP, hospitals, loading } = useSelector((state) => state.hcp)
  const [isEdit] = useState(!!id)

  useEffect(() => {
    dispatch(fetchHospitals())
    if (isEdit) {
      dispatch(fetchHCPById(id))
    }
  }, [dispatch, id, isEdit])

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: currentHCP?.name || '',
      specialty: currentHCP?.specialty || '',
      hospital_id: currentHCP?.hospital_id || '',
      clinic: currentHCP?.clinic || '',
      city: currentHCP?.city || '',
      state: currentHCP?.state || '',
      email: currentHCP?.email || '',
      phone: currentHCP?.phone || '',
      products_interested: currentHCP?.products_interested || '',
      notes: currentHCP?.notes || '',
    },
    validationSchema,
    onSubmit: async (values) => {
      try {
        if (isEdit) {
          await dispatch(updateHCP({ id, data: values })).unwrap()
          toast.success('HCP updated successfully')
        } else {
          await dispatch(createHCP(values)).unwrap()
          toast.success('HCP created successfully')
        }
        navigate('/hcp')
      } catch (error) {
        toast.error(`Failed to ${isEdit ? 'update' : 'create'} HCP`)
      }
    },
  })

  if (loading && isEdit) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        {isEdit ? 'Edit HCP' : 'Add New HCP'}
      </Typography>

      <Card>
        <CardContent>
          <Box component="form" onSubmit={formik.handleSubmit}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  required
                  label="Name"
                  name="name"
                  value={formik.values.name}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.name && Boolean(formik.errors.name)}
                  helperText={formik.touched.name && formik.errors.name}
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  required
                  label="Specialty"
                  name="specialty"
                  value={formik.values.specialty}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.specialty && Boolean(formik.errors.specialty)}
                  helperText={formik.touched.specialty && formik.errors.specialty}
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  select
                  label="Hospital"
                  name="hospital_id"
                  value={formik.values.hospital_id}
                  onChange={formik.handleChange}
                >
                  <MenuItem value="">None</MenuItem>
                  {hospitals.map((hospital) => (
                    <MenuItem key={hospital.id} value={hospital.id}>
                      {hospital.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Clinic"
                  name="clinic"
                  value={formik.values.clinic}
                  onChange={formik.handleChange}
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  required
                  label="City"
                  name="city"
                  value={formik.values.city}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.city && Boolean(formik.errors.city)}
                  helperText={formik.touched.city && formik.errors.city}
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  required
                  label="State"
                  name="state"
                  value={formik.values.state}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.state && Boolean(formik.errors.state)}
                  helperText={formik.touched.state && formik.errors.state}
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  required
                  label="Email"
                  name="email"
                  type="email"
                  value={formik.values.email}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.email && Boolean(formik.errors.email)}
                  helperText={formik.touched.email && formik.errors.email}
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  required
                  label="Phone"
                  name="phone"
                  value={formik.values.phone}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.phone && Boolean(formik.errors.phone)}
                  helperText={formik.touched.phone && formik.errors.phone}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Products Interested"
                  name="products_interested"
                  value={formik.values.products_interested}
                  onChange={formik.handleChange}
                  helperText="Comma-separated list of products"
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Notes"
                  name="notes"
                  multiline
                  rows={4}
                  value={formik.values.notes}
                  onChange={formik.handleChange}
                />
              </Grid>

              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={loading}
                  >
                    {loading ? <CircularProgress size={24} /> : isEdit ? 'Update' : 'Create'}
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={() => navigate('/hcp')}
                  >
                    Cancel
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </Box>
        </CardContent>
      </Card>
    </Box>
  )
}

export default HCPForm
