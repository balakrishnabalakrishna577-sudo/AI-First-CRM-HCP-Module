from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.core.dependencies import get_current_active_user
from app.database.session import get_db
from app.models.models import HCP, Hospital, User, AuditLog
from app.schemas.hcp import (
    HCPCreate,
    HCPUpdate,
    HCPResponse,
    HCPListResponse,
    HospitalCreate,
    HospitalResponse
)

router = APIRouter(prefix="/hcp", tags=["HCP Management"])

@router.post("/hospitals", response_model=HospitalResponse, status_code=status.HTTP_201_CREATED)
def create_hospital(
    hospital_data: HospitalCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    new_hospital = Hospital(**hospital_data.dict())
    db.add(new_hospital)
    db.commit()
    db.refresh(new_hospital)

    return new_hospital

@router.get("/hospitals", response_model=list[HospitalResponse])
def list_hospitals(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    hospitals = db.query(Hospital).all()
    return hospitals

@router.post("", response_model=HCPResponse, status_code=status.HTTP_201_CREATED)
def create_hcp(
    hcp_data: HCPCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    if hcp_data.hospital_id:
        hospital = db.query(Hospital).filter(Hospital.id == hcp_data.hospital_id).first()
        if not hospital:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Hospital not found"
            )

    new_hcp = HCP(**hcp_data.dict())
    db.add(new_hcp)
    db.commit()
    db.refresh(new_hcp)

    audit_log = AuditLog(
        user_id=current_user.id,
        action="CREATE_HCP",
        entity_name="HCP",
        entity_id=new_hcp.id,
        details=f"Created HCP: {new_hcp.name}"
    )
    db.add(audit_log)
    db.commit()

    return new_hcp

@router.get("", response_model=HCPListResponse)
def list_hcps(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    specialty: Optional[str] = Query(None),
    city: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    query = db.query(HCP)

    if search:
        query = query.filter(
            or_(
                HCP.name.ilike(f"%{search}%"),
                HCP.email.ilike(f"%{search}%")
            )
        )

    if specialty:
        query = query.filter(HCP.specialty.ilike(f"%{specialty}%"))

    if city:
        query = query.filter(HCP.city.ilike(f"%{city}%"))

    total = query.count()

    hcps = query.offset((page - 1) * page_size).limit(page_size).all()

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "data": hcps
    }

@router.get("/{hcp_id}", response_model=HCPResponse)
def get_hcp(
    hcp_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    hcp = db.query(HCP).filter(HCP.id == hcp_id).first()

    if not hcp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="HCP not found"
        )

    return hcp

@router.put("/{hcp_id}", response_model=HCPResponse)
def update_hcp(
    hcp_id: int,
    hcp_data: HCPUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    hcp = db.query(HCP).filter(HCP.id == hcp_id).first()

    if not hcp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="HCP not found"
        )

    update_data = hcp_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(hcp, field, value)

    db.commit()
    db.refresh(hcp)

    audit_log = AuditLog(
        user_id=current_user.id,
        action="UPDATE_HCP",
        entity_name="HCP",
        entity_id=hcp.id,
        details=f"Updated HCP: {hcp.name}"
    )
    db.add(audit_log)
    db.commit()

    return hcp

@router.delete("/{hcp_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_hcp(
    hcp_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> None:
    hcp = db.query(HCP).filter(HCP.id == hcp_id).first()

    if not hcp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="HCP not found"
        )

    hcp_name = hcp.name

    db.delete(hcp)
    db.commit()

    audit_log = AuditLog(
        user_id=current_user.id,
        action="DELETE_HCP",
        entity_name="HCP",
        entity_id=hcp_id,
        details=f"Deleted HCP: {hcp_name}"
    )
    db.add(audit_log)
    db.commit()
