from datetime import date, datetime
from typing import List, Dict, Any, Optional
from pydantic import BaseModel

class DashboardStats(BaseModel):
    total_hcps: int
    todays_visits: int
    pending_followups: int
    completed_meetings: int

class RecentInteraction(BaseModel):
    id: int
    hcp_name: str
    specialty: str
    date: date
    interaction_type: str
    outcome: str

class UpcomingMeeting(BaseModel):
    id: int
    hcp_name: str
    specialty: str
    due_date: date
    notes: Optional[str] = None

class AIInsight(BaseModel):
    insight_type: str  # e.g., "trend", "recommendation", "alert"
    title: str
    description: str
    priority: str  # "high", "medium", "low"

class DashboardResponse(BaseModel):
    stats: DashboardStats
    recent_interactions: List[RecentInteraction]
    upcoming_meetings: List[UpcomingMeeting]
    ai_insights: List[AIInsight]

    class Config:
        from_attributes = True
