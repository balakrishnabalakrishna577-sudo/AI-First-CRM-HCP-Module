import { configureStore } from '@reduxjs/toolkit'
import authReducer from './slices/authSlice'
import hcpReducer from './slices/hcpSlice'
import interactionReducer from './slices/interactionSlice'
import chatReducer from './slices/chatSlice'
import dashboardReducer from './slices/dashboardSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    hcp: hcpReducer,
    interaction: interactionReducer,
    chat: chatReducer,
    dashboard: dashboardReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
    }),
  devTools: import.meta.env.MODE !== 'production',
})
