from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import datetime

from backend.database import get_db
from backend.models.alert import SecurityAlertModel

router = APIRouter(prefix="/api/alerts", tags=["Security Alert Triage"])

class AlertResponse(BaseModel):
    id: str
    timestamp: datetime
    rule_name: str
    severity: str
    source_ip: str
    target_ip: str
    vector: str
    payload_sample: Optional[str] = None
    status: str
    mitigation_action: Optional[str] = None

    class Config:
        from_attributes = True

class TriageUpdateRequest(BaseModel):
    status: str  # INVESTIGATING, RESOLVED, DISMISSED

@router.get("", response_model=List[AlertResponse])
def get_security_alerts(db: Session = Depends(get_db)):
    """Returns all real security alerts ordered by newest first."""
    return db.query(SecurityAlertModel).order_by(SecurityAlertModel.timestamp.desc()).all()

@router.patch("/{alert_id}", response_model=AlertResponse)
def update_alert_triage_status(alert_id: str, payload: TriageUpdateRequest, db: Session = Depends(get_db)):
    """Updates status for a real security incident."""
    alert = db.query(SecurityAlertModel).filter(SecurityAlertModel.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert record not found")
    
    alert.status = payload.status.upper()
    db.commit()
    db.refresh(alert)
    return alert
