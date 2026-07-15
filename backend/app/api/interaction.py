from typing import Any, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.core.dependencies import get_current_active_user
from app.database.session import get_db
from app.models.models import Interaction, HCP, Product, User, AuditLog, InteractionSample
from app.schemas.interaction import (
    InteractionCreate,
    InteractionUpdate,
    InteractionResponse,
    InteractionListResponse,
    ProductCreate,
    ProductResponse
)
from app.services.ai_service import ai_service

router = APIRouter(prefix="/interaction", tags=["Interactions"])

@router.post("/products", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
def create_product(
    product_data: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    existing = db.query(Product).filter(Product.name == product_data.name).first()
    if existing:
        return existing

    new_product = Product(**product_data.dict())
    db.add(new_product)
    db.commit()
    db.refresh(new_product)

    return new_product

@router.get("/products", response_model=list[ProductResponse])
def list_products(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    products = db.query(Product).all()
    return products

@router.post("", response_model=InteractionResponse, status_code=status.HTTP_201_CREATED)
def create_interaction(
    interaction_data: InteractionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    hcp = db.query(HCP).filter(HCP.id == interaction_data.hcp_id).first()
    if not hcp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="HCP not found"
        )

    interaction_dict = interaction_data.dict(exclude={"product_ids", "samples"})
    new_interaction = Interaction(
        **interaction_dict,
        user_id=current_user.id
    )

    if interaction_data.product_ids:
        products = db.query(Product).filter(Product.id.in_(interaction_data.product_ids)).all()
        new_interaction.products = products

    db.add(new_interaction)
    db.flush()

    if interaction_data.samples:
        for sample_data in interaction_data.samples:
            sample = InteractionSample(
                interaction_id=new_interaction.id,
                product_id=sample_data.product_id,
                quantity=sample_data.quantity
            )
            db.add(sample)

    db.commit()
    db.refresh(new_interaction)

    try:
        interaction_text = f"{interaction_data.outcome} {interaction_data.notes or ''}"
        summary_data = ai_service.generate_interaction_summary(interaction_text)

        new_interaction.summary = summary_data["summary"]
        new_interaction.sentiment = summary_data["sentiment"]
        new_interaction.quality_score = summary_data["quality_score"]
        new_interaction.next_action = summary_data["next_action"]

        db.commit()
        db.refresh(new_interaction)
    except Exception as e:
        print(f"Error generating AI summary: {e}")

    audit_log = AuditLog(
        user_id=current_user.id,
        action="CREATE_INTERACTION",
        entity_name="Interaction",
        entity_id=new_interaction.id,
        details=f"Created interaction with {hcp.name}"
    )
    db.add(audit_log)
    db.commit()

    return new_interaction

@router.get("", response_model=InteractionListResponse)
def list_interactions(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    hcp_id: Optional[int] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    query = db.query(Interaction).filter(Interaction.user_id == current_user.id)

    if hcp_id:
        query = query.filter(Interaction.hcp_id == hcp_id)

    if start_date:
        query = query.filter(Interaction.date >= start_date)

    if end_date:
        query = query.filter(Interaction.date <= end_date)

    total = query.count()

    interactions = query.order_by(Interaction.date.desc()).offset((page - 1) * page_size).limit(page_size).all()

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "data": interactions
    }

@router.get("/{interaction_id}", response_model=InteractionResponse)
def get_interaction(
    interaction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    interaction = db.query(Interaction).filter(
        Interaction.id == interaction_id,
        Interaction.user_id == current_user.id
    ).first()

    if not interaction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interaction not found"
        )

    return interaction

@router.put("/{interaction_id}", response_model=InteractionResponse)
def update_interaction(
    interaction_id: int,
    interaction_data: InteractionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    interaction = db.query(Interaction).filter(
        Interaction.id == interaction_id,
        Interaction.user_id == current_user.id
    ).first()

    if not interaction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interaction not found"
        )

    update_data = interaction_data.dict(exclude_unset=True, exclude={"product_ids", "samples"})
    for field, value in update_data.items():
        setattr(interaction, field, value)

    if interaction_data.product_ids is not None:
        products = db.query(Product).filter(Product.id.in_(interaction_data.product_ids)).all()
        interaction.products = products

    if interaction_data.samples is not None:
        db.query(InteractionSample).filter(InteractionSample.interaction_id == interaction_id).delete()

        for sample_data in interaction_data.samples:
            sample = InteractionSample(
                interaction_id=interaction_id,
                product_id=sample_data.product_id,
                quantity=sample_data.quantity
            )
            db.add(sample)

    db.commit()
    db.refresh(interaction)

    audit_log = AuditLog(
        user_id=current_user.id,
        action="UPDATE_INTERACTION",
        entity_name="Interaction",
        entity_id=interaction.id,
        details=f"Updated interaction {interaction.id}"
    )
    db.add(audit_log)
    db.commit()

    return interaction

@router.delete("/{interaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_interaction(
    interaction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> None:
    interaction = db.query(Interaction).filter(
        Interaction.id == interaction_id,
        Interaction.user_id == current_user.id
    ).first()

    if not interaction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interaction not found"
        )

    db.delete(interaction)
    db.commit()

    audit_log = AuditLog(
        user_id=current_user.id,
        action="DELETE_INTERACTION",
        entity_name="Interaction",
        entity_id=interaction_id,
        details=f"Deleted interaction {interaction_id}"
    )
    db.add(audit_log)
    db.commit()
