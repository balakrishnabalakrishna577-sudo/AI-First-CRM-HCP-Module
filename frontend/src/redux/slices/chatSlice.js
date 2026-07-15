import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../utils/api'

const initialState = {
  sessionId: null,
  messages: [],
  extractedData: null,
  missingFields: [],
  isComplete: false,
  loading: false,
  error: null,
}

export const startChat = createAsyncThunk(
  'chat/startChat',
  async ({ message, userId }, { rejectWithValue }) => {
    try {
      const response = await api.post('/chat', { message, user_id: userId })
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to start chat')
    }
  }
)

export const continueChat = createAsyncThunk(
  'chat/continueChat',
  async ({ sessionId, message }, { rejectWithValue }) => {
    try {
      const response = await api.post('/chat/continue', {
        session_id: sessionId,
        message,
      })
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to continue chat')
    }
  }
)

export const saveInteraction = createAsyncThunk(
  'chat/saveInteraction',
  async (extractedData, { rejectWithValue }) => {
    try {
      const response = await api.post('/chat/save', { extracted_data: extractedData })
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to save interaction')
    }
  }
)

export const generateSummary = createAsyncThunk(
  'chat/generateSummary',
  async (interactionText, { rejectWithValue }) => {
    try {
      const response = await api.post('/chat/summary', {
        interaction_text: interactionText,
      })
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to generate summary')
    }
  }
)

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    resetChat: (state) => {
      state.sessionId = null
      state.messages = []
      state.extractedData = null
      state.missingFields = []
      state.isComplete = false
      state.error = null
    },
    clearError: (state) => {
      state.error = null
    },
    addMessage: (state, action) => {
      state.messages.push(action.payload)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(startChat.pending, (state, action) => {
        state.loading = true
        state.error = null
        state.messages = [
          { role: 'user', content: action.meta.arg.message },
        ]
      })
      .addCase(startChat.fulfilled, (state, action) => {
        state.loading = false
        state.sessionId = action.payload.session_id
        state.messages.push({ role: 'assistant', content: action.payload.message })
        state.extractedData = action.payload.extracted_data
        state.missingFields = action.payload.missing_fields
        state.isComplete = action.payload.is_complete
      })
      .addCase(startChat.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
        state.messages = []
      })
      .addCase(continueChat.pending, (state, action) => {
        state.loading = true
        state.error = null
        state.messages.push({ role: 'user', content: action.meta.arg.message })
      })
      .addCase(continueChat.fulfilled, (state, action) => {
        state.loading = false
        state.messages.push({ role: 'assistant', content: action.payload.message })
        state.extractedData = action.payload.extracted_data
        state.missingFields = action.payload.missing_fields
        state.isComplete = action.payload.is_complete
      })
      .addCase(continueChat.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
        state.messages.pop()
      })
      .addCase(saveInteraction.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(saveInteraction.fulfilled, (state) => {
        state.loading = false
      })
      .addCase(saveInteraction.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(generateSummary.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(generateSummary.fulfilled, (state) => {
        state.loading = false
      })
      .addCase(generateSummary.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  },
})

export const { resetChat, clearError, addMessage } = chatSlice.actions
export default chatSlice.reducer
