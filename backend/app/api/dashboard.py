from typing import Any
from datetime import date, datetime, timedelta
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from app.core.dependencies import get_current_active_user
from app.database.session import get_db
from app.models.models import HCP, Interaction, FollowUp, User
from app.schemas.dashboard import DashboardResponse, DashboardStats, RecentInteraction, UpcomingMeeting, AIInsight

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("", response_model=DashboardResponse)
def get_dashboard_data(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    today = date.today()

    total_hcps = db.query(HCP).count()

    todays_visits = db.query(Interaction).filter(
        Interaction.user_id == current_user.id,
        Interaction.date == today
    ).count()

    pending_followups = db.query(FollowUp).filter(
        FollowUp.user_id == current_user.id,
        FollowUp.status == "Pending",
        FollowUp.due_date >= today
    ).count()

    thirty_days_ago = today - timedelta(days=30)
    completed_meetings = db.query(Interaction).filter(
        Interaction.user_id == current_user.id,
        Interaction.date >= thirty_days_ago
    ).count()

    stats = DashboardStats(
        total_hcps=total_hcps,
        todays_visits=todays_visits,
        pending_followups=pending_followups,
        completed_meetings=completed_meetings
    )

    recent_interactions_query = db.query(
        Interaction.id,
        HCP.name.label("hcp_name"),
        HCP.specialty,
        Interaction.date,
        Interaction.interaction_type,
        Interaction.outcome
    ).join(HCP).filter(
        Interaction.user_id == current_user.id
    ).order_by(Interaction.date.desc()).limit(5).all()

    recent_interactions = [
        RecentInteraction(
            id=interaction.id,
            hcp_name=interaction.hcp_name,
            specialty=interaction.specialty,
            date=interaction.date,
            interaction_type=interaction.interaction_type,
            outcome=interaction.outcome
        )
        for interaction in recent_interactions_query
    ]

    next_week = today + timedelta(days=7)
    upcoming_query = db.query(
        FollowUp.id,
        HCP.name.label("hcp_name"),
        HCP.specialty,
        FollowUp.due_date,
        FollowUp.notes
    ).join(HCP).filter(
        FollowUp.user_id == current_user.id,
        FollowUp.status == "Pending",
        and_(FollowUp.due_date >= today, FollowUp.due_date <= next_week)
    ).order_by(FollowUp.due_date).limit(5).all()

    upcoming_meetings = [
        UpcomingMeeting(
            id=meeting.id,
            hcp_name=meeting.hcp_name,
            specialty=meeting.specialty,
            due_date=meeting.due_date,
            notes=meeting.notes
        )
        for meeting in upcoming_query
    ]

    ai_insights = generate_ai_insights(db, current_user, today)

    return {
        "stats": stats,
        "recent_interactions": recent_interactions,
        "upcoming_meetings": upcoming_meetings,
        "ai_insights": ai_insights
    }

def generate_ai_insights(db: Session, current_user: User, today: date) -> list[AIInsight]:
    insights = []

    overdue_count = db.query(FollowUp).filter(
        FollowUp.user_id == current_user.id,
        FollowUp.status == "Pending",
        FollowUp.due_date < today
    ).count()

    if overdue_count > 0:
        insights.append(AIInsight(
            insight_type="alert",
            title="Overdue Follow-ups",
            description=f"You have {overdue_count} overdue follow-up(s). Consider rescheduling these meetings soon.",
            priority="high"
        ))

    last_week = today - timedelta(days=7)
    this_week_count = db.query(Interaction).filter(
        Interaction.user_id == current_user.id,
        Interaction.date >= last_week
    ).count()

    two_weeks_ago = today - timedelta(days=14)
    last_week_count = db.query(Interaction).filter(
        Interaction.user_id == current_user.id,
        and_(Interaction.date >= two_weeks_ago, Interaction.date < last_week)
    ).count()

    if this_week_count > last_week_count:
        insights.append(AIInsight(
            insight_type="trend",
            title="Increased Activity",
            description=f"Your meeting activity is up {((this_week_count - last_week_count) / max(last_week_count, 1) * 100):.0f}% this week compared to last week.",
            priority="medium"
        ))
    elif this_week_count < last_week_count and last_week_count > 0:
        insights.append(AIInsight(
            insight_type="trend",
            title="Decreased Activity",
            description=f"Your meeting activity is down {((last_week_count - this_week_count) / last_week_count * 100):.0f}% this week. Consider scheduling more meetings.",
            priority="medium"
        ))

    top_specialty = db.query(
        HCP.specialty,
        func.count(Interaction.id).label("interaction_count")
    ).join(Interaction).filter(
        Interaction.user_id == current_user.id
    ).group_by(HCP.specialty).order_by(func.count(Interaction.id).desc()).first()

    if top_specialty:
        insights.append(AIInsight(
            insight_type="recommendation",
            title="Top Specialty Engagement",
            description=f"{top_specialty.specialty} has the highest engagement with {top_specialty.interaction_count} interactions. Consider focusing on this specialty.",
            priority="low"
        ))

    positive_interactions = db.query(Interaction).filter(
        Interaction.user_id == current_user.id,
        Interaction.sentiment == "Positive",
        Interaction.date >= last_week
    ).count()

    if positive_interactions >= 3:
        insights.append(AIInsight(
            insight_type="trend",
            title="Positive Meetings",
            description=f"You've had {positive_interactions} positive interactions this week. Great work!",
            priority="low"
        ))

    return insights
