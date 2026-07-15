import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../utils/api'

const initialState = {
  interactions: [],
  currentInteraction: null,
  products: [],
  total: 0,
  page: 1,
  pageSize: 10,
  loading: false,
  error: null,
}

export const fetchInteractions = createAsyncThunk(
  'interaction/fetchInteractions',
  async ({ page = 1, pageSize = 10, hcpId = null, startDate = null, endDate = null }, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        page_size: pageSize.toString(),
      })

      if (hcpId) params.append('hcp_id', hcpId.toString())
      if (startDate) params.append('start_date', startDate)
      if (endDate) params.append('end_date', endDate)

      const response = await api.get(`/interaction?${params.toString()}`)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to fetch interactions')
    }
  }
)

export const fetchInteractionById = createAsyncThunk(
  'interaction/fetchInteractionById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await api.get(`/interaction/${id}`)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to fetch interaction')
    }
  }
)

export const createInteraction = createAsyncThunk(
  'interaction/createInteraction',
  async (interactionData, { rejectWithValue }) => {
    try {
      const response = await api.post('/interaction', interactionData)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to create interaction')
    }
  }
)

export const updateInteraction = createAsyncThunk(
  'interaction/updateInteraction',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await api.put(`/interaction/${id}`, data)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to update interaction')
    }
  }
)

export const deleteInteraction = createAsyncThunk(
  'interaction/deleteInteraction',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/interaction/${id}`)
      return id
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to delete interaction')
    }
  }
)

export const fetchProducts = createAsyncThunk(
  'interaction/fetchProducts',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/interaction/products')
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to fetch products')
    }
  }
)

export const createProduct = createAsyncThunk(
  'interaction/createProduct',
  async (productData, { rejectWithValue }) => {
    try {
      const response = await api.post('/interaction/products', productData)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to create product')
    }
  }
)

const interactionSlice = createSlice({
  name: 'interaction',
  initialState,
  reducers: {
    clearCurrentInteraction: (state) => {
      state.currentInteraction = null
    },
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInteractions.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchInteractions.fulfilled, (state, action) => {
        state.loading = false
        state.interactions = action.payload.data
        state.total = action.payload.total
        state.page = action.payload.page
        state.pageSize = action.payload.page_size
      })
      .addCase(fetchInteractions.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(fetchInteractionById.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchInteractionById.fulfilled, (state, action) => {
        state.loading = false
        state.currentInteraction = action.payload
      })
      .addCase(fetchInteractionById.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(createInteraction.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(createInteraction.fulfilled, (state, action) => {
        state.loading = false
        state.interactions.unshift(action.payload)
      })
      .addCase(createInteraction.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(updateInteraction.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(updateInteraction.fulfilled, (state, action) => {
        state.loading = false
        const index = state.interactions.findIndex((i) => i.id === action.payload.id)
        if (index !== -1) {
          state.interactions[index] = action.payload
        }
        state.currentInteraction = action.payload
      })
      .addCase(updateInteraction.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(deleteInteraction.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(deleteInteraction.fulfilled, (state, action) => {
        state.loading = false
        state.interactions = state.interactions.filter((i) => i.id !== action.payload)
      })
      .addCase(deleteInteraction.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.products = action.payload
      })
      .addCase(createProduct.fulfilled, (state, action) => {
        state.products.push(action.payload)
      })
  },
})

export const { clearCurrentInteraction, clearError } = interactionSlice.actions
export default interactionSlice.reducer
