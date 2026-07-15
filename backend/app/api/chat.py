import json
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.dependencies import get_current_active_user
from app.database.session import get_db
from app.models.models import AIConversation, User
from app.schemas.chat import ChatRequest, ChatContinueRequest, ChatResponse, SummaryRequest, SummaryResponse
from app.services.ai_service import ai_service

router = APIRouter(prefix="/chat", tags=["AI Chat"])

@router.post("", response_model=ChatResponse)
def start_chat(
    chat_data: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    result = ai_service.start_conversation(chat_data.message, current_user.id)

    conversation = AIConversation(
        session_id=result["session_id"],
        user_id=current_user.id,
        message_history=json.dumps([
            {"role": "user", "content": chat_data.message},
            {"role": "assistant", "content": result["message"]}
        ]),
        state_data=json.dumps({
            "extracted_data": result["extracted_data"],
            "missing_fields": result["missing_fields"]
        }),
        is_completed=result["is_complete"]
    )

    db.add(conversation)
    db.commit()

    return {
        "session_id": result["session_id"],
        "message": result["message"],
        "is_complete": result["is_complete"],
        "extracted_data": result["extracted_data"] if result["is_complete"] else None,
        "missing_fields": result["missing_fields"]
    }

@router.post("/continue", response_model=ChatResponse)
def continue_chat(
    chat_data: ChatContinueRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    conversation = db.query(AIConversation).filter(
        AIConversation.session_id == chat_data.session_id,
        AIConversation.user_id == current_user.id
    ).first()

    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat session not found"
        )

    messages = json.loads(conversation.message_history)
    state_data = json.loads(conversation.state_data)

    current_state = {
        "messages": messages,
        "extracted_data": state_data["extracted_data"],
        "missing_fields": state_data["missing_fields"]
    }

    result = ai_service.continue_conversation(
        chat_data.session_id,
        chat_data.message,
        current_state
    )

    messages.append({"role": "user", "content": chat_data.message})
    messages.append({"role": "assistant", "content": result["message"]})

    conversation.message_history = json.dumps(messages)
    conversation.state_data = json.dumps({
        "extracted_data": result["extracted_data"],
        "missing_fields": result["missing_fields"]
    })
    conversation.is_completed = result["is_complete"]

    db.commit()

    return {
        "session_id": result["session_id"],
        "message": result["message"],
        "is_complete": result["is_complete"],
        "extracted_data": result["extracted_data"] if result["is_complete"] else None,
        "missing_fields": result["missing_fields"]
    }

@router.post("/save", status_code=201)
def save_interaction_from_chat(
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    from app.models.models import HCP, Hospital, Product, Interaction, InteractionSample, AuditLog
    from app.services.ai_service import ai_service
    from datetime import date as date_type
    import datetime

    extracted = data.get("extracted_data", {})
    if not extracted:
        raise HTTPException(status_code=400, detail="No extracted data provided")

    doctor_name   = extracted.get("doctor_name") or "Unknown Doctor"
    specialty     = extracted.get("specialty") or "General"
    hospital_name = extracted.get("hospital") or "Unknown Hospital"
    products_list = extracted.get("products") or []
    outcome       = extracted.get("outcome") or "Visit logged via AI chat"
    notes         = extracted.get("notes")
    samples_count = extracted.get("samples")
    duration      = extracted.get("meeting_duration") or 30
    follow_up_raw = extracted.get("follow_up_date")
    date_raw      = extracted.get("date")

    try:
        visit_date = datetime.date.fromisoformat(date_raw) if date_raw else datetime.date.today()
    except Exception:
        visit_date = datetime.date.today()

    follow_up_date = None
    if follow_up_raw:
        try:
            follow_up_date = datetime.date.fromisoformat(follow_up_raw)
        except Exception:
            pass

    hospital = db.query(Hospital).filter(
        Hospital.name.ilike(hospital_name)
    ).first()
    if not hospital:
        hospital = Hospital(name=hospital_name, city="Unknown", state="Unknown")
        db.add(hospital)
        db.flush()

    hcp = db.query(HCP).filter(
        HCP.name.ilike(doctor_name),
        HCP.specialty.ilike(specialty)
    ).first()
    if not hcp:
        import re
        local_part = re.sub(r'\.{2,}', '.', doctor_name.lower().replace(' ', '.')).strip('.')
        safe_email = f"{local_part}@unknown.com"
        hcp = HCP(
            name=doctor_name,
            specialty=specialty,
            hospital_id=hospital.id,
            city="Unknown",
            state="Unknown",
            email=safe_email,
            phone="0000000000",
            notes=f"Auto-created from AI chat on {datetime.date.today()}"
        )
        db.add(hcp)
        db.flush()

    product_objs = []
    if isinstance(products_list, list):
        for pname in products_list:
            if not pname:
                continue
            product = db.query(Product).filter(Product.name.ilike(pname)).first()
            if not product:
                product = Product(name=pname)
                db.add(product)
                db.flush()
            product_objs.append(product)

    interaction = Interaction(
        hcp_id=hcp.id,
        user_id=current_user.id,
        date=visit_date,
        interaction_type="AI Chat",
        meeting_duration=int(duration),
        outcome=outcome,
        follow_up_date=follow_up_date,
        notes=notes,
    )
    interaction.products = product_objs
    db.add(interaction)
    db.flush()

    if samples_count and product_objs:
        sample = InteractionSample(
            interaction_id=interaction.id,
            product_id=product_objs[0].id,
            quantity=int(samples_count)
        )
        db.add(sample)

    try:
        summary_text = f"{outcome} {notes or ''}"
        summary_data = ai_service.generate_interaction_summary(summary_text)
        interaction.summary      = summary_data["summary"]
        interaction.sentiment    = summary_data["sentiment"]
        interaction.quality_score = summary_data["quality_score"]
        interaction.next_action  = summary_data["next_action"]
    except Exception as e:
        print(f"AI summary error: {e}")

    db.commit()
    db.refresh(interaction)

    audit = AuditLog(
        user_id=current_user.id,
        action="CREATE_INTERACTION_VIA_CHAT",
        entity_name="Interaction",
        entity_id=interaction.id,
        details=f"Saved interaction with {hcp.name} via AI chat"
    )
    db.add(audit)
    db.commit()

    return {
        "interaction_id": interaction.id,
        "hcp_id": hcp.id,
        "hcp_name": hcp.name,
        "message": f"Interaction with {hcp.name} saved successfully!"
    }

@router.post("/summary", response_model=SummaryResponse)
def generate_summary(
    summary_data: SummaryRequest,
    current_user: User = Depends(get_current_active_user)
) -> Any:
    result = ai_service.generate_interaction_summary(summary_data.interaction_text)

    return {
        "summary": result["summary"],
        "sentiment": result["sentiment"],
        "quality_score": result["quality_score"],
        "next_action": result["next_action"]
    }
