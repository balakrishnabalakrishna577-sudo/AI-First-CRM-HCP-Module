from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field

class HospitalBase(BaseModel):
    name: str = Field(..., max_length=200)
    city: str = Field(..., max_length=100)
    state: str = Field(..., max_length=100)
    address: Optional[str] = None

class HospitalCreate(HospitalBase):
    pass

class HospitalResponse(HospitalBase):
    id: int

    class Config:
        from_attributes = True

class HCPBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    specialty: str = Field(..., max_length=100)
    hospital_id: Optional[int] = None
    clinic: Optional[str] = Field(None, max_length=200)
    city: str = Field(..., max_length=100)
    state: str = Field(..., max_length=100)
    email: str = Field(..., max_length=200)
    phone: str = Field(..., max_length=20)
    products_interested: Optional[str] = None
    notes: Optional[str] = None

class HCPCreate(HCPBase):
    pass

class HCPUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=200)
    specialty: Optional[str] = Field(None, max_length=100)
    hospital_id: Optional[int] = None
    clinic: Optional[str] = Field(None, max_length=200)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=200)
    phone: Optional[str] = Field(None, max_length=20)
    products_interested: Optional[str] = None
    notes: Optional[str] = None

class HCPResponse(HCPBase):
    id: int
    hospital: Optional[HospitalResponse] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class HCPListResponse(BaseModel):
    total: int
    page: int
    page_size: int
    data: List[HCPResponse]
