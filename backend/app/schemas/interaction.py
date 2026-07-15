from datetime import date, datetime
from typing import Optional, List
from pydantic import BaseModel, Field

class ProductBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = None
    category: Optional[str] = Field(None, max_length=100)

class ProductCreate(ProductBase):
    pass

class ProductResponse(ProductBase):
    id: int

    class Config:
        from_attributes = True

class InteractionSampleCreate(BaseModel):
    product_id: int
    quantity: int = Field(..., ge=1)

class InteractionSampleResponse(BaseModel):
    id: int
    product: ProductResponse
    quantity: int

    class Config:
        from_attributes = True

class HCPInfo(BaseModel):
    id: int
    name: str
    specialty: str

    class Config:
        from_attributes = True

class InteractionBase(BaseModel):
    hcp_id: int
    date: date
    interaction_type: str = Field(..., max_length=50)
    meeting_duration: int = Field(..., ge=1)
    outcome: str
    follow_up_date: Optional[date] = None
    notes: Optional[str] = None

class InteractionCreate(InteractionBase):
    product_ids: Optional[List[int]] = []
    samples: Optional[List[InteractionSampleCreate]] = []

class InteractionUpdate(BaseModel):
    hcp_id: Optional[int] = None
    date: Optional[date] = None
    interaction_type: Optional[str] = Field(None, max_length=50)
    meeting_duration: Optional[int] = Field(None, ge=1)
    outcome: Optional[str] = None
    follow_up_date: Optional[date] = None
    notes: Optional[str] = None
    product_ids: Optional[List[int]] = None
    samples: Optional[List[InteractionSampleCreate]] = None

class InteractionResponse(InteractionBase):
    id: int
    user_id: int
    hcp: Optional[HCPInfo] = None
    products: List[ProductResponse] = []
    samples: List[InteractionSampleResponse] = []
    summary: Optional[str] = None
    sentiment: Optional[str] = None
    quality_score: Optional[int] = None
    next_action: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class InteractionListResponse(BaseModel):
    total: int
    page: int
    page_size: int
    data: List[InteractionResponse]
