from fastapi import APIRouter, HTTPException

from backend.schemas.device import NetworkInterfaceDetails
from backend.services.network_discovery import NetworkInterfaceManager

router = APIRouter(prefix="/api/network", tags=["Network Details"])

@router.get("/current", response_model=NetworkInterfaceDetails)
def get_current_network_details():
    details = NetworkInterfaceManager.get_active_wifi_details()
    if not details:
        raise HTTPException(status_code=500, detail="No active private RFC1918 Wi-Fi interface detected.")
    return details
