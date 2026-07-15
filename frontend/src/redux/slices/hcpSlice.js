import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../utils/api'

const initialState = {
  hcps: [],
  currentHCP: null,
  hospitals: [],
  total: 0,
  page: 1,
  pageSize: 10,
  loading: false,
  error: null,
}

export const fetchHCPs = createAsyncThunk(
  'hcp/fetchHCPs',
  async ({ page = 1, pageSize = 10, search = '', specialty = '', city = '' }, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        page_size: pageSize.toString(),
      })

      if (search) params.append('search', search)
      if (specialty) params.append('specialty', specialty)
      if (city) params.append('city', city)

      const response = await api.get(`/hcp?${params.toString()}`)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to fetch HCPs')
    }
  }
)

export const fetchHCPById = createAsyncThunk(
  'hcp/fetchHCPById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await api.get(`/hcp/${id}`)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to fetch HCP')
    }
  }
)

export const createHCP = createAsyncThunk(
  'hcp/createHCP',
  async (hcpData, { rejectWithValue }) => {
    try {
      const response = await api.post('/hcp', hcpData)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to create HCP')
    }
  }
)

export const updateHCP = createAsyncThunk(
  'hcp/updateHCP',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await api.put(`/hcp/${id}`, data)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to update HCP')
    }
  }
)

export const deleteHCP = createAsyncThunk(
  'hcp/deleteHCP',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/hcp/${id}`)
      return id
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to delete HCP')
    }
  }
)

export const fetchHospitals = createAsyncThunk(
  'hcp/fetchHospitals',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/hcp/hospitals')
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to fetch hospitals')
    }
  }
)

export const createHospital = createAsyncThunk(
  'hcp/createHospital',
  async (hospitalData, { rejectWithValue }) => {
    try {
      const response = await api.post('/hcp/hospitals', hospitalData)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to create hospital')
    }
  }
)

const hcpSlice = createSlice({
  name: 'hcp',
  initialState,
  reducers: {
    clearCurrentHCP: (state) => {
      state.currentHCP = null
    },
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHCPs.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchHCPs.fulfilled, (state, action) => {
        state.loading = false
        state.hcps = action.payload.data
        state.total = action.payload.total
        state.page = action.payload.page
        state.pageSize = action.payload.page_size
      })
      .addCase(fetchHCPs.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(fetchHCPById.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchHCPById.fulfilled, (state, action) => {
        state.loading = false
        state.currentHCP = action.payload
      })
      .addCase(fetchHCPById.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(createHCP.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(createHCP.fulfilled, (state, action) => {
        state.loading = false
        state.hcps.unshift(action.payload)
      })
      .addCase(createHCP.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(updateHCP.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(updateHCP.fulfilled, (state, action) => {
        state.loading = false
        const index = state.hcps.findIndex((hcp) => hcp.id === action.payload.id)
        if (index !== -1) {
          state.hcps[index] = action.payload
        }
        state.currentHCP = action.payload
      })
      .addCase(updateHCP.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(deleteHCP.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(deleteHCP.fulfilled, (state, action) => {
        state.loading = false
        state.hcps = state.hcps.filter((hcp) => hcp.id !== action.payload)
      })
      .addCase(deleteHCP.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(fetchHospitals.fulfilled, (state, action) => {
        state.hospitals = action.payload
      })
      .addCase(createHospital.fulfilled, (state, action) => {
        state.hospitals.push(action.payload)
      })
  },
})

export const { clearCurrentHCP, clearError } = hcpSlice.actions
export default hcpSlice.reducer
