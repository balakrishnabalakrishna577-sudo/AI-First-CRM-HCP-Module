import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Box,
  Card,
  CardContent,
  Tabs,
  Tab,
  Typography,
  TextField,
  Button,
  Grid,
  MenuItem,
  Autocomplete,
  Chip,
  Divider,
  CircularProgress,
  Alert,
  Stack,
  InputAdornment,
  Paper,
} from '@mui/material'
import {
  Save as SaveIcon,
  ArrowBack as BackIcon,
  SmartToy as BotIcon,
  Assignment as FormIcon,
  CalendarToday,
  AccessTime,
  MedicalServices,
  Notes,
} from '@mui/icons-material'
import { fetchHCPs } from '../redux/slices/hcpSlice'
import { createInteraction, fetchProducts, createProduct } from '../redux/slices/interactionSlice'
import { toast } from 'react-toastify'

import { useRef } from 'react'
import { useSelector as useReduxSelector } from 'react-redux'
import { startChat, continueChat, resetChat, saveInteraction } from '../redux/slices/chatSlice'
import { Avatar, IconButton } from '@mui/material'
import { Send as SendIcon, Refresh as RefreshIcon, CheckCircle, Person as PersonIcon } from '@mui/icons-material'

const INTERACTION_TYPES = ['Visit', 'Phone Call', 'Email', 'Conference', 'Virtual Meeting', 'AI Chat']
const OUTCOMES = ['Positive', 'Neutral', 'Negative', 'Follow-up Required', 'Sample Provided', 'No Decision']

