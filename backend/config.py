import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DEVICE_SCAN_TIMEOUT_SECONDS: int = int(os.getenv("DEVICE_SCAN_TIMEOUT_SECONDS", "3"))
    DEVICE_SCAN_CONCURRENCY: int = int(os.getenv("DEVICE_SCAN_CONCURRENCY", "16"))
    DEVICE_RECENTLY_SEEN_GRACE_SECONDS: int = int(os.getenv("DEVICE_RECENTLY_SEEN_GRACE_SECONDS", "300"))
    DEVICE_OFFLINE_AFTER_SECONDS: int = int(os.getenv("DEVICE_OFFLINE_AFTER_SECONDS", "900"))
    DEVICE_TRAFFIC_ONLINE_WINDOW_SECONDS: int = int(os.getenv("DEVICE_TRAFFIC_ONLINE_WINDOW_SECONDS", "120"))
    DEVICE_SCAN_MIN_INTERVAL_SECONDS: int = int(os.getenv("DEVICE_SCAN_MIN_INTERVAL_SECONDS", "60"))
    
    ROUTER_INTEGRATION_ENABLED: bool = os.getenv("ROUTER_INTEGRATION_ENABLED", "false").lower() == "true"
    ROUTER_HOST: str = os.getenv("ROUTER_HOST", "192.168.1.1")

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
