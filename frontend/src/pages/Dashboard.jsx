import React, { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Chip,
  List,
  ListItem,
  ListItemText,
  CircularProgress,
  Alert,
  Paper,
} from '@mui/material'
import {
  People as PeopleIcon,
  Event as EventIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon,
  TrendingUp,
  Warning,
  Lightbulb,
} from '@mui/icons-material'
import { fetchDashboardData } from '../redux/slices/dashboardSlice'
import { format } from 'date-fns'

const Dashboard = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { stats, recentInteractions, upcomingMeetings, aiInsights, loading, error } = useSelector(
    (state) => state.dashboard
  )

  useEffect(() => {
    dispatch(fetchDashboardData())
  }, [dispatch])

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 2 }}>
        {error}
      </Alert>
    )
  }

  const statCards = [
    {
      title: 'Total HCPs',
      value: stats.total_hcps,
      icon: <PeopleIcon sx={{ fontSize: 40 }} />,
      color: '#1976d2',
      bgColor: '#e3f2fd',
    },
    {
      title: "Today's Visits",
      value: stats.todays_visits,
      icon: <EventIcon sx={{ fontSize: 40 }} />,
      color: '#2e7d32',
      bgColor: '#e8f5e9',
    },
    {
      title: 'Pending Follow-ups',
      value: stats.pending_followups,
      icon: <ScheduleIcon sx={{ fontSize: 40 }} />,
      color: '#ed6c02',
      bgColor: '#fff3e0',
    },
    {
      title: 'Completed Meetings',
      value: stats.completed_meetings,
      icon: <CheckCircleIcon sx={{ fontSize: 40 }} />,
      color: '#9c27b0',
      bgColor: '#f3e5f5',
    },
  ]

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'error'
      case 'medium':
        return 'warning'
      case 'low':
        return 'success'
      default:
        return 'default'
    }
  }

  const getInsightIcon = (type) => {
    switch (type) {
      case 'alert':
        return <Warning />
      case 'trend':
        return <TrendingUp />
      case 'recommendation':
        return <Lightbulb />
      default:
        return <Lightbulb />
    }
  }

  return (
    <Box>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4" fontWeight="bold">
          Dashboard
        </Typography>
        <Button variant="contained" onClick={() => navigate('/ai-chat')}>
          Log New Interaction
        </Button>
      </Box>

      {}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {statCards.map((stat, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card
              className="card-hover"
              sx={{
                height: '100%',
                borderLeft: `4px solid ${stat.color}`,
              }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography color="text.secondary" variant="body2" gutterBottom>
                      {stat.title}
                    </Typography>
                    <Typography variant="h4" fontWeight="bold">
                      {stat.value}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      backgroundColor: stat.bgColor,
                      color: stat.color,
                      p: 1.5,
                      borderRadius: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {stat.icon}
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        {}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" fontWeight="600">
                  Recent Interactions
                </Typography>
                <Button size="small" onClick={() => navigate('/interactions')}>
                  View All
                </Button>
              </Box>
              {recentInteractions.length === 0 ? (
                <Typography color="text.secondary">No recent interactions</Typography>
              ) : (
                <List>
                  {recentInteractions.map((interaction) => (
                    <ListItem
                      key={interaction.id}
                      sx={{
                        borderLeft: '3px solid',
                        borderColor: 'primary.main',
                        mb: 1,
                        backgroundColor: 'background.default',
                        borderRadius: 1,
                      }}
                    >
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="subtitle2" fontWeight="600">
                              {interaction.hcp_name}
                            </Typography>
                            <Chip label={interaction.specialty} size="small" />
                          </Box>
                        }
                        secondary={
                          <>
                            <Typography variant="body2" color="text.secondary">
                              {format(new Date(interaction.date), 'MMM dd, yyyy')} • {interaction.interaction_type}
                            </Typography>
                            <Typography variant="body2" sx={{ mt: 0.5 }}>
                              {interaction.outcome}
                            </Typography>
                          </>
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        {}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight="600" gutterBottom>
                Upcoming Meetings
              </Typography>
              {upcomingMeetings.length === 0 ? (
                <Typography color="text.secondary">No upcoming meetings</Typography>
              ) : (
                <List>
                  {upcomingMeetings.map((meeting) => (
                    <ListItem
                      key={meeting.id}
                      sx={{
                        borderLeft: '3px solid',
                        borderColor: 'success.main',
                        mb: 1,
                        backgroundColor: 'background.default',
                        borderRadius: 1,
                      }}
                    >
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="subtitle2" fontWeight="600">
                              {meeting.hcp_name}
                            </Typography>
                            <Chip label={meeting.specialty} size="small" />
                          </Box>
                        }
                        secondary={
                          <>
                            <Typography variant="body2" color="text.secondary">
                              {format(new Date(meeting.due_date), 'MMM dd, yyyy')}
                            </Typography>
                            {meeting.notes && (
                              <Typography variant="body2" sx={{ mt: 0.5 }}>
                                {meeting.notes}
                              </Typography>
                            )}
                          </>
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        {}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight="600" gutterBottom>
                AI Insights
              </Typography>
              {aiInsights.length === 0 ? (
                <Typography color="text.secondary">No insights available</Typography>
              ) : (
                <Grid container spacing={2}>
                  {aiInsights.map((insight, index) => (
                    <Grid item xs={12} md={6} key={index}>
                      <Paper
                        elevation={0}
                        sx={{
                          p: 2,
                          backgroundColor: 'background.default',
                          borderLeft: '4px solid',
                          borderColor: `${getPriorityColor(insight.priority)}.main`,
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                          <Box
                            sx={{
                              color: `${getPriorityColor(insight.priority)}.main`,
                              mt: 0.5,
                            }}
                          >
                            {getInsightIcon(insight.insight_type)}
                          </Box>
                          <Box sx={{ flex: 1 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                              <Typography variant="subtitle2" fontWeight="600">
                                {insight.title}
                              </Typography>
                              <Chip
                                label={insight.priority}
                                size="small"
                                color={getPriorityColor(insight.priority)}
                              />
                            </Box>
                            <Typography variant="body2" color="text.secondary">
                              {insight.description}
                            </Typography>
                          </Box>
                        </Box>
                      </Paper>
                    </Grid>
                  ))}
                </Grid>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}

export default Dashboard
