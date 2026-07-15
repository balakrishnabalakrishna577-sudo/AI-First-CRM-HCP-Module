import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  Box, TextField, IconButton, Typography, Avatar, Chip, Stack,
  CircularProgress, Tooltip, Fade, Paper, Button,
} from '@mui/material'
import {
  Send as SendIcon, SmartToy as BotIcon, Person as PersonIcon,
  Add as NewIcon, Save as SaveIcon, ContentCopy as CopyIcon,
  CheckCircleOutline,
} from '@mui/icons-material'
import { startChat, continueChat, resetChat, saveInteraction } from '../redux/slices/chatSlice'
import { toast } from 'react-toastify'

const FIELD_LABELS = {
  doctor_name: 'Doctor', specialty: 'Specialty', hospital: 'Hospital',
  date: 'Date', products: 'Products', outcome: 'Outcome',
}

const SUGGESTIONS = [
  'Met Dr. Priya Sharma at Apollo Hospital today, discussed CardioX — very positive',
  'Visited Dr. Rajesh Mehta at KIMS, cardiologist, talked about HeartPlus and NeuroFix',
  'Spoke with Dr. Anita Singh, Oncologist at Fortis, 30 min meeting, great interest in OncoCare',
]

function TypingDots() {
  return (
    <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center', py: 0.5 }}>
      {[0, 1, 2].map((i) => (
        <Box key={i} sx={{
          width: 7, height: 7, borderRadius: '50%', bgcolor: 'text.disabled',
          animation: 'bounce 1.2s infinite', animationDelay: `${i * 0.2}s`,
          '@keyframes bounce': {
            '0%,80%,100%': { transform: 'scale(0.8)', opacity: 0.4 },
            '40%': { transform: 'scale(1.2)', opacity: 1 },
          },
        }} />
      ))}
    </Box>
  )
}

function useTypewriter(text, speed = 18) {
  const [displayed, setDisplayed] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!text) { setDisplayed(''); setDone(false); return }
    setDisplayed('')
    setDone(false)
    let i = 0
    const id = setInterval(() => {
      i++
      setDisplayed(text.slice(0, i))
      if (i >= text.length) { clearInterval(id); setDone(true) }
    }, speed)
    return () => clearInterval(id)
  }, [text, speed])

  return { displayed, done }
}

function BotBubble({ content, isLatest }) {
  const { displayed, done } = useTypewriter(isLatest ? content : null, 16)
  const shown = isLatest ? displayed : content
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Box sx={{ position: 'relative', '&:hover .copy-btn': { opacity: 1 } }}>
      <Paper elevation={0} sx={{
        px: 2, py: 1.5,
        borderRadius: '4px 18px 18px 18px',
        bgcolor: 'background.paper',
        border: '1px solid', borderColor: 'divider',
        '& p': { margin: 0, lineHeight: 1.7 },
        '& p+p': { mt: 1 },
        '& ul,& ol': { pl: 2.5, mt: 0.5, mb: 0.5 },
        '& li': { mb: 0.25 },
        '& strong': { fontWeight: 700 },
        '& code': { bgcolor: 'action.hover', px: 0.6, py: 0.1, borderRadius: 0.5, fontFamily: 'monospace', fontSize: '0.85em' },
        '& pre': { bgcolor: 'action.hover', p: 1.5, borderRadius: 1, overflow: 'auto', mt: 0.5 },
      }}>
        <Typography variant="body2" component="div" sx={{ fontSize: '0.92rem', lineHeight: 1.7 }}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{shown}</ReactMarkdown>
        </Typography>
        {isLatest && !done && (
          <Box component="span" sx={{
            display: 'inline-block', width: 2, height: '1em',
            bgcolor: 'text.primary', ml: 0.3, verticalAlign: 'text-bottom',
            animation: 'blink 0.7s step-end infinite',
            '@keyframes blink': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0 } },
          }} />
        )}
      </Paper>
      <Tooltip title={copied ? 'Copied!' : 'Copy'}>
        <IconButton className="copy-btn" size="small" onClick={handleCopy} sx={{
          position: 'absolute', bottom: -26, left: 4, opacity: 0,
          transition: 'opacity 0.2s', color: 'text.secondary', p: 0.4,
        }}>
          {copied
            ? <CheckCircleOutline sx={{ fontSize: 14, color: 'success.main' }} />
            : <CopyIcon sx={{ fontSize: 14 }} />}
        </IconButton>
      </Tooltip>
    </Box>
  )
}

