from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field

class ChatMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    user_id: int

class ChatContinueRequest(BaseModel):
    session_id: str
    message: str = Field(..., min_length=1)

class ChatResponse(BaseModel):
    session_id: str
    message: str
    is_complete: bool = False
    extracted_data: Optional[Dict[str, Any]] = None
    missing_fields: Optional[List[str]] = None

class SummaryRequest(BaseModel):
    interaction_text: str = Field(..., min_length=10)

class SummaryResponse(BaseModel):
    summary: str
    sentiment: Optional[str] = None
    quality_score: Optional[int] = Field(None, ge=0, le=100)
    next_action: Optional[str] = None
