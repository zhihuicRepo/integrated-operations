from typing import Optional

from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    username: str
    password: str
    customerId: Optional[str] = None


class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=32)
    password: str = Field(min_length=4, max_length=64)
    realName: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    roleCode: str = "L1_ENGINEER"
    customerIds: Optional[list[str]] = None


class RefreshRequest(BaseModel):
    refreshToken: str


class AlertActionRequest(BaseModel):
    owner: Optional[str] = None
    note: Optional[str] = None


class AlertIngestRequest(BaseModel):
    customerId: str = "c1"
    title: str
    level: str = "P3"
    source: str = "CUSTOM"
    asset: str = ""
    fingerprint: Optional[str] = None


class AgentChatRequest(BaseModel):
    question: str
    conversationId: Optional[str] = None
    customerId: Optional[str] = None


class AgentActionRequest(BaseModel):
    alertId: str
    action: str  # claim | recover