function MessageBubble({ msg, isLatest }) {
  const isUser = msg.role === 'user'

  return (
    <Fade in timeout={250}>
      <Box sx={{
        display: 'flex', gap: 1.5,
        flexDirection: isUser ? 'row-reverse' : 'row',
        alignItems: 'flex-start', mb: 2.5, px: 1,
      }}>
        <Avatar sx={{
          width: 34, height: 34, flexShrink: 0, mt: 0.5,
          bgcolor: isUser ? 'primary.main' : '#10a37f',
        }}>
          {isUser ? <PersonIcon sx={{ fontSize: 18 }} /> : <BotIcon sx={{ fontSize: 18 }} />}
        </Avatar>

        <Box sx={{ maxWidth: '78%' }}>
          <Typography variant="caption" sx={{
            color: 'text.secondary', mb: 0.5, display: 'block',
            textAlign: isUser ? 'right' : 'left', fontWeight: 600,
          }}>
            {isUser ? 'You' : 'AI Assistant'}
          </Typography>

          {isUser ? (
            <Paper elevation={0} sx={{
              px: 2, py: 1.5,
              borderRadius: '18px 4px 18px 18px',
              bgcolor: 'primary.main', color: 'white',
            }}>
              <Typography variant="body2" sx={{ fontSize: '0.92rem', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                {msg.content}
              </Typography>
            </Paper>
          ) : (
            <BotBubble content={msg.content} isLatest={isLatest} />
          )}
        </Box>
      </Box>
    </Fade>
  )
}

export default function AIChat() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { sessionId, messages, extractedData, isComplete, loading } = useSelector((s) => s.chat)
  const { user } = useSelector((s) => s.auth)

  const [input, setInput] = useState('')
  const [saving, setSaving] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  useEffect(() => {
    if (!loading) setTimeout(() => inputRef.current?.focus(), 50)
  }, [loading])

  const handleSend = useCallback(async () => {
    const text = input.trim()
    if (!text || loading || isComplete) return
    setInput('')
    try {
      if (!sessionId) {
        await dispatch(startChat({ message: text, userId: user.id })).unwrap()
      } else {
        await dispatch(continueChat({ sessionId, message: text })).unwrap()
      }
    } catch {
      toast.error('Failed to send message')
    }
  }, [input, loading, isComplete, sessionId, dispatch, user.id])

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  const handleSave = async () => {
    if (!extractedData) return
    setSaving(true)
    try {
      const result = await dispatch(saveInteraction(extractedData)).unwrap()
      toast.success(result.message || 'Interaction saved!')
      setTimeout(() => { dispatch(resetChat()); navigate('/interactions') }, 1200)
    } catch (err) {
      toast.error(err || 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const lastBotIndex = messages.reduce((acc, m, i) => m.role === 'assistant' ? i : acc, -1)
  const isEmpty = messages.length === 0

  return (
    <Box sx={{
      display: 'flex', flexDirection: 'column',
      height: 'calc(100vh - 90px)',
      bgcolor: 'background.default', borderRadius: 3,
      overflow: 'hidden', border: '1px solid', borderColor: 'divider',
    }}>
      <Box sx={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        px: 2.5, py: 1.5, borderBottom: '1px solid', borderColor: 'divider',
        bgcolor: 'background.paper',
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
          <Avatar sx={{ bgcolor: '#10a37f', width: 32, height: 32 }}>
            <BotIcon sx={{ fontSize: 18 }} />
          </Avatar>
          <Box>
            <Typography variant="subtitle2" fontWeight={700}>
              AI Assistant
              <Chip label="LangGraph + Groq" size="small" sx={{ ml: 1, fontSize: 10, height: 18, bgcolor: '#10a37f', color: 'white' }} />
            </Typography>
            <Typography variant="caption" color={isComplete ? 'success.main' : 'text.secondary'}>
              {isComplete ? '✅ Ready to save' : loading ? 'Thinking...' : 'Online'}
            </Typography>
          </Box>
        </Box>
        <Tooltip title="New conversation">
          <IconButton size="small" onClick={() => { dispatch(resetChat()); toast.info('New chat started') }} disabled={loading || saving}>
            <NewIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{
        flex: 1, overflowY: 'auto',
        px: { xs: 1, md: 6 }, py: 3,
        scrollbarWidth: 'thin',
        '&::-webkit-scrollbar': { width: 4 },
        '&::-webkit-scrollbar-thumb': { bgcolor: 'divider', borderRadius: 2 },
      }}>
        {isEmpty ? (
          <Box sx={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', minHeight: '50%', textAlign: 'center', gap: 2, mt: 4,
          }}>
            <Avatar sx={{ bgcolor: '#10a37f', width: 56, height: 56 }}>
              <BotIcon sx={{ fontSize: 30 }} />
            </Avatar>
            <Box>
              <Typography variant="h5" fontWeight={700} gutterBottom>AI CRM Assistant</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>
                Describe your doctor visit in natural language. I'll extract all the details and help you log the interaction.
              </Typography>
            </Box>
            <Stack direction="column" spacing={1} sx={{ mt: 1, width: '100%', maxWidth: 480 }}>
              {SUGGESTIONS.map((s, i) => (
                <Paper key={i} onClick={() => { setInput(s); inputRef.current?.focus() }}
                  elevation={0} sx={{
                    p: 1.5, border: '1px solid', borderColor: 'divider', borderRadius: 2,
                    cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s',
                    '&:hover': { borderColor: 'primary.main', bgcolor: 'action.hover' },
                  }}>
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.82rem' }}>
                    "{s}"
                  </Typography>
                </Paper>
              ))}
            </Stack>
          </Box>
        ) : (
          <>
            {messages.map((msg, i) => (
              <MessageBubble
                key={i}
                msg={msg}
                isLatest={msg.role === 'assistant' && i === lastBotIndex && !loading}
              />
            ))}
            {loading && (
              <Fade in>
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', mb: 2, px: 1 }}>
                  <Avatar sx={{ width: 34, height: 34, bgcolor: '#10a37f', mt: 0.5 }}>
                    <BotIcon sx={{ fontSize: 18 }} />
                  </Avatar>
                  <Paper elevation={0} sx={{ px: 2, py: 1.5, borderRadius: '4px 18px 18px 18px', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
                    <TypingDots />
                  </Paper>
                </Box>
              </Fade>
            )}
          </>
        )}
        <div ref={bottomRef} />
      </Box>

      {isComplete && extractedData && (
        <Fade in>
          <Box sx={{
            mx: 3, mb: 1, p: 1.5, borderRadius: 2,
            bgcolor: '#f0fdf4', border: '1px solid #86efac',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            gap: 1, flexWrap: 'wrap',
          }}>
            <Stack direction="row" flexWrap="wrap" gap={0.6} sx={{ flex: 1 }}>
              {Object.entries(FIELD_LABELS).map(([k, label]) => {
                const v = extractedData[k]
                if (!v) return null
                return (
                  <Chip key={k} size="small"
                    label={`${label}: ${Array.isArray(v) ? v.join(', ') : v}`}
                    sx={{ bgcolor: '#dcfce7', color: '#166534', fontSize: '0.72rem' }}
                  />
                )
              })}
            </Stack>
            <Button variant="contained" size="small" color="success"
              startIcon={saving ? <CircularProgress size={14} color="inherit" /> : <SaveIcon />}
              onClick={handleSave} disabled={saving}
              sx={{ flexShrink: 0, borderRadius: 2 }}>
              {saving ? 'Saving...' : 'Save Interaction'}
            </Button>
          </Box>
        </Fade>
      )}

      <Box sx={{ px: { xs: 1.5, md: 6 }, pb: 2, pt: 1, bgcolor: 'background.default' }}>
        <Paper elevation={0} sx={{
          display: 'flex', alignItems: 'flex-end', gap: 1,
          border: '1.5px solid', borderColor: 'divider', borderRadius: 3,
          px: 1.5, py: 0.8, bgcolor: 'background.paper',
          transition: 'border-color 0.2s',
          '&:focus-within': { borderColor: 'primary.main' },
        }}>
          <TextField
            inputRef={inputRef}
            fullWidth multiline maxRows={6}
            variant="standard"
            placeholder={isComplete
              ? 'Interaction saved — start a new chat to log another visit'
              : 'Describe your doctor visit... (Enter to send)'}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            disabled={loading || isComplete || saving}
            InputProps={{ disableUnderline: true }}
            sx={{ '& textarea': { fontSize: '0.93rem', lineHeight: 1.6 } }}
          />
          <Tooltip title="Send (Enter)">
            <span>
              <IconButton color="primary" onClick={handleSend}
                disabled={!input.trim() || loading || isComplete || saving}
                sx={{
                  mb: 0.3,
                  bgcolor: input.trim() && !loading && !isComplete ? 'primary.main' : 'action.disabledBackground',
                  color: input.trim() && !loading && !isComplete ? 'white' : 'text.disabled',
                  borderRadius: 2, p: 0.8, transition: 'all 0.15s',
                  '&:hover': { bgcolor: input.trim() && !loading && !isComplete ? 'primary.dark' : undefined },
                }}>
                {loading ? <CircularProgress size={18} color="inherit" /> : <SendIcon sx={{ fontSize: 18 }} />}
              </IconButton>
            </span>
          </Tooltip>
        </Paper>
        <Typography variant="caption" color="text.disabled" sx={{ display: 'block', textAlign: 'center', mt: 0.5 }}>
          Powered by LangGraph + Groq LLM · Enter to send · Shift+Enter for new line
        </Typography>
      </Box>
    </Box>
  )
}