function StructuredForm({ onSaved }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { id } = useParams()
  const { hcps, loading: hcpLoading } = useSelector((s) => s.hcp)
  const { products, loading: intLoading } = useSelector((s) => s.interaction)

  const [form, setForm] = useState({
    hcp_id: '',
    date: new Date().toISOString().split('T')[0],
    interaction_type: 'Visit',
    meeting_duration: 30,
    outcome: '',
    notes: '',
    follow_up_date: '',
    product_ids: [],
    samples: [],
  })
  const [selectedHCP, setSelectedHCP] = useState(null)
  const [selectedProducts, setSelectedProducts] = useState([])
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    dispatch(fetchHCPs({ page: 1, pageSize: 100 }))
    dispatch(fetchProducts())
  }, [dispatch])

  const validate = () => {
    const e = {}
    if (!form.hcp_id) e.hcp_id = 'Please select a doctor'
    if (!form.date) e.date = 'Date is required'
    if (!form.meeting_duration || form.meeting_duration < 1) e.meeting_duration = 'Duration must be at least 1 min'
    if (!form.outcome.trim()) e.outcome = 'Outcome is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setSaving(true)
    try {
      const payload = {
        ...form,
        hcp_id: Number(form.hcp_id),
        meeting_duration: Number(form.meeting_duration),
        product_ids: selectedProducts.map((p) => p.id),
        samples: [],
      }
      if (!payload.follow_up_date) delete payload.follow_up_date
      await dispatch(createInteraction(payload)).unwrap()
      toast.success('Interaction logged successfully!')
      onSaved?.()
      navigate('/interactions')
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Failed to save interaction')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Grid container spacing={3}>
        {}
        <Grid item xs={12} md={6}>
          <Autocomplete
            options={hcps}
            loading={hcpLoading}
            getOptionLabel={(o) => `${o.name} — ${o.specialty}`}
            value={selectedHCP}
            onChange={(_, val) => {
              setSelectedHCP(val)
              setForm((prev) => ({ ...prev, hcp_id: val?.id || '' }))
              if (errors.hcp_id) setErrors((prev) => ({ ...prev, hcp_id: '' }))
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Healthcare Professional *"
                error={!!errors.hcp_id}
                helperText={errors.hcp_id || 'Search by doctor name or specialty'}
                InputProps={{
                  ...params.InputProps,
                  startAdornment: (
                    <>
                      <InputAdornment position="start">
                        <MedicalServices color="action" />
                      </InputAdornment>
                      {params.InputProps.startAdornment}
                    </>
                  ),
                }}
              />
            )}
            renderOption={(props, option) => (
              <Box component="li" {...props}>
                <Box>
                  <Typography variant="body2" fontWeight={600}>{option.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {option.specialty} · {option.hospital?.name || option.clinic || 'Independent'}
                  </Typography>
                </Box>
              </Box>
            )}
          />
        </Grid>

        {}
        <Grid item xs={12} md={3}>
          <TextField
            fullWidth
            label="Visit Date *"
            type="date"
            value={form.date}
            onChange={handleChange('date')}
            error={!!errors.date}
            helperText={errors.date}
            InputLabelProps={{ shrink: true }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <CalendarToday color="action" fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        {}
        <Grid item xs={12} md={3}>
          <TextField
            fullWidth
            label="Duration (minutes) *"
            type="number"
            value={form.meeting_duration}
            onChange={handleChange('meeting_duration')}
            error={!!errors.meeting_duration}
            helperText={errors.meeting_duration}
            inputProps={{ min: 1, max: 480 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <AccessTime color="action" fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        {}
        <Grid item xs={12} md={4}>
          <TextField
            fullWidth
            select
            label="Interaction Type *"
            value={form.interaction_type}
            onChange={handleChange('interaction_type')}
          >
            {INTERACTION_TYPES.map((t) => (
              <MenuItem key={t} value={t}>{t}</MenuItem>
            ))}
          </TextField>
        </Grid>

        {}
        <Grid item xs={12} md={8}>
          <TextField
            fullWidth
            label="Outcome / Summary *"
            placeholder="Describe the result of this interaction..."
            value={form.outcome}
            onChange={handleChange('outcome')}
            error={!!errors.outcome}
            helperText={errors.outcome}
            multiline
            rows={2}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start" sx={{ alignSelf: 'flex-start', mt: 1.5 }}>
                  <Notes color="action" fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        {}
        <Grid item xs={12} md={6}>
          <Autocomplete
            multiple
            options={products}
            getOptionLabel={(o) => o.name}
            value={selectedProducts}
            onChange={(_, val) => setSelectedProducts(val)}
            renderTags={(val, getTagProps) =>
              val.map((opt, idx) => (
                <Chip label={opt.name} size="small" color="primary" variant="outlined" {...getTagProps({ index: idx })} key={opt.id} />
              ))
            }
            renderInput={(params) => (
              <TextField
                {...params}
                label="Products Discussed"
                placeholder="Select products..."
                helperText="Medications or products discussed during the visit"
              />
            )}
          />
        </Grid>

        {}
        <Grid item xs={12} md={3}>
          <TextField
            fullWidth
            label="Follow-up Date"
            type="date"
            value={form.follow_up_date}
            onChange={handleChange('follow_up_date')}
            InputLabelProps={{ shrink: true }}
            helperText="Optional next meeting date"
          />
        </Grid>

        {}
        <Grid item xs={12}>
          <TextField
            fullWidth
            label="Additional Notes"
            placeholder="Any extra context, observations or action items..."
            value={form.notes}
            onChange={handleChange('notes')}
            multiline
            rows={3}
          />
        </Grid>

        {}
        <Grid item xs={12}>
          <Divider sx={{ mb: 2 }} />
          <Stack direction="row" spacing={2}>
            <Button
              type="submit"
              variant="contained"
              size="large"
              startIcon={saving ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Interaction'}
            </Button>
            <Button
              variant="outlined"
              size="large"
              startIcon={<BackIcon />}
              onClick={() => navigate('/interactions')}
              disabled={saving}
            >
              Cancel
            </Button>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  )
}

function AIChatPanel() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { sessionId, messages, extractedData, isComplete, loading } = useReduxSelector((s) => s.chat)
  const { user } = useReduxSelector((s) => s.auth)

  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async () => {
    if (!message.trim()) return
    const text = message.trim()
    setMessage('')
    try {
      if (!sessionId) {
        await dispatch(startChat({ message: text, userId: user.id })).unwrap()
      } else {
        await dispatch(continueChat({ sessionId, message: text })).unwrap()
      }
    } catch {
      toast.error('Failed to send message')
    }
  }

  const handleSave = async () => {
    if (!extractedData) return
    setSaving(true)
    try {
      const result = await dispatch(saveInteraction(extractedData)).unwrap()
      toast.success(result.message || 'Interaction saved!')
      setTimeout(() => {
        dispatch(resetChat())
        navigate('/interactions')
      }, 1200)
    } catch (err) {
      toast.error(err || 'Failed to save interaction')
    } finally {
      setSaving(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  const FIELD_LABELS = { doctor_name: 'Doctor', specialty: 'Specialty', hospital: 'Hospital', date: 'Date', products: 'Products', outcome: 'Outcome' }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: 520 }}>
      {}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}><BotIcon fontSize="small" /></Avatar>
          <Box>
            <Typography variant="subtitle2" fontWeight={600}>AI Assistant <Chip label="LangGraph + Groq LLM" size="small" color="primary" variant="outlined" sx={{ ml: 1, fontSize: 10 }} /></Typography>
            <Typography variant="caption" color="text.secondary">
              {isComplete ? '✅ All details collected — ready to save' : 'Tell me about your doctor visit...'}
            </Typography>
          </Box>
        </Box>
        <Button size="small" startIcon={<RefreshIcon />} onClick={() => { dispatch(resetChat()); toast.info('Chat reset') }} disabled={loading || saving}>
          New Chat
        </Button>
      </Box>

      {}
      <Paper variant="outlined" sx={{ flex: 1, overflowY: 'auto', p: 1.5, bgcolor: 'background.default', borderRadius: 2 }}>
        {messages.length === 0 ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center', gap: 1 }}>
            <BotIcon sx={{ fontSize: 52, color: 'text.disabled' }} />
            <Typography variant="body2" color="text.secondary">
              Describe your visit in plain language — the AI will extract all the details.
            </Typography>
            <Paper sx={{ p: 1.5, maxWidth: 360, borderRadius: 2, bgcolor: 'background.paper' }}>
              <Typography variant="caption" fontStyle="italic" color="text.secondary">
                "Met Dr. Priya Reddy at KIMS Hospital today. Discussed CardioX and HeartPlus — she was very positive and agreed to prescribe CardioX."
              </Typography>
            </Paper>
          </Box>
        ) : (
          <>
            {messages.map((msg, i) => (
              <Box key={i} sx={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', mb: 1.5 }}>
                <Box sx={{ display: 'flex', flexDirection: msg.role === 'user' ? 'row-reverse' : 'row', gap: 0.8, maxWidth: '75%' }}>
                  <Avatar sx={{ bgcolor: msg.role === 'user' ? 'secondary.main' : 'primary.main', width: 30, height: 30, flexShrink: 0 }}>
                    {msg.role === 'user' ? <PersonIcon fontSize="small" /> : <BotIcon fontSize="small" />}
                  </Avatar>
                  <Paper elevation={1} sx={{ p: 1.2, bgcolor: msg.role === 'user' ? 'primary.main' : 'background.paper', color: msg.role === 'user' ? 'white' : 'text.primary', borderRadius: msg.role === 'user' ? '12px 3px 12px 12px' : '3px 12px 12px 12px' }}>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', fontSize: '0.85rem' }}>{msg.content}</Typography>
                  </Paper>
                </Box>
              </Box>
            ))}
            {loading && (
              <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                <Avatar sx={{ bgcolor: 'primary.main', width: 30, height: 30 }}><BotIcon fontSize="small" /></Avatar>
                <Paper sx={{ p: 1.2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CircularProgress size={12} /><Typography variant="caption">Thinking...</Typography>
                </Paper>
              </Box>
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </Paper>

      {}
      {isComplete && extractedData && (
        <Alert severity="success" icon={<CheckCircle />} sx={{ mt: 1 }}
          action={
            <Button size="small" variant="contained" color="success"
              startIcon={saving ? <CircularProgress size={12} color="inherit" /> : <SaveIcon />}
              onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          }>
          <Typography variant="caption" fontWeight={600}>Interaction complete! </Typography>
          <Stack direction="row" flexWrap="wrap" gap={0.5} sx={{ mt: 0.5 }}>
            {Object.entries(FIELD_LABELS).map(([k, label]) => {
              const v = extractedData[k]
              if (!v) return null
              return <Chip key={k} label={`${label}: ${Array.isArray(v) ? v.join(', ') : v}`} size="small" color="success" variant="outlined" />
            })}
          </Stack>
        </Alert>
      )}

      {}
      <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
        <TextField
          fullWidth size="small"
          placeholder={isComplete ? 'Saved! Start a new chat for another visit.' : 'Type your message... (Enter to send)'}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyPress={handleKeyPress}
          disabled={loading || isComplete || saving}
          multiline maxRows={3}
        />
        <IconButton color="primary" onClick={handleSend}
          disabled={loading || !message.trim() || isComplete || saving}
          sx={{ bgcolor: 'primary.main', color: 'white', borderRadius: 2, '&:hover': { bgcolor: 'primary.dark' }, '&.Mui-disabled': { bgcolor: 'action.disabledBackground' } }}>
          <SendIcon />
        </IconButton>
      </Box>
    </Box>
  )
}

export default function InteractionForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState(searchParams.get('tab') === 'ai' ? 1 : 0)

  return (
    <Box>
      {}
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
        <Button variant="text" startIcon={<BackIcon />} onClick={() => navigate('/interactions')}>
          Back
        </Button>
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Log Interaction
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Use the structured form or describe the visit in natural language to the AI assistant
          </Typography>
        </Box>
      </Box>

      <Card>
        {}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 3, pt: 1 }}>
          <Tabs value={tab} onChange={(_, v) => setTab(v)} aria-label="log interaction mode">
            <Tab
              icon={<FormIcon fontSize="small" />}
              iconPosition="start"
              label="Structured Form"
              sx={{ fontWeight: 600, textTransform: 'none' }}
            />
            <Tab
              icon={<BotIcon fontSize="small" />}
              iconPosition="start"
              label={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  AI Chat
                  <Chip label="LangGraph" size="small" color="primary" sx={{ fontSize: 10, height: 18 }} />
                </Box>
              }
              sx={{ fontWeight: 600, textTransform: 'none' }}
            />
          </Tabs>
        </Box>

        <CardContent sx={{ p: 3 }}>
          {tab === 0 && (
            <>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Fill in the form below to log a new HCP interaction. Fields marked * are required.
              </Typography>
              <StructuredForm />
            </>
          )}
          {tab === 1 && (
            <>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Describe your visit in plain language. The AI (powered by <strong>LangGraph + Groq LLM</strong>) will extract all the details and guide you through completing the log.
              </Typography>
              <AIChatPanel />
            </>
          )}
        </CardContent>
      </Card>
    </Box>
  )
}
